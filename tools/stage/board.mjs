#!/usr/bin/env node
// The staging kit's board (order 4.1a): the frames of a stage run (tools/stage/run.mjs --out DIR), one row a beat,
// each beat's shots on foot line by line, then in the saddle (the live line and the replay's lines), and last the line
// read at a canter. V2 frames only. Needs ImageMagick (magick).
//
// usage: node tools/stage/board.mjs --frames DIR --out docs/look/opening/staging/board.jpg [--cell 201]

import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const args = process.argv.slice(2);
const val = (n, d) => {
  const i = args.indexOf(n);
  return i >= 0 && i + 1 < args.length ? args[i + 1] : d;
};
const dir = val('--frames', '');
const out = val('--out', '');
const cell = Number(val('--cell', '201'));
if (!dir || !out) throw new Error('--frames DIR --out FILE');
const rep = JSON.parse(readFileSync(join(dir, 'report.json'), 'utf8'));
const TITLES = {
  'mq_arrival:0': '1. Marat lends his mare', 'mq_arrival:3': '1. Sarybai\'s welcome, the sabre', 'mq_wolves:intro': '2. Sarybai sends you west',
  'mq_wolves:3': '2. Marat takes his mare back', 'mq_horse:1': '3. Kozhakhmet', 'mq_horse:2': '3. The stallion stops', 'mq_horse:3': '3. The naming',
  'mq_bow:0': '4. Erbol\'s first bow', 'mq_bow:1': '4. Five in the butts', 'mq_bow:5': '4. Three with the bow',
};
const tmp = mkdtempSync(join(tmpdir(), 'stage-board-'));
const FONT = '/System/Library/Fonts/Supplemental/Arial.ttf';
const BOLD = '/System/Library/Fonts/Supplemental/Arial Bold.ttf';
const label = (file, text, to) => {
  execFileSync('magick', [file, '-resize', `${cell}x`, '-gravity', 'north', '-background', '#15131c', '-fill', '#e9dcc0', '-font', FONT,
    '-pointsize', '13', '-splice', '0x20', '-annotate', '+0+3', text, to]);
  return to;
};
const rows = [];
const keys = [...new Set(rep.beats.map((b) => b.key))];
let n = 0;
for (const key of keys) {
  const cells = [];
  for (const b of rep.beats.filter((x) => x.key === key)) {
    const tag = `${key.replace(':', '-')}-${b.pass}`;
    for (const l of b.lines) {
      const f = join(dir, `${tag}-live-${l.i}.jpg`);
      if (existsSync(f)) cells.push(label(f, `${b.pass} line ${l.i + 1}: ${l.shot || 'own lens'}`, join(tmp, `c${n++}.jpg`)));
    }
    if (b.pass === 'saddle') for (const l of b.replay.slice(0, 3)) {
      const f = join(dir, `${tag}-replay-${l.i}.jpg`);
      if (existsSync(f)) cells.push(label(f, `saddle, replay ${l.i + 1}: ${l.shot || 'own lens'}`, join(tmp, `c${n++}.jpg`)));
    }
  }
  if (!cells.length) continue;
  const strip = join(tmp, `r${rows.length}.jpg`);
  execFileSync('magick', [...cells, '+append', strip]);
  const titled = join(tmp, `t${rows.length}.jpg`);
  execFileSync('magick', [strip, '-gravity', 'northwest', '-background', '#0d0c12', '-fill', '#e9c876', '-font', BOLD, '-pointsize', '17',
    '-splice', '0x28', '-annotate', '+8+5', TITLES[key] ?? key, titled]);
  rows.push(titled);
}
const canter = join(dir, 'canter-line.jpg');
if (existsSync(canter)) {
  const c = rep.canter;
  const t = join(tmp, 'canter.jpg');
  label(canter, `at ${c ? c.speed.toFixed(1) : '?'} m/s: said on the move`, join(tmp, 'cl.jpg'));
  execFileSync('magick', [join(tmp, 'cl.jpg'), '-gravity', 'northwest', '-background', '#0d0c12', '-fill', '#e9c876', '-font', BOLD, '-pointsize', '17',
    '-splice', '0x28', '-annotate', '+8+5', 'A line read at a canter', t]);
  rows.push(t);
}
execFileSync('magick', [...rows, '-background', '#0d0c12', '-gravity', 'northwest', '-append', '-quality', '84', out]);
console.log(`board: ${rows.length} rows -> ${out}`);
