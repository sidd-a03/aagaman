import type { ReactNode } from "react";
import { PressableScale } from "pressto";

import { makeStyles, useTheme } from "@/theme";

type Props = {
  onPress: () => void;
  accessibilityLabel: string;
  children: ReactNode;
  /** Transparent background, e.g. when the child is an avatar. */
  bare?: boolean;
};

export function IconButton({ onPress, accessibilityLabel, children, bare }: Props) {
  const t = useTheme();
  const s = useStyles();
  return (
    <PressableScale
      onPress={onPress}
      config={{ minScale: t.motion.press.buttonScale }}
      hitSlop={t.hitSlop}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={[s.base, bare && s.bare]}
    >
      {children}
    </PressableScale>
  );
}

const useStyles = makeStyles((t) => ({
  base: {
    width: t.size.iconButton,
    height: t.size.iconButton,
    borderRadius: t.radius.full,
    backgroundColor: t.colors.surfaceSunk,
    alignItems: "center",
    justifyContent: "center",
  },
  bare: { backgroundColor: "transparent" },
}));
