// Made by tools/worlds.py. Frames are [x, y, w, h] in reef.png, drawn dw by dh game pixels.
export const REEF: Record<string, { dw: number; dh: number; frames: number[][] }> = {
  scorpion: { dw: 34.0, dh: 26.4, frames: [[615, 137, 136, 105]] },
  shrimp: { dw: 32.0, dh: 24.0, frames: [[125, 257, 128, 96]] },
  boxjelly: { dw: 30.8, dh: 24.8, frames: [[753, 137, 123, 99], [878, 137, 123, 99], [0, 257, 123, 99]] },
  goldorb: { dw: 10.0, dh: 9.9, frames: [[348, 358, 40, 40]] },
  lionjelly: { dw: 48.8, dh: 30.2, frames: [[300, 0, 195, 121], [497, 0, 195, 121], [694, 0, 195, 121]] },
  lionorb: { dw: 10.0, dh: 11.0, frames: [[264, 358, 40, 44]] },
  trigger: { dw: 32.0, dh: 23.2, frames: [[385, 257, 128, 93]] },
  lobster: { dw: 32.0, dh: 24.0, frames: [[255, 257, 128, 96]] },
  harpoon: { dw: 16.0, dh: 8.8, frames: [[390, 358, 64, 35]] },
  cone: { dw: 29.0, dh: 16.9, frames: [[146, 358, 116, 67]] },
  chunk: { dw: 6.0, dh: 5.5, frames: [[520, 358, 24, 22]] },
  coralfish: { dw: 30.0, dh: 22.0, frames: [[515, 257, 120, 88]] },
  crownjelly: { dw: 34.2, dh: 29.5, frames: [[0, 137, 137, 118], [139, 137, 137, 118], [278, 137, 137, 118]] },
  crownorb: { dw: 10.0, dh: 10.3, frames: [[306, 358, 40, 41]] },
  lantern: { dw: 32.0, dh: 21.8, frames: [[637, 257, 128, 87]] },
  lamp: { dw: 8.0, dh: 7.9, frames: [[456, 358, 32, 32]] },
  blade: { dw: 13.0, dh: 17.5, frames: [[845, 257, 52, 70]] },
  viper: { dw: 36.0, dh: 17.5, frames: [[0, 358, 144, 70]] },
  redbolt: { dw: 19.0, dh: 21.0, frames: [[767, 257, 76, 84]] },
  dragon: { dw: 49.0, dh: 28.1, frames: [[417, 137, 196, 113]] },
  squid: { dw: 38.0, dh: 33.8, frames: [[0, 0, 152, 135]] },
  scorpcrab: { dw: 36.0, dh: 31.9, frames: [[154, 0, 144, 128]] },
  blueorb: { dw: 7.0, dh: 7.0, frames: [[490, 358, 28, 28]] },
};
/** Each blast: its frames in booms.png, the size drawn, and where in that box the burst sits. */
export const BOOMS: Record<string, { dw: number; dh: number; ax: number; ay: number; frames: number[][] }> = {
  powder_air: { dw: 96.0, dh: 142.5, ax: 47.4, ay: 51.9, frames: [[0, 0, 192, 285], [194, 0, 192, 285], [388, 0, 192, 285], [582, 0, 192, 285], [776, 0, 192, 285], [970, 0, 192, 285], [1164, 0, 192, 285], [1358, 0, 192, 285]] },
  powder_ground: { dw: 92.0, dh: 88.5, ax: 45.8, ay: 88.7, frames: [[1552, 0, 184, 177], [1738, 0, 184, 177], [0, 287, 184, 177], [186, 287, 184, 177], [372, 287, 184, 177], [558, 287, 184, 177], [744, 287, 184, 177], [930, 287, 184, 177]] },
  urchin_air: { dw: 84.5, dh: 52.0, ax: 40.6, ay: 26.4, frames: [[404, 466, 169, 104], [575, 466, 169, 104], [746, 466, 169, 104], [917, 466, 169, 104], [1088, 466, 169, 104], [1259, 466, 169, 104]] },
  urchin_ground: { dw: 88.5, dh: 48.5, ax: 42.3, ay: 48.5, frames: [[609, 588, 177, 97], [788, 588, 177, 97], [967, 588, 177, 97], [1146, 588, 177, 97], [1325, 588, 177, 97], [1504, 588, 177, 97]] },
  ink_air: { dw: 100.0, dh: 60.0, ax: 50.0, ay: 29.5, frames: [[1116, 287, 200, 120], [1318, 287, 200, 120], [1520, 287, 200, 120], [1722, 287, 200, 120], [0, 466, 200, 120], [202, 466, 200, 120]] },
  ink_ground: { dw: 100.5, dh: 52.0, ax: 49.8, ay: 52.0, frames: [[1430, 466, 201, 104], [1633, 466, 201, 104], [1836, 466, 201, 104], [0, 588, 201, 104], [203, 588, 201, 104], [406, 588, 201, 104]] },
};
/** The chest and the clam in chest.png, shut first and wide open last. */
export const FINDS = {
  chest: { dw: 33.7, dh: 40.7, frames: [[0, 0, 135, 163], [137, 0, 135, 163], [274, 0, 135, 163], [411, 0, 135, 163]] },
  clam: { dw: 34.3, dh: 33.7, frames: [[548, 0, 137, 135], [687, 0, 137, 135], [826, 0, 137, 135], [0, 165, 137, 135]] },
};
