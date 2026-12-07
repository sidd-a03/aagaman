import type { HouseholdSnapshot } from "./types";

export type Phase = "signedOut" | "noHousehold" | "pending" | "permissions" | "ready";

export function householdPhase(
  household: HouseholdSnapshot | null,
  meId: string | null,
  permissionsDone: boolean,
): Exclude<Phase, "signedOut"> {

  const me = household?.members.find((m) => m.id === meId);
  
  if (!household || !me || me.status === "removed") return "noHousehold";
  if (me.status === "pending") return "pending";
  if (!permissionsDone) return "permissions";
  return "ready";
}
