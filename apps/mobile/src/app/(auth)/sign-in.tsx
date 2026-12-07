import { FingerprintIcon, GoogleLogoIcon } from "phosphor-react-native";
import { useState } from "react";
import { View } from "react-native";

import { Button } from "@/components/Button";
import { PorchArc } from "@/components/Illustrations";
import { Screen } from "@/components/Screen";
import { Text } from "@/components/Text";
import { toast } from "@/lib/toast";
import { useApp } from "@/store/app";
import { makeStyles } from "@/theme";

type Method = "google" | "passkey";

export default function SignIn() {
  const s = useStyles();
  const signInWithGoogle = useApp((st) => st.signInWithGoogle);
  const signInWithPasskey = useApp((st) => st.signInWithPasskey);
  const [busy, setBusy] = useState<Method | null>(null);

  const run = async (method: Method) => {
    setBusy(method);
    try {
      if (method === "google") await signInWithGoogle();
      else {
        const res = await signInWithPasskey();
        if (!res.ok) toast.error("Couldn't sign in with a passkey. Try Google instead.");
      }
    } finally {
      setBusy(null);
    }
  };

  return (
    <Screen
      footer={
        <>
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
        </>
      }
    >
      <View style={s.center}>
        <PorchArc />
        <Text variant="display" align="center" accessibilityRole="header">
          Aagaman
        </Text>
        <Text variant="wordmarkBengali" color="inkSoft" align="center">
          আগমন
        </Text>
      </View>
    </Screen>
  );
}

const useStyles = makeStyles((t) => ({
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: t.space.xs },
}));