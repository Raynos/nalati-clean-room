// The horse's walk (docs/V2-BUILD.md order 2.8): public/horse/walk.json, the
// free motion library's stride (route C, chosen at the bake-off) fitted to
// the gait table by tools/horse/motion/, which every horse walks by. This
// test fails when:
//   - the walk is not what its script makes today from the numbers kept in
//     the repo (7.12: motion clips to the gait model's pose tables, by a
//     script that can be run again), or the game does not load it;
//   - 7.1's check fails on the body with that walk: ten strides on the flat
//     and on a 15 degree slope, up and down: footfall order and duty within
//     0.03 of the table, no leg short of its footfall planted or in its
//     swing, the part of every planted hoof on the ground within 2 cm of
//     where it was set down;
//   - the walk is not the source's: the body does not take the swing's
//     height, the knee's and hock's fold and the trunk's nod from it.
// Run: node tests/horse-walks.test.ts

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { GAIT_TABLE, Gait, curveAt, setGaitSource, type FootEvent, type GaitSource, type GroundFn } from '../src/actors/gait.ts';
import { GAIT_FILES, HORSE_FILES, HorseBody, REACH } from '../src/actors/horse-body.ts';
import { parseHorseGlb, type HorseGlb } from '../src/actors/horse-glb.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const mm = (m: number): string => (m * 1000).toFixed(1);
const fract = (v: number): number => v - Math.floor(v);
const around = (a: number, b: number): number => Math.abs(fract(a - b + 0.5) - 0.5);

const files: HorseGlb[] = HORSE_FILES.map((name) => {
  const bytes = readFileSync(join(root, 'public/horse', name));
  return parseHorseGlb(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
});

// ---------------------------------------------------------------- the files came through the scripts, and the game offers them
{
  const body = readFileSync(join(root, 'src/actors/horse-body.ts'), 'utf8');
  assert.deepEqual([...GAIT_FILES], GAIT_TABLE.map((r) => `horse/${r.name}.json`), 'a file for each gait, in the table\'s order');
  assert.ok(/fetch\(import\.meta\.env\.BASE_URL \+ file\)/.test(body), 'the game fetches the gaits from public/horse/');
  assert.ok(/setGaitSource\(i \+ 1, /.test(body), 'and strides each gait by its own');
  const made = execFileSync('node', [join(root, 'tools/horse/motion/make.mjs'), '--check'], { cwd: root, encoding: 'utf8' });
  assert.ok(/^make: same/m.test(made), 'the gaits are what tools/horse/motion/make.mjs makes today, from the numbers in the repo: ' + made.trim());
  console.log('ok   public/horse/{walk,trot,canter,gallop}.json are what tools/horse/motion/make.mjs makes today, and every horse moves by them');
}

// ---------------------------------------------------------------- 7.1's check, on the body, with each walk
const TOL = 0.03, HOLD = 0.02, STRIDES = 10, DT = 1 / 60;
const SLOPE = (15 * Math.PI) / 180;
const grounds: Array<{ name: string; ground: GroundFn; pitch: number }> = [
  { name: 'flat', ground: () => 0, pitch: 0 },
  { name: '15 deg up', ground: (_x, z) => z * Math.tan(SLOPE), pitch: SLOPE },
  { name: '15 deg down', ground: (_x, z) => -z * Math.tan(SLOPE), pitch: -SLOPE },
];
const part = [0, 0, 0];
const srcs = GAIT_FILES.map((file, i) => {
  const path = join(root, 'public', file);
  assert.ok(existsSync(path), `public/${file} is there`);
  const src = JSON.parse(readFileSync(path, 'utf8')) as GaitSource;
  assert.equal(src.swing.length, 4, `${GAIT_TABLE[i].name}: a swing for each foot`);
  return src;
});
srcs.forEach((src, i) => setGaitSource(i + 1, src));
const body = new HorseBody(files, null);
srcs.forEach((_, i) => setGaitSource(i + 1, null));
srcs.forEach((src, i) => assert.equal(body.rig.src[i + 1], src, `${GAIT_TABLE[i].name}: the body's rig strides it by its file`));
new THREE.Scene().add(body.root);
for (let gi = 1; gi <= 4; gi++) {
  const row = GAIT_TABLE[gi - 1], src = srcs[gi - 1];
  for (const gr of grounds) {
    const label = `${row.name}, ${gr.name}`;
    const g = new Gait(body.rig);
    const downs: FootEvent[][] = [[], [], [], []], ups: FootEvent[][] = [[], [], [], []];
    const set: ({ kind: number; p: number[] } | null)[] = [null, null, null, null];
    let z = 0, hold = 0, shortDown = 0, shortUp = 0, stretch = 1, lift = 0, folded = 0, nods = [Infinity, -Infinity];
    const from = 3, to = from + STRIDES;
    for (let n = 0; g.phase < to + 0.7 && n < 100000; n++) {
      const dist = row.speed * DT;
      z += dist;
      const y = gr.ground(0, z);
      g.step({ dt: DT, x: 0, y, z, yaw: 0, speed: row.speed, dist, turn: 0, ground: gr.ground, pitch: gr.pitch });
      for (const e of g.events) {
        const stride = Math.round(e.phase - row.down[e.foot] - (e.down ? 0 : row.duty));
        if (stride >= from && stride < to) (e.down ? downs : ups)[e.foot].push({ ...e });
      }
      body.poseBones(g, { dt: DT, x: 0, y, z, yaw: 0, pitch: gr.pitch, clock: n * DT });
      if (g.phase < from) continue;
      nods = [Math.min(nods[0], g.pose[27]), Math.max(nods[1], g.pose[27])];
      for (let f = 0; f < 4; f++) {
        const F = g.feet[f];
        stretch = Math.max(stretch, body.stretch[f]);
        if (!F.down || F.free) {
          set[f] = null;
          shortUp = Math.max(shortUp, body.short[f]);
          lift = Math.max(lift, F.h);
          if (Number.isFinite(F.fold)) folded = Math.max(folded, F.fold);
          continue;
        }
        shortDown = Math.max(shortDown, body.short[f]);
        const kind = body.roll[f] < -1e-4 ? -1 : body.roll[f] > 1e-4 ? 1 : 0;
        body.contact(f, part);
        const s = set[f];
        if (!s || s.kind !== kind) set[f] = { kind, p: part.slice() };
        else hold = Math.max(hold, Math.hypot(part[0] - s.p[0], part[1] - s.p[1], part[2] - s.p[2]));
      }
    }
    assert.equal(g.gait, gi, `${label}: he goes at the ${row.name}`);
    let phaseErr = 0, dutyErr = 0;
    for (let f = 0; f < 4; f++) {
      assert.equal(downs[f].length, STRIDES, `${label}: foot ${f} came down ${downs[f].length} times in ${STRIDES} strides`);
      assert.equal(ups[f].length, STRIDES, `${label}: foot ${f} went up ${ups[f].length} times`);
      for (let k = 0; k < STRIDES; k++) {
        phaseErr = Math.max(phaseErr, around(downs[f][k].phase, row.down[f]));
        dutyErr = Math.max(dutyErr, Math.abs(ups[f][k].phase - downs[f][k].phase - row.duty));
      }
    }
    assert.ok(phaseErr <= TOL, `${label}: a foot came down ${phaseErr.toFixed(3)} of a stride from the table's phase`);
    assert.ok(dutyErr <= TOL, `${label}: duty is ${dutyErr.toFixed(3)} from the table's`);
    // the beats: feet the table sets down together come down together (the trot's pairs, the canter's middle beat)
    const beats = new Set(row.down.map((d) => d.toFixed(3))).size;
    assert.equal(beats, { walk: 4, trot: 2, canter: 3, gallop: 4 }[row.name], `${label}: the table's beats`);
    if (row.name === 'gallop') {
      // and the gallop's moment in the air: from the last foot up to the first down, no foot is down
      const lastUp = Math.max(...row.down.map((d) => d + row.duty));
      assert.ok(lastUp < 1 - 0.1, `${label}: no foot down from ${lastUp.toFixed(2)} of the stride to its end`);
    }
    assert.ok(shortDown < 1e-3, `${label}: a planted leg was ${mm(shortDown)} mm short of its footfall`);
    assert.ok(shortUp < 1e-3, `${label}: a leg in its swing was ${mm(shortUp)} mm short of where the model has the hoof`);
    assert.ok(hold <= HOLD, `${label}: the part of a planted hoof on the ground was ${mm(hold)} mm from where it was set down`);
    assert.ok(stretch <= REACH.stretch + 1e-6, `${label}: a leg lengthened to ${stretch.toFixed(3)} of itself`);
    // the walk is the source's: its swing's height, its fold and its nod
    const srcLift = Math.max(...src.swing.flatMap((w) => w.h)), srcFold = Math.max(...src.swing.flatMap((w) => w.fold));
    const srcNod = Math.max(...src.nod) - Math.min(...src.nod);
    assert.ok(Math.abs(lift - srcLift) < 0.01, `${label}: the swing lifts a sole ${mm(lift)} mm, the source ${mm(srcLift)} mm`);
    assert.ok(Math.abs(folded - srcFold) < 0.02, `${label}: a knee or hock folds ${folded.toFixed(3)} rad, the source ${srcFold.toFixed(3)}`);
    assert.ok(Math.abs(nods[1] - nods[0] - srcNod) < 0.005, `${label}: the nod is ${(nods[1] - nods[0]).toFixed(3)}, the source's ${srcNod.toFixed(3)}`);
    console.log(`ok   ${label.padEnd(20)} phase ${phaseErr.toFixed(3)}  duty ${dutyErr.toFixed(3)}  hoof held ${mm(hold).padStart(5)} mm  short ${mm(shortDown)} / ${mm(shortUp)} mm  leg ${stretch.toFixed(3)}  lift ${mm(lift)} mm  fold ${folded.toFixed(2)}`);
  }
}
assert.ok([0, 0.5, 1].every((t, i) => Math.abs(curveAt([0, 2, 1], t) - [0, 2, 1][i]) < 1e-9), 'a curve runs through its points');
console.log('ok   7.1\'s check passes on the body with each gait');
