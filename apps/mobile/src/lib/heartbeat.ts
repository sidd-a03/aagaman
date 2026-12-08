import type { HeartbeatResult } from "@repo/validation";
import * as BackgroundTask from "expo-background-task";
import * as TaskManager from "expo-task-manager";

import { api } from "./api";
import { authClient } from "./auth-client";
import { getDeviceId, getPushToken } from "./device";

export const HEARTBEAT_TASK = "aagaman-heartbeat";

const ONE_DAY_MIN = 24 * 60;

export async function sendHeartbeat(): Promise<HeartbeatResult | null> {
  const { data: session } = await authClient.getSession();
  if (!session) return null;

  const [deviceId, expoPushToken] = await Promise.all([getDeviceId(), getPushToken()]);
  return api<HeartbeatResult>("/devices/heartbeat", {
    method: "POST",
    body: expoPushToken ? { deviceId, expoPushToken } : { deviceId },
  });
}

TaskManager.defineTask(HEARTBEAT_TASK, async () => {
  try {
    await sendHeartbeat();
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch {
    // WorkManager retries on its own schedule.
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});


export async function startHeartbeat() {
  const status = await BackgroundTask.getStatusAsync();

  if (status !== BackgroundTask.BackgroundTaskStatus.Available) return;

  if (await TaskManager.isTaskRegisteredAsync(HEARTBEAT_TASK)) return;
  
  await BackgroundTask.registerTaskAsync(HEARTBEAT_TASK, { minimumInterval: ONE_DAY_MIN });
}

export async function stopHeartbeat() {
  if (await TaskManager.isTaskRegisteredAsync(HEARTBEAT_TASK)) {
    await BackgroundTask.unregisterTaskAsync(HEARTBEAT_TASK);
  }
}
