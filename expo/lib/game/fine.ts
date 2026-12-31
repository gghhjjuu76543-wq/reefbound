// World five's enemies inside assets/game/junkfine.png: each frame [x, y, w, h], drawn dw by dh game pixels.
export const FINE: Record<string, { dw: number; dh: number; frames: number[][] }> = {
  archer: { dw: 37.0, dh: 26.5, frames: [[0, 0, 235, 169], [237, 0, 235, 169], [474, 0, 235, 169], [711, 0, 235, 169]] },
  hagfish: { dw: 58.5, dh: 17.0, frames: [[948, 0, 396, 115], [1346, 0, 396, 115], [0, 171, 396, 115]] },
  scalefish: { dw: 54.0, dh: 28.5, frames: [[398, 171, 414, 218], [814, 171, 414, 218], [1230, 171, 414, 218], [0, 391, 414, 218]] },
  sponge: { dw: 31.0, dh: 23.0, frames: [[416, 391, 206, 153]] },
  porcupine: { dw: 37.0, dh: 27.0, frames: [[624, 391, 237, 173]] },
  stonefish: { dw: 39.0, dh: 23.5, frames: [[863, 391, 275, 166]] },
  hermit: { dw: 50.5, dh: 44.0, frames: [[1140, 391, 332, 289], [1474, 391, 332, 289], [0, 682, 332, 289], [334, 682, 332, 289]] },
};
