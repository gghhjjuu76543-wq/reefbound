import { createAudioPlayer, useAudioPlayer, type AudioPlayer } from "expo-audio";
import { useEffect, useState } from "react";
import { AppState } from "react-native";

const SFX = {
  whale: require("../../assets/sfx/whale.wav"),
  coin: require("../../assets/sfx/coin.wav"),
  hit: require("../../assets/sfx/hit.wav"),
  won: require("../../assets/sfx/won.wav"),
  kill: require("../../assets/sfx/kill.wav"),
  grow: require("../../assets/sfx/grow.wav"),
};
/** One tune per world, in order, and then the menu's. */
const MUSIC = [
  require("../../assets/sfx/m0.wav"),
  require("../../assets/sfx/m1.wav"),
  require("../../assets/sfx/m2.wav"),
  require("../../assets/sfx/m3.wav"),
  require("../../assets/sfx/m4.wav"),
  require("../../assets/sfx/menu.wav"),
];
export const MENU_TRACK = 5;

const cache: Partial<Record<keyof typeof SFX, AudioPlayer>> = {};
let level = 0.5;
export const setSfxVolume = (v: number) => {
  level = v;
};

export function sfx(name: keyof typeof SFX) {
  if (!level) return;
  const p = (cache[name] ??= createAudioPlayer(SFX[name]));
  p.volume = level * 0.6;
  p.seekTo(0);
  p.play();
}

/** Loops a tune while `on`; it stops when the app leaves the screen and picks up again on return. */
export function useMusic(track: number, on: boolean, volume: number) {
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
