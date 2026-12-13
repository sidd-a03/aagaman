import { Tabs, type BottomTabBarProps } from "expo-router/js-tabs";
import {
  House,
  MapTrifold,
  UsersThree,
  type Icon as PhosphorIcon,
} from "phosphor-react-native";
import { PressableScale } from "pressto";
import { StyleSheet, View } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import { Text } from "@/components/Text";
import { useHousehold } from "@/hooks/useHousehold";
import { useTabBarSpace } from "@/hooks/useTabBarSpace";
import { pendingMembers } from "@/lib/domain/members";
import { makeStyles, useTheme } from "@/theme";

const TABS: Record<string, { label: string; icon: PhosphorIcon }> = {
  index: { label: "Home", icon: House },
  map: { label: "Map", icon: MapTrifold },
  household: { label: "Family", icon: UsersThree },
};

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <TabBar {...props} />}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="map" />
      <Tabs.Screen name="household" />
    </Tabs>
  );
}

/**
 * A floating, see-through pill over the screen: glass without real blur
 * (that would need a native blur module). Translucent fill, a bright rim,
 * a sheen on the top half and a soft shadow outside it. Tab screens leave
 * room for it with useTabBarSpace().
 */
function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const t = useTheme();
  const s = useStyles();
  const { bottom, space } = useTabBarSpace();

  const mine = useHousehold().data;
  const members = mine?.snapshot.members ?? [];
  const isAdmin = members.find((m) => m.id === mine?.meId)?.isAdmin ?? false;
  const pendingCount = isAdmin ? pendingMembers(members).length : 0;

  // The map tab's content is its bottom sheet, which is surface-coloured.
  const under =
    state.routes[state.index]?.name === "map" ? t.colors.surface : t.colors.bg;

  return (
    <>
      <BottomFade color={under} height={space} fade={t.space.lg} />
      <View style={[s.float, { bottom }]} pointerEvents="box-none">
        <View style={s.pill} accessibilityRole="tablist">
          <GlassSheen color={t.colors.glassSheen} radius={t.size.tabBar / 2} />
          {state.routes.map((route, i) => {
            const tab = TABS[route.name];
            if (!tab) return null;
            const focused = state.index === i;
            const Icon = tab.icon;
            const color = focused ? t.colors.accent : t.colors.inkSoft;
            const badge = route.name === "household" && pendingCount > 0;

            return (
              <PressableScale
                key={route.key}
                style={[s.tab, focused && s.tabActive]}
                config={{ minScale: t.motion.press.buttonScale }}
                accessibilityRole="tab"
                accessibilityState={{ selected: focused }}
                accessibilityLabel={
                  badge ? `${tab.label}, ${pendingCount} waiting` : tab.label
                }
                onPress={() => {
                  const event = emitter.emit({
                    type: "tabPress",
                    target: route.key,
                    canPreventDefault: true,
                  });
                  if (!focused && !event.defaultPrevented)
                    navigateToTab(route.key);
                }}
              >
                <View>
                  <Icon
                    size={t.size.icon}
                    color={color}
                    weight={focused ? "fill" : "regular"}
                  />
                  {badge ? <View style={s.badge} /> : null}
                </View>
                <Text variant="label" color={focused ? "accent" : "inkSoft"}>
                  {tab.label}
                </Text>
              </PressableScale>
            );
          })}
        </View>
      </View>
    </>
  );
}

/**
 * Content scrolls under the floating bar. Without real blur, rows showing
 * through the glass collide with the tab labels, so the screen fades into
 * its own background just above the bar instead.
 */
function BottomFade({
  color,
  height,
  fade,
}: {
  color: string;
  height: number;
  fade: number;
}) {
  return (
    <Svg
      style={[StyleSheet.absoluteFill, { top: undefined, height }]}
      pointerEvents="none"
    >
      <Defs>
        <LinearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={color} stopOpacity={0} />
          <Stop offset={fade / height} stopColor={color} stopOpacity={1} />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill="url(#fade)" />
    </Svg>
  );
}

/** Light catching the top of the glass: bright at the rim, gone by the middle. */
function GlassSheen({ color, radius }: { color: string; radius: number }) {
  // react-native-svg drops the alpha of an rgba() stopColor on Android, so the
  // colour and its alpha go in separately.
  const [rgb, alpha] = splitAlpha(color);
  return (
    <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <LinearGradient id="sheen" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={rgb} stopOpacity={alpha} />
          <Stop offset="0.55" stopColor={rgb} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Rect
        x="0"
        y="0"
        width="100%"
        height="100%"
        rx={radius}
        ry={radius}
        fill="url(#sheen)"
      />
    </Svg>
  );
}

function splitAlpha(color: string): [string, number] {
  const m = /^rgba\(\s*(\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\s*\)$/.exec(color);
  return m ? [`rgb(${m[1]}, ${m[2]}, ${m[3]})`, Number(m[4])] : [color, 1];
}

const useStyles = makeStyles((t) => ({
  float: {
    position: "absolute",
    left: t.space.lg,
    right: t.space.lg,
  },
  pill: {
    flexDirection: "row",
    height: t.size.tabBar,
    padding: t.space.xxs,
    borderRadius: t.radius.full,
    backgroundColor: t.colors.glassFill,
    borderWidth: t.size.hairline,
    borderColor: t.colors.glassBorder,
    // boxShadow (unlike elevation) is drawn only outside the pill, so it
    // doesn't darken the see-through fill.
    boxShadow: `0 8px 24px ${t.colors.glassShadow}`,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: t.space.hair,
    borderRadius: t.radius.full,
  },
  tabActive: { backgroundColor: t.colors.glassActive },
  badge: {
    position: "absolute",
    top: 0,
    right: -t.size.statusGap,
    width: t.space.xs,
    height: t.space.xs,
    borderRadius: t.radius.full,
    backgroundColor: t.colors.glow,
    borderWidth: t.size.hairline,
    borderColor: t.colors.surface,
  },
}));
