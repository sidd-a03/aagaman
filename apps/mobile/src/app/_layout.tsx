import {
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_700Bold,
} from "@expo-google-fonts/dm-sans";
import { Fraunces_600SemiBold } from "@expo-google-fonts/fraunces";
import { NotoSansBengali_600SemiBold } from "@expo-google-fonts/noto-sans-bengali";
import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import { QueryClientProvider } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider as NavigationThemeProvider,
  SplashScreen,
  Stack,
} from "expo-router";
import { StatusBar } from "expo-status-bar";
import { PressablesConfig } from "pressto";
import { useEffect, useMemo } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AppToaster } from "@/components/Toaster";
import { ArrivalSheetHost } from "@/sheets/ArrivalSheet";
import { usePhase } from "@/lib/auth";
import { queryClient } from "@/lib/query";
// Defines the background task at startup; must stay a top-level import.
import { sendHeartbeat, startHeartbeat } from "@/lib/heartbeat";
import { useApp } from "@/store/app";
import { ThemeProvider, useTheme } from "@/theme";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Fraunces_600SemiBold,
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_700Bold,
    NotoSansBengali_600SemiBold,
  });
  const preference = useApp((s) => s.themePreference);
  const ready = fontsLoaded || !!fontError;

  // The splash stays up until fonts load here and the session is read in Shell.
  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardProvider>
        <SafeAreaProvider>
          <QueryClientProvider client={queryClient}>
            <ThemeProvider preference={preference}>
              <Shell />
            </ThemeProvider>
          </QueryClientProvider>
        </SafeAreaProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}

function Shell() {
  const t = useTheme();
  const phase = usePhase();

  const signedIn = phase !== null && phase !== "signedOut";
  
  useEffect(() => {
    if (!signedIn) return;
    startHeartbeat().catch(() => {});
    sendHeartbeat().catch(() => {});
  }, [signedIn]);

  const sessionKnown = phase !== null;
  
  useEffect(() => {
    if (sessionKnown) SplashScreen.hideAsync();
  }, [sessionKnown]);

  const navTheme = useMemo(() => {
    const base = t.scheme === "dark" ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        background: t.colors.bg,
        card: t.colors.surface,
        text: t.colors.ink,
        border: t.colors.border,
        primary: t.colors.accent,
      },
    };
  }, [t]);

  if (phase === null) return null;

  const onboarding = phase === "noHousehold" || phase === "pending" || phase === "permissions";

  return (
    <NavigationThemeProvider value={navTheme}>
      <PressablesConfig
        animationType="spring"
        animationConfig={t.motion.press.spring}
        config={{ minScale: t.motion.press.buttonScale }}
        defaultProps={{ rippleColor: "transparent" }}
      >
        <BottomSheetModalProvider>
          <StatusBar style={t.scheme === "dark" ? "light" : "dark"} />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.colors.bg } }}>
            <Stack.Protected guard={phase === "signedOut"}>
              <Stack.Screen name="(auth)" />
            </Stack.Protected>
            <Stack.Protected guard={onboarding}>
              <Stack.Screen name="(onboarding)" />
            </Stack.Protected>
            <Stack.Protected guard={phase === "ready"}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="settings" />
            </Stack.Protected>
          </Stack>
          {phase === "ready" ? <ArrivalSheetHost /> : null}
          <AppToaster />
        </BottomSheetModalProvider>
      </PressablesConfig>
    </NavigationThemeProvider>
  );
}
