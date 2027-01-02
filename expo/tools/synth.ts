// Every sound in the game, made from scratch as raw samples: soft chip blips, muffled noise and a looping tune per level.
// Pure maths, no React Native imports, so it runs under `bun test`.
export const SAMPLE_RATE = 22050;

type Wave = "square" | "soft" | "tri" | "sine" | "noise";
type Note = { f: number; to?: number; d: number; wave?: Wave; v?: number; hold?: number; a?: number };

function osc(wave: Wave, phase: number): number {
  const p = phase - Math.floor(phase);
  if (wave === "square") return p < 0.5 ? 1 : -1;
  if (wave === "tri") return p < 0.5 ? 4 * p - 1 : 3 - 4 * p;
  const x = p * Math.PI * 2;
  if (wave === "sine") return Math.sin(x);
  // A square wave with its edges rounded off: the chip sound without the buzz.
  if (wave === "soft") return (Math.sin(x) + Math.sin(3 * x) / 3 + Math.sin(5 * x) / 5) * 0.85;
  return Math.random() * 2 - 1;
}

/** Adds one note into `out` at `at` seconds: it swells in over `a` seconds, then dies away. `wrap` folds its tail back to the start, for loops. */
function add(out: Float32Array, at: number, n: Note, wrap = false) {
  const start = Math.floor(at * SAMPLE_RATE);
  const len = Math.floor(n.d * SAMPLE_RATE);
  const wave = n.wave ?? "soft";
  const v = n.v ?? 0.2;
  const hold = n.hold ?? 0.35;
  const attack = Math.max(60, (n.a ?? 0) * SAMPLE_RATE);
  const size = out.length;
  let phase = 0;
  let held = 0;
  for (let i = 0; i < len; i++) {
    let at2 = start + i;
    if (at2 >= size) {
      if (!wrap) break;
      at2 %= size;
    }
    const u = i / len;
    const f = n.to === undefined ? n.f : n.f + (n.to - n.f) * u;
    const before = phase;
    phase += f / SAMPLE_RATE;
    // Noise is stepped at the note's frequency, which gives it a pitch of its own.
    if (wave === "noise" && (i === 0 || Math.floor(phase) !== Math.floor(before))) held = Math.random() * 2 - 1;
    const s = wave === "noise" ? held : osc(wave, phase);
    const env = Math.min(1, i / attack) * (u < hold ? 1 : Math.pow(1 - (u - hold) / (1 - hold), 2));
    out[at2] += s * v * env;
  }
}

/** Rolls the top end off, which is what makes a sound easy on the ears. A loop is run through twice so its seam stays smooth. */
function lowpass(buf: Float32Array, cutoff: number, loop = false) {
  const k = 1 - Math.exp((-2 * Math.PI * cutoff) / SAMPLE_RATE);
  let y = 0;
  if (loop) for (let i = 0; i < buf.length; i++) y += k * (buf[i] - y);
  for (let i = 0; i < buf.length; i++) {
    y += k * (buf[i] - y);
    buf[i] = y;
  }
}

function seq(notes: Note[], gap = 0): Float32Array {
  const total = notes.reduce((t, n) => t + n.d + gap, 0);
  const out = new Float32Array(Math.ceil(total * SAMPLE_RATE) + 1);
  let at = 0;
  for (const n of notes) {
    add(out, at, n);
    at += n.d + gap;
  }
  return out;
}

function layer(length: number, parts: { at: number; n: Note }[]): Float32Array {
  const out = new Float32Array(Math.ceil(length * SAMPLE_RATE));
  for (const p of parts) add(out, p.at, p.n);
  return out;
}

export const SOUND_NAMES = ["shoot", "coin", "kill", "hit", "power", "heart", "shield", "block", "combo", "frenzy", "warn", "bossDown", "won", "lost", "tap", "buy", "star", "dash", "letter", "word"] as const;
export type SoundName = (typeof SOUND_NAMES)[number];

/** The kinds of sound a player can turn up and down on their own. */
export const SOUND_GROUPS = ["music", "shots", "coins", "damage", "enemies", "rewards", "ui"] as const;
export type SoundGroup = (typeof SOUND_GROUPS)[number];
export const GROUP_LABELS: Record<SoundGroup, string> = { music: "Music", shots: "Shots and dash", coins: "Coins", damage: "Taking damage", enemies: "Enemies", rewards: "Rewards", ui: "Buttons" };
export const SOUND_GROUP: Record<SoundName, SoundGroup> = {
  shoot: "shots",
  dash: "shots",
  coin: "coins",
  hit: "damage",
  block: "damage",
  lost: "damage",
  kill: "enemies",
  warn: "enemies",
  bossDown: "enemies",
  power: "rewards",
  heart: "rewards",
  shield: "rewards",
  combo: "rewards",
  frenzy: "rewards",
  won: "rewards",
  star: "rewards",
  letter: "rewards",
  word: "rewards",
  tap: "ui",
  buy: "ui",
};
/** Volume runs from 0 (off) to this many steps. */
export const VOLUME_STEPS = 5;
/** Where each volume starts: shots sit under everything else. */
export const DEFAULT_VOLUME: Record<SoundGroup, number> = { music: 3, shots: 2, coins: 4, damage: 4, enemies: 3, rewards: 4, ui: 3 };

const C5 = 523.25;
const st = (semi: number, base = C5) => base * Math.pow(2, semi / 12);

function raw(name: SoundName): [Float32Array, number] {
  switch (name) {
    case "shoot":
      // A small round "pip", far quieter than anything else in the water.
      return [seq([{ f: 720, to: 470, d: 0.06, wave: "sine", v: 0.06, hold: 0.15 }]), 2600];
    case "coin":
      // Two bright notes a fourth apart, the second left to ring: the classic coin.
      return [seq([{ f: 987.77, d: 0.07, v: 0.13, hold: 0.9 }, { f: 1318.51, d: 0.42, v: 0.13, hold: 0.08 }]), 6000];
    case "kill":
      return [layer(0.18, [{ at: 0, n: { f: 520, to: 150, d: 0.15, wave: "sine", v: 0.2, hold: 0.1 } }, { at: 0, n: { f: 1400, to: 300, d: 0.1, wave: "noise", v: 0.07, hold: 0.1 } }]), 2400];
    case "hit":
      // A dull thump and a little falling "oh", not a crash.
      return [
        layer(0.34, [
          { at: 0, n: { f: 190, to: 62, d: 0.3, wave: "tri", v: 0.3, hold: 0.15 } },
          { at: 0, n: { f: 500, to: 120, d: 0.14, wave: "noise", v: 0.07, hold: 0.1 } },
          { at: 0.03, n: { f: 349.23, to: 233.08, d: 0.26, wave: "sine", v: 0.12, hold: 0.3 } },
        ]),
        1500,
      ];
    case "power":
      return [seq([0, 4, 7, 12, 16].map((s) => ({ f: st(s), d: 0.07, wave: "tri" as Wave, v: 0.2, hold: 0.7 }))), 5000];
    case "heart":
      return [seq([{ f: st(4), d: 0.09, wave: "tri", v: 0.22, hold: 0.7 }, { f: st(9), d: 0.09, wave: "tri", v: 0.22, hold: 0.7 }, { f: st(16), d: 0.22, wave: "tri", v: 0.22 }]), 5000];
    case "shield":
      return [seq([{ f: 300, to: 900, d: 0.3, wave: "sine", v: 0.2, hold: 0.5 }]), 4000];
    case "block":
      return [layer(0.26, [{ at: 0, n: { f: 1800, to: 600, d: 0.1, wave: "noise", v: 0.06, hold: 0.1 } }, { at: 0.01, n: { f: 900, to: 380, d: 0.22, wave: "sine", v: 0.2 } }]), 3000];
    case "combo":
      return [seq([{ f: st(7), d: 0.06, wave: "tri", v: 0.18, hold: 0.8 }, { f: st(12), d: 0.06, wave: "tri", v: 0.18, hold: 0.8 }, { f: st(19), d: 0.16, wave: "tri", v: 0.18 }]), 5000];
    case "frenzy":
      return [seq([0, 4, 7, 12, 16, 19, 24].map((s, i) => ({ f: st(s), d: i === 6 ? 0.36 : 0.055, wave: "tri" as Wave, v: 0.18, hold: i === 6 ? 0.3 : 0.8 }))), 5000];
    case "warn":
      // Two low notes rocking back and forth: something big is coming, without an alarm bell.
      return [seq([{ f: 220, d: 0.22, wave: "tri", v: 0.24, hold: 0.7 }, { f: 185, d: 0.22, wave: "tri", v: 0.24, hold: 0.7 }, { f: 220, d: 0.22, wave: "tri", v: 0.24, hold: 0.7 }, { f: 174.61, d: 0.36, wave: "tri", v: 0.24 }], 0.04), 2200];
    case "bossDown":
      return [
        layer(1.3, [
          { at: 0, n: { f: 900, to: 80, d: 1.25, wave: "noise", v: 0.2, hold: 0.2 } },
          { at: 0, n: { f: 170, to: 40, d: 1.1, wave: "tri", v: 0.3, hold: 0.2 } },
          { at: 0.3, n: { f: 500, to: 150, d: 0.3, wave: "noise", v: 0.12 } },
          { at: 0.65, n: { f: 400, to: 120, d: 0.4, wave: "noise", v: 0.12 } },
        ]),
        1400,
      ];
    case "won":
      return [
        seq([
          { f: st(0), d: 0.11, v: 0.14, hold: 0.8 },
          { f: st(4), d: 0.11, v: 0.14, hold: 0.8 },
          { f: st(7), d: 0.11, v: 0.14, hold: 0.8 },
          { f: st(12), d: 0.2, v: 0.14, hold: 0.8 },
          { f: st(7), d: 0.1, v: 0.14, hold: 0.8 },
          { f: st(12), d: 0.55, v: 0.14, hold: 0.3 },
        ]),
        5000,
      ];
    case "lost":
      return [seq([9, 6, 3, -2].map((s, i) => ({ f: st(s - 12), d: i === 3 ? 0.55 : 0.18, wave: "tri" as Wave, v: 0.24, hold: i === 3 ? 0.3 : 0.8 }))), 2500];
    case "tap":
      return [seq([{ f: 620, d: 0.04, wave: "sine", v: 0.12, hold: 0.3 }]), 3000];
    case "buy":
      return [seq([{ f: st(12), d: 0.05, v: 0.11, hold: 0.8 }, { f: st(16), d: 0.05, v: 0.11, hold: 0.8 }, { f: st(19), d: 0.05, v: 0.11, hold: 0.8 }, { f: st(24), d: 0.24, v: 0.11 }]), 6000];
    case "star":
      return [seq([{ f: st(12), d: 0.05, wave: "tri", v: 0.22, hold: 0.8 }, { f: st(19), d: 0.22, wave: "tri", v: 0.22 }]), 5000];
    case "dash":
      // A quick rush of water.
      return [layer(0.2, [{ at: 0, n: { f: 2600, to: 700, d: 0.18, wave: "noise", v: 0.1, hold: 0.2, a: 0.02 } }, { at: 0, n: { f: 260, to: 560, d: 0.14, wave: "sine", v: 0.06, hold: 0.3 } }]), 2200];
    case "letter":
      return [seq([{ f: st(12), d: 0.06, wave: "sine", v: 0.2, hold: 0.8 }, { f: st(19), d: 0.3, wave: "sine", v: 0.2, hold: 0.1 }]), 6000];
    case "word":
      return [
        layer(1.1, [
          ...[0, 4, 7, 12, 16, 19].map((s, i) => ({ at: i * 0.07, n: { f: st(s), d: 0.09, wave: "tri" as Wave, v: 0.18, hold: 0.7 } })),
          ...[12, 16, 19, 24].map((s) => ({ at: 0.44, n: { f: st(s), d: 0.62, wave: "tri" as Wave, v: 0.1, hold: 0.25 } })),
        ]),
        5000,
      ];
  }
}

export function makeSound(name: SoundName): Float32Array {
  const [out, cutoff] = raw(name);
  lowpass(out, cutoff);
  // The last few milliseconds fade to nothing, so no sound ends on a click.
  const fade = Math.min(out.length, 90);
  for (let i = 0; i < fade; i++) out[out.length - 1 - i] *= i / fade;
  return out;
}

// --- Music ---------------------------------------------------------------------------------------------------------
// A tiny tracker. A song is a key, four chords, an eight-bar melody on the five-note scale that cannot clash, and a
// choice of bass line and drums. Everything is rendered soft: rounded waves, a muffling filter and a quiet echo.

type Chord = [root: number, kind: "M" | "m"];
type Song = {
  bpm: number;
  /** Semitones above A for the key note. */
  key: number;
  minor: boolean;
  chords: Chord[];
  /** Eight bars of eight steps: a digit is a note of the five-note scale (5 is the octave), `-` holds it, `.` rests. */
  lead: string[];
  wave: Wave;
  bass: "long" | "pulse" | "walk" | "octave";
  drums: "none" | "soft" | "drive";
  /** How many arpeggio notes per bar the second half of the loop adds. */
  arp: 0 | 4 | 8;
};

const SONGS = {
  // Unhurried and open, for choosing a dive.
  menu: { bpm: 84, key: 3, minor: false, chords: [[0, "M"], [9, "m"], [5, "M"], [7, "M"]], lead: ["2-3-4---", "5-4-3---", "2-3-5-4-", "3---1---", "4-5-6---", "7-6-5---", "4-3-2-3-", "1-------"], wave: "sine", bass: "long", drums: "none", arp: 4 },
  // 1-1: bright and bouncy, a first swim.
  l0: { bpm: 100, key: 8, minor: false, chords: [[0, "M"], [5, "M"], [9, "m"], [7, "M"]], lead: ["0.2.3-4-", "5-4-3-2-", "4-3-2-0-", "3---1-3-", "0.2.3-5-", "6-5-4-5-", "7-5-4-3-", "3---1---"], wave: "soft", bass: "walk", drums: "soft", arp: 4 },
  // 1-2: old stone halls, a little mystery.
  l1: { bpm: 104, key: 5, minor: true, chords: [[0, "m"], [10, "M"], [8, "M"], [10, "M"]], lead: ["0---2-3-", "4---3-2-", "1---0-1-", "2---4---", "5---4-3-", "4---2-3-", "1-0-1-2-", "4---2---"], wave: "tri", bass: "pulse", drums: "soft", arp: 8 },
  // 2-1: warm evening water.
  l2: { bpm: 96, key: 0, minor: false, chords: [[0, "M"], [4, "m"], [5, "M"], [7, "M"]], lead: ["2-3-4-3-", "2---1---", "4-5-4-3-", "1---3---", "5-6-7-6-", "5---4---", "4-3-2-1-", "0---1---"], wave: "soft", bass: "walk", drums: "soft", arp: 8 },
  // 2-2: the nest, restless.
  l3: { bpm: 108, key: 7, minor: true, chords: [[0, "m"], [8, "M"], [3, "M"], [10, "M"]], lead: ["0-0-3-2-", "1---0---", "1-1-3-4-", "3---2---", "5-5-7-6-", "5---4---", "3-4-3-1-", "2---4---"], wave: "soft", bass: "pulse", drums: "soft", arp: 8 },
  // 3-1: slow and hollow among the wrecks.
  l4: { bpm: 88, key: 2, minor: true, chords: [[0, "m"], [5, "m"], [8, "M"], [7, "m"]], lead: ["0-------", "2---1---", "3-------", "1---0---", "5-------", "4---3---", "2---3-2-", "1-------"], wave: "sine", bass: "long", drums: "none", arp: 8 },
  // 3-2: the deep, pressing on.
  l5: { bpm: 112, key: 4, minor: true, chords: [[0, "m"], [8, "M"], [5, "m"], [7, "m"]], lead: ["0-3-2-3-", "4-3-2---", "0-2-1-2-", "3---1---", "5-7-6-7-", "8-7-6---", "4-5-4-3-", "2---3---"], wave: "tri", bass: "pulse", drums: "soft", arp: 8 },
  // Endless: a steady, hopeful run.
  endless: { bpm: 116, key: 10, minor: false, chords: [[0, "M"], [7, "M"], [9, "m"], [5, "M"]], lead: ["0-2-3-2-", "3-4-3---", "4-5-4-3-", "2---0---", "5-7-8-7-", "8-9-8---", "7-5-4-3-", "2---3---"], wave: "soft", bass: "walk", drums: "soft", arp: 8 },
  // 4-1: a silent avenue, lonely and wide.
  l6: { bpm: 92, key: 9, minor: true, chords: [[0, "m"], [10, "M"], [5, "m"], [7, "m"]], lead: ["0---3---", "4-3-2---", "3---5---", "4---2-1-", "5---7---", "8-7-5---", "4-3-2-4-", "1---0---"], wave: "sine", bass: "long", drums: "soft", arp: 8 },
  // 4-2: up to the tower, the whale near.
  l7: { bpm: 106, key: 6, minor: true, chords: [[0, "m"], [8, "M"], [10, "M"], [7, "m"]], lead: ["0-2-3-5-", "4---3---", "2-3-4-6-", "5---4---", "7-6-5-4-", "5---3---", "2-4-3-1-", "2---0---"], wave: "tri", bass: "pulse", drums: "soft", arp: 8 },
  // 5-1: a tide of rubbish, crooked and busy.
  l8: { bpm: 102, key: 11, minor: true, chords: [[0, "m"], [3, "M"], [10, "M"], [5, "m"]], lead: ["0.3.2.0.", "3-4-3---", "1.4.3.1.", "4-5-4---", "5.7.6.5.", "7-8-7-5-", "4.3.2.3.", "1---0---"], wave: "soft", bass: "walk", drums: "soft", arp: 8 },
  // 5-2: the Junk King's yard.
  l9: { bpm: 114, key: 1, minor: true, chords: [[0, "m"], [8, "M"], [3, "M"], [7, "m"]], lead: ["0-0-3-4-", "5---4-3-", "4-4-5-7-", "6---5---", "7-7-8-9-", "8-7-5---", "5-4-3-2-", "3---0---"], wave: "soft", bass: "pulse", drums: "soft", arp: 8 },
  // The guardians: quick and driving, still kept under the action.
  boss: { bpm: 146, key: 0, minor: true, chords: [[0, "m"], [0, "m"], [8, "M"], [10, "M"]], lead: ["0.0.3.4.", "5.4.3.2.", "1.1.3.5.", "4.3.4.2.", "5.5.7.8.", "9.8.7.5.", "6.5.6.8.", "7.5.4.2."], wave: "soft", bass: "octave", drums: "drive", arp: 8 },
} satisfies Record<string, Song>;

export const MUSIC_NAMES = ["menu", "l0", "l1", "l2", "l3", "l4", "l5", "l6", "l7", "l8", "l9", "endless", "boss0", "boss1", "boss2", "boss3", "boss4"] as const;
export type MusicName = (typeof MUSIC_NAMES)[number];

/** The tune a level plays, and the one its world's guardian brings. */
export const levelTune = (levelId: number): MusicName => (levelId >= 0 && levelId <= 9 ? (`l${levelId}` as MusicName) : "endless");
export const bossTune = (world: number): MusicName => `boss${Math.max(0, Math.min(4, world))}` as MusicName;

function songFor(name: MusicName): Song {
  // Each world's guardian gets the boss theme in its own key and pace.
  if (name === "boss0") return SONGS.boss;
  if (name === "boss1") return { ...SONGS.boss, key: 10, bpm: 150 };
  if (name === "boss2") return { ...SONGS.boss, key: 3, bpm: 154 };
  if (name === "boss3") return { ...SONGS.boss, key: 7, bpm: 148 };
  if (name === "boss4") return { ...SONGS.boss, key: 5, bpm: 158 };
  return SONGS[name];
}

const MAJOR = [0, 2, 4, 7, 9];
const MINOR = [0, 3, 5, 7, 10];

/** A tune that loops without a seam: the melody alone first, then again with an arpeggio and an octave on top. */
export function makeMusic(name: MusicName): Float32Array {
  const song = songFor(name);
  const step = 60 / song.bpm / 2;
  const bar = step * 8;
  const bars = 16;
  const out = new Float32Array(Math.round(bars * bar * SAMPLE_RATE));
  const A2 = 110;
  const scale = song.minor ? MINOR : MAJOR;
  const pitch = (semi: number) => st(song.key + semi, A2);
  const note = (at: number, n: Note) => add(out, at, n, true);
  const boss = song.drums === "drive";

  for (let b = 0; b < bars; b++) {
    const [root, kind] = song.chords[b % song.chords.length];
    const third = kind === "M" ? 4 : 3;
    const t0 = b * bar;
    const second = b >= 8;
    // Keep the low end out of the mud: roots above the fifth drop an octave.
    const low = root > 7 ? root - 12 : root;

    // A held chord underneath, swelling in.
    for (const tone of [0, third, 7]) note(t0, { f: pitch(root + tone + 12), d: bar * 1.02, wave: "sine", v: 0.03, hold: 0.8, a: 0.18 });

    // Bass.
    if (song.bass === "long") note(t0, { f: pitch(low), d: bar * 0.95, wave: "tri", v: 0.16, hold: 0.6, a: 0.02 });
    else if (song.bass === "pulse") for (let q = 0; q < 4; q++) note(t0 + q * 2 * step, { f: pitch(low + (q === 3 ? 7 : 0)), d: step * 1.7, wave: "tri", v: 0.15, hold: 0.5 });
    else if (song.bass === "walk") [0, 7, 12, 7].forEach((tone, q) => note(t0 + q * 2 * step, { f: pitch(low + tone), d: step * 1.6, wave: "tri", v: 0.14, hold: 0.5 }));
    else for (let i = 0; i < 8; i++) note(t0 + i * step, { f: pitch(low + (i % 2 ? 12 : 0)), d: step * 0.9, wave: "tri", v: 0.15, hold: 0.5 });

    // Melody.
    const line = song.lead[b % song.lead.length];
    for (let i = 0; i < 8; i++) {
      const ch = line[i];
      if (ch === "." || ch === "-" || ch === undefined) continue;
      let len = 1;
      while (i + len < 8 && line[i + len] === "-") len++;
      const k = Number(ch);
      const semi = scale[k % 5] + 12 * Math.floor(k / 5) + 24;
      note(t0 + i * step, { f: pitch(semi), d: step * len * 0.96, wave: song.wave, v: song.wave === "soft" ? 0.07 : 0.1, hold: 0.45, a: 0.008 });
      if (second) note(t0 + i * step, { f: pitch(semi + 12), d: step * len * 0.9, wave: "sine", v: 0.03, hold: 0.4, a: 0.008 });
    }

    // Arpeggio, second time round only (the boss has it throughout).
    if (song.arp && (second || boss)) {
      const tones = [0, third, 7, 12, 7, third, 0, 7];
      const gap = 8 / song.arp;
      for (let i = 0; i < song.arp; i++) note(t0 + i * gap * step + (boss ? step / 2 : 0), { f: pitch(root + tones[i % 8] + 24), d: step * gap * 0.9, wave: "tri", v: 0.035, hold: 0.3 });
    }

    // Drums: a soft thump and a whisper of a hat.
    if (song.drums !== "none") {
      const kicks = boss ? [0, 2, 4, 6] : [0, 4];
      for (const i of kicks) note(t0 + i * step, { f: 115, to: 45, d: 0.13, wave: "sine", v: 0.2, hold: 0.2 });
      for (const i of boss ? [1, 3, 5, 7] : [2, 6]) note(t0 + i * step, { f: 7000, d: 0.03, wave: "noise", v: 0.03, hold: 0.1 });
      if (boss) for (const i of [2, 6]) note(t0 + i * step, { f: 2400, to: 1200, d: 0.08, wave: "noise", v: 0.06, hold: 0.1 });
    }
  }

  lowpass(out, 3400, true);
  // One quiet echo, three steps behind, wrapped round the loop.
  const dry = out.slice();
  const delay = Math.round(step * 3 * SAMPLE_RATE);
  for (let i = 0; i < out.length; i++) out[i] += dry[(i - delay + out.length) % out.length] * 0.22;
  let peak = 0;
  for (let i = 0; i < out.length; i++) peak = Math.max(peak, Math.abs(out[i]));
  if (peak > 0) {
    const k = 0.5 / peak;
    for (let i = 0; i < out.length; i++) out[i] *= k;
  }
  return out;
}
