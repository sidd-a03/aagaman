import { z } from "zod";

import { latLngSchema } from "./geo.js";

export const SHARE_DURATIONS = ["15m", "1h", "untilHome"] as const;
export type ShareDuration = (typeof SHARE_DURATIONS)[number];


export const SHARE_DURATION_MS: Record<ShareDuration, number> = {
  "15m": 15 * 60_000,
  "1h": 60 * 60_000,
  untilHome: 3 * 60 * 60_000,
};

const fixSchema = latLngSchema.extend({
  accuracyM: z.number().min(0).max(100_000).nullable(),
});


export const startShareSchema = fixSchema.extend({ duration: z.enum(SHARE_DURATIONS) });
export type StartShareInput = z.infer<typeof startShareSchema>;

export const updateShareSchema = fixSchema;
export type UpdateShareInput = z.infer<typeof updateShareSchema>;
