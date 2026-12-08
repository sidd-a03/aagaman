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


export async function currentPosition(): Promise<{
  lat: number;
  lng: number;
  accuracyM: number | null;
} | null> {
  try {
    if (!(await requestForegroundLocation())) return null;
    const p = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Highest });
    return { lat: p.coords.latitude, lng: p.coords.longitude, accuracyM: p.coords.accuracy };
  } catch {
    return null;
  }
}
