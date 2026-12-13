import { gcm } from "@noble/ciphers/aes.js";
import { bytesToUtf8, randomBytes, utf8ToBytes } from "@noble/ciphers/utils.js";
import { latLngSchema, type LatLng } from "@repo/validation";

import { decode, encode, FORMAT_VERSION, requireLength, splitEnvelope } from "./codec.js";
import { CryptoError } from "./errors.js";
import { KEY_BYTES } from "./keys.js";

const NONCE_BYTES = 12;

export type Home = LatLng;

export type HomeContext = {
  householdId: string;
  keyVersion: number;
};

export function encryptHome(home: Home, householdKey: Uint8Array, context: HomeContext): string {
  requireLength(householdKey, KEY_BYTES, "household key");

  const { lat, lng } = checkHome(home);

  const plaintext = utf8ToBytes(JSON.stringify({ lat, lng }));

  const nonce = randomBytes(NONCE_BYTES);
  
  const ciphertext = gcm(householdKey, nonce, homeAad(context)).encrypt(plaintext);
  return [FORMAT_VERSION, encode(nonce), encode(ciphertext)].join(".");
}


export function decryptHome(homeEnc: string, householdKey: Uint8Array, context: HomeContext): Home {
  requireLength(householdKey, KEY_BYTES, "household key");

  const [nonceText, ciphertextText] = splitEnvelope(homeEnc, 2, "encrypted home") as [string, string];

  const nonce = decode(nonceText, "nonce");
  const ciphertext = decode(ciphertextText, "ciphertext");
  
  if (nonce.length !== NONCE_BYTES) throw new CryptoError("malformed", "nonce has the wrong length");

  let plaintext: Uint8Array;
  try {
    plaintext = gcm(householdKey, nonce, homeAad(context)).decrypt(ciphertext);
  } catch (err) {
    if (err instanceof CryptoError) throw err;
    throw new CryptoError("auth-failed", "home did not decrypt: wrong key, context or tampered");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(bytesToUtf8(plaintext));
  } catch {
    throw new CryptoError("invalid-input", "decrypted home is not JSON");
  }
  return checkHome(parsed);
}

function checkHome(value: unknown): Home {
  const result = latLngSchema.safeParse(value);
  if (!result.success) {
    throw new CryptoError("invalid-input", "home must be a lat/lng inside the valid ranges");
  }
  return result.data;
}

function homeAad({ householdId, keyVersion }: HomeContext): Uint8Array {
  if (!householdId || !Number.isInteger(keyVersion) || keyVersion < 1) {
    throw new CryptoError("invalid-input", "home context needs householdId and keyVersion >= 1");
  }
  return utf8ToBytes(`aagaman:home:v1:${householdId}:${keyVersion}`);
}
