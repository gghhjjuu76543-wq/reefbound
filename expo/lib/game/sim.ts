// The game itself: one plain object advanced by `step`. No React Native imports, so it runs under `bun test`.
import { RECTS, SPR } from "./atlas";
import { FOES, SPINES, STONES, type FoeName } from "./foes";
import { JUNK, type JunkName } from "./junk";
import { REEF } from "./reef";
import { BOMB_COOLDOWN, BOMBS, DASH_COOLDOWN, DASH_SECONDS, DASH_SPEED, DEFAULT_LOADOUT, WEAPONS, type BombId, type FriendId, type Loadout, type Upgrades, type WeaponId, NO_UPGRADES } from "./gear";
import { getLevel, isEndless, LEVELS, type CoinShape, type EnemyKind, type Level } from "./levels";

export type Difficulty = "easy" | "normal" | "hard";
export const DIFFICULTIES: Difficulty[] = ["easy", "normal", "hard"];

/** What each difficulty changes. */
export const RULES: Record<
  Difficulty,
  { label: string; hearts: number; enemyHp: number; enemySpeed: number; enemyFire: number; score: number; heartDrop: number; spikes: number }
> = {
  easy: { label: "Easy", hearts: 5, enemyHp: 0.75, enemySpeed: 0.85, enemyFire: 0.6, score: 1, heartDrop: 0.12, spikes: 4 },
  normal: { label: "Normal", hearts: 4, enemyHp: 1, enemySpeed: 1, enemyFire: 1, score: 1.5, heartDrop: 0.07, spikes: 6 },
  hard: { label: "Hard", hearts: 3, enemyHp: 1.4, enemySpeed: 1.2, enemyFire: 1.5, score: 2.5, heartDrop: 0.04, spikes: 8 },
};

export const COINS_PER_POWER = 15;
export const MAX_POWER = 3;
export const INVULNERABLE_SECONDS = 1.6;

type Kind = EnemyKind | "boss";

/** The sand line of the city seabed (floor3.png): [column, row] over one half; the other half mirrors it. */
const SAND = [[0, 24], [25, 25], [50, 31], [75, 37], [105, 37], [125, 35], [150, 37], [162, 36], [180, 30], [200, 28], [231, 27]];
/** Where a crab's centre sits so its feet rest on the sand under screen column `x`. */
export function crabY(s: { floorY: number; scroll: number; level?: { world: number } }, x: number) {
  // The litter of the fifth world lies flat.
  if (s.level?.world === 4) return s.floorY - 2;
  let u = (((x + s.scroll) % 464) + 464) % 464;
  if (u > 231) u = Math.max(0, 463 - u);
  let i = 1;
  while (i < SAND.length - 1 && SAND[i][0] < u) i++;
  const [ax, ay] = SAND[i - 1];
  const [bx, by] = SAND[i];
  return s.floorY - 28 + ay + ((by - ay) * (u - ax)) / (bx - ax);
}
/** Those of the first three worlds that walk the seabed. */
export const WALKERS = new Set<string>(["lobster", "cone", "scorpcrab"]);
/** Where a walker's centre sits so that its foot rests on the sand. */
const walkY = (s: Sim, kind: string, _x: number) => s.floorY + 30 - REEF[kind].dh / 2;
const foe = (kind: Kind) => (kind in FOES ? FOES[kind as FoeName] : kind in JUNK ? JUNK[kind as JunkName] : undefined);
/** The line the junk world's walkers stand on. */
const junkGround = (s: Sim) => s.floorY + 12;
/** Where a ground creature's centre sits so that its foot rests on the sand. */
const standY = (s: Sim, x: number) => crabY(s, x) + 10 - FOES.mantis.foot;
/** The height the pearls and the fish meet: low walkers stay reachable. */
const hitY = (s: Sim, e: Enemy) => (e.kind === "crab" || e.kind === "mantis" || e.kind === "hermit" || WALKERS.has(e.kind) ? Math.min(e.y, s.floorY - 4) : e.y);
export type Tint = "blue" | "green" | "teal" | "red";
const KINDS: Record<EnemyKind, { spr: number; flash: number; hp: number; score: number; alt?: number; tint?: Tint; size?: number }> = {
  // Fish of the atlas, wearing other colours.
  dart: { spr: SPR.piranha, flash: SPR.piranha_f, hp: 2, score: 90, tint: "blue" },
  stalker: { spr: SPR.angler, flash: SPR.angler_f, hp: 5, score: 260, tint: "green" },
  splitter: { spr: SPR.jelly, flash: SPR.jelly_f, hp: 3, score: 150, tint: "teal", size: 1.35 },
  jellet: { spr: SPR.jelly, flash: SPR.jelly_f, hp: 1, score: 40, tint: "teal", size: 0.75 },
  tracker: { spr: SPR.mine, flash: SPR.mine_f, hp: 3, score: 120, tint: "red" },
  // Creatures with spr -1 are drawn from foes.png.
  archer: { spr: -1, flash: -1, hp: 5, score: 170 },
  hagfish: { spr: -1, flash: -1, hp: 7, score: 200 },
  scalefish: { spr: -1, flash: -1, hp: 9, score: 260 },
  sponge: { spr: -1, flash: -1, hp: 6, score: 160 },
  porcupine: { spr: -1, flash: -1, hp: 8, score: 220 },
  stonefish: { spr: -1, flash: -1, hp: 10, score: 240 },
  hermit: { spr: -1, flash: -1, hp: 9, score: 220 },
  mantis: { spr: -1, flash: -1, hp: 8, score: 220 },
  // Drawn from reef.png.
  scorpion: { spr: -1, flash: -1, hp: 7, score: 180 },
  shrimp: { spr: -1, flash: -1, hp: 5, score: 150 },
  boxjelly: { spr: -1, flash: -1, hp: 5, score: 160 },
  lionjelly: { spr: -1, flash: -1, hp: 8, score: 200 },
  trigger: { spr: -1, flash: -1, hp: 8, score: 200 },
  lobster: { spr: -1, flash: -1, hp: 9, score: 210 },
  cone: { spr: -1, flash: -1, hp: 10, score: 220 },
  coralfish: { spr: -1, flash: -1, hp: 7, score: 180 },
  crownjelly: { spr: -1, flash: -1, hp: 8, score: 220 },
  lantern: { spr: -1, flash: -1, hp: 10, score: 240 },
  viper: { spr: -1, flash: -1, hp: 8, score: 230 },
  squid: { spr: -1, flash: -1, hp: 7, score: 210 },
  scorpcrab: { spr: -1, flash: -1, hp: 12, score: 260 },
  cuttle: { spr: -1, flash: -1, hp: 6, score: 190 },
  turtle: { spr: -1, flash: -1, hp: 16, score: 320 },
  seahorse: { spr: -1, flash: -1, hp: 5, score: 170 },
  shark: { spr: -1, flash: -1, hp: 22, score: 300 },
  stonepuff: { spr: -1, flash: -1, hp: 6, score: 190 },
  orca: { spr: -1, flash: -1, hp: 14, score: 400 },
  sword: { spr: -1, flash: -1, hp: 14, score: 260 },
  lion: { spr: -1, flash: -1, hp: 6, score: 180 },
  octopus: { spr: -1, flash: -1, hp: 18, score: 210 },
  drone: { spr: -1, flash: -1, hp: 6, score: 190 },
  piranha: { spr: SPR.piranha, flash: SPR.piranha_f, hp: 1, score: 50 },
  puffer: { spr: SPR.puffer, flash: SPR.puffer_f, hp: 3, score: 120 },
  jelly: { spr: SPR.jelly, flash: SPR.jelly_f, hp: 2, score: 80 },
  angler: { spr: SPR.angler, flash: SPR.angler_f, hp: 4, score: 200 },
  mine: { spr: SPR.mine, flash: SPR.mine_f, hp: 3, score: 60 },
  eel: { spr: -1, flash: -1, hp: 5, score: 160 },
  crab: { spr: SPR.crab, alt: SPR.crab_b, flash: SPR.crab_f, hp: 7, score: 150 },
  medusa: { spr: SPR.medusa, alt: SPR.medusa_b, flash: SPR.medusa_f, hp: 4, score: 110 },
};
/** How each creature of reef.png swims and shoots. A shot without art is the plain one. */
const GUNS: Record<string, { speed: number; sway: number; rest: number; v: number; spread: number[]; art?: NonNullable<Shot["art"]>; pulse?: boolean }> = {
  scorpion: { speed: 22, sway: 12, rest: 2.4, v: 80, spread: [0] },
  shrimp: { speed: 34, sway: 20, rest: 2.6, v: 74, spread: [-0.18, 0.18] },
  boxjelly: { speed: 0, sway: 26, rest: 2.8, v: 62, spread: [0], art: "goldorb", pulse: true },
  lionjelly: { speed: 0, sway: 28, rest: 2.6, v: 66, spread: [0], art: "lionorb", pulse: true },
  trigger: { speed: 38, sway: 18, rest: 2.2, v: 92, spread: [0] },
  lobster: { speed: 0, sway: 0, rest: 2.4, v: 72, spread: [0] },
  cone: { speed: 0, sway: 0, rest: 2.6, v: 125, spread: [0], art: "harpoon" },
  coralfish: { speed: 28, sway: 22, rest: 2.3, v: 84, spread: [-0.16, 0.16], art: "chunk" },
  crownjelly: { speed: 0, sway: 26, rest: 2.5, v: 102, spread: [0], art: "crownorb", pulse: true },
  lantern: { speed: 20, sway: 14, rest: 2.4, v: 105, spread: [0], art: "lamp" },
  viper: { speed: 46, sway: 16, rest: 2.2, v: 210, spread: [0], art: "blade" },
  squid: { speed: 30, sway: 30, rest: 1.9, v: 135, spread: [0], art: "blueorb" },
  scorpcrab: { speed: 0, sway: 0, rest: 2.2, v: 114, spread: [0] },
};
/** The old whale of the Drowned City is drawn, and hit, larger than its sheet. */
export const WHALE = 1.2;
const BOSS = [
  { spr: SPR.boss0, flash: SPR.boss0_f, hp: 70 },
  { spr: SPR.boss1, flash: SPR.boss1_f, hp: 95 },
  { spr: SPR.boss2, flash: SPR.boss2_f, hp: 120 },
  { spr: SPR.boss3, flash: SPR.boss3_f, hp: 190 },
  // The Junk King is drawn from junk.png.
  { spr: SPR.boss3, flash: SPR.boss3_f, hp: 230 },
];

export type Enemy = {
  kind: Kind;
  spr: number;
  flashSpr: number;
  /** A second animation frame, for the creatures that have one. */
  alt?: number;
  x: number;
  y: number;
  baseY: number;
  hp: number;
  maxHp: number;
  score: number;
  hw: number;
  hh: number;
  t: number;
  flash: number;
  seed: number;
  cd: number;
  mode: number;
  n: number;
  burst: number;
  /** The picture to show, for creatures drawn from foes.png. */
  frame: number;
  /** Seconds an ink bomb still keeps it from attacking. */
  stun: number;
  tint?: Tint;
  size?: number;
  /** The Junk King once its junk has fallen off. */
  bare?: boolean;
};
export type Shot = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  bolt?: boolean;
  /** Enemy shot: which picture it wears, and which of that picture's variants. */
  art?: "goldorb" | "lionorb" | "crownorb" | "lamp" | "blueorb" | "harpoon" | "chunk" | "blade" | "spine" | "pebble" | "bullet" | "glob" | "bigglob" | "urchinball" | "rock" | "scale" | "sting" | "crumb" | "tyre";
  i?: number;
  /** The fish's shot: its weapon, and whom it has already passed through. */
  weapon?: WeaponId;
  passed?: Enemy[];
};
export type Bomb = { x: number; y: number; vx: number; vy: number; t: number };
export type Boom = { kind: BombId; x: number; y: number; t: number; air: boolean };
/** A cloud of the octopus's ink, travelling from its mouth to where the fish was. */
export type Ink = { x0: number; y0: number; x1: number; y1: number; t: number };
export const INK_SECONDS = 4.5;
export const BOOM_SECONDS = 0.6;
/** A drifting plastic bag; one that catches the fish turns its controls around. */
export type Bag = { x: number; y: number; kind: 0 | 1 | 2; phase: number };
export const DIZZY_SECONDS = 1.5;
/** A coin of the chest's rain flies to the fish by itself. */
export type Pickup = { kind: "coin" | "heart" | "shield"; x: number; y: number; vx: number; vy: number; t: number; rain?: boolean };
/** A friend hiding half out of sight, waiting to be found. */
export type Hidden = { kind: FriendId; x: number; y: number };
export type Friend = { x: number; y: number; cd: number };
/** The treasure chest on the seabed: it opens and shuts, and pays only while open. */
export type Chest = { x: number; t: number; empty: boolean };
/** Shut for four seconds, open for two. */
export const chestOpen = (c: Chest) => !c.empty && c.t % 6 >= 4;
export const RAIN_SECONDS = 4;
export const FISH_SPEED = 145;
/** The gifts of the clam's pearl: one at a time, for ten seconds. */
export const BOOSTS = ["speed", "spread", "magnet", "rapid", "shield"] as const;
export type BoostId = (typeof BOOSTS)[number];
export const BOOST_LABELS: Record<BoostId, string> = { speed: "SUPER SPEED", spread: "SPREAD SHOT", magnet: "COIN MAGNET", rapid: "RAPID FIRE", shield: "SHIELD" };
export const BOOST_SECONDS = 10;
export type Particle = { spr: number; x: number; y: number; vx: number; vy: number; life: number; max: number; back: boolean };
export type Column = { x: number; spr: number };
/** A letter adrift: 0 swims across, 1 sinks from the surface. */
export type Letter = { i: number; x: number; y: number; mode: 0 | 1 };
export const WORDS = ["REEF", "STONE", "CORAL", "KRAKEN", "WRECK", "ABYSS", "CITY", "TOWER", "WASTE", "CLEAN"];
export const ENDLESS_WORD = "PEARL";
export const wordDone = (s: { word: string; held: number[] }) => s.held.length >= s.word.length;
export type Phase = "play" | "warn" | "boss" | "bossDown" | "won" | "lost";
/** `dash` is one tap: the game takes it and clears it. */
export type Input = { mx: number; my: number; fire: boolean; bomb?: boolean; dash?: boolean };
export type Fx = "coin" | "hit" | "power" | "heart" | "kill" | "won" | "lost" | "warn" | "whale" | "shoot" | "shield" | "block" | "bossDown" | "dash" | "letter" | "word";

export type Sim = {
  level: Level;
  difficulty: Difficulty;
  viewW: number;
  viewH: number;
  floorY: number;
  t: number;
  scroll: number;
  px: number;
  py: number;
  pvx: number;
  pvy: number;
  hearts: number;
  maxHearts: number;
  inv: number;
  power: number;
  powerCoins: number;
  coins: number;
  score: number;
  kills: number;
  fireCd: number;
  bubbleCd: number;
  ambientCd: number;
  next: number;
  phase: Phase;
  phaseT: number;
  shake: number;
  boss: Enemy | null;
  enemies: Enemy[];
  shots: Shot[];
  eshots: Shot[];
  pickups: Pickup[];
  parts: Particle[];
  cols: Column[];
  colGap: number;
  fx: Fx[];
  rng: number;
  loadout: Loadout;
  /** Levels of the upgrades bought with coins. */
  up: Upgrades;
  /** The bubble shield: it takes one blow and bursts. */
  shield: boolean;
  /** The word to spell before the dive may end, and which letters are held, oldest first. */
  word: string;
  held: number[];
  letters: Letter[];
  due: { i: number; at: number }[];
  wordPaid: boolean;
  fillerCd: number;
  bombCd: number;
  bombs: Bomb[];
  booms: Boom[];
  inks: Ink[];
  bags: Bag[];
  bagCd: number;
  /** Seconds the controls stay reversed, and which bag is wrapped round the fish. */
  dizzy: number;
  stuck: 0 | 1 | 2;
  /** The friends found so far, and the one still hiding. */
  friends: Partial<Record<FriendId, Friend>>;
  hidden: Hidden | null;
  nextFriend: number;
  chest: Chest | null;
  nextChest: number;
  clam: Chest | null;
  nextClam: number;
  boost: { id: BoostId; t: number } | null;
  /** Seconds until the old whale calls its pod again. */
  podCd: number;
  /** Seconds of coin rain left. */
  rain: number;
  rainCd: number;
  /** Seconds left of the dash, and until the next. */
  dash: number;
  dashCd: number;
};

const TOP = 20;
/** The drifting pillar of each world. */
const PILLARS = [SPR.col0, SPR.col1, SPR.col2, SPR.col3, SPR.col3];
const sw = (i: number) => RECTS[i * 4 + 2];
const sh = (i: number) => RECTS[i * 4 + 3];

function rnd(s: Sim): number {
  // Small deterministic generator so a level plays the same way each dive.
  s.rng = (s.rng * 1664525 + 1013904223) % 4294967296;
  return s.rng / 4294967296;
}

export function createSim(levelId: number, difficulty: Difficulty, viewW: number, viewH: number, loadout: Loadout = DEFAULT_LOADOUT, up: Upgrades = NO_UPGRADES): Sim {
  const level = getLevel(levelId);
  const rules = RULES[difficulty];
  const s: Sim = {
    level,
    difficulty,
    viewW,
    viewH,
    floorY: viewH - 36,
    t: 0,
    scroll: 0,
    px: viewW * 0.22,
    py: viewH * 0.45,
    pvx: 0,
    pvy: 0,
    hearts: rules.hearts + up.hearts,
    maxHearts: rules.hearts + up.hearts,
    inv: 0,
    power: Math.min(MAX_POWER, 1 + up.power),
    powerCoins: 0,
    coins: 0,
    score: 0,
    kills: 0,
    fireCd: 0,
    bubbleCd: 0,
    ambientCd: 0,
    next: 0,
    phase: "play",
    phaseT: 0,
    shake: 0,
    boss: null,
    enemies: [],
    shots: [],
    eshots: [],
    pickups: [],
    parts: [],
    cols: [],
    colGap: 0,
    fx: [],
    rng: 7919 + levelId * 104729,
    loadout,
    up,
    shield: false,
    word: isEndless(levelId) ? ENDLESS_WORD : WORDS[level.id],
    held: [],
    letters: [],
    due: [],
    wordPaid: false,
    fillerCd: 0,
    bombCd: 0,
    bombs: [],
    booms: [],
    inks: [],
    bags: [],
    bagCd: 2,
    dizzy: 0,
    stuck: 0,
    friends: {},
    hidden: null,
    nextFriend: isEndless(levelId) ? 14 : level.end * 0.25,
    chest: null,
    nextChest: isEndless(levelId) ? 26 : level.end * 0.45,
    clam: null,
    nextClam: isEndless(levelId) ? 30 : level.end * 0.28,
    boost: null,
    podCd: 4,
    rain: 0,
    rainCd: 0,
    dash: 0,
    dashCd: 0,
  };
  for (let x = viewW * 0.55; x < viewW + 200; x += (level.world === 4 ? 330 : 170) + rnd(s) * 120) s.cols.push({ x, spr: PILLARS[level.world] });
  for (let i = 0; i < 12; i++) ambient(s, rnd(s) * viewW, rnd(s) * viewH);
  planLetters(s, 5);
  return s;
}

export function resize(s: Sim, viewW: number, viewH: number) {
  s.viewW = viewW;
  s.viewH = viewH;
  s.floorY = viewH - 36;
}

const laneY = (s: Sim, y: number) => TOP + y * (s.floorY - 14 - TOP);

function ambient(s: Sim, x: number, y: number) {
  const r = rnd(s);
  const spr = r < 0.5 ? SPR.bub_s : r < 0.85 ? SPR.bub_m : SPR.bub_l;
  s.parts.push({ spr, x, y, vx: -8 - rnd(s) * 10, vy: -10 - rnd(s) * 14, life: 9, max: 9, back: true });
}

function puff(s: Sim, x: number, y: number, n: number, spr: number = SPR.puff, speed = 50) {
  for (let i = 0; i < n; i++) {
    const a = rnd(s) * Math.PI * 2;
    const v = speed * (0.4 + rnd(s) * 0.8);
    const life = 0.25 + rnd(s) * 0.3;
    s.parts.push({ spr, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life, max: life, back: false });
  }
}

function spawnEnemy(s: Sim, kind: EnemyKind, y: number, mode = 0, x = s.viewW + 24): Enemy {
  const def = KINDS[kind];
  const hp = Math.max(1, Math.ceil(def.hp * RULES[s.difficulty].enemyHp));
  // Crabs walk the sand, whatever lane the script names.
  const ly = kind === "crab" ? crabY(s, x) : kind === "mantis" ? standY(s, x) : kind === "hermit" ? junkGround(s) - JUNK.hermit.foot : WALKERS.has(kind) ? walkY(s, kind, x) : laneY(s, y);
  const e: Enemy = {
    kind,
    spr: def.spr,
    flashSpr: def.flash,
    alt: def.alt,
    tint: def.tint,
    size: def.size,
    x,
    y: ly,
    baseY: ly,
    hp,
    maxHp: hp,
    score: def.score,
    hw: REEF[kind] ? REEF[kind].dw * 0.34 : (foe(kind)?.hw ?? sw(def.spr) * 0.36 * (def.size ?? 1)),
    hh: REEF[kind] ? REEF[kind].dh * 0.32 : (foe(kind)?.hh ?? sh(def.spr) * 0.34 * (def.size ?? 1)),
    frame: 0,
    stun: 0,
    t: 0,
    flash: 0,
    seed: rnd(s),
    cd: 1 + rnd(s),
    mode,
    n: 0,
    burst: 0,
  };
  s.enemies.push(e);
  return e;
}

function spawnBoss(s: Sim) {
  const def = BOSS[s.level.world];
  const hp = Math.ceil(def.hp * RULES[s.difficulty].enemyHp);
  const e: Enemy = {
    kind: "boss",
    spr: def.spr,
    flashSpr: def.flash,
    x: s.viewW + 70,
    y: s.floorY * 0.48,
    baseY: s.floorY * 0.48,
    hp,
    maxHp: hp,
    score: 2000,
    hw: sw(def.spr) * 0.32,
    hh: sh(def.spr) * 0.3,
    t: 0,
    flash: 0,
    seed: rnd(s),
    cd: 2,
    mode: 0,
    n: 0,
    burst: 0,
    frame: 0,
    stun: 0,
  };
  if (s.level.world === 3) {
    e.hw *= WHALE;
    e.hh *= WHALE;
  }
  if (s.level.world === 4) {
    e.hw = JUNK.king.hw;
    e.hh = JUNK.king.hh;
    e.x = s.viewW + 74;
    e.y = e.baseY = junkGround(s) - JUNK.king.foot;
  }
  s.boss = e;
  s.enemies.push(e);
}

/** An endless dive never runs out: when one stretch is spent, another from the same world follows, a little faster. */
function endless(s: Sim) {
  const stretches = LEVELS.filter((l) => l.world === s.level.world);
  s.level.speed = Math.min(stretches[0].speed + 30, stretches[0].speed + s.t / 8);
  if (s.next < s.level.events.length) return;
  const from = stretches[Math.floor(rnd(s) * stretches.length)];
  const events = from.events.map((e) => ({ ...e, t: e.t + s.t }));
  // A heart now and then, so that a long dive can be mended.
  events.push({ t: s.t + from.end, kind: "heart", y: 0.5 });
  s.level.events = events.sort((a, b) => a.t - b.t);
  s.next = 0;
}

function coinOffset(shape: CoinShape, i: number, n: number): [number, number] {
  const u = n > 1 ? i / (n - 1) : 0;
  switch (shape) {
    case "arc":
      return [i * 16, -Math.sin(u * Math.PI) * 34];
    case "dip":
      return [i * 16, Math.sin(u * Math.PI) * 34];
    case "wave":
      return [i * 16, Math.sin(u * Math.PI * 2) * 22];
    case "diamond": {
      const half = n / 2;
      const k = i < half ? i : i - half;
      const uu = half > 1 ? k / (half - 1) : 0;
      return [k * 18, (i < half ? -1 : 1) * Math.sin(uu * Math.PI) * 20];
    }
    default:
      return [i * 16, 0];
  }
}

function aim(s: Sim, x: number, y: number, speed: number, spread = 0) {
  const a = Math.atan2(s.py - y, s.px - x) + spread;
  s.eshots.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed });
}

function ring(s: Sim, x: number, y: number, n: number, speed: number, offset = 0) {
  for (let i = 0; i < n; i++) {
    const a = offset + (i / n) * Math.PI * 2;
    s.eshots.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed });
  }
}

/** Spreads the letters of the word along what is left of the level. */
function planLetters(s: Sim, from: number) {
  const n = s.word.length;
  const span = isEndless(s.level.id) ? n * 8 : s.level.end - 6 - from;
  const gap = Math.max(3, span / n);
  s.due = Array.from({ length: n }, (_, i) => ({ i, at: s.t + from + i * gap }));
}

function loseLetter(s: Sim) {
  if (s.phase !== "play") return;
  const i = s.held.pop();
  if (i !== undefined) s.due.push({ i, at: s.t + 2.5 });
}

function updateLetters(s: Sim, dt: number) {
  if (s.phase !== "play") {
    s.letters.length = 0;
    return;
  }
  for (let k = s.due.length - 1; k >= 0; k--) {
    const d = s.due[k];
    // Once the level has run out, the missing letters do not keep the fish waiting.
    if (s.t < d.at && !(s.t > s.level.end && s.letters.length === 0)) continue;
    const mode = (d.i % 2) as 0 | 1;
    const y = mode === 1 ? -8 : laneY(s, 0.15 + rnd(s) * 0.7);
    s.letters.push({ i: d.i, x: mode === 1 ? s.viewW * (0.55 + rnd(s) * 0.35) : s.viewW + 12, y, mode });
    s.due.splice(k, 1);
  }
  for (let k = s.letters.length - 1; k >= 0; k--) {
    const l = s.letters[k];
    l.x -= s.level.speed * (l.mode === 1 ? 0.5 : 0.8) * dt;
    if (l.mode === 1) l.y = Math.min(s.floorY - 16, l.y + 30 * dt);
    if (Math.abs(l.x - s.px) < 16 && Math.abs(l.y - s.py) < 15) {
      s.letters.splice(k, 1);
      s.held.push(l.i);
      s.score += 50;
      puff(s, l.x, l.y, 6, SPR.spark, 55);
      if (!wordDone(s)) s.fx.push("letter");
      else {
        s.fx.push("word");
        if (!s.wordPaid) {
          s.wordPaid = true;
          s.coins += 20;
          s.score += 500;
          if (s.hearts < s.maxHearts) s.hearts += 1;
        }
      }
    } else if (l.x < -16) {
      s.letters.splice(k, 1);
      s.due.push({ i: l.i, at: s.t + 4 });
    }
  }
}

/** One heart lost, a short spell of safety, and one step of firepower gone. */
export function hurt(s: Sim): boolean {
  if (s.inv > 0 || s.dash > 0 || s.boost?.id === "shield" || s.phase === "won" || s.phase === "lost" || s.phase === "bossDown") return false;
  if (s.shield) {
    // The bubble takes the blow and bursts.
    s.shield = false;
    s.inv = 0.8;
    s.fx.push("block");
    puff(s, s.px, s.py, 10, SPR.bub_m, 80);
    return true;
  }
  loseLetter(s);
  s.hearts -= 1;
  s.inv = INVULNERABLE_SECONDS;
  s.power = Math.max(1, s.power - 1);
  s.powerCoins = 0;
  s.shake = 0.35;
  s.fx.push("hit");
  puff(s, s.px, s.py, 8, SPR.bub_m, 60);
  if (s.hearts <= 0) {
    s.hearts = 0;
    s.phase = "lost";
    s.phaseT = 0;
    s.fx.push("lost");
  }
  return true;
}

/** A coin is worth 10 points, and every 15 of them add a pearl to each volley, up to three. */
export function collectCoin(s: Sim) {
  s.coins += 1;
  s.score += 10;
  s.fx.push("coin");
  if (s.power >= MAX_POWER) return;
  s.powerCoins += 1;
  if (s.powerCoins >= COINS_PER_POWER) {
    s.powerCoins = 0;
    s.power += 1;
    s.fx.push("power");
  }
}

function kill(s: Sim, e: Enemy) {
  const rules = RULES[s.difficulty];
  s.score += Math.round(e.score * rules.score);
  s.kills += 1;
  s.fx.push("kill");
  puff(s, e.x, e.y, 10);
  puff(s, e.x, e.y, 5, SPR.bub_m, 30);
  if (e.kind === "boss") return;
  // A sponge bursts, and its crumbs fly every way.
  if (e.kind === "sponge") burst(s, e, "crumb", 10, 72);
  if (e.kind === "splitter")
    for (const d of [-14, 14]) {
      const child = spawnEnemy(s, "jellet", 0.5, 0, e.x + 4);
      child.y = child.baseY = Math.max(TOP, Math.min(s.floorY - 18, e.y + d));
    }
  const drops = e.kind === "piranha" || e.kind === "jellet" ? 1 : 2;
  for (let i = 0; i < drops; i++)
    s.pickups.push({ kind: "coin", x: e.x, y: e.y, vx: 20 + rnd(s) * 30, vy: -30 + rnd(s) * 60, t: 0 });
  if (s.hearts < s.maxHearts && rnd(s) < rules.heartDrop) s.pickups.push({ kind: "heart", x: e.x, y: e.y, vx: 0, vy: 0, t: 0 });
  else if (!s.shield && e.kind !== "piranha" && rnd(s) < 0.14) s.pickups.push({ kind: "shield", x: e.x, y: e.y, vx: 0, vy: 0, t: 0 });
}

function damage(s: Sim, e: Enemy, n: number) {
  if (e.hp <= 0 || s.phase === "bossDown") return;
  e.hp -= n;
  e.flash = 0.08;
  if (e.hp > 0) return;
  kill(s, e);
  if (e.kind === "boss") {
    if (s.level.world === 4) e.frame = 11;
    s.phase = "bossDown";
    s.fx.push("bossDown");
    s.phaseT = 0;
    s.eshots.length = 0;
    s.shake = 0.6;
  }
}

/** Harms everything within `r` of a point; an ink bomb also stuns. */
function blast(s: Sim, x: number, y: number, r: number, n: number, stun = 0, spare?: Enemy) {
  for (const e of [...s.enemies]) {
    if (e === spare || e.hp <= 0) continue;
    if (Math.hypot(e.x - x, hitY(s, e) - y) > r + e.hw) continue;
    if (stun) e.stun = stun;
    damage(s, e, n);
  }
}

function explode(s: Sim, x: number, y: number) {
  const kind = s.loadout.bomb;
  const b = BOMBS.find((v) => v.id === kind)!;
  s.booms.push({ kind, x, y, t: 0, air: y < s.floorY - 14 });
  s.shake = Math.max(s.shake, 0.18);
  s.fx.push("kill");
  blast(s, x, y, b.radius, b.damage, kind === "ink" ? 4 : 0);
  if (kind === "urchin")
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      s.shots.push({ x, y, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200, weapon: "pearl" });
    }
}

function updateGear(s: Sim, dt: number, input: Input, live: boolean) {
  s.bombCd -= dt;
  if (live && input.bomb && s.bombCd <= 0) {
    s.bombCd = BOMB_COOLDOWN / (s.loadout.perk === "fuse" ? 2 : 1);
    s.bombs.push({ x: s.px + 10, y: s.py + 4, vx: 130, vy: -30, t: 0 });
  }
  for (let i = s.bombs.length - 1; i >= 0; i--) {
    const b = s.bombs[i];
    b.t += dt;
    b.vy += 90 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    const touched = s.enemies.some((e) => e.hp > 0 && Math.abs(b.x - e.x) < e.hw + 6 && Math.abs(b.y - hitY(s, e)) < e.hh + 6);
    if (touched || b.t > 1.1 || b.y > s.floorY || b.x > s.viewW - 6) {
      s.bombs.splice(i, 1);
      explode(s, b.x, Math.min(b.y, s.floorY));
    }
  }
  for (let i = s.booms.length - 1; i >= 0; i--) if ((s.booms[i].t += dt) > BOOM_SECONDS) s.booms.splice(i, 1);
  for (let i = s.inks.length - 1; i >= 0; i--) if ((s.inks[i].t += dt) > INK_SECONDS) s.inks.splice(i, 1);

}

/** The friends who hide and are found, and the chest that rains coins. */
function updateFinds(s: Sim, dt: number, live: boolean) {
  const endlessDive = isEndless(s.level.id);
  // One friend at a time hides ahead: first by the sand, then up under the surface.
  if (live && !s.hidden && s.t >= s.nextFriend) {
    const kind: FriendId | null = !s.friends.tetra ? "tetra" : !s.friends.wrasse ? "wrasse" : null;
    if (kind) s.hidden = { kind, x: s.viewW + 14, y: 0 };
    s.nextFriend = s.t + (endlessDive ? 30 : s.level.end * 0.4);
  }
  const h = s.hidden;
  if (h) {
    h.x -= s.level.speed * 0.5 * dt;
    h.y = h.kind === "tetra" ? s.floorY - 5 + Math.sin(s.t * 2.2) * 3 : 15 + Math.sin(s.t * 1.8) * 3;
    if (live && Math.abs(h.x - s.px) < 15 && Math.abs(h.y - s.py) < 15) {
      s.friends[h.kind] = { x: h.x, y: h.y, cd: h.kind === "tetra" ? 0.5 : 20 };
      puff(s, h.x, h.y, 8, SPR.spark, 60);
      s.fx.push("power");
      s.hidden = null;
    } else if (h.x < -16) s.hidden = null;
  }
  const k = Math.min(1, dt * 5);
  for (const kind of ["tetra", "wrasse"] as const) {
    const f = s.friends[kind];
    if (!f) continue;
    const up = kind === "tetra" ? -14 : 14;
    f.x += (s.px - 22 - f.x) * k;
    f.y += (s.py + up + Math.sin(s.t * 4 + up) * 3 - f.y) * k;
    if (!live) continue;
    f.cd -= dt;
    if (f.cd > 0) continue;
    if (kind === "tetra") {
      f.cd = 0.8;
      s.shots.push({ x: f.x + 6, y: f.y, vx: 250, vy: 0, weapon: "pearl" });
    } else if (s.hearts < s.maxHearts) {
      f.cd = 25;
      s.hearts += 1;
      s.fx.push("heart");
    }
  }

  if (live && !s.chest && s.t >= s.nextChest) {
    s.chest = { x: s.viewW + 20, t: 2.5, empty: false };
    s.nextChest = endlessDive ? s.t + 45 : Infinity;
  }
  const c = s.chest;
  if (c) {
    c.t += dt;
    // It rests on the seabed, so it passes exactly as fast as the sand does.
    c.x -= s.level.speed * dt;
    if (live && chestOpen(c) && Math.abs(c.x - s.px) < 18 && s.py > s.floorY - 30) {
      c.empty = true;
      s.rain = RAIN_SECONDS + (s.loadout.perk === "luck" ? 2 : 0);
      s.rainCd = 0;
      s.fx.push("power");
      puff(s, c.x, s.floorY - 10, 14, SPR.spark, 80);
    } else if (c.x < -30) s.chest = null;
  }
  if (live && !s.clam && s.t >= s.nextClam) {
    s.clam = { x: s.viewW + 20, t: 1, empty: false };
    const late = s.level.end * 0.72;
    s.nextClam = endlessDive ? s.t + 40 : s.t < late ? late : Infinity;
  }
  const m = s.clam;
  if (m) {
    m.t += dt;
    m.x -= s.level.speed * dt;
    if (live && chestOpen(m) && Math.abs(m.x - s.px) < 18 && s.py > s.floorY - 30) {
      // The pearl lends one of the shop's powers for a short while.
      m.empty = true;
      s.boost = { id: BOOSTS[Math.floor(rnd(s) * BOOSTS.length)], t: BOOST_SECONDS };
      s.fx.push("power");
      puff(s, m.x, s.floorY - 10, 12, SPR.spark, 70);
    } else if (m.x < -30) s.clam = null;
  }
  if (s.rain > 0 && live) {
    s.rain -= dt;
    s.rainCd -= dt;
    if (s.rainCd <= 0) {
      // A downpour over the whole width of the screen.
      s.rainCd = 0.1;
      for (let i = 0; i < 3; i++)
        s.pickups.push({ kind: "coin", x: ((i + rnd(s)) / 3) * s.viewW, y: 10, vx: 0, vy: 90 + rnd(s) * 70, t: 0, rain: true });
    }
  }
}

function updateBoss(s: Sim, e: Enemy, dt: number) {
  const rules = RULES[s.difficulty];
  const home = s.viewW - sw(e.spr) * 0.5 - 8;
  const world = s.level.world;
  if (world === 4) return junkKing(s, e, dt);
  if (e.mode === 0) {
    e.x -= 50 * dt;
    if (e.x <= home) {
      e.x = home;
      e.mode = 1;
    }
    return;
  }
  const span = (s.floorY - TOP) * 0.3;
  // The old whale also calls five of the charging whales of its streets.
  if (world === 3 && e.mode === 1) {
    s.podCd -= dt * rules.enemyFire;
    if (s.podCd <= 0 && !s.enemies.some((o) => o.kind === "orca")) {
      s.podCd = 10;
      for (let i = 0; i < 5; i++) {
        const orca = spawnEnemy(s, "orca", 0.08 + i * 0.21, 0, e.x - 20);
        orca.hp = orca.maxHp = Math.max(1, Math.ceil(4 * rules.enemyHp));
        orca.cd = 0.8 + i * 0.4;
      }
      s.fx.push("whale");
    }
  }
  if (e.mode === 1) {
    const sway = e.baseY + Math.sin(e.t * 0.9) * span;
    // The shark glides back from wherever its lunge left it; the others keep their steady swing.
    e.y = world === 3 ? e.y + (sway - e.y) * Math.min(1, dt * 3) : sway;
    e.x += (home - e.x) * Math.min(1, dt * 3);
    e.cd -= dt * rules.enemyFire;
    if (e.burst > 0) {
      e.seed -= dt;
      if (e.seed <= 0) {
        e.seed = 0.16;
        e.burst -= 1;
        aim(s, e.x - sw(e.spr) * 0.35, e.y, 120);
      }
    }
    if (e.cd <= 0) {
      e.n += 1;
      const special = e.n % 3 === 0;
      const mx = e.x - sw(e.spr) * 0.35;
      if (world === 0) {
        if (special) {
          e.mode = 2;
          e.cd = 0.7;
          return;
        }
        for (const d of [-0.28, 0, 0.28]) aim(s, mx, e.y, 85, d);
        e.cd = 2.2;
      } else if (world === 1) {
        if (special) {
          spawnEnemy(s, "jelly", 0.25, 0, e.x - 20);
          spawnEnemy(s, "jelly", 0.75, 0, e.x - 20);
        } else ring(s, e.x - 10, e.y, 10, 62, e.n * 0.31);
        e.cd = 2.6;
      } else if (world === 2) {
        if (special) {
          const gap = TOP + 14 + rnd(s) * (s.floorY - TOP - 40);
          for (let y = TOP - 6; y < s.floorY; y += 13) if (Math.abs(y - gap) > 24) s.eshots.push({ x: mx, y, vx: -72, vy: 0 });
          if (e.hp < e.maxHp / 2) {
            spawnEnemy(s, "piranha", 0.2, 1);
            spawnEnemy(s, "piranha", 0.8, 1);
          }
        } else {
          e.burst = 3;
          e.seed = 0;
        }
        e.cd = 1.9;
      } else {
        // Iron Jaw: bursts of shot, then eels, then a lunge at the fish.
        const enraged = e.hp < e.maxHp / 2;
        if (special) {
          e.mode = 2;
          e.cd = enraged ? 0.8 : 1.1;
          return;
        }
        if (e.n % 3 === 2 && s.enemies.length < 3) {
          spawnEnemy(s, "eel", 0.2, 0, e.x - 30);
          spawnEnemy(s, "eel", 0.8, 0, e.x - 30);
        } else {
          e.burst = enraged ? 5 : 3;
          e.seed = 0;
        }
        e.cd = enraged ? 1.6 : 2.1;
      }
    }
    return;
  }
  if (e.mode === 2) {
    // Winding up: the guardian flashes, then charges.
    e.cd -= dt;
    e.x += 14 * dt;
    // Iron Jaw lines up with the fish, then holds still long enough to be dodged.
    if (world === 3 && e.cd > 0.35) e.y += (s.py - e.y) * Math.min(1, dt * 5);
    if (e.cd <= 0) e.mode = 3;
    return;
  }
  if (e.mode === 3) {
    e.x -= (world === 3 ? 290 : 250) * dt;
    if (e.x < sw(e.spr) * 0.5) e.mode = 4;
    return;
  }
  e.x += 90 * dt;
  if (e.x >= home) {
    e.x = home;
    e.mode = 1;
    e.cd = 1.4;
  }
}

/**
 * The shared rhythm of a hunter: it roams (mode 0), winds up where the player can see it (mode 1),
 * then strikes (mode 2). `burst` counts the time spent in the current mode.
 */
function hunt(e: Enemy, dt: number, rate: number, ready: boolean, windup: number, strike: number, rest: number, onStrike?: () => void) {
  if (e.mode === 0) {
    e.cd -= dt * rate;
    if (e.cd <= 0 && ready) {
      e.mode = 1;
      e.burst = 0;
    }
    return;
  }
  e.burst += dt;
  if (e.mode === 1 && e.burst >= windup) {
    e.mode = 2;
    e.burst = 0;
    onStrike?.();
  } else if (e.mode === 2 && e.burst >= strike) {
    e.mode = 0;
    e.cd = rest;
  }
}

/** Loose spines or stones leave the body from where the picture shows them, and fly straight on outward. */
function scatter(s: Sim, e: Enemy, art: "spine" | "pebble", at: readonly (readonly number[])[], speed: number) {
  at.forEach(([dx, dy], i) => {
    const d = Math.hypot(dx, dy) || 1;
    s.eshots.push({ x: e.x + dx, y: e.y + dy, vx: (dx / d) * speed, vy: (dy / d) * speed, art, i });
  });
}

/** Bits thrown evenly all round a creature. */
function burst(s: Sim, e: Enemy, art: NonNullable<Shot["art"]>, n: number, speed: number) {
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI * 2;
    s.eshots.push({ x: e.x + Math.cos(a) * e.hw, y: e.y + Math.sin(a) * e.hh, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, art, i });
  }
}

/** A shot at the fish that wears its own picture. */
function spit(s: Sim, x: number, y: number, speed: number, art: NonNullable<Shot["art"]>, spread = 0) {
  aim(s, x, y, speed, spread);
  s.eshots[s.eshots.length - 1].art = art;
}

/**
 * The Junk King: it drifts in as one more rubbish heap, rises, and throws what it wears.
 * Modes: 0 heap, 1 rising, 2 stalking, 3 throw, 4 slam, 5 charge, 6 shedding, 7 charging back.
 */
function junkKing(s: Sim, e: Enemy, dt: number) {
  const rules = RULES[s.difficulty];
  const home = s.viewW - 74;
  const feet = junkGround(s) - JUNK.king.foot;
  const go = (mode: number) => {
    e.mode = mode;
    e.burst = 0;
    e.n += mode === 3 || mode === 4 || mode === 5 ? 1 : 0;
  };
  e.y = feet;
  e.burst += dt;
  if (e.mode === 0) {
    e.frame = 0;
    e.x -= 60 * dt;
    if (e.x <= home) {
      e.x = home;
      go(1);
    }
    return;
  }
  if (e.mode === 1) {
    e.frame = e.burst < 0.8 ? 0 : e.burst < 1.2 ? 1 : 2;
    if (e.burst > 0.8 && e.burst - dt <= 0.8) s.shake = 0.5;
    if (e.burst > 1.6) {
      e.cd = 1;
      go(2);
    }
    return;
  }
  if (!e.bare && e.hp < e.maxHp * 0.5 && e.mode === 2) go(6);
  if (e.mode === 6) {
    // Its junk shakes loose, and the bags go with it.
    e.frame = e.burst < 0.6 ? 8 : 9;
    if (e.burst > 0.6 && e.burst - dt <= 0.6) {
      s.shake = 0.5;
      for (let i = 0; i < 4; i++) s.bags.push({ x: e.x - 20 + i * 18, y: e.y - 40 + (i % 2) * 30, kind: (i % 3) as Bag["kind"], phase: i });
    }
    if (e.burst > 1.5) {
      e.bare = true;
      e.cd = 0.8;
      go(2);
    }
    return;
  }
  const idle = e.bare ? 10 : 3 + (Math.floor(e.t * 3) % 2);
  if (e.mode === 2) {
    e.frame = idle;
    e.x += (home - 18 + Math.sin(e.t * 0.9) * 18 - e.x) * Math.min(1, dt * 3);
    e.cd -= dt * rules.enemyFire;
    if (e.cd <= 0) go(3 + (e.n % 3));
    return;
  }
  const wind = e.bare ? 0.5 : 0.75;
  const struck = e.burst >= wind && e.burst - dt < wind;
  if (e.mode === 3) {
    e.frame = e.burst < wind ? (e.bare ? 10 : 5) : e.bare ? 10 : 7;
    if (e.burst < wind) e.flash = (e.burst * 14) % 2 < 1 ? 0.04 : 0;
    if (struck)
      for (const d of e.bare ? [-0.45, -0.22, 0, 0.22, 0.45] : [-0.25, 0.1]) spit(s, e.x - e.hw, e.y - 12, e.bare ? 100 : 85, e.bare ? "rock" : "tyre", d);
    if (e.burst > wind + 0.6) {
      e.cd = e.bare ? 1.1 : 1.8;
      go(2);
    }
  } else if (e.mode === 4) {
    e.frame = e.burst < wind ? (e.bare ? 10 : 5) : e.bare ? 3 : 6;
    if (e.bare && e.burst >= wind) e.frame = 10;
    if (struck) {
      s.shake = 0.45;
      const n = e.bare ? 9 : 6;
      for (let i = 0; i < n; i++) {
        const a = Math.PI + ((i + 0.5) / n) * (Math.PI * 0.6);
        s.eshots.push({ x: e.x - e.hw, y: junkGround(s) - 6, vx: Math.cos(a) * 82, vy: Math.sin(a) * 82, art: "rock", i });
      }
    }
    if (e.burst > wind + 0.6) {
      e.cd = e.bare ? 1.1 : 1.8;
      go(2);
    }
  } else if (e.mode === 5) {
    // A charge along the floor: swim over it.
    e.frame = e.burst < wind ? (e.bare ? 10 : 5) : idle;
    if (e.burst < wind) e.flash = (e.burst * 14) % 2 < 1 ? 0.04 : 0;
    else {
      e.x -= (e.bare ? 190 : 150) * dt;
      if (e.x < s.viewW * 0.22) go(7);
    }
  } else {
    e.frame = idle;
    e.x += 100 * dt;
    if (e.x >= home - 18) {
      e.cd = 1.2;
      go(2);
    }
  }
}

function updateBags(s: Sim, dt: number, live: boolean) {
  if (s.dizzy > 0) s.dizzy -= dt;
  if (s.level.world !== 4) return;
  s.bagCd -= dt;
  if (s.bagCd <= 0 && live) {
    s.bagCd = 1.8 + rnd(s) * 2;
    s.bags.push({ x: s.viewW + 20, y: TOP + rnd(s) * (s.floorY - TOP - 24), kind: Math.min(2, Math.floor(rnd(s) * 3)) as Bag["kind"], phase: rnd(s) * 6 });
  }
  for (let i = s.bags.length - 1; i >= 0; i--) {
    const b = s.bags[i];
    b.x -= (s.level.speed * 0.8 + 8) * dt;
    b.y += Math.sin(s.t * 1.7 + b.phase) * 14 * dt;
    if (live && s.dizzy <= 0 && Math.abs(b.x - s.px) < 14 && Math.abs(b.y - s.py) < 11) {
      s.dizzy = DIZZY_SECONDS;
      s.stuck = b.kind;
      s.fx.push("hit");
      s.bags.splice(i, 1);
    } else if (b.x < -24) s.bags.splice(i, 1);
  }
}

const clampY = (s: Sim, y: number) => Math.max(TOP, Math.min(s.floorY - 18, y));
const toward = (from: number, to: number, by: number) => from + Math.max(-by, Math.min(by, to - from));

function updateEnemy(s: Sim, e: Enemy, dt: number) {
  const rules = RULES[s.difficulty];
  const spd = rules.enemySpeed;
  e.t += dt;
  if (e.flash > 0) e.flash -= dt;
  if (e.stun > 0 && e.kind !== "boss") {
    // Stunned: it drifts with the current and cannot attack.
    e.stun -= dt;
    e.x -= s.level.speed * 0.4 * dt;
    if (foe(e.kind)) e.mode = 0;
    e.cd = Math.max(e.cd, 0.6);
    return;
  }
  switch (e.kind) {
    case "boss":
      updateBoss(s, e, dt);
      break;
    case "piranha":
      e.x -= (72 + e.seed * 20) * spd * dt;
      if (e.mode === 1) e.baseY += Math.sign(s.py - e.baseY) * Math.min(Math.abs(s.py - e.baseY), 34 * spd * dt);
      e.y = e.baseY + Math.sin(e.t * 5 + e.seed * 6) * 5;
      break;
    case "puffer":
      e.x -= 30 * spd * dt;
      e.y = e.baseY + Math.sin(e.t * 1.4 + e.seed * 6) * 10;
      e.cd -= dt * rules.enemyFire;
      if (e.cd <= 0 && e.x < s.viewW - 16 && e.x > 40) {
        e.cd = 2.8;
        ring(s, e.x, e.y, rules.spikes, 58, e.seed * 6);
        e.flash = 0.1;
      }
      break;
    case "jelly":
      e.x -= 24 * spd * dt;
      e.y = Math.max(TOP, Math.min(s.floorY - 16, e.baseY + Math.sin(e.t * 1.7 + e.seed * 6) * 32));
      break;
    case "angler": {
      const hold = s.viewW - 46 - e.seed * 50;
      if (e.t < 7 && e.x > hold) e.x -= 60 * dt;
      else if (e.t >= 7) e.x -= 70 * spd * dt;
      e.y = e.baseY + Math.sin(e.t * 1.2 + e.seed * 6) * 16;
      e.cd -= dt * rules.enemyFire;
      if (e.cd <= 0 && e.t < 7 && e.x <= hold + 4) {
        e.cd = 1.7;
        aim(s, e.x - 14, e.y, 78);
      }
      break;
    }
    case "eel": {
      // It swims in, charges up in plain sight, then throws a bolt.
      e.x -= (38 + e.seed * 12) * (e.mode === 0 ? 1 : 0.3) * spd * dt;
      if (e.mode === 0) e.y = clampY(s, toward(e.y, e.baseY + Math.sin(e.t * 3 + e.seed * 6) * 18, 60 * dt));
      const ready = e.x < s.viewW - 20 && e.x > s.px + 50;
      hunt(e, dt, rules.enemyFire, ready, 0.8, 0.4, 2, () => {
        const x = e.x - 34;
        const a = Math.max(-0.4, Math.min(0.4, Math.atan2(s.py - e.y, x - s.px)));
        for (const d of s.difficulty === "hard" ? [-0.16, 0.16] : [0])
          s.eshots.push({ x, y: e.y, vx: -Math.cos(a + d) * 165, vy: Math.sin(a + d) * 165, bolt: true });
      });
      e.frame = e.mode === 0 ? Math.floor(e.t * 7) % 4 : e.mode === 1 ? 4 + Math.min(2, Math.floor((e.burst / 0.8) * 3)) : 7;
      return;
    }
    case "mantis": {
      // It walks the sand and punches a fan of shock waves.
      e.x -= (s.level.speed + (e.mode === 0 ? 10 : 0)) * dt;
      e.y = standY(s, e.x);
      const ready = e.x < s.viewW - 20 && e.x > s.px + 30 && e.x - s.px < 190;
      hunt(e, dt, rules.enemyFire, ready, 0.55, 0.35, 1.5, () => {
        for (const d of [-0.25, 0, 0.25]) aim(s, e.x - 24, e.y - 6, 105, d);
      });
      break;
    }
    case "cuttle": {
      // Its colours ripple, then it darts at the fish with its tentacles out.
      e.x -= (e.mode === 2 ? 200 : e.mode === 1 ? 6 : 28) * spd * dt;
      if (e.mode === 2) e.y = clampY(s, toward(e.y, s.py, 90 * dt));
      else e.y = clampY(s, toward(e.y, e.baseY + Math.sin(e.t * 1.5 + e.seed * 6) * 14, 40 * dt));
      hunt(e, dt, rules.enemyFire, e.x < s.viewW - 24 && e.x > s.px + 60, 0.8, 0.6, 2);
      break;
    }
    case "orca": {
      // It stalks the fish from the right, stops to aim, then lunges straight through.
      const hold = s.viewW - 56 - e.seed * 30;
      if (e.mode === 0) {
        if (e.x > hold) e.x -= 80 * dt;
        e.y = clampY(s, toward(e.y, s.py, 38 * spd * dt));
      } else if (e.mode === 2) e.x -= 240 * spd * dt;
      hunt(e, dt, rules.enemyFire, e.x <= hold + 2, 0.75, 20, 0);
      break;
    }
    case "sword": {
      if (e.mode === 0) e.x -= 45 * spd * dt;
      else if (e.mode === 1) {
        if (e.burst < 0.4) e.y = clampY(s, toward(e.y, s.py, 80 * dt));
      } else e.x -= 270 * spd * dt;
      // One that never found its moment swims on rather than loitering.
      if (e.mode === 0 && e.x <= s.px + 90) e.x -= 40 * dt;
      hunt(e, dt, rules.enemyFire * 2, e.x < s.viewW - 30 && e.x > s.px + 90, 0.65, 20, 0);
      break;
    }
    case "lion":
      e.x -= 22 * spd * dt;
      e.y = clampY(s, e.baseY + Math.sin(e.t * 1.4 + e.seed * 6) * 14);
      hunt(e, dt, rules.enemyFire, e.x < s.viewW - 20 && e.x > 40, 0.6, 0.4, 2.2, () => scatter(s, e, "spine", SPINES, 85));
      break;
    case "octopus": {
      // It swells, then squirts a cloud of ink to blind the fish.
      e.x -= (e.mode === 0 ? 24 : 8) * spd * dt;
      e.y = clampY(s, e.baseY + Math.sin(e.t * 1.2 + e.seed * 6) * 30);
      const before = e.mode === 2 ? e.burst : 0;
      hunt(e, dt, rules.enemyFire, e.x < s.viewW - 30 && e.x > s.px + 50, 0.6, 1, 3.2);
      if (e.mode === 2 && before < 0.55 && e.burst >= 0.55)
        s.inks.push({ x0: e.x - 30, y0: e.y, x1: Math.max(s.px + 34, e.x - 150), y1: s.py, t: 0 });
      e.frame = e.mode === 0 ? [0, 1, 3, 6][Math.floor(e.t * 5) % 4] : e.mode === 1 ? 0 : [2, 4, 5, 7, 8][Math.min(4, Math.floor(e.burst * 5))];
      break;
    }
    case "archer":
      e.x -= 26 * spd * dt;
      e.y = clampY(s, e.baseY + Math.sin(e.t * 2 + e.seed * 6) * 12);
      hunt(e, dt, rules.enemyFire, e.x < s.viewW - 20 && e.x > s.px + 30, 0.6, 0.4, 2.2, () => spit(s, e.x - 16, e.y, 105, "glob"));
      e.frame = e.mode === 0 ? Math.floor(e.t * 4) % 2 : e.mode + 1;
      break;
    case "hagfish":
      e.x -= 34 * spd * dt;
      e.y = clampY(s, e.baseY + Math.sin(e.t * 2.4 + e.seed * 6) * 22);
      hunt(e, dt, rules.enemyFire, e.x < s.viewW - 20 && e.x > s.px + 40, 0.6, 0.4, 2.4, () => spit(s, e.x - 28, e.y, 78, "bigglob"));
      e.frame = e.mode === 0 ? Math.floor(e.t * 5) % 2 : 2;
      break;
    case "scalefish":
      // It curls, shudders, and shakes its scales off in every direction.
      e.x -= (e.mode === 0 ? 24 : 6) * spd * dt;
      e.y = clampY(s, e.baseY + Math.sin(e.t * 1.5 + e.seed * 6) * 16);
      hunt(e, dt, rules.enemyFire, e.x < s.viewW - 30 && e.x > 50, 0.8, 0.5, 2.6, () => burst(s, e, "scale", 12, 80));
      e.frame = e.mode === 0 ? 0 : e.mode === 1 ? (e.burst < 0.4 ? 1 : 2) : 3;
      break;
    case "sponge":
      e.x -= 26 * spd * dt;
      e.y = clampY(s, e.baseY + Math.sin(e.t * 1.8 + e.seed * 6) * 20);
      e.frame = 0;
      break;
    case "porcupine":
      e.x -= 22 * spd * dt;
      e.y = clampY(s, e.baseY + Math.sin(e.t * 1.6 + e.seed * 6) * 18);
      hunt(e, dt, rules.enemyFire, e.x < s.viewW - 24 && e.x > s.px + 30, 0.7, 0.4, 2.4, () => {
        for (const d of [-0.35, 0, 0.35]) spit(s, e.x - 14, e.y, 74, "urchinball", d);
      });
      e.frame = 0;
      break;
    case "stonefish":
      e.x -= 18 * spd * dt;
      e.y = clampY(s, e.baseY + Math.sin(e.t * 1.1 + e.seed * 6) * 6);
      hunt(e, dt, rules.enemyFire, e.x < s.viewW - 24 && e.x > s.px + 30, 0.6, 0.3, 1.8, () => spit(s, e.x - 18, e.y, 112, "rock"));
      e.frame = 0;
      break;
    case "hermit":
      // It scuttles over the litter and flings bits of its stinging anemones.
      e.x -= (s.level.speed * 0.8 + 6 * Math.sin(e.t * 3)) * spd * dt;
      e.y = junkGround(s) - JUNK.hermit.foot;
      hunt(e, dt, rules.enemyFire, e.x < s.viewW - 16 && e.x > s.px + 30, 0.6, 0.4, 2.2, () => {
        for (const d of [-0.16, 0.16]) spit(s, e.x - 6, e.y - 16, 72, "sting", d);
      });
      e.frame = e.mode === 0 ? Math.floor(e.t * 4) % 2 : e.mode + 1;
      break;
    case "turtle":
      // A slow wall of shell that now and then pulls in and rams.
      e.x -= (e.mode === 2 ? 150 : e.mode === 1 ? 0 : 18) * spd * dt;
      if (e.mode === 0) e.y = clampY(s, toward(e.y, s.py, 14 * dt));
      hunt(e, dt, rules.enemyFire, e.x < s.viewW - 30 && e.x > s.px + 50, 0.8, 0.8, 2.6);
      break;
    case "seahorse":
      // It holds its place and spits three quick shots.
      e.x -= (e.x > s.viewW - 60 - e.seed * 40 ? 45 : 14) * spd * dt;
      e.y = clampY(s, e.baseY + Math.sin(e.t * 2.2 + e.seed * 6) * 22);
      hunt(e, dt, rules.enemyFire, e.x < s.viewW - 20 && e.x > s.px + 40, 0.5, 0.5, 2.2, () => {
        for (const d of [-0.22, 0, 0.22]) aim(s, e.x - 10, e.y - 8, 100, d);
      });
      break;
    case "shark":
      // It lines the fish up, shudders, and dashes straight through.
      e.x -= (e.mode === 2 ? 250 : e.mode === 1 ? 0 : e.x > s.px + 90 ? 40 : 80) * spd * dt;
      if (e.mode === 1 && e.burst < 0.5) e.y = clampY(s, toward(e.y, s.py, 70 * dt));
      hunt(e, dt, rules.enemyFire * 1.5, e.x < s.viewW - 30 && e.x > s.px + 90, 0.75, 20, 0);
      break;
    case "stonepuff":
      // It puffs up and throws its stones.
      e.x -= 24 * spd * dt;
      e.y = clampY(s, e.baseY + Math.sin(e.t * 1.6 + e.seed * 6) * 18);
      hunt(e, dt, rules.enemyFire, e.x < s.viewW - 24 && e.x > 40, 0.7, 0.45, 2.4, () => scatter(s, e, "pebble", STONES, 80));
      break;
    case "drone": {
      const hold = s.viewW - 50 - e.seed * 40;
      if (e.t < 8 && e.x > hold) e.x -= 70 * dt;
      else if (e.t >= 8) e.x -= 70 * spd * dt;
      e.y = clampY(s, toward(e.y, e.t < 8 ? s.py : e.y, 26 * dt));
      hunt(e, dt, rules.enemyFire, e.x <= hold + 4 && e.x > s.px + 30, 0.55, 0.3, 1.2, () => {
        aim(s, e.x - 18, e.y + 3, 170);
        s.eshots[s.eshots.length - 1].art = "bullet";
      });
      break;
    }
    case "scorpion":
    case "shrimp":
    case "trigger":
    case "coralfish":
    case "lantern":
    case "viper":
    case "squid":
    case "boxjelly":
    case "lionjelly":
    case "crownjelly":
    case "lobster":
    case "cone":
    case "scorpcrab": {
      const g = GUNS[e.kind];
      if (WALKERS.has(e.kind)) {
        e.x -= (s.level.speed + 4 + 4 * Math.sin(e.t * 3)) * dt;
        e.y = walkY(s, e.kind, e.x);
      } else {
        // Jellyfish move in pulses, the rest cruise.
        e.x -= (g.pulse ? 10 + 30 * Math.max(0, Math.sin(e.t * 3)) : g.speed) * spd * dt;
        e.y = Math.min(clampY(s, e.baseY + Math.sin(e.t * (g.pulse ? 1.3 : 1.8) + e.seed * 6) * g.sway), s.floorY - REEF[e.kind].dh * 0.4);
      }
      e.cd -= dt * rules.enemyFire;
      if (e.cd <= 0 && e.x < s.viewW - 16 && e.x > s.px + 30) {
        e.cd = g.rest;
        const x = e.x - REEF[e.kind].dw * 0.4;
        const y = WALKERS.has(e.kind) ? e.y - 4 : e.y;
        for (const d of g.spread) {
          aim(s, x, y, g.v, d);
          if (g.art) s.eshots[s.eshots.length - 1].art = g.art;
        }
        e.flash = 0.1;
      }
      // The jellyfish's three shapes, out and back.
      e.frame = g.pulse ? [0, 1, 2, 1][Math.floor(e.t * 5 + e.seed * 4) % 4] : 0;
      return;
    }
    case "crab": {
      // It scuttles with the seabed and lobs shot up at the fish.
      e.x -= (s.level.speed + 6 * Math.sin(e.t * 3)) * spd * dt;
      e.y = crabY(s, e.x);
      e.cd -= dt * rules.enemyFire;
      if (e.cd <= 0 && e.x < s.viewW - 16 && e.x > s.px + 30) {
        e.cd = 1.9;
        aim(s, e.x - 4, e.y - 10, 70);
        e.flash = 0.1;
      }
      break;
    }
    case "medusa":
      // It moves in pulses and now and then lets off four slow sparks.
      e.x -= (12 + 26 * Math.max(0, Math.sin(e.t * 3))) * spd * dt;
      e.y = Math.max(TOP, Math.min(s.floorY - 18, e.baseY + Math.sin(e.t * 1.3 + e.seed * 6) * 24));
      e.cd -= dt * rules.enemyFire;
      if (e.cd <= 0 && e.x < s.viewW - 16 && e.x > 40) {
        e.cd = 2.7;
        ring(s, e.x, e.y, 4, 46, Math.PI / 4);
      }
      break;
    case "tracker":
      // A mine that steers itself after the fish.
      e.x -= s.level.speed * 1.15 * dt;
      e.baseY = toward(e.baseY, s.py, 22 * spd * dt);
      e.y = e.baseY + Math.sin(e.t * 2 + e.seed * 6) * 3;
      break;
    case "dart": {
      // It lines up, blinks, and shoots itself across the screen.
      const hold = s.viewW - 44 - e.seed * 30;
      if (e.mode === 0) {
        e.x -= 90 * dt;
        e.baseY = toward(e.baseY, s.py, 60 * spd * dt);
        if (e.x <= hold && e.t > 1.1) {
          e.mode = 1;
          e.cd = 0.45 / spd;
        }
      } else if (e.mode === 1) {
        e.x += 10 * dt;
        e.cd -= dt;
        e.flash = (e.t * 12) % 2 < 1 ? 0.04 : 0;
        if (e.cd <= 0) e.mode = 2;
      } else e.x -= 280 * spd * dt;
      e.y = e.baseY;
      break;
    }
    case "stalker": {
      // It keeps its distance, dodges pearls and aims where the fish is going.
      const hold = s.viewW - 54 - e.seed * 40;
      if (e.t < 9 && e.x > hold) e.x -= 60 * dt;
      else if (e.t >= 9) e.x -= 70 * spd * dt;
      const danger = s.shots.find((p) => p.x < e.x && e.x - p.x < 80 && Math.abs(p.y - e.y) < e.hh + 8);
      if (danger) e.baseY += (e.y >= danger.y ? 70 : -70) * spd * dt;
      else e.baseY = toward(e.baseY, s.py, 12 * spd * dt);
      e.baseY = Math.max(TOP + 10, Math.min(s.floorY - 24, e.baseY));
      e.y = e.baseY + Math.sin(e.t * 1.2 + e.seed * 6) * 6;
      e.cd -= dt * rules.enemyFire;
      if (e.cd <= 0 && e.t < 9 && e.x <= hold + 4) {
        e.cd = 1.5;
        const x = e.x - 14;
        const time = Math.hypot(s.px - x, s.py - e.y) / 92;
        const a = Math.atan2(s.py + s.pvy * time * 0.5 - e.y, s.px + s.pvx * time * 0.5 - x);
        s.eshots.push({ x, y: e.y, vx: Math.cos(a) * 92, vy: Math.sin(a) * 92 });
      }
      break;
    }
    case "splitter":
      e.x -= 22 * spd * dt;
      e.y = clampY(s, e.baseY + Math.sin(e.t * 1.3 + e.seed * 6) * 22);
      break;
    case "jellet":
      e.x -= 52 * spd * dt;
      e.baseY = toward(e.baseY, s.py, 26 * spd * dt);
      e.y = clampY(s, e.baseY + Math.sin(e.t * 4 + e.seed * 6) * 8);
      break;
    case "mine":
      e.x -= s.level.speed * dt;
      e.y = e.baseY + Math.sin(e.t * 2 + e.seed * 6) * 3;
      break;
  }
  const art = foe(e.kind);
  if (!art || e.kind === "octopus" || e.kind in JUNK) return;
  const pose = e.kind === "drone" ? Math.min(e.mode, 1) * 2 + (e.mode === 0 ? Math.floor(e.t * 4) % 2 : 0) : e.mode === 0 ? Math.floor(e.t * 4) % 2 : e.mode === 1 ? 2 : 3;
  e.frame = e.kind === "stonepuff" ? e.mode : Math.min(pose, art.frames.length - 1);
}

export function step(s: Sim, dtRaw: number, input: Input) {
  const dt = Math.min(dtRaw, 0.05);
  s.t += dt;
  s.phaseT += dt;
  if (s.shake > 0) s.shake -= dt;
  const alive = s.phase !== "lost";
  const live = s.phase === "play" || s.phase === "warn" || s.phase === "boss";

  if (s.phase !== "won") s.scroll += s.level.speed * dt;

  // The fish.
  if (alive) {
    // Quick to answer the stick: nearly full speed within a tenth of a second.
    const k = Math.min(1, dt * 22);
    const way = s.dizzy > 0 ? -1 : 1;
    const top = FISH_SPEED * (s.boost?.id === "speed" ? 1.6 : 1);
    s.pvx += (input.mx * way * top - s.pvx) * k;
    s.pvy += (input.my * way * top - s.pvy) * k;
    if (s.phase === "won") s.pvx += (140 - s.pvx) * k;
    s.px += s.pvx * dt;
    s.py += s.pvy * dt;
    if (s.phase !== "won") s.px = Math.max(16, Math.min(s.viewW - 18, s.px));
    s.py = Math.max(14, Math.min(s.floorY - 8, s.py));
    // A double tap throws the fish forward, untouchable for that instant.
    if (input.dash && s.dashCd <= 0 && s.phase !== "won") {
      s.dash = DASH_SECONDS;
      s.dashCd = DASH_COOLDOWN / (s.loadout.perk === "turbo" ? 2 : 1);
      puff(s, s.px - 10, s.py, 8, SPR.bub_m, 45);
      s.fx.push("dash");
    }
    input.dash = false;
    s.dashCd -= dt;
    if (s.dash > 0) {
      s.dash -= dt;
      s.px = Math.min(s.viewW - 18, s.px + DASH_SPEED * dt);
    }
    if (s.inv > 0) s.inv -= dt;
    if (s.boost && (s.boost.t -= dt) <= 0) s.boost = null;
  } else {
    s.boost = null;
    s.py -= 16 * dt;
    s.px -= 6 * dt;
  }

  s.bubbleCd -= dt;
  if (s.bubbleCd <= 0 && alive) {
    s.bubbleCd = 0.09;
    s.parts.push({
      spr: rnd(s) < 0.6 ? SPR.bub_s : SPR.bub_m,
      x: s.px - 14,
      y: s.py + (rnd(s) - 0.5) * 8,
      vx: -30 - rnd(s) * 20,
      vy: -8 - rnd(s) * 10,
      life: 0.7,
      max: 0.7,
      back: false,
    });
  }
  s.ambientCd -= dt;
  if (s.ambientCd <= 0) {
    s.ambientCd = 0.5;
    ambient(s, rnd(s) * (s.viewW + 60), s.viewH + 6);
  }

  // Firing.
  s.fireCd -= dt;
  if (live && input.fire && s.fireCd <= 0) {
    const w = WEAPONS.find((v) => v.id === s.loadout.weapon)!;
    s.fireCd = w.cooldown * (1 - 0.12 * s.up.rapid) * (s.boost?.id === "rapid" ? 0.45 : 1);
    s.fx.push("shoot");
    const x = s.px + 14;
    const volley = s.power === 1 ? [[0, 0]] : s.power === 2 ? [[-4, 0], [4, 0]] : [[0, 0], [-3, -52], [3, 52]];
    if (s.boost?.id === "spread") for (const vy of [-90, -45, 45, 90]) s.shots.push({ x, y: s.py, vx: w.speed - 16, vy, weapon: w.id });
    for (const [dy, vy] of volley) s.shots.push({ x, y: s.py + dy, vx: vy ? w.speed - 8 : w.speed, vy, weapon: w.id });
  }

  // What swims in.
  if (s.phase === "play") {
    if (isEndless(s.level.id)) endless(s);
    const ev = s.level.events;
    while (s.next < ev.length && ev[s.next].t <= s.t) {
      const e = ev[s.next++];
      if (e.kind === "coin") {
        const n = e.n ?? 6;
        for (let i = 0; i < n; i++) {
          const [ox, oy] = coinOffset(e.shape ?? "line", i, n);
          s.pickups.push({ kind: "coin", x: s.viewW + 16 + ox, y: laneY(s, e.y) + oy, vx: 0, vy: 0, t: i * 0.12 });
        }
      } else if (e.kind === "heart") {
        if (s.hearts < s.maxHearts) s.pickups.push({ kind: "heart", x: s.viewW + 16, y: laneY(s, e.y), vx: 0, vy: 0, t: 0 });
      } else spawnEnemy(s, e.kind, e.y, e.mode ?? 0);
    }
    if (s.next >= ev.length && s.t > s.level.end && !wordDone(s)) {
      // The word is not spelled yet: the water stays busy until it is.
      s.fillerCd -= dt;
      if (s.fillerCd <= 0) {
        s.fillerCd = 5;
        const kind: EnemyKind = s.level.world === 4 ? "sponge" : "piranha";
        spawnEnemy(s, kind, 0.25);
        spawnEnemy(s, kind, 0.7);
        for (let i = 0; i < 5; i++) s.pickups.push({ kind: "coin", x: s.viewW + 16 + i * 16, y: laneY(s, 0.5), vx: 0, vy: 0, t: i * 0.12 });
      }
    } else if (s.next >= ev.length && s.t > s.level.end) {
      if (s.level.boss) {
        s.phase = "warn";
        s.phaseT = 0;
        s.fx.push("warn");
      } else if (s.enemies.length === 0) win(s);
    }
  } else if (s.phase === "warn" && s.phaseT > 2.2) {
    s.phase = "boss";
    s.phaseT = 0;
    spawnBoss(s);
  } else if (s.phase === "bossDown") {
    const b = s.boss;
    if (b) {
      b.y += 14 * dt;
      b.flash = (s.phaseT * 12) % 2 < 1 ? 0.05 : 0;
      if (rnd(s) < dt * 22) puff(s, b.x + (rnd(s) - 0.5) * sw(b.spr) * 0.8, b.y + (rnd(s) - 0.5) * sh(b.spr) * 0.8, 6);
    }
    if (s.phaseT > 1.8) {
      if (b) {
        puff(s, b.x, b.y, 40, SPR.puff, 110);
        for (let i = 0; i < 14; i++)
          s.pickups.push({ kind: "coin", x: b.x, y: b.y, vx: -40 + rnd(s) * 80, vy: -60 + rnd(s) * 120, t: 0 });
      }
      s.enemies.length = 0;
      s.boss = null;
      win(s);
    }
  }

  // Enemies.
  if (s.phase !== "bossDown") {
    for (const e of s.enemies) updateEnemy(s, e, dt);
  }

  updateGear(s, dt, input, live);
  updateFinds(s, dt, live);
  updateBags(s, dt, live);
  updateLetters(s, dt);
  // An endless dive starts the word again a while after it is spelled.
  if (isEndless(s.level.id) && wordDone(s)) {
    s.fillerCd += dt;
    if (s.fillerCd > 20) {
      s.fillerCd = 0;
      s.held.length = 0;
      s.wordPaid = false;
      planLetters(s, 2);
    }
  }

  // The fish's shots against enemies.
  for (let i = s.shots.length - 1; i >= 0; i--) {
    const p = s.shots[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    const w = WEAPONS.find((v) => v.id === (p.weapon ?? "pearl"))!;
    let gone = p.x > s.viewW + 8 || p.x < -8 || p.y < -8 || p.y > s.viewH + 8;
    if (!gone && s.phase !== "bossDown") {
      for (const e of [...s.enemies]) {
        if (e.hp <= 0 || p.passed?.includes(e) || Math.abs(p.x - e.x) > e.hw + w.reach || Math.abs(p.y - hitY(s, e)) > e.hh + w.reach) continue;
        if (w.pierce) (p.passed ??= []).push(e);
        else gone = true;
        puff(s, p.x, p.y, 2, SPR.spark, 40);
        damage(s, e, w.damage);
        if (w.splash) blast(s, p.x, p.y, w.splash, 1, 0, e);
        if (gone) break;
      }
    }
    if (gone) s.shots.splice(i, 1);
  }

  // Enemy shots.
  for (let i = s.eshots.length - 1; i >= 0; i--) {
    const p = s.eshots[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.x < -8 || p.x > s.viewW + 30 || p.y < -8 || p.y > s.viewH + 8) {
      s.eshots.splice(i, 1);
      continue;
    }
    const big = p.art === "bigglob" || p.art === "tyre" || p.art === "glob";
    if (alive && Math.abs(p.x - s.px) < (p.bolt ? 20 : big ? 11 : 8) && Math.abs(p.y - s.py) < (p.bolt ? 8 : big ? 7 : 6) && hurt(s)) s.eshots.splice(i, 1);
  }

  // Touching an enemy.
  for (let i = s.enemies.length - 1; i >= 0; i--) {
    const e = s.enemies[i];
    if (e.hp <= 0 && e.kind !== "boss") {
      s.enemies.splice(i, 1);
      continue;
    }
    if (e.x < -60) {
      s.enemies.splice(i, 1);
      continue;
    }
        // The cuttlefish reaches further while its tentacles are out.
    const ahead = e.kind === "cuttle" && e.mode === 2 && s.px < e.x ? 18 : 0;
    if (alive && e.hp > 0 && e.stun <= 0 && Math.abs(e.x - s.px) < e.hw + 5 + ahead && Math.abs(hitY(s, e) - s.py) < e.hh + 4 && hurt(s) && e.kind === "mine") {
      puff(s, e.x, e.y, 14);
      s.enemies.splice(i, 1);
    }
  }

  // Coins and hearts.
  for (let i = s.pickups.length - 1; i >= 0; i--) {
    const c = s.pickups[i];
    c.t += dt;
    if (c.rain) {
      // It falls in plain sight first, then makes for the fish.
      c.y = Math.min(s.floorY - 4, c.y + c.vy * dt);
    } else {
      c.vx *= 1 - Math.min(1, dt * 3);
      c.vy *= 1 - Math.min(1, dt * 3);
      c.x += (c.vx - s.level.speed) * dt;
      c.y = Math.max(10, Math.min(s.floorY - 4, c.y + c.vy * dt));
    }
    const dx = s.px - c.x;
    const dy = s.py - c.y;
    const d2 = dx * dx + dy * dy;
    const magnet = s.boost?.id === "magnet";
    const pull = c.rain ? (c.t > 0.8 ? 2000 : 13) : magnet ? 170 : 34 * (1 + 0.45 * s.up.magnet);
    if (alive && d2 < pull * pull) {
      const d = Math.sqrt(d2) || 1;
      const v = c.rain ? 300 : magnet ? 260 : 130 + 40 * s.up.magnet;
      c.x += (dx / d) * v * dt;
      c.y += (dy / d) * v * dt;
    }
    if (alive && d2 < 13 * 13) {
      if (c.kind === "coin") collectCoin(s);
      else if (c.kind === "shield") {
        s.shield = true;
        s.fx.push("shield");
      } else {
        if (s.hearts < s.maxHearts) s.hearts += 1;
        else s.score += 100;
        s.fx.push("heart");
      }
      puff(s, c.x, c.y, 4, SPR.spark, 45);
      s.pickups.splice(i, 1);
    } else if (c.x < -12) s.pickups.splice(i, 1);
  }

  // Bubbles and sparks.
  for (let i = s.parts.length - 1; i >= 0; i--) {
    const p = s.parts[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.back) p.x += Math.sin(s.t * 2 + p.y * 0.1) * 6 * dt;
    if (p.life <= 0 || p.y < -10 || p.x < -10) s.parts.splice(i, 1);
  }
  if (s.parts.length > 160) s.parts.splice(0, s.parts.length - 160);

  // Pillars drifting past behind the action.
  for (let i = s.cols.length - 1; i >= 0; i--) {
    s.cols[i].x -= s.level.speed * 0.55 * dt;
    if (s.cols[i].x < -60) s.cols.splice(i, 1);
  }
  s.colGap -= s.level.speed * 0.55 * dt;
  if (s.colGap <= 0 && s.phase !== "won") {
    s.colGap = (s.level.world === 4 ? 340 : 170) + rnd(s) * 150;
    s.cols.push({ x: s.viewW + 60, spr: PILLARS[s.level.world] });
  }
}

function win(s: Sim) {
  s.phase = "won";
  s.phaseT = 0;
  s.score += Math.round(s.hearts * 200 * RULES[s.difficulty].score);
  s.eshots.length = 0;
  s.fx.push("won");
}

export type Hud = {
  hearts: number;
  maxHearts: number;
  coins: number;
  score: number;
  power: number;
  bombReady: boolean;
  boost: BoostId | null;
  boostLeft: number;
  dizzy: boolean;
  shield: boolean;
  word: string;
  /** One mark per letter: "1" held, "0" missing. */
  got: string;
  phase: Phase;
  /** Boss health in 40 steps, or -1 with no boss in the water. */
  boss: number;
  banner: boolean;
  /** Metres swum, on an endless dive; 0 elsewhere. */
  dist: number;
};

export function readHud(s: Sim): Hud {
  return {
    hearts: s.hearts,
    maxHearts: s.maxHearts,
    coins: s.coins,
    score: s.score,
    power: s.power,
    bombReady: s.bombCd <= 0,
    boost: s.boost?.id ?? null,
    boostLeft: s.boost ? Math.ceil(s.boost.t) : 0,
    dizzy: s.dizzy > 0,
    shield: s.shield,
    word: s.word,
    got: Array.from(s.word, (_, i) => (s.held.includes(i) ? "1" : "0")).join(""),
    phase: s.phase,
    boss: s.boss ? Math.max(0, Math.ceil((s.boss.hp / s.boss.maxHp) * 40)) : -1,
    banner: s.t < 2.4,
    dist: isEndless(s.level.id) ? Math.floor(s.scroll / 10) : 0,
  };
}

export function sameHud(a: Hud, b: Hud): boolean {
  return (
    a.hearts === b.hearts &&
    a.coins === b.coins &&
    a.score === b.score &&
    a.power === b.power &&
    a.bombReady === b.bombReady &&
    a.boost === b.boost &&
    a.boostLeft === b.boostLeft &&
    a.dizzy === b.dizzy &&
    a.shield === b.shield &&
    a.got === b.got &&
    a.phase === b.phase &&
    a.boss === b.boss &&
    a.banner === b.banner &&
    a.dist === b.dist &&
    a.maxHearts === b.maxHearts
  );
}
