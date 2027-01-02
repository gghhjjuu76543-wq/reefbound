import {
  BlendMode,
  Canvas,
  FilterMode,
  MipmapMode,
  Picture,
  Skia,
  useImage,
  type SkCanvas,
  type SkImage,
  type SkPaint,
  type SkPicture,
} from "@shopify/react-native-skia";
import { memo, useEffect, useMemo, useRef, type RefObject } from "react";
import { PixelRatio } from "react-native";
import { useSharedValue } from "react-native-reanimated";

import { RECTS, SPR } from "@/lib/game/atlas";
import { CITY } from "@/lib/game/cityAtlas";
import { FOES, type FoeName } from "@/lib/game/foes";
import type { Loadout, Upgrades } from "@/lib/game/gear";
import { GEAR, type GearName } from "@/lib/game/gearAtlas";
import { HD } from "@/lib/game/hd";
import { JUNK, type JunkName } from "@/lib/game/junk";
import { getLevel, isEndless } from "@/lib/game/levels";
import { BACKDROP, backdrops, BAG_DEPTHS, BEAM, beams, dimming, driftingBags, fish, HEAPS, ripple, SKYLINE, SURFACE, tiles, whale, type Piece } from "@/lib/game/scenery";
import { FINE } from "@/lib/game/fine";
import { GLYPHS } from "@/lib/game/glyphs";
import { BOOMS, FINDS, REEF } from "@/lib/game/reef";
import { HERO, JAW, KING } from "@/lib/game/scenes";
import { chestOpen, createSim, BOOM_SECONDS, INK_SECONDS, WALKERS, WHALE, readHud, resize, sameHud, step, type Difficulty, type Fx, type Hud, type Input, type Sim, type Tint } from "@/lib/game/sim";

import { ART } from "./art";

type Props = {
  level: number;
  difficulty: Difficulty;
  loadout: Loadout;
  upgrades: Upgrades;
  width: number;
  height: number;
  paused: boolean;
  input: RefObject<Input>;
  onHud: (hud: Hud) => void;
  onFx: (fx: Fx) => void;
};

type Tools = { src: ReturnType<typeof Skia.XYWHRect>; dst: ReturnType<typeof Skia.XYWHRect>; paint: SkPaint; soft: SkPaint; faint: SkPaint; wash: SkPaint; ink: SkPaint; glow: SkPaint; flash: SkPaint; shade: SkPaint; shadow: SkPaint; tile: SkPaint; gold: SkPaint; tints: Record<Tint, SkPaint> };

type Dump = { sheet: SkImage; near: SkImage; surface: SkImage; beam: SkImage };
type Painted = { light: SkImage; jaw: SkImage; king: SkImage; chest: SkImage; skyline: SkImage; heroes: SkImage; ruins: SkImage; gloom: SkImage; fine: SkImage; reef: SkImage; booms: SkImage };

/** A colour matrix that turns every hue by `deg` degrees. */
function turn(deg: number): number[] {
  const a = (deg * Math.PI) / 180;
  const c = Math.cos(a);
  const n = Math.sin(a);
  return [
    0.213 + c * 0.787 - n * 0.213, 0.715 - c * 0.715 - n * 0.715, 0.072 - c * 0.072 + n * 0.928, 0, 0,
    0.213 - c * 0.213 + n * 0.143, 0.715 + c * 0.285 + n * 0.14, 0.072 - c * 0.072 - n * 0.283, 0, 0,
    0.213 - c * 0.213 - n * 0.787, 0.715 - c * 0.715 + n * 0.715, 0.072 + c * 0.928 + n * 0.072, 0, 0,
    0, 0, 0, 1, 0,
  ];
}

const BG_W = 640;
const BG_H = 180;
const FLOOR_H = 64;
/** How far above the screen's lower edge a chest or clam stands, per world. */
const FIND_BASE = [6, 6, 6, 11, 8];

function blit(c: SkCanvas, t: Tools, img: SkImage, sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number, paint: SkPaint = t.paint) {
  t.src.setXYWH(sx, sy, sw, sh);
  t.dst.setXYWH(dx, dy, dw, dh);
  c.drawImageRectOptions(img, t.src, t.dst, FilterMode.Nearest, MipmapMode.None, paint);
}

/** Like `blit`, for the big painted pictures: smoothed, not snapped to the pixel grid. */
function smooth(c: SkCanvas, t: Tools, img: SkImage, sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number, paint: SkPaint = t.paint) {
  t.src.setXYWH(sx, sy, sw, sh);
  t.dst.setXYWH(dx, dy, dw, dh);
  c.drawImageRectOptions(img, t.src, t.dst, FilterMode.Linear, MipmapMode.Linear, paint);
}

/** Draws sprite `i` centred on a whole game pixel, optionally squashed, so the art keeps its grid. */
function sprite(c: SkCanvas, t: Tools, atlas: SkImage, i: number, x: number, y: number, kx = 1, ky = 1, paint: SkPaint = t.paint) {
  const o = i * 4;
  const w = RECTS[o + 2];
  const h = RECTS[o + 3];
  const dw = w * kx;
  const dh = h * ky;
  blit(c, t, atlas, RECTS[o] * HD, RECTS[o + 1] * HD, w * HD, h * HD, Math.round(x - dw / 2), Math.round(y - dh / 2), dw, dh, paint);
}

/** A picture from the shop's sheet, centred, at `k` times its size. */
function gearPiece(c: SkCanvas, t: Tools, img: SkImage, name: GearName, x: number, y: number, k = 1) {
  const [sx, sy, w, h] = GEAR[name];
  const dw = (w / HD) * k;
  const dh = (h / HD) * k;
  blit(c, t, img, sx, sy, w, h, Math.round(x - dw / 2), Math.round(y - dh / 2), dw, dh);
}

/** A picture from foes.png turned to point where it flies; the pictures themselves point left. */
function flying(c: SkCanvas, t: Tools, foes: SkImage, r: readonly number[], x: number, y: number, vx: number, vy: number) {
  const [sx, sy, w, h] = r;
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.rotate((Math.atan2(vy, vx) * 180) / Math.PI - 180, 0, 0);
  blit(c, t, foes, sx, sy, w, h, -w / HD / 2, -h / HD / 2, w / HD, h / HD);
  c.restore();
}

/** A piece of city scenery, centred on `x`. Feet-on-the-ground pieces hang upward from `y`. */
function piece(c: SkCanvas, t: Tools, city: SkImage, p: Piece, standing = false, paint: SkPaint = t.paint) {
  const [sx, sy, w, h] = CITY[p.name];
  const x = Math.round(p.x);
  const y = Math.round(standing ? p.y - h / HD : p.y - h / HD / 2);
  c.save();
  c.translate(x, y);
  if (p.flip) c.scale(-1, 1);
  blit(c, t, city, sx, sy, w, h, -Math.floor(w / HD / 2), 0, w / HD, h / HD, paint);
  c.restore();
}

function paintScene(c: SkCanvas, t: Tools, s: Sim, atlas: SkImage, bg: SkImage, floor: SkImage, city: SkImage, foes: SkImage, gear: SkImage, painted: Painted, dump: Dump, scale: number) {
  c.save();
  c.scale(scale, scale);
  if (s.shake > 0) c.translate(Math.round(Math.sin(s.t * 90) * s.shake * 6), Math.round(Math.cos(s.t * 70) * s.shake * 5));

  const bs = s.viewH / BG_H;
  const world = s.level.world;
  const fade = dimming(s.t);
  if (world >= 3) {
    // One whole painted scene, far to near, with nothing laid over it; its light sinks and returns.
    // The city is drawn a little taller, so that its own sand runs into the seabed in front.
    const h = world === 3 ? Math.round(s.viewH * 1.1) : s.viewH + 8;
    const w = h * BACKDROP.ratio;
    t.glow.setAlphaf(fade);
    for (const b of backdrops(s.scroll, s.viewW, w)) {
      c.save();
      // The city stands a little higher, clear of the skyline in front of it.
      c.translate(b.flip ? b.x + w : b.x, world === 3 ? -20 : -4);
      if (b.flip) c.scale(-1, 1);
      smooth(c, t, bg, 0, 0, bg.width(), bg.height(), 0, 0, w + 0.6, h);
      if (fade > 0.03) smooth(c, t, painted.light, 0, 0, painted.light.width(), painted.light.height(), 0, 0, w + 0.6, h, t.glow);
      c.restore();
    }
  } else {
    // Far water, drifting slowly.
    const bw = BG_W * bs;
    for (let x = -((s.scroll * 0.2) % bw); x < s.viewW + 8; x += bw) blit(c, t, bg, 0, 0, BG_W, BG_H, Math.floor(x), -4, Math.ceil(bw) + 1, s.viewH + 8);
  }

  // The Drowned City: the far fish and the whale pass across it.
  if (world === 3) {
    for (const p of fish(s.t, s.viewW, true)) piece(c, t, city, p, false, t.soft);
    const w = whale(s.t, s.viewW);
    if (w) piece(c, t, city, w, false, t.faint);
    // The ruins stand again in front of the whale: it floats between the far water and them.
    const h = Math.round(s.viewH * 1.1);
    const bw = h * BACKDROP.ratio;
    for (const b of backdrops(s.scroll, s.viewW, bw)) {
      c.save();
      c.translate(b.flip ? b.x + bw : b.x, -20);
      if (b.flip) c.scale(-1, 1);
      smooth(c, t, painted.ruins, 0, 0, painted.ruins.width(), painted.ruins.height(), 0, 0, bw + 0.6, h);
      t.shade.setAlphaf(0.2 * fade);
      smooth(c, t, painted.ruins, 0, 0, painted.ruins.width(), painted.ruins.height(), 0, 0, bw + 0.6, h, t.shade);
      c.restore();
    }
    // The nearer skyline: the whale swims between it and the far city.
    for (const b of backdrops(s.scroll * (SKYLINE.speed / BACKDROP.speed), s.viewW, SKYLINE.w)) {
      const y = s.viewH - SKYLINE.lift - SKYLINE.h;
      c.save();
      c.translate(b.flip ? b.x + SKYLINE.w : b.x, y);
      if (b.flip) c.scale(-1, 1);
      smooth(c, t, painted.skyline, 0, 0, painted.skyline.width(), painted.skyline.height(), 0, 0, SKYLINE.w + 0.6, SKYLINE.h);
      t.shade.setAlphaf(0.25 * fade);
      smooth(c, t, painted.skyline, 0, 0, painted.skyline.width(), painted.skyline.height(), 0, 0, SKYLINE.w + 0.6, SKYLINE.h, t.shade);
      c.restore();
    }
    for (const p of fish(s.t, s.viewW, false)) piece(c, t, city, p, false, t.faint);
  }

  // The Junk Reef: moving light from the surface, bags near and far, and the near heaps sliding past below.
  if (world === 4) {
    for (const b of beams(s.t, s.scroll, s.viewW)) {
      t.glow.setAlphaf(b.alpha * 0.7 * (1 - 0.25 * fade));
      blit(c, t, dump.beam, 0, 0, BEAM.w * HD, BEAM.h * HD, b.x, 14, BEAM.w, BEAM.h, t.glow);
    }
    const adrift = (depth: number) => {
      const d = BAG_DEPTHS[depth];
      t.glow.setAlphaf(d.alpha);
      for (const b of driftingBags(s.t, s.scroll, s.viewW, depth)) {
        const frames = JUNK[`bag${b.kind}` as JunkName].frames;
        const [sx, sy, w, h] = frames[Math.floor(s.t * 3 + b.phase) % frames.length];
        blit(c, t, dump.sheet, sx, sy, w, h, Math.round(b.x - (w * d.scale) / HD / 2), Math.round(b.y - (h * d.scale) / HD / 2), (w * d.scale) / HD, (h * d.scale) / HD, t.glow);
      }
    };
    adrift(0);
    adrift(1);
    t.glow.setAlphaf(HEAPS.opacity);
    for (const x of tiles(s.scroll, s.viewW, HEAPS)) smooth(c, t, dump.near, 0, 0, dump.near.width(), dump.near.height(), x, Math.round(s.viewH - HEAPS.lift - HEAPS.h), HEAPS.w + 0.6, HEAPS.h, t.glow);
    adrift(2);
    // The surface, strip by strip so that it ripples.
    t.glow.setAlphaf(0.45 * (1 - 0.25 * fade));
    const drift = (s.scroll * SURFACE.speed + s.t * 3) % SURFACE.w;
    for (let row = 0, y = 0; y < SURFACE.h; row++, y += SURFACE.strip) {
      for (let x = Math.round(-drift) + ripple(s.t, row) - SURFACE.w; x < s.viewW; x += SURFACE.w) {
        if (x + SURFACE.w > 0) blit(c, t, dump.surface, 0, y * HD, SURFACE.w * HD, SURFACE.strip * HD, x, y - 2, SURFACE.w, SURFACE.strip, t.glow);
      }
    }
  }

  // Pillars behind the action (the last two worlds have their own depth instead).
  for (const col of s.level.world >= 3 ? [] : s.cols) {
    const o = col.spr * 4;
    const w = RECTS[o + 2] * bs;
    blit(c, t, atlas, RECTS[o] * HD, RECTS[o + 1] * HD, RECTS[o + 2] * HD, RECTS[o + 3] * HD, Math.round(col.x - w / 2), -4, w, s.viewH + 4, t.soft);
  }
  for (const p of s.parts) if (p.back) sprite(c, t, atlas, p.spr, p.x, p.y, 1, 1, t.soft);

  for (const k of s.pickups) {
    if (k.kind === "coin") sprite(c, t, atlas, SPR.coin, k.x, k.y + Math.sin(s.t * 5 + k.x * 0.06) * 1.5, Math.max(0.25, Math.abs(Math.cos(s.t * 5 + k.t * 3))), 1);
    else if (k.kind === "shield") sprite(c, t, atlas, SPR.bub_l, k.x, k.y + Math.sin(s.t * 4) * 2, 2.2 + Math.sin(s.t * 6) * 0.3, 2.2 + Math.sin(s.t * 6) * 0.3);
    else sprite(c, t, atlas, SPR.heart, k.x, k.y + Math.sin(s.t * 4) * 2);
  }

  const creature = (e: Sim["enemies"][number]) => {
    const lit = e.flash > 0 || (e.kind === "boss" && e.mode === 2 && (s.t * 14) % 2 < 1);
    if (e.kind === "boss" && s.level.world === 3) {
      // The old whale, swaying as it swims.
      const w = RECTS[SPR.boss3 * 4 + 2] * WHALE;
      const h = (w * JAW.h) / JAW.w;
      c.save();
      c.translate(e.x, e.y + Math.sin(e.t * 1.6) * 2);
      c.rotate(Math.sin(e.t * 2.2) * 2.5, 0, 0);
      smooth(c, t, painted.jaw, 0, 0, JAW.w, JAW.h, -w / 2, -h / 2, w, h);
      if (lit) {
        t.flash.setAlphaf(0.8);
        smooth(c, t, painted.jaw, 0, 0, JAW.w, JAW.h, -w / 2, -h / 2, w, h, t.flash);
      }
      c.restore();
      return;
    }
    if (e.kind === "boss" && s.level.world === 4) {
      const sx = (e.frame % 4) * KING.w;
      const sy = Math.floor(e.frame / 4) * KING.h;
      smooth(c, t, painted.king, sx, sy, KING.w, KING.h, e.x - KING.dw / 2, e.y - KING.dh / 2, KING.dw, KING.dh);
      // The King is too large to turn white: it only pales when struck.
      if (e.flash > 0) {
        t.flash.setAlphaf(0.5);
        smooth(c, t, painted.king, sx, sy, KING.w, KING.h, e.x - KING.dw / 2, e.y - KING.dh / 2, KING.dw, KING.dh, t.flash);
      }
      return;
    }
    if (e.kind in FOES) {
      const art = FOES[e.kind as FoeName];
      const [sx, sy, w, h] = (lit ? art.flash : art.frames)[e.frame];
      blit(c, t, foes, sx, sy, w, h, Math.round(e.x - w / HD / 2), Math.round(e.y - h / HD / 2), w / HD, h / HD);
      return;
    }
    const reef = REEF[e.kind];
    if (reef) {
      const [sx, sy, w, h] = reef.frames[e.frame] ?? reef.frames[0];
      smooth(c, t, painted.reef, sx, sy, w, h, e.x - reef.dw / 2, e.y - reef.dh / 2, reef.dw, reef.dh);
      if (e.flash > 0) {
        t.flash.setAlphaf(0.8);
        smooth(c, t, painted.reef, sx, sy, w, h, e.x - reef.dw / 2, e.y - reef.dh / 2, reef.dw, reef.dh, t.flash);
      }
      return;
    }
    // World five's creatures come from their own finer sheet.
    const hd = FINE[e.kind];
    if (hd) {
      const [sx, sy, w, h] = hd.frames[e.frame] ?? hd.frames[0];
      smooth(c, t, painted.fine, sx, sy, w, h, e.x - hd.dw / 2, e.y - hd.dh / 2, hd.dw, hd.dh);
      if (e.flash > 0) {
        t.flash.setAlphaf(1);
        smooth(c, t, painted.fine, sx, sy, w, h, e.x - hd.dw / 2, e.y - hd.dh / 2, hd.dw, hd.dh, t.flash);
      }
      return;
    }
    if (e.kind in JUNK) {
      const art = JUNK[e.kind as JunkName];
      const [sx, sy, w, h] = (e.flash > 0 ? art.flash : art.frames)[e.frame];
      blit(c, t, dump.sheet, sx, sy, w, h, Math.round(e.x - w / HD / 2), Math.round(e.y - h / HD / 2), w / HD, h / HD);
      return;
    }
    const squish = e.kind === "jelly" ? 1 + Math.sin(e.t * 3.4 + e.seed * 6) * 0.08 : 1;
    const frame = e.alt !== undefined && Math.floor(e.t * 5) % 2 === 1 ? e.alt : e.spr;
    const size = e.size ?? 1;
    sprite(c, t, atlas, lit ? e.flashSpr : frame, e.x, e.y, (2 - squish) * size, squish * size, e.tint && !lit ? t.tints[e.tint] : t.paint);
  };
  const grounded = (k: string) => k === "crab" || k === "mantis" || k === "hermit" || WALKERS.has(k) || (k === "boss" && s.level.world === 4);
  for (const e of s.enemies) if (!grounded(e.kind)) creature(e);
  const enemyShots = () => {
  for (const p of s.eshots) {
    const own = p.art ? REEF[p.art] : undefined;
    if (own) {
      const [sx, sy, w, h] = own.frames[0];
      c.save();
      c.translate(p.x, p.y);
      // Darts and blades point where they fly (drawn heading left).
      if (p.art === "harpoon" || p.art === "blade") c.rotate((Math.atan2(-p.vy, -p.vx) * 180) / Math.PI + (p.art === "harpoon" ? 28 : -48), 0, 0);
      smooth(c, t, painted.reef, sx, sy, w, h, -own.dw / 2, -own.dh / 2, own.dw, own.dh);
      c.restore();
    } else if (p.bolt) flying(c, t, foes, FOES.bolt.frames[Math.floor(s.t * 16) % 4], p.x, p.y, p.vx, p.vy);
    else if (p.art === "bullet") flying(c, t, foes, FOES.bullet.frames[Math.floor(s.t * 16) % 4], p.x, p.y, p.vx, p.vy);
    else if (p.art === "spine" || p.art === "pebble") {
      // Spines and stones are already drawn pointing their own way.
      const [sx, sy, w, h] = FOES[p.art].frames[p.i ?? 0];
      blit(c, t, foes, sx, sy, w, h, Math.round(p.x - w / HD / 2), Math.round(p.y - h / HD / 2), w / HD, h / HD);
    } else if (p.art && p.art !== "bullet") {
      const frames = JUNK[p.art].frames;
      const r = frames[(p.i ?? 0) % frames.length];
      // Spit and scales point where they fly, a tyre rolls, the rest keep still.
      if (p.art === "glob" || p.art === "bigglob" || p.art === "scale") flying(c, t, dump.sheet, r, p.x, p.y, p.vx, p.vy);
      else if (p.art === "tyre") flying(c, t, dump.sheet, r, p.x, p.y, Math.cos(s.t * 9), Math.sin(s.t * 9));
      else blit(c, t, dump.sheet, r[0], r[1], r[2], r[3], Math.round(p.x - r[2] / HD / 2), Math.round(p.y - r[3] / HD / 2), r[2] / HD, r[3] / HD);
    } else sprite(c, t, atlas, SPR.shot, p.x, p.y);
  }
  };
  if (world !== 2) enemyShots();
  const bag = (kind: number, x: number, y: number, phase: number) => {
    const frames = JUNK[`bag${kind}` as JunkName].frames;
    const [sx, sy, w, h] = frames[Math.floor(s.t * 4 + phase) % frames.length];
    blit(c, t, dump.sheet, sx, sy, w, h, Math.round(x - w / HD / 2), Math.round(y - h / HD / 2), w / HD, h / HD, t.faint);
  };
  for (const b of s.bags) bag(b.kind, b.x, b.y, b.phase);
  for (const p of s.shots) {
    if (!p.weapon || p.weapon === "pearl") sprite(c, t, atlas, SPR.pearl, p.x, p.y);
    else gearPiece(c, t, gear, `shot_${p.weapon}`, p.x, p.y);
  }
  for (const b of s.bombs) gearPiece(c, t, gear, `bomb_${s.loadout.bomb}`, b.x, b.y);
  for (const kind of ["tetra", "wrasse"] as const) {
    const f = s.friends[kind];
    if (f) gearPiece(c, t, gear, `helper_${kind}`, f.x, f.y);
  }

  // The fish: it leans into its swim, blinks while safe, and floats belly-up when the dive is lost.
  if (s.inv <= 0 || (s.t * 12) % 2 < 1 || s.phase === "lost") {
    c.save();
    c.translate(Math.round(s.px), Math.round(s.py + Math.sin(s.t * 3) * 1.2));
    if (s.phase === "lost") c.scale(1, -1);
    else c.rotate(Math.max(-18, Math.min(18, (s.pvy / 120) * 18)), 0, 0);
    if (s.loadout.hero === "clown") sprite(c, t, atlas, SPR.fish, 0, 0);
    else {
      const [sx, sy, w, h] = HERO[s.loadout.hero];
      const [, , , gh] = GEAR[`hero_${s.loadout.hero}`];
      // Each fish keeps the shape of its own picture.
      const dh = gh / HD;
      const dw = (dh * w) / h;
      smooth(c, t, painted.heroes, sx, sy, w, h, -dw / 2, -dh / 2, dw, dh);
    }
    c.restore();
    // The bubble shield: the clam's lasts ten seconds, a found one until it takes a blow.
    if (s.shield || (s.boost?.id === "shield" && (s.boost.t > 2 || (s.t * 8) % 2 < 1))) {
      const k = 5 + Math.sin(s.t * 5) * 0.25;
      sprite(c, t, atlas, SPR.bub_l, s.px, s.py + Math.sin(s.t * 3) * 1.2, k, k, t.soft);
    }
  }
  if (s.dizzy > 0) bag(s.stuck, s.px + 3, s.py - 3, 0);
  const boom = (b: Sim["booms"][number]) => {
    const set = BOOMS[`${b.kind === "water" ? "powder" : b.kind}_${b.air ? "air" : "ground"}`];
    if (!set) return;
    const [sx, sy, w, h] = set.frames[Math.min(set.frames.length - 1, Math.floor((b.t / BOOM_SECONDS) * set.frames.length))];
    // A burst on the sand stands on it; one in open water is centred where the bomb was.
    smooth(c, t, painted.booms, sx, sy, w, h, b.x - set.ax, (b.air ? b.y : s.floorY + 8) - set.ay, set.dw, set.dh);
  };
  for (const b of s.booms) if (b.air) boom(b);

  for (const p of s.parts) {
    if (p.back) continue;
    const k = p.life / p.max;
    sprite(c, t, atlas, p.spr, p.x, p.y, k < 0.4 ? 0.6 : 1, k < 0.4 ? 0.6 : 1);
  }

  // A friend still hiding: faint, and half behind the sand or the top of the water.
  if (s.hidden) {
    t.glow.setAlphaf(0.6);
    const [sx, sy, w, h] = GEAR[`helper_${s.hidden.kind}`];
    blit(c, t, gear, sx, sy, w, h, Math.round(s.hidden.x - w / HD / 2), Math.round(s.hidden.y - h / HD / 2), w / HD, h / HD, t.glow);
  }

  // The seabed, in front of everything. The junk world's is painted finer, so it is smoothed.
  const fineFloor = world === 4;
  const sk = fineFloor ? floor.width() / 320 : world === 3 ? HD : 1;
  const fw = floor.width() / sk;
  for (let x = -(s.scroll % fw); x < s.viewW + 8; x += fw) {
    if (fineFloor) smooth(c, t, floor, 0, 0, floor.width(), floor.height(), x, Math.round(s.viewH - FLOOR_H + 8), fw + 0.4, FLOOR_H);
    else blit(c, t, floor, 0, 0, fw * sk, FLOOR_H * sk, Math.floor(x), Math.round(s.viewH - FLOOR_H + 8), fw, FLOOR_H);
  }
  const find = (f: NonNullable<Sim["chest"]>, art: (typeof FINDS)[keyof typeof FINDS]) => {
    // Shut for four seconds, then open for two; the lid passes through the two steps between.
    const p = f.t % 6;
    const step = f.empty || p < 3.7 ? 0 : p < 3.85 ? 1 : p < 4 ? 2 : p < 5.7 ? 3 : p < 5.85 ? 2 : 1;
    const [sx, sy, w, h] = art.frames[step];
    // It rests low on each world's ground, with its own shadow under it.
    const base = s.viewH - FIND_BASE[world];
    t.dst.setXYWH(f.x - art.dw * 0.5, base - 4, art.dw, 7);
    c.drawOval(t.dst, t.shadow);
    smooth(c, t, painted.chest, sx, sy, w, h, f.x - art.dw / 2, base - art.dh, art.dw, art.dh, f.empty ? t.soft : t.paint);
  };
  if (s.chest) find(s.chest, FINDS.chest);
  if (s.clam) find(s.clam, FINDS.clam);
  // A bomb that reached the sand throws its blast up from it.
  for (const b of s.booms) if (!b.air) boom(b);
  // Creatures of the sand are drawn over it.
  for (const e of s.enemies) if (grounded(e.kind)) creature(e);

  // The Abyss is dark: only the water around the fish is lit.
  if (world === 2) {
    const side = 2 * (s.viewW + 40);
    // The light reaches less far above the fish than below it: the top half is pressed closer.
    const gw = painted.gloom.width();
    const half = painted.gloom.height() / 2;
    const py = Math.round(s.py);
    const above = (side / 2) * 0.7;
    smooth(c, t, painted.gloom, 0, 0, gw, half, s.px - side / 2, py - above, side, above);
    smooth(c, t, painted.gloom, 0, half, gw, half, s.px - side / 2, py, side, side / 2);
    // Their shots glow in the dark.
    enemyShots();
  }

  // The letters still to be picked up.
  for (const l of s.letters) {
    const x = Math.round(l.x) - 5;
    const y = Math.round(l.y + Math.sin(s.t * 4 + l.i) * 1.5) - 7;
    t.dst.setXYWH(x - 3, y - 3, 16, 20);
    c.drawRect(t.dst, t.tile);
    for (const [cx, cy] of GLYPHS[s.word[l.i]] ?? []) {
      t.dst.setXYWH(x + cx * 2, y + cy * 2, 2, 2);
      c.drawRect(t.dst, t.gold);
    }
  }

  // The octopus's ink hides what is under it, though not completely.
  for (const k of s.inks) {
    const go = Math.min(1, k.t / 0.6);
    const size = 0.25 + 0.75 * go;
    const [sx, sy, w, h] = FOES.ink.frames[Math.floor(s.t * 5) % 3];
    const x = k.x0 + (k.x1 - k.x0) * go;
    const y = k.y0 + (k.y1 - k.y0) * go;
    t.ink.setAlphaf(0.78 * Math.min(1, (INK_SECONDS - k.t) / 1.2));
    blit(c, t, foes, sx, sy, w, h, Math.round(x - (w * size) / HD / 2), Math.round(y - (h * size) / HD / 2), (w * size) / HD, (h * size) / HD, t.ink);
  }

  if (s.inv > 1.45) {
    t.dst.setXYWH(-10, -10, s.viewW + 20, s.viewH + 20);
    c.drawRect(t.dst, t.wash);
  }
  c.restore();
}

/** The living scene: the simulation runs once per frame and is painted on the pixel grid. */
function Scene({ level, difficulty, loadout, upgrades, width, height, paused, input, onHud, onFx }: Props) {
  const atlas = useImage(ART.atlas2);
  const world = getLevel(level).world;
  // Only this world's pictures are decoded: loading all five made every dive slow to start and heavy to run.
  const only = (need: boolean, source: number) => (need ? source : null);
  const city = useImage(only(world === 3, ART.city));
  const foes = useImage(ART.foes);
  const gear = useImage(ART.gear);
  const light = useImage(only(world >= 3, ART.light[world === 4 ? 1 : 0]));
  const jaw = useImage(only(world === 3, ART.jaw));
  const king = useImage(only(world === 4, ART.king));
  const chest = useImage(ART.chest);
  const skyline = useImage(only(world === 3, ART.skyline));
  const heroes = useImage(ART.heroes);
  const ruins = useImage(only(world === 3, ART.ruins));
  const gloom = useImage(only(world === 2, ART.gloom));
  const reef = useImage(ART.reef);
  const booms = useImage(ART.booms);
  const fine = useImage(only(world === 4, ART.fine));
  const junk = useImage(only(world === 4, ART.junk));
  const junkNear = useImage(only(world === 4, ART.junkLayers.near));
  const surface = useImage(only(world === 4, ART.junkLayers.surface));
  const beam = useImage(only(world === 4, ART.junkLayers.beam));
  const bg = useImage(ART.bg[world]);
  const floor = useImage(ART.floor[world]);

  // A whole number of device pixels per game pixel keeps every sprite crisp.
  const density = PixelRatio.get();
  const scale = Math.max(1, Math.round((height * density) / 180)) / density;
  const viewW = width / scale;
  const viewH = height / scale;

  const tools = useMemo<Tools>(() => {
    const paint = Skia.Paint();
    const soft = Skia.Paint();
    soft.setAlphaf(0.55);
    const faint = Skia.Paint();
    faint.setAlphaf(0.75);
    const wash = Skia.Paint();
    wash.setColor(Skia.Color("rgba(255, 70, 50, 0.28)"));
    const ink = Skia.Paint();
    const glow = Skia.Paint();
    const flash = Skia.Paint();
    flash.setColorFilter(Skia.ColorFilter.MakeBlend(Skia.Color("white"), BlendMode.SrcIn));
    const shade = Skia.Paint();
    shade.setColorFilter(Skia.ColorFilter.MakeBlend(Skia.Color("black"), BlendMode.SrcIn));
    const shadow = Skia.Paint();
    shadow.setColor(Skia.Color("rgba(0, 0, 0, 0.45)"));
    const tile = Skia.Paint();
    tile.setColor(Skia.Color("rgba(2, 16, 15, 0.82)"));
    const gold = Skia.Paint();
    gold.setColor(Skia.Color("rgb(255, 210, 63)"));
    const tinted = (matrix: number[]) => {
      const p = Skia.Paint();
      p.setColorFilter(Skia.ColorFilter.MakeMatrix(matrix));
      return p;
    };
    const tints = { blue: tinted(turn(240)), green: tinted(turn(80)), teal: tinted(turn(180)), red: tinted([1.7, 0, 0, 0, 0, 0, 0.6, 0, 0, 0, 0, 0, 0.6, 0, 0, 0, 0, 0, 1, 0]) };
    return { src: Skia.XYWHRect(0, 0, 1, 1), dst: Skia.XYWHRect(0, 0, 1, 1), paint, soft, faint, wash, ink, glow, flash, shade, shadow, tile, gold, tints };
  }, []);
  const blank = useMemo<SkPicture>(() => {
    const rec = Skia.PictureRecorder();
    rec.beginRecording(Skia.XYWHRect(0, 0, 1, 1));
    return rec.finishRecordingAsPicture();
  }, []);
  const picture = useSharedValue<SkPicture>(blank);

  const sim = useRef<Sim | null>(null);
  if (sim.current === null) {
    sim.current = createSim(level, difficulty, viewW, viewH, loadout, upgrades);
    // No two endless dives run the same.
    if (isEndless(level)) sim.current.rng = Math.floor(Math.random() * 4294967296);
  }
  const live = useRef({ paused, onHud, onFx, width, height, scale, viewW, viewH });
  live.current = { paused, onHud, onFx, width, height, scale, viewW, viewH };
  const lastHud = useRef<Hud | null>(null);

  useEffect(() => {
    if (!atlas || !bg || !floor || !foes || !gear || !chest || !heroes || !reef || !booms) return;
    if (world === 2 && !gloom) return;
    if (world >= 3 && !light) return;
    if (world === 3 && (!city || !jaw || !skyline || !ruins)) return;
    if (world === 4 && (!king || !fine || !junk || !junkNear || !surface || !beam)) return;
    // A picture this world never draws is stood in for by the atlas.
    const or = (img: SkImage | null) => img ?? atlas;
    const painted: Painted = { light: or(light), jaw: or(jaw), king: or(king), chest, skyline: or(skyline), heroes, ruins: or(ruins), gloom: or(gloom), fine: or(fine), reef, booms };
    const dump: Dump = { sheet: or(junk), near: or(junkNear), surface: or(surface), beam: or(beam) };
    // Pictures already replaced on screen are freed by hand: left to the collector they pile up and the game stutters.
    const old: SkPicture[] = [];
    const s = sim.current;
    if (!s) return;
    let raf = 0;
    let last = 0;
    let passing = false;
    let called = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      // Real time, in small steps: a phone that drops frames must not play in slow motion.
      let left = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60;
      last = now;
      const v = live.current;
      resize(s, v.viewW, v.viewH);
      for (; !v.paused && left > 0.001; left -= 1 / 40) step(s, Math.min(left, 1 / 40), input.current ?? { mx: 0, my: 0, fire: false });
      const rec = Skia.PictureRecorder();
      const c = rec.beginRecording(Skia.XYWHRect(0, 0, v.width, v.height));
      paintScene(c, tools, s, atlas, bg, floor, or(city), foes, gear, painted, dump, v.scale);
      const next = rec.finishRecordingAsPicture();
      picture.value = next;
      rec.dispose();
      old.push(next);
      // The last few may still be on their way to the screen.
      while (old.length > 4) old.shift()!.dispose();
      // The city's whale calls as it swims into view, and every ten seconds while it is there.
      const seen = s.level.world === 3 && whale(s.t, v.viewW) !== null;
      if (seen && (!passing || s.t - called >= 10)) {
        s.fx.push("whale");
        called = s.t;
      }
      passing = seen;
      if (s.fx.length) {
        for (const fx of s.fx) v.onFx(fx);
        s.fx.length = 0;
      }
      const hud = readHud(s);
      if (!lastHud.current || !sameHud(lastHud.current, hud)) {
        lastHud.current = hud;
        v.onHud(hud);
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [atlas, bg, floor, city, foes, gear, light, jaw, king, chest, skyline, heroes, ruins, gloom, fine, reef, booms, junk, junkNear, surface, beam, input, picture, tools]);

  return (
    <Canvas style={{ width, height }} accessible accessibilityLabel="The fish swimming through the level">
      <Picture picture={picture} />
    </Canvas>
  );
}

/** Redrawn by React only when its own settings change, not each time a coin changes the score. */
export const GameView = memo(Scene);
