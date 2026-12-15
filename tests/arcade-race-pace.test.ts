// The races and the Lotus Ride at one pace (2026-12-15 finish: "a trotter rides at a trot"). The sloppy rider of
// tests/arcade-ride-fixture.ts (a beat late at each gate, a wobble on the rein), held to a canter or to a trot the
// whole way. The side quest First Baiga asks a medal of any rank in the Valley Sprint, and kokpar's debut a rank:
// done when, at every seed and on every route, the canterer and the trotter finish within the race's time and with
// a medal. (A rider who sits on the line wins nothing: tests/arcade-races.test.ts.)
// Run: node tests/arcade-race-pace.test.ts (ARCADE=0 for the medals without their assist)

import assert from 'node:assert/strict';
import { angleDelta } from '../src/core/math.ts';
import { ARCADE } from '../src/game/pressure.ts';
import type { SaveState } from '../src/game/logic.ts';
import { RACE_ROUTES } from '../src/play/riding.ts';
import type { FinishResult } from '../src/play/riding-types.ts';
import { BotHorse, DT, HORSE_STATE, LateEyes, SEEDS, done, rig, sloppy, test } from './arcade-ride-fixture.ts';

declare const process: { env: Record<string, string | undefined> };
if (process.env.ARCADE === '0') ARCADE.on = false;

const COURIER_STATE = (): Partial<SaveState> => ({
  flags: ['unlock:horse'],
  completions: { mq_arrival: 1, mq_wolves: 1, mq_horse: 1, mq_bow: 1 },
  quests: { mq_courier: { id: 'mq_courier', step: 1, counts: [0], done: false } },
  tracked: 'mq_courier',
});

function ride(id: string, seed: number, cap: number): { result: FinishResult | null; aborts: string[] } {
  const r = rig(id === 'courier_lotus' ? COURIER_STATE() : HORSE_STATE(), seed);
  const route = RACE_ROUTES[id];
  const me = sloppy(seed);
  const eyes = new LateEyes<{ idx: number; x: number; z: number; yaw: number }>(me.lag);
  const bot = new BotHorse();
  bot.place(route.start.x + 3, route.start.z, 0);
  r.rd.update(DT, bot.rider());
  assert.ok(r.rd.start(id), `${id} starts`);
  bot.place(r.host.placed!.x, r.host.placed!.z, r.host.placed!.yaw);
  for (let k = 0; k < 400 / DT && r.rd.race && !r.host.finishes.length; k++) {
    const race = r.rd.race;
    bot.frozen = r.host.frozen;
    const seen = eyes.push({ idx: race.index, x: bot.x, z: bot.z, yaw: bot.yaw });
    if (race.state !== 'run') bot.drive(DT, bot.yaw, false, 0);
    else {
      const c = route.cps[Math.min(seen.idx, route.cps.length - 1)];
      const off = angleDelta(seen.yaw, Math.atan2(c.x - seen.x, c.z - seen.z));
      bot.drive(DT, bot.yaw + off + me.wobble(k * DT), false, cap);
    }
    r.rd.update(DT, bot.rider());
  }
  return { result: r.host.finishes[0] ?? null, aborts: r.host.aborts };
}

for (const [who, cap] of [['canterer', 8.6], ['trotter', 4.4]] as const) {
  for (const id of ['race_valley', 'race_dragon', 'race_sky', 'courier_lotus']) {
    test(`${id}: the ${who} finishes with a medal at every seed`, () => {
      const runs = SEEDS.map((seed) => ride(id, seed, cap));
      const line = runs.map((o) => (o.result ? `${o.result.score.toFixed(0)} s ${o.result.medal}` : 'no finish (' + o.aborts.join(',') + ')')).join(', ');
      console.log(`  ${line}`);
      if (process.env.ARCADE === '0') return;
      for (const [i, o] of runs.entries()) {
        assert.ok(o.result, `seed ${SEEDS[i]} finished: ${line}`);
        assert.ok(o.result!.medal !== 'none', `seed ${SEEDS[i]}: a medal: ${line}`);
      }
    });
  }
}

done('arcade race pace');
