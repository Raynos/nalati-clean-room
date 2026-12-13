#!/usr/bin/env node
// Route C of the bake-off (order 2.8): a walk from a free, openly licensed
// motion library, read off its own skeleton as one stride of numbers that
// fit.mjs puts on our horse.
//
//   node tools/horse/motion/library.mjs [--glb <file>] [--clip Walk] --out <cycle.json>
//
// The library is Quaternius's "Horse" (CC0 1.0, poly.pizza/m/qvTrSG9pZF, from
// the Ultimate Animated Animals pack; docs/CREDITS.md). Its file is kept in
// the reference folder outside the repo (nalati-side/refs/horse-motion-
// candidates/); only the numbers read from it are kept here. Its walk is one
// stride, walked in place, on a skeleton of its own: each leg has a top bone,
// a long upper bone, and a lower bone to the hoof, with no pastern. So the
// knee (carpus) of a fore leg is the joint between its upper and lower bones,
// the hock of a hind leg the joint above its lower bone, and the hoof's turn
// is the lower bone's.
//
// What is written (the cycle, the same for every route; fit.mjs reads it):
// N even samples over the stride; for each foot (LF RF LH RH) the sole's
// height over the ground and its place along the body (m, scaled to our
// horse by the height of the knee and the hock), the hoof's turn and the
// knee's or hock's bend (rad, forward positive, the gait model's way round);
// and the trunk's height, pitch and the neck's angle to it.
import { writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { loadGlb, pose, posOf } from './gltf-eval.mjs';

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const GLB = opt('glb', join(homedir(), 'projects/game-demos/nalati-side/refs/horse-motion-candidates/quaternius-horse-50joint-CC0.glb'));
const CLIP = opt('clip', 'Walk');
const OUT = opt('out');
const N = Number(opt('n', 120));
if (!OUT) throw new Error('--out <cycle.json>');

/** our horse's knee and hock heights over the ground (tools/horse/skeleton.json: cannon_f_L, cannon_h_L heads) */
const OUR = { knee: 0.47, hock: 0.555 };

const G = loadGlb(GLB);
const A = G.anims.get(CLIP);
if (!A) throw new Error('no clip ' + CLIP + ' in ' + GLB);
const LEGS = [
  ['FrontUpperLeg.L', 'FrontLowerLeg.L', 'FrontLowerLeg.L_end'],
  ['FrontUpperLeg.R', 'FrontLowerLeg.R', 'FrontLowerLeg.R_end'],
  ['BackUpperLeg.L', 'BackLowerLeg.L', 'BackLowerLeg.L_end'],
  ['BackUpperLeg.R', 'BackLowerLeg.R', 'BackLowerLeg.R_end'],
];
const id = (n) => { const i = G.byName.get(n); if (i === undefined) throw new Error('no node ' + n); return i; };
/** the gait model's angle of a [y, z] direction: from straight down, forward positive */
const ang = (dy, dz) => Math.atan2(dz, -dy);

function read(w) {
  const p = (n) => posOf(w[id(n)]);
  const legs = LEGS.map(([a, b, c]) => ({ top: p(a), mid: p(b), end: p(c) }));
  const sh = p('FrontUpperLeg.L').add(p('FrontUpperLeg.R')).multiplyScalar(0.5);
  const hp = p('BackLeg.L').add(p('BackLeg.R')).multiplyScalar(0.5);
  const neck = p('Neck1'), head = p('Head');
  return { legs, sh, hp, neck, head };
}

// scale: our knee and hock heights over the source's, at rest
const rest = read(pose(G, null, 0));
const ground0 = (rest.legs[0].end.y + rest.legs[2].end.y) / 2;
const scale = (OUR.knee / (rest.legs[0].mid.y - ground0) + OUR.hock / (rest.legs[2].mid.y - ground0)) / 2;

const samples = [];
for (let k = 0; k < N; k++) samples.push(read(pose(G, CLIP, (A.dur * k) / N)));
// the ground: the lowest the hooves go
let ground = Infinity;
for (const s of samples) for (const l of s.legs) ground = Math.min(ground, l.end.y);

const feet = LEGS.map((_, f) => {
  const hind = f >= 2;
  const out = { y: [], z: [], th: [], fold: [] };
  for (const s of samples) {
    const l = s.legs[f];
    out.y.push((l.end.y - ground) * scale);
    // along the body from the middle between shoulder and hip
    out.z.push((l.end.z - (s.sh.z + s.hp.z) / 2) * scale);
    const upper = ang(l.mid.y - l.top.y, l.mid.z - l.top.z);
    const lower = ang(l.end.y - l.mid.y, l.end.z - l.mid.z);
    out.th.push(lower);
    // the knee bends the cannon back from the forearm; the hock turns the cannon forward from the gaskin
    out.fold.push(hind ? lower - upper : upper - lower);
  }
  return out;
});
const trunk = { y: [], pitch: [], neck: [] };
for (const s of samples) {
  const pitch = Math.atan2(s.sh.y - s.hp.y, s.sh.z - s.hp.z);
  trunk.y.push(((s.sh.y + s.hp.y) / 2 - ground) * scale);
  trunk.pitch.push(pitch);
  trunk.neck.push(Math.atan2(s.head.y - s.neck.y, s.head.z - s.neck.z) - pitch);
}
const r4 = (a) => a.map((v) => +v.toFixed(4));
writeFileSync(OUT, JSON.stringify({
  made: 'node tools/horse/motion/library.mjs',
  source: { name: 'Quaternius, "Horse" (Ultimate Animated Animals)', licence: 'CC0 1.0', url: 'https://poly.pizza/m/qvTrSG9pZF', clip: CLIP, secs: +A.dur.toFixed(4) },
  n: N, scale: +scale.toFixed(4), pastern: false,
  feet: feet.map((f) => ({ y: r4(f.y), z: r4(f.z), th: r4(f.th), fold: r4(f.fold) })),
  trunk: { y: r4(trunk.y), pitch: r4(trunk.pitch), neck: r4(trunk.neck) },
}) + '\n');
console.log(`library: ${CLIP}, ${A.dur.toFixed(3)} s, ${N} samples, scale ${scale.toFixed(3)} m a unit -> ${OUT}`);
