#!/usr/bin/env node
// The bake-off's boards (order 2.8): each walk clip set beside its reference,
// phase for phase. docs/look/horse-walk/board.html shows them.
//
//   node tools/horse/motion/board.mjs           the strips of our clips (committed)
//   node tools/horse/motion/board.mjs --refs    also the references' strips, from nalati-side/refs into
//                                               docs/look/horse-walk/refs/ (ignored by git: never committed)
//
// Side-on, each of eight of the plate's frames (Muybridge, plate 574: a
// horse walking free) is matched by the picture of our clip in which the
// same hind foot is as far through its stride since it came down: where it
// comes down on the plate is read from the traced points (film.mjs). The
// plate's horse faces right, ours left, so the plate is shown turned round.
// Three-quarter, four pictures over a stride stand beside a still of wild
// horses walking (film/film-wild-25m-walk-sage-01.jpg) and the clip it is
// from (a free walk that neither route was made from).
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '../../..');
const DIR = join(ROOT, 'docs/look/horse-walk');
const REFS = join(homedir(), 'projects/game-demos/nalati-side/refs');
const tmp = mkdtempSync(join(tmpdir(), 'horse-board-'));
const ff = (...a) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...a]);
const fract = (v) => v - Math.floor(v);

/** the plate's frame k (1..24): where it is on the scan (7682 x 6072), as the trace was cut */
const ROWS = [[1568, 2118], [2161, 2695], [2742, 3263], [3306, 3857]];
const plateBox = (k) => {
  const w = (6167 - 1521) / 6, c = (k - 1) % 6, [y0, y1] = ROWS[Math.floor((k - 1) / 6)];
  const x = Math.floor(1521 + c * w + 6), x1 = Math.floor(1521 + (c + 1) * w - 6);
  return { x, y: y0 + 4, w: x1 - x, h: y1 - y0 - 8 };
};
const FRAMES = [1, 4, 7, 10, 13, 16, 19, 22];

// where the plate's LH (one side's hind; film.mjs calls it so) comes down, in frames
execFileSync(process.execPath, [join(HERE, 'film.mjs'), '--out', join(tmp, 'film.json')]);
const film = JSON.parse(readFileSync(join(tmp, 'film.json'), 'utf8'));
const toe = film.feet[2].toe, n = toe.length;
let on = 0, best = -1;
for (let i = 0; i < n; i++) {
  if (!(toe[i] < 0.04 && toe[(i + n - 1) % n] >= 0.04)) continue;
  let j = 0;
  while (j < n && toe[(i + j) % n] < 0.04) j++;
  if (j > best) { best = j; on = i / n; }
}
const phaseOf = (k) => fract((k - 1) / film.strideFrames - on);

const strip = (inputs, out, cols, w, h, mirror = false) => {
  const args = [];
  for (const f of inputs) args.push('-i', f);
  const pre = inputs.map((_, i) => `[${i}:v]scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2${mirror ? ',hflip' : ''}[v${i}]`).join(';');
  const stack = inputs.map((_, i) => `[v${i}]`).join('') + `xstack=inputs=${inputs.length}:layout=` + inputs.map((_, i) => `${(i % cols) * w}_${Math.floor(i / cols) * h}`).join('|');
  ff(...args, '-filter_complex', pre + ';' + stack, '-frames:v', '1', '-q:v', '3', out);
};
/** the picture of a clip nearest a phase of the stride, in its middle strides */
const shot = (clip, phase, out, crop) => {
  const t = JSON.parse(readFileSync(clip + '.json', 'utf8'));
  let bi = 0, bd = 9;
  t.track.forEach((s, i) => {
    if (s.phase < 5 || s.phase > 8) return;
    const d = Math.abs(fract(s.phase - phase + 0.5) - 0.5);
    if (d < bd) { bd = d; bi = i; }
  });
  ff('-ss', ((bi + 0.5) / t.fps).toFixed(4), '-i', clip, '-frames:v', '1', ...(crop ? ['-vf', crop] : []), out);
  return { phase: t.track[bi].phase, off: bd };
};

const report = [];
for (const r of ['1', '2']) {
  const side = join(DIR, `route-${r}-side.mp4`), three = join(DIR, `route-${r}-three.mp4`);
  const sides = FRAMES.map((k, i) => {
    const f = join(tmp, `s${r}-${i}.png`);
    const s = shot(side, phaseOf(k), f, 'crop=440:300:217:60');
    report.push(`route-${r} side, plate frame ${k}: phase ${phaseOf(k).toFixed(2)}, picture ${fract(s.phase).toFixed(2)}`);
    return f;
  });
  strip(sides, join(DIR, `route-${r}-side.jpg`), 8, 330, 225);
  const threes = [0, 0.25, 0.5, 0.75].map((p, i) => { const f = join(tmp, `t${r}-${i}.png`); shot(three, p, f); return f; });
  strip(threes, join(DIR, `route-${r}-three.jpg`), 4, 300, 652);
}

if (process.argv.includes('--refs')) {
  const out = join(DIR, 'refs');
  mkdirSync(out, { recursive: true });
  for (const [plate, file] of [['574', 'muybridge-pl574-walk.jpg']]) {
    const src = join(REFS, 'muybridge', file);
    if (!existsSync(src)) { console.log('board: no ' + src); continue; }
    const fs = FRAMES.map((k, i) => {
      const b = plateBox(k), f = join(tmp, `p${plate}-${i}.png`);
      ff('-i', src, '-vf', `crop=${b.w}:${b.h}:${b.x}:${b.y}`, f);
      return f;
    });
    strip(fs, join(out, `muybridge-${plate}.jpg`), 8, 330, 235, true);
  }
  const still = join(REFS, 'film/film-wild-25m-walk-sage-01.jpg');
  if (existsSync(still)) ff('-i', still, '-vf', 'scale=1200:-2', join(out, 'wild-walk-sage.jpg'));
  const clip = join(REFS, 'film/film-wild-25m-walk-sage-clip-01.mp4');
  if (existsSync(clip)) ff('-i', clip, '-c', 'copy', join(out, 'wild-walk-sage.mp4'));
}
rmSync(tmp, { recursive: true, force: true });
console.log(report.join('\n'));
console.log('board: docs/look/horse-walk/route-{1,2}-{side,three}.jpg' + (process.argv.includes('--refs') ? ' and refs/' : ''));
