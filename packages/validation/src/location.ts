import { z } from "zod";

import { keyVersionSchema } from "./e2e.js";
import { latLngSchema } from "./geo.js";

export const SHARE_DURATIONS = ["15m", "1h", "untilHome"] as const;
export type ShareDuration = (typeof SHARE_DURATIONS)[number];


export const SHARE_DURATION_MS: Record<ShareDuration, number> = {
  "15m": 15 * 60_000,
  "1h": 60 * 60_000,
  untilHome: 3 * 60 * 60_000,
};

/** One fix of a live share, as phones see it. It travels only encrypted. */
export const sharedLocationSchema = latLngSchema.extend({
  accuracyM: z.number().min(0).max(100_000).nullable(),
});
export type SharedLocation = z.infer<typeof sharedLocationSchema>;

/** A fix encrypted with K on the phone: `v1.<nonce>.<ciphertext>`. The server can't open it. */
export const locationEncSchema = z
  .string()
  .max(400, { message: "encrypted location too long", abort: true })
  .regex(/^v1\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{40,}$/, "not an encrypted location");

/**
 * `keyVersion` must be the household's current one, so a phone holding an old
 * K can't post a location the rest of the family can't open.
 */
const encryptedFixSchema = z.object({ locationEnc: locationEncSchema, keyVersion: keyVersionSchema });

/** POST /location/start: begins (or restarts) sharing from this fix. */
export const startShareSchema = encryptedFixSchema.extend({ duration: z.enum(SHARE_DURATIONS) });
export type StartShareInput = z.infer<typeof startShareSchema>;

/** POST /location/update: a newer fix for a share that's still running. */
export const updateShareSchema = encryptedFixSchema;
export type UpdateShareInput = z.infer<typeof updateShareSchema>;
