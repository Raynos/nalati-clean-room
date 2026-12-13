// The run (order 7.4): the wild herd at its size runs on the Stampede call's front, turns with it, and settles
// when the call is over; the camera's herd and the dust read the horses at a run near the rider.
// Run: node tests/herd-run.test.ts

import assert from 'node:assert/strict';
import { Herd, type HerdWorld } from '../src/game/ai/herd.ts';
import { CALL } from '../src/play/calls.ts';
import { HerdRun, RUN } from '../src/play/herd-run.ts';
import { HALF, getZone } from '../src/world/layout.ts';

const zone = getZone();
const DT = 1 / 30;
const results: string[] = [];

function world(): HerdWorld {
  return {
    time: 0,
    heightAt: (x, z) => zone.heightAt(x, z),
    blocked: (x, z) => Math.abs(x) > HALF - 1 || Math.abs(z) > HALF - 1 || zone.waterDepthAt(x, z) > 0.6 || zone.slopeAt(x, z) > 0.7,
    player: { x: 0, z: 0, speed: 0, mounted: true, concealed: false },
    wolves: new Float32Array(16),
    wolfCount: 0,
  };
}

/** the call's front as src/play/calls.ts steps it, with a turn from `turnAt` s if given */
function ride(o: { turnAt?: number; secs: number }) {
  const S = CALL.stampede;
  const h = new Herd(RUN.size + 1, { seed: 1234 });
  h.remove(0);
  const run = new HerdRun(h);
  const w = world();
  const f = { x: S.from.x, z: S.from.z, heading: Math.atan2(S.brink.z - S.from.z, S.brink.x - S.from.x) };
  let awayT = 0;
  let puffs = 0, maxRun = 0, framed = 0, minGap = Infinity;
  const cam = { x: 0, z: 0, r: 0 };
  // the herd grazes first, as the game has it before a call goes up
  for (let t = 0; t < 20; t += DT) {
    w.time += DT;
    h.update(DT, w);
  }
  for (let t = 0; t < o.secs; t += DT) {
    const sp = S.slow + (S.fast - S.slow) * Math.min(1, t / S.ramp);
    // turned: the rider turns it as the call does, and the call is won when it has headed away for `turnedFor` s
    const away = Math.abs(Math.atan2(Math.sin(Math.atan2(S.brink.z - f.z, S.brink.x - f.x) - f.heading), Math.cos(Math.atan2(S.brink.z - f.z, S.brink.x - f.x) - f.heading))) > Math.PI * 0.6;
    if (o.turnAt !== undefined && t > o.turnAt) {
      if (!away) f.heading -= S.turnRate * DT;
      else if ((awayT += DT) >= S.turnedFor) break;
    }
    f.x += Math.cos(f.heading) * sp * DT;
    f.z += Math.sin(f.heading) * sp * DT;
    // the rider rides with the front, on its brink side
    w.player.x = f.x + 12;
    w.player.z = f.z;
    run.update(DT, w.player, f, () => puffs++);
    w.time += DT;
    h.update(DT, w);
    maxRun = Math.max(maxRun, run.running);
    if (run.frame(cam)) framed++;
    if (t > 15) minGap = Math.min(minGap, Math.hypot(h.cx - f.x, h.cz - f.z));
    if (Math.hypot(f.x - S.brink.x, f.z - S.brink.z) < S.overR) break;
  }
  const gap = Math.hypot(h.cx - f.x, h.cz - f.z);
  const brink = Math.hypot(h.cx - S.brink.x, h.cz - S.brink.z);
  // the call ends: it settles
  run.update(DT, w.player, null, null);
  let settled = 0;
  for (let t = 0; t < 90; t += DT) {
    w.time += DT;
    h.update(DT, w);
    run.update(DT, w.player, null, null);
    if (run.running === 0) {
      settled = t;
      break;
    }
  }
  return { h, f, gap, minGap, maxRun, framed: framed * DT, puffs, settled, brink };
}

{
  const r = ride({ secs: 60 });
  assert.ok(r.maxRun >= RUN.size * 0.8, `most of the herd runs with the front (${r.maxRun} of ${RUN.size})`);
  assert.ok(r.gap < 45, `the herd is at the front when it reaches the brink (${r.gap.toFixed(0)} m)`);
  assert.ok(r.framed > 10, `the camera opens on the running herd (${r.framed.toFixed(0)} s)`);
  assert.ok(r.puffs > 1000, `the running herd kicks up dust (${r.puffs} puffs)`);
  assert.ok(r.settled > 0, 'it settles once the call is over');
  results.push(`ok - the wild herd (${RUN.size}) runs on the Stampede call's front to the brink: ${r.maxRun} at a run, the herd ${r.gap.toFixed(0)} m from the front there; camera on it ${r.framed.toFixed(0)} s, ${r.puffs} puffs of dust; settled ${r.settled.toFixed(0)} s after`);
}

{
  const straight = ride({ secs: 60 });
  const turned = ride({ turnAt: 12, secs: 40 });
  assert.ok(turned.brink > straight.brink + 20, `a turned front turns the herd from the brink (${turned.brink.toFixed(0)} m from it, against ${straight.brink.toFixed(0)})`);
  results.push(`ok - a rider who turns the front turns the herd: ${turned.brink.toFixed(0)} m from the brink when turned, ${straight.brink.toFixed(0)} m when not`);
}

for (const r of results) console.log(r);
console.log(`${results.length} passed`);
