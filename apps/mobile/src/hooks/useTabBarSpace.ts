import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTheme } from "@/theme";

/**
 * The floating tab bar sits over the bottom of each tab screen. Returns where
 * it sits (`bottom`, its gap above the safe area) and how much room content
 * needs to scroll clear of it (`space`).
 */
export function useTabBarSpace() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const bottom = insets.bottom + t.space.sm;
  return { bottom, space: bottom + t.size.tabBar + t.space.xl };
}
