import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { HeartbeatInput, HeartbeatResult, RegisterDeviceInput } from '@repo/validation';
import { PrismaService } from '../common/prisma/prisma.service.js';

@Injectable()
export class DevicesService {
  constructor(private readonly prisma: PrismaService) {}

  async register(userId: string, input: RegisterDeviceInput) {
    const member = await this.prisma.member.findFirst({
      where: { userId, status: { not: 'removed' } },
      orderBy: { createdAt: 'desc' },
    });

    if (!member) throw new NotFoundException('Join or create a household first');

    const existing = await this.prisma.device.findUnique({
      where: { id: input.deviceId },
      include: { member: { select: { userId: true } } },
    });

    if (existing && existing.member.userId !== userId) {
      throw new ConflictException('This device belongs to another account');
    }

    const now = new Date();
    return this.prisma.device.upsert({
      where: { id: input.deviceId },
      create: {
        id: input.deviceId,
        memberId: member.id,
        householdId: member.householdId,
        model: input.model,
        expoPushToken: input.expoPushToken,
        publicKey: input.publicKey,
        status: member.isAdmin ? 'approved' : 'pending',
        lastSeenAt: now,
        presence: { create: {} },
      },
      update: {
        memberId: member.id,
        householdId: member.householdId,
        model: input.model,
        expoPushToken: input.expoPushToken,
        publicKey: input.publicKey,
        ...(existing?.publicKey && existing.publicKey !== input.publicKey ? { keys: { deleteMany: {} } } : {}),
        lastSeenAt: now,
      },
    });
  }

  async heartbeat(userId: string, input: HeartbeatInput): Promise<HeartbeatResult> {
    const device = await this.prisma.device.findFirst({
      where: { id: input.deviceId, member: { userId } },
      select: { id: true, status: true },
    });
    
    if (!device) return { registered: false };

    await this.prisma.device.update({
      where: { id: device.id },
      data: {
        lastSeenAt: new Date(),
        ...(input.expoPushToken ? { expoPushToken: input.expoPushToken } : {}),
      },
    });
    return { registered: true, status: device.status };
  }
}
