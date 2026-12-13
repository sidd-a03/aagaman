import type { CreateHouseholdInput, JoinHouseholdInput, MyHousehold as WireMyHousehold } from "@repo/validation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api, ApiError } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { getDeviceId, registerThisDevice } from "@/lib/device";
import type { LatLng, MyHousehold } from "@/lib/domain/types";
import { openHousehold, saveHome } from "@/lib/homeE2e";

const householdKey = (userId: string | undefined) => ["household", userId] as const;

/** While waiting for approval, check this often so the screen moves on by itself. */
const PENDING_POLL_MS = 15_000;

export function useHousehold() {
  const userId = authClient.useSession().data?.user.id;
  return useQuery({
    queryKey: householdKey(userId),
    queryFn: async (): Promise<MyHousehold> => {
      const deviceId = await getDeviceId();
      const mine = await api<WireMyHousehold>(`/households/me?deviceId=${encodeURIComponent(deviceId)}`);
      return openHousehold(mine, deviceId);
    },
    enabled: !!userId,
    // TODO: drop the poll once Socket.IO pushes member updates.
    refetchInterval: (query) => {
      const mine = query.state.data;
      const me = mine?.snapshot.members.find((m) => m.id === mine.meId);
      return me?.status === "pending" ? PENDING_POLL_MS : false;
    },
  });
}

export function useCreateHousehold() {
  return useHouseholdMutation((input: CreateHouseholdInput) =>
    api<WireMyHousehold>("/households", { method: "POST", body: input }),
  );
}

export function useJoinHousehold() {
  return useHouseholdMutation((input: JoinHouseholdInput) =>
    api<WireMyHousehold>("/households/join", { method: "POST", body: input }),
  );
}

/** Encrypts the home on this phone and saves it. Admins only; the server says no otherwise. */
export function useSetHome() {
  const queryClient = useQueryClient();
  const userId = authClient.useSession().data?.user.id;
  return useMutation({
    mutationFn: async ({ home }: { home: LatLng }) => {
      const current = queryClient.getQueryData<MyHousehold>(householdKey(userId));
      if (!current) throw new Error("Household not loaded yet");
      const saved = await saveHome(current, home);
      return openHousehold(saved, await getDeviceId());
    },
    onSuccess: (mine) => queryClient.setQueryData(householdKey(userId), mine),
    onError: (err) => {
      // 409: the key changed on another phone. Refetch so the retry uses it.
      if (err instanceof ApiError && err.status === 409) {
        void queryClient.invalidateQueries({ queryKey: householdKey(userId) });
      }
    },
  });
}

function useHouseholdMutation<T>(request: (input: T) => Promise<WireMyHousehold>) {
  const queryClient = useQueryClient();
  const userId = authClient.useSession().data?.user.id;
  return useMutation({
    mutationFn: async (input: T) => {
      const mine = await request(input);
      // A failure here shouldn't undo the join: the device can register later.
      await registerThisDevice().catch(() => {});
      return openHousehold(mine, await getDeviceId());
    },
    onSuccess: (mine) => queryClient.setQueryData(householdKey(userId), mine),

    onError: (err) => {
      if (err instanceof ApiError && err.status === 409) {
        void queryClient.invalidateQueries({ queryKey: householdKey(userId) });
      }
    },
  });
}
