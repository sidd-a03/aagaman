import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetScrollView,
  BottomSheetView,
  type BottomSheetBackdropProps,
} from "@gorhom/bottom-sheet";
import { useCallback, type ReactNode, type RefObject } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { makeStyles, useTheme } from "@/theme";

import { KeyboardSpacer } from "./KeyboardSpacer";
import { Text } from "./Text";

type Props = {
  ref: RefObject<BottomSheetModal | null>;
  title?: string;
  subtitle?: string;
  children: ReactNode;
  onDismiss?: () => void;
  /** Only for lists or the map editor. Everything else sizes to its content. */
  snapPoints?: (string | number)[];
  scrollable?: boolean;
  /** Let a child (e.g. a map) own drag gestures inside the sheet. */
  lockContentPan?: boolean;
  /** Arrival sheet: warm marigold wash instead of `surface`. */
  tone?: "surface" | "glow";
};

/**
 * The one overlay primitive. Every picker, confirmation and detail view is
 * one of these; the app never uses a modal or an alert.
 */
export function Sheet({
  ref,
  title,
  subtitle,
  children,
  onDismiss,
  snapPoints,
  scrollable,
  lockContentPan,
  tone = "surface",
}: Props) {
  const t = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        pressBehavior="close"
        style={[props.style, { backgroundColor: t.colors.scrim }]}
        opacity={1}
      />
    ),
    [t.colors.scrim],
  );

  const header =
    title || subtitle ? (
      <View style={s.header}>
        {title ? <Text variant="title">{title}</Text> : null}
        {subtitle ? (
          <Text variant="body" color="inkSoft">
            {subtitle}
          </Text>
        ) : null}
      </View>
    ) : null;

  const bottomPad = { paddingBottom: insets.bottom + t.space.md };

  return (
    <BottomSheetModal
      ref={ref}
      onDismiss={onDismiss}
      snapPoints={snapPoints}
      enableDynamicSizing={!snapPoints}
      enableContentPanningGesture={!lockContentPan}
      backdropComponent={renderBackdrop}
      backgroundStyle={[s.background, tone === "glow" && s.glow]}
      handleIndicatorStyle={s.handle}
      style={t.scheme === "light" ? s.shadow : undefined}
      topInset={insets.top}
      stackBehavior="push"
    >
      {scrollable ? (
        <BottomSheetScrollView contentContainerStyle={[s.content, bottomPad]}>
          {header}
          {children}
          <KeyboardSpacer />
        </BottomSheetScrollView>
      ) : (
        <BottomSheetView style={[s.content, bottomPad, snapPoints && s.fill]}>
          {header}
          {children}
          <KeyboardSpacer />
        </BottomSheetView>
      )}
    </BottomSheetModal>
  );
}

const useStyles = makeStyles((t) => ({
  background: {
    backgroundColor: t.colors.surface,
    borderTopLeftRadius: t.radius.lg,
    borderTopRightRadius: t.radius.lg,
  },
  glow: { backgroundColor: t.colors.glowSoft },
  handle: {
    width: t.size.handleWidth,
    height: t.size.handleHeight,
    backgroundColor: t.colors.border,
  },
  shadow: { shadowColor: t.colors.shadow, ...t.elevation.sheet },
  content: { paddingHorizontal: t.space.lg, paddingTop: t.space.xs, gap: t.space.md },
  fill: { flex: 1 },
  header: { gap: t.space.xxs, marginBottom: t.space.xxs },
}));
