/**
 * End-to-end encryption of the household home and live location shares. Runs on phones only: the server
 * stores what these functions produce and can open none of it.
 * Spec and diagrams: plan/CLAUDE_CODE_PROMPT.md ("Home location: end-to-end
 * encrypted") and plan/E2E_HOME_FLOWS.md.
 *
 * Randomness comes from `crypto.getRandomValues`. On React Native it must be
 * provided before first use (check the Expo SDK docs for expo-crypto).
 */

export { CryptoError, type CryptoErrorReason } from "./errors.js";
export { decryptHome, encryptHome, type Home, type HomeContext } from "./home.js";
export { decryptLocation, encryptLocation, type LocationContext, type SharedLocation } from "./location.js";
export {
  decodeHouseholdKey,
  decodePrivateKey,
  encodeHouseholdKey,
  encodePrivateKey,
  generateDeviceKeyPair,
  generateHouseholdKey,
  KEY_BYTES,
  type DeviceKeyPair,
} from "./keys.js";
export { unwrapHouseholdKey, wrapHouseholdKey, type WrapContext } from "./wrap.js";
