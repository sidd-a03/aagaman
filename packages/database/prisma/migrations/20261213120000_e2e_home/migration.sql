-- AlterTable
ALTER TABLE "device" ADD COLUMN     "publicKey" TEXT;

-- AlterTable
ALTER TABLE "household" DROP COLUMN "homeLat",
DROP COLUMN "homeLng",
ADD COLUMN     "homeEnc" TEXT,
ADD COLUMN     "keyVersion" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "device_key" (
    "deviceId" UUID NOT NULL,
    "keyVersion" INTEGER NOT NULL,
    "wrappedKey" TEXT NOT NULL,
    "grantedByDeviceId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "device_key_pkey" PRIMARY KEY ("deviceId","keyVersion")
);

-- AddForeignKey
ALTER TABLE "device_key" ADD CONSTRAINT "device_key_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "device"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "device_key" ADD CONSTRAINT "device_key_grantedByDeviceId_fkey" FOREIGN KEY ("grantedByDeviceId") REFERENCES "device"("id") ON DELETE SET NULL ON UPDATE CASCADE;

