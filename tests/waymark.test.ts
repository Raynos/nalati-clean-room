// The tracker's waymark on the Coiling Dragon (Appendix A item 4): on the climb it points along a way a man can
// walk, not into the cliff; off the climb it points at the goal; and the search is cheap enough to run twice
// a second. The ground is the real one (no trunks: the world's flora needs a renderer; the gate's tracker
// check runs it with them).
import assert from 'node:assert/strict';
import { getZone } from '../src/world/layout.ts';
import { WAYMARK, waymark } from '../src/play/waymark.ts';

const zone = getZone();
const world = {
  wade: (x: number, z: number) => zone.waterDepthAt(x, z),
  flora: { placed: [] },
  props: { colliders: [] },
};

const deg = (a: { x: number; z: number }, b: { x: number; z: number }, c: { x: number; z: number }): number => {
  let d = Math.abs(Math.atan2(b.x - a.x, b.z - a.z) - Math.atan2(c.x - a.x, c.z - a.z)) % (2 * Math.PI);
  if (d > Math.PI) d = 2 * Math.PI - d;
  return (d * 180) / Math.PI;
};

// coming up the north road towards the climb, 60 m off it, the ground is read a few rows a look; the tracker
// points at the goal meanwhile
const rim = { x: 112, z: -84 };
const foot = { x: 21, z: -140 };
const coming = { x: -2, z: -114 + 60 };
let reading = 0;
let readWorst = 0;
for (let i = 0; i < 24; i++) {
  const t = performance.now();
  const m = waymark(coming.x, coming.z, rim, zone, world);
  readWorst = Math.max(readWorst, performance.now() - t);
  reading++;
  assert.deepEqual(m, rim, 'off the climb, the goal');
}
const m1 = waymark(foot.x, foot.z, rim, zone, world);
// from the foot to the Rim of the Sky the straight line crosses the cliff; the mark goes up the road
assert.ok(Math.hypot(m1.x - foot.x, m1.z - foot.z) <= WAYMARK.ahead + 0.01, 'a waymark, not the goal');
assert.ok(deg(foot, m1, { x: 44, z: -128 }) < 30, `along the road to the next bend (${deg(foot, m1, { x: 44, z: -128 }).toFixed(0)} deg off it)`);

// walked up the road, a mark every few metres: every one ahead of him, and each look cheap
let worst = 0;
let at = { ...foot };
let n = 0;
for (let i = 0; i < 40 && Math.hypot(rim.x - at.x, rim.z - at.z) > WAYMARK.ahead; i++) {
  const t = performance.now();
  const m = waymark(at.x, at.z, rim, zone, world);
  worst = Math.max(worst, performance.now() - t);
  n++;
  const d = Math.hypot(m.x - at.x, m.z - at.z);
  at = { x: at.x + ((m.x - at.x) / d) * 6, z: at.z + ((m.z - at.z) / d) * 6 };
}
assert.ok(Math.hypot(rim.x - at.x, rim.z - at.z) <= WAYMARK.ahead + 6, `following the marks reaches the Rim (ended ${Math.hypot(rim.x - at.x, rim.z - at.z).toFixed(1)} m off)`);
assert.ok(worst < 25, `each look under 25 ms (worst ${worst.toFixed(1)} ms)`);

// a new goal lays a new way, over a look or two
const meadow = { x: 150, z: -150 };
let lay = 0;
let layLooks = 0;
let m2 = meadow;
for (let i = 0; i < 6 && m2 === meadow; i++) {
  const t = performance.now();
  m2 = waymark(at.x, at.z, meadow, zone, world);
  lay = Math.max(lay, performance.now() - t);
  layLooks++;
}
assert.ok(m2 !== meadow, 'a waymark to the new goal');

// off the climb: the goal itself
const far = waymark(-60, 40, rim, zone, world);
assert.deepEqual(far, rim, 'off the climb the tracker points at the goal');
console.log(`# waymark: the ground read as he comes, ${reading} looks at most ${readWorst.toFixed(0)} ms each (the first warming up); up the Coiling Dragon in ${n} marks of 6 m, each look at most ${worst.toFixed(1)} ms; a new goal in ${layLooks} looks, at most ${lay.toFixed(1)} ms`);
