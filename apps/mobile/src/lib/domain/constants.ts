export const GEOFENCE = {
  INNER_RADIUS_M: 150,
  OUTER_RADIUS_M: 500,
  ARRIVAL_COOLDOWN_MIN: 10,
} as const;

export { INVITE_CODE_ALPHABET, INVITE_CODE_LENGTH } from "@repo/validation";

/** "Mute until I unmute" is stored as a far-future instant. */
export const MUTE_FOREVER_ISO = "9999-12-31T00:00:00.000Z";

export const RECENT_ARRIVALS_LIMIT = 10;

/** Where the map opens before a home is set (Kolkata). */
export const DEFAULT_MAP_CENTER = { lat: 22.5726, lng: 88.3639 } as const;

export const SHARE_DURATIONS_MS = {
  "15m": 15 * 60_000,
  "1h": 60 * 60_000,
} as const;
