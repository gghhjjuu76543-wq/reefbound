// Renders every tune and effect of synth.ts into assets/sfx as ogg files. Run from expo/: bun tools/make-audio.ts (needs ffmpeg).
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";

import { makeMusic, makeSound, MUSIC_NAMES, SAMPLE_RATE, SOUND_NAMES } from "./synth";

const out = "assets/sfx";
mkdirSync(out, { recursive: true });
function write(name: string, data: Float32Array, quality: number) {
  const raw = new Int16Array(data.length);
  for (let i = 0; i < data.length; i++) raw[i] = Math.round(Math.max(-1, Math.min(1, data[i])) * 32767);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "s16le", "-ar", String(SAMPLE_RATE), "-ac", "1", "-i", "pipe:0", "-c:a", "libvorbis", "-q:a", String(quality), `${out}/${name}.ogg`], { input: Buffer.from(raw.buffer) });
}
for (const n of MUSIC_NAMES) write(`music_${n}`, makeMusic(n), 3);
for (const n of SOUND_NAMES.filter((n) => n !== "combo" && n !== "frenzy")) write(`fx_${n}`, makeSound(n), 5);
