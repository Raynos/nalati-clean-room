// Kokpar, arcade (Jake's play, 2026-12-15: the riding quests "need to feel way easier, stickier, and arcadey").
// The sloppy rider of tests/arcade-ride-fixture.ts: he gallops at the goat where he saw it a beat ago and presses for
// it when he sees the prompt, late; with it he gallops straight for his kazan, no swerve, and braces when he sees
// the prompt, late; in a tug he takes hold late and holds; a rival with it he rides at, and takes hold of it, or
// shoulders it loose when he sees the prompt, late.
// Done when, at every seed and against both teams: he wins the match, with a rank, by two goals or more; the rivals
// score some; his mean stays clearly under the strong bot's (riding.test, 13); and a rider who sits his horse scores
// nothing.
// Run: node tests/arcade-kokpar.test.ts

import assert from 'node:assert/strict';
import { angleDelta } from '../src/core/math.ts';
import { KOKPAR_FIELD } from '../src/play/riding.ts';
import type { FinishResult } from '../src/play/riding-types.ts';
import { BotHorse, DT, HORSE_STATE, LateEyes, SEEDS, done, input, resetInput, rig, sloppy, test } from './arcade-ride-fixture.ts';

interface Seen { x: number; z: number; yaw: number; tx: number; tz: number; canGrab: boolean; canShoulder: boolean; brace: boolean; tug: boolean; near: boolean }
interface Match { score: number; rivals: number; result: FinishResult | null; lost: number; aborts: string[] }

function play(id: string, seed: number, hands: 'sloppy' | 'none'): Match {
  const r = rig(HORSE_STATE(id !== 'kokpar'), seed);
  const me = sloppy(seed);
  const eyes = new LateEyes<Seen>(me.lag);
  const bot = new BotHorse();
  bot.place(KOKPAR_FIELD.x + (id === 'kokpar' ? -10 : 10), KOKPAR_FIELD.z - 2, 0);
  r.rd.update(DT, bot.rider());
  assert.ok(r.rd.start(id), `${id} starts`);
  bot.place(r.host.placed!.x, r.host.placed!.z, r.host.placed!.yaw);
  for (let k = 0; k < 130 / DT; k++) {
    const kp = r.rd.kokpar;
    if (!kp || kp.state === 'done') break;
    bot.frozen = r.host.frozen;
    resetInput();
    // where he rides: the goat, his kazan with it, or the rival who has it
    let tx = kp.carcass.x;
    let tz = kp.carcass.z;
    if (kp.carrier === 'player') {
      tx = kp.goal.x;
      tz = kp.goal.z;
    } else if (kp.state === 'reset') {
      tx = KOKPAR_FIELD.x - 6;
      tz = KOKPAR_FIELD.z;
    }
    const near = typeof kp.carrier === 'number' && Math.hypot(kp.rivals[kp.carrier].x - bot.x, kp.rivals[kp.carrier].z - bot.z) < 3;
    const seen = eyes.push({ x: bot.x, z: bot.z, yaw: bot.yaw, tx, tz, canGrab: kp.canGrab, canShoulder: kp.canShoulder, brace: kp.brace, tug: !!kp.tug, near });
    if (hands === 'none' || kp.state === 'countdown') {
      bot.drive(DT, bot.yaw, false, 0);
    } else {
      if (seen.tug || seen.near) input.pull = 1;
      if (seen.canShoulder) input.hold = (k & 15) < 8;
      if (seen.brace) input.hold = true;
      // the prompt seen, the press made: the game takes it only if the goat is in reach now (game.ts)
      if (seen.canGrab && kp.canGrab) r.rd.grab();
      const off = angleDelta(seen.yaw, Math.atan2(seen.tx - seen.x, seen.tz - seen.z));
      bot.drive(DT, bot.yaw + off + me.wobble(k * DT), true, kp.speedCap);
    }
    r.rd.update(DT, bot.rider(), input);
  }
  resetInput();
  return {
    score: r.host.finishes[0]?.score ?? -1, rivals: r.rd.kokpar?.rivalScore ?? -1, result: r.host.finishes[0] ?? null,
    lost: r.host.cues.filter((c) => c === 'lost').length, aborts: r.host.aborts,
  };
}

for (const id of ['kokpar', 'kokpar_naiman']) {
  test(`${id}: the sloppy rider wins the match with a rank at every seed`, () => {
    const ms = SEEDS.map((seed) => {
      const m = play(id, seed, 'sloppy');
      console.log(`  seed ${seed}: ${m.score} to ${m.rivals} (${m.result?.medal ?? 'no result ' + m.aborts.join(',')}), goat lost ${m.lost}`);
      return m;
    });
    for (const [i, m] of ms.entries()) {
      assert.ok(m.result, `seed ${SEEDS[i]} finished`);
      assert.ok(m.score > m.rivals, `seed ${SEEDS[i]}: ${m.score} to ${m.rivals}`);
      assert.ok(m.result!.medal !== 'none', `seed ${SEEDS[i]}: no rank with ${m.score}`);
      assert.ok(m.score - m.rivals >= 2, `seed ${SEEDS[i]}: wins by a few, ${m.score} to ${m.rivals}`);
    }
    // a match, not a walkover: the rivals score some; and skill still earns, the sloppy rider's mean stays clearly
    // under the strong bot's of tests/riding.test.ts (13)
    const rivals = ms.reduce((s, m) => s + m.rivals, 0);
    const mean = ms.reduce((s, m) => s + m.score, 0) / ms.length;
    console.log(`  mean ${mean.toFixed(1)}, rivals ${rivals} over ${ms.length} matches`);
    assert.ok(rivals >= ms.length, `the rivals score some: ${rivals}`);
    assert.ok(mean <= 11.5, `the sloppy rider scores clearly under the strong bot: mean ${mean.toFixed(1)}`);
  });
}

test('a rider who sits his horse scores nothing', () => {
  for (const id of ['kokpar', 'kokpar_naiman']) {
    const m = play(id, 1, 'none');
    console.log(`  ${id}: ${m.score} to ${m.rivals} (${m.result?.medal})`);
    assert.equal(m.score, 0);
    assert.equal(m.result!.medal, 'none');
    assert.ok(m.rivals >= 2, 'the rivals score when nobody stops them');
  }
});

done('arcade kokpar');
