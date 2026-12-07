import { FingerprintIcon, GoogleLogoIcon } from "phosphor-react-native";
import { useState } from "react";
import { View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { Button } from "@/components/Button";
import { PorchArc } from "@/components/Illustrations";
import { Screen } from "@/components/Screen";
import { Text } from "@/components/Text";
import { signInWithGoogle, signInWithPasskey } from "@/lib/auth";
import { toast } from "@/lib/toast";
import { makeStyles, useTheme } from "@/theme";

type Method = "google" | "passkey";

export default function SignIn() {
  const t = useTheme();
  const s = useStyles();
  const { delayMs, durationMs, rise } = t.motion.wordmark;

  const wordmarkIn = FadeInDown.delay(delayMs)
    .duration(durationMs)
    .easing(t.motion.easeOut)
    .withInitialValues({ opacity: 0, transform: [{ translateY: rise }] });
    
  const actions = t.motion.signInActions;
  const actionsIn = FadeInDown.delay(actions.delayMs)
    .duration(actions.durationMs)
    .easing(t.motion.easeOut)
    .withInitialValues({ opacity: 0, transform: [{ translateY: actions.rise }] });
  const [busy, setBusy] = useState<Method | null>(null);

  const run = async (method: Method) => {
    setBusy(method);
    try {
      const res = method === "google" ? await signInWithGoogle() : await signInWithPasskey();
      
      if (!res.ok && !res.cancelled) {
        toast.error(
          method === "google"
            ? "Couldn't sign in with Google. Check your connection and try again."
            : "No passkey found on this phone. Sign in with Google first, then add one in Settings.",
        );
      }
    } catch {
      toast.error("Couldn't reach Aagaman. Check your connection and try again.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <Screen
      footer={
        <Animated.View entering={actionsIn} style={s.actions}>
          <Button
            label="Continue with Google"
            icon={GoogleLogoIcon}
            onPress={() => run("google")}
            loading={busy === "google"}
            disabled={busy === "passkey"}
          />
          <Button
            label="Sign in with a passkey"
            icon={FingerprintIcon}
            variant="soft"
            onPress={() => run("passkey")}
            loading={busy === "passkey"}
            disabled={busy === "google"}
          />
        </Animated.View>
      }
    >
      <View style={s.center}>
        <PorchArc />
        <Animated.View entering={wordmarkIn} style={s.wordmark}>
          <Text variant="display" align="center" accessibilityRole="header">
            Aagaman
          </Text>
          <Text variant="wordmarkBengali" color="inkSoft" align="center">
            আগমন
          </Text>
        </Animated.View>
      </View>
    </Screen>
  );
}

const useStyles = makeStyles((t) => ({
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: t.space.xs },
  wordmark: { alignItems: "center", gap: t.space.xs },
  actions: { gap: t.space.xs },
}));