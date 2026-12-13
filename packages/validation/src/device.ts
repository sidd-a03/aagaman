import { z } from "zod";

import { devicePublicKeySchema } from "./e2e.js";

/** Expo push tokens look like `ExponentPushToken[xxxx]` (or `ExpoPushToken[xxxx]`). */
export const expoPushTokenSchema = z
  .string()
  .trim()
  // Length first: a token is ~40 chars; this stops megabyte "tokens" reaching the DB.
  .max(200, { message: "push token too long", abort: true })
  .regex(/^Expo(nent)?PushToken\[[^\]]+\]$/, "not an Expo push token");

export const deviceIdSchema = z.uuid();

export const registerDeviceSchema = z.object({
  deviceId: deviceIdSchema,
  model: z.string().trim().min(1).max(80),
  expoPushToken: expoPushTokenSchema.nullable(),
  publicKey: devicePublicKeySchema,
});
export type RegisterDeviceInput = z.infer<typeof registerDeviceSchema>;


export const heartbeatSchema = z.object({
  deviceId: deviceIdSchema,
  expoPushToken: expoPushTokenSchema.nullable().optional(),
});
export type HeartbeatInput = z.infer<typeof heartbeatSchema>;

export type HeartbeatResult =
  | { registered: false }
  | { registered: true; status: "pending" | "approved" | "revoked" };
