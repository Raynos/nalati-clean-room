// The whole content bundle, as one object the facade exposes as `logic.data`.

import { ACTIVITIES, KOKPAR_RANKS } from './activities.ts';
import { ENEMIES } from './enemies.ts';
import { ITEMS } from './items.ts';
import { NPCS } from './npcs.ts';
import { HAPPENINGS, MAIN_ORDER, QUESTS } from './quests.ts';
import { SKILLS } from './skills.ts';
import { SPAWNS } from './spawns.ts';

export const DATA = {
  items: ITEMS,
  skills: SKILLS,
  enemies: ENEMIES,
  spawns: SPAWNS,
  npcs: NPCS,
  quests: QUESTS,
  mainOrder: MAIN_ORDER,
  happenings: HAPPENINGS,
  activities: ACTIVITIES,
  kokparRanks: KOKPAR_RANKS,
};

export type GameData = typeof DATA;
