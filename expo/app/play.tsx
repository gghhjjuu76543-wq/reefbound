import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState, Pressable, View, useWindowDimensions, type GestureResponderEvent, type ViewInstance } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ART } from "@/components/game/art";
import { GameView } from "@/components/game/GameView";
import { PixelButton } from "@/components/game/PixelButton";
import { PixelText } from "@/components/game/PixelText";
import { SHOP_ART } from "@/components/game/shopArt";
import { betweenRuns } from "@/lib/ads";
import { useLanguage, useT } from "@/lib/i18n";
import { bossTrack, levelTrack, setSfxVolume, sfx, useMusic } from "@/lib/game/audio";
import { NO_UPGRADES, type Upgrades } from "@/lib/game/gear";
import type { Loadout } from "@/lib/game/gear";
import { getLevel, isEndless, LEVELS } from "@/lib/game/levels";
import { bankCoins, bestKey, CONTROL_LABELS, loadProgress, recordWin, saveProgress, type Controls } from "@/lib/game/progress";
import { BOOST_LABELS, DIFFICULTIES, RULES, type Difficulty, type Fx, type Hud, type Input } from "@/lib/game/sim";
import { attachWebInput } from "@/lib/game/webInput";
import { impact, success, tick } from "@/lib/haptics";

const STICK = 54;
const FIRE = 44;
const BOMB = 28;
/** Two taps this close in time and place are a dash. */
const DOUBLE_MS = 300;
const DOUBLE_PX = 70;

export default function PlayScreen() {
  const params = useLocalSearchParams<{ level?: string; difficulty?: string }>();
  const router = useRouter();
  const t = useT();
  const language = useLanguage();
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();

  const [levelId, setLevelId] = useState(() => getLevel(Number(params.level) || 0).id);
  const difficulty: Difficulty = DIFFICULTIES.includes(params.difficulty as Difficulty) ? (params.difficulty as Difficulty) : "normal";
  const level = useMemo(() => getLevel(levelId), [levelId]);
  const endless = isEndless(levelId);

  const [run, setRun] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hud, setHud] = useState<Hud | null>(null);
  const [best, setBest] = useState(0);
  const [record, setRecord] = useState(false);

  // A sideways phone gets the whole screen; an upright one gets a screen above its controls, like a handheld.
  const landscape = W > H;
  const stageW = W;
  const stageH = landscape ? H : Math.round(Math.min(W * 0.75, H * 0.5));
  const stageY = landscape ? 0 : insets.top;
  const panelMid = stageY + stageH + (H - stageY - stageH - insets.bottom) / 2;
  const stickHome = landscape
    ? { x: Math.max(insets.left, 12) + 22 + STICK, y: H - Math.max(insets.bottom, 12) - 18 - STICK }
    : { x: 30 + STICK, y: panelMid };
  const fireHome = landscape
    ? { x: W - Math.max(insets.right, 12) - 26 - FIRE, y: H - Math.max(insets.bottom, 12) - 26 - FIRE }
    : { x: W - 34 - FIRE, y: panelMid };

  // Above the fire button when sideways, beside it when upright.
  const bombHome = landscape ? { x: fireHome.x - 80, y: fireHome.y - 46 } : { x: fireHome.x - FIRE - BOMB - 12, y: fireHome.y + 30 };
  const [loadout, setLoadout] = useState<Loadout | null>(null);
  const [music, setMusic] = useState(0);
  const [upgrades, setUpgrades] = useState<Upgrades>(NO_UPGRADES);
  const [controls, setControls] = useState<Controls>(0);
  useEffect(() => {
    loadProgress().then((p) => {
      setUpgrades(p.upgrades);
      setLoadout(p.loadout);
      setMusic(p.music);
      setSfxVolume(p.sfx);
      setControls(p.controls);
    });
  }, []);

  const input = useRef<Input>({ mx: 0, my: 0, fire: false });
  const touch = useRef({ stick: -1, ox: 0, oy: 0, sx: 0, sy: 0, fires: new Set<number>(), bombs: new Set<number>(), kx: 0, ky: 0, kf: false, kb: false });
  const lastTap = useRef({ at: 0, x: 0, y: 0 });
  const origin = useRef({ x: 0, y: 0 });
  const baseX = useSharedValue(stickHome.x);
  const baseY = useSharedValue(stickHome.y);
  const knobX = useSharedValue(0);
  const knobY = useSharedValue(0);
  const firing = useSharedValue(0);
  const homes = useRef({ stickHome, bombHome, W });
  homes.current = { stickHome, bombHome, W };

  useEffect(() => {
    if (touch.current.stick === -1) {
      baseX.value = stickHome.x;
      baseY.value = stickHome.y;
    }
  }, [stickHome.x, stickHome.y, baseX, baseY]);

  const merge = useCallback(() => {
    const t = touch.current;
    const held = t.stick !== -1;
    input.current.mx = held ? t.sx : t.kx;
    input.current.my = held ? t.sy : t.ky;
    input.current.fire = t.fires.size > 0 || t.kf;
    input.current.bomb = t.bombs.size > 0 || t.kb;
    firing.value = input.current.fire ? 1 : 0;
  }, [firing]);

  const press = useCallback(
    (id: number, x: number, y: number) => {
      const t = touch.current;
      const h = homes.current;
      const onBomb = Math.hypot(x - h.bombHome.x, y - h.bombHome.y) < BOMB + 10;
      const now = Date.now();
      const tap = lastTap.current;
      if (!onBomb) {
        if (now - tap.at < DOUBLE_MS && Math.hypot(x - tap.x, y - tap.y) < DOUBLE_PX) {
          input.current.dash = true;
          tap.at = 0;
        } else lastTap.current = { at: now, x, y };
      }
      if (x < h.W / 2) {
        if (t.stick !== -1) return;
        t.stick = id;
        const near = Math.hypot(x - h.stickHome.x, y - h.stickHome.y) < STICK * 1.5;
        t.ox = near ? h.stickHome.x : x;
        t.oy = near ? h.stickHome.y : y;
        baseX.value = t.ox;
        baseY.value = t.oy;
        drag(id, x, y);
      } else {
        if (onBomb) t.bombs.add(id);
        else t.fires.add(id);
        merge();
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [merge],
  );
  const drag = useCallback(
    (id: number, x: number, y: number) => {
      const t = touch.current;
      if (id !== t.stick) return;
      let dx = x - t.ox;
      let dy = y - t.oy;
      const d = Math.hypot(dx, dy);
      if (d > STICK) {
        dx = (dx / d) * STICK;
        dy = (dy / d) * STICK;
      }
      knobX.value = dx;
      knobY.value = dy;
      // Full speed is reached before the rim, so small thumbs move a lively fish.
      const lean = (v: number) => (Math.abs(v) < STICK * 0.08 ? 0 : Math.max(-1, Math.min(1, v / (STICK * 0.65))));
      t.sx = lean(dx);
      t.sy = lean(dy);
      merge();
    },
    [knobX, knobY, merge],
  );
  const release = useCallback(
    (id: number) => {
      const t = touch.current;
      if (id === t.stick) {
        t.stick = -1;
        t.sx = 0;
        t.sy = 0;
        knobX.value = 0;
        knobY.value = 0;
        baseX.value = homes.current.stickHome.x;
        baseY.value = homes.current.stickHome.y;
      }
      t.fires.delete(id);
      t.bombs.delete(id);
      merge();
    },
    [baseX, baseY, knobX, knobY, merge],
  );

  const onTouch = (kind: "down" | "move" | "up") => (e: GestureResponderEvent) => {
    for (const p of e.nativeEvent.changedTouches) {
      const id = Number(p.identifier);
      const x = p.pageX - origin.current.x;
      const y = p.pageY - origin.current.y;
      if (kind === "down") press(id, x, y);
      else if (kind === "move") drag(id, x, y);
      else release(id);
    }
  };
  const layer = useRef<ViewInstance>(null);
  const onLayerLayout = () => {
    layer.current?.measureInWindow((x: number, y: number) => {
      origin.current = { x: x || 0, y: y || 0 };
    });
  };

  const ended = hud?.phase === "won" || hud?.phase === "lost";
  const blocked = paused || ended;
  const blockedRef = useRef(blocked);
  blockedRef.current = blocked;

  useEffect(() => {
    return attachWebInput({
      keys(mx, my, fire, bomb) {
        const t = touch.current;
        const n = Math.hypot(mx, my) || 1;
        t.kx = mx / n;
        t.ky = my / n;
        t.kf = fire;
        t.kb = !!bomb;
        merge();
      },
      pointer(type, x, y) {
        if (blockedRef.current) return;
        if (type === "down") press(-7, x - origin.current.x, y - origin.current.y);
        else if (type === "move") drag(-7, x - origin.current.x, y - origin.current.y);
        else release(-7);
      },
      pause() {
        setPaused((p) => !p);
      },
    });
  }, [drag, merge, press, release]);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state !== "active") setPaused(true);
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    loadProgress().then((p) => setBest(p.best[bestKey(levelId, difficulty)] ?? 0));
    setRecord(false);
  }, [levelId, difficulty, run]);

  const lastCoin = useRef(0);
  const onFx = useCallback((fx: Fx) => {
    if (fx !== "coin") sfx(fx);
    if (fx === "coin") {
      const now = Date.now();
      if (now - lastCoin.current > 90) {
        lastCoin.current = now;
        sfx("coin");
        tick();
      }
    } else if (fx === "hit" || fx === "block" || fx === "lost" || fx === "warn") impact();
    else if (fx === "power" || fx === "won" || fx === "heart" || fx === "word") success();
  }, []);

  const won = hud?.phase === "won";
  const atBoss = hud?.phase === "warn" || hud?.phase === "boss" || hud?.phase === "bossDown";
  useMusic(atBoss ? bossTrack(level.world) : levelTrack(levelId), !paused && !ended, music);
  const finalScore = hud?.score ?? 0;
  // An endless dive can only be lost, so its score counts then.
  const counts = won || (endless && hud?.phase === "lost");
  useEffect(() => {
    if (!counts) return;
    recordWin(levelId, difficulty, finalScore).then((before) => {
      setRecord(finalScore > before);
      setBest(Math.max(before, finalScore));
    });
  }, [counts, levelId, difficulty, finalScore]);

  const restart = () => {
    keep();
    touch.current.fires.clear();
    touch.current.bombs.clear();
    touch.current.stick = -1;
    touch.current.sx = 0;
    touch.current.sy = 0;
    merge();
    setHud(null);
    setPaused(false);
    setRun((r) => r + 1);
  };
  const leave = () => (router.canGoBack() ? router.back() : router.replace("/"));
  // The coins of a finished dive go to the bank, with a bonus for clearing it. Each dive pays once.
  const paid = useRef(-1);
  const coins = hud?.coins ?? 0;
  useEffect(() => {
    if (!ended || paid.current === run) return;
    paid.current = run;
    bankCoins(coins + (won ? 40 : 0));
  }, [ended, run, coins, won]);
  // Leaving or restarting part way keeps what was picked up.
  const keep = () => {
    if (paid.current === run || !coins) return;
    paid.current = run;
    bankCoins(coins);
  };
  // The system's back button leaves too: nothing picked up is lost.
  const keepRef = useRef(keep);
  keepRef.current = keep;
  useEffect(() => () => keepRef.current(), []);
  const next = !endless && levelId + 1 < LEVELS.length ? LEVELS[levelId + 1] : null;

  const baseStyle = useAnimatedStyle(() => ({ transform: [{ translateX: baseX.value - STICK - 14 }, { translateY: baseY.value - STICK - 14 }] }));
  const knobStyle = useAnimatedStyle(() => ({ transform: [{ translateX: knobX.value }, { translateY: knobY.value }] }));
  const fireStyle = useAnimatedStyle(() => ({ transform: [{ scale: firing.value ? 0.92 : 1 }] }));

  const padL = Math.max(insets.left, 12);
  const padR = Math.max(insets.right, 12);
  const padT = landscape ? Math.max(insets.top, 10) : 10;

  return (
    <View className="flex-1 bg-background">
      <View style={{ position: "absolute", left: 0, top: stageY, width: stageW, height: stageH }} className="overflow-hidden bg-ink">
        {loadout ? (
          <GameView
          loadout={loadout}
          upgrades={upgrades}
          key={`${levelId}-${run}`}
          level={levelId}
          difficulty={difficulty}
          width={stageW}
          height={stageH}
          paused={paused && !ended}
          input={input}
          onHud={setHud}
          onFx={onFx}
        />
        ) : undefined}
      </View>

      {!landscape ? (
        <View style={{ position: "absolute", left: 0, right: 0, top: stageY + stageH, height: 4 }} className="bg-ink" />
      ) : undefined}

      {/* One layer takes every finger: the left half swims, the right half fires. */}
      <View
        ref={layer}
        onLayout={onLayerLayout}
        onTouchStart={onTouch("down")}
        onTouchMove={onTouch("move")}
        onTouchEnd={onTouch("up")}
        onTouchCancel={onTouch("up")}
        style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0 }}
      >
        <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, top: 0, width: (STICK + 14) * 2, height: (STICK + 14) * 2, display: controls === 0 ? "flex" : "none" }, baseStyle]}>
          <View className="flex-1 items-center justify-center rounded-full border-2 border-foreground/50 bg-secondary/50">
            <Animated.View style={[{ width: 56, height: 56 }, knobStyle]}>
              <View className="flex-1 rounded-full border-2 border-foreground bg-sky-400 dark:bg-sky-400">
                <View style={{ width: 14, height: 10, left: 9, top: 8 }} className="absolute rounded-full bg-foreground/80" />
              </View>
            </Animated.View>
          </View>
        </Animated.View>
        <Animated.View
          pointerEvents="none"
          style={[{ position: "absolute", left: fireHome.x - FIRE - 6, top: fireHome.y - FIRE - 6, width: (FIRE + 6) * 2, height: (FIRE + 6) * 2, display: controls === 2 ? "none" : "flex" }, fireStyle]}
        >
          <View className="flex-1 items-center justify-center rounded-full border-2 border-gold/80">
            <View style={{ width: FIRE * 2, height: FIRE * 2 }} className="items-center justify-center rounded-full border-2 border-ink bg-primary">
              <PixelText size={22} outline={false} className="text-primary-foreground">
                A
              </PixelText>
            </View>
          </View>
        </Animated.View>
        <View
          pointerEvents="none"
          style={{ position: "absolute", left: bombHome.x - BOMB, top: bombHome.y - BOMB, width: BOMB * 2, height: BOMB * 2, opacity: hud?.bombReady === false ? 0.4 : 1 }}
        >
          <View className="flex-1 items-center justify-center rounded-full border-2 border-gold/80 bg-secondary/80">
            {loadout ? <Image source={SHOP_ART[`bomb_${loadout.bomb}`]} style={{ width: 34, height: 34 }} contentFit="contain" /> : undefined}
          </View>
        </View>
        {!landscape && controls === 0 ? (
          <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: panelMid + STICK + 30 }} className="flex-row justify-between px-margin">
            <PixelText size={8} className="text-muted-foreground">
              {t("DRAG TO SWIM")}
            </PixelText>
            <PixelText size={8} className="text-muted-foreground">
              {t("HOLD TO FIRE")}
            </PixelText>
          </View>
        ) : undefined}
      </View>

      {/* What the dive has cost and earned so far. */}
      <View pointerEvents="box-none" style={{ position: "absolute", left: 0, top: stageY, width: stageW, height: stageH, paddingLeft: padL, paddingRight: padR, paddingTop: padT }}>
        <View pointerEvents="box-none" className="flex-row items-start justify-between">
          <View pointerEvents="none" className="gap-stack">
            <View className="flex-row gap-inline" accessible accessibilityLabel={`${hud?.hearts ?? 0} of ${hud?.maxHearts ?? 0} hearts`}>
              {Array.from({ length: hud?.maxHearts ?? RULES[difficulty].hearts }, (_, i) => (
                <Image key={i} source={ART.heart} style={{ width: 26, height: 24, opacity: i < (hud?.hearts ?? 99) ? 1 : 0.22 }} contentFit="contain" />
              ))}
            </View>
            <View className="flex-row items-center gap-inline" accessible accessibilityLabel={`Pearls per volley: ${hud?.power ?? 1}`}>
              {[1, 2, 3].map((n) => (
                <View key={n} style={{ width: 10, height: 10 }} className={n <= (hud?.power ?? 1) ? "rounded-full border-2 border-ink bg-sky-300 dark:bg-sky-300" : "rounded-full border-2 border-ink bg-ink/60"} />
              ))}
            </View>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Pause"
            onPress={() => setPaused(true)}
            style={{ width: 44, height: 44 }}
            className="flex-row items-center justify-center gap-inline rounded-control border-2 border-ink bg-secondary/80 active:opacity-70"
          >
            <View style={{ width: 5, height: 16 }} className="bg-foreground" />
            <View style={{ width: 5, height: 16 }} className="bg-foreground" />
          </Pressable>

          <View pointerEvents="none" className="items-end gap-inline">
            <View className="flex-row items-center gap-stack">
              <Image source={ART.coin} style={{ width: 22, height: 22 }} contentFit="contain" />
              <PixelText size={18} className="text-foreground">
                {String(hud?.coins ?? 0).padStart(3, "0")}
              </PixelText>
            </View>
            <PixelText size={8} className="text-gold">
              {String(hud?.score ?? 0).padStart(6, "0")}
            </PixelText>
            {endless ? (
              <PixelText size={8} className="text-foreground">
                {hud?.dist ?? 0} {t("M")}
              </PixelText>
            ) : undefined}
          </View>
        </View>

        {hud && hud.boss >= 0 && hud.phase !== "won" ? (
          <View pointerEvents="none" className="mt-stack items-center gap-inline">
            <PixelText size={8} className="text-destructive">
              {t(level.bossName ?? "BOSS").toUpperCase()}
            </PixelText>
            <View style={{ width: Math.min(260, stageW * 0.5), height: 10 }} className="rounded-control border-2 border-ink bg-ink/70">
              <View style={{ width: `${(hud.boss / 40) * 100}%`, height: "100%" }} className="bg-destructive" />
            </View>
          </View>
        ) : undefined}

        {hud?.banner && !ended ? (
          <View pointerEvents="none" className="flex-1 items-center justify-center gap-stack pb-group">
            <PixelText size={10} className="text-gold">
              {t(level.worldName).toUpperCase()} {level.code}
            </PixelText>
            <PixelText size={16}>{t(level.name).toUpperCase()}</PixelText>
          </View>
        ) : undefined}
        {hud && !ended ? (
          <View pointerEvents="none" className="mt-stack flex-row items-center justify-center gap-inline" accessible accessibilityLabel={`Letters of ${hud.word}`}>
            {Array.from(hud.word, (ch, i) => (
              <View key={i} style={{ width: 16, height: 20 }} className="items-center justify-center rounded-control bg-ink/70">
                <PixelText size={9} outline={false} className={hud.got[i] === "1" ? "text-gold" : "text-muted-foreground/40"}>
                  {ch}
                </PixelText>
              </View>
            ))}
          </View>
        ) : undefined}
        {hud?.boost && !ended ? (
          <View pointerEvents="none" className="mt-stack items-center">
            <PixelText size={9} className="text-gold">
              {t(BOOST_LABELS[hud.boost])} {hud.boostLeft}
            </PixelText>
          </View>
        ) : undefined}
        {hud?.dizzy && !ended ? (
          <View pointerEvents="none" className="mt-stack items-center">
            <PixelText size={10} className="text-gold">
              {t("CONTROLS REVERSED!")}
            </PixelText>
          </View>
        ) : undefined}
        {hud?.phase === "warn" ? (
          <View pointerEvents="none" className="flex-1 items-center justify-center gap-stack pb-group">
            <PixelText size={18} className="text-destructive">
              {t("WARNING")}
            </PixelText>
            <PixelText size={9}>
              {language === "ar" ? `${t(level.bossName ?? "")} ${t("APPROACHES")}` : `${(level.bossName ?? "").toUpperCase()} APPROACHES`}
            </PixelText>
          </View>
        ) : undefined}
      </View>

      {paused && !ended ? (
        <View style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, paddingTop: insets.top, paddingBottom: insets.bottom }} className="items-center justify-center bg-background/80">
          <View style={{ width: Math.min(300, W - 40) }} className="gap-item">
            <PixelText size={20} className="mb-stack text-center text-gold">
              {t("PAUSED")}
            </PixelText>
            <PixelButton label="RESUME" onPress={() => setPaused(false)} />
            <PixelButton label="RESTART" tone="quiet" onPress={restart} />
            <PixelButton
              label={CONTROL_LABELS[controls]}
              tone="quiet"
              onPress={() => {
                const next = ((controls + 1) % 3) as Controls;
                setControls(next);
                loadProgress().then((p) => saveProgress({ ...p, controls: next }));
              }}
            />
            <PixelButton
              label="LEVELS"
              tone="quiet"
              onPress={() => {
                keep();
                leave();
              }}
            />
          </View>
        </View>
      ) : undefined}

      {ended && hud ? (
        <View style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 8 }} className="items-center justify-center bg-background/80">
          <View style={{ width: Math.min(landscape ? 520 : 320, W - 40) }} className={landscape ? "flex-row items-center gap-group" : "gap-margin"}>
            <View className={landscape ? "flex-1 gap-stack" : "items-center gap-stack"}>
              <PixelText size={9} className="text-muted-foreground">
                {t(level.worldName).toUpperCase()} {level.code}
              </PixelText>
              <PixelText size={landscape ? 20 : 18} className={won ? "text-gold" : "text-destructive"}>
                {t(won ? (next ? "CLEARED!" : "REEF SAVED!") : "SWALLOWED")}
              </PixelText>
              <View className="mt-stack flex-row items-center gap-stack">
                <Image source={won ? ART.fish : ART.boss[level.world]} style={{ width: won ? 60 : 84, height: won ? 48 : 64 }} contentFit="contain" />
                <View className="gap-inline">
                  <PixelText size={16}>{String(hud.score).padStart(6, "0")}</PixelText>
                  <PixelText size={8} className="text-muted-foreground">
                    {record ? t("NEW BEST!") : `${t("BEST")} ${String(best).padStart(6, "0")}`}
                  </PixelText>
                </View>
              </View>
              <View className="mt-inline flex-row items-center gap-stack">
                <Image source={ART.coin} style={{ width: 16, height: 16 }} contentFit="contain" />
                <PixelText size={9}>
                  {endless ? `${hud.dist} ${t("M")} · ` : ""}
                  {hud.coins} {t("COINS")} · {t(RULES[difficulty].label).toUpperCase()}
                </PixelText>
              </View>
            </View>
            <View className={landscape ? "w-[200px] gap-item" : "gap-item"}>
              {won && next ? (
                <PixelButton
                  label={`${t("NEXT")} ${next.code}`}
                  onPress={() =>
                    betweenRuns(() => {
                      setLevelId(next.id);
                      restart();
                    })
                  }
                />
              ) : undefined}
              <PixelButton label={won ? "DIVE AGAIN" : "TRY AGAIN"} tone={won && next ? "quiet" : "primary"} onPress={() => betweenRuns(restart)} />
              <PixelButton label="LEVELS" tone="quiet" onPress={() => betweenRuns(leave)} />
            </View>
          </View>
        </View>
      ) : undefined}
    </View>
  );
}
