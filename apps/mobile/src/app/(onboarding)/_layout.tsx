import { Stack } from "expo-router";

import { usePhase } from "@/lib/auth";

export default function OnboardingLayout() {
  const phase = usePhase();
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={phase === "noHousehold"}>
        <Stack.Screen name="household" />
      </Stack.Protected>
      <Stack.Protected guard={phase === "pending"}>
        <Stack.Screen name="waiting" />
      </Stack.Protected>
      <Stack.Protected guard={phase === "permissions"}>
        <Stack.Screen name="permissions" />
      </Stack.Protected>
    </Stack>
  );
}
