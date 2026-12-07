-- Rename "ack" to "responder" (who tapped "Coming!"). Renamed in place so existing rows keep their data.
ALTER TABLE "arrival_event" RENAME COLUMN "ackByMemberId" TO "responderId";
ALTER TABLE "arrival_event" RENAME COLUMN "ackAt" TO "respondedAt";
ALTER TABLE "arrival_event" RENAME CONSTRAINT "arrival_event_ackByMemberId_fkey" TO "arrival_event_responderId_fkey";
