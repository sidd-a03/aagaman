import type { TextStyle } from "react-native";

/** Font family names as registered with expo-font in the root layout. */
export const fonts = {
  display: "Fraunces_600SemiBold",
  sans: "DMSans_400Regular",
  sansMedium: "DMSans_500Medium",
  sansBold: "DMSans_700Bold",
  bengali: "NotoSansBengali_600SemiBold",
} as const;

type TypeToken = Pick<TextStyle, "fontFamily" | "fontSize" | "lineHeight" | "letterSpacing">;

export const type = {
  display: { fontFamily: fonts.display, fontSize: 34, lineHeight: 40, letterSpacing: -0.4 },
  title: { fontFamily: fonts.display, fontSize: 24, lineHeight: 30, letterSpacing: -0.2 },
  heading: { fontFamily: fonts.sansBold, fontSize: 18, lineHeight: 24 },
  body: { fontFamily: fonts.sans, fontSize: 16, lineHeight: 22 },
  bodyStrong: { fontFamily: fonts.sansMedium, fontSize: 16, lineHeight: 22 },
  label: { fontFamily: fonts.sansMedium, fontSize: 14, lineHeight: 18 },
  /** Button labels: bold so they read clearly on the accent fill. */
  button: { fontFamily: fonts.sansBold, fontSize: 16, lineHeight: 20 },
  caption: { fontFamily: fonts.sans, fontSize: 12, lineHeight: 16 },
  /** The only ALL CAPS text in the app: the 6-character invite code. */
  code: { fontFamily: fonts.sansBold, fontSize: 32, lineHeight: 40, letterSpacing: 4 },
  /** Bengali wordmark under "Aagaman". */
  wordmarkBengali: { fontFamily: fonts.bengali, fontSize: 16, lineHeight: 24 },
} as const satisfies Record<string, TypeToken>;

export type TypeVariant = keyof typeof type;
