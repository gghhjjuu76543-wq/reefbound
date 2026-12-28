import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Hex mirror of the RGB channels in global.css — change a token in both places.
// A cartridge-era dive through sunken ruins, steered by a bubble. Motion verb: drift.
export const palette = {
  light: {
    background: "#051e1c",
    foreground: "#ecfff4",
    card: "#0a342e",
    cardForeground: "#ecfff4",
    primary: "#ff6230",
    primaryForeground: "#2b0a02",
    secondary: "#124a40",
    secondaryForeground: "#ecfff4",
    muted: "#0e3c35",
    mutedForeground: "#a0d6be",
    destructive: "#ff5448",
    destructiveForeground: "#280402",
    border: "#1e5c4e",
    input: "#124a40",
    gold: "#ffd23f",
    ink: "#02100f",
  },
  dark: {
    background: "#051e1c",
    foreground: "#ecfff4",
    card: "#0a342e",
    cardForeground: "#ecfff4",
    primary: "#ff6230",
    primaryForeground: "#2b0a02",
    secondary: "#124a40",
    secondaryForeground: "#ecfff4",
    muted: "#0e3c35",
    mutedForeground: "#a0d6be",
    destructive: "#ff5448",
    destructiveForeground: "#280402",
    border: "#1e5c4e",
    input: "#124a40",
    gold: "#ffd23f",
    ink: "#02100f",
  },
} as const;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)[ColorScheme];

/** The pixel face every word in the game is set in. */
export const pixelFont = "PressStart2P_400Regular";

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};
