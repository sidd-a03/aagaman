import * as ExpoDevice from "expo-device";
import {
  BatteryHigh,
  BellRinging,
  HouseLine,
  MapPin,
  NavigationArrow,
  type Icon as PhosphorIcon,
} from "phosphor-react-native";
import { useMemo, useState } from "react";
import { View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";

import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Screen } from "@/components/Screen";
import { StepDots } from "@/components/StepDots";
import { Text } from "@/components/Text";
import { useHousehold } from "@/hooks/useHousehold";
import { useSheet } from "@/hooks/useSheet";
import { batteryHint } from "@/lib/domain/battery";
import {
  openBatterySettings,
  requestBackgroundLocation,
  requestForegroundLocation,
  requestNotifications,
} from "@/lib/permissions";
import { EditZoneSheet } from "@/sheets/EditZoneSheet";
import { useApp } from "@/store/app";
import { makeStyles, useTheme } from "@/theme";

type Step = {
  key: string;
  icon: PhosphorIcon;
  title: string;
  reason: string;
  action: string;
  run: () => Promise<unknown>;
  note?: string;
};

export default function Permissions() {
  const t = useTheme();
  const s = useStyles();

  const mine = useHousehold().data;
  const me = mine?.snapshot.members.find((m) => m.id === mine.meId);
  
  const isAdmin = me?.isAdmin ?? false;
  const homeSet = !!mine?.snapshot.household.home;
  const finish = useApp((st) => st.finishPermissions);
  const { modal: zoneRef, open: openZone } = useSheet();
  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState(false);

  const steps = useMemo<Step[]>(() => {
    const hint = batteryHint(ExpoDevice.manufacturer, ExpoDevice.modelName);
    const list: Step[] = [
      {
        key: "notifications",
        icon: BellRinging,
        title: "Hear when family arrives",
        reason: "So your phone can ring when someone reaches the gate. Aagaman only sends arrivals, nothing else.",
        action: "Allow notifications",
        run: requestNotifications,
      },
      {
        key: "location",
        icon: MapPin,
        title: "Know when you're home",
        reason: "So your family knows you've arrived. Your exact spot is never shown unless you choose to share it.",
        action: "Allow location",
        run: requestForegroundLocation,
      },
      {
        key: "background",
        icon: NavigationArrow,
        title: "Let it work in your pocket",
        reason:
          "So Aagaman knows when you reach the gate. It only checks when you cross the home area, so the battery stays fine.",
        note: "On the next screen, choose “Allow all the time”.",
        action: "Open settings",
        run: requestBackgroundLocation,
      },
      {
        key: "battery",
        icon: BatteryHigh,
        title: "Keep Aagaman awake",
        reason: "Some phones put apps to sleep to save battery. Without this, your family might not hear you arrive.",
        note: `On ${hint.brand}: ${hint.steps}`,
        action: "Open battery settings",
        run: openBatterySettings,
      },
    ];
    if (isAdmin && !homeSet) {
      list.push({
        key: "home",
        icon: HouseLine,
        title: "Where's home?",
        reason: "Drop a pin on your gate. Everyone's arrivals are measured from here.",
        action: "Set home",
        run: async () => openZone(undefined),
      });
    }
    return list;
    // The step list is fixed for this visit; `homeSet` flipping mid-flow shouldn't drop a step.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  const step = steps[index];
  const last = index === steps.length - 1;
  const next = () => (last ? finish() : setIndex((i) => i + 1));

  const primary = async () => {
    setBusy(true);
    await step.run();
    setBusy(false);
    // The home step advances when the zone sheet saves, not on open.
    if (step.key !== "home") next();
  };

  const Icon = step.icon;

  return (
    <Screen
      footer={
        <>
          <Button label={step.action} onPress={primary} loading={busy} />
          <Button label="Not now" variant="ghost" onPress={next} />
        </>
      }
    >
      <View style={s.top}>
        <StepDots count={steps.length} index={index} />
      </View>
      <Animated.View key={step.key} entering={FadeIn} exiting={FadeOut} style={s.body}>
        <View style={s.iconCircle}>
          <Icon size={t.size.iconLarge} color={t.colors.accent} />
        </View>
        <Text variant="title" align="center" accessibilityRole="header">
          {step.title}
        </Text>
        <Text color="inkSoft" align="center" style={s.reason}>
          {step.reason}
        </Text>
        {step.note ? (
          <Card style={s.note}>
            <Text variant="bodyStrong" align="center">
              {step.note}
            </Text>
          </Card>
        ) : null}
      </Animated.View>
      <EditZoneSheet ref={zoneRef} onSaved={finish} />
    </Screen>
  );
}

const useStyles = makeStyles((t) => ({
  top: { paddingTop: t.space.xl },
  body: { flex: 1, alignItems: "center", justifyContent: "center", gap: t.space.md },
  iconCircle: {
    width: t.size.stepIcon,
    height: t.size.stepIcon,
    borderRadius: t.radius.full,
    backgroundColor: t.colors.glowSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: t.space.xs,
  },
  reason: { maxWidth: t.size.readable },
  note: { backgroundColor: t.colors.surfaceSunk, alignSelf: "stretch" },
}));
