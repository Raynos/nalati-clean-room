// The dynamic resolution does not hunt (Jake, 2026-12-15: "When running the screen shakes or stutters"). Each change
// of the picture's resolution builds its targets anew, a hitch, and the picture sharpens or blurs. The REAL
// Engine.tuneResolution, its targets' building counted, fed the frames of a machine that holds 60 at full size
// except in busy stretches of a ride (two seconds in every ten), on a 120 Hz screen and a 60 Hz one.
// Run: node tests/res-pace.test.ts

import assert from 'node:assert/strict';

(globalThis as Record<string, unknown>).location = { search: '' };
const { Engine } = await import('../src/core/engine.ts');

let passed = 0;
function test(name: string, fn: () => void): void {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

/** ms a frame takes at a resolution, busy or not, shown on a screen of `hz` (a frame waits for the next refresh). */
function frameMs(scale: number, busy: boolean, hz: number): number {
  const work = busy ? 10 + 10 * scale ** 2 : 9 + 6 * scale ** 2;
  const tick = 1000 / hz;
  return Math.ceil(work / tick - 1e-9) * tick;
}

/** Ten minutes of play: how many times the resolution changed (in all, and in the last five minutes), and its lowest. */
function play(hz: number): { changes: number; lastHalf: number; low: number } {
  const e = Object.create(Engine.prototype) as Record<string, unknown>;
  // the fields as a new Engine has them (its constructor needs a WebGL context)
  Object.assign(e, { dynamicRes: true, renderScale: 1, frameMs: 16, slowFrames: 0, fastFor: 0, upWait: 4, sinceRes: 1e9, lastUp: false, fps: 60 });
  let changes = 0, lastHalf = 0, t = 0, low = 1;
  e.buildTargets = (): void => {
    changes++;
    if (t > 300) lastHalf++;
  };
  while (t < 600) {
    const busy = t % 10 < 2;
    const dt = frameMs(e.renderScale as number, busy, hz) / 1000;
    t += dt;
    (e as unknown as { tuneResolution(dt: number): void }).tuneResolution(dt);
    low = Math.min(low, e.renderScale as number);
  }
  return { changes, lastHalf, low };
}

test('a ride with busy stretches changes the resolution a few times, then holds it', () => {
  const seen: string[] = [];
  for (const hz of [120, 60]) {
    const r = play(hz);
    seen.push(`${hz} Hz: ${r.changes} changes in ten minutes, ${r.lastHalf} in the last five minutes, lowest ${r.low.toFixed(2)}`);
    // (counted by frames with no back-off it changed 181 times in ten minutes at 120 Hz and at 60, every 3 to 4 s to the end)
    assert.ok(r.changes <= 20, `${hz} Hz: ${r.changes} changes in ten minutes`);
    assert.ok(r.lastHalf <= 6, `${hz} Hz: ${r.lastHalf} changes in the last five minutes`);
  }
  console.log('# ' + seen.join('; '));
});

console.log(`# ${passed} passed`);
