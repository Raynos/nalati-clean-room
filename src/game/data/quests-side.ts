// Side quests from the camp, the bounty board, and happenings.

import type { QuestDef, TimePhase } from '../contract.ts';

export const SIDE_QUESTS: QuestDef[] = [
  {
    id: 'sq_lambs', title: 'Five Lost Lambs', kind: 'side', level: 2, giver: 'shepherd', requires: ['mq_arrival'],
    summary: 'Wolves scattered Marat\'s flock. Find five lambs bleating in the grass and carry them home.',
    intro: [
      { who: 'shepherd', text: 'The wolves scattered the flock at dawn. Five lambs are out there somewhere, bleating under the grass.' },
      { who: 'shepherd', text: 'Pick them up and carry them back. Gently. They will kick, and they will not thank you.' },
    ],
    steps: [
      // no count on the screen (5.4a): the horse hears them, the snatch takes them up, and the riders say where one bleats
      { text: 'Find the lost lambs bleating in the grass', objectives: [{ type: 'pickup', kind: 'lamb', count: 5, text: 'Lambs bleating in the grass', untold: true }] },
      {
        text: 'Bring the lambs back to Marat at the corral', objectives: [{ type: 'talk', npc: 'shepherd' }], marker: 'corral',
        outro: [{ who: 'shepherd', text: 'One, two... five. And not a tooth mark on them. Come to my yurt for supper any night you like.' }],
      },
    ],
    reward: { xp: 200, tenge: 25, items: [{ item: 'kurt', count: 3 }, { item: 'hat_kalpak' }] },
  },
  {
    id: 'sq_pelts', title: 'Pelts for Winter', kind: 'side', level: 2, giver: 'healer', requires: ['mq_arrival'],
    summary: 'Apa Gulzhan wants wolf pelts to line the children\'s winter coats.',
    intro: [
      { who: 'healer', text: 'Summer is when you think about winter. I need wolf pelts to line the children\'s coats.' },
      { who: 'healer', text: 'Five good pelts. The wolves will not miss them, and the children will thank you in January.' },
    ],
    steps: [
      { text: 'Gather five wolf pelts', objectives: [{ type: 'collect', item: 'wolf_pelt', count: 5, text: 'Wolf pelts' }], marker: 'wolf_meadows' },
      {
        text: 'Bring the pelts to Apa Gulzhan', objectives: [{ type: 'talk', npc: 'healer' }], marker: 'healer_yurt',
        outro: [
          { who: 'healer', text: 'Good thick fur. My grandmother sewed this tumar. Wear it, and do not ever open it.' },
        ],
      },
    ],
    reward: { xp: 200, tenge: 20, items: [{ item: 'charm_tumar' }, { item: 'kumis_old', count: 2 }] },
  },
  {
    id: 'sq_ribbons', title: 'Ribbons on the Wind', kind: 'side', level: 3, giver: 'child_aruzhan', requires: ['mq_arrival'],
    summary: 'The wind tore nine wish-ribbons off the ribbon pole. Find them and tie them back.',
    intro: [
      { who: 'child_aruzhan', text: 'The wind took the wishes off the ribbon pole! Nine of them. They are all over the valley now.' },
      { who: 'child_aruzhan', text: 'If a wish is lost, Tengri cannot read it. Please find them. One of them is mine.' },
    ],
    steps: [
      { text: 'Find the nine wish-ribbons the wind carried off', objectives: [{ type: 'pickup', kind: 'ribbon', count: 9, text: 'Ribbons found' }] },
      {
        text: 'Tie the ribbons back on the Ribbon Pole', objectives: [{ type: 'interact', target: 'ribbon_pole', text: 'Ribbons tied' }], marker: 'ribbon_pole',
        outro: [{ who: 'child_aruzhan', text: 'All nine! The blue one is mine. No, I will not tell you the wish. Then it will not come true.' }],
      },
    ],
    reward: { xp: 350, tenge: 40, items: [{ item: 'honey', count: 2 }, { item: 'baursak', count: 3 }] },
  },
  {
    id: 'sq_tusks', title: 'Tusks for the Smith', kind: 'side', level: 4, giver: 'smith', requires: ['mq_wolves'],
    summary: 'Temirkhan will make you an axe if you bring him boar tusks from the marsh or the poplar shallows.',
    intro: [
      { who: 'smith', text: 'Boar tusk makes the best knife handles, and the marsh is full of boars with opinions.' },
      { who: 'smith', text: 'Bring me four tusks from Heron Marsh or the Poplar Shallows and I will put an axe in your hands.' },
    ],
    steps: [
      { text: 'Collect four boar tusks', objectives: [{ type: 'collect', item: 'boar_tusk', count: 4, text: 'Boar tusks' }], marker: 'reed_marsh' },
      {
        text: 'Bring the tusks to Temirkhan', objectives: [{ type: 'talk', npc: 'smith' }], marker: 'smith',
        outro: [{ who: 'smith', text: 'Four, and yellow as old butter. As promised, an aybalta. Lean into it and it does the rest.' }],
      },
    ],
    reward: { xp: 300, tenge: 30, items: [{ item: 'axe_bronze' }] },
  },
  {
    id: 'sq_grey_mother', title: 'The Grey Mother', kind: 'side', level: 4, giver: 'shepherd', requires: ['mq_wolves'],
    summary: 'The wolf packs answer to an old she-wolf denning in the far west of the meadows.',
    intro: [
      { who: 'shepherd', text: 'The wolves have a mother. Big, grey as ash, older than my dogs. She leads them to the flock.' },
      { who: 'shepherd', text: 'Her den is in the far west of the meadows. As long as she lives, the pack will keep coming.' },
    ],
    steps: [
      { text: 'Slay the Grey Mother at her den', objectives: [{ type: 'kill', enemy: 'grey_mother', count: 1 }], marker: 'wolf_den' },
      {
        text: 'Tell Marat the Grey Mother is dead', objectives: [{ type: 'talk', npc: 'shepherd' }], marker: 'corral',
        outro: [{ who: 'shepherd', text: 'She is dead? Then the pack will scatter and squabble all summer. Good. Let them squabble.' }],
      },
    ],
    reward: { xp: 450, tenge: 80, items: [{ item: 'kumis_old', count: 2 }] },
  },
  {
    id: 'sq_race', title: 'First Baiga', kind: 'side', level: 4, giver: 'race_steward', requires: ['mq_horse'],
    summary: 'Ride the Valley Sprint and win a medal, any medal, to be counted among the riders of Aq Bulaq.',
    intro: [
      { who: 'race_steward', text: 'A new rider with a new horse! The Valley Sprint, then: cairn to camp and back.' },
      { who: 'race_steward', text: 'Bronze, silver or gold, the herders will drink to any of them. Do not fall off at the bridge.' },
    ],
    steps: [
      {
        text: 'Win a medal in the Valley Sprint', objectives: [{ type: 'activity', activity: 'race_valley', medal: 'bronze', text: 'Medal won' }], marker: 'race_valley',
        outro: [{ who: 'race_steward', text: 'Not bad! Not good, but not bad. Come back when he has learned to listen to you.' }],
      },
    ],
    reward: { xp: 200, tenge: 40, items: [{ item: 'kazy', count: 2 }] },
  },
  {
    id: 'sq_kokpar', title: 'Kokpar Debut', kind: 'side', level: 5, giver: 'kokpar_master', requires: ['mq_horse'],
    summary: 'Carry the goat to the kazan twice in one match to earn the rank of Jigit.',
    intro: [
      { who: 'kokpar_master', text: 'You have a horse and two arms. That is all kokpar asks. The rest you will learn by losing.' },
      { who: 'kokpar_master', text: 'Carry the goat to the kazan twice in one match and I will call you Jigit.' },
    ],
    steps: [
      {
        text: 'Earn the rank of Jigit at the Kokpar Field', objectives: [{ type: 'activity', activity: 'kokpar', medal: 'bronze', text: 'Rank of Jigit' }],
        marker: 'kokpar_field',
        outro: [{ who: 'kokpar_master', text: 'Jigit! Somebody find this one a better whip. And some cold water for those ribs.' }],
      },
    ],
    reward: { xp: 300, tenge: 60, items: [{ item: 'kumis', count: 3 }] },
  },
  {
    id: 'sq_petroglyphs', title: 'What the Rocks Remember', kind: 'side', level: 5, giver: 'bard', requires: ['mq_horse'],
    summary: 'Saule wants rubbings of seven ancient petroglyph stones scattered across the zone.',
    intro: [
      { who: 'bard', text: 'Long before us, someone pecked pictures into the rocks of this valley: deer, riders, sun-headed men.' },
      { who: 'bard', text: 'Seven stones, from the river to the crags. Bring me rubbings and I will find the song in them.' },
    ],
    steps: [
      { text: 'Find and copy seven petroglyph stones', objectives: [{ type: 'pickup', kind: 'petroglyph', count: 7, text: 'Petroglyphs copied' }] },
      {
        text: 'Bring the rubbings to Saule', objectives: [{ type: 'talk', npc: 'bard' }], marker: 'campfire',
        outro: [
          { who: 'bard', text: 'A sun-headed man. A deer with an eagle\'s beak. And here, a king in a mound with forty riders around him.' },
          { who: 'bard', text: 'They knew. Thousands of years ago they already knew he would not stay asleep.' },
        ],
      },
    ],
    reward: { xp: 900, tenge: 60, items: [{ item: 'jav_iron' }, { item: 'beshbarmak' }] },
  },
  {
    id: 'sq_caches', title: 'The Raiders\' Hoards', kind: 'side', level: 6, giver: 'trader', requires: ['mq_horse'],
    summary: 'Raiders have hidden twelve hoards of stolen goods in cairns and hollows all over the zone.',
    intro: [
      { who: 'trader', text: 'The raiders hide what they steal in cairns and hollows all over the valley. Twelve hoards, by my count.' },
      { who: 'trader', text: 'Find them. Keep what you like. The rest I will return to its owners, for a very small fee.' },
    ],
    steps: [
      { text: 'Find the twelve raider hoards hidden around the zone', objectives: [{ type: 'pickup', kind: 'cache', count: 12, text: 'Hoards found' }] },
      {
        text: 'Tell Dauren where the hoards were', objectives: [{ type: 'talk', npc: 'trader' }], marker: 'ribbon_pole',
        outro: [
          { who: 'trader', text: 'Twelve! You have a nose for hoards. Perhaps you should be a trader. No? A pity.' },
          { who: 'trader', text: 'Take my best saddle blanket. It is wasted on my mule.' },
        ],
      },
    ],
    reward: { xp: 1850, tenge: 150, items: [{ item: 'blanket_stitched' }] },
  },
  {
    id: 'sq_lotus', title: 'Flower of the Snow', kind: 'side', level: 6, giver: 'healer', requires: ['mq_courier'],
    summary: 'The camp is plagued by dreams of a golden man. Snow lotus from the high valley is the cure.',
    intro: [
      { who: 'healer', text: 'The whole camp is dreaming the same dream: a gold man walking. Snow lotus is the cure.' },
      { who: 'healer', text: 'It grows only high in Snow Lotus Valley, near the snow. Bring me six flowers. Leave the small ones.' },
    ],
    steps: [
      { text: 'Pick six snow lotuses in the high valley', objectives: [{ type: 'pickup', kind: 'snow_lotus', count: 6, text: 'Snow lotus' }], marker: 'lotus_mouth' },
      {
        text: 'Bring the snow lotus to Apa Gulzhan', objectives: [{ type: 'talk', npc: 'healer' }], marker: 'healer_yurt',
        outro: [
          { who: 'healer', text: 'Six white lotuses. I will steep them tonight, and the children will sleep.' },
          { who: 'healer', text: 'Take a draught for yourself. Whoever climbs for the lotus drinks the first cup.' },
        ],
      },
    ],
    reward: { xp: 900, tenge: 60, items: [{ item: 'draught', count: 3 }, { item: 'kumis_old', count: 3 }] },
  },
  {
    id: 'sq_vistas', title: 'Where Tengri Looks Down', kind: 'side', level: 6, giver: 'eagle_hunter', requires: ['mq_eagle'],
    summary: 'Stand in the five high places of the zone, where the sky leans close.',
    intro: [
      { who: 'eagle_hunter', text: 'There are five places here where Tengri leans close and looks down. Stand in each of them.' },
      { who: 'eagle_hunter', text: 'The Golden Mound\'s crown, the Rim of the Sky, Eagle Rock, the Lake of the Sleeping Sky, the Cairn of Nine Tails.' },
    ],
    steps: [
      {
        text: 'Stand in the five high places',
        objectives: [
          { type: 'reach', poi: 'mound_crown' },
          { type: 'reach', poi: 'sky_rim' },
          { type: 'reach', poi: 'eagle_rock' },
          { type: 'reach', poi: 'glacier_lake' },
          { type: 'reach', poi: 'ridge_cairn' },
        ],
      },
      {
        text: 'Return to Old Bakyt', objectives: [{ type: 'talk', npc: 'eagle_hunter' }], marker: 'eagle_hut',
        outro: [
          { who: 'eagle_hunter', text: 'Now you have seen what she sees. Now you understand why she comes back to the glove.' },
          { who: 'eagle_hunter', text: 'Take this bow. Fletched with her own moulted feathers. Arrows from it know the way home.' },
        ],
      },
    ],
    reward: { xp: 1200, tenge: 80, items: [{ item: 'bow_eagle' }] },
  },
  {
    id: 'sq_feathers', title: 'Feathers for the Fletcher', kind: 'side', level: 7, giver: 'eagle_hunter', requires: ['mq_eagle'],
    summary: 'Old Bakyt needs five moulted flight feathers from the high rocks to fletch a berkutchi\'s arrows.',
    intro: [
      { who: 'eagle_hunter', text: 'The eagles moult on the crags in summer. A berkutchi\'s arrows should fly on eagle feathers.' },
      { who: 'eagle_hunter', text: 'Find five shed flight feathers on the high rocks. Aqqanat will show you where to look.' },
    ],
    steps: [
      { text: 'Find five eagle feathers on the high rocks', objectives: [{ type: 'pickup', kind: 'feather', count: 5, text: 'Feathers found' }] },
      {
        text: 'Bring the feathers to Old Bakyt', objectives: [{ type: 'talk', npc: 'eagle_hunter' }], marker: 'eagle_hut',
        outro: [{ who: 'eagle_hunter', text: 'Good feathers. I strung a birch bow to match them last winter. Take it. It sings when loosed.' }],
      },
    ],
    reward: { xp: 1000, tenge: 60, items: [{ item: 'bow_birch' }] },
  },
  {
    id: 'sq_ak_bars', title: 'The White Leopard', kind: 'side', level: 8, giver: 'eagle_hunter', requires: ['mq_eagle'],
    summary: 'Ak Bars, the White Leopard of Lotus Ledge, has begun hunting people.',
    intro: [
      { who: 'eagle_hunter', text: 'On Lotus Ledge lives Ak Bars, the White Leopard. She has taken three of my eagles\' chicks in ten years.' },
      { who: 'eagle_hunter', text: 'I do not hate her. She is only hungry and very good at it. But this summer she is hunting people.' },
    ],
    steps: [
      { text: 'Hunt Ak Bars on Lotus Ledge', objectives: [{ type: 'kill', enemy: 'ak_bars', count: 1 }], marker: 'lotus_ledge' },
      {
        text: 'Tell Old Bakyt the White Leopard is gone', objectives: [{ type: 'talk', npc: 'eagle_hunter' }], marker: 'eagle_hut',
        outro: [{ who: 'eagle_hunter', text: 'Ak Bars... Wear her pelt with respect. She was queen of those rocks before either of us was born.' }],
      },
    ],
    reward: { xp: 1300, tenge: 120, items: [{ item: 'honey', count: 2 }] },
  },
];

// ------------------------------------------------------------ the side stories (V2-PLAN 6, "Two side stories")

/**
 * Side stories V2 tells beside the main line, out of V1's threads. The Leopard and the Snow (order 8.6): V1's two
 * quests on the crags, Flower of the Snow and The White Leopard, as one climb on foot to the snow line (src/play/snow.ts;
 * the climb is data/climbs.ts's Snow Crag).
 */
export const SIDE_STORIES: QuestDef[] = [
  {
    id: 'sq_snow', title: 'The Leopard and the Snow', kind: 'side', level: 10, giver: 'healer', requires: ['mq_eagle'],
    summary: 'The snow lotus grows at the snow line, on the crag behind Lotus Ledge, and Ak Bars hunts on the ledge.',
    intro: [
      { who: 'healer', text: 'The whole camp dreams the same dream: a gold man walking. The snow lotus is the cure.' },
      { who: 'healer', text: 'The best of it grows at the snow line, on the crown of the Snow Crag behind Lotus Ledge.' },
      { who: 'healer', text: 'Old Bakyt says Ak Bars, the White Leopard, hunts on that ledge this summer, and she hunts people.' },
      { who: 'healer', text: 'Go up the goat track on foot. Mind her. Bring me one flower from the top, and tell me what you saw.' },
    ],
    steps: [
      { text: 'Up the goat track to Lotus Ledge, on foot', objectives: [{ type: 'reach', poi: 'lotus_ledge' }], marker: 'lotus_ledge' },
      { text: 'Meet Ak Bars, the White Leopard, on Lotus Ledge', objectives: [{ type: 'kill', enemy: 'ak_bars', count: 1 }], marker: 'lotus_ledge' },
      { text: 'Climb the Snow Crag by its marked ledges to the snow line', objectives: [{ type: 'flag', flag: 'climb:snow', text: 'Up the Snow Crag' }], marker: 'lotus_ledge' },
      { text: 'Pick the snow lotus on the crown of the crag', objectives: [{ type: 'flag', flag: 'snow:lotus', text: 'Snow lotus' }], marker: 'lotus_ledge' },
      {
        text: 'Bring the snow lotus to Apa Gulzhan', objectives: [{ type: 'talk', npc: 'healer' }], marker: 'healer_yurt',
        outro: [
          { who: 'healer', text: 'One flower from the snow line. I will steep it tonight, and the children will sleep.' },
          { who: 'healer', text: 'And Ak Bars? Then Bakyt\'s chicks are safe. Wear her pelt with respect. She was queen of those rocks.' },
          { who: 'healer', text: 'You saw the whole valley from up there. Whoever climbs for the lotus drinks the first cup.' },
        ],
      },
    ],
    reward: { xp: 2900, tenge: 180, items: [{ item: 'draught', count: 3 }, { item: 'kumis_old', count: 3 }, { item: 'honey', count: 2 }] },
  },
];

// ------------------------------------------------------------ what became of each (order 5.4a)

/**
 * V1's thirteen side quests on V2's systems (V2-BUILD 5.4a; the inventory's lines; DECISIONS 0.4a's herder's test:
 * each becomes valley work a rider already does, with no count to fill).
 * - kept: told as it was, its count off the screen; done, the valley keeps its result for a day (`side:<id>`, logic
 *   keep), the chat talks of it, and `holds` keeps those calls from going up while it is kept
 * - board / race / kokpar / find / gathering: no longer offered; `ref` is what took its place (a job of jobs.ts, an
 *   activity, a kind of find in placements.ts, taken by anyone, not counted for a quest)
 * - story: no longer offered; told in a side story of its own, `ref` (SIDE_STORIES), that takes it in with another
 * - later: offered as V1 had it until the order in `ref` builds what takes its place
 */
export interface SideFate {
  fate: 'kept' | 'board' | 'race' | 'kokpar' | 'find' | 'gathering' | 'story' | 'later';
  /** what took its place, in words */
  into: string;
  /** its id: a job, an activity, a kind of find, a side story's quest, or the order still to build it */
  ref: string;
  /** kept: what the valley keeps for a day when it is done */
  keeps?: string;
  /** kept: the calls (happening quest ids) that do not go up while that is kept */
  holds?: string[];
}

export const SIDE_FATES: Record<string, SideFate> = {
  sq_lambs: { fate: 'kept', into: 'kept with its story: the lambs are heard and snatched from the saddle, and the riders say where one bleats', ref: 'sq_lambs', keeps: 'home' },
  sq_pelts: { fate: 'board', into: 'the board\'s job Pelts for the Smith', ref: 'job_pelts' },
  sq_ribbons: { fate: 'find', into: 'wish-ribbons, finds anyone may take, from the saddle too (5.9)', ref: 'ribbon' },
  sq_tusks: { fate: 'board', into: 'the board\'s job Tusks for Handles', ref: 'job_tusks' },
  sq_grey_mother: { fate: 'kept', into: 'kept with its story: with her dead the pack scatters, and the wolves do not come at the flock for a day', ref: 'sq_grey_mother', keeps: 'dead', holds: ['hap_wolf_raid'] },
  sq_race: { fate: 'race', into: 'the Valley Sprint, its rivals and your ghost (5.5)', ref: 'race_valley' },
  sq_kokpar: { fate: 'kokpar', into: 'kokpar\'s two matches and its ranks (5.6)', ref: 'kokpar' },
  sq_petroglyphs: { fate: 'find', into: 'the petroglyphs, lines of the old song, finds anyone may read (5.9)', ref: 'petroglyph' },
  sq_caches: { fate: 'later', into: 'The Forty: each hoard put back in its mound', ref: '8.5' },
  sq_lotus: { fate: 'story', into: 'The Leopard and the Snow (8.6): one climb to the snow line, and the snow lotus on the crown of the Snow Crag', ref: 'sq_snow' },
  sq_vistas: { fate: 'find', into: 'the five high places, views anyone may stand in (5.9)', ref: 'vista' },
  sq_feathers: { fate: 'gathering', into: 'eagle feathers, picked from the saddle by anyone (5.9; 5.12a)', ref: 'feather' },
  sq_ak_bars: { fate: 'story', into: 'The Leopard and the Snow (8.6): Ak Bars is met on Lotus Ledge on the way up the Snow Crag', ref: 'sq_snow' },
};

/** Whether a giver still offers a side quest: kept ones, and those whose order is still to come. */
export const sideOffered = (id: string): boolean => {
  const f = SIDE_FATES[id];
  return !f || f.fate === 'kept' || f.fate === 'later';
};

// ------------------------------------------------------------ bounty board

const bounty = (
  id: string, title: string, level: number, summary: string,
  obj: QuestDef['steps'][number]['objectives'][number], text: string, marker: string | undefined,
  xp: number, tenge: number, opts: { requires?: string[]; repeatable?: boolean; items?: Array<{ item: string; count?: number }> } = {},
): QuestDef => ({
  id, title, kind: 'bounty', level, summary, requires: opts.requires, repeatable: opts.repeatable ?? true,
  steps: [{ text, objectives: [obj], marker }],
  reward: { xp, tenge, items: opts.items },
});

export const BOUNTIES: QuestDef[] = [
  bounty('b_cull_wolves', 'Thin the Packs', 2, 'The herders will pay for every wolf that no longer visits the flock.',
    { type: 'kill', archetype: 'wolf', count: 8, text: 'Wolves slain' }, 'Slay eight wolves', 'wolf_meadows', 260, 40, { requires: ['mq_arrival'] }),
  bounty('b_kokzhal', 'Kokzhal the Blue-Maned', 4, 'A huge blue-grey wolf leads the young packs west of the Wishing Elm. Bring proof.',
    { type: 'kill', enemy: 'wolf_rare', count: 1 }, 'Hunt Kokzhal in the Wolf Meadows', 'wm_kokzhal', 320, 60, { requires: ['mq_wolves'] }),
  bounty('b_kaban', 'Kaban-Ata', 6, 'A boar the size of a yak wallows in the Poplar Shallows. He has gored two horses.',
    { type: 'kill', enemy: 'boar_rare', count: 1 }, 'Kill Kaban-Ata in the Poplar Shallows', 'poplar_kaban', 530, 70, { requires: ['mq_wolves'] }),
  bounty('b_cull_raiders', 'Horse Thieves on the Roads', 6, 'Barymta raiders ride the roads by day. Unhorse six of them.',
    { type: 'kill', archetype: 'raider', count: 6, text: 'Raiders unhorsed' }, 'Defeat six raiders on the roads', 'crossroads', 800, 80, { requires: ['mq_horse'] }),
  bounty('b_shora', 'Shora the Scarred', 9, 'Shora waits below the old mound inside the Kings Road gate for lone travellers. He wears their earrings.',
    { type: 'kill', enemy: 'raider_rare', count: 1 }, 'Defeat Shora near the Kings Road gate', 'gate_shora', 980, 110, { requires: ['mq_horse'] }),
  bounty('b_karabas', 'Karabas, Bek of the Stolen Herds', 7, 'The raider-bek has camped at the Wolf Road gate with half the stolen horses in the valley.',
    { type: 'kill', enemy: 'raider_bek', count: 1 }, 'Defeat Karabas at the Wolf Road gate', 'gate_west', 1100, 160, { requires: ['mq_courier'], repeatable: false }),
  bounty('b_smoke', 'Smoke-on-the-Rocks', 9, 'A leopard so pale she vanishes into the mist on the crags. Hunters will not go up there.',
    { type: 'kill', enemy: 'leopard_rare', count: 1 }, 'Hunt Smoke-on-the-Rocks on the crags', 'crag_smoke', 930, 120, { requires: ['mq_courier'] }),
  bounty('b_cull_stones', 'Stones That Walk', 10, 'Each balbal that falls at dusk is one fewer at the camp\'s edge by midnight.',
    { type: 'kill', archetype: 'stone', count: 6, text: 'Balbals broken' }, 'Break six balbal warriors at dusk or night', 'kurgan_field', 1330, 120, { requires: ['mq_eagle'] }),
  bounty('b_mossbeard', 'Moss-Beard', 12, 'The oldest balbal in the field wakes only after dusk, and nothing grows where it walks.',
    { type: 'kill', enemy: 'stone_rare', count: 1 }, 'Break Moss-Beard in the Field of Kings', 'field_mossbeard', 1430, 140, { requires: ['mq_eagle'] }),
  bounty('b_faceless', 'The Rider Without a Face', 14, 'Herders have seen a rider on the far end of the ridge with nothing under his hood.',
    { type: 'kill', enemy: 'ghost_rare', count: 1 }, 'Unhorse the Rider Without a Face at night', 'ridge_faceless', 2020, 180, { requires: ['mq_riders'] }),
  bounty('b_kara_bek', 'The Standard Returns', 13, 'Kara Bek rides again on moonless nights. The horn must not sound twice.',
    { type: 'kill', enemy: 'ghost_bek', count: 1 }, 'Defeat Kara Bek on the Ridge of Riders', 'ridge_bek', 2130, 200, { requires: ['mq_riders'] }),
  bounty('b_tolagai', 'Tolagai of the Forty', 18, 'One of the Forty walks the ossuary still wearing his name in gold.',
    { type: 'kill', enemy: 'wight_rare', count: 1 }, 'Lay Tolagai to rest in the ossuary', 'b_tolagai', 2700, 240, { requires: ['mq_storm'] }),
  bounty('b_zhebe', 'Zhebe, Archer of the Forty', 18, 'Something in the chasm beneath the Golden Mound never misses.',
    { type: 'kill', enemy: 'wight_archer_rare', count: 1 }, 'Lay Zhebe to rest at the chasm', 'b_zhebe', 2700, 240, { requires: ['mq_storm'] }),
];

// ------------------------------------------------------------ happenings

export const HAPPENING_QUESTS: QuestDef[] = [
  {
    id: 'hap_wolf_raid', title: 'Wolves at the Flock', kind: 'happening', level: 2, requires: ['mq_arrival'], repeatable: true,
    summary: 'The horn from the corral: wolves are at the flock. Stay between them and the sheep, and drive them off before they take a lamb.',
    steps: [{ text: 'Stay between the wolves and the sheep, and drive the wolves off', objectives: [{ type: 'kill', group: 'hap_wolf_raid', count: 4, text: 'Wolves driven off' }], marker: 'hap_wolf_raid' }],
    reward: { xp: 180, tenge: 30, items: [{ item: 'kurt', count: 2 }] },
  },
  {
    id: 'hap_stampede', title: 'Stampede!', kind: 'happening', level: 6, requires: ['mq_horse'], repeatable: true,
    summary: 'Dust over the Running Ground: horse thieves have spooked the wild herd toward the escarpment.',
    steps: [{
      text: 'Ride up to the herd\'s front, from any side, and turn it from the brink',
      objectives: [{ type: 'flag', flag: 'call:hap_stampede:won', text: 'The herd turned' }],
      marker: 'herd_range',
    }],
    reward: { xp: 560, tenge: 60, items: [{ item: 'honey' }] },
  },
  {
    id: 'hap_caravan', title: 'Ambush on the Kings Road', kind: 'happening', level: 7, requires: ['mq_horse'], repeatable: true,
    summary: 'Smoke on the Kings Road: raiders are waiting for a trader\'s camels. They walk only with a rider beside them.',
    steps: [{ text: 'Keep the camels moving, and meet the raiders before they reach them', objectives: [{ type: 'flag', flag: 'call:hap_caravan:won', text: 'The caravan through' }], marker: 'hap_caravan' }],
    reward: { xp: 650, tenge: 90, items: [{ item: 'beshbarmak' }] },
  },
  {
    id: 'hap_storm_front', title: 'Storm Front', kind: 'happening', level: 9, requires: ['mq_horse'], repeatable: true,
    summary: 'The Horse-Master\'s horn: a storm is rolling over the Sky Meadow, and the foals are out on the Running Ground.',
    steps: [{
      text: 'Ride near each foal and he runs home to the Horse-Master\'s yurt by himself',
      objectives: [{ type: 'flag', flag: 'call:hap_storm_front:won', text: 'The foals in' }],
      marker: 'herd_range',
    }],
    reward: { xp: 700, tenge: 70, items: [{ item: 'kumis_old', count: 2 }] },
  },
  {
    id: 'hap_ghost_procession', title: 'The Procession of the Dead', kind: 'happening', level: 13, requires: ['mq_stones'], repeatable: true,
    summary: 'Birds going up in the dark over the Rim: a silent column of ghost riders moves toward the mounds.',
    steps: [{ text: 'Shadow the host to the mounds, unseen: keep it in sight, never in its eyes', objectives: [{ type: 'flag', flag: 'call:hap_ghost_procession:won', text: 'The host followed' }], marker: 'great_mound' }],
    reward: { xp: 1350, tenge: 110, items: [{ item: 'draught' }] },
  },
  {
    // the sixth call (order 8.7, "The summer goes on"): after the Khan the Storm Walker walks again on Tengri's Table,
    // at 20, and the valley's riders gather for him (valley-riders.ts gather); brought down from the saddle in passes
    // as in chapter 12 (table.ts WALKER). The quest is finished by his kill, as the wolves' is by theirs.
    id: 'hap_storm_walker', title: 'The Storm Walker Walks Again', kind: 'happening', level: 16, requires: ['mq_khan'], repeatable: true,
    summary: 'Thunder on Tengri\'s Table, and the horn: the Storm Walker walks again. The riders of the valley are gathering for him.',
    steps: [{ text: 'Ride with the riders onto the Table and bring the Storm Walker down, in passes', objectives: [{ type: 'kill', group: 'hap_storm_walker', count: 1, text: 'The Storm Walker brought down' }], marker: 'storm_ground' }],
    reward: { xp: 2400, tenge: 200, items: [{ item: 'fulgurite', count: 2 }] },
  },
];

/** Staging for happenings: where they happen, how long the player has, and when they may fire. */
export interface HappeningDef {
  quest: string;
  /** Where the presentation stages it (a POI id; x/z when off any POI). */
  poi?: string;
  x?: number;
  z?: number;
  /** Seconds the player has once it starts. */
  seconds: number;
  /** Only start in these phases (omit = any). */
  phases?: TimePhase[];
}

export const HAPPENINGS: Record<string, HappeningDef> = {
  hap_wolf_raid: { quest: 'hap_wolf_raid', poi: 'corral', seconds: 120, phases: ['dawn', 'day', 'dusk'] },
  hap_stampede: { quest: 'hap_stampede', poi: 'herd_range', seconds: 150, phases: ['dawn', 'day'] },
  hap_caravan: { quest: 'hap_caravan', x: 118, z: 2, seconds: 150, phases: ['day'] },
  hap_storm_front: { quest: 'hap_storm_front', poi: 'herd_range', seconds: 150 },
  hap_ghost_procession: { quest: 'hap_ghost_procession', x: 150, z: -102, seconds: 180, phases: ['night'] },
  hap_storm_walker: { quest: 'hap_storm_walker', poi: 'storm_ground', seconds: 420 },
};
