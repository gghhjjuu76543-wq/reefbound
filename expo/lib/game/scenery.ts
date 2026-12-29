// The living backdrop of the Drowned City. Nothing here can touch the fish: it is all worked out from
// the clock and the scroll, so it pauses with the game and needs no state of its own.
import { CITY } from "./cityAtlas";

export type Piece = { name: keyof typeof CITY; x: number; y: number; flip?: boolean };

export const WHALE_FIRST = 5;
export const WHALE_PERIOD = 30;
export const WHALE_CROSSING = 18;
const WHALE_W = 164;
const WHALE_FRAMES = 12;
/** Seconds for the tail to go down and come back up. */
const WHALE_STROKE = 3.4;

/** The whale: every half minute it swims right to left, behind the near buildings. */
export function whale(t: number, viewW: number): Piece | null {
  if (t < WHALE_FIRST) return null;
  const c = (t - WHALE_FIRST) % WHALE_PERIOD;
  if (c > WHALE_CROSSING) return null;
  const x = viewW + WHALE_W / 2 - (c / WHALE_CROSSING) * (viewW + WHALE_W);
  // The pictures run from tail low to tail high, so easing back and forth through them is one smooth stroke.
  const k = Math.round(((1 - Math.cos((t / WHALE_STROKE) * Math.PI * 2)) / 2) * (WHALE_FRAMES - 1));
  return { name: `whale${k}` as Piece["name"], x, y: 52 + Math.sin(t * 0.6) * 6 };
}

/** Repeats a layout across the view as it scrolls past. `y` is where the foot of each piece stands. */
function repeat(layout: [Piece["name"], number][], period: number, offset: number, viewW: number, y: number): Piece[] {
  const out: Piece[] = [];
  for (let start = -(offset % period) - period; start < viewW + period; start += period) {
    for (const [name, at] of layout) {
      const x = start + at;
      const half = CITY[name][2] / 2;
      if (x + half > 0 && x - half < viewW) out.push({ name, x, y });
    }
  }
  return out;
}

/**
 * The city's depth: the farther a layer, the slower it passes and the closer its colour is to the water.
 * `lift` is how far above the bottom of the screen its foot stands.
 */
export const LAYERS = [
  { name: "far", w: 696, h: 118, gap: 0, speed: 0.1, lift: 26 },
  { name: "mid", w: 448, h: 84, gap: 30, speed: 0.28, lift: 28 },
  { name: "near", w: 284, h: 88, gap: 250, speed: 0.6, lift: 24 },
] as const;

/** The junk world's two layers in front of its foggy skyline. */
export const JUNK_LAYERS = [
  { name: "mid", w: 800, h: 123, gap: 0, speed: 0.16, lift: 8 },
  { name: "near", w: 400, h: 125, gap: 50, speed: 0.42, lift: 22 },
] as const;

/** Left edges of the copies of a layer that reach into the view. */
export function tiles(scroll: number, viewW: number, layer: { w: number; gap: number; speed: number }): number[] {
  const period = layer.w + layer.gap;
  const out: number[] = [];
  for (let x = -((scroll * layer.speed) % period); x < viewW; x += period) if (x + layer.w > 0) out.push(Math.round(x));
  return out;
}

/** Wrecked submarines lying on the sand, moving with the seabed. */
export const wrecks = (scroll: number, viewW: number, viewH: number) =>
  repeat(
    [
      ["sub0", 300],
      ["sub1", 1180],
    ],
    1760,
    scroll,
    viewW,
    viewH - 12,
  );

type School = { kind: "blue" | "gold" | "shark"; count: number; y: number; speed: number; period: number; offset: number; right: boolean; far: boolean };

const SCHOOLS: School[] = [
  { kind: "blue", count: 7, y: 38, speed: 24, period: 26, offset: 4, right: false, far: true },
  { kind: "gold", count: 5, y: 96, speed: 30, period: 23, offset: 15, right: true, far: true },
  { kind: "shark", count: 1, y: 64, speed: 34, period: 37, offset: 24, right: true, far: true },
  { kind: "gold", count: 4, y: 58, speed: 40, period: 31, offset: 27, right: false, far: false },
  { kind: "blue", count: 6, y: 112, speed: 34, period: 29, offset: 11, right: true, far: false },
];

/** Passing fish. The far ones swim behind the buildings, the others in front. */
export function fish(t: number, viewW: number, far: boolean): Piece[] {
  const out: Piece[] = [];
  SCHOOLS.forEach((s, n) => {
    if (s.far !== far) return;
    const run = ((t + s.offset) % s.period) * s.speed;
    for (let i = 0; i < s.count; i++) {
      const back = (i % 3) * 13 + Math.floor(i / 3) * 17;
      const x = s.right ? run - 40 - back : viewW + 40 - run + back;
      if (x < -30 || x > viewW + 30) continue;
      const y = s.y + ((i * 7) % 19) - 9 + Math.sin(t * 2 + i + n) * 2;
      out.push({ name: `${s.kind}${Math.floor(t * 6 + i) % 4}` as Piece["name"], x, y, flip: s.right });
    }
  });
  return out;
}
