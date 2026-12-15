// The people's walks are laid a little a frame, never a long frame (Jake, 2026-12-15: "When running the screen shakes
// or stutters"). 20 s into play the game lays the thirteen people's walks with a millisecond a frame (game.ts,
// layWalks(open, 1)), but the budget was looked at only between walks, and one walk is an A* over hundreds of ground
// tests: in the running page (headless Chrome at 60) ten frames in a row took 30 to 130 ms as he ran east from the
// camp. Here the REAL layWalks over the real ground, at a millisecond a call: no call runs long, and the walks it lays
// are the walks laid whole.
// Run: node tests/lay-walks-pace.test.ts

import assert from 'node:assert/strict';
import { PEOPLE_DAYS, layWalks, walkTo, wayTo } from '../src/play/people-days.ts';
import { isOpen } from '../src/play/safe-ground.ts';
import { buildWorld, done, test } from './world-fixture.ts';

const W = await buildWorld('high');
let tests = 0;
const open = (x: number, z: number): boolean => {
  tests++;
  return isOpen(W.surface, x, z);
};

// (the first ground test builds the physics' tree, 35 ms, as the game's own first frames do long before 20 s in)
open(0, 0);

test('a millisecond a call: no call runs past a few milliseconds, and every walk is laid as it is laid whole', () => {
  let calls = 0, worst = 0, done = false;
  while (!done && calls < 100000) {
    const t0 = performance.now();
    done = layWalks(open, 1);
    worst = Math.max(worst, performance.now() - t0);
    calls++;
  }
  assert.ok(done, `laid in ${calls} calls`);
  // (a call may finish the ground test it began, and its A* over the tests already made, past the millisecond)
  assert.ok(worst < 15, `the longest call took ${worst.toFixed(1)} ms`);
  let legs = 0;
  for (const id of Object.keys(PEOPLE_DAYS)) {
    const L = PEOPLE_DAYS[id].legs;
    for (let i = 0; i < L.length; i++) {
      const a = L[(i - 1 + L.length) % L.length].at, b = L[i].at;
      if (Math.hypot(a.x - b.x, a.z - b.z) < 0.01) continue;
      assert.deepEqual(wayTo(id, i).pts, walkTo(a, b, open).pts, `${id}:${i} laid as a whole walk lays it`);
      legs++;
    }
  }
  console.log(`# ${legs} walks laid in ${calls} calls, the longest ${worst.toFixed(1)} ms, ${tests} ground tests`);
});

done();
