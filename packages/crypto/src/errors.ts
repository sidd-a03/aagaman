
export type CryptoErrorReason = "malformed" | "unsupported-version" | "auth-failed" | "invalid-input";

export class CryptoError extends Error {
  override readonly name = "CryptoError";

  constructor(
    readonly reason: CryptoErrorReason,
    message: string,
  ) {
    super(message);
  }
}
