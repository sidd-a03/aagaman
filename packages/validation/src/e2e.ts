import { z } from "zod";

const B64 = "[A-Za-z0-9_-]";

const deviceIdSchema = z.uuid();

/** A device's X25519 public key. */
export const devicePublicKeySchema = z.string().regex(new RegExp(`^${B64}{43}$`), "not an X25519 public key");

/** K wrapped for one device: `v1.<ephPub>.<nonce>.<ciphertext>`. */
export const wrappedKeySchema = z
  .string()
  .regex(new RegExp(`^v1\\.${B64}{43}\\.${B64}{16}\\.${B64}{64}$`), "not a wrapped key");

/** The encrypted home: `v1.<nonce>.<ciphertext>`. */
export const homeEncSchema = z
  .string()
  .max(300, { message: "encrypted home too long", abort: true })
  .regex(new RegExp(`^v1\\.${B64}{16}\\.${B64}{40,}$`), "not an encrypted home");

export const keyVersionSchema = z.number().int().min(1);

export const keyGrantSchema = z.object({
  deviceId: deviceIdSchema,
  wrappedKey: wrappedKeySchema,
});
export type KeyGrant = z.infer<typeof keyGrantSchema>;

export const rotateKeySchema = z.object({
  fromDeviceId: deviceIdSchema,
  newKeyVersion: keyVersionSchema,
  homeEnc: homeEncSchema.nullable(),
  grants: z.array(keyGrantSchema).min(1).max(100),
});
export type RotateKeyInput = z.infer<typeof rotateKeySchema>;

export const myHouseholdQuerySchema = z.object({
  deviceId: deviceIdSchema.optional(),
});
export type MyHouseholdQuery = z.infer<typeof myHouseholdQuerySchema>;
