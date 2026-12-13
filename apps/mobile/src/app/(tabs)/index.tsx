import { router } from "expo-router";
import { PressableScale } from "pressto";
import { useMemo } from "react";
import { ScrollView, View } from "react-native";

import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { EmptyState } from "@/components/EmptyState";
import { IconButton } from "@/components/IconButton";
import { Doorway, Gate } from "@/components/Illustrations";
import { Screen } from "@/components/Screen";
import { Section } from "@/components/Section";
import { StatusChip } from "@/components/StatusChip";
import { StatusSentence } from "@/components/StatusSentence";
import { Text } from "@/components/Text";
import { useHousehold } from "@/hooks/useHousehold";
import { useNow } from "@/hooks/useNow";
import { useSheet } from "@/hooks/useSheet";
import { RECENT_ARRIVALS_LIMIT } from "@/lib/domain/constants";
import { formatDistance } from "@/lib/domain/format";
import {
  approvedMembers,
  distanceFromHome,
  memberStatus,
  statusSentence,
} from "@/lib/domain/members";
import type { DisplayStatus, Member } from "@/lib/domain/types";
import { ArrivalList, ArrivalsSheet } from "@/sheets/ArrivalsSheet";
import { InviteCodeSheet } from "@/sheets/InviteCodeSheet";
import { MemberSheet } from "@/sheets/MemberSheet";
import { makeStyles, useTheme } from "@/theme";

export default function HomeTab() {
  const t = useTheme();
  const s = useStyles();
  const now = useNow();
  const mine = useHousehold().data;
  const snapshot = mine?.snapshot;
  const meId = mine?.meId;
  const me = snapshot?.members.find((m) => m.id === meId);
  const { modal: memberSheetRef, data: memberSheetData, open: openMemberSheet } = useSheet<string>();
  const { modal: allArrivalsRef, open: openAllArrivals } = useSheet();
  const { modal: inviteRef, open: openInvite } = useSheet();

  const view = useMemo(() => {
    if (!snapshot || !meId) return null;
    const people = approvedMembers(snapshot.members)
      // You first, then everyone else in the order they joined.
      .sort((a, b) => (a.id === meId ? -1 : b.id === meId ? 1 : a.createdAt.localeCompare(b.createdAt)))
      .map((m) => ({
        m,
        status: memberStatus(m.id, snapshot.devices, now),
        distance: distanceFromHome(m.id, snapshot.shares, snapshot.household.home),
      }));
    const arrivals = [...snapshot.arrivals].sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
    return {
      sentence: statusSentence(snapshot.members, snapshot.devices, meId, now),
      people,
      arrivals,
    };
  }, [snapshot, meId, now]);

  if (!snapshot || !view || !me) return null;
  const alone = view.people.length <= 1;

  return (
    <Screen scroll aboveTabBar edges={["top"]}>
      <View style={s.header}>
        <Text variant="label" color="inkSoft">
          {snapshot.household.name}
        </Text>
        <IconButton bare onPress={() => router.push("/settings")} accessibilityLabel="Settings">
          <Avatar name={me.displayName} image={me.image} color={me.avatarColor} size={t.size.avatarSm} />
        </IconButton>
      </View>

      <View style={s.sentence}>
        <StatusSentence parts={view.sentence} />
      </View>

      {alone ? (
        <Card style={s.alone}>
          <EmptyState
            illustration={<Doorway />}
            message="It's just you for now. Invite your family so you'll know when they're home."
            action={me.isAdmin ? { label: "Invite family", onPress: () => openInvite(undefined) } : undefined}
          />
        </Card>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={s.tilesScroll}
          contentContainerStyle={s.tiles}
        >
          {view.people.map(({ m, status, distance }) => (
            <MemberTile
              key={m.id}
              member={m}
              isMe={m.id === meId}
              status={status}
              distance={distance}
              onPress={() => openMemberSheet(m.id)}
            />
          ))}
        </ScrollView>
      )}

      <Section title="Recent arrivals">
        <Card flush>
          {view.arrivals.length === 0 ? (
            <View style={s.emptyArrivals}>
              <Gate size={t.size.avatarMd} />
              <Text variant="bodyStrong">No recent arrivals</Text>
              <Text color="inkSoft" align="center">
                When someone reaches the gate, it shows up here.
              </Text>
            </View>
          ) : (
            <ArrivalList arrivals={view.arrivals.slice(0, RECENT_ARRIVALS_LIMIT)} />
          )}
        </Card>
        {view.arrivals.length > RECENT_ARRIVALS_LIMIT ? (
          <Button label="See all" variant="ghost" onPress={() => openAllArrivals(undefined)} />
        ) : null}
      </Section>

      <MemberSheet ref={memberSheetRef} memberId={memberSheetData} />
      <ArrivalsSheet ref={allArrivalsRef} />
      <InviteCodeSheet ref={inviteRef} />
    </Screen>
  );
}

function MemberTile({
  member,
  isMe,
  status,
  distance,
  onPress,
}: {
  member: Member;
  isMe: boolean;
  status: DisplayStatus;
  distance: number | null;
  onPress: () => void;
}) {
  const t = useTheme();
  const s = useStyles();
  const name = isMe ? "You" : member.displayName;
  return (
    <PressableScale
      onPress={onPress}
      config={{ minScale: t.motion.press.cardScale }}
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${status === "nearby" ? "on the way" : status}${distance !== null ? `, ${formatDistance(distance)} away` : ""}`}
      style={s.tile}
    >
      <Avatar
        name={member.displayName}
        image={member.image}
        color={member.avatarColor}
        size={t.size.avatarMd}
        status={status}
      />
      <Text variant="bodyStrong" numberOfLines={1}>
        {name}
      </Text>
      <StatusChip status={status} style={s.tileChip} />
      {distance !== null && status !== "home" ? (
        <Text variant="caption" color="inkSoft">
          {formatDistance(distance)}
        </Text>
      ) : null}
    </PressableScale>
  );
}

const useStyles = makeStyles((t) => ({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: t.space.xs,
  },
  sentence: { paddingTop: t.space.md, paddingBottom: t.space.xl },
  tilesScroll: { marginHorizontal: -t.space.screen, marginBottom: t.space.xxl },
  tiles: { paddingHorizontal: t.space.screen, gap: t.space.xs },
  tile: {
    // At least a tile wide, wider when the chip needs it ("On the way").
    minWidth: t.size.tile,
    paddingHorizontal: t.space.xxs,
    alignItems: "center",
    gap: t.space.xs,
    paddingVertical: t.space.sm,
    borderRadius: t.radius.md,
  },
  tileChip: { alignSelf: "center" },
  emptyArrivals: { alignItems: "center", gap: t.space.xs, padding: t.space.xl },
  alone: { marginBottom: t.space.xxl },
}));
