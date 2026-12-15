// Herding is an arcade game (Jake's play, 2026-12-15: "the herding sheep quest is really fucking hard, it needs to
// feel way easier, stickier, and arcadey"). The field's assist (src/game/pressure.ts ARCADE) is judged here by
// riders who herd badly, on the real solid world under node:
//
//  - the pusher: he rides at a place a few metres behind the flock's middle, away from the gate he was shown, at a
//    canter he never eases, turning as wide as a horse does, and knows of the flock only what it was 0.4 s ago. He
//    does not know the ford, the wolf, the shoulder, or that a flock scatters;
//  - the chaser: he rides straight at the middle of the ewes that are not yet through, at the same canter, always.
//
// Each must bring the flock through its gate, on every seed, in well under the time the drive allows; and a rider
// who does nothing must still bring none. On the road up with the mare and her foal (the flock's job) neither of
// them strikes a blow or looks for the wolf: the drive must still pass, with the mare and the foal through.
// Run: node tests/arcade-herding.test.ts            (ARCADE=0 to see the field without its assist)

import assert from 'node:assert/strict';
import { WindField } from '../src/core/wind.ts';
import { ARCADE } from '../src/game/pressure.ts';
import { CornerJob, JOB, type JobWorld } from '../src/play/corner-job.ts';
import { FLOCK, FlockJob } from '../src/play/flock-job.ts';
import { newSurface } from '../src/world/layout.ts';
import { buildWorld } from './world-fixture.ts';

const DT = 1 / 60;
if ((globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.ARCADE === '0') ARCADE.on = false;
let passed = 0;
function test(name: string, fn: () => string | void): void {
  const line = fn();
  passed++;
  console.log(`ok - ${name}${line ? ': ' + line : ''}`);
}

const W = await buildWorld('high');
const S = newSurface();
const wind = new WindField();
wind.set(Math.PI / 2, 2.5, 0.8, 0);
const world: JobWorld = {
  physics: W.physics,
  ground: W.ground,
  water: (x, z) => W.zone.waterDepthAt(x, z),
  tall: (x, z) => W.zone.surfaceAt(x, z, S).tall,
  scent: (fx, fz, tx, tz) => wind.scentFactor(fx, fz, tx, tz),
  light: () => 1,
};

type Way = 'pusher' | 'chaser' | 'idle';
/** A canter, m/s: the bad herder's one speed. */
const CANTER = 8.5;
/** He knows the flock as it was this many steps ago (0.4 s). */
const LAG = 24;

interface Out { state: string; why: string; through: number; lost: number; panicked: number; passedAt: number; secs: number; retries: number }
type AnyJob = CornerJob | FlockJob;
const herd = (job: AnyJob): ReadonlyArray<{ id: number; x: number; z: number; out: boolean }> => (job instanceof FlockJob ? job.animals : job.sheep);

/** Ride a job badly until every one is through, the drive has failed, or `secs` are up. */
function ride(job: AnyJob, way: Way, secs: number): Out {
  const at = job instanceof FlockJob ? FLOCK.start : JOB.start;
  const r = { x: at.x, z: at.z, yaw: at.yaw as number, speed: 0 };
  const G = job.drive.gate;
  const all = herd(job);
  const seen: Array<{ x: number; z: number }> = [];
  for (let k = 0; k < secs * 60; k++) {
    let cx = 0, cz = 0, n = 0;
    for (const a of all) {
      if (a.out || G.through.has(a.id)) continue;
      cx += a.x;
      cz += a.z;
      n++;
    }
    if (n) seen.push({ x: cx / n, z: cz / n });
    const c = seen[Math.max(0, seen.length - 1 - LAG)];
    let want = 0;
    if (way !== 'idle' && n && c) {
      let tx = c.x, tz = c.z;
      if (way === 'pusher') {
        const gx = c.x - G.x, gz = c.z - G.z, gl = Math.hypot(gx, gz) || 1;
        tx += (gx / gl) * 5;
        tz += (gz / gl) * 5;
      }
      const off = Math.atan2(Math.sin(Math.atan2(tx - r.x, tz - r.z) - r.yaw), Math.cos(Math.atan2(tx - r.x, tz - r.z) - r.yaw));
      r.yaw += Math.max(-2.2 * DT, Math.min(2.2 * DT, off));
      want = CANTER;
    }
    r.speed += Math.max(-5 * DT, Math.min(3 * DT, want - r.speed));
    const vx = Math.sin(r.yaw) * r.speed, vz = Math.cos(r.yaw) * r.speed;
    r.x += vx * DT;
    r.z += vz * DT;
    job.step(DT, { x: r.x, z: r.z, vx, vz, mounted: true, crouching: false });
    const res = job.result();
    if (res.state === 'failed' || all.every((a) => a.out || G.through.has(a.id))) break;
  }
  const res = job.result();
  return { state: res.state, why: res.why, through: res.through, lost: res.lost, panicked: res.panicked, passedAt: res.passedAt, secs: job.time, retries: res.retries };
}

const say = (o: Out): string => `${o.state}${o.why ? ' (' + o.why + ')' : ''}${o.passedAt >= 0 ? ` at ${o.passedAt.toFixed(0)} s` : ''}, ${o.through} of 12 through (${o.panicked} panicked), ${o.lost} lost, ${o.secs.toFixed(0)} s`;

const SEEDS = [1, 2, 3, 4, 5, 6];
const jobs: Array<{ name: string; make: (seed: number) => AnyJob; limit: number }> = [
  { name: "Marat's fold (the corner)", make: (seed) => new CornerJob(world, seed), limit: JOB.limit },
  { name: 'the road up to the corral (chapter 1)', make: (seed) => new CornerJob(world, seed, undefined, { onward: true }), limit: 900 },
  { name: 'the flock with the mare and her foal, and the wolf', make: (seed) => new FlockJob(world, seed), limit: FLOCK.limit },
];

for (const J of jobs) {
  for (const way of ['pusher', 'chaser'] as Way[]) {
    test(`${J.name}: the ${way} brings the flock through on every seed`, () => {
      const outs = SEEDS.map((seed) => {
        const job = J.make(seed);
        job.begin();
        const o = ride(job, way, J.limit);
        job.dispose();
        return o;
      });
      const lines = outs.map((o, i) => `seed ${SEEDS[i]}: ${say(o)}`).join('; ');
      if (ARCADE.on) {
        for (const o of outs) {
          assert.equal(o.state, 'passed', lines);
          assert.ok(o.passedAt < J.limit * 0.5, `passed in under half the time allowed: ${lines}`);
          assert.equal(o.lost, 0, lines);
        }
      }
      return lines;
    });
  }
  test(`${J.name}: a rider who does nothing brings none`, () => {
    const job = J.make(2);
    job.begin();
    const o = ride(job, 'idle', 60);
    job.dispose();
    assert.equal(o.through, 0, say(o));
    return say(o);
  });
}

console.log(`# ${passed} passed`);
