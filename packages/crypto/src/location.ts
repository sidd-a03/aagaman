import { gcm } from "@noble/ciphers/aes.js";
import { bytesToUtf8, randomBytes, utf8ToBytes } from "@noble/ciphers/utils.js";
import { sharedLocationSchema, type SharedLocation } from "@repo/validation";

import { decode, encode, FORMAT_VERSION, requireLength, splitEnvelope } from "./codec.js";
import { CryptoError } from "./errors.js";
import { KEY_BYTES } from "./keys.js";

const NONCE_BYTES = 12;

export type { SharedLocation };

export type LocationContext = {
  householdId: string;
  keyVersion: number;
  memberId: string;
};


export function encryptLocation(location: SharedLocation, householdKey: Uint8Array, context: LocationContext): string {
  requireLength(householdKey, KEY_BYTES, "household key");
  const { lat, lng, accuracyM } = check(location);
  const plaintext = utf8ToBytes(JSON.stringify({ lat, lng, accuracyM }));
  const nonce = randomBytes(NONCE_BYTES);
  const ciphertext = gcm(householdKey, nonce, aad(context)).encrypt(plaintext);
  return [FORMAT_VERSION, encode(nonce), encode(ciphertext)].join(".");
}

export function decryptLocation(locationEnc: string, householdKey: Uint8Array, context: LocationContext): SharedLocation {
  requireLength(householdKey, KEY_BYTES, "household key");
  const [nonceText, ciphertextText] = splitEnvelope(locationEnc, 2, "encrypted location") as [string, string];
  const nonce = decode(nonceText, "nonce");
  const ciphertext = decode(ciphertextText, "ciphertext");
  if (nonce.length !== NONCE_BYTES) throw new CryptoError("malformed", "nonce has the wrong length");

  let plaintext: Uint8Array;
  try {
    plaintext = gcm(householdKey, nonce, aad(context)).decrypt(ciphertext);
  } catch (err) {
    if (err instanceof CryptoError) throw err;
    throw new CryptoError("auth-failed", "location did not decrypt: wrong key, context or tampered");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(bytesToUtf8(plaintext));
  } catch {
    throw new CryptoError("invalid-input", "decrypted location is not JSON");
  }
  return check(parsed);
}

function check(value: unknown): SharedLocation {
  const result = sharedLocationSchema.safeParse(value);
  if (!result.success) throw new CryptoError("invalid-input", "location must be a lat/lng inside the valid ranges");
  return result.data;
}

function aad({ householdId, keyVersion, memberId }: LocationContext): Uint8Array {
  if (!householdId || !memberId || !Number.isInteger(keyVersion) || keyVersion < 1) {
    throw new CryptoError("invalid-input", "location context needs householdId, memberId and keyVersion >= 1");
  }
  return utf8ToBytes(`aagaman:location:v1:${householdId}:${keyVersion}:${memberId}`);
}
