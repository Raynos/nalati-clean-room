// The feast's bolt, arcade (Jake's play, 2026-12-15: the riding quests "need to feel way easier, stickier, and
// arcadey"). Chapter 9's beat after the Host: every horse bolts, his with him, and he brings him round. The horse as
// game.ts holds him (src/play/game.ts, feast.bolting): at FEAST.pace, pulled back onto his own line at FEAST.pull,
// turned by the rein at the steed's own rate (as tests/arcade-ride-fixture.ts's BotHorse turns). The sloppy rider
// hauls the rein for the way back as he saw himself pointed a beat ago, and overshoots.
// Done when, at every seed: he brings him round well inside the time the bolt runs out on its own; and a rider who
// lets him run is not brought round (he runs out, the slow way).
// Run: node tests/arcade-feast.test.ts

import assert from 'node:assert/strict';
import { angleDelta, clamp, wrapAngle } from '../src/core/math.ts';
import { Emitter } from '../src/core/events.ts';
import type { DialogueLine, GameEvents } from '../src/game/contract.ts';
import { FEAST_QUEST } from '../src/game/data/quests-chapters.ts';
import { createLogic } from '../src/game/logic.ts';
import { FEAST, Feast, type FeastHost, type FeastRider } from '../src/play/feast.ts';
import { DT, LateEyes, SEEDS, done, sloppy, test } from './arcade-ride-fixture.ts';

class MemStorage {
  map = new Map<string, string>();
  getItem(k: string): string | null { return this.map.get(k) ?? null; }
  setItem(k: string, v: string): void { this.map.set(k, v); }
  removeItem(k: string): void { this.map.delete(k); }
}

class Host implements FeastHost {
  h = 21.5;
  hour(): number { return this.h; }
  setHour(h: number): void { this.h = h; }
  startMatch(): boolean { return true; }
  matchLive(): boolean { return false; }
  breakMatch(): void {}
  champion(): number | null { return null; }
  yieldChampion(): void {}
  say(_l: DialogueLine[]): void {}
  banner(): void {}
}

/** The bolt from its start: seconds to its end, and how it ended ('round' or 'spent'). */
function bolt(seed: number, hands: 'sloppy' | 'none'): { t: number; how: string } {
  const bus = new Emitter<GameEvents>();
  const L = createLogic(bus, { phase: () => 'night', playerPos: () => ({ x: 0, y: 0, z: 0 }), isMounted: () => true }, new MemStorage(), { seed: 5 });
  L.reset();
  for (let n = 0; n < 900 && L.progress(FEAST_QUEST)?.step !== 6; n++) L.debugStep();
  assert.equal(L.progress(FEAST_QUEST)?.step, 6, 'at the bolt');
  const f = new Feast(L, new Host());
  let how = '';
  f.onEvent = (e) => {
    if (e === 'round' || e === 'spent') how = e;
  };
  const me = sloppy(seed);
  const eyes = new LateEyes<number>(me.lag);
  const r: FeastRider = { x: -74, z: 60, yaw: 0, mounted: true };
  f.update(DT, r);
  assert.ok(f.bolting);
  r.yaw = f.boltYaw;
  let yawRate = 0;
  let t = DT;
  for (; t < 60 && !how; t += DT) {
    const seen = eyes.push(r.yaw);
    // the rein: he asks for the way back as he saw himself pointed (steed.drive's turn at the bolt's pace)
    if (hands === 'sloppy') {
      const off = angleDelta(seen, f.boltYaw + Math.PI);
      const want = r.yaw + off + me.wobble(t);
      const rate = 3.0 + (1.05 - 3.0) * clamp(FEAST.pace / 14.8, 0, 1);
      const turn = clamp(angleDelta(r.yaw, want) * 3.2, -rate, rate);
      yawRate += (turn - yawRate) * (1 - Math.exp(-9 * DT));
    } else yawRate = 0;
    r.yaw = wrapAngle(r.yaw + yawRate * DT);
    // game.ts: while he bolts he is pulled back onto his own line
    const back = angleDelta(r.yaw, f.boltYaw);
    r.yaw += Math.sign(back) * Math.min(Math.abs(back), DT * FEAST.pull);
    r.x += Math.sin(r.yaw) * FEAST.pace * DT;
    r.z += Math.cos(r.yaw) * FEAST.pace * DT;
    f.update(DT, r);
  }
  return { t, how };
}

test('the sloppy rider brings his bolting horse round inside 5 s at every seed', () => {
  const outs = SEEDS.map((seed) => {
    const o = bolt(seed, 'sloppy');
    console.log(`  seed ${seed}: ${o.how} at ${o.t.toFixed(1)} s (it runs out at ${FEAST.spent} s)`);
    return o;
  });
  for (const [i, o] of outs.entries()) {
    assert.equal(o.how, 'round', `seed ${SEEDS[i]}: ${o.how}`);
    assert.ok(o.t <= 5, `seed ${SEEDS[i]}: round at ${o.t.toFixed(1)} s`);
  }
});

test('let run, he is not brought round: he runs out at FEAST.spent', () => {
  const o = bolt(1, 'none');
  console.log(`  hands off: ${o.how} at ${o.t.toFixed(1)} s`);
  assert.equal(o.how, 'spent');
  assert.ok(Math.abs(o.t - FEAST.spent) < 0.5);
});

done('arcade feast');
