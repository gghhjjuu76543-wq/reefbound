import { createAudioPlayer, useAudioPlayer, type AudioPlayer } from "expo-audio";
import { useEffect, useState } from "react";
import { AppState } from "react-native";

// All but the whale's call are rendered by tools/make-audio.ts.
const SFX = {
  whale: require("../../assets/sfx/whale.wav"),
  shoot: require("../../assets/sfx/fx_shoot.ogg"),
  coin: require("../../assets/sfx/fx_coin.ogg"),
  kill: require("../../assets/sfx/fx_kill.ogg"),
  hit: require("../../assets/sfx/fx_hit.ogg"),
  power: require("../../assets/sfx/fx_power.ogg"),
  heart: require("../../assets/sfx/fx_heart.ogg"),
  shield: require("../../assets/sfx/fx_shield.ogg"),
  block: require("../../assets/sfx/fx_block.ogg"),
  warn: require("../../assets/sfx/fx_warn.ogg"),
  bossDown: require("../../assets/sfx/fx_bossDown.ogg"),
  won: require("../../assets/sfx/fx_won.ogg"),
  lost: require("../../assets/sfx/fx_lost.ogg"),
  tap: require("../../assets/sfx/fx_tap.ogg"),
  buy: require("../../assets/sfx/fx_buy.ogg"),
  star: require("../../assets/sfx/fx_star.ogg"),
  dash: require("../../assets/sfx/fx_dash.ogg"),
  letter: require("../../assets/sfx/fx_letter.ogg"),
  word: require("../../assets/sfx/fx_word.ogg"),
};
export type SfxName = keyof typeof SFX;

const MUSIC = {
  menu: require("../../assets/sfx/music_menu.ogg"),
  l0: require("../../assets/sfx/music_l0.ogg"),
  l1: require("../../assets/sfx/music_l1.ogg"),
  l2: require("../../assets/sfx/music_l2.ogg"),
  l3: require("../../assets/sfx/music_l3.ogg"),
  l4: require("../../assets/sfx/music_l4.ogg"),
  l5: require("../../assets/sfx/music_l5.ogg"),
  l6: require("../../assets/sfx/music_l6.ogg"),
  l7: require("../../assets/sfx/music_l7.ogg"),
  l8: require("../../assets/sfx/music_l8.ogg"),
  l9: require("../../assets/sfx/music_l9.ogg"),
  endless: require("../../assets/sfx/music_endless.ogg"),
  boss0: require("../../assets/sfx/music_boss0.ogg"),
  boss1: require("../../assets/sfx/music_boss1.ogg"),
  boss2: require("../../assets/sfx/music_boss2.ogg"),
  boss3: require("../../assets/sfx/music_boss3.ogg"),
  boss4: require("../../assets/sfx/music_boss4.ogg"),
};
export type TrackName = keyof typeof MUSIC;
/** The tune a level plays; an endless dive has its own. */
export const levelTrack = (levelId: number): TrackName => (levelId >= 0 && levelId <= 9 ? (`l${levelId}` as TrackName) : "endless");
/** The tune a world's guardian brings. */
export const bossTrack = (world: number) => `boss${world}` as TrackName;

/** Two voices for each effect, used in turn, so a sound that repeats quickly does not cut itself short. */
const cache: Partial<Record<SfxName, { voices: AudioPlayer[]; next: number; at: number }>> = {};
/** The least time between two plays of the same effect, in milliseconds. */
const GAP: Partial<Record<SfxName, number>> = { shoot: 150, coin: 90, kill: 60 };
const LOUD: Partial<Record<SfxName, number>> = { shoot: 0.5, tap: 0.7 };
let level = 0.5;
export const setSfxVolume = (v: number) => {
  level = v;
};

export function sfx(name: SfxName) {
  if (!level) return;
  const c = (cache[name] ??= { voices: [createAudioPlayer(SFX[name]), createAudioPlayer(SFX[name])], next: 0, at: 0 });
  const now = Date.now();
  if (now - c.at < (GAP[name] ?? 0)) return;
  c.at = now;
  const p = c.voices[(c.next = 1 - c.next)];
  p.volume = Math.min(1, level * (LOUD[name] ?? 0.9));
  p.seekTo(0);
  p.play();
}

/** Loops a tune while `on`; it stops when the app leaves the screen and picks up again on return. */
export function useMusic(track: TrackName, on: boolean, volume: number) {
  const p = useAudioPlayer(MUSIC[track]);
  const [active, setActive] = useState(true);
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => setActive(state === "active"));
    return () => sub.remove();
  }, []);
  useEffect(() => {
    p.loop = true;
    p.volume = volume;
    if (on && active && volume) p.play();
    else p.pause();
  }, [p, on, active, volume]);
}
