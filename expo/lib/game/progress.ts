import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { BOMBS, DEFAULT_LOADOUT, type Loadout } from "./gear";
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
};

export type Controls = 0 | 1 | 2;
export const CONTROL_LABELS = ["BUTTONS: ALL", "NO STICK", "NO BUTTONS"] as const;

const KEY = "reeffrenzy.progress.v1";
const START: Progress = { unlocked: LEVELS.length, best: {}, difficulty: "normal", lastLevel: 0, loadout: DEFAULT_LOADOUT, music: 0.5, sfx: 0.5, controls: 0 };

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
