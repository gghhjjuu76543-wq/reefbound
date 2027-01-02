// Level scripts: what swims in, and when. Pure data, no React Native imports.
export type EnemyKind = "piranha" | "puffer" | "jelly" | "angler" | "mine" | "eel" | "crab" | "medusa" | "mantis" | "cuttle" | "orca" | "sword" | "lion" | "octopus" | "drone" | "turtle" | "seahorse" | "shark" | "stonepuff" | "archer" | "hagfish" | "scalefish" | "sponge" | "porcupine" | "stonefish" | "hermit" | "scorpion" | "shrimp" | "boxjelly" | "lionjelly" | "trigger" | "lobster" | "cone" | "coralfish" | "crownjelly" | "lantern" | "viper" | "squid" | "scorpcrab" | "dart" | "stalker" | "splitter" | "jellet" | "tracker";
export type CoinShape = "line" | "arc" | "dip" | "wave" | "diamond";

export type LevelEvent = {
  /** Seconds from the start of the level. */
  t: number;
  kind: EnemyKind | "coin" | "heart";
  /** 0 (top of the water) to 1 (just above the seabed). */
  y: number;
  shape?: CoinShape;
  n?: number;
  /** Enemy behaviour variant: 1 makes a piranha hunt the fish. */
  mode?: number;
};

export type Level = {
  id: number;
  world: 0 | 1 | 2 | 3 | 4;
  code: string;
  name: string;
  worldName: string;
  /** Scroll speed in game pixels per second. */
  speed: number;
  boss: boolean;
  bossName?: string;
  events: LevelEvent[];
  /** When the last scripted thing has swum in. */
  end: number;
};

type Script = {
  coins(shape: CoinShape, y: number, n?: number): void;
  wave(kind: EnemyKind, ys: number[], gap?: number, mode?: number): void;
  /** Adds something alongside the current moment without advancing time. */
  also(kind: EnemyKind | "heart", y: number, delay?: number, mode?: number): void;
  rest(seconds: number): void;
};

function script(run: (s: Script) => void): { events: LevelEvent[]; end: number } {
  const events: LevelEvent[] = [];
  let t = 2.2;
  run({
    coins(shape, y, n = 6) {
      events.push({ t, kind: "coin", y, shape, n });
      t += n * 0.4 + 0.5;
    },
    wave(kind, ys, gap = 0.55, mode = 0) {
      ys.forEach((y, i) => events.push({ t: t + i * gap, kind, y, mode }));
      t += ys.length * gap + 1.3;
    },
    also(kind, y, delay = 0, mode = 0) {
      events.push({ t: t + delay, kind, y, mode });
    },
    rest(seconds) {
      t += seconds;
    },
  });
  events.sort((a, b) => a.t - b.t);
  return { events, end: t };
}

export const WORLD_NAMES = ["Sunken Temple", "Coral Dusk", "The Abyss", "Drowned City", "Junk Reef"] as const;

export const LEVELS: Level[] = [
  {
    id: 0,
    world: 0,
    code: "1-1",
    name: "Mossy Gate",
    worldName: WORLD_NAMES[0],
    speed: 40,
    boss: false,
    ...script((s) => {
      s.coins("line", 0.45, 6);
      s.wave("piranha", [0.3, 0.5, 0.7]);
      s.wave("scorpion", [0.3], 1);
      s.wave("shrimp", [0.68], 1);
      s.coins("arc", 0.4, 7);
      s.wave("piranha", [0.2, 0.2, 0.2], 0.4);
      s.also("mine", 0.75);
      s.wave("piranha", [0.8, 0.65, 0.5, 0.35], 0.45);
      s.wave("boxjelly", [0.3], 1);
      s.coins("wave", 0.5, 9);
      s.wave("mine", [0.25, 0.7], 1.1);
      s.wave("piranha", [0.5, 0.3, 0.7, 0.5, 0.2], 0.45);
      s.coins("dip", 0.3, 7);
      s.wave("puffer", [0.5]);
      s.wave("piranha", [0.25, 0.75, 0.25, 0.75], 0.4, 1);
      s.wave("dart", [0.35, 0.65], 0.8);
      s.coins("diamond", 0.5, 8);
      s.rest(1.5);
    }),
  },
  {
    id: 1,
    world: 0,
    code: "1-2",
    name: "Guardian's Hall",
    worldName: WORLD_NAMES[0],
    speed: 42,
    boss: true,
    bossName: "Stone Guardian",
    ...script((s) => {
      s.coins("arc", 0.5, 7);
      s.wave("piranha", [0.3, 0.45, 0.6, 0.75], 0.4);
      s.wave("puffer", [0.3, 0.7], 1.2);
      s.wave("boxjelly", [0.3], 1);
      s.wave("scorpion", [0.68], 1);
      s.coins("wave", 0.4, 8);
      s.wave("mine", [0.2, 0.5, 0.8], 0.8);
      s.wave("piranha", [0.5, 0.5, 0.5, 0.5, 0.5], 0.35, 1);
      s.also("heart", 0.3, 0.5);
      s.wave("shrimp", [0.3], 1);
      s.coins("line", 0.7, 6);
      s.wave("puffer", [0.5]);
      s.wave("piranha", [0.2, 0.8, 0.35, 0.65], 0.4);
      s.wave("dart", [0.3, 0.7, 0.5], 0.6);
      s.wave("tracker", [0.5], 1);
      s.coins("diamond", 0.45, 8);
      s.rest(1);
    }),
  },
  {
    id: 2,
    world: 1,
    code: "2-1",
    name: "Sunset Gardens",
    worldName: WORLD_NAMES[1],
    speed: 44,
    boss: false,
    ...script((s) => {
      s.coins("wave", 0.5, 8);
      s.wave("jelly", [0.3, 0.6, 0.4], 0.9);
      s.wave("piranha", [0.2, 0.35, 0.5, 0.65, 0.8], 0.35);
      s.wave("lionjelly", [0.3], 1);
      s.wave("trigger", [0.68], 1);
      s.wave("lobster", [0.3], 1);
      s.coins("arc", 0.35, 7);
      s.wave("jelly", [0.25, 0.75, 0.5, 0.3], 0.7);
      s.also("puffer", 0.5, 1);
      s.wave("piranha", [0.7, 0.3, 0.7, 0.3], 0.4, 1);
      s.wave("cone", [0.3], 1);
      s.wave("coralfish", [0.68], 1);
      s.coins("dip", 0.3, 9);
      s.wave("mine", [0.3, 0.6], 0.9);
      s.wave("puffer", [0.25, 0.75], 1);
      s.wave("jelly", [0.5, 0.2, 0.8, 0.5, 0.35], 0.6);
      s.also("heart", 0.5, 1);
      s.coins("diamond", 0.55, 8);
      s.wave("piranha", [0.4, 0.5, 0.6, 0.5, 0.4, 0.3], 0.3, 1);
      s.wave("splitter", [0.35, 0.65], 1.4);
      s.wave("tracker", [0.3, 0.6], 1.2);
      s.wave("dart", [0.2, 0.5, 0.8], 0.6);
      s.coins("line", 0.4, 6);
      s.wave("shark", [0.35], 1);
      s.wave("octopus", [0.6], 1);
      s.rest(1.5);
    }),
  },
  {
    id: 3,
    world: 1,
    code: "2-2",
    name: "Kraken's Nest",
    worldName: WORLD_NAMES[1],
    speed: 46,
    boss: true,
    bossName: "Coral Kraken",
    ...script((s) => {
      s.coins("arc", 0.5, 7);
      s.wave("jelly", [0.2, 0.5, 0.8], 0.6);
      s.wave("piranha", [0.3, 0.7, 0.3, 0.7, 0.5], 0.35, 1);
      s.wave("angler", [0.35]);
      s.wave("shark", [0.3, 0.7], 1.6);
      s.wave("octopus", [0.45], 1.6);
      s.wave("coralfish", [0.3], 1);
      s.wave("cone", [0.68], 1);
      s.wave("lionjelly", [0.3], 1);
      s.coins("wave", 0.6, 8);
      s.wave("puffer", [0.3, 0.6, 0.45], 0.9);
      s.also("heart", 0.2, 0.6);
      s.wave("jelly", [0.4, 0.6, 0.3, 0.7], 0.5);
      s.wave("mine", [0.25, 0.5, 0.75], 0.7);
      s.wave("trigger", [0.3], 1);
      s.wave("lobster", [0.68], 1);
      s.wave("splitter", [0.3, 0.7], 1.4);
      s.wave("stalker", [0.5], 1);
      s.wave("dart", [0.25, 0.75, 0.5], 0.6);
      s.wave("tracker", [0.25, 0.5, 0.75], 1);
      s.coins("diamond", 0.45, 8);
      s.rest(1);
    }),
  },
  {
    id: 4,
    world: 2,
    code: "3-1",
    name: "Wreck Fields",
    worldName: WORLD_NAMES[2],
    speed: 48,
    boss: false,
    ...script((s) => {
      s.coins("dip", 0.3, 8);
      s.wave("mine", [0.2, 0.5, 0.8, 0.35, 0.65], 0.6);
      s.wave("angler", [0.3, 0.7], 1.4);
      s.wave("crownjelly", [0.3], 1);
      s.wave("lantern", [0.68], 1);
      s.wave("viper", [0.3], 1);
      s.coins("wave", 0.5, 9);
      s.wave("piranha", [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8], 0.28, 1);
      s.wave("jelly", [0.3, 0.7, 0.5], 0.6);
      s.also("angler", 0.5, 1);
      s.wave("cuttle", [0.35, 0.65], 1.6);
      s.wave("sword", [0.3, 0.7, 0.5], 1.6);
      s.wave("squid", [0.68], 1);
      s.wave("scorpcrab", [0.3], 1);
      s.coins("arc", 0.4, 7);
      s.wave("puffer", [0.25, 0.5, 0.75], 0.8);
      s.also("heart", 0.6, 1);
      s.wave("mine", [0.3, 0.7, 0.5], 0.5);
      s.wave("angler", [0.25, 0.75, 0.5], 1.1);
      s.wave("piranha", [0.5, 0.2, 0.8, 0.5, 0.2, 0.8], 0.3, 1);
      s.wave("tracker", [0.4], 1);
      s.wave("stalker", [0.3, 0.7], 1.6);
      s.wave("dart", [0.2, 0.4, 0.6, 0.8], 0.5);
      s.wave("splitter", [0.5], 1);
      s.coins("diamond", 0.5, 8);
      s.rest(1.5);
    }),
  },
  {
    id: 5,
    world: 2,
    code: "3-2",
    name: "Leviathan Deep",
    worldName: WORLD_NAMES[2],
    speed: 50,
    boss: true,
    bossName: "Leviathan",
    ...script((s) => {
      s.coins("wave", 0.45, 8);
      s.wave("angler", [0.3, 0.7], 1);
      s.wave("piranha", [0.3, 0.5, 0.7, 0.5, 0.3, 0.5], 0.3, 1);
      s.wave("mine", [0.2, 0.45, 0.7], 0.5);
      s.wave("sword", [0.2, 0.8], 1.6);
      s.wave("cuttle", [0.4, 0.6], 1.6);
      s.wave("squid", [0.3], 1);
      s.wave("scorpcrab", [0.3], 1);
      s.coins("arc", 0.55, 7);
      s.wave("jelly", [0.25, 0.5, 0.75, 0.4, 0.6], 0.5);
      s.also("puffer", 0.5, 1.2);
      s.also("heart", 0.3, 2);
      s.wave("angler", [0.5, 0.25, 0.75], 0.9);
      s.wave("puffer", [0.3, 0.7], 0.7);
      s.wave("crownjelly", [0.3], 1);
      s.wave("viper", [0.68], 1);
      s.wave("lantern", [0.3], 1);
      s.wave("stalker", [0.25, 0.75, 0.5], 1.6);
      s.wave("dart", [0.2, 0.35, 0.5, 0.65, 0.8], 0.45);
      s.wave("splitter", [0.45], 1);
      s.wave("tracker", [0.3, 0.7], 1.2);
      s.coins("diamond", 0.5, 8);
      s.rest(1);
    }),
  },
  {
    id: 6,
    world: 3,
    code: "4-1",
    name: "Silent Avenue",
    worldName: WORLD_NAMES[3],
    speed: 50,
    boss: false,
    ...script((s) => {
      s.coins("line", 0.5, 6);
      s.wave("eel", [0.3, 0.65], 1.6);
      s.coins("wave", 0.4, 8);
      s.wave("stonepuff", [0.3, 0.65], 1.6);
      s.wave("piranha", [0.2, 0.3, 0.4, 0.5, 0.6, 0.7], 0.12);
      s.wave("crab", [1], 1);
      s.wave("mantis", [1], 1);
      s.wave("seahorse", [0.3, 0.7], 1.2);
      s.coins("arc", 0.45, 7);
      s.wave("lion", [0.35, 0.7], 1.4);
      s.wave("medusa", [0.3, 0.6], 1.2);
      s.also("heart", 0.35, 1);
      s.wave("piranha", [0.55, 0.65, 0.75, 0.45, 0.55, 0.65, 0.35], 0.1, 1);
      s.wave("turtle", [0.5]);
      s.coins("diamond", 0.5, 8);
      s.wave("piranha", [0.3, 0.7, 0.5, 0.3, 0.7], 0.3, 1);
      s.wave("piranha", [0.2, 0.3, 0.4, 0.3, 0.6, 0.7, 0.8, 0.7], 0.1);
      s.coins("dip", 0.3, 9);
      s.wave("drone", [0.25, 0.7], 1.8);
      s.also("heart", 0.55, 2);
      s.wave("orca", [0.5]);
      s.rest(3);
      s.wave("eel", [0.2, 0.55, 0.8], 1.2);
      s.also("mantis", 1, 1);
      s.also("heart", 0.6, 2);
      s.wave("mine", [0.3, 0.65], 1.1);
      s.coins("wave", 0.5, 9);
      s.rest(1.5);
    }),
  },
  {
    id: 7,
    world: 3,
    code: "4-2",
    name: "Leviathan's Tower",
    worldName: WORLD_NAMES[3],
    speed: 52,
    boss: true,
    bossName: "Leviathan",
    ...script((s) => {
      s.coins("arc", 0.5, 7);
      s.wave("eel", [0.25, 0.7], 1.2);
      s.wave("mantis", [1, 1], 2);
      s.wave("piranha", [0.3, 0.4, 0.5, 0.6, 0.7, 0.5], 0.12, 1);
      s.coins("wave", 0.45, 8);
      s.wave("seahorse", [0.3, 0.7], 1.2);
      s.wave("stonepuff", [0.25, 0.55, 0.8], 1.2);
      s.also("heart", 0.25, 1.5);
      s.wave("turtle", [0.35, 0.7], 2);
      s.coins("diamond", 0.5, 8);
      s.wave("lion", [0.3, 0.7], 1);
      s.wave("crab", [1], 1);
      s.wave("piranha", [0.2, 0.28, 0.36, 0.44, 0.56, 0.64, 0.72, 0.8], 0.08);
      s.also("heart", 0.5, 2);
      s.wave("piranha", [0.6, 0.5, 0.4, 0.3, 0.45, 0.55, 0.65], 0.1, 1);
      s.wave("orca", [0.3, 0.7], 3);
      s.rest(2);
      s.wave("drone", [0.3, 0.7], 1.2);
      s.wave("medusa", [0.3, 0.7], 0.8);
      s.wave("mine", [0.2, 0.5, 0.8], 0.8);
      s.coins("line", 0.45, 8);
      s.also("heart", 0.6, 1);
      s.rest(1);
    }),
  },
  {
    id: 8,
    world: 4,
    code: "5-1",
    name: "Plastic Tide",
    worldName: WORLD_NAMES[4],
    speed: 50,
    boss: false,
    ...script((s) => {
      s.coins("line", 0.5, 6);
      s.wave("archer", [0.3, 0.65], 1.4);
      s.wave("sponge", [0.45, 0.7], 1.2);
      s.coins("wave", 0.4, 8);
      s.wave("hagfish", [0.25, 0.6], 1.4);
      s.wave("hermit", [1], 1);
      s.wave("porcupine", [0.35, 0.7], 1.6);
      s.coins("arc", 0.45, 7);
      s.wave("stonefish", [0.75, 0.3], 1.6);
      s.also("heart", 0.35, 1);
      s.wave("scalefish", [0.5]);
      s.wave("piranha", [0.3, 0.7, 0.5, 0.3, 0.7], 0.3, 1);
      s.coins("diamond", 0.5, 8);
      s.wave("sponge", [0.2, 0.5, 0.8], 0.8);
      s.wave("archer", [0.2, 0.5, 0.8], 1);
      s.wave("hermit", [1, 1], 2);
      s.also("heart", 0.55, 2);
      s.wave("scalefish", [0.3, 0.7], 2);
      s.wave("hagfish", [0.3, 0.5, 0.7], 1);
      s.coins("dip", 0.3, 9);
      s.wave("porcupine", [0.25, 0.75], 1);
      s.wave("stonefish", [0.5], 1);
      s.also("heart", 0.6, 2);
      s.wave("mine", [0.25, 0.7], 1.1);
      s.coins("wave", 0.5, 9);
      s.rest(1.5);
    }),
  },
  {
    id: 9,
    world: 4,
    code: "5-2",
    name: "The Junk King",
    worldName: WORLD_NAMES[4],
    speed: 52,
    boss: true,
    bossName: "Junk King",
    ...script((s) => {
      s.coins("arc", 0.5, 7);
      s.wave("archer", [0.25, 0.7], 1.2);
      s.wave("sponge", [0.4, 0.6], 1);
      s.wave("hagfish", [0.3, 0.7], 1.2);
      s.coins("wave", 0.45, 8);
      s.wave("hermit", [1, 1], 2);
      s.wave("porcupine", [0.3, 0.65], 1.4);
      s.also("heart", 0.25, 1.5);
      s.wave("scalefish", [0.35, 0.7], 2);
      s.coins("diamond", 0.5, 8);
      s.wave("stonefish", [0.2, 0.55, 0.8], 1);
      s.wave("archer", [0.3, 0.7], 1);
      s.also("heart", 0.5, 2);
      s.wave("sponge", [0.25, 0.75], 1);
      s.wave("mine", [0.2, 0.5, 0.8], 0.8);
      s.coins("line", 0.45, 8);
      s.also("heart", 0.6, 1);
      s.rest(1.5);
    }),
  },
];


/** Ids from here up are endless dives, one per world: `ENDLESS + world`. */
export const ENDLESS = 100;
export const isEndless = (id: number) => id >= ENDLESS;

/** The level of an id. An endless one is made new each time, since the dive rewrites its events and speed. */
export function getLevel(id: number): Level {
  if (!isEndless(id)) return LEVELS[Math.max(0, Math.min(LEVELS.length - 1, id))];
  const world = Math.max(0, Math.min(WORLD_NAMES.length - 1, id - ENDLESS)) as Level["world"];
  const first = LEVELS.find((l) => l.world === world)!;
  return { id: ENDLESS + world, world, code: "", name: "Endless Dive", worldName: WORLD_NAMES[world], speed: first.speed, boss: false, events: [], end: Infinity };
}
