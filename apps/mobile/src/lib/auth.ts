import * as SecureStore from "expo-secure-store";

import { useHousehold } from "@/hooks/useHousehold";
import { householdPhase, type Phase } from "@/lib/domain/phase";
import { queryClient } from "@/lib/query";
import { useApp } from "@/store/app";

import { authClient } from "./auth-client";
import { appScheme } from "./config";
import { stopHeartbeat } from "./heartbeat";

export type AuthResult = { ok: true } | { ok: false; cancelled: boolean; message: string };

const CANCELLED_CODES = new Set(["ERROR_CEREMONY_ABORTED", "AUTH_CANCELLED"]);

export function useSessionUser() {
  return authClient.useSession().data?.user ?? null;
}


const hadStoredCookie = (() => {
  try {
    const raw = SecureStore.getItem(`${appScheme}_cookie`);
    return !!raw && raw !== "{}";
  } catch {
    return true; // unsure: wait for the server rather than flash sign-in
  }
})();


export function usePhase(): Phase | null {
  const { data, isPending } = authClient.useSession();
  const permissionsDone = useApp((s) => s.permissionsDone);
  const mine = useHousehold();
  if (data) {
    if (mine.isPending) return null;
    return householdPhase(mine.data?.snapshot ?? null, mine.data?.meId ?? null, permissionsDone);
  }
  if (isPending && hadStoredCookie) return null;
  return "signedOut";
}


export async function signInWithGoogle(): Promise<AuthResult> {
  const { error } = await authClient.signIn.social({ provider: "google", callbackURL: "/" });
  if (!error) return { ok: true };
  return { ok: false, cancelled: false, message: error.message ?? "Couldn't sign in with Google." };
}


export async function signInWithPasskey(): Promise<AuthResult> {
  const res = await authClient.signIn.passkey();
  if (!res.error) return { ok: true };
  const code = "code" in res.error ? String(res.error.code) : "";
  return {
    ok: false,
    cancelled: CANCELLED_CODES.has(code),
    message: res.error.message ?? "Couldn't sign in with a passkey.",
  };
}

export async function signOut() {
  await stopHeartbeat().catch(() => {});
  await authClient.signOut();
  queryClient.clear();
  useApp.getState().resetLocal();
}
