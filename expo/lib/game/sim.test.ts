import { expect, test } from "bun:test";

import { unlockedFrom } from "./levels";
import { WHALE_FIRST, whale } from "./scenery";
import { COINS_PER_POWER, collectCoin, createSim, DIFFICULTIES, hurt, RULES, step } from "./sim";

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
    step(s, 1 / 60, { mx: 0, my: Math.sin(i / 40), fire: true });
  }
  expect(s.phase).toBe("won");
});

test("a boss level brings its boss after the warning", () => {
  const s = createSim(1, "easy", 400, 180);
  for (let i = 0; i < 60 * 120 && !s.boss; i++) {
    s.inv = 1;
    step(s, 1 / 60, { mx: 0, my: Math.sin(i / 40), fire: true });
  }
  expect(s.boss).not.toBeNull();
  expect(s.phase).toBe("boss");
});

test("the Drowned City opens to players who had already saved the old reef", () => {
  expect(unlockedFrom(6, { "5:normal": 100 })).toBe(7);
  expect(unlockedFrom(1, {})).toBe(1);
  expect(unlockedFrom(8, { "7:hard": 1 })).toBe(8);
});

test("both city levels can be finished on every difficulty, Iron Jaw included", () => {
  for (const difficulty of DIFFICULTIES) {
    for (const id of [6, 7]) {
      const s = createSim(id, difficulty, 390, 180);
      const seen = new Set<string>();
      for (let i = 0; i < 60 * 300 && s.phase !== "won"; i++) {
        s.inv = 1;
        // Follow whatever is nearest ahead, so the pearls find their mark.
        const goal = s.boss ?? s.enemies.find((e) => e.x > s.px + 20);
        const my = goal ? Math.max(-1, Math.min(1, (goal.y - s.py) / 12)) : Math.sin(i / 40);
        step(s, 1 / 60, { mx: 0, my, fire: true });
        for (const e of s.enemies) {
          seen.add(e.kind);
          expect(Number.isFinite(e.x + e.y)).toBe(true);
        }
      }
      expect(s.phase).toBe("won");
      for (const kind of ["eel", "crab", "medusa"]) expect(seen.has(kind)).toBe(true);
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
