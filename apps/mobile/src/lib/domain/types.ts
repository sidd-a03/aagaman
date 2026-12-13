/**
 * Domain model. The wire types (what the API returns) live in `@repo/validation`
 * so the server and the app can't drift; this file adds the UI-only ones.
 * Dates travel as ISO strings.
 */

import type {
  Household as WireHousehold,
  HouseholdSnapshot as WireHouseholdSnapshot,
} from "@repo/validation";

export type {
  ArrivalEvent,
  Device,
  DeviceStatus,
  LocationShare,
  Member,
  MemberStatus,
  Presence,
  PresenceState,
} from "@repo/validation";

/**
 * The household as the app sees it: the wire shape plus the home, decrypted on
 * this phone (lib/homeE2e.ts). The server only ever has `homeEnc`.
 */
export type Household = WireHousehold & {
  home: LatLng | null;
  /** A home is saved, but this phone has no key that opens it. */
  homeLocked: boolean;
};
export type HouseholdSnapshot = Omit<WireHouseholdSnapshot, "household"> & { household: Household };
export type MyHousehold = { meId: string; snapshot: HouseholdSnapshot } | null;

/** What the UI shows for a person or phone. */
export type DisplayStatus = "home" | "nearby" | "away" | "muted";

export type LatLng = { lat: number; lng: number };

export type ShareDuration = "15m" | "1h" | "untilHome";
