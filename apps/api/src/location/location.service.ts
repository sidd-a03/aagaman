import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { LocationShare as ShareRow } from '@repo/database';
import {
  SHARE_DURATION_MS,
  type LocationShare,
  type StartShareInput,
  type UpdateShareInput,
} from '@repo/validation';
import { PrismaService } from '../common/prisma/prisma.service.js';

@Injectable()
export class LocationService {
  constructor(private readonly prisma: PrismaService) {}

  private async approvedMember(userId: string) {
    const member = await this.prisma.member.findFirst({
      where: { userId, status: { not: 'removed' } },
      orderBy: { createdAt: 'desc' },
    });
    if (!member) throw new NotFoundException('Join or create a home first.');
    if (member.status !== 'approved') throw new ForbiddenException('You can share once you are approved.');
    return member;
  }

  async start(userId: string, input: StartShareInput): Promise<LocationShare> {
    const member = await this.approvedMember(userId);
    const now = new Date();

    const fields = {
      lat: input.lat,
      lng: input.lng,
      accuracyM: input.accuracyM,
      startedAt: now,
      expiresAt: new Date(now.getTime() + SHARE_DURATION_MS[input.duration]),
      untilHome: input.duration === 'untilHome',
    };

    const share = await this.prisma.locationShare.upsert({
      where: { memberId: member.id },
      create: { memberId: member.id, householdId: member.householdId, ...fields },
      update: { householdId: member.householdId, ...fields },
    });

    return toWire(share);
  }

  async update(userId: string, input: UpdateShareInput): Promise<LocationShare | null> {
    const member = await this.approvedMember(userId);

    const { count } = await this.prisma.locationShare.updateMany({
      where: { memberId: member.id, expiresAt: { gt: new Date() } },
      data: { lat: input.lat, lng: input.lng, accuracyM: input.accuracyM },
    });
    
    if (count === 0) return null;
    return toWire(await this.prisma.locationShare.findUniqueOrThrow({ where: { memberId: member.id } }));
  }

  async stop(userId: string): Promise<null> {
    const member = await this.approvedMember(userId);
    await this.prisma.locationShare.deleteMany({ where: { memberId: member.id } });
    return null;
  }
}

function toWire(s: ShareRow): LocationShare {
  return {
    memberId: s.memberId,
    lat: s.lat,
    lng: s.lng,
    accuracyM: s.accuracyM,
    startedAt: s.startedAt.toISOString(),
    expiresAt: s.expiresAt?.toISOString() ?? null,
    untilHome: s.untilHome,
    updatedAt: s.updatedAt.toISOString(),
  };
}
