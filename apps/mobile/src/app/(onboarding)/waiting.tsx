import { useMemo } from "react";
import { View } from "react-native";

import { Button } from "@/components/Button";
import { Glow } from "@/components/Glow";
import { Lantern } from "@/components/Illustrations";
import { Screen } from "@/components/Screen";
import { Text } from "@/components/Text";
import { useHousehold } from "@/hooks/useHousehold";
import { adminOf } from "@/lib/domain/members";
import { notBuilt } from "@/lib/mock/notBuilt";
import { makeStyles, useTheme } from "@/theme";

/** Shown while the admin decides. Moves on by itself once they let us in. */
export default function Waiting() {
  const t = useTheme();
  const s = useStyles();
  const snapshot = useHousehold().data?.snapshot;
  // TODO: DELETE /members/me while pending, then refetch.
  const cancelJoin = () => notBuilt("DELETE /members/me");
  const admin = useMemo(() => (snapshot ? adminOf(snapshot.members) : undefined), [snapshot]);

  return (
    <Screen footer={<Button label="Use a different code" variant="ghost" onPress={cancelJoin} />}>
      <View style={s.center}>
        <View style={s.art}>
          <Glow size={t.size.illustration * 2} mode="loop" />
          <Lantern />
        </View>
        <Text variant="title" align="center" accessibilityLiveRegion="polite">
          Waiting for {admin?.displayName ?? "your family"} to let you in
        </Text>
        <Text color="inkSoft" align="center">
          {snapshot ? `You asked to join ${snapshot.household.name}. ` : ""}This screen moves on by itself.
        </Text>
      </View>
    </Screen>
  );
}

const useStyles = makeStyles((t) => ({
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: t.space.md },
  art: { marginBottom: t.space.xl },
}));
