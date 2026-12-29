// What the shop offers. Everything is open for now, so that it can be tried.
export const HEROES = [
  { id: "clown", name: "Clownfish" },
  { id: "blue", name: "Blue Tang" },
  { id: "yellow", name: "Yellow Tang" },
  { id: "idol", name: "Moorish Idol" },
  { id: "orange", name: "Garibaldi" },
  { id: "red", name: "Red Damsel" },
  { id: "goggles", name: "Diver Puffer" },
] as const;

export const WEAPONS = [
  { id: "pearl", name: "Pearls", about: "Quick and steady", cooldown: 0.17, speed: 270, damage: 1, reach: 3, pierce: false, splash: 0 },
  { id: "bubble", name: "Bubbles", about: "Wide, hard to miss", cooldown: 0.2, speed: 210, damage: 1, reach: 8, pierce: false, splash: 0 },
  { id: "urchin", name: "Urchin Arrow", about: "Goes through foes", cooldown: 0.3, speed: 310, damage: 2, reach: 4, pierce: true, splash: 0 },
  { id: "shell", name: "Storm Shell", about: "Shocks those nearby", cooldown: 0.32, speed: 240, damage: 2, reach: 6, pierce: false, splash: 36 },
] as const;

export const BOMBS = [
  { id: "water", name: "Water Bomb", about: "A big splash", radius: 46, damage: 7 },
  { id: "urchin", name: "Spike Bomb", about: "Bursts into shot", radius: 36, damage: 5 },
  { id: "ink", name: "Ink Bomb", about: "Stuns for a while", radius: 54, damage: 2 },
  { id: "coral", name: "Coral Bomb", about: "Clears enemy shots", radius: 62, damage: 5 },
] as const;

export const HELPERS = [
  { id: "none", name: "Alone", about: "No companion" },
  { id: "tetra", name: "Neon Tetra", about: "Shoots beside you" },
  { id: "wrasse", name: "Cleaner Wrasse", about: "Heals a heart in time" },
  { id: "lantern", name: "Lanternfish", about: "Draws coins to you" },
  { id: "remora", name: "Remora", about: "Takes a hit for you" },
] as const;

export type HeroId = (typeof HEROES)[number]["id"];
export type WeaponId = (typeof WEAPONS)[number]["id"];
export type BombId = (typeof BOMBS)[number]["id"];
export type HelperId = (typeof HELPERS)[number]["id"];
export type Loadout = { hero: HeroId; weapon: WeaponId; bomb: BombId; helper: HelperId };
export const DEFAULT_LOADOUT: Loadout = { hero: "clown", weapon: "pearl", bomb: "water", helper: "none" };
export const BOMB_COOLDOWN = 4;
