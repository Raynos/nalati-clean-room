// The ten riders (order 5.1; V2-PLAN 6, "Other riders").
//
// - Over one day of the clock each of the ten is found where his day says: away at his camp in the night, in by
//   his road, at the board, at his work, on the Valley Sprint in his race, sitting at the fire in the evening,
//   and out by his road again; and he never jumps.
// - The game lays their days over open ground a frame at a time, and they end where they would laid at once.
// - The ways they ride keep to open ground: never through a yurt, a rock or a tree, never up a face too steep,
//   never into water past a horse's wading.
// - At a call one within reach takes the flank the player is not on, crosses when the player does, and rides
//   back into his day when it is over. No one answers a call out of reach.
// - Each of the four gestures is answered, by the rider tapped or the one nearest in front.
// - The ten can be told apart: no two wear the same body in the same cloth, and each differs from every other
//   in his coat or his horse's by a colour that reads at 20 m.
// Run: node tests/valley-riders.test.ts

import assert from 'node:assert/strict';
import { GESTURES, RIDERS } from '../src/game/data/riders.ts';
import { RACE_ROUTES } from '../src/play/riding.ts';
import { BOARD, CAMPFIRE } from '../src/play/placements.ts';
import { isOpen } from '../src/play/safe-ground.ts';
import { openAt } from '../src/play/safe-ground.ts';
import { ANSWER_S, CALL, type Doing, HOUR_S, ValleyRiders, WATERING } from '../src/play/valley-riders.ts';
import { buildWorld, done, test } from './world-fixture.ts';

const W = await buildWorld('high');
const open = (x: number, z: number): boolean => Math.abs(x) > 248 || Math.abs(z) > 248 || isOpen(W.surface, x, z);
const t0 = performance.now();
new ValleyRiders(open);
console.log(`  their days laid on open ground in ${(performance.now() - t0).toFixed(0)} ms`);
const END: Record<string, [number, number]> = { south: [0, 300], north: [0, -300], east: [300, 0], west: [-300, 0] };
const distToLine = (x: number, z: number, pts: Array<{ x: number; z: number }>): number => {
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / l2));
    best = Math.min(best, Math.hypot(a.x + dx * t - x, a.z + dz * t - z));
  }
  return best;
};
const raceLine = [RACE_ROUTES.race_valley.start, ...RACE_ROUTES.race_valley.cps];

test('over one day of the clock each of the ten is where his day says, and never jumps', () => {
  const V = new ValleyRiders(open);
  const dt = 0.5;
  const seen = RIDERS.map(() => new Map<Doing, number>());
  const first = RIDERS.map(() => null as null | [number, number]);
  const last = RIDERS.map(() => null as null | [number, number]);
  const prev = RIDERS.map(() => null as null | { x: number; z: number; hx: number; hz: number; mounted: boolean });
  const wrong: string[] = [];
  for (let t = 0; t <= 24 * HOUR_S; t += dt) {
    const hour = (4 + t / HOUR_S) % 24;
    V.update(dt, hour, 0, 0);
    V.now.forEach((n, i) => {
      const r = n.def;
      const p = prev[i];
      if (n.present && p) {
        // he moves no faster than a racing horse, and steps no more than a metre and a half getting down or up; his
        // horse never jumps
        const most = 12 * dt + 0.05;
        if (Math.hypot(n.x - p.x, n.z - p.z) > (n.mounted === p.mounted ? most : most + 1.6)) wrong.push(`${r.id} jumped ${Math.hypot(n.x - p.x, n.z - p.z).toFixed(1)} m at ${hour.toFixed(2)} (${n.doing})`);
        if (Math.hypot(n.hx - p.hx, n.hz - p.hz) > most) wrong.push(`${r.id}'s horse jumped at ${hour.toFixed(2)}`);
      }
      prev[i] = n.present ? { x: n.x, z: n.z, hx: n.hx, hz: n.hz, mounted: n.mounted } : null;
      if (!n.present) return;
      if (!first[i]) first[i] = [n.x, n.z];
      last[i] = [n.x, n.z];
      seen[i].set(n.doing, (seen[i].get(n.doing) ?? 0) + 1);
      const at = (what: string, ok: boolean): void => {
        if (!ok) wrong.push(`${r.id} ${what} at ${hour.toFixed(2)}: (${n.x.toFixed(1)}, ${n.z.toFixed(1)})`);
      };
      if (n.doing === 'board') at('not at the board', Math.hypot(n.x - BOARD.x, n.z - BOARD.z) < 4.5 && !n.mounted);
      if (n.doing === 'work') at('not at his work', Math.hypot(n.x - r.work.x, n.z - r.work.z) < 17 && n.mounted);
      if (n.doing === 'race') at('off the Valley Sprint', distToLine(n.x, n.z, raceLine) < 9 && n.mounted);
      if (n.doing === 'fire') at('not sitting at the fire', Math.hypot(n.x - CAMPFIRE.x, n.z - CAMPFIRE.z) < 4 && n.pose === 'sit');
      if (n.doing === 'water') at('not at the water', Math.hypot(n.x - WATERING.x, n.z - WATERING.z) < 1 && n.pose === 'drink');
    });
  }
  assert.deepEqual(wrong.slice(0, 12), []);
  RIDERS.forEach((r, i) => {
    const want: Doing[] = ['come', 'board', 'work', 'to-fire', 'fire', 'go'];
    if (r.race !== null) want.push('to-race', 'start', 'race');
    if (r.id === 'erzhan') want.push('water');
    for (const d of want) assert.ok((seen[i].get(d) ?? 0) > 0, `${r.id} was never seen ${d}`);
    // in by his road and out by it
    const [ex, ez] = END[r.road];
    assert.ok(Math.hypot(first[i]![0] - ex, first[i]![1] - ez) < 8, `${r.id} came in at ${first[i]}, not at the end of his road`);
    assert.ok(Math.hypot(last[i]![0] - ex, last[i]![1] - ez) < 8, `${r.id} left at ${last[i]}, not by his road`);
    console.log(`  ${r.name.padEnd(9)} ${[...seen[i].entries()].map(([d, n]) => `${d} ${(n * dt / 60).toFixed(1)}m`).join(', ')}`);
  });
  // in the night they are home; at noon every one is in the valley; at 21:00 all ten sit at the fire
  const at = (h: number): ValleyRiders => {
    const v = new ValleyRiders(open);
    v.update(0, h, 0, 0);
    return v;
  };
  assert.equal(at(2).now.filter((n) => n.present).length, 0);
  assert.equal(at(12.5).now.filter((n) => n.present).length, 10);
  assert.deepEqual(at(21).now.filter((n) => n.doing !== 'fire').map((n) => n.def.id), []);
  assert.equal(at(11.2).now.filter((n) => n.doing === 'race').length, RIDERS.filter((r) => r.race === 0).length);
  assert.equal(at(15.2).now.filter((n) => n.doing === 'race').length, RIDERS.filter((r) => r.race === 1).length);
});

test('the ways they ride keep to open ground (a post\'s edge grazed now and then)', () => {
  const V = new ValleyRiders(open);
  const why = new Map<string, number>();
  const bad: string[] = [];
  let grazed = 0, looked = 0;
  V.days.forEach((legs, i) => {
    for (const leg of legs) {
      if (leg.doing === 'away') continue;
      const hs: number[] = [];
      const step = leg.path ? 2 / leg.pace / HOUR_S : (leg.h1 - leg.h0) / 40;
      for (let h = leg.h0; h < leg.h1; h += Math.max(step, 1e-4)) hs.push(h);
      for (const h of hs) {
        const n = V.plan(i, h, { ...V.now[i] });
        looked++;
        for (const [x, z, who] of [[n.x, n.z, 'he'], [n.hx, n.hz, 'his horse']] as Array<[number, number, string]>) {
          if (Math.abs(x) > 248 || Math.abs(z) > 248) continue;
          const o = openAt(W.surface, x, z);
          if (o.why === 'open') continue;
          // a graze: open ground within half a metre (the edge of a post the line between two open points skims)
          if ([0, 1, 2, 3, 4, 5, 6, 7].some((k) => open(x + Math.sin(k * 0.785) * 0.5, z + Math.cos(k * 0.785) * 0.5))) {
            grazed++;
            continue;
          }
          const k = `${RIDERS[i].id} ${leg.doing} ${who} ${o.why}`;
          why.set(k, (why.get(k) ?? 0) + 1);
          if (why.get(k) === 1) bad.push(`${k} at (${x.toFixed(1)}, ${z.toFixed(1)}) ${h.toFixed(2)}h`);
        }
      }
    }
  });
  assert.deepEqual(bad, []);
  console.log(`  ${looked} places looked at, ${grazed} grazing a post or a rope`);
  assert.ok(grazed < looked * 0.002);
});

test('the game lays their days over open ground a few milliseconds a frame, and takes each up unseen', () => {
  const whole = new ValleyRiders(open);
  const V = new ValleyRiders();
  let frames = 0, worst = 0;
  // a rider is unseen far off: here, everyone, every other frame (so a day waits for its rider now and then)
  for (; frames < 2000; frames++) {
    const t0 = performance.now();
    const done = V.lay(open, 3, () => frames % 2 === 0);
    worst = Math.max(worst, performance.now() - t0);
    if (done) break;
  }
  assert.ok(frames < 2000, 'their days were never all laid');
  for (let i = 0; i < RIDERS.length; i++) {
    for (const h of [6, 9.5, 11.2, 15.3, 21]) {
      const a = whole.plan(i, h, { ...whole.now[i] }), b = V.plan(i, h, { ...V.now[i] });
      assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 1e-6, `${RIDERS[i].id} at ${h}: laid a frame at a time, he is not where he is laid at once`);
    }
  }
  console.log(`  laid in ${frames + 1} frames, the longest ${worst.toFixed(1)} ms`);
  assert.ok(worst < 12, 'a frame held up laying their days');
});

test('at a call one within reach takes the flank the player is not on, and rides back into his day', () => {
  const V = new ValleyRiders(open);
  const hour = 9.5;
  V.update(0, hour, 0, 0);
  // wolves at the flock by the corral, the flock going east; the player rides on its south side
  const frame = { x: 70, z: 108, ax: 1, az: 0 };
  let px = 70, pz = 122;
  const who = V.call('hap_wolf_raid', () => frame);
  assert.ok(who, 'no one came');
  const r = V.onCall!;
  const near = V.now.filter((n) => n.present && n !== r).map((n) => Math.hypot(n.x - 70, n.z - 108));
  assert.ok(Math.hypot(r.x - 70, r.z - 108) <= Math.min(...near), 'it was not the nearest who came');
  const side = (x: number, z: number): number => Math.sign(frame.ax * (z - frame.z) - frame.az * (x - frame.x));
  const run = (s: number): void => {
    for (let t = 0; t < s; t += 0.1) V.update(0.1, hour + t / HOUR_S, px, pz);
  };
  run(40);
  assert.equal(r.doing, 'call');
  assert.ok(Math.abs(Math.hypot(r.x - frame.x, r.z - frame.z) - CALL.flank) < 2.5, `${r.def.id} is not out on the flank: (${r.x.toFixed(1)}, ${r.z.toFixed(1)})`);
  assert.equal(side(r.x, r.z), -side(px, pz), `${r.def.id} is on the player's flank`);
  // he holds it while the flock moves on
  for (let t = 0; t < 20; t += 0.1) {
    frame.x += 2 * 0.1;
    V.update(0.1, hour, px, pz);
  }
  assert.equal(side(r.x, r.z), -side(px, pz));
  assert.ok(Math.abs(r.x - frame.x) < 6, 'he did not keep up with the flock');
  // the player crosses over: so does he
  pz = 94;
  run(25);
  assert.equal(side(r.x, r.z), -side(px, pz), 'he did not cross when the player did');
  // it is over: he rides back into his day
  V.endCall('hap_wolf_raid');
  let back = -1;
  for (let t = 0; t < 120; t += 0.1) {
    V.update(0.1, hour + 0.6 + t / HOUR_S, px, pz);
    const doing: string = r.doing;
    if (doing !== 'back' && doing !== 'call') {
      back = t;
      break;
    }
  }
  assert.ok(back >= 0, `${r.def.id} never rode back into his day`);
  console.log(`  ${r.def.name} took the flank; back in his day after ${back.toFixed(1)} s`);
  // a call no one can reach: at night they are all home
  const night = new ValleyRiders();
  night.update(0, 2, 0, 0);
  assert.equal(night.call('hap_storm_front', () => ({ x: 186, z: -128, ax: 0, az: 1 })), null);
  // nor one past the reach
  const far = new ValleyRiders();
  far.update(0, 9.5, 0, 0);
  assert.equal(far.call('x', () => ({ x: 240, z: 240, ax: 1, az: 0 }), 20), null);
});

test('each of the four gestures is answered', () => {
  const V = new ValleyRiders(open);
  V.update(0, 21, 0, 0);
  // at the fire, facing it from the north side
  for (const g of GESTURES) {
    const n = V.gesture(g, CAMPFIRE.x, CAMPFIRE.z - 6, 0);
    assert.ok(n, `no one answered ${g}`);
    assert.equal(n!.answer!.kind, g);
    assert.equal(n!.answer!.line, n!.def.says[g]);
    assert.ok(n!.answer!.line.length > 1 && n!.answer!.line.length <= 44, `${n!.def.id}'s ${g} line is too long for his tag`);
  }
  const tapped = V.gesture('whip', 0, 0, 0, 'mukhtar');
  assert.equal(tapped?.def.id, 'mukhtar');
  V.update(ANSWER_S + 0.1, 21, 0, 0);
  assert.equal(V.now.find((n) => n.def.id === 'mukhtar')!.answer, null);
  // no one is near the crossroads at night
  const night = new ValleyRiders();
  night.update(0, 2, 0, 0);
  assert.equal(night.gesture('greet', 0, 0, 0), null);
  for (const r of RIDERS) for (const g of GESTURES) assert.ok(r.says[g].length <= 44, `${r.id}: ${g}`);
});

test('the ten can be told apart', () => {
  const wears = new Set(RIDERS.map((r) => `${r.body.file}/${r.body.cloth ?? ''}`));
  assert.equal(wears.size, RIDERS.length, 'two wear the same body in the same cloth');
  assert.equal(new Set(RIDERS.map((r) => r.horse.name)).size, RIDERS.length);
  // colour difference as the eye has it: CIE Lab, delta E (76); 20 is two colours no one mistakes across a field
  const lab = (c: number): [number, number, number] => {
    const lin = (v: number): number => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    const [r, g, b] = [(c >> 16) & 255, (c >> 8) & 255, c & 255].map(lin);
    const f = (t: number): number => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    const X = f((r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047), Y = f(r * 0.2126 + g * 0.7152 + b * 0.0722), Z = f((r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883);
    return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)];
  };
  const dE = (a: number, b: number): number => Math.hypot(...lab(a).map((v, k) => v - lab(b)[k]) as [number, number, number]);
  for (let i = 0; i < RIDERS.length; i++) for (let j = i + 1; j < RIDERS.length; j++) {
    const a = RIDERS[i], b = RIDERS[j];
    const d = Math.max(dE(a.look.coat, b.look.coat), dE(a.horse.coat, b.horse.coat), a.look.hat === b.look.hat ? 0 : 99);
    assert.ok(d > 20, `${a.id} and ${b.id} are too alike (${d.toFixed(0)})`);
  }
});

done();
