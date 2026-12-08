import type { CreateHouseholdInput, JoinHouseholdInput, MyHousehold } from "@repo/validation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api, ApiError } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { deviceModel, getDeviceId, getPushToken } from "@/lib/device";

const householdKey = (userId: string | undefined) => ["household", userId] as const;

/** While waiting for approval, check this often so the screen moves on by itself. */
const PENDING_POLL_MS = 15_000;

export function useHousehold() {
  const userId = authClient.useSession().data?.user.id;
  return useQuery({
    queryKey: householdKey(userId),
    queryFn: () => api<MyHousehold>("/households/me"),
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
    api<MyHousehold>("/households", { method: "POST", body: input }),
  );
}

export function useJoinHousehold() {
  return useHouseholdMutation((input: JoinHouseholdInput) =>
    api<MyHousehold>("/households/join", { method: "POST", body: input }),
  );
}


function useHouseholdMutation<T>(request: (input: T) => Promise<MyHousehold>) {
  const queryClient = useQueryClient();
  const userId = authClient.useSession().data?.user.id;
  return useMutation({
    mutationFn: async (input: T) => {
      const mine = await request(input);
      // A failure here shouldn't undo the join: the device can register later.
      await registerThisDevice().catch(() => {});
      return mine;
    },
    onSuccess: (mine) => queryClient.setQueryData(householdKey(userId), mine),

    onError: (err) => {
      if (err instanceof ApiError && err.status === 409) {
        void queryClient.invalidateQueries({ queryKey: householdKey(userId) });
      }
    },
  });
}

async function registerThisDevice() {
  const [deviceId, expoPushToken] = await Promise.all([getDeviceId(), getPushToken()]);
  await api("/devices/register", {
    method: "POST",
    body: { deviceId, model: deviceModel(), expoPushToken },
  });
}
