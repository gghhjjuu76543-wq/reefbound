// The game itself: one plain object advanced by `step`. No React Native imports, so it runs under `bun test`.
import { RECTS, SPR } from "./atlas";
import { LEVELS, type CoinShape, type EnemyKind, type Level } from "./levels";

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
export function crabY(s: { floorY: number; scroll: number }, x: number) {
  let u = (((x + s.scroll) % 464) + 464) % 464;
  if (u > 231) u = Math.max(0, 463 - u);
  let i = 1;
  while (i < SAND.length - 1 && SAND[i][0] < u) i++;
  const [ax, ay] = SAND[i - 1];
  const [bx, by] = SAND[i];
  return s.floorY - 28 + ay + ((by - ay) * (u - ax)) / (bx - ax);
}
/** A crab in a hollow can still be reached from the lowest the fish swims. */
const hitY = (s: Sim, e: Enemy) => (e.kind === "crab" ? Math.min(e.y, s.floorY - 4) : e.y);
const KINDS: Record<EnemyKind, { spr: number; flash: number; hp: number; score: number; alt?: number }> = {
  piranha: { spr: SPR.piranha, flash: SPR.piranha_f, hp: 1, score: 50 },
  puffer: { spr: SPR.puffer, flash: SPR.puffer_f, hp: 3, score: 120 },
  jelly: { spr: SPR.jelly, flash: SPR.jelly_f, hp: 2, score: 80 },
  angler: { spr: SPR.angler, flash: SPR.angler_f, hp: 4, score: 200 },
  mine: { spr: SPR.mine, flash: SPR.mine_f, hp: 3, score: 60 },
  eel: { spr: SPR.eel, alt: SPR.eel_b, flash: SPR.eel_f, hp: 2, score: 100 },
  crab: { spr: SPR.crab, alt: SPR.crab_b, flash: SPR.crab_f, hp: 5, score: 150 },
  medusa: { spr: SPR.medusa, alt: SPR.medusa_b, flash: SPR.medusa_f, hp: 3, score: 110 },
};
const BOSS = [
  { spr: SPR.boss0, flash: SPR.boss0_f, hp: 70 },
  { spr: SPR.boss1, flash: SPR.boss1_f, hp: 95 },
  { spr: SPR.boss2, flash: SPR.boss2_f, hp: 120 },
  { spr: SPR.boss3, flash: SPR.boss3_f, hp: 145 },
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
};
export type Shot = { x: number; y: number; vx: number; vy: number };
export type Pickup = { kind: "coin" | "heart"; x: number; y: number; vx: number; vy: number; t: number };
export type Particle = { spr: number; x: number; y: number; vx: number; vy: number; life: number; max: number; back: boolean };
export type Column = { x: number; spr: number };
export type Phase = "play" | "warn" | "boss" | "bossDown" | "won" | "lost";
export type Input = { mx: number; my: number; fire: boolean };
export type Fx = "coin" | "hit" | "power" | "heart" | "kill" | "won" | "lost" | "warn";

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
};

const TOP = 20;
/** The drifting pillar of each world. */
const PILLARS = [SPR.col0, SPR.col1, SPR.col2, SPR.col3];
const sw = (i: number) => RECTS[i * 4 + 2];
const sh = (i: number) => RECTS[i * 4 + 3];

function rnd(s: Sim): number {
  // Small deterministic generator so a level plays the same way each dive.
  s.rng = (s.rng * 1664525 + 1013904223) % 4294967296;
  return s.rng / 4294967296;
}

export function createSim(levelId: number, difficulty: Difficulty, viewW: number, viewH: number): Sim {
  const level = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, levelId))];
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
    hearts: rules.hearts,
    maxHearts: rules.hearts,
    inv: 0,
    power: 1,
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
  };
  for (let x = viewW * 0.55; x < viewW + 200; x += 170 + rnd(s) * 120) s.cols.push({ x, spr: PILLARS[level.world] });
  for (let i = 0; i < 12; i++) ambient(s, rnd(s) * viewW, rnd(s) * viewH);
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
  const ly = kind === "crab" ? crabY(s, x) : laneY(s, y);
  const e: Enemy = {
    kind,
    spr: def.spr,
    flashSpr: def.flash,
    alt: def.alt,
    x,
    y: ly,
    baseY: ly,
    hp,
    maxHp: hp,
    score: def.score,
    hw: sw(def.spr) * 0.36,
    hh: sh(def.spr) * 0.34,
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
  };
  s.boss = e;
  s.enemies.push(e);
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

/** One heart lost, a short spell of safety, and one step of firepower gone. */
export function hurt(s: Sim): boolean {
  if (s.inv > 0 || s.phase === "won" || s.phase === "lost" || s.phase === "bossDown") return false;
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
  const drops = e.kind === "piranha" ? 1 : 2;
  for (let i = 0; i < drops; i++)
    s.pickups.push({ kind: "coin", x: e.x, y: e.y, vx: 20 + rnd(s) * 30, vy: -30 + rnd(s) * 60, t: 0 });
  if (s.hearts < s.maxHearts && rnd(s) < rules.heartDrop) s.pickups.push({ kind: "heart", x: e.x, y: e.y, vx: 0, vy: 0, t: 0 });
}

function updateBoss(s: Sim, e: Enemy, dt: number) {
  const rules = RULES[s.difficulty];
  const home = s.viewW - sw(e.spr) * 0.5 - 8;
  const world = s.level.world;
  if (e.mode === 0) {
    e.x -= 50 * dt;
    if (e.x <= home) {
      e.x = home;
      e.mode = 1;
    }
    return;
  }
  const span = (s.floorY - TOP) * 0.3;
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

function updateEnemy(s: Sim, e: Enemy, dt: number) {
  const rules = RULES[s.difficulty];
  const spd = rules.enemySpeed;
  e.t += dt;
  if (e.flash > 0) e.flash -= dt;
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
    case "eel":
      e.x -= (54 + e.seed * 14) * spd * dt;
      e.y = Math.max(TOP, Math.min(s.floorY - 16, e.baseY + Math.sin(e.t * 3.2 + e.seed * 6) * 22));
      break;
    case "crab": {
      // It scuttles with the seabed and lobs shot up at the fish.
      e.x -= (s.level.speed + 6 * Math.sin(e.t * 3)) * spd * dt;
      e.y = crabY(s, e.x);
      e.cd -= dt * rules.enemyFire;
      if (e.cd <= 0 && e.x < s.viewW - 16 && e.x > s.px + 30) {
        e.cd = 2.4;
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
        e.cd = 3.4;
        ring(s, e.x, e.y, 4, 46, Math.PI / 4);
      }
      break;
    case "mine":
      e.x -= s.level.speed * dt;
      e.y = e.baseY + Math.sin(e.t * 2 + e.seed * 6) * 3;
      break;
  }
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
    const k = Math.min(1, dt * 10);
    s.pvx += (input.mx * 120 - s.pvx) * k;
    s.pvy += (input.my * 120 - s.pvy) * k;
    if (s.phase === "won") s.pvx += (140 - s.pvx) * k;
    s.px += s.pvx * dt;
    s.py += s.pvy * dt;
    if (s.phase !== "won") s.px = Math.max(16, Math.min(s.viewW - 18, s.px));
    s.py = Math.max(14, Math.min(s.floorY - 8, s.py));
    if (s.inv > 0) s.inv -= dt;
  } else {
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
    s.fireCd = 0.17;
    const x = s.px + 14;
    if (s.power === 1) s.shots.push({ x, y: s.py, vx: 270, vy: 0 });
    else if (s.power === 2) {
      s.shots.push({ x, y: s.py - 4, vx: 270, vy: 0 });
      s.shots.push({ x, y: s.py + 4, vx: 270, vy: 0 });
    } else {
      s.shots.push({ x, y: s.py, vx: 270, vy: 0 });
      s.shots.push({ x, y: s.py - 3, vx: 262, vy: -52 });
      s.shots.push({ x, y: s.py + 3, vx: 262, vy: 52 });
    }
  }

  // What swims in.
  if (s.phase === "play") {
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
    if (s.next >= ev.length && s.t > s.level.end) {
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

  // Pearls against enemies.
  for (let i = s.shots.length - 1; i >= 0; i--) {
    const p = s.shots[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    let gone = p.x > s.viewW + 8 || p.y < -8 || p.y > s.viewH + 8;
    if (!gone && s.phase !== "bossDown") {
      for (const e of s.enemies) {
        if (e.hp <= 0 || Math.abs(p.x - e.x) > e.hw + 3 || Math.abs(p.y - hitY(s, e)) > e.hh + 3) continue;
        gone = true;
        e.hp -= 1;
        e.flash = 0.08;
        puff(s, p.x, p.y, 2, SPR.spark, 40);
        if (e.hp <= 0) {
          kill(s, e);
          if (e.kind === "boss") {
            s.phase = "bossDown";
            s.phaseT = 0;
            s.eshots.length = 0;
            s.shake = 0.6;
          }
        }
        break;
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
    if (alive && Math.abs(p.x - s.px) < 8 && Math.abs(p.y - s.py) < 6 && hurt(s)) s.eshots.splice(i, 1);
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
    if (alive && e.hp > 0 && Math.abs(e.x - s.px) < e.hw + 5 && Math.abs(hitY(s, e) - s.py) < e.hh + 4 && hurt(s) && e.kind === "mine") {
      puff(s, e.x, e.y, 14);
      s.enemies.splice(i, 1);
    }
  }

  // Coins and hearts.
  for (let i = s.pickups.length - 1; i >= 0; i--) {
    const c = s.pickups[i];
    c.t += dt;
    c.vx *= 1 - Math.min(1, dt * 3);
    c.vy *= 1 - Math.min(1, dt * 3);
    c.x += (c.vx - s.level.speed) * dt;
    c.y += c.vy * dt;
    c.y = Math.max(10, Math.min(s.floorY - 4, c.y));
    const dx = s.px - c.x;
    const dy = s.py - c.y;
    const d2 = dx * dx + dy * dy;
    if (alive && d2 < 34 * 34) {
      const d = Math.sqrt(d2) || 1;
      c.x += (dx / d) * 130 * dt;
      c.y += (dy / d) * 130 * dt;
    }
    if (alive && d2 < 13 * 13) {
      if (c.kind === "coin") collectCoin(s);
      else {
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
    s.colGap = 170 + rnd(s) * 150;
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
  phase: Phase;
  /** Boss health in 40 steps, or -1 with no boss in the water. */
  boss: number;
  banner: boolean;
};

export function readHud(s: Sim): Hud {
  return {
    hearts: s.hearts,
    maxHearts: s.maxHearts,
    coins: s.coins,
    score: s.score,
    power: s.power,
    phase: s.phase,
    boss: s.boss ? Math.max(0, Math.ceil((s.boss.hp / s.boss.maxHp) * 40)) : -1,
    banner: s.t < 2.4,
  };
}

export function sameHud(a: Hud, b: Hud): boolean {
  return (
    a.hearts === b.hearts &&
    a.coins === b.coins &&
    a.score === b.score &&
    a.power === b.power &&
    a.phase === b.phase &&
    a.boss === b.boss &&
    a.banner === b.banner &&
    a.maxHearts === b.maxHearts
  );
}
