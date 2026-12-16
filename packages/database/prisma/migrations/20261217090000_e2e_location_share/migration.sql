-- Live shares are short-lived and were stored in plaintext; drop them rather
-- than keep any. Phones that were sharing see the share end and can start again.
DELETE FROM "location_share";

-- AlterTable
ALTER TABLE "location_share" DROP COLUMN "lat",
DROP COLUMN "lng",
DROP COLUMN "accuracyM",
ADD COLUMN     "locationEnc" TEXT NOT NULL,
ADD COLUMN     "keyVersion" INTEGER NOT NULL;
