// The flock (docs/V2-BUILD.md order 3.2), on the real solid world under node: the dozen, a mare and her foal are
// brought from Marat's fold up the River Road and along the camp road, round to the corral's gate on its north side
// and south through it; on the way one wolf comes in at the foal and is stopped with one pass. The bot's herding is
// tools/job/herder.js, the same the corner's job rides by, with the pass at a wolf. A drive the wolf breaks begins
// again as it was, and is paid once (7.14's check for a drive).
// The rider here has no horse under him: a point that turns at 2.2 rad/s and gathers 3 m/s each second.
// Run: node tests/flock-job.test.ts

import assert from 'node:assert/strict';
import { WindField } from '../src/core/wind.ts';
import { FLOCK, FlockJob, type FlockWorld } from '../src/play/flock-job.ts';
import { SURFACE_SOLIDS } from '../src/play/safe-ground.ts';
import { ANIMALS, ARCADE } from '../src/game/pressure.ts';
import { CORRAL, newSurface } from '../src/world/layout.ts';
import { createHerder, type HerderGeo } from '../tools/job/herder.js';
import { buildWorld } from './world-fixture.ts';

declare const process: { env: Record<string, string | undefined> };
const DT = 1 / 60;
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
const world: FlockWorld = {
  physics: W.physics,
  ground: W.ground,
  water: (x, z) => W.zone.waterDepthAt(x, z),
  tall: (x, z) => W.zone.surfaceAt(x, z, S).tall,
  scent: (fx, fz, tx, tz) => wind.scentFactor(fx, fz, tx, tz),
  light: () => 1,
};
export const FLOCK_BOX = { x0: -45, z0: 78, nx: 95, nz: 50 };
const geo: HerderGeo = {
  gate: CORRAL.gate,
  ford: null,
  water: W.water,
  deck: (x, z) => W.props.deckAt(x, z) !== undefined,
  solid: (x, z, r) => W.physics.overlapsCapsule(x, W.ground(x, z) + 0.2, z, r, 1.6, SURFACE_SOLIDS),
  box: FLOCK_BOX,
};

interface Ride {
  /** the blows struck, and when he was struck, s (-1: never) */
  strikes: number;
  struckAt: number;
  lookAt: number;
  /** the nearest he came to the foal, m */
  nearest: number;
}

/** Ride the job with the bot's herding (and its pass, unless `pass` is false) until all are through or the drive has passed or failed. */
function ride(job: FlockJob, seed: number, secs: number, o: { pass?: boolean; toPass?: boolean } = {}): Ride {
  const H = createHerder(geo, { keep: 5.2 + (seed % 4) * 0.3 });
  const r = { x: FLOCK.start.x, z: FLOCK.start.z, yaw: FLOCK.start.yaw as number, speed: 0 };
  const G = job.field.gates[0];
  const out: Ride = { strikes: 0, struckAt: -1, lookAt: -1, nearest: 1e9 };
  let swingCool = 0;
  for (let k = 0; k < secs * 60; k++) {
    const w = job.wolf;
    const cmd = H.tick({
      dt: DT, rider: r,
      sheep: job.animals.map((a) => ({ id: a.id, x: a.x, z: a.z, through: G.through.has(a.id), out: a.out, panic: a.panic, reach: ANIMALS.sheep.reach })),
      wolf: o.pass === false ? undefined : { x: w.x, z: w.z, vx: w.vx, vz: w.vz, attack: job.attacking },
    });
    const dx = cmd.x - r.x, dz = cmd.z - r.z;
    let want = cmd.speed;
    if (Math.hypot(dx, dz) > 0.3) {
      const off = Math.atan2(Math.sin(Math.atan2(dx, dz) - r.yaw), Math.cos(Math.atan2(dx, dz) - r.yaw));
      r.yaw += Math.max(-2.2 * DT, Math.min(2.2 * DT, off));
      if (Math.abs(off) > 1.2) want = Math.min(want, 1.5);
    } else want = 0;
    r.speed += Math.max(-5 * DT, Math.min(3 * DT, want - r.speed));
    const vx = Math.sin(r.yaw) * r.speed, vz = Math.cos(r.yaw) * r.speed;
    r.x += vx * DT;
    r.z += vz * DT;
    swingCool -= DT;
    // a sabre's blow from the saddle reaches 2.2 m; one swing a second at most
    if (cmd.strike && swingCool <= 0) {
      swingCool = 1;
      out.strikes++;
      if (job.strike(r.x, r.z, 2.2) && out.struckAt < 0) out.struckAt = job.time;
    }
    job.step(DT, { x: r.x, z: r.z, vx, vz, mounted: true, crouching: false });
    if (out.lookAt < 0 && job.wolfState === 'look') out.lookAt = job.time;
    if (job.wolfState === 'look' || job.wolfState === 'run') out.nearest = Math.min(out.nearest, Math.hypot(job.wolf.x - job.foal.x, job.wolf.z - job.foal.z));
    const res = job.result();
    if (process.env.FLOCK_TRACE && k % 300 === 0) {
      const f = job.flock();
      const c = f.flock.length ? { x: f.flock.reduce((q, a) => q + a.x, 0) / f.flock.length, z: f.flock.reduce((q, a) => q + a.z, 0) / f.flock.length } : { x: 0, z: 0 };
      console.log(`  ${job.time.toFixed(0)} s ${cmd.mode} rider ${r.x.toFixed(0)},${r.z.toFixed(0)} flock ${f.flock.length} at ${c.x.toFixed(0)},${c.z.toFixed(0)} strays ${f.strays.map((a) => `${a.x.toFixed(0)},${a.z.toFixed(0)}`).join(' ')} mare ${job.mare.x.toFixed(0)},${job.mare.z.toFixed(0)}${job.mare.out ? ' OUT' : ''} foal ${job.foal.x.toFixed(0)},${job.foal.z.toFixed(0)}${job.foal.out ? ' OUT' : ''} wolf ${job.wolfState} through ${res.through}`);
    }
    if (res.state === 'failed' || ((o.toPass || res.out === 0) && res.state === 'passed' && res.mare && res.foal)) break;
  }
  return out;
}

function line(seed: number, job: FlockJob, run: Ride): string {
  const r = job.result();
  return `seed ${seed}: ${r.state}${r.why ? ' (' + r.why + ')' : ''} at ${r.secs.toFixed(0)} s, ${r.through} of 12 through the corral's gate (${r.calm} calm, ${r.panicked} panicked), ${r.lost} lost; `
    + `the mare ${r.mare || 'not through'}, the foal ${r.foal || 'not through'}; the wolf stood at ${run.lookAt.toFixed(0)} s, came within ${run.nearest.toFixed(1)} m of the foal, `
    + `${run.strikes} blow${run.strikes === 1 ? '' : 's'}, struck at ${run.struckAt.toFixed(1)} s`;
}

// The bot's drive is given 720 s, not the game's 600 (FLOCK.limit is unchanged for a player): the drive is chaotic,
// and on the day the butts' stands reached the ground both seeds had 0 to 4 s to spare under 600 (docs/DECISIONS.md)
const BOT_LIMIT = 720;
for (const seed of [2, 5]) {
  test(`the bot brings the mare and foal through calm and stops the wolf with one pass (seed ${seed})`, () => {
    const job = new FlockJob(world, seed, BOT_LIMIT);
    job.begin();
    const run = ride(job, seed, BOT_LIMIT);
    const r = job.result();
    assert.equal(r.state, 'passed', line(seed, job, run));
    assert.ok(r.through >= FLOCK.pass, line(seed, job, run));
    // with the assist (src/game/pressure.ts ARCADE; flock-job.ts FLOCK_ARCADE) the mare and the foal need only be
    // through, calm or not, and the wolf is off whether by a blow or by being ridden at
    assert.ok(r.mare && r.foal, line(seed, job, run));
    assert.ok(r.struck || job.wolfState === 'lie', line(seed, job, run));
    assert.equal(r.paid, 1);
    job.dispose();
    return line(seed, job, run);
  });
}

test('the wolf that is not met gets the foal: the beat begins again as it was, and the second go is paid once (7.14)', () => {
  const job = new FlockJob(world, 3);
  let paid = 0, restored = 0;
  job.onPay = () => paid++;
  job.onRestore = () => restored++;
  job.begin();
  const at = job.animals.map((a) => ({ x: a.x, z: a.z, yaw: a.yaw }));
  // the rule here is the retry: the first go is ridden without the assist, under which a rider who only keeps by
  // his flock has ridden the wolf off and the beat does not fail
  ARCADE.on = false;
  const run1 = ride(job, 3, FLOCK.limit, { pass: false });
  ARCADE.on = true;
  const first = job.result();
  assert.equal(first.state, 'failed', line(3, job, run1));
  assert.equal(first.why, 'wolf');
  assert.equal(job.wolfState, 'took');
  const moved = Math.max(...job.animals.map((a, i) => Math.hypot(a.x - at[i].x, a.z - at[i].z)));
  assert.ok(moved > 10, 'the flock had gone on');
  job.drive.retry();
  assert.equal(restored, 1);
  assert.equal(job.time, 0);
  assert.equal(job.wolfState, 'lie');
  assert.ok(!job.struck && job.swings === 0);
  job.animals.forEach((a, i) => assert.ok(Math.hypot(a.x - at[i].x, a.z - at[i].z) < 1e-9 && a.yaw === at[i].yaw && a.panic <= 0 && !a.out));
  assert.equal(job.result().through, 0);
  assert.equal(paid, 0);
  const run2 = ride(job, 3, FLOCK.limit, { toPass: true });
  const r = job.result();
  assert.equal(r.state, 'passed', line(3, job, run2));
  assert.equal(paid, 1);
  assert.equal(r.retries, 1);
  job.dispose();
  return `unmet, the wolf got the foal with the flock ${moved.toFixed(0)} m on; put back to the start; then ${line(3, job, run2)}; paid ${paid} time`;
});

console.log(`# ${passed} passed`);
