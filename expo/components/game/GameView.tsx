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
import { LEVELS } from "@/lib/game/levels";
import { buildings, fish, whale, wrecks, type Piece } from "@/lib/game/scenery";
import { createSim, readHud, resize, sameHud, step, type Difficulty, type Fx, type Hud, type Input, type Sim } from "@/lib/game/sim";

import { ART } from "./art";

type Props = {
  level: number;
  difficulty: Difficulty;
  width: number;
  height: number;
  paused: boolean;
  input: RefObject<Input>;
  onHud: (hud: Hud) => void;
  onFx: (fx: Fx) => void;
};

type Tools = { src: ReturnType<typeof Skia.XYWHRect>; dst: ReturnType<typeof Skia.XYWHRect>; paint: SkPaint; soft: SkPaint; faint: SkPaint; wash: SkPaint };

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

function paintScene(c: SkCanvas, t: Tools, s: Sim, atlas: SkImage, bg: SkImage, floor: SkImage, city: SkImage, foes: SkImage, scale: number) {
  c.save();
  c.scale(scale, scale);
  if (s.shake > 0) c.translate(Math.round(Math.sin(s.t * 90) * s.shake * 6), Math.round(Math.cos(s.t * 70) * s.shake * 5));

  // Far water, drifting slowly.
  const bs = s.viewH / BG_H;
  const bw = BG_W * bs;
  for (let x = -((s.scroll * 0.2) % bw); x < s.viewW + 8; x += bw) blit(c, t, bg, 0, 0, BG_W, BG_H, Math.floor(x), -4, Math.ceil(bw) + 1, s.viewH + 8);

  // The Drowned City: fish and the whale pass between the far skyline and the near buildings.
  if (s.level.world === 3) {
    for (const p of fish(s.t, s.viewW, true)) piece(c, t, city, p, false, t.soft);
    const w = whale(s.t, s.viewW);
    if (w) piece(c, t, city, w);
    for (const p of buildings(s.scroll, s.viewW, s.viewH)) piece(c, t, city, p, true);
    for (const p of wrecks(s.scroll, s.viewW, s.viewH)) piece(c, t, city, p, true);
    for (const p of fish(s.t, s.viewW, false)) piece(c, t, city, p, false, t.faint);
  }

  // Pillars behind the action.
  for (const col of s.cols) {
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
  const grounded = (k: string) => k === "crab" || k === "mantis" || k === "worm";
  for (const e of s.enemies) if (!grounded(e.kind)) creature(e);
  for (const p of s.eshots) {
    if (!p.bolt) {
      sprite(c, t, atlas, SPR.shot, p.x, p.y);
      continue;
    }
    const [sx, sy, w, h] = FOES.bolt.frames[Math.floor(s.t * 16) % 4];
    c.save();
    c.translate(Math.round(p.x), Math.round(p.y));
    c.rotate((Math.atan2(p.vy, p.vx) * 180) / Math.PI - 180, 0, 0);
    blit(c, t, foes, sx, sy, w, h, -w / 2, -h / 2, w, h);
    c.restore();
  }
  for (const p of s.shots) sprite(c, t, atlas, SPR.pearl, p.x, p.y);

  // The fish: it leans into its swim, blinks while safe, and floats belly-up when the dive is lost.
  if (s.inv <= 0 || (s.t * 12) % 2 < 1 || s.phase === "lost") {
    c.save();
    c.translate(Math.round(s.px), Math.round(s.py + Math.sin(s.t * 3) * 1.2));
    if (s.phase === "lost") c.scale(1, -1);
    else c.rotate(Math.max(-18, Math.min(18, (s.pvy / 120) * 18)), 0, 0);
    sprite(c, t, atlas, SPR.fish, 0, 0);
    c.restore();
  }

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

  if (s.inv > 1.45) {
    t.dst.setXYWH(-10, -10, s.viewW + 20, s.viewH + 20);
    c.drawRect(t.dst, t.wash);
  }
  c.restore();
}

/** The living scene: the simulation runs once per frame and is painted on the pixel grid. */
export function GameView({ level, difficulty, width, height, paused, input, onHud, onFx }: Props) {
  const atlas = useImage(ART.atlas);
  const world = LEVELS[level].world;
  const city = useImage(ART.city);
  const foes = useImage(ART.foes);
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
    return { src: Skia.XYWHRect(0, 0, 1, 1), dst: Skia.XYWHRect(0, 0, 1, 1), paint, soft, faint, wash };
  }, []);
  const blank = useMemo<SkPicture>(() => {
    const rec = Skia.PictureRecorder();
    rec.beginRecording(Skia.XYWHRect(0, 0, 1, 1));
    return rec.finishRecordingAsPicture();
  }, []);
  const picture = useSharedValue<SkPicture>(blank);

  const sim = useRef<Sim | null>(null);
  if (sim.current === null) sim.current = createSim(level, difficulty, viewW, viewH);
  const live = useRef({ paused, onHud, onFx, width, height, scale, viewW, viewH });
  live.current = { paused, onHud, onFx, width, height, scale, viewW, viewH };
  const lastHud = useRef<Hud | null>(null);

  useEffect(() => {
    if (!atlas || !bg || !floor || !city || !foes) return;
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
      paintScene(c, tools, s, atlas, bg, floor, city, foes, v.scale);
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
  }, [atlas, bg, floor, city, foes, input, picture, tools]);

  return (
    <Canvas style={{ width, height }} accessible accessibilityLabel="The fish swimming through the level">
      <Picture picture={picture} />
    </Canvas>
  );
}
