// Gesture handler must load before navigation modules (Expo Router requirement).
import { GestureHandlerRootView } from "react-native-gesture-handler";
import "../global.css";
import { PressStart2P_400Regular } from "@expo-google-fonts/press-start-2p";
import { useFonts } from "expo-font";
import { Stack, ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { I18nManager } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { startAds } from "@/lib/ads";
import { loadLanguage } from "@/lib/i18n";
import { navigationThemes, useAppColorScheme } from "@/lib/theme";

// The game is laid out left to right on every phone: the stick is on the left and fire on the right,
// whatever language the phone is in.
I18nManager.allowRTL(false);
I18nManager.forceRTL(false);

export default function RootLayout() {
  const scheme = useAppColorScheme();
  const [fontsReady, fontError] = useFonts({
    PressStart2P_400Regular,
    Handjet_700Bold: require("@expo-google-fonts/handjet/700Bold/Handjet_700Bold.ttf"),
  });

  useEffect(() => {
    loadLanguage();
    startAds();
  }, []);

  if (!fontsReady && !fontError) return null;

  return (
    // Native gesture components need this root, and Expo Router does not provide it.
    <GestureHandlerRootView style={{ flex: 1, direction: "ltr" }}>
      <SafeAreaProvider>
        <ThemeProvider value={navigationThemes[scheme]}>
          <StatusBar style="light" hidden />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: navigationThemes[scheme].colors.background } }} />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
