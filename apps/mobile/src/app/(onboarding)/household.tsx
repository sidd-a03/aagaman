import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import {
  createHouseholdSchema,
  HOUSEHOLD_NAME_MAX,
  joinHouseholdSchema,
} from "@repo/validation";
import { House, Key, type Icon as PhosphorIcon } from "phosphor-react-native";
import { useState, type RefObject } from "react";
import { View } from "react-native";

import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { CodeInput } from "@/components/CodeInput";
import { Screen } from "@/components/Screen";
import { Sheet } from "@/components/Sheet";
import { Text } from "@/components/Text";
import { TextField } from "@/components/TextField";
import { useCreateHousehold, useJoinHousehold } from "@/hooks/useHousehold";
import { useSheet } from "@/hooks/useSheet";
import { errorMessage } from "@/lib/api";
import { useSessionUser } from "@/lib/auth";
import { makeStyles, useTheme } from "@/theme";

export default function CreateOrJoin() {
  const s = useStyles();
  const name = useSessionUser()?.name.split(" ")[0];
  const { modal: createRef, open: openCreate } = useSheet();
  const { modal: joinRef, open: openJoin } = useSheet();

  return (
    <Screen>
      <View style={s.head}>
        <Text variant="title" accessibilityRole="header">
          {name ? `Welcome, ${name}` : "Welcome"}
        </Text>
        <Text color="inkSoft">{"Set up home for your family, or join the one they've made."}</Text>
      </View>
      <View style={s.cards}>
        <ChoiceCard
          icon={House}
          title="Start a new home"
          body="You'll invite your family with a short code."
          onPress={() => openCreate(undefined)}
        />
        <ChoiceCard
          icon={Key}
          title="Join with a code"
          body="Ask whoever set up Aagaman for the 6-letter code."
          onPress={() => openJoin(undefined)}
        />
      </View>
      <CreateSheet ref={createRef} />
      <JoinSheet ref={joinRef} />
    </Screen>
  );
}

function ChoiceCard({
  icon: Icon,
  title,
  body,
  onPress,
}: {
  icon: PhosphorIcon;
  title: string;
  body: string;
  onPress: () => void;
}) {
  const t = useTheme();
  const s = useStyles();
  return (
    <Card onPress={onPress} accessibilityLabel={title} style={s.card}>
      <View style={s.iconWell}>
        <Icon size={t.size.iconLarge} color={t.colors.accent} />
      </View>
      <Text variant="heading">{title}</Text>
      <Text color="inkSoft">{body}</Text>
    </Card>
  );
}

function CreateSheet({ ref }: { ref: RefObject<BottomSheetModal | null> }) {
  const [name, setName] = useState("Our home");
  const create = useCreateHousehold();
  const parsed = createHouseholdSchema.safeParse({ name });

  const submit = () => {
    if (!parsed.success || create.isPending) return;
    create.mutate(parsed.data);
  };

  return (
    <Sheet
      ref={ref}
      title="Name your home"
      subtitle="Everyone in the family will see this."
      onDismiss={() => create.reset()}
    >
      <TextField
        label="Home name"
        value={name}
        onChangeText={(next) => {
          setName(next);
          create.reset();
        }}
        maxLength={HOUSEHOLD_NAME_MAX}
        autoFocus
        onSubmitEditing={submit}
        error={create.error ? errorMessage(create.error) : null}
      />
      <Button
        label="Create home"
        onPress={submit}
        loading={create.isPending}
        disabled={!parsed.success}
      />
    </Sheet>
  );
}

function JoinSheet({ ref }: { ref: RefObject<BottomSheetModal | null> }) {
  const [code, setCode] = useState("");
  const join = useJoinHousehold();
  const parsed = joinHouseholdSchema.safeParse({ inviteCode: code });

  // On success the member is pending and usePhase() moves to the waiting screen.
  const submit = () => {
    if (!parsed.success || join.isPending) return;
    join.mutate(parsed.data);
  };

  return (
    <Sheet
      ref={ref}
      title="Join with a code"
      subtitle="Type the code your family shared."
      onDismiss={() => {
        setCode("");
        join.reset();
      }}
    >
      <CodeInput
        autoFocus
        value={code}
        onChange={(next) => {
          setCode(next);
          join.reset();
        }}
      />
      {join.error ? (
        <Text variant="caption" color="danger" accessibilityLiveRegion="polite">
          {errorMessage(join.error)}
        </Text>
      ) : null}
      <Button
        label="Ask to join"
        onPress={submit}
        loading={join.isPending}
        disabled={!parsed.success}
      />
    </Sheet>
  );
}

const useStyles = makeStyles((t) => ({
  head: { gap: t.space.xs, paddingTop: t.space.xxxl, paddingBottom: t.space.xl },
  cards: { gap: t.space.md },
  card: { gap: t.space.xs, paddingVertical: t.space.xl },
  iconWell: {
    width: t.space.huge,
    height: t.space.huge,
    borderRadius: t.radius.full,
    backgroundColor: t.colors.accentSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: t.space.xs,
  },
}));
