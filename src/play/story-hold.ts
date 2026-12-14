// The story holds the valley's calls (8.10 Gate 4: "Wolves at the flock! Hear the horn?" was said while the rider
// chased Altyn Khan across the Field at sunrise). While a story beat is on, no call or raid of the valley goes up on
// its own (skylife.ts Happenings): the Khan's waking, his chase and his fall; the barrow from the moment its door is
// open to the Guardian's fall; the ride onto Tengri's Table; and any step whose task is to bring down a boss. A call
// already up runs out as it would have. The board stays the rider's own: he may still take a call there.
// Pure: no three.js. Reads the quests' progress and their data.

import type { QuestDef } from '../game/contract.ts';
import type { Logic } from '../game/logic.ts';

/** Story beats by quest: the steps (inclusive range) during which no call goes up. */
export const STORY_HOLDS: Record<string, { from: number; to: number; why: string }> = {
  // the barrow: the hall, the ossuary, the chasm and the Guardian (step 0 is the ride out to the door: the valley's own)
  mq_barrow: { from: 1, to: 4, why: 'under the mounds' },
  // the gold door, the chamber, the chase across the Field and his fall at sunrise; the ride home is the valley's again
  mq_khan: { from: 0, to: 3, why: 'the Sleeper in Gold' },
  // out onto the Table and the Walker's passes
  mq_storm: { from: 3, to: 4, why: 'the Storm Walker on the Table' },
};

/** A step that sends him against a boss (the data's tier), whatever quest it is in. */
function bossStep(logic: Logic, q: QuestDef, step: number): boolean {
  const s = q.steps[step];
  if (!s) return false;
  for (const o of s.objectives) {
    if (o.type !== 'kill') continue;
    if (o.tier === 'boss') return true;
    if (o.enemy && logic.data.enemies[o.enemy]?.tier === 'boss') return true;
  }
  return false;
}

/** The beat that holds the valley's calls now ('' none): why, for the tests and the debug line. */
export function storyHold(logic: Logic): string {
  for (const pr of logic.active()) {
    if (pr.done) continue;
    const q = logic.data.quests[pr.id];
    if (!q || q.kind === 'happening') continue;
    const h = STORY_HOLDS[pr.id];
    if (h && pr.step >= h.from && pr.step <= h.to) return h.why;
    if (bossStep(logic, q, pr.step)) return `a fight with a boss (${pr.id})`;
  }
  return '';
}
