// The races and the courier ride, arcade (Jake's play, 2026-12-15: the riding quests "need to feel way easier,
// stickier, and arcadey"). The sloppy rider of tests/arcade-ride-fixture.ts: he gallops the whole way with no
// thought for his horse's wind or the corners, steers at the middle of the gate he saw a beat ago (so he runs on
// past each one before he turns for the next), with a wobble on the rein.
// Done when, at every seed and on every route: he finishes with a medal, and in a race he beats the valley's
// riders; and a rider who sits on the line wins nothing.
// Run: node tests/arcade-races.test.ts

import assert from 'node:assert/strict';
import { angleDelta } from '../src/core/math.ts';
import type { Medal } from '../src/game/contract.ts';
import { RACE_ROUTES } from '../src/play/riding.ts';
import type { FinishResult } from '../src/play/riding-types.ts';
import type { SaveState } from '../src/game/logic.ts';
import { BotHorse, DT, HORSE_STATE, LateEyes, SEEDS, done, rig, sloppy, test } from './arcade-ride-fixture.ts';

const COURIER_STATE = (): Partial<SaveState> => ({
  flags: ['unlock:horse'],
  completions: { mq_arrival: 1, mq_wolves: 1, mq_horse: 1, mq_bow: 1 },
  quests: { mq_courier: { id: 'mq_courier', step: 1, counts: [0], done: false } },
  tracked: 'mq_courier',
});

interface Run { result: FinishResult | null; aborts: string[]; missed: number; rivals: number[] }

function ride(id: string, seed: number, hands: 'sloppy' | 'none'): Run {
  const r = rig(id === 'courier_lotus' ? COURIER_STATE() : HORSE_STATE(), seed);
  const route = RACE_ROUTES[id];
  const me = sloppy(seed);
  const eyes = new LateEyes<{ idx: number; x: number; z: number; yaw: number }>(me.lag);
  const bot = new BotHorse();
  bot.place(route.start.x + 3, route.start.z, 0);
  r.rd.update(DT, bot.rider());
  assert.ok(r.rd.start(id), `${id} starts`);
  bot.place(r.host.placed!.x, r.host.placed!.z, r.host.placed!.yaw);
  const views = [...r.rd.rivals];
  for (let k = 0; k < 400 / DT && r.rd.race && !r.host.finishes.length; k++) {
    const race = r.rd.race;
    bot.frozen = r.host.frozen;
    const seen = eyes.push({ idx: race.index, x: bot.x, z: bot.z, yaw: bot.yaw });
    if (hands === 'none' || race.state !== 'run') bot.drive(DT, bot.yaw, false, 0);
    else {
      // the turn he asks now is the one he saw was wanted a beat ago: he turns on past the line, and back
      const c = route.cps[Math.min(seen.idx, route.cps.length - 1)];
      const off = angleDelta(seen.yaw, Math.atan2(c.x - seen.x, c.z - seen.z));
      bot.drive(DT, bot.yaw + off + me.wobble(k * DT), true);
    }
    r.rd.update(DT, bot.rider());
  }
  return { result: r.host.finishes[0] ?? null, aborts: r.host.aborts, missed: r.host.missed, rivals: views.map((v) => v.time ?? Infinity) };
}

const RANK: Record<Medal, number> = { none: 0, bronze: 1, silver: 2, gold: 3 };

for (const id of ['race_valley', 'race_dragon', 'race_sky', 'courier_lotus']) {
  test(`${id}: the sloppy rider finishes with a medal${id === 'courier_lotus' ? '' : ' and in first place'} at every seed`, () => {
    const runs = SEEDS.map((seed) => {
      const o = ride(id, seed, 'sloppy');
      const res = o.result;
      console.log(`  seed ${seed}: ${res ? `${res.score.toFixed(1)} s, ${res.medal}, place ${res.place}` : 'no finish (' + o.aborts.join(',') + ')'}, "missed" ${o.missed}`);
      return o;
    });
    for (const [i, o] of runs.entries()) {
      assert.ok(o.result, `seed ${SEEDS[i]} finished (aborts ${o.aborts.join(',')})`);
      assert.ok(RANK[o.result!.medal] >= 1, `seed ${SEEDS[i]}: ${o.result!.medal} in ${o.result!.score} s`);
      if (id !== 'courier_lotus') assert.equal(o.result!.place, 1, `seed ${SEEDS[i]}: place ${o.result!.place}`);
    }
  });
}

test('a rider who sits on the start line wins nothing', () => {
  for (const id of ['race_valley', 'courier_lotus']) {
    const o = ride(id, 1, 'none');
    console.log(`  ${id}: ${o.result ? o.result.medal : 'no finish (' + o.aborts.join(',') + ')'}`);
    assert.equal(o.result, null);
    assert.deepEqual(o.aborts, ['time']);
  }
});

done('arcade races');
