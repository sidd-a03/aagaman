import type { LocationShare } from "./household.js";

export const REALTIME_PATH = "/api/realtime";

export type ServerToClientEvents = {
  /** A member started sharing or moved. */
  "share:updated": (share: LocationShare) => void;
  /** A member stopped sharing, or their share ran out. */
  "share:ended": (payload: { memberId: string }) => void;
  /** Something else changed (members, home, keys): refetch GET /households/me. */
  "household:changed": () => void;
};

/** The phone sends its session cookie here, read once per (re)connect. */
export type RealtimeHandshakeAuth = { cookie?: string };
