#!/usr/bin/env node
// How much of the land flickers on the hand slice's rides (docs/look/hand-slice/README.md). For each clip: how much
// the picture changes from one frame to the next, and how much of it is a flicker, a pixel that jumps more than
// 24/255 in luma and is back the next frame. Two regions of the 402 x 874 frame: the ground either side of the rider
// (rows 520-874, not columns 120-282) and the far land (rows 200-440). The three rides are the same line, gait and
// clock, so the camera's own motion is the same in each.
//
//   cd docs/look/hand-slice && node ../../../tools/look/hand-flicker.mjs
import { execFileSync } from 'node:child_process';
const W = 402, H = 874;
for (const [name, path] of [['plain', 'engine-plain/ride-plain.mp4'], ['P', 'ride-p.mp4'], ['Q', 'ride-q.mp4']]) {
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', path, '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], { maxBuffer: 1 << 30 });
  const n = raw.length / (W * H);
  const out = [];
  for (const [label, y0, y1, skip] of [['ground', 520, 874, true], ['far', 200, 440, false]]) {
    let sum = 0, big = 0, back = 0, cnt = 0, cntB = 0;
    for (let f = 1; f < n; f++) {
      for (let y = y0; y < y1; y++) for (let x = 0; x < W; x++) {
        if (skip && x >= 120 && x < 282) continue;
        const i = y * W + x, a = raw[(f - 1) * W * H + i], b = raw[f * W * H + i];
        const d = Math.abs(b - a);
        sum += d; cnt++; if (d > 24) big++;
        if (f + 1 < n) { const c = raw[(f + 1) * W * H + i]; cntB++; if (d > 24 && Math.abs(c - a) < 6) back++; }
      }
    }
    out.push(`${label}: mean change ${(sum / cnt).toFixed(2)}/255, moved >24: ${(100 * big / cnt).toFixed(2)}%, there and back: ${(100 * back / cntB).toFixed(3)}%`);
  }
  console.log(name.padEnd(6) + out.join(' | ') + `  (${n} frames)`);
}
