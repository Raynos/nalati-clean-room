// The board's everyday jobs (order 5.7; V2-PLAN 6, "The summer goes on"). The board in the camp deals three
// jobs each day of the clock from one pool: these, and the bounties of quests-side.ts. A bounty is put up for
// riders near its level; an everyday job is work the camp always has, so it is put up at any level once its
// chapter is reached. Every job comes again on a later day; none is put up twice in one day.

import type { QuestDef } from '../contract.ts';

const job = (
  id: string, title: string, level: number, requires: string, summary: string,
  obj: QuestDef['steps'][number]['objectives'][number], text: string, marker: string | undefined, xp: number, tenge: number,
  items?: Array<{ item: string; count?: number }>,
): QuestDef => ({
  id, title, kind: 'bounty', level, summary, requires: [requires], repeatable: true,
  steps: [{ text, objectives: [obj], marker }],
  reward: { xp, tenge, items },
});

export const JOBS: QuestDef[] = [
  // from the first day in the camp
  job('job_pelts', 'Pelts for the Smith', 1, 'mq_arrival', 'The smith is lining coats for the high pasture. Three wolf pelts, and he pays in coin.',
    { type: 'collect', item: 'wolf_pelt', count: 3, text: 'Wolf pelts' }, 'Bring three wolf pelts', 'wolf_meadows', 120, 30),
  job('job_fangs', 'Teeth for Luck', 1, 'mq_arrival', 'The children want wolf teeth on a string. Their mothers will pay for three.',
    { type: 'collect', item: 'wolf_fang', count: 3, text: 'Wolf fangs' }, 'Bring three wolf fangs', 'wolf_meadows', 90, 20, [{ item: 'baursak', count: 2 }]),
  job('job_word_bridge', 'Word to the Bridge', 1, 'mq_arrival', 'A herder at the bridge is waiting to hear whether the camp moves this week. Take him word.',
    { type: 'reach', poi: 'bridge', text: 'At the bridge' }, 'Carry word to the bridge', 'bridge', 80, 15),
  job('job_lone_tree', 'A Ribbon at the Lone Tree', 1, 'mq_arrival', 'Saule asks that a ribbon be tied at the Lone Tree for a cousin\'s wedding.',
    { type: 'reach', poi: 'lone_tree', text: 'At the Lone Tree' }, 'Ride out to the Lone Tree', 'lone_tree', 80, 15, [{ item: 'kumis' }]),
  // once the rider has a horse
  job('job_count_herd', 'Count the Herd', 3, 'mq_horse', 'The Horse-Master wants the wild herd counted on the Running Ground before the mares foal.',
    { type: 'reach', poi: 'herd_range', mounted: true, text: 'The herd counted' }, 'Ride the Running Ground', 'herd_range', 160, 25),
  job('job_boar_hides', 'Hides for Shields', 4, 'mq_horse', 'Two boar hides from the shallows, scraped or not. The smith will scrape them.',
    { type: 'collect', item: 'boar_hide', count: 2, text: 'Boar hides' }, 'Bring two boar hides', 'poplar_grove', 200, 40),
  // V1's side quest Tusks for the Smith, folded into the pool (5.4a)
  job('job_tusks', 'Tusks for Handles', 4, 'mq_horse', 'Boar tusk makes the best knife handles. The smith pays for two, yellow or not.',
    { type: 'collect', item: 'boar_tusk', count: 2, text: 'Boar tusks' }, 'Bring two boar tusks', 'reed_marsh', 220, 45),
  job('job_race_valley', 'Ride for the Camp', 3, 'mq_horse', 'The camp wants to see a rider of its own on the Valley Sprint today. Any medal.',
    { type: 'activity', activity: 'race_valley', medal: 'bronze', text: 'Ride the Valley Sprint' }, 'Ride the Valley Sprint', 'race_valley', 150, 30),
  job('job_silver', 'Earrings Back', 5, 'mq_horse', 'Raiders took a bride\'s silver on the Kings Road. Bring back three pieces of it.',
    { type: 'collect', item: 'stolen_silver', count: 3, text: 'Stolen silver' }, 'Take back three pieces of stolen silver', 'crossroads', 260, 50),
  // once the rider has a bow
  job('job_butts', 'Arrows at the Butts', 3, 'mq_bow', 'The hunter wants the young riders\' eyes kept sharp. Ten arrows in the butts.',
    { type: 'hit_target', count: 10, text: 'Butts hit' }, 'Put ten arrows in the butts', 'camp', 120, 20),
  job('job_kokpar', 'A Place on the Field', 4, 'mq_bow', 'The kokpar riders are a man short. Take his place on the field today.',
    { type: 'activity', activity: 'kokpar', medal: 'bronze', text: 'Play a match of kokpar' }, 'Play kokpar for the camp', 'kokpar_field', 180, 35),
  // once the stones have woken
  job('job_shards', 'Shards for the Shaman', 10, 'mq_stones', 'The shaman burns balbal shards to keep the rest asleep. Three of them.',
    { type: 'collect', item: 'stone_shard', count: 3, text: 'Balbal shards' }, 'Bring three balbal shards', 'kurgan_field', 610, 60),
  job('job_arrowheads', 'Old Bronze', 10, 'mq_stones', 'A trader buys the mound robbers\' old arrowheads off whoever takes them back.',
    { type: 'collect', item: 'arrowhead', count: 4, text: 'Bronze arrowheads' }, 'Bring four bronze arrowheads', 'great_mound', 540, 70),
];

/** The everyday jobs' ids: put up at any level (bountyBoard). */
export const EVERYDAY = new Set(JOBS.map((q) => q.id));
