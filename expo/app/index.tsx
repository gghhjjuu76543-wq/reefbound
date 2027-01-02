import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, View, useWindowDimensions } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ART } from "@/components/game/art";
import { PixelButton } from "@/components/game/PixelButton";
import { PixelText } from "@/components/game/PixelText";
import { setSfxVolume, sfx, useMusic } from "@/lib/game/audio";
import { ENDLESS, getLevel, isEndless, LEVELS, WORLD_NAMES } from "@/lib/game/levels";
import { bestKey, takeDaily, useProgress, CONTROL_LABELS, type Controls } from "@/lib/game/progress";
import { DIFFICULTIES, RULES } from "@/lib/game/sim";
import { dayKey } from "@/lib/game/wallet";
import { tick } from "@/lib/haptics";
import { privacyOptions, privacyRequired } from "@/lib/ads";
import { setLanguage, useLanguage, useT } from "@/lib/i18n";
import { useReduceMotion } from "@/lib/motion";
import { useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

export default function DiveScreen() {
  const router = useRouter();
  const t = useT();
  const language = useLanguage();
  const [privacy, setPrivacy] = useState(false);
  useEffect(() => {
    privacyRequired().then(setPrivacy);
  }, []);
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const { width: W, height: H } = useWindowDimensions();
  const landscape = W > H;
  const [progress, update] = useProgress();
  const [picked, setPicked] = useState<number | null>(null);
  const wanted = picked ?? progress.lastLevel;
  const selected = isEndless(wanted) ? wanted : Math.min(wanted, progress.unlocked - 1);
  const level = getLevel(selected);
  const endless = isEndless(selected);
  const difficulty = progress.difficulty;

  const [focused, setFocused] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );
  useMusic("menu", focused, progress.music);
  useEffect(() => setSfxVolume(progress.sfx), [progress.sfx]);
  // Off, then four degrees of loudness.
  const louder = (v: number) => (v >= 1 ? 0 : Math.min(1, (Math.floor(v * 4) + 1) / 4));

  // The fish idles in the current while you choose.
  const reduce = useReduceMotion();
  const bob = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    bob.value = withRepeat(
      withSequence(withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.quad) }), withTiming(0, { duration: 1300, easing: Easing.inOut(Easing.quad) })),
      -1,
    );
  }, [bob, reduce]);
  const fishStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -6 + bob.value * 12 }, { rotate: `${-4 + bob.value * 8}deg` }] }));

  const gift = progress.daily.day < dayKey(new Date());
  const takeGift = () => {
    const got = takeDaily(progress);
    if (!got) return;
    sfx("star");
    update(got.change);
  };

  const dive = () => {
    update({ lastLevel: selected });
    router.push({ pathname: "/play", params: { level: String(selected), difficulty } });
  };

  const title = (
    <View className={landscape ? "gap-stack" : "items-center gap-stack"}>
      <PixelText size={landscape ? 20 : 24} className="text-gold" accessibilityRole="header">
        {t("REEF FRENZY")}
      </PixelText>
      <PixelText size={8} className="text-muted-foreground">
        {t(level.worldName).toUpperCase()} · {level.code} {t(level.name).toUpperCase()}
      </PixelText>
    </View>
  );
  const fish = (
    <Animated.View style={fishStyle}>
      <Image source={ART.fish} style={{ width: landscape ? 120 : 150, height: landscape ? Math.max(40, Math.min(96, H - 272)) : 120 }} contentFit="contain" accessibilityLabel="Your clownfish" />
    </Animated.View>
  );
  // Language, and the advert choice where the law asks for it. Landscape keeps them beside the tabs.
  const corner = (
    <>
      {gift ? <PixelButton label="DAILY GIFT" tone="gold" size={8} onPress={takeGift} /> : undefined}
      <PixelButton label={language === "ar" ? "English" : "عربي"} tone="quiet" size={10} onPress={() => setLanguage(language === "ar" ? "en" : "ar")} />
    </>
  );
  const levels = (
    <View className="gap-stack">
      <View className={cn("flex-row items-center gap-stack", landscape ? "pr-inset" : "px-margin")}>
        {[false, true].map((tab) => (
          <Pressable
            key={String(tab)}
            accessibilityRole="button"
            accessibilityState={{ selected: tab === endless }}
            onPress={() => {
              if (tab === endless) return;
              tick();
              setPicked(tab ? ENDLESS + level.world : LEVELS.find((l) => l.world === level.world)!.id);
            }}
            className={cn("min-h-[40px] flex-1 items-center justify-center rounded-control border-2 border-ink active:opacity-80", tab === endless ? "bg-gold" : "bg-card")}
          >
            <PixelText size={9} outline={false} className={tab === endless ? "text-primary-foreground" : "text-foreground"}>
              {t(tab ? "ENDLESS" : "LEVELS")}
            </PixelText>
          </Pressable>
        ))}
        {landscape ? corner : undefined}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: landscape ? 0 : 20, paddingRight: 20 }}>
        {(endless ? WORLD_NAMES.map((_, w) => getLevel(ENDLESS + w)) : LEVELS).map((l) => {
          const open = isEndless(l.id) || l.id < progress.unlocked;
          const on = l.id === selected;
          const best = progress.best[bestKey(l.id, difficulty)] ?? 0;
          return (
            <Pressable
              key={l.id}
              disabled={!open}
              accessibilityRole="button"
              accessibilityState={{ selected: on, disabled: !open }}
              accessibilityLabel={isEndless(l.id) ? `Endless dive in ${l.worldName}` : `Level ${l.code}, ${l.name}${open ? "" : ", locked"}`}
              onPress={() => {
                tick();
                setPicked(l.id);
              }}
              style={{ width: 136 }}
              className={cn("overflow-hidden rounded-card border-2 bg-card active:opacity-80", on ? "border-gold" : "border-ink", !open && "opacity-50")}
            >
              <View style={{ height: 62 }}>
                <Image source={ART.scene[l.world]} style={{ width: "100%", height: "100%" }} contentFit="cover" />
                {l.boss ? <Image source={ART.boss[l.world]} style={{ position: "absolute", right: 4, bottom: 2, width: 58, height: 46 }} contentFit="contain" /> : undefined}
                <View className="absolute left-[6px] top-[6px] rounded-control bg-ink/80 px-[5px] py-[3px]">
                  <PixelText size={8} outline={false} className={on ? "text-gold" : "text-foreground"}>
                    {isEndless(l.id) ? `WORLD ${l.world + 1}` : l.code}
                  </PixelText>
                </View>
              </View>
              <View className="gap-inline p-stack">
                <PixelText size={7} outline={false} numberOfLines={1}>
                  {t(isEndless(l.id) ? l.worldName : l.name).toUpperCase()}
                </PixelText>
                <PixelText size={7} outline={false} className="text-muted-foreground" numberOfLines={1}>
                  {!open ? t("LOCKED") : best ? `${t("BEST")} ${best}` : t(l.boss ? "BOSS" : "NEW")}
                </PixelText>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
  const difficulties = (
    <View className={cn("gap-stack", landscape ? "" : "px-margin")}>
      <View className="flex-row items-center justify-between">
        <PixelText size={8} className="text-muted-foreground">
          {t("DIFFICULTY")}
        </PixelText>
        {/* Down here so it never squeezes the level tabs. */}
        {privacy ? (
          <Pressable accessibilityRole="button" onPress={privacyOptions} hitSlop={12} className="active:opacity-80">
            <PixelText size={7} className="text-muted-foreground">
              {t("AD PRIVACY")}
            </PixelText>
          </Pressable>
        ) : undefined}
      </View>
      <View className="flex-row gap-stack">
        {DIFFICULTIES.map((d) => {
          const on = d === difficulty;
          return (
            <Pressable
              key={d}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${RULES[d].label}, ${RULES[d].hearts} hearts`}
              onPress={() => {
                tick();
                update({ difficulty: d });
              }}
              className={cn("min-h-[52px] flex-1 items-center justify-center gap-inline rounded-control border-2 px-inline py-stack active:opacity-80", on ? "border-ink bg-gold" : "border-ink bg-card")}
            >
              <PixelText size={9} outline={false} className={on ? "text-primary-foreground" : "text-foreground"}>
                {t(RULES[d].label).toUpperCase()}
              </PixelText>
              <View className="flex-row gap-[2px]">
                {Array.from({ length: RULES[d].hearts }, (_, i) => (
                  <Image key={i} source={ART.heart} style={{ width: 11, height: 10 }} contentFit="contain" />
                ))}
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
  const diveButton = (
    <View className={cn("gap-stack", landscape ? "" : "mx-margin")}>
      <PixelButton label={endless ? "DIVE ENDLESS" : `${t("DIVE")} ${level.code}`} size={14} onPress={dive} className={landscape ? "min-h-[48px]" : "min-h-[56px]"} />
      <View className="flex-row gap-stack">
        <PixelButton label="SHOP" tone="gold" className="flex-1" onPress={() => router.push("/shop")} />
        <PixelButton label={CONTROL_LABELS[progress.controls]} tone="quiet" size={7} className="flex-1" onPress={() => update({ controls: ((progress.controls + 1) % 3) as Controls })} />
      </View>
      <View className="flex-row gap-stack">
        <PixelButton label={`${t("MUSIC")} ${progress.music * 100}%`} tone="quiet" size={8} className="flex-1" onPress={() => update({ music: louder(progress.music) })} />
        <PixelButton label={`${t("SOUND")} ${progress.sfx * 100}%`} tone="quiet" size={8} className="flex-1" onPress={() => update({ sfx: louder(progress.sfx) })} />
      </View>
    </View>
  );

  return (
    <View className="flex-1 bg-background">
      <Image source={ART.scene[level.world]} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0 }} contentFit="cover" transition={200} />
      <LinearGradient
        colors={[`${colors.background}00`, `${colors.background}b3`, `${colors.background}f2`]}
        locations={[0, 0.45, 1]}
        style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0 }}
      />
      {landscape ? (
        <View
          className="flex-1 flex-row gap-group"
          style={{ paddingLeft: Math.max(insets.left, 20), paddingRight: Math.max(insets.right, 0), paddingTop: Math.max(insets.top, 16), paddingBottom: Math.max(insets.bottom, 16) }}
        >
          <View style={{ width: Math.min(300, W * 0.36) }} className="justify-between gap-inline">
            {title}
            <View className="items-center">{fish}</View>
            {diveButton}
          </View>
          <View className="flex-1 justify-center gap-margin">
            {levels}
            <View className="pr-margin">{difficulties}</View>
          </View>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ paddingTop: insets.top + 32, paddingBottom: insets.bottom + 32, gap: 32, flexGrow: 1, justifyContent: "space-between" }} showsVerticalScrollIndicator={false}>
          <View className="items-center gap-group px-margin">
            {title}
            {fish}
          </View>
          <View className="gap-margin">
            {levels}
            {difficulties}
            {diveButton}
          </View>
        </ScrollView>
      )}
      {landscape ? undefined : (
        <View style={{ position: "absolute", top: Math.max(insets.top, 8), right: Math.max(insets.right, 12) }} className="flex-row gap-stack">
          {corner}
        </View>
      )}
    </View>
  );
}
