import { randomBytes } from "@noble/ciphers/utils.js";
import { x25519 } from "@noble/curves/ed25519.js";

import { decode, encode, requireLength } from "./codec.js";

export const KEY_BYTES = 32;

export type DeviceKeyPair = {
  privateKey: Uint8Array;
  publicKey: string;
};

export function generateDeviceKeyPair(): DeviceKeyPair {
  const { secretKey, publicKey } = x25519.keygen();
  return { privateKey: secretKey, publicKey: encode(publicKey) };
}


export function generateHouseholdKey(): Uint8Array {
  return randomBytes(KEY_BYTES);
}


export function encodePrivateKey(privateKey: Uint8Array): string {
  requireLength(privateKey, KEY_BYTES, "private key");
  return encode(privateKey);
}

export function decodePrivateKey(stored: string): Uint8Array {
  const bytes = decode(stored, "private key");
  requireLength(bytes, KEY_BYTES, "private key");
  return bytes;
}


export const encodeHouseholdKey = encodePrivateKey;

export function decodeHouseholdKey(stored: string): Uint8Array {
  const bytes = decode(stored, "household key");
  requireLength(bytes, KEY_BYTES, "household key");
  return bytes;
}
