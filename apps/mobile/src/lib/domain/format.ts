import { MUTE_FOREVER_ISO } from "./constants";
import type { LocationShare } from "./types";

/** "7:42 pm". Lowercase am/pm reads warmer than "PM". */
export function formatTime(iso: string): string {
  const d = new Date(iso);
  const h = d.getHours();
  const m = d.getMinutes().toString().padStart(2, "0");
  return `${h % 12 === 0 ? 12 : h % 12}:${m} ${h < 12 ? "am" : "pm"}`;
}

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function startOfDay(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/** "Today", "Yesterday", "Tomorrow", "Tuesday", "3 Dec". Works for past and future. */
export function formatDay(iso: string, now: Date): string {
  const d = new Date(iso);
  const days = Math.round((startOfDay(now) - startOfDay(d)) / 86_400_000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days === -1) return "Tomorrow";
  if (Math.abs(days) < 7) return WEEKDAYS[d.getDay()];
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

/** "7:42 pm" today, "Yesterday, 7:42 pm" otherwise. */
export function formatWhen(iso: string, now: Date): string {
  const day = formatDay(iso, now);
  return day === "Today" ? formatTime(iso) : `${day}, ${formatTime(iso)}`;
}

/** "Just now", "5 min ago", "2 hr ago", then falls back to the day. */
export function formatAgo(iso: string, now: Date): string {
  const min = Math.floor((now.getTime() - new Date(iso).getTime()) / 60_000);
  if (min < 1) return "Just now";
  if (min < 60) return `${min} min ago`;
  const hr = Math.floor(min / 60);
  if (hr < 12) return `${hr} hr ago`;
  return formatWhen(iso, now);
}

/** "400 m", "1.2 km", "12 km". Rounded so it never looks like telemetry. */
export function formatDistance(m: number): string {
  if (m < 1000) return `${Math.max(50, Math.round(m / 50) * 50)} m`;
  const km = m / 1000;
  return km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`;
}

/** "42 min left", "1 hr left", or "Until home". */
export function shareRemaining(share: LocationShare, now: Date): string {
  if (share.untilHome || !share.expiresAt) return "Until home";
  const min = Math.max(0, Math.ceil((new Date(share.expiresAt).getTime() - now.getTime()) / 60_000));
  if (min >= 60) return `${Math.floor(min / 60)} hr ${min % 60 ? `${min % 60} min ` : ""}left`;
  return `${min} min left`;
}

/** "Muted until Tuesday, 7:42 pm" / "Muted until you unmute". */
export function formatMutedUntil(mutedUntil: string, now: Date): string {
  if (mutedUntil === MUTE_FOREVER_ISO) return "Muted until you unmute";
  const day = formatDay(mutedUntil, now);
  return `Muted until ${day === "Today" ? formatTime(mutedUntil) : `${day}, ${formatTime(mutedUntil)}`}`;
}

/** For sentences: "at 7:42 pm", "yesterday at 7:42 pm", "on Tuesday at 7:42 pm". */
export function formatAt(iso: string, now: Date): string {
  const day = formatDay(iso, now);
  const time = `at ${formatTime(iso)}`;
  if (day === "Today") return time;
  if (day === "Yesterday") return `yesterday ${time}`;
  return `on ${day} ${time}`;
}
