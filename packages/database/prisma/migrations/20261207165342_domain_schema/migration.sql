-- CreateEnum
CREATE TYPE "MemberStatus" AS ENUM ('pending', 'approved', 'removed');

-- CreateEnum
CREATE TYPE "DeviceStatus" AS ENUM ('pending', 'approved', 'revoked');

-- CreateEnum
CREATE TYPE "PresenceState" AS ENUM ('HOME', 'NEARBY', 'AWAY');

-- CreateEnum
CREATE TYPE "AvatarColor" AS ENUM ('terracotta', 'marigold', 'sage', 'clay', 'plum', 'teal');

-- CreateTable
CREATE TABLE "household" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "inviteCode" TEXT NOT NULL,
    "homeLat" DOUBLE PRECISION,
    "homeLng" DOUBLE PRECISION,
    "innerRadiusM" INTEGER NOT NULL DEFAULT 150,
    "outerRadiusM" INTEGER NOT NULL DEFAULT 500,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "household_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "member" (
    "id" UUID NOT NULL,
    "householdId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "displayName" TEXT NOT NULL,
    "phone" TEXT,
    "avatarColor" "AvatarColor" NOT NULL,
    "isAdmin" BOOLEAN NOT NULL DEFAULT false,
    "status" "MemberStatus" NOT NULL DEFAULT 'pending',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "member_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "device" (
    "id" UUID NOT NULL,
    "memberId" UUID NOT NULL,
    "householdId" UUID NOT NULL,
    "model" TEXT NOT NULL,
    "expoPushToken" TEXT,
    "canAnnounce" BOOLEAN NOT NULL DEFAULT false,
    "canReceive" BOOLEAN NOT NULL DEFAULT true,
    "mutedUntil" TIMESTAMPTZ(3),
    "status" "DeviceStatus" NOT NULL DEFAULT 'pending',
    "lastSeenAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "device_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "presence" (
    "deviceId" UUID NOT NULL,
    "state" "PresenceState" NOT NULL DEFAULT 'AWAY',
    "armed" BOOLEAN NOT NULL DEFAULT false,
    "lastArrivalAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "presence_pkey" PRIMARY KEY ("deviceId")
);

-- CreateTable
CREATE TABLE "arrival_event" (
    "id" UUID NOT NULL,
    "householdId" UUID NOT NULL,
    "memberId" UUID NOT NULL,
    "deviceId" UUID NOT NULL,
    "occurredAt" TIMESTAMP(3) NOT NULL,
    "someoneHome" BOOLEAN NOT NULL,
    "ackByMemberId" UUID,
    "ackAt" TIMESTAMP(3),

    CONSTRAINT "arrival_event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "location_share" (
    "memberId" UUID NOT NULL,
    "householdId" UUID NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,
    "accuracyM" DOUBLE PRECISION,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3),
    "untilHome" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "location_share_pkey" PRIMARY KEY ("memberId")
);

-- CreateIndex
CREATE UNIQUE INDEX "household_inviteCode_key" ON "household"("inviteCode");

-- CreateIndex
CREATE INDEX "member_userId_idx" ON "member"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "member_householdId_userId_key" ON "member"("householdId", "userId");

-- CreateIndex
CREATE INDEX "device_householdId_idx" ON "device"("householdId");

-- CreateIndex
CREATE INDEX "device_memberId_idx" ON "device"("memberId");

-- CreateIndex
CREATE INDEX "arrival_event_householdId_occurredAt_idx" ON "arrival_event"("householdId", "occurredAt" DESC);

-- CreateIndex
CREATE INDEX "location_share_householdId_idx" ON "location_share"("householdId");

-- CreateIndex
CREATE INDEX "location_share_expiresAt_idx" ON "location_share"("expiresAt");

-- AddForeignKey
ALTER TABLE "member" ADD CONSTRAINT "member_householdId_fkey" FOREIGN KEY ("householdId") REFERENCES "household"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "member" ADD CONSTRAINT "member_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "device" ADD CONSTRAINT "device_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "member"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "device" ADD CONSTRAINT "device_householdId_fkey" FOREIGN KEY ("householdId") REFERENCES "household"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "presence" ADD CONSTRAINT "presence_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "device"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "arrival_event" ADD CONSTRAINT "arrival_event_householdId_fkey" FOREIGN KEY ("householdId") REFERENCES "household"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "arrival_event" ADD CONSTRAINT "arrival_event_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "member"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "arrival_event" ADD CONSTRAINT "arrival_event_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "device"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "arrival_event" ADD CONSTRAINT "arrival_event_ackByMemberId_fkey" FOREIGN KEY ("ackByMemberId") REFERENCES "member"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "location_share" ADD CONSTRAINT "location_share_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "member"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "location_share" ADD CONSTRAINT "location_share_householdId_fkey" FOREIGN KEY ("householdId") REFERENCES "household"("id") ON DELETE CASCADE ON UPDATE CASCADE;
