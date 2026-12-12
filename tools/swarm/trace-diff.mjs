#!/usr/bin/env node
// Compares two runs' trace.json (pnpm swarm ... --trace): the first sim frame
// whose Math.random draws differ, outside the frame (render, audio, timers) or
// inside it, and the first animation frame whose count of sim frames differs.
//   node tools/swarm/trace-diff.mjs <run-a>/trace.json <run-b>/trace.json
import { readFileSync } from 'node:fs';

const [a, b] = process.argv.slice(2).map((f) => JSON.parse(readFileSync(f, 'utf8')));
const fa = a.frames, fb = b.frames;
const n = Math.min(fa.length, fb.length) / 2;
let first = -1;
for (let i = 0; i < n; i++) if (fa[2 * i] !== fb[2 * i] || fa[2 * i + 1] !== fb[2 * i + 1]) { first = i; break; }
const sum = (f, k, to) => { let s = 0; for (let i = 0; i < to; i++) s += f[2 * i + k]; return s; };
console.log(`sim frames: ${fa.length / 2} and ${fb.length / 2}; draws ${a.draws} and ${b.draws}; renders ${a.renders} and ${b.renders} (their draws ${a.renderDraws} and ${b.renderDraws})`);
console.log(`draws outside sim frames: ${sum(fa, 0, fa.length / 2)} and ${sum(fb, 0, fb.length / 2)}`);
if (first < 0) console.log(`the first ${n} sim frames draw the same`);
else {
  console.log(`first sim frame that differs: ${first} (${(first / 60).toFixed(2)} game s)`);
  for (let i = Math.max(0, first - 3); i < Math.min(n, first + 4); i++) console.log(`  frame ${i}: outside ${fa[2 * i]} / ${fb[2 * i]}, inside ${fa[2 * i + 1]} / ${fb[2 * i + 1]}`);
}
const pa = a.pumps, pb = b.pumps;
let pf = -1;
for (let i = 0; i < Math.min(pa.length, pb.length); i++) if (pa[i] !== pb[i]) { pf = i; break; }
const at = (p, k) => p.slice(0, k).reduce((s, x) => s + x, 0);
console.log(pf < 0 ? 'every animation frame ran the same sim frames'
  : `first animation frame that differs: ${pf} (${pa[pf]} and ${pb[pf]} sim frames; sim frame ${at(pa, pf)} and ${at(pb, pf)}); sizes seen: ${[...new Set(pa.slice(0, 2000))].sort((x, y) => x - y).join(',')}`);
