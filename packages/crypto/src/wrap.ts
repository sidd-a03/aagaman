import { gcm } from "@noble/ciphers/aes.js";
import { randomBytes, utf8ToBytes } from "@noble/ciphers/utils.js";
import { x25519 } from "@noble/curves/ed25519.js";
import { hkdf } from "@noble/hashes/hkdf.js";
import { sha256 } from "@noble/hashes/sha2.js";

import { decode, encode, FORMAT_VERSION, requireLength, splitEnvelope } from "./codec.js";
import { CryptoError } from "./errors.js";
import { KEY_BYTES } from "./keys.js";

const NONCE_BYTES = 12;

const WRAP_INFO = utf8ToBytes("aagaman/wrap/v1");

export type WrapContext = {
  householdId: string;
  keyVersion: number;
  deviceId: string;
};

export function wrapHouseholdKey(
  householdKey: Uint8Array,
  devicePublicKey: string,
  context: WrapContext,
): string {
  requireLength(householdKey, KEY_BYTES, "household key");

  const recipient = decode(devicePublicKey, "device public key");

  requireLength(recipient, KEY_BYTES, "device public key");

  const eph = x25519.keygen();
  const wrapKey = deriveWrapKey(sharedSecret(eph.secretKey, recipient), eph.publicKey, recipient);

  const nonce = randomBytes(NONCE_BYTES);
  const ciphertext = gcm(wrapKey, nonce, wrapAad(context)).encrypt(householdKey);
  wrapKey.fill(0);
  eph.secretKey.fill(0);

  return [FORMAT_VERSION, encode(eph.publicKey), encode(nonce), encode(ciphertext)].join(".");
}


export function unwrapHouseholdKey(
  wrapped: string,
  devicePrivateKey: Uint8Array,
  context: WrapContext,
): Uint8Array {
  requireLength(devicePrivateKey, KEY_BYTES, "device private key");

  const [ephText, nonceText, ciphertextText] = splitEnvelope(wrapped, 3, "wrapped key") as [
    string,
    string,
    string,
  ];

  const ephPublic = decode(ephText, "ephemeral public key");
  const nonce = decode(nonceText, "nonce");
  const ciphertext = decode(ciphertextText, "ciphertext");

  if (ephPublic.length !== KEY_BYTES || nonce.length !== NONCE_BYTES) {
    throw new CryptoError("malformed", "wrapped key has a part of the wrong length");
  }

  const ownPublic = x25519.getPublicKey(devicePrivateKey);

  const wrapKey = deriveWrapKey(sharedSecret(devicePrivateKey, ephPublic), ephPublic, ownPublic);
  
  try {
    const householdKey = gcm(wrapKey, nonce, wrapAad(context)).decrypt(ciphertext);
    requireLength(householdKey, KEY_BYTES, "household key");
    return householdKey;
  } catch (err) {
    if (err instanceof CryptoError) throw err;
    throw new CryptoError("auth-failed", "wrapped key did not open: wrong key, context or tampered");
  } finally {
    wrapKey.fill(0);
  }
}

/** X25519. Rejects low-order public keys, which would make the secret predictable. */
function sharedSecret(privateKey: Uint8Array, publicKey: Uint8Array): Uint8Array {
  try {
    return x25519.getSharedSecret(privateKey, publicKey);
  } catch {
    throw new CryptoError("invalid-input", "public key is not a valid X25519 key");
  }
}

/**
 * Sender (ephPrivate, devicePublic) and phone (devicePrivate, ephPublic) reach the
 * same `shared`; both then use salt = ephPublic ‖ devicePublic.
 */
function deriveWrapKey(shared: Uint8Array, ephPublic: Uint8Array, devicePublic: Uint8Array): Uint8Array {
  const salt = new Uint8Array(KEY_BYTES * 2);
  salt.set(ephPublic, 0);
  salt.set(devicePublic, KEY_BYTES);
  const key = hkdf(sha256, shared, salt, WRAP_INFO, KEY_BYTES);
  shared.fill(0);
  return key;
}

function wrapAad({ householdId, keyVersion, deviceId }: WrapContext): Uint8Array {
  if (!householdId || !deviceId || !Number.isInteger(keyVersion) || keyVersion < 1) {
    throw new CryptoError("invalid-input", "wrap context needs householdId, deviceId and keyVersion >= 1");
  }
  return utf8ToBytes(`aagaman:wrap:v1:${householdId}:${keyVersion}:${deviceId}`);
}
