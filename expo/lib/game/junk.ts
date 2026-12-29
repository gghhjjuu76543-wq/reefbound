// Sprite rectangles [x, y, w, h] inside assets/game/junk.png, and each creature's half-size hit box.
type Rect = readonly number[];
export const JUNK = {
  archer: { hw: 14, hh: 8, foot: 11, frames: [[896, 717, 74, 53], [1046, 717, 74, 53], [1196, 717, 74, 53], [1346, 717, 74, 53]] as Rect[], flash: [[971, 717, 74, 53], [1121, 717, 74, 53], [1271, 717, 74, 53], [1421, 717, 74, 53]] as Rect[] },
  hagfish: { hw: 22, hh: 5, foot: 7, frames: [[313, 775, 117, 34], [549, 775, 117, 34], [785, 775, 117, 34]] as Rect[], flash: [[431, 775, 117, 34], [667, 775, 117, 34], [903, 775, 117, 34]] as Rect[] },
  scalefish: { hw: 19, hh: 7, foot: 9, frames: [[1645, 538, 108, 57], [1863, 538, 108, 57], [110, 717, 108, 57], [328, 717, 108, 57]] as Rect[], flash: [[1754, 538, 108, 57], [1, 717, 108, 57], [219, 717, 108, 57], [437, 717, 108, 57]] as Rect[] },
  sponge: { hw: 12, hh: 7, foot: 10, frames: [[1874, 717, 62, 46]] as Rect[], flash: [[1937, 717, 62, 46]] as Rect[] },
  porcupine: { hw: 14, hh: 9, foot: 13, frames: [[746, 717, 74, 54]] as Rect[], flash: [[821, 717, 74, 54]] as Rect[] },
  stonefish: { hw: 15, hh: 8, foot: 11, frames: [[1716, 717, 78, 47]] as Rect[], flash: [[1795, 717, 78, 47]] as Rect[] },
  hermit: { hw: 14, hh: 11, foot: 16, frames: [[829, 538, 101, 88], [1033, 538, 101, 88], [1237, 538, 101, 88], [1441, 538, 101, 88]] as Rect[], flash: [[931, 538, 101, 88], [1135, 538, 101, 88], [1339, 538, 101, 88], [1543, 538, 101, 88]] as Rect[] },
  glob: { hw: 6, hh: 4, foot: 2, frames: [[1187, 775, 30, 10]] as Rect[], flash: [] as Rect[] },
  bigglob: { hw: 9, hh: 4, foot: 3, frames: [[1088, 775, 42, 15]] as Rect[], flash: [] as Rect[] },
  urchinball: { hw: 4, hh: 4, foot: 5, frames: [[1048, 775, 20, 20]] as Rect[], flash: [] as Rect[] },
  rock: { hw: 3, hh: 3, foot: 3, frames: [[1131, 775, 16, 13]] as Rect[], flash: [] as Rect[] },
  scale: { hw: 3, hh: 3, foot: 2, frames: [[1218, 775, 14, 8]] as Rect[], flash: [] as Rect[] },
  sting: { hw: 4, hh: 4, foot: 4, frames: [[1069, 775, 18, 18]] as Rect[], flash: [] as Rect[] },
  crumb: { hw: 3, hh: 3, foot: 3, frames: [[1148, 775, 12, 12], [1161, 775, 12, 12], [1174, 775, 12, 12]] as Rect[], flash: [] as Rect[] },
  tyre: { hw: 5, hh: 5, foot: 6, frames: [[1021, 775, 26, 25]] as Rect[], flash: [] as Rect[] },
  king: { hw: 38, hh: 34, foot: 44, frames: [[1, 1, 275, 178], [553, 1, 275, 178], [1105, 1, 275, 178], [1657, 1, 275, 178], [277, 180, 275, 178], [829, 180, 275, 178], [1381, 180, 275, 178], [1, 359, 275, 178], [553, 359, 275, 178], [1105, 359, 275, 178], [1657, 359, 275, 178], [277, 538, 275, 178]] as Rect[], flash: [[277, 1, 275, 178], [829, 1, 275, 178], [1381, 1, 275, 178], [1, 180, 275, 178], [553, 180, 275, 178], [1105, 180, 275, 178], [1657, 180, 275, 178], [277, 359, 275, 178], [829, 359, 275, 178], [1381, 359, 275, 178], [1, 538, 275, 178], [553, 538, 275, 178]] as Rect[] },
  bag0: { hw: 7, hh: 7, foot: 11, frames: [[1496, 717, 54, 52], [1551, 717, 54, 52], [1606, 717, 54, 52], [1661, 717, 54, 52]] as Rect[], flash: [] as Rect[] },
  bag1: { hw: 7, hh: 7, foot: 11, frames: [[1, 775, 77, 46], [79, 775, 77, 46], [157, 775, 77, 46], [235, 775, 77, 46]] as Rect[], flash: [] as Rect[] },
  bag2: { hw: 7, hh: 7, foot: 9, frames: [[546, 717, 49, 56], [596, 717, 49, 56], [646, 717, 49, 56], [696, 717, 49, 56]] as Rect[], flash: [] as Rect[] },
} as const;
export type JunkName = keyof typeof JUNK;
