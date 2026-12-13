import * as IntentLauncher from "expo-intent-launcher";
import * as Location from "expo-location";
import * as Notifications from "expo-notifications";
import { Linking } from "react-native";

export async function requestNotifications(): Promise<boolean> {
  try {
    const res = await Notifications.requestPermissionsAsync();
    return res.granted;
  } catch {
    return false;
  }
}

export async function requestForegroundLocation(): Promise<boolean> {
  try {
    const res = await Location.requestForegroundPermissionsAsync();
    return res.granted;
  } catch {
    return false;
  }
}


export async function requestBackgroundLocation(): Promise<boolean> {
  try {
    const fg = await Location.getForegroundPermissionsAsync();

    if (!fg.granted && !(await requestForegroundLocation())) return false;

    const res = await Location.requestBackgroundPermissionsAsync();
    return res.granted;
  } catch {
    return false;
  }
}

/** Opens the system battery-optimisation list; falls back to app settings. */
export async function openBatterySettings(): Promise<void> {
  try {
    await IntentLauncher.startActivityAsync(IntentLauncher.ActivityAction.IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
  } catch {
    await Linking.openSettings();
  }
}


export type PositionFix = { lat: number; lng: number; accuracyM: number | null };

/**
 * Why there's no fix, so the UI can say something useful:
 * - `denied`: permission refused (`canAskAgain` false means only Settings can fix it)
 * - `services-off`: the phone's location toggle is off and the user kept it off
 * - `unavailable`: no fix in time (deep indoors, no GPS, airplane mode)
 */
export type PositionResult =
  | { ok: true; fix: PositionFix }
  | { ok: false; reason: "denied"; canAskAgain: boolean }
  | { ok: false; reason: "services-off" | "unavailable" };

/** expo-location has no timeout; indoors a fresh fix can take forever. */
const FIX_TIMEOUT_MS = 12_000;
/** A last-known fix this recent is good enough when a fresh one times out. */
const LAST_KNOWN_MAX_AGE_MS = 2 * 60_000;

export async function currentPosition(): Promise<PositionResult> {
  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    
    if (!perm.granted) return { ok: false, reason: "denied", canAskAgain: perm.canAskAgain };

    if (!(await Location.hasServicesEnabledAsync())) {
      // Android shows its "Turn on location" dialog; rejects if the user says no.
      try {
        await Location.enableNetworkProviderAsync();
      } catch {
        return { ok: false, reason: "services-off" };
      }
    }

    const fresh = await withTimeout(
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
      FIX_TIMEOUT_MS,
    ).catch(() => null);

    const p = fresh ?? (await Location.getLastKnownPositionAsync({ maxAge: LAST_KNOWN_MAX_AGE_MS }));
    if (!p) return { ok: false, reason: "unavailable" };
    return { ok: true, fix: { lat: p.coords.latitude, lng: p.coords.longitude, accuracyM: p.coords.accuracy } };
  } catch {
    return { ok: false, reason: "unavailable" };
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}
