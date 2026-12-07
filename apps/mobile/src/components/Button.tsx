import type { Icon as PhosphorIcon } from "phosphor-react-native";
import { PressableScale } from "pressto";
import { ActivityIndicator, View, type ViewStyle } from "react-native";

import { makeStyles, useTheme, type ColorTokens } from "@/theme";

import { Text } from "./Text";

export type ButtonVariant = "primary" | "soft" | "ghost" | "danger";

type Props = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: PhosphorIcon;
  loading?: boolean;
  disabled?: boolean;
  /** Full width is the default on mobile. */
  inline?: boolean;
  style?: ViewStyle;
  accessibilityHint?: string;
};

const FG: Record<ButtonVariant, keyof ColorTokens> = {
  primary: "onAccent",
  soft: "accent",
  ghost: "accent",
  danger: "danger",
};

export function Button({
  label,
  onPress,
  variant = "primary",
  icon: Icon,
  loading,
  disabled,
  inline,
  style,
  accessibilityHint,
}: Props) {
  const t = useTheme();
  const s = useStyles();
  const inactive = disabled || loading;
  const fg = t.colors[FG[variant]];

  return (
    <PressableScale
      onPress={onPress}
      disabled={inactive}
      config={{ minScale: t.motion.press.buttonScale }}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      style={[s.base, s[variant], !inline && s.block, inactive && s.inactive, style]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={s.row}>
          {Icon ? <Icon size={t.size.iconSmall} color={fg} weight="bold" /> : null}
          <Text variant="button" color={FG[variant]}>
            {label}
          </Text>
        </View>
      )}
    </PressableScale>
  );
}

const useStyles = makeStyles((t) => ({
  base: {
    height: t.size.button,
    borderRadius: t.radius.full,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: t.space.xl,
  },
  block: { alignSelf: "stretch" },
  row: { flexDirection: "row", alignItems: "center", gap: t.space.xs },
  primary: { backgroundColor: t.colors.accent },
  soft: { backgroundColor: t.colors.accentSoft },
  ghost: { backgroundColor: "transparent" },
  danger: { backgroundColor: "transparent" },
  inactive: { opacity: t.opacity.disabled },
}));
