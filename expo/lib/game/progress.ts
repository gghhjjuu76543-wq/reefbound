import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { BOMBS, DEFAULT_LOADOUT, NO_UPGRADES, PERKS, UPGRADES, type Loadout, type Upgrades } from "./gear";
import { claimDaily, type Daily } from "./wallet";
import { LEVELS } from "./levels";
import type { Difficulty } from "./sim";

export type Progress = {
  /** How many levels are open, counted from the first. */
  unlocked: number;
  /** Best score per level and difficulty, keyed "level:difficulty". */
  best: Record<string, number>;
  difficulty: Difficulty;
  lastLevel: number;
  /** The fish and gear chosen in the shop. */
  loadout: Loadout;
  /** Volumes from 0 to 1. */
  music: number;
  sfx: number;
  /** Which on-screen controls are drawn: 0 all, 1 no stick, 2 no stick and no fire button. They still work unseen. */
  controls: Controls;
  /** Coins kept from past dives, and what they have bought. */
  bank: number;
  upgrades: Upgrades;
  daily: Daily;
};

export type Controls = 0 | 1 | 2;
export const CONTROL_LABELS = ["BUTTONS: ALL", "NO STICK", "NO BUTTONS"] as const;

const KEY = "reeffrenzy.progress.v1";
const START: Progress = { unlocked: LEVELS.length, best: {}, difficulty: "normal", lastLevel: 0, loadout: DEFAULT_LOADOUT, music: 0.5, sfx: 0.5, controls: 0, bank: 0, upgrades: NO_UPGRADES, daily: { day: "", streak: 0 } };

export const bestKey = (level: number, difficulty: Difficulty) => `${level}:${difficulty}`;

export async function loadProgress(): Promise<Progress> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return START;
    const p = { ...START, ...(JSON.parse(raw) as Partial<Progress>) };
    // Every level is open.
    p.unlocked = LEVELS.length;
    // The weapon shelf is gone: every fish throws pearls.
    p.loadout = { ...DEFAULT_LOADOUT, ...p.loadout, weapon: "pearl" };
    if (!BOMBS.some((b) => b.id === p.loadout.bomb)) p.loadout.bomb = "water";
    // Shell armour and the coin magnet are bought with coins now.
    if (!PERKS.some((k) => k.id === p.loadout.perk)) p.loadout.perk = "none";
    p.upgrades = { ...NO_UPGRADES, ...p.upgrades };
    return p;
  } catch {
    return START;
  }
}

export async function saveProgress(p: Progress): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    // Progress that cannot be stored is still kept for this session.
  }
}

/** Records a cleared level: the next one opens, and the score is kept when it beats the best. Returns the old best. */
export async function recordWin(level: number, difficulty: Difficulty, score: number): Promise<number> {
  const p = await loadProgress();
  const key = bestKey(level, difficulty);
  const before = p.best[key] ?? 0;
  await saveProgress({
    ...p,
    unlocked: Math.max(p.unlocked, Math.min(LEVELS.length, level + 2)),
    best: { ...p.best, [key]: Math.max(before, score) },
  });
  return before;
}

/** Adds the coins of a finished dive to the bank. */
export async function bankCoins(coins: number): Promise<void> {
  const p = await loadProgress();
  await saveProgress({ ...p, bank: p.bank + coins });
}

/** Buys the next level of an upgrade if the bank covers it; returns what changed, or null. */
export function buyUpgrade(p: Progress, id: keyof Upgrades): Partial<Progress> | null {
  const price = UPGRADES.find((u) => u.id === id)?.prices[p.upgrades[id]];
  if (price === undefined || p.bank < price) return null;
  return { bank: p.bank - price, upgrades: { ...p.upgrades, [id]: p.upgrades[id] + 1 } };
}

/** Today's gift, if it has not been taken yet. */
export function takeDaily(p: Progress): { change: Partial<Progress>; reward: number } | null {
  const got = claimDaily(p.daily, new Date());
  return got && { change: { bank: p.bank + got.reward, daily: got.daily }, reward: got.reward };
}

/** The saved progress, read again each time the screen comes back into view. Starts from the defaults. */
export function useProgress(): [Progress, (change: Partial<Progress>) => void] {
  const [progress, setProgress] = useState<Progress>(START);
  useFocusEffect(
    useCallback(() => {
      let live = true;
      loadProgress().then((p) => live && setProgress(p));
      return () => {
        live = false;
      };
    }, []),
  );
  const update = useCallback((change: Partial<Progress>) => {
    setProgress((p) => {
      const next = { ...p, ...change };
      saveProgress(next);
      return next;
    });
  }, []);
  return [progress, update];
}
