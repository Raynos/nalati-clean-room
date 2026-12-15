// Breaking the stallion, arcade (Jake's play, 2026-12-15: the riding quests "need to feel way easier, stickier, and
// arcadey"). The sloppy rider of tests/arcade-ride-fixture.ts: on foot he sprints straight at the nearest of the three,
// presses for the leap when he sees the prompt (late), and on the bronc ride he leans hard against whichever way he
// saw himself tip a beat ago, and against the buck's arrow when he sees it, late, gripping a big buck too long.
// Done when, at every seed: he is on a stallion inside 30 s, breaks him inside 60 s of play, thrown at most once;
// and a rider who leaps on and presses nothing is never broken in.
// Run: node tests/arcade-stallion.test.ts

import assert from 'node:assert/strict';
import { clamp } from '../src/core/math.ts';
import type { SaveState } from '../src/game/logic.ts';
import { BotFoot, DT, LateEyes, type Rig, SEEDS, done, input, resetInput, rig, sloppy, test } from './arcade-ride-fixture.ts';

const TAME_STATE = (): Partial<SaveState> => ({
  completions: { mq_arrival: 1, mq_wolves: 1 },
  quests: { mq_horse: { id: 'mq_horse', step: 2, counts: [0], done: false } },
  tracked: 'mq_horse',
});

interface Seen { x: number; z: number; canLeap: boolean; balance: number; buckT: number; buckDir: number; bigBuck: boolean }

interface Out { leapAt: number; tamedAt: number; throws: number; leaps: number; bolts: number }

/**
 * Play mq_horse's tame step for `secs` of game time. `hands`: 'sloppy' rides the bronc as above; 'none' leaps on
 * the same way and then presses nothing.
 */
function play(seed: number, hands: 'sloppy' | 'none', secs: number): Out {
  const r: Rig = rig(TAME_STATE(), seed);
  const me = sloppy(seed);
  const eyes = new LateEyes<Seen>(me.lag);
  const foot = new BotFoot();
  foot.x = 150;
  foot.z = -100;
  const out: Out = { leapAt: -1, tamedAt: -1, throws: 0, leaps: 0, bolts: 0 };
  let holdT = 0;
  let wasBolt = false;
  for (let k = 0; k < secs / DT; k++) {
    const t = k * DT;
    const rd = r.rd;
    const s = rd.stallion;
    const seen = eyes.push({ x: s.x, z: s.z, canLeap: rd.canLeap, balance: rd.balance, buckT: rd.buckT, buckDir: rd.buckDir, bigBuck: rd.bigBuck });
    resetInput();
    if (rd.phase === 'riding') {
      if (hands === 'sloppy') {
        // bang-bang against the tip he saw, and against the arrow he saw
        if (Math.abs(seen.balance) > 0.2) input.lean = -Math.sign(seen.balance);
        if (seen.buckT < 0.35) input.lean = -seen.buckDir;
        if (seen.bigBuck && seen.buckT < 0.5) holdT = 1.0;
        holdT = Math.max(0, holdT - DT);
        input.hold = holdT > 0;
        input.lean = clamp(input.lean + me.wobble(t), -1, 1);
      }
      r.rd.update(DT, foot.rider(), input);
    } else {
      // on foot: sprint straight at where he saw the nearest stallion
      if (rd.phase === 'approach' || rd.phase === 'thrown') foot.move(DT, seen.x, seen.z, 7.8);
      rd.update(DT, foot.rider(), input);
      // the prompt seen, the press made: the game takes it only if the leap is offered now (game.ts)
      if (seen.canLeap && rd.canLeap && rd.interact()) {
        out.leaps++;
        if (out.leapAt < 0) out.leapAt = t;
      }
    }
    const bolt = rd.stallion.state === 'bolt' && rd.phase === 'approach';
    if (bolt && !wasBolt) out.bolts++;
    wasBolt = bolt;
    if (r.host.tamed) {
      out.tamedAt = t;
      break;
    }
  }
  out.throws = r.host.thrown.length;
  resetInput();
  return out;
}

test('the sloppy rider is on a stallion inside 30 s and breaks him inside 60 s, thrown at most once, at every seed', () => {
  const outs = SEEDS.map((seed) => {
    const o = play(seed, 'sloppy', 180);
    console.log(`  seed ${seed}: on at ${o.leapAt.toFixed(1)} s (${o.bolts} bolts), broken at ${o.tamedAt.toFixed(1)} s, thrown ${o.throws}`);
    return o;
  });
  for (const [i, seed] of SEEDS.entries()) {
    const o = outs[i];
    assert.ok(o.leapAt >= 0 && o.leapAt <= 30, `seed ${seed}: on at ${o.leapAt.toFixed(1)} s`);
    assert.ok(o.tamedAt >= 0 && o.tamedAt <= 60, `seed ${seed}: broken at ${o.tamedAt.toFixed(1)} s`);
    assert.ok(o.throws <= 1, `seed ${seed}: thrown ${o.throws} times`);
  }
});

test('a rider who leaps on and presses nothing is not broken in', () => {
  for (const seed of SEEDS.slice(0, 3)) {
    const o = play(seed, 'none', 120);
    console.log(`  seed ${seed}: hands off, on ${o.leaps} times, thrown ${o.throws}, broken ${o.tamedAt >= 0 ? 'at ' + o.tamedAt.toFixed(1) + ' s' : 'never'}`);
    assert.ok(o.leaps >= 1, 'he got on');
    assert.equal(o.tamedAt, -1, `seed ${seed}: hands off broke him`);
    assert.ok(o.throws >= 1, 'hands off he is thrown');
  }
});

done('arcade stallion');
