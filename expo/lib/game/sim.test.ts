import { expect, test } from "bun:test";

import { WHALE_FIRST, whale } from "./scenery";
import { COINS_PER_POWER, collectCoin, createSim, readHud, DIFFICULTIES, hurt, RULES, step } from "./sim";
import { BOMBS, PERKS, WEAPONS } from "./gear";
import { LEVELS } from "./levels";
import { claimDaily, dailyReward } from "./wallet";

const gather = (s: ReturnType<typeof createSim>) => {
  s.held = [...s.word].map((_, i) => i);
  s.letters.length = 0;
};

test("each difficulty starts with its own number of hearts", () => {
  expect(createSim(0, "easy", 400, 180).hearts).toBe(5);
  expect(createSim(0, "normal", 400, 180).hearts).toBe(4);
  expect(createSim(0, "hard", 400, 180).hearts).toBe(3);
  expect(RULES.hard.enemySpeed).toBeGreaterThan(RULES.easy.enemySpeed);
});

test("a hit costs one heart, then the fish is safe for a moment", () => {
  const s = createSim(0, "normal", 400, 180);
  expect(hurt(s)).toBe(true);
  expect(s.hearts).toBe(3);
  expect(hurt(s)).toBe(false);
  expect(s.hearts).toBe(3);
});

test("losing the last heart ends the dive", () => {
  const s = createSim(0, "hard", 400, 180);
  for (let i = 0; i < 3; i++) {
    s.inv = 0;
    hurt(s);
  }
  expect(s.phase).toBe("lost");
});

test("fifteen coins add a pearl to each volley, and a hit takes one away", () => {
  const s = createSim(0, "normal", 400, 180);
  for (let i = 0; i < COINS_PER_POWER; i++) collectCoin(s);
  expect(s.power).toBe(2);
  expect(s.coins).toBe(15);
  expect(s.score).toBe(150);
  hurt(s);
  expect(s.power).toBe(1);
});

test("a level with no boss is cleared once everything has swum past", () => {
  const s = createSim(0, "easy", 400, 180);
  // Keep the fish safe and firing so the script runs to its end.
  for (let i = 0; i < 60 * 150 && s.phase !== "won"; i++) {
    s.inv = 1;
    gather(s);
    step(s, 1 / 60, { mx: 0, my: Math.sin(i / 40), fire: true });
  }
  expect(s.phase).toBe("won");
});

test("a boss level brings its boss after the warning", () => {
  const s = createSim(1, "easy", 400, 180);
  for (let i = 0; i < 60 * 120 && !s.boss; i++) {
    s.inv = 1;
    gather(s);
    step(s, 1 / 60, { mx: 0, my: Math.sin(i / 40), fire: true });
  }
  expect(s.boss).not.toBeNull();
  expect(s.phase).toBe("boss");
});

test("both city levels can be finished on every difficulty, Leviathan included", () => {
  for (const difficulty of DIFFICULTIES) {
    for (const id of [6, 7]) {
      const s = createSim(id, difficulty, 390, 180);
      const seen = new Set<string>();
      for (let i = 0; i < 60 * 400 && s.phase !== "won"; i++) {
        s.inv = 1;
        // Follow whatever is nearest ahead, so the pearls find their mark.
        const goal = s.boss ?? s.enemies.find((e) => e.x > s.px + 20);
        const my = goal ? Math.max(-1, Math.min(1, (goal.y - s.py) / 12)) : Math.sin(i / 40);
        gather(s);
        step(s, 1 / 60, { mx: 0, my, fire: true });
        for (const e of s.enemies) {
          seen.add(e.kind);
          expect(Number.isFinite(e.x + e.y)).toBe(true);
        }
      }
      expect(s.phase).toBe("won");
      for (const kind of ["eel", "crab", "medusa", "mantis", "orca", "lion", "drone", "turtle", "seahorse", "stonepuff", "piranha"]) expect(seen.has(kind)).toBe(true);
      if (id === 7) expect(seen.has("boss")).toBe(true);
    }
  }
});

test("the whale crosses once every thirty seconds, right to left", () => {
  expect(whale(0, 390)).toBeNull();
  const a = whale(WHALE_FIRST + 1, 390)!;
  const b = whale(WHALE_FIRST + 9, 390)!;
  expect(b.x).toBeLessThan(a.x);
  expect(whale(WHALE_FIRST + 25, 390)).toBeNull();
  expect(whale(WHALE_FIRST + 31, 390)!.x).toBeCloseTo(a.x, 5);
});

test("the eel charges before it throws a bolt", () => {
  const s = createSim(6, "normal", 390, 180);
  const frames = new Set<number>();
  let bolt = false;
  for (let i = 0; i < 60 * 90; i++) {
    s.inv = 1;
    step(s, 1 / 60, { mx: 0, my: 0, fire: false });
    for (const e of s.enemies) if (e.kind === "eel") frames.add(e.frame);
    bolt ||= s.eshots.some((p) => p.bolt);
  }
  expect([...frames].sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  expect(bolt).toBe(true);
});

test("every weapon, bomb and upgrade works in the city", () => {
  for (const w of WEAPONS)
    for (const [b, bomb] of BOMBS.entries()) {
      const perk = PERKS[(b + 1) % PERKS.length].id;
      const s = createSim(6, "normal", 390, 180, { hero: "blue", weapon: w.id, bomb: bomb.id, perk });
      let boomed = false;
      for (let i = 0; i < 60 * 30; i++) {
        s.inv = 1;
        step(s, 1 / 60, { mx: 0, my: Math.sin(i / 40), fire: true, bomb: true });
        boomed ||= s.booms.length > 0;
      }
      expect(boomed).toBe(true);
      expect(s.score).toBeGreaterThan(0);
    }
});

test("the octopus inks the water, and spines and stones fly out every way they are drawn", () => {
  const s = createSim(6, "normal", 390, 180);
  let inked = false;
  const arts = new Set<string>();
  const reef = createSim(2, "normal", 390, 180);
  for (let i = 0; i < 60 * 130; i++) {
    s.inv = 1;
    step(s, 1 / 60, { mx: 0, my: 0, fire: false });
    reef.inv = 1;
    step(reef, 1 / 60, { mx: 0, my: 0, fire: false });
    inked ||= reef.inks.length > 0;
    for (const p of s.eshots) if (p.art) arts.add(p.art);
  }
  expect(inked).toBe(true);
  expect([...arts].sort()).toEqual(["bullet", "pebble", "spine"]);
});

test("both junk levels can be finished on every difficulty, the Junk King included", () => {
  for (const difficulty of DIFFICULTIES) {
    for (const id of [8, 9]) {
      const s = createSim(id, difficulty, 390, 180);
      const seen = new Set<string>();
      const arts = new Set<string>();
      let bare = false;
      for (let i = 0; i < 60 * 500 && s.phase !== "won"; i++) {
        s.inv = 1;
        s.dizzy = 0;
        const goal = s.boss ?? s.enemies.find((e) => e.x > s.px + 20);
        const my = goal ? Math.max(-1, Math.min(1, (Math.min(goal.y, s.floorY - 10) - s.py) / 12)) : Math.sin(i / 40);
        gather(s);
        step(s, 1 / 60, { mx: 0, my, fire: true });
        for (const e of s.enemies) {
          seen.add(e.kind);
          expect(Number.isFinite(e.x + e.y)).toBe(true);
        }
        for (const p of s.eshots) if (p.art) arts.add(p.art);
        bare ||= !!s.boss?.bare;
      }
      expect(s.phase).toBe("won");
      for (const kind of ["archer", "hagfish", "scalefish", "sponge", "porcupine", "stonefish", "hermit"]) expect(seen.has(kind)).toBe(true);
      if (id === 9) expect(seen.has("boss") && bare).toBe(true);
    }
  }
});

test("a bag that catches the fish turns the controls around for a second and a half", () => {
  const s = createSim(8, "normal", 390, 180);
  const move = (my: number, seconds: number) => {
    for (let i = 0; i < seconds * 60; i++) {
      s.inv = 1;
      step(s, 1 / 60, { mx: 0, my, fire: false });
    }
  };
  s.bags.push({ x: s.px + 4, y: s.py, kind: 0, phase: 0 });
  move(0, 0.05);
  expect(s.dizzy).toBeGreaterThan(1.4);
  const y = s.py;
  move(1, 0.5);
  expect(s.py).toBeLessThan(y);
  s.bags.length = 0;
  s.bagCd = 100;
  move(0, 2);
  const after = s.py;
  move(1, 0.5);
  expect(s.py).toBeGreaterThan(after);
});

test("every junk creature attacks in its own way when left alone", () => {
  const arts = new Set<string>();
  for (const id of [8, 9]) {
    const s = createSim(id, "normal", 390, 180);
    for (let i = 0; i < 60 * 140; i++) {
      s.inv = 1;
      step(s, 1 / 60, { mx: 0, my: Math.sin(i / 70), fire: false });
      for (const p of s.eshots) if (p.art) arts.add(p.art);
    }
    // A sponge only bursts when it dies.
    s.enemies.length = 0;
    s.bombs.push({ x: 200, y: 80, vx: 0, vy: 0, t: 2 });
  }
  const s = createSim(8, "normal", 390, 180);
  for (let i = 0; i < 60 * 60; i++) {
    s.inv = 1;
    const sponge = s.enemies.find((e) => e.kind === "sponge");
    step(s, 1 / 60, { mx: 0, my: sponge ? Math.max(-1, Math.min(1, (sponge.y - s.py) / 10)) : 0, fire: true });
    for (const p of s.eshots) if (p.art) arts.add(p.art);
  }
  expect([...arts].sort()).toEqual(["bigglob", "crumb", "glob", "rock", "scale", "sting", "tyre", "urchinball"]);
});

test("an endless dive in each world keeps sending things and never ends by itself", () => {
  for (let world = 0; world < 5; world++) {
    const s = createSim(100 + world, "normal", 390, 180);
    let refills = 0;
    let last = s.level.events;
    for (let i = 0; i < 60 * 240; i++) {
      s.inv = 1;
      step(s, 1 / 60, { mx: 0, my: 0, fire: true });
      if (s.level.events !== last) refills++;
      last = s.level.events;
    }
    expect(s.phase).toBe("play");
    expect(s.level.world).toBe(world);
    expect(refills).toBeGreaterThan(2);
    expect(readHud(s).dist).toBeGreaterThan(500);
  }
});

test("a bomb bursts in open water, and splashes when it reaches the sand", () => {
  for (const [y, air] of [[40, true], [130, false]] as const) {
    const s = createSim(0, "normal", 390, 180);
    s.py = y;
    step(s, 1 / 60, { mx: 0, my: 0, fire: false, bomb: true });
    for (let i = 0; i < 90 && !s.booms.length; i++) step(s, 1 / 60, { mx: 0, my: 0, fire: false });
    expect(s.booms[0].air).toBe(air);
  }
});

test("a double tap dashes the fish forward, unharmed, and then has to recover", () => {
  const s = createSim(0, "normal", 390, 180);
  const from = s.px;
  const input = { mx: 0, my: 0, fire: false, dash: true };
  step(s, 1 / 60, input);
  expect(input.dash).toBe(false);
  expect(hurt(s)).toBe(false);
  for (let i = 0; i < 20; i++) step(s, 1 / 60, input);
  expect(s.px - from).toBeGreaterThan(55);
  const at = s.px;
  step(s, 1 / 60, { ...input, dash: true });
  expect(s.px - at).toBeLessThan(2);
});

test("the chest pays only while open, and rains coins for four seconds", () => {
  const s = createSim(0, "normal", 390, 180);
  const stay = () => {
    s.inv = 1;
    s.enemies.length = 0;
    s.px = 90;
    s.py = s.floorY - 10;
  };
  s.chest = { x: 90, t: 0, empty: false };
  stay();
  step(s, 1 / 60, { mx: 0, my: 0, fire: false });
  expect(s.rain).toBe(0);
  s.chest.t = 4.3;
  s.chest.x = 90;
  stay();
  step(s, 1 / 60, { mx: 0, my: 0, fire: false });
  expect(s.rain).toBeGreaterThan(3.5);
  const before = s.coins;
  for (let i = 0; i < 60 * 6; i++) {
    stay();
    s.pickups = s.pickups.filter((p) => p.rain);
    step(s, 1 / 60, { mx: 0, my: 0, fire: false });
  }
  expect(s.coins - before).toBeGreaterThan(30);
  expect(s.rain).toBeLessThanOrEqual(0);
});

test("both friends hide in a level and join the fish when found", () => {
  const s = createSim(0, "normal", 390, 180);
  for (let i = 0; i < 60 * 90; i++) {
    s.inv = 1;
    if (s.hidden) {
      s.px = Math.max(16, Math.min(s.viewW - 18, s.hidden.x));
      s.py = s.hidden.y;
    }
    step(s, 1 / 60, { mx: 0, my: 0, fire: false });
  }
  expect(Object.keys(s.friends).sort()).toEqual(["tetra", "wrasse"]);
});

test("the city keeps green fish in place of the hunters that moved", () => {
  const kinds = (id: number) => new Set(LEVELS[id].events.map((e) => e.kind));
  for (const id of [6, 7]) for (const gone of ["shark", "octopus", "sword", "cuttle"] as const) expect(kinds(id).has(gone)).toBe(false);
  for (const id of [2, 3]) expect(kinds(id).has("shark") && kinds(id).has("octopus")).toBe(true);
  for (const id of [4, 5]) expect(kinds(id).has("sword") && kinds(id).has("cuttle")).toBe(true);
});

test("every creature of the first three worlds shoots, and the clam lends a power", () => {
  const kinds = ["scorpion", "shrimp", "boxjelly", "lionjelly", "trigger", "lobster", "cone", "coralfish", "crownjelly", "lantern", "viper", "squid", "scorpcrab"] as const;
  for (const kind of kinds) {
    const at = LEVELS.find((l) => l.events.some((e) => e.kind === kind))!;
    expect(at).toBeDefined();
    const s = createSim(at.id, "normal", 400, 180);
    s.level = { ...at, events: [{ t: 0, kind, y: 0.5 }], end: 999 };
    let shot = false;
    for (let i = 0; i < 60 * 20 && !shot; i++) {
      s.inv = 1;
      step(s, 1 / 60, { mx: 0, my: 0, fire: false });
      shot = s.eshots.length > 0;
    }
    expect(shot).toBe(true);
  }
  const s = createSim(0, "normal", 400, 180);
  s.hearts = 2;
  s.clam = { x: s.px, t: 4.2, empty: false };
  s.py = s.floorY - 10;
  step(s, 1 / 60, { mx: 0, my: 0, fire: false });
  expect(s.boost?.t).toBeGreaterThan(9.9);
  expect(s.clam?.empty).toBe(true);
});

test("a clam's power lasts ten seconds", () => {
  const s = createSim(0, "normal", 400, 180);
  s.boost = { id: "shield", t: 10 };
  s.inv = 0;
  for (let i = 0; i < 590; i++) step(s, 1 / 60, { mx: 0, my: 0, fire: false });
  expect(s.boost).not.toBeNull();
  for (let i = 0; i < 20; i++) step(s, 1 / 60, { mx: 0, my: 0, fire: false });
  expect(s.boost).toBeNull();
});

test("the old whale calls five charging whales", () => {
  const s = createSim(7, "normal", 400, 180);
  s.next = s.level.events.length;
  s.t = s.level.end + 1;
  let most = 0;
  for (let i = 0; i < 60 * 20; i++) {
    s.inv = 5;
    gather(s);
    step(s, 1 / 60, { mx: 0, my: 0, fire: false });
    most = Math.max(most, s.enemies.filter((e) => e.kind === "orca").length);
    for (const e of s.enemies) expect(Number.isFinite(e.x + e.y + e.hw)).toBe(true);
  }
  expect(most).toBe(5);
});

test("a real hit loses one letter, which comes back to be caught again", () => {
  const s = createSim(0, "normal", 400, 180);
  gather(s);
  const n = s.held.length;
  hurt(s);
  expect(s.held.length).toBe(n - 1);
});

test("a level waits for its whole word before it is cleared", () => {
  const s = createSim(0, "easy", 400, 180);
  for (let i = 0; i < 60 * 150; i++) {
    s.inv = 1;
    s.held = [];
    s.letters.length = 0;
    step(s, 1 / 60, { mx: 0, my: 0, fire: true });
  }
  expect(s.phase).toBe("play");
});

test("the bubble shield takes the next hit", () => {
  const s = createSim(0, "normal", 400, 180);
  s.shield = true;
  hurt(s);
  expect(s.hearts).toBe(4);
  hurt(s);
  expect(s.hearts).toBe(4);
  s.inv = 0;
  hurt(s);
  expect(s.hearts).toBe(3);
});

test("bought upgrades give more hearts and a stronger volley", () => {
  const s = createSim(0, "normal", 400, 180, undefined, { magnet: 3, rapid: 3, hearts: 2, power: 1 });
  expect(s.hearts).toBe(6);
  expect(s.power).toBe(2);
});

test("the daily gift is given once a day", () => {
  const a = claimDaily({ day: "", streak: 0 }, new Date(2027, 0, 1))!;
  expect(a.reward).toBe(dailyReward(1));
  expect(claimDaily(a.daily, new Date(2027, 0, 1))).toBeNull();
  expect(claimDaily(a.daily, new Date(2027, 0, 2))!.daily.streak).toBe(2);
});
