/**
 * Android skins that kill background work. One plain line per brand telling
 * the person exactly where to tap.
 */
type Hint = { brand: string; steps: string };

const HINTS: { match: RegExp; hint: Hint }[] = [
  {
    match: /xiaomi|redmi|poco/i,
    hint: { brand: "Redmi", steps: "Battery saver → No restrictions, and turn on Autostart" },
  },
  {
    match: /vivo|iqoo/i,
    hint: { brand: "Vivo", steps: "Battery → Background power consumption → Allow" },
  },
  {
    match: /realme/i,
    hint: { brand: "Realme", steps: "Battery usage → Allow background activity" },
  },
  {
    match: /oppo/i,
    hint: { brand: "Oppo", steps: "Battery usage → Allow background activity and Auto launch" },
  },
  {
    match: /oneplus/i,
    hint: { brand: "OnePlus", steps: "Battery → Battery optimisation → Don't optimise" },
  },
  {
    match: /samsung/i,
    hint: { brand: "Samsung", steps: "Battery → Unrestricted, and remove Aagaman from Sleeping apps" },
  },
];

const FALLBACK: Hint = { brand: "your phone", steps: "Battery → Unrestricted (or No restrictions)" };

export function batteryHint(manufacturer: string | null, model: string | null): Hint {
  const haystack = `${manufacturer ?? ""} ${model ?? ""}`;
  return HINTS.find((h) => h.match.test(haystack))?.hint ?? FALLBACK;
}
