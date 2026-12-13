// All quests: main story, side quests, bounties and happenings.

import type { QuestDef } from '../contract.ts';
import { MAIN_QUESTS } from './quests-main.ts';
import { BOUNTIES, HAPPENING_QUESTS, SIDE_QUESTS, SIDE_STORIES } from './quests-side.ts';
import { JOBS } from './jobs.ts';
import { CHAIN_INSERTS, CHAPTER_7, CHAPTER_9, CHAPTER_11, CHAPTER_13, CHAPTER_14 } from './quests-chapters.ts';

export { HAPPENINGS } from './quests-side.ts';
export type { HappeningDef } from './quests-side.ts';

/** The main chain: V1's chapters with V2's new ones put in, each after the chapter it follows. */
const CHAIN: QuestDef[] = [...MAIN_QUESTS];
/** The chapters new to V2 that CHAIN_INSERTS puts in (in chain order). */
const INSERTED: QuestDef[] = [CHAPTER_7, CHAPTER_9, CHAPTER_11, CHAPTER_13, CHAPTER_14];
for (const ins of CHAIN_INSERTS) CHAIN.splice(CHAIN.findIndex((q) => q.id === ins.after) + 1, 0, INSERTED.find((q) => q.id === ins.quest)!);

export const MAIN_ORDER: string[] = CHAIN.map((q) => q.id);

export const QUESTS: Record<string, QuestDef> = Object.fromEntries(
  [...CHAIN, ...SIDE_QUESTS, ...SIDE_STORIES, ...BOUNTIES, ...JOBS, ...HAPPENING_QUESTS].map((q) => [q.id, q]),
);
