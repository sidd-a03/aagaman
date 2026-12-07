import { createContext, useContext, useMemo, type ReactNode } from "react";
import { StyleSheet, useColorScheme, type ImageStyle, type TextStyle, type ViewStyle } from "react-native";

import { avatarColors, avatarInk, dark, light, type ColorTokens } from "./colors";
import { motion } from "./motion";
import { elevation, hitSlop, opacity, radius, size, space } from "./spacing";
import { fonts, type } from "./typography";

export type ThemePreference = "system" | "light" | "dark";

export type Theme = {
  scheme: "light" | "dark";
  colors: ColorTokens;
  type: typeof type;
  fonts: typeof fonts;
  space: typeof space;
  radius: typeof radius;
  size: typeof size;
  hitSlop: typeof hitSlop;
  elevation: typeof elevation;
  opacity: typeof opacity;
  motion: typeof motion;
  avatarColors: typeof avatarColors;
  avatarInk: string;
};

function buildTheme(scheme: "light" | "dark"): Theme {
  return {
    scheme,
    colors: scheme === "dark" ? dark : light,
    type,
    fonts,
    space,
    radius,
    size,
    hitSlop,
    elevation,
    opacity,
    motion,
    avatarColors,
    avatarInk,
  };
}

const themes = { light: buildTheme("light"), dark: buildTheme("dark") } as const;

const ThemeContext = createContext<Theme>(themes.light);

export function ThemeProvider({
  preference,
  children,
}: {
  preference: ThemePreference;
  children: ReactNode;
}) {
  const system = useColorScheme();
  const scheme = preference === "system" ? (system === "dark" ? "dark" : "light") : preference;
  return <ThemeContext.Provider value={themes[scheme]}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}

/**
 * `makeStyles(theme => ({ ... }))` returns a hook that gives a memoised
 * `StyleSheet.create` result for the current theme. One sheet per theme,
 * created lazily and cached for the life of the app.
 */
// The record constraint gives the factory a contextual type, so literals like
// "center" aren't widened to string.
type AnyStyle = ViewStyle | TextStyle | ImageStyle;

export function makeStyles<T extends Record<string, AnyStyle>>(factory: (theme: Theme) => T) {
  const cache = new Map<Theme["scheme"], T>();
  return function useStyles(): T {
    const theme = useTheme();
    return useMemo(() => {
      let sheet = cache.get(theme.scheme);
      if (!sheet) {
        sheet = StyleSheet.create(factory(theme));
        cache.set(theme.scheme, sheet);
      }
      return sheet;
    }, [theme]);
  };
}

export { avatarColors, type AvatarColor } from "./colors";
export type { ColorTokens } from "./colors";
export type { TypeVariant } from "./typography";
