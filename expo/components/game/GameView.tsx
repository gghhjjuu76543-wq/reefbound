import {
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
import { useEffect, useMemo, useRef, type RefObject } from "react";
import { PixelRatio } from "react-native";
import { useSharedValue } from "react-native-reanimated";

import { RECTS, SPR } from "@/lib/game/atlas";
import { CITY } from "@/lib/game/cityAtlas";
import { FOES, type FoeName } from "@/lib/game/foes";
import type { Loadout } from "@/lib/game/gear";
import { GEAR, type GearName } from "@/lib/game/gearAtlas";
import { LEVELS } from "@/lib/game/levels";
import { fish, LAYERS, tiles, whale, wrecks, type Piece } from "@/lib/game/scenery";
import { createSim, INK_SECONDS, readHud, resize, sameHud, step, type Difficulty, type Fx, type Hud, type Input, type Sim } from "@/lib/game/sim";

import { ART } from "./art";

type Props = {
  level: number;
  difficulty: Difficulty;
  loadout: Loadout;
  width: number;
  height: number;
  paused: boolean;
  input: RefObject<Input>;
  onHud: (hud: Hud) => void;
  onFx: (fx: Fx) => void;
};

type Tools = { src: ReturnType<typeof Skia.XYWHRect>; dst: ReturnType<typeof Skia.XYWHRect>; paint: SkPaint; soft: SkPaint; faint: SkPaint; wash: SkPaint; ink: SkPaint };

type City = { far: SkImage; mid: SkImage; near: SkImage };

const BG_W = 640;
const BG_H = 180;
const FLOOR_H = 64;

function blit(c: SkCanvas, t: Tools, img: SkImage, sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number, paint: SkPaint = t.paint) {
  t.src.setXYWH(sx, sy, sw, sh);
  t.dst.setXYWH(dx, dy, dw, dh);
  c.drawImageRectOptions(img, t.src, t.dst, FilterMode.Nearest, MipmapMode.None, paint);
}

/** Draws sprite `i` centred on a whole game pixel, optionally squashed, so the art keeps its grid. */
function sprite(c: SkCanvas, t: Tools, atlas: SkImage, i: number, x: number, y: number, kx = 1, ky = 1, paint: SkPaint = t.paint) {
  const o = i * 4;
  const w = RECTS[o + 2];
  const h = RECTS[o + 3];
  const dw = w * kx;
  const dh = h * ky;
  blit(c, t, atlas, RECTS[o], RECTS[o + 1], w, h, Math.round(x - dw / 2), Math.round(y - dh / 2), dw, dh, paint);
}

/** A picture from the shop's sheet, centred, at `k` times its size. */
function gearPiece(c: SkCanvas, t: Tools, img: SkImage, name: GearName, x: number, y: number, k = 1) {
  const [sx, sy, w, h] = GEAR[name];
  blit(c, t, img, sx, sy, w, h, Math.round(x - (w * k) / 2), Math.round(y - (h * k) / 2), w * k, h * k);
}

/** A picture from foes.png turned to point where it flies; the pictures themselves point left. */
function flying(c: SkCanvas, t: Tools, foes: SkImage, r: readonly number[], x: number, y: number, vx: number, vy: number) {
  const [sx, sy, w, h] = r;
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.rotate((Math.atan2(vy, vx) * 180) / Math.PI - 180, 0, 0);
  blit(c, t, foes, sx, sy, w, h, -w / 2, -h / 2, w, h);
  c.restore();
}

/** A piece of city scenery, centred on `x`. Feet-on-the-ground pieces hang upward from `y`. */
function piece(c: SkCanvas, t: Tools, city: SkImage, p: Piece, standing = false, paint: SkPaint = t.paint) {
  const [sx, sy, w, h] = CITY[p.name];
  const x = Math.round(p.x);
  const y = Math.round(standing ? p.y - h : p.y - h / 2);
  c.save();
  c.translate(x, y);
  if (p.flip) c.scale(-1, 1);
  blit(c, t, city, sx, sy, w, h, -Math.floor(w / 2), 0, w, h, paint);
  c.restore();
}

function paintScene(c: SkCanvas, t: Tools, s: Sim, atlas: SkImage, bg: SkImage, floor: SkImage, city: SkImage, foes: SkImage, gear: SkImage, layers: City, scale: number) {
  c.save();
  c.scale(scale, scale);
  if (s.shake > 0) c.translate(Math.round(Math.sin(s.t * 90) * s.shake * 6), Math.round(Math.cos(s.t * 70) * s.shake * 5));

  // Far water, drifting slowly.
  const bs = s.viewH / BG_H;
  const bw = BG_W * bs;
  for (let x = -((s.scroll * (s.level.world === 3 ? 0.04 : 0.2)) % bw); x < s.viewW + 8; x += bw) blit(c, t, bg, 0, 0, BG_W, BG_H, Math.floor(x), -4, Math.ceil(bw) + 1, s.viewH + 8);

  // The Drowned City, back to front: far skyline, the whale and far fish, the ruins, the near street.
  if (s.level.world === 3) {
    const layer = (l: (typeof LAYERS)[number]) => {
      const img = layers[l.name];
      for (const x of tiles(s.scroll, s.viewW, l)) blit(c, t, img, 0, 0, l.w, l.h, x, Math.round(s.viewH - l.lift - l.h), l.w, l.h);
    };
    layer(LAYERS[0]);
    for (const p of fish(s.t, s.viewW, true)) piece(c, t, city, p, false, t.soft);
    const w = whale(s.t, s.viewW);
    if (w) piece(c, t, city, w);
    layer(LAYERS[1]);
    layer(LAYERS[2]);
    for (const p of wrecks(s.scroll, s.viewW, s.viewH)) piece(c, t, city, p, true);
    for (const p of fish(s.t, s.viewW, false)) piece(c, t, city, p, false, t.faint);
  }

  // Pillars behind the action (the city has its own depth instead).
  for (const col of s.level.world === 3 ? [] : s.cols) {
    const o = col.spr * 4;
    const w = RECTS[o + 2] * bs;
    blit(c, t, atlas, RECTS[o], RECTS[o + 1], RECTS[o + 2], RECTS[o + 3], Math.round(col.x - w / 2), -4, w, s.viewH + 4, t.soft);
  }
  for (const p of s.parts) if (p.back) sprite(c, t, atlas, p.spr, p.x, p.y, 1, 1, t.soft);

  for (const k of s.pickups) {
    if (k.kind === "coin") sprite(c, t, atlas, SPR.coin, k.x, k.y + Math.sin(s.t * 5 + k.x * 0.06) * 1.5, Math.max(0.25, Math.abs(Math.cos(s.t * 5 + k.t * 3))), 1);
    else sprite(c, t, atlas, SPR.heart, k.x, k.y + Math.sin(s.t * 4) * 2);
  }

  const creature = (e: Sim["enemies"][number]) => {
    const lit = e.flash > 0 || (e.kind === "boss" && e.mode === 2 && (s.t * 14) % 2 < 1);
    if (e.kind in FOES) {
      const art = FOES[e.kind as FoeName];
      const [sx, sy, w, h] = (lit ? art.flash : art.frames)[e.frame];
      blit(c, t, foes, sx, sy, w, h, Math.round(e.x - w / 2), Math.round(e.y - h / 2), w, h);
      return;
    }
    const squish = e.kind === "jelly" ? 1 + Math.sin(e.t * 3.4 + e.seed * 6) * 0.08 : 1;
    const frame = e.alt !== undefined && Math.floor(e.t * 5) % 2 === 1 ? e.alt : e.spr;
    sprite(c, t, atlas, lit ? e.flashSpr : frame, e.x, e.y, 2 - squish, squish);
  };
  const grounded = (k: string) => k === "crab" || k === "mantis";
  for (const e of s.enemies) if (!grounded(e.kind)) creature(e);
  for (const p of s.eshots) {
    if (p.bolt) flying(c, t, foes, FOES.bolt.frames[Math.floor(s.t * 16) % 4], p.x, p.y, p.vx, p.vy);
    else if (p.art === "bullet") flying(c, t, foes, FOES.bullet.frames[Math.floor(s.t * 16) % 4], p.x, p.y, p.vx, p.vy);
    else if (p.art) {
      // Spines and stones are already drawn pointing their own way.
      const [sx, sy, w, h] = FOES[p.art].frames[p.i ?? 0];
      blit(c, t, foes, sx, sy, w, h, Math.round(p.x - w / 2), Math.round(p.y - h / 2), w, h);
    } else sprite(c, t, atlas, SPR.shot, p.x, p.y);
  }
  for (const p of s.shots) {
    if (!p.weapon || p.weapon === "pearl") sprite(c, t, atlas, SPR.pearl, p.x, p.y);
    else gearPiece(c, t, gear, `shot_${p.weapon}`, p.x, p.y);
  }
  for (const b of s.bombs) gearPiece(c, t, gear, `bomb_${s.loadout.bomb}`, b.x, b.y);
  if (s.loadout.helper !== "none") gearPiece(c, t, gear, `helper_${s.loadout.helper}`, s.hx, s.hy);

  // The fish: it leans into its swim, blinks while safe, and floats belly-up when the dive is lost.
  if (s.inv <= 0 || (s.t * 12) % 2 < 1 || s.phase === "lost") {
    c.save();
    c.translate(Math.round(s.px), Math.round(s.py + Math.sin(s.t * 3) * 1.2));
    if (s.phase === "lost") c.scale(1, -1);
    else c.rotate(Math.max(-18, Math.min(18, (s.pvy / 120) * 18)), 0, 0);
    if (s.loadout.hero === "clown") sprite(c, t, atlas, SPR.fish, 0, 0);
    else gearPiece(c, t, gear, `hero_${s.loadout.hero}`, 0, 0);
    c.restore();
  }
  for (const b of s.booms) gearPiece(c, t, gear, `boom_${b.kind}`, b.x, b.y, 0.5 + Math.min(1, b.t * 5) * (b.kind === "coral" ? 1.3 : 1));

  for (const p of s.parts) {
    if (p.back) continue;
    const k = p.life / p.max;
    sprite(c, t, atlas, p.spr, p.x, p.y, k < 0.4 ? 0.6 : 1, k < 0.4 ? 0.6 : 1);
  }

  // The seabed, in front of everything.
  const fw = floor.width();
  for (let x = -(s.scroll % fw); x < s.viewW + 8; x += fw) blit(c, t, floor, 0, 0, fw, FLOOR_H, Math.floor(x), Math.round(s.viewH - FLOOR_H + 8), fw, FLOOR_H);
  // Creatures of the sand are drawn over it.
  for (const e of s.enemies) if (grounded(e.kind)) creature(e);

  // The octopus's ink hides what is under it, though not completely.
  for (const k of s.inks) {
    const go = Math.min(1, k.t / 0.6);
    const size = 0.25 + 0.75 * go;
    const [sx, sy, w, h] = FOES.ink.frames[Math.floor(s.t * 5) % 3];
    const x = k.x0 + (k.x1 - k.x0) * go;
    const y = k.y0 + (k.y1 - k.y0) * go;
    t.ink.setAlphaf(0.78 * Math.min(1, (INK_SECONDS - k.t) / 1.2));
    blit(c, t, foes, sx, sy, w, h, Math.round(x - (w * size) / 2), Math.round(y - (h * size) / 2), w * size, h * size, t.ink);
  }

  if (s.inv > 1.45) {
    t.dst.setXYWH(-10, -10, s.viewW + 20, s.viewH + 20);
    c.drawRect(t.dst, t.wash);
  }
  c.restore();
}

/** The living scene: the simulation runs once per frame and is painted on the pixel grid. */
export function GameView({ level, difficulty, loadout, width, height, paused, input, onHud, onFx }: Props) {
  const atlas = useImage(ART.atlas);
  const world = LEVELS[level].world;
  const city = useImage(ART.city);
  const foes = useImage(ART.foes);
  const gear = useImage(ART.gear);
  const far = useImage(ART.layers.far);
  const mid = useImage(ART.layers.mid);
  const near = useImage(ART.layers.near);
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
    return { src: Skia.XYWHRect(0, 0, 1, 1), dst: Skia.XYWHRect(0, 0, 1, 1), paint, soft, faint, wash, ink };
  }, []);
  const blank = useMemo<SkPicture>(() => {
    const rec = Skia.PictureRecorder();
    rec.beginRecording(Skia.XYWHRect(0, 0, 1, 1));
    return rec.finishRecordingAsPicture();
  }, []);
  const picture = useSharedValue<SkPicture>(blank);

  const sim = useRef<Sim | null>(null);
  if (sim.current === null) sim.current = createSim(level, difficulty, viewW, viewH, loadout);
  const live = useRef({ paused, onHud, onFx, width, height, scale, viewW, viewH });
  live.current = { paused, onHud, onFx, width, height, scale, viewW, viewH };
  const lastHud = useRef<Hud | null>(null);

  useEffect(() => {
    if (!atlas || !bg || !floor || !city || !foes || !gear || !far || !mid || !near) return;
    const s = sim.current;
    if (!s) return;
    let raf = 0;
    let last = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      const v = live.current;
      resize(s, v.viewW, v.viewH);
      if (!v.paused) step(s, dt, input.current ?? { mx: 0, my: 0, fire: false });
      const rec = Skia.PictureRecorder();
      const c = rec.beginRecording(Skia.XYWHRect(0, 0, v.width, v.height));
      paintScene(c, tools, s, atlas, bg, floor, city, foes, gear, { far, mid, near }, v.scale);
      picture.value = rec.finishRecordingAsPicture();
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
  }, [atlas, bg, floor, city, foes, gear, far, mid, near, input, picture, tools]);

  return (
    <Canvas style={{ width, height }} accessible accessibilityLabel="The fish swimming through the level">
      <Picture picture={picture} />
    </Canvas>
  );
}
