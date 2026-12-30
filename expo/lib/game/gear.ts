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
  { id: "bubble", name: "Bubbles", about: "Wide, hard to miss", cooldown: 0.2, speed: 210, damage: 1, reach: 5, pierce: false, splash: 0 },
  { id: "urchin", name: "Urchin Arrow", about: "Goes through foes", cooldown: 0.3, speed: 310, damage: 2, reach: 4, pierce: true, splash: 0 },
  { id: "shell", name: "Storm Shell", about: "Shocks those nearby", cooldown: 0.32, speed: 240, damage: 2, reach: 5, pierce: false, splash: 36 },
] as const;

export const BOMBS = [
  { id: "water", name: "Water Bomb", about: "A big splash", radius: 46, damage: 7 },
  { id: "urchin", name: "Spike Bomb", about: "Bursts into shot", radius: 36, damage: 5 },
  { id: "ink", name: "Ink Bomb", about: "Stuns for a while", radius: 54, damage: 2 },
  { id: "coral", name: "Coral Bomb", about: "Clears enemy shots", radius: 62, damage: 5 },
] as const;

/** Upgrades: one is worn at a time. */
export const PERKS = [
  { id: "none", name: "Plain", about: "No upgrade" },
  { id: "armor", name: "Shell Armor", about: "One more heart" },
  { id: "magnet", name: "Coin Magnet", about: "Draws coins from afar" },
  { id: "turbo", name: "Turbo Fins", about: "Dash twice as often" },
  { id: "fuse", name: "Quick Fuse", about: "Bombs twice as often" },
  { id: "luck", name: "Lucky Chest", about: "Longer coin rain" },
] as const;

/** The two friends who are found hiding during a dive. */
export type FriendId = "tetra" | "wrasse";

export type HeroId = (typeof HEROES)[number]["id"];
export type WeaponId = (typeof WEAPONS)[number]["id"];
export type BombId = (typeof BOMBS)[number]["id"];
export type PerkId = (typeof PERKS)[number]["id"];
export type Loadout = { hero: HeroId; weapon: WeaponId; bomb: BombId; perk: PerkId };
export const DEFAULT_LOADOUT: Loadout = { hero: "clown", weapon: "pearl", bomb: "water", perk: "none" };
export const BOMB_COOLDOWN = 4;
export const DASH_SECONDS = 0.22;
export const DASH_SPEED = 330;
export const DASH_COOLDOWN = 1.2;
