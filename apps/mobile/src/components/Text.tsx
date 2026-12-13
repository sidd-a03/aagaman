import { Text as RNText, type TextProps as RNTextProps } from "react-native";

import { useTheme, type ColorTokens, type TypeVariant } from "@/theme";

export type TextProps = RNTextProps & {
  variant?: TypeVariant;
  color?: keyof ColorTokens;
  align?: "left" | "center" | "right";
};

export function Text({ variant = "body", color = "ink", align, style, ...rest }: TextProps) {
  const t = useTheme();
  return (
    <RNText
      {...rest}
      maxFontSizeMultiplier={1.4}
      style={[t.type[variant], { color: t.colors[color] }, align && { textAlign: align }, style]}
    />
  );
}
