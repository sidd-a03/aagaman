import { z } from "zod";
import { homeEncSchema, keyVersionSchema } from "./e2e.js";

export const INVITE_CODE_LENGTH = 6;

export const INVITE_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const HOUSEHOLD_NAME_MAX = 40;

export const householdNameSchema = z
  .string()
  .trim()
  .min(1, "Give your home a name.")
  .max(HOUSEHOLD_NAME_MAX, `Keep it under ${HOUSEHOLD_NAME_MAX} letters.`);

export const inviteCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(
    new RegExp(`^[${INVITE_CODE_ALPHABET}]{${INVITE_CODE_LENGTH}}$`),
    `Codes are ${INVITE_CODE_LENGTH} letters and numbers.`,
  );

export const createHouseholdSchema = z.object({ name: householdNameSchema });
export type CreateHouseholdInput = z.infer<typeof createHouseholdSchema>;

export const joinHouseholdSchema = z.object({ inviteCode: inviteCodeSchema });
export type JoinHouseholdInput = z.infer<typeof joinHouseholdSchema>;

/**
 * PATCH /households/me: the home, already encrypted on the phone with K.
 * `keyVersion` must be the household's current one, so a phone holding an old
 * K can't overwrite the home with something newer phones can't read.
 */
export const setHomeSchema = z.object({ homeEnc: homeEncSchema, keyVersion: keyVersionSchema });
export type SetHomeInput = z.infer<typeof setHomeSchema>;


export type AvatarColor = "terracotta" | "marigold" | "sage" | "clay" | "plum" | "teal";
export type MemberStatus = "pending" | "approved" | "removed";
export type DeviceStatus = "pending" | "approved" | "revoked";
export type PresenceState = "HOME" | "NEARBY" | "AWAY";

export type Household = {
  id: string;
  name: string;
  inviteCode: string;
  /** E2E ciphertext `v1.<nonce>.<ct>`; null until the home is pinned. Phones decrypt it. */
  homeEnc: string | null;
  /** Version of the household key K that `homeEnc` uses. 0 = no key yet. */
  keyVersion: number;
  innerRadiusM: number;
  outerRadiusM: number;
  createdAt: string;
};

export type Member = {
  id: string;
  userId: string;
  displayName: string;
  image: string | null;
  phone: string | null;
  avatarColor: AvatarColor;
  isAdmin: boolean;
  status: MemberStatus;
  createdAt: string;
};

export type Presence = {
  state: PresenceState;
  /** True once the phone has left the outer ring; an arrival needs it armed. */
  armed: boolean;
  lastArrivalAt: string | null;
  updatedAt: string;
};

/** Push tokens never leave the server. */
export type Device = {
  id: string;
  memberId: string;
  model: string;
  canAnnounce: boolean;
  canReceive: boolean;
  mutedUntil: string | null;
  status: DeviceStatus;
  lastSeenAt: string | null;
  /** X25519 public key; null until the phone has registered one. */
  publicKey: string | null;
  presence: Presence;
};

export type ArrivalEvent = {
  id: string;
  memberId: string;
  deviceId: string;
  occurredAt: string;
  someoneHome: boolean;
  responderId: string | null;
  respondedAt: string | null;
};

export type LocationShare = {
  memberId: string;
  /** E2E ciphertext of the fix (see `locationEncSchema`); phones decrypt it with K. */
  locationEnc: string;
  /** Version of K that `locationEnc` uses. */
  keyVersion: number;
  startedAt: string;

  expiresAt: string | null;
  untilHome: boolean;
  updatedAt: string;
};

export type HouseholdSnapshot = {
  household: Household;
  members: Member[];
  devices: Device[];
  arrivals: ArrivalEvent[];
  shares: LocationShare[];
};


export type MyHousehold = {
  meId: string;
  snapshot: HouseholdSnapshot;
  /** K (current keyVersion) wrapped for the device named in `?deviceId=`, if it has one. */
  myWrappedKey: string | null;
} | null;
