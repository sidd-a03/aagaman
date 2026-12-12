import { base64urlnopad } from "@scure/base";

import { CryptoError } from "./errors.js";

export const FORMAT_VERSION = "v1";

export function encode(bytes: Uint8Array): string {
  return base64urlnopad.encode(bytes);
}

export function decode(text: string, what: string): Uint8Array {
  try {
    return base64urlnopad.decode(text);
  } catch {
    throw new CryptoError("malformed", `${what} is not valid base64url`);
  }
}

/** Splits `v1.a.b.c` into its parts after checking the version and part count. */
export function splitEnvelope(envelope: string, parts: number, what: string): string[] {
  if (typeof envelope !== "string") throw new CryptoError("malformed", `${what} is not a string`);

  const [version, ...rest] = envelope.split(".");

  if (version !== FORMAT_VERSION) {
    throw new CryptoError("unsupported-version", `${what} has unknown version "${version}"`);
  }
  
  if (rest.length !== parts) throw new CryptoError("malformed", `${what} has the wrong number of parts`);
  return rest;
}

export function requireLength(bytes: Uint8Array, length: number, what: string): void {
  if (!(bytes instanceof Uint8Array) || bytes.length !== length) {
    throw new CryptoError("invalid-input", `${what} must be ${length} bytes`);
  }
}
