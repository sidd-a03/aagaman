import { randomInt } from 'node:crypto';
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, type AvatarColor, type Member } from '@repo/database';
import {
  INVITE_CODE_ALPHABET,
  INVITE_CODE_LENGTH,
  type CreateHouseholdInput,
  type HouseholdSnapshot,
  type JoinHouseholdInput,
  type MyHousehold,
  type SetHomeInput,
} from '@repo/validation';
import type { UserSession } from '@thallesp/nestjs-better-auth';
import { PrismaService } from '../common/prisma/prisma.service.js';

type SessionUser = UserSession['user'];

const AVATAR_COLORS: AvatarColor[] = ['terracotta', 'marigold', 'sage', 'clay', 'plum', 'teal'];
const RECENT_ARRIVALS_LIMIT = 10;
const INVITE_CODE_ATTEMPTS = 5;

@Injectable()
export class HouseholdsService {
  constructor(private readonly prisma: PrismaService) {}

  private currentMember(userId: string) {
    return this.prisma.member.findFirst({
      where: { userId, status: { not: 'removed' } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getMine(userId: string): Promise<MyHousehold> {
    const member = await this.currentMember(userId);
    if (!member) return null;
    return { 
      meId: member.id, 
      snapshot: await this.snapshot(member) 
    };
  }

  async create(user: SessionUser, input: CreateHouseholdInput): Promise<MyHousehold> {
    if (await this.currentMember(user.id)) {
      throw new ConflictException("You're already part of a home.");
    }

    for (let attempt = 1; ; attempt++) {
      try {
        await this.prisma.household.create({
          data: {
            name: input.name,
            inviteCode: generateInviteCode(),
            members: {
              create: {
                userId: user.id,
                displayName: displayNameOf(user),
                avatarColor: AVATAR_COLORS[0]!,
                isAdmin: true,
                status: 'approved',
              },
            },
          },
          select: { id: true },
        });
        return this.getMine(user.id);
      } catch (err) {
        // Invite code collided with an existing one: roll a new code.
        if (isUniqueViolation(err) && attempt < INVITE_CODE_ATTEMPTS) continue;
        throw err;
      }
    }
  }

  async join(user: SessionUser, input: JoinHouseholdInput): Promise<MyHousehold> {
    const household = await this.prisma.household.findUnique({
      where: { inviteCode: input.inviteCode },
      select: { id: true },
    });
    if (!household) {
      throw new NotFoundException("That code doesn't match a home. Check it and try again.");
    }

    const current = await this.currentMember(user.id);
    if (current) {
      if (current.householdId === household.id) return this.getMine(user.id);
      throw new ConflictException("You're already part of another home.");
    }

    const avatarColor = await this.nextAvatarColor(household.id);

    await this.prisma.member.upsert({
      where: { householdId_userId: { householdId: household.id, userId: user.id } },
      create: {
        householdId: household.id,
        userId: user.id,
        displayName: displayNameOf(user),
        avatarColor,
        status: 'pending',
      },
      update: { status: 'pending', isAdmin: false },
    });
    return this.getMine(user.id);
  }


  async setHome(userId: string, input: SetHomeInput): Promise<MyHousehold> {
    const member = await this.currentMember(userId);
    if (!member) throw new NotFoundException('Join or create a home first.');

    if (!member.isAdmin || member.status !== 'approved') {
      throw new ForbiddenException('Only an admin can move the home.');
    }

    await this.prisma.household.update({
      where: { id: member.householdId },
      data: { homeLat: input.home.lat, homeLng: input.home.lng },
    });
    // TODO: tell the household (Socket.IO) so phones re-register their geofences.
    return this.getMine(userId);
  }

  /** The least-used colour among current members, so avatars stay distinct. */
  private async nextAvatarColor(householdId: string): Promise<AvatarColor> {
    const used = await this.prisma.member.groupBy({
      by: ['avatarColor'],
      where: { householdId, status: { not: 'removed' } },
      _count: { _all: true },
    });
    const count = (c: AvatarColor) => used.find((u) => u.avatarColor === c)?._count._all ?? 0;
    return AVATAR_COLORS.reduce((best, c) => (count(c) < count(best) ? c : best));
  }

  private async snapshot(me: Member): Promise<HouseholdSnapshot> {
    const { householdId } = me;
    const pending = me.status !== 'approved';
    const now = new Date();

    const [household, devices, arrivals, shares] = await Promise.all([
      this.prisma.household.findUniqueOrThrow({
        where: { id: householdId },
        include: {
          members: {
            where: pending
              ? { OR: [{ id: me.id }, { isAdmin: true, status: 'approved' }] }
              : { status: { not: 'removed' } },
            orderBy: { createdAt: 'asc' },
          },
        },
      }),
      pending
        ? []
        : this.prisma.device.findMany({
            where: { householdId },
            include: { presence: true },
            orderBy: { createdAt: 'asc' },
          }),
      pending
        ? []
        : this.prisma.arrivalEvent.findMany({
            where: { householdId },
            orderBy: { occurredAt: 'desc' },
            take: RECENT_ARRIVALS_LIMIT,
          }),
      pending
        ? []
        : this.prisma.locationShare.findMany({
            where: { householdId, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
          }),
    ]);

    return {
      household: {
        id: household.id,
        name: household.name,
        inviteCode: pending ? '' : household.inviteCode,
        home:
          household.homeLat != null && household.homeLng != null
            ? { lat: household.homeLat, lng: household.homeLng }
            : null,
        innerRadiusM: household.innerRadiusM,
        outerRadiusM: household.outerRadiusM,
        createdAt: household.createdAt.toISOString(),
      },
      members: household.members.map((m) => ({
        id: m.id,
        userId: m.userId,
        displayName: m.displayName,
        phone: pending ? null : m.phone,
        avatarColor: m.avatarColor,
        isAdmin: m.isAdmin,
        status: m.status,
        createdAt: m.createdAt.toISOString(),
      })),
      devices: devices.map((d) => ({
        id: d.id,
        memberId: d.memberId,
        model: d.model,
        canAnnounce: d.canAnnounce,
        canReceive: d.canReceive,
        mutedUntil: d.mutedUntil?.toISOString() ?? null,
        status: d.status,
        lastSeenAt: d.lastSeenAt?.toISOString() ?? null,
        presence: {
          state: d.presence?.state ?? 'AWAY',
          armed: d.presence?.armed ?? false,
          lastArrivalAt: d.presence?.lastArrivalAt?.toISOString() ?? null,
          updatedAt: (d.presence?.updatedAt ?? d.updatedAt).toISOString(),
        },
      })),
      arrivals: arrivals.map((a) => ({
        id: a.id,
        memberId: a.memberId,
        deviceId: a.deviceId,
        occurredAt: a.occurredAt.toISOString(),
        someoneHome: a.someoneHome,
        responderId: a.responderId,
        respondedAt: a.respondedAt?.toISOString() ?? null,
      })),
      shares: shares.map((s) => ({
        memberId: s.memberId,
        lat: s.lat,
        lng: s.lng,
        accuracyM: s.accuracyM,
        startedAt: s.startedAt.toISOString(),
        expiresAt: s.expiresAt?.toISOString() ?? null,
        untilHome: s.untilHome,
        updatedAt: s.updatedAt.toISOString(),
      })),
    };
  }
}

function generateInviteCode(): string {
  let code = '';
  for (let i = 0; i < INVITE_CODE_LENGTH; i++) {
    code += INVITE_CODE_ALPHABET[randomInt(INVITE_CODE_ALPHABET.length)];
  }
  return code;
}

function displayNameOf(user: SessionUser): string {
  return user.name?.trim() || user.email.split('@')[0] || 'Family member';
}

function isUniqueViolation(err: unknown): boolean {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002';
}

