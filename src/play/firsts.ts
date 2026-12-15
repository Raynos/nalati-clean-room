// His firsts (V2-PLAN 3, "What he learns"): no bond meter and no horse levels; he changes at seven firsts, each in a
// chapter, and each changes how he behaves for good. Each is a flag (`first:<id>`), set by its chapter's step, so it
// is in the save as every flag is. The journal says them in a herder's words. Pure: the tests run it under node.
//
// Chapter 5's first (order 6.2): he takes water and the steep path. Until then he is green at both: in water over
// half his knee, or on ground steeper than GREEN.grade, he picks his way at a trot however he is asked. On the Lotus
// Ride, up the valley and through its stream, he learns it (mq_courier's ride sets first:water), and after that he
// takes both at the pace he is asked for.

import type { Logic } from '../game/logic.ts';

export interface First {
  id: string;
  /** the chapter's quest that gives it */
  quest: string;
  /** the step of that quest whose end sets it */
  step: number;
  /** the journal's words */
  words: string;
}

export const FIRSTS: readonly First[] = [
  { id: 'whistle', quest: 'mq_horse', step: 4, words: 'He comes to the whistle now.' },
  { id: 'reins', quest: 'mq_bow', step: 2, words: 'He holds his line with the reins dropped.' },
  { id: 'water', quest: 'mq_courier', step: 1, words: 'He takes water now, and the steep path.' },
  { id: 'night', quest: 'ch7_mares', step: 1, words: 'He runs in the dark now. He went after the mares at a gallop with no moon.' },
  // order 5.10a: the three that change his mind (horse-mind.ts Learned)
  { id: 'dead', quest: 'mq_riders', step: 2, words: 'He stands when the dead ride past. He stood on the ridge while the Host went by.' },
  // chapter 12 (order 7.7): on the move down, in the storm
  { id: 'thunder', quest: 'mq_storm', step: 1, words: 'He no longer shies at thunder. He brought the camp down through the storm.' },
  // chapter 14, The Empty Meadow (order 8.2): at the mound's door he stops, looks at the herd, and comes back
  { id: 'herd', quest: 'ch14_meadow', step: 3, words: 'He chose you over the herd. It ran for the mound, and he stayed.' },
];

/** Whether he has learned a first: its flag, or (a save from before the flag) his chapter past that step. */
export function learned(L: Logic, id: string): boolean {
  if (L.hasFlag('first:' + id)) return true;
  const f = FIRSTS.find((x) => x.id === id);
  if (!f) return false;
  if (L.completions(f.quest) > 0) return true;
  const p = L.progress(f.quest);
  return !!p && !p.done && p.step > f.step;
}

/** Green at water and the steep path (before chapter 5's first). */
export const GREEN = {
  /** water deeper than this, m (half the knee of RIDE_WATER), he picks his way through */
  water: 0.25,
  /** ground rising or falling more than this over the run (about 17 degrees) he picks his way over */
  grade: 0.3,
  /**
   * the gait he goes there, at most (arcade, V2-FINISH 6: at a walk a sloppy rider crawled, and a new player is
   * green through chapters 1 to 4; over the Künes off the ford 20.5 s grown to 52.5 s, the Snow Lotus mouth 11.4 s
   * to 40.5 s. At a trot it still tells: the gallop through water and up the bank is what chapter 5 gives him)
   */
  gait: 'trot' as 'walk' | 'trot',
};

/** Whether a green horse picks his way here, at GREEN.gait: water over GREEN.water, or ground steeper than GREEN.grade. */
export function picksHisWay(green: boolean, wade: number, grade: number): boolean {
  return green && (wade > GREEN.water || Math.abs(grade) > GREEN.grade);
}
