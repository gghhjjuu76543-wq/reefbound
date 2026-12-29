// Sprite rectangles [x, y, w, h] inside assets/game/junk.png, and each creature's half-size hit box.
type Rect = readonly number[];
export const JUNK = {
  archer: { hw: 14, hh: 8, foot: 11, frames: [[389, 365, 38, 28], [467, 365, 38, 28], [545, 365, 38, 28], [623, 365, 38, 28]] as Rect[], flash: [[428, 365, 38, 28], [506, 365, 38, 28], [584, 365, 38, 28], [662, 365, 38, 28]] as Rect[] },
  hagfish: { hw: 22, hh: 5, foot: 8, frames: [[198, 396, 60, 18], [320, 396, 60, 18], [442, 396, 60, 18]] as Rect[], flash: [[259, 396, 60, 18], [381, 396, 60, 18], [503, 396, 60, 18]] as Rect[] },
  scalefish: { hw: 19, hh: 7, foot: 10, frames: [[845, 274, 55, 30], [957, 274, 55, 30], [57, 365, 55, 30], [169, 365, 55, 30]] as Rect[], flash: [[901, 274, 55, 30], [1, 365, 55, 30], [113, 365, 55, 30], [225, 365, 55, 30]] as Rect[] },
  sponge: { hw: 12, hh: 7, foot: 11, frames: [[977, 365, 32, 24]] as Rect[], flash: [[1, 396, 32, 24]] as Rect[] },
  porcupine: { hw: 14, hh: 9, foot: 13, frames: [[701, 365, 38, 28]] as Rect[], flash: [[740, 365, 38, 28]] as Rect[] },
  stonefish: { hw: 15, hh: 8, foot: 10, frames: [[895, 365, 40, 25]] as Rect[], flash: [[936, 365, 40, 25]] as Rect[] },
  hermit: { hw: 14, hh: 11, foot: 16, frames: [[421, 274, 52, 45], [527, 274, 52, 45], [633, 274, 52, 45], [739, 274, 52, 45]] as Rect[], flash: [[474, 274, 52, 45], [580, 274, 52, 45], [686, 274, 52, 45], [792, 274, 52, 45]] as Rect[] },
  glob: { hw: 6, hh: 4, foot: 2, frames: [[651, 396, 15, 5]] as Rect[], flash: [] as Rect[] },
  bigglob: { hw: 9, hh: 4, foot: 3, frames: [[599, 396, 21, 7]] as Rect[], flash: [] as Rect[] },
  urchinball: { hw: 4, hh: 4, foot: 5, frames: [[578, 396, 10, 10]] as Rect[], flash: [] as Rect[] },
  rock: { hw: 3, hh: 3, foot: 3, frames: [[621, 396, 8, 7]] as Rect[], flash: [] as Rect[] },
  scale: { hw: 3, hh: 3, foot: 2, frames: [[667, 396, 7, 4]] as Rect[], flash: [] as Rect[] },
  sting: { hw: 4, hh: 4, foot: 4, frames: [[589, 396, 9, 9]] as Rect[], flash: [] as Rect[] },
  crumb: { hw: 3, hh: 3, foot: 3, frames: [[630, 396, 6, 6], [637, 396, 6, 6], [644, 396, 6, 6]] as Rect[], flash: [] as Rect[] },
  tyre: { hw: 5, hh: 5, foot: 6, frames: [[564, 396, 13, 12]] as Rect[], flash: [] as Rect[] },
  king: { hw: 38, hh: 34, foot: 45, frames: [[1, 1, 139, 90], [281, 1, 139, 90], [561, 1, 139, 90], [841, 1, 139, 90], [141, 92, 139, 90], [421, 92, 139, 90], [701, 92, 139, 90], [1, 183, 139, 90], [281, 183, 139, 90], [561, 183, 139, 90], [841, 183, 139, 90], [141, 274, 139, 90]] as Rect[], flash: [[141, 1, 139, 90], [421, 1, 139, 90], [701, 1, 139, 90], [1, 92, 139, 90], [281, 92, 139, 90], [561, 92, 139, 90], [841, 92, 139, 90], [141, 183, 139, 90], [421, 183, 139, 90], [701, 183, 139, 90], [1, 274, 139, 90], [281, 274, 139, 90]] as Rect[] },
  bag0: { hw: 7, hh: 7, foot: 11, frames: [[779, 365, 28, 27], [808, 365, 28, 27], [837, 365, 28, 27], [866, 365, 28, 27]] as Rect[], flash: [] as Rect[] },
  bag1: { hw: 7, hh: 7, foot: 11, frames: [[34, 396, 40, 24], [75, 396, 40, 24], [116, 396, 40, 24], [157, 396, 40, 24]] as Rect[], flash: [] as Rect[] },
  bag2: { hw: 7, hh: 7, foot: 9, frames: [[281, 365, 26, 29], [308, 365, 26, 29], [335, 365, 26, 29], [362, 365, 26, 29]] as Rect[], flash: [] as Rect[] },
} as const;
export type JunkName = keyof typeof JUNK;
