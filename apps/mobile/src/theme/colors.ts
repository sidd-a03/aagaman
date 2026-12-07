/**
 * Colour tokens. The only place in the app where hex values live.
 * `light` and `dark` must always have identical keys.
 */

const lightColors = {
  bg: "#FBF7F0",
  surface: "#FFFDF9",
  surfaceSunk: "#F3ECE1",
  border: "#E8DFD2",
  ink: "#2B2420",
  inkSoft: "#6E645B",
  inkFaint: "#9A9086",
  accent: "#A8502E",
  onAccent: "#FFFFFF",
  accentSoft: "#F6E3D9",
  glow: "#F2B441",
  glowSoft: "#FCEFD2",
  home: "#3F7350",
  homeSoft: "#E3EEE5",
  away: "#8C8A86",
  awaySoft: "#EEEBE6",
  danger: "#B3261E",
  /** Backdrop behind sheets: ink at 40%. */
  scrim: "rgba(43, 36, 32, 0.4)",
  /** Sheet shadow colour (light mode only). */
  shadow: "#2B2420",
  /** Outline drawn around avatars on the map. */
  markerOutline: "#FFFFFF",
  /** Fill of the home area ring on the map: accent at 6%. */
  zoneFill: "rgba(168, 80, 46, 0.06)",
  /** Map style colours (see mapStyle.ts). */
  mapLand: "#F1EBE1",
  mapRoad: "#FFFFFF",
  mapRoadOutline: "#E8DFD2",
  mapWater: "#CFDCDA",
  mapText: "#6E645B",
} as const;

export type ColorTokens = { [K in keyof typeof lightColors]: string };

const darkColors: ColorTokens = {
  bg: "#1C1917",
  surface: "#262220",
  surfaceSunk: "#2F2A27",
  border: "#3A3431",
  ink: "#F3EDE4",
  inkSoft: "#B3A89C",
  inkFaint: "#857B71",
  accent: "#E0815A",
  onAccent: "#1C1917",
  accentSoft: "#3D2A22",
  glow: "#F2B441",
  glowSoft: "#3A2F1C",
  home: "#86B48F",
  homeSoft: "#22302A",
  away: "#9A948C",
  awaySoft: "#2C2926",
  danger: "#F2867E",
  scrim: "rgba(0, 0, 0, 0.5)",
  shadow: "#000000",
  markerOutline: "#FFFFFF",
  zoneFill: "rgba(224, 129, 90, 0.08)",
  mapLand: "#22201E",
  mapRoad: "#2F2A27",
  mapRoadOutline: "#3A3431",
  mapWater: "#1E2A2B",
  mapText: "#857B71",
};

export const light: ColorTokens = lightColors;
export const dark: ColorTokens = darkColors;

/**
 * Warm avatar palette. Members pick one when they join; stored as the key so
 * the server never has to know about hex values.
 */
export const avatarColors = {
  terracotta: "#A8502E",
  marigold: "#D99A2B",
  sage: "#5E8A68",
  clay: "#C98B6B",
  plum: "#8A5A6B",
  teal: "#4D7C80",
} as const;

export type AvatarColor = keyof typeof avatarColors;

/** Initials are drawn on top of the avatar colour in this ink. */
export const avatarInk = "#FFFDF9";
