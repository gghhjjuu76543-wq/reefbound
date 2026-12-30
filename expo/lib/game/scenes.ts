// Sizes of the pictures drawn by scenes.py.
export const JAW = { w: 1406, h: 779 };
/** The King's twelve frames: cells of w by h in king.png, four across, drawn dw by dh game pixels. */
export const KING = { w: 414, h: 268, dw: 137.53, dh: 89.11 };
export const CHEST = { open: [0, 0, 44, 46], shut: [44, 0, 44, 46] } as const;
/** The shop's fish inside heroes.png. */
export const HERO: Record<string, readonly number[]> = {red: [0, 0, 577, 425], orange: [579, 0, 580, 367], goggles: [1161, 0, 584, 354], blue: [0, 427, 532, 348], yellow: [534, 427, 590, 396], idol: [1126, 427, 676, 450]};
