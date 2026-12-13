// The bake-off's walks (docs/V2-BUILD.md order 2.8): the candidate walks in
// public/horse/walk-*.json, each made from a source by a script in
// tools/horse/motion/ and worn by every horse when the page is opened with
// ?walk=1 or ?walk=2. This test fails when:
//   - a candidate is not what its script makes today from the numbers kept in
//     the repo (7.12: motion clips to the gait model's pose tables, by a
//     script that can be run again), or the game does not offer it;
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
import { HORSE_FILES, HorseBody, REACH, WALK_SOURCES } from '../src/actors/horse-body.ts';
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
  assert.ok(/fetch\(import\.meta\.env\.BASE_URL \+ 'horse\/walk-' \+ which \+ '\.json'\)/.test(body), 'the game fetches a candidate walk from public/horse/');
  assert.ok(/setGaitSource\(1, /.test(body), 'and strides the walk by it');
  assert.deepEqual(WALK_SOURCES, ['1', '2'], 'two candidates, named by number only');
  const made = execFileSync('node', [join(root, 'tools/horse/motion/make.mjs'), '--check'], { cwd: root, encoding: 'utf8' });
  assert.ok(/^make: same/m.test(made), 'each candidate is what tools/horse/motion/make.mjs makes today, from the numbers in the repo: ' + made.trim());
  console.log('ok   public/horse/walk-1.json and walk-2.json are what tools/horse/motion/make.mjs makes today; ?walk=1|2 wears them');
}

// ---------------------------------------------------------------- 7.1's check, on the body, with each walk
const TOL = 0.03, HOLD = 0.02, STRIDES = 10, DT = 1 / 60;
const SLOPE = (15 * Math.PI) / 180;
const grounds: Array<{ name: string; ground: GroundFn; pitch: number }> = [
  { name: 'flat', ground: () => 0, pitch: 0 },
  { name: '15 deg up', ground: (_x, z) => z * Math.tan(SLOPE), pitch: SLOPE },
  { name: '15 deg down', ground: (_x, z) => -z * Math.tan(SLOPE), pitch: -SLOPE },
];
const row = GAIT_TABLE[0];
const part = [0, 0, 0];
for (const which of WALK_SOURCES) {
  const path = join(root, 'public/horse/walk-' + which + '.json');
  assert.ok(existsSync(path), `public/horse/walk-${which}.json is there`);
  const src = JSON.parse(readFileSync(path, 'utf8')) as GaitSource;
  assert.equal(src.swing.length, 4, `walk ${which}: a swing for each foot`);
  setGaitSource(1, src);
  const body = new HorseBody(files, null);
  setGaitSource(1, null);
  assert.equal(body.rig.src[1], src, `walk ${which}: the body's rig strides the walk by it`);
  assert.equal(body.rig.src[2], null, `walk ${which}: the other gaits are as they were`);
  new THREE.Scene().add(body.root);
  for (const gr of grounds) {
    const label = `walk ${which}, ${gr.name}`;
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
        const stride = Math.floor(e.phase - row.down[e.foot] - (e.down ? 0 : row.duty) + 1e-6);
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
    assert.equal(g.gait, 1, `${label}: he walks`);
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
    const all = downs.flat().sort((a, b) => a.phase - b.phase);
    const order = [0, 1, 2, 3].sort((a, b) => row.down[a] - row.down[b]);
    for (let k = 0; k < all.length; k++) assert.equal(all[k].foot, order[k % 4], `${label}: footfall ${k} was foot ${all[k].foot}, out of the walk's order`);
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
assert.equal(curveAt([0, 1], 0.5), 0.5, 'a curve is read between its points');
console.log('ok   7.1\'s check passes on the body with each candidate walk');
