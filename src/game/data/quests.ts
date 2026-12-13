// All quests: main story, side quests, bounties and happenings.

import type { QuestDef } from '../contract.ts';
import { MAIN_QUESTS } from './quests-main.ts';
import { BOUNTIES, HAPPENING_QUESTS, SIDE_QUESTS } from './quests-side.ts';
import { JOBS } from './jobs.ts';
import { CHAPTERS_ROUGH } from './quests-chapters.ts';

export { HAPPENINGS } from './quests-side.ts';
export type { HappeningDef } from './quests-side.ts';

export const MAIN_ORDER: string[] = MAIN_QUESTS.map((q) => q.id);

export const QUESTS: Record<string, QuestDef> = Object.fromEntries(
  [...MAIN_QUESTS, ...SIDE_QUESTS, ...BOUNTIES, ...JOBS, ...HAPPENING_QUESTS, ...CHAPTERS_ROUGH].map((q) => [q.id, q]),
);
