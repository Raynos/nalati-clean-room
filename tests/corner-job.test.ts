// The corner's job (docs/V2-BUILD.md order 2.3), on the real solid world under node: the beat begins quiet; the
// lent mare heeds the wolf before he shows; the bot's herding (tools/job/herder.js, the same the browser bot
// rides by) does the job from two approaches with nine or more through the gate and the one that broke away
// brought back; a drive that fails begins again as it was, and is paid once.
// The rider here has no horse under him: a point that turns at 2.2 rad/s and gathers 3 m/s each second. The
// browser bot (tools/job/job.mjs) does the same on the mare, through the game's own stick.
// Run: node tests/corner-job.test.ts

import assert from 'node:assert/strict';
import { WindField } from '../src/core/wind.ts';
import { CornerJob, JOB, type JobWorld } from '../src/play/corner-job.ts';
import { SITES } from '../src/play/corner-cast.ts';
import { SURFACE_SOLIDS } from '../src/play/safe-ground.ts';
import { FOLD, FORD, newSurface } from '../src/world/layout.ts';
import { createHerder, type HerderGeo } from '../tools/job/herder.js';
import { buildWorld } from './world-fixture.ts';

const DT = 1 / 60;
let passed = 0;
function test(name: string, fn: () => string | void): void {
  const line = fn();
  passed++;
  console.log(`ok - ${name}${line ? ': ' + line : ''}`);
}

const W = await buildWorld('high');
const S = newSurface();
// the day's wind: toward the east, from the wolf's grass over the drove way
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
const geo: HerderGeo = {
  gate: FOLD.gate,
  ford: FORD,
  water: W.water,
  deck: (x, z) => W.props.deckAt(x, z) !== undefined,
  solid: (x, z, r) => W.physics.overlapsCapsule(x, W.ground(x, z) + 0.2, z, r, 1.6, SURFACE_SOLIDS),
};

/** The two approaches: from the beat's start on the south bank; and from the fold, over the bridge and back over the ford to come up behind them. */
const VIA: Record<string, Array<{ x: number; z: number }>> = {
  south: [],
  fold: [{ x: 1, z: 212 }, { x: 0, z: 192 }, { x: 0, z: 168 }, { x: -2, z: 154 }, { x: -7, z: 148 }, { x: -13, z: 157 }, { x: -18, z: 166 }, { x: -18, z: 186 }, { x: -19, z: 200 }],
};

interface Run {
  job: CornerJob;
  /** when the mare first heeded the wolf, and when he showed, s (-1: never) */
  heedAt: number;
  showAt: number;
}

/** Ride the job with the bot's herding until every ewe is through (or, with `toPass`, the drive has passed), the drive has failed, or `secs` are up. */
function ride(job: CornerJob, approach: string, seed: number, secs: number, toPass = false): Run {
  const H = createHerder(geo, { keep: 5.2 + (seed % 4) * 0.3, via: VIA[approach] });
  const r = { x: JOB.start.x, z: JOB.start.z, yaw: JOB.start.yaw as number, speed: 0 };
  const G = job.field.gates[0];
  const out: Run = { job, heedAt: -1, showAt: -1 };
  for (let k = 0; k < secs * 60; k++) {
    const cmd = H.tick({ dt: DT, rider: r, sheep: job.sheep.map((a) => ({ id: a.id, x: a.x, z: a.z, through: G.through.has(a.id), out: a.out, panic: a.panic })) });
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
    job.step(DT, { x: r.x, z: r.z, vx, vz, mounted: true, crouching: false });
    if (out.heedAt < 0 && job.mareAttends(r)) out.heedAt = job.time;
    if (out.showAt < 0 && job.wolfState !== 'lie') out.showAt = job.time;
    const res = job.result();
    if (res.out === 0 || res.state === 'failed' || (toPass && res.state === 'passed')) break;
  }
  return out;
}

function line(approach: string, seed: number, job: CornerJob): string {
  const r = job.result();
  const b = job.broke.map((q) => `at ${q.at.toFixed(0)} s, back ${q.back < 0 ? 'never' : `at ${q.back.toFixed(0)} s (${q.by})`}`).join('; ');
  return `${approach}, seed ${seed}: ${r.state}, ${r.through} of 12 through the gate (${r.calm} calm, ${r.panicked} panicked), ${r.lost} lost; ${r.broke} broke away (${b}); passed at ${r.passedAt.toFixed(0)} s`;
}

test('the beat begins quiet: for twenty seconds the flock grazes, the wolf lies unnoticed and nothing is pressed', () => {
  const job = new CornerJob(world, 1);
  job.begin();
  const at = job.sheep.map((a) => ({ x: a.x, z: a.z }));
  let pressed = 0, fastest = 0;
  for (let k = 0; k < 20 * 60; k++) {
    job.step(DT, { x: JOB.start.x, z: JOB.start.z, vx: 0, vz: 0, mounted: true, crouching: false });
    for (const a of job.sheep) {
      if (a.pressed > 0.05) pressed++;
      fastest = Math.max(fastest, a.speed);
    }
  }
  const moved = Math.max(...job.sheep.map((a, i) => Math.hypot(a.x - at[i].x, a.z - at[i].z)));
  const known = job.sheep.filter((a) => job.field.notice.level(a.id, job.wolf.id) >= 1).length;
  assert.equal(job.wolfState, 'lie');
  assert.equal(pressed, 0);
  assert.equal(known, 0);
  assert.ok(moved < 6 && fastest < 0.9, `a ewe went ${moved.toFixed(1)} m, at ${fastest.toFixed(2)} m/s`);
  assert.equal(job.result().through, 0);
  job.dispose();
  return `the rider ${Math.hypot(JOB.start.x - SITES.flock.x, JOB.start.z - SITES.flock.z).toFixed(1)} m off; no ewe grazed more than ${moved.toFixed(1)} m off, nor faster than ${fastest.toFixed(2)} m/s`;
});

for (const [approach, seed] of [['south', 2], ['fold', 5]] as Array<[string, number]>) {
  test(`the bot's herding does the job (${approach})`, () => {
    const job = new CornerJob(world, seed);
    job.begin();
    const run = ride(job, approach, seed, JOB.limit);
    const r = job.result();
    assert.equal(r.state, 'passed');
    assert.ok(r.through >= JOB.pass, `${r.through} through`);
    // with the assist (src/game/pressure.ts ARCADE) a ewe need not break, and one that does comes back of herself:
    // none is left away from the flock
    assert.equal(r.back, r.broke, `${r.broke} broke, ${r.back} back`);
    assert.equal(r.paid, 1);
    // the lent mare knows of him before he is on his feet (7.6), where the flock was not through before he showed
    if (run.showAt >= 0) assert.ok(run.heedAt >= 0 && run.heedAt < run.showAt, `she heeded him at ${run.heedAt.toFixed(1)} s, he showed at ${run.showAt.toFixed(1)} s`);
    job.dispose();
    return `${line(approach, seed, job)}; ${run.showAt >= 0 ? `the mare's ears went to the wolf ${(run.showAt - run.heedAt).toFixed(1)} s before he showed` : 'the wolf never showed'}`;
  });
}

test('a drive that runs out of time begins again as it was, and the second go is paid once', () => {
  const job = new CornerJob(world, 3, 25);
  let paid = 0, restored = 0;
  job.onPay = () => paid++;
  job.onRestore = () => restored++;
  job.begin();
  const at = job.sheep.map((a) => ({ x: a.x, z: a.z, yaw: a.yaw }));
  ride(job, 'south', 3, 40);
  const first = job.result();
  assert.equal(first.state, 'failed');
  assert.equal(first.why, 'time');
  const strayed = Math.max(...job.sheep.map((a, i) => Math.hypot(a.x - at[i].x, a.z - at[i].z)));
  assert.ok(strayed > 10, 'the flock had gone on');
  job.drive.retry();
  assert.equal(restored, 1);
  assert.equal(job.time, 0);
  assert.equal(job.wolfState, 'lie');
  assert.equal(job.broke.length, 0);
  job.sheep.forEach((a, i) => assert.ok(Math.hypot(a.x - at[i].x, a.z - at[i].z) < 1e-9 && a.yaw === at[i].yaw && a.panic <= 0 && !a.out));
  assert.equal(job.result().through, 0);
  assert.equal(paid, 0);
  // the second go, with time enough
  (job.drive.def as { limit: number }).limit = JOB.limit;
  ride(job, 'south', 3, JOB.limit, true);
  const r = job.result();
  assert.equal(r.state, 'passed');
  assert.equal(paid, 1);
  assert.equal(r.retries, 1);
  job.dispose();
  return `failed on time with the flock ${strayed.toFixed(0)} m on; put back to the start; then ${r.through} through, paid ${paid} time`;
});

console.log(`# ${passed} passed`);
