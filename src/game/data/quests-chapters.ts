// The chapters new to V2 that are links of the main chain, each put in after the chapter it follows (V2-BUILD 7.13).
// Chapter 7, Riders in Red, was built rough in order 3.6 and joined the chain in order 6.5, between chapter 6 (the
// eagle) and chapter 8 (the stones). It has no giver: its first step waits for nightfall, when the horn sounds.

import type { QuestDef } from '../contract.ts';

/** Chapter 7's id (src/play/mares.ts). */
export const MARES_QUEST = 'ch7_mares';

/**
 * Chapter 7, "Riders in Red" (V2-BUILD 10). Its level is chapter 6's or more and chapter 8's or less, so levels never
 * fall along the chain (V2-BUILD 6, "Levels"); order 8.8 sets the final 8.
 */
export const CHAPTER_7: QuestDef = {
    id: MARES_QUEST, title: 'Riders in Red', kind: 'main', level: 7, requires: ['mq_eagle'],
    summary: 'Twelve of the camp\'s mares were driven off in the night, Marat\'s old mare among them.',
    // it has no giver: these are the journal's, and the horn is its own first beat
    intro: [{ who: 'shepherd', text: 'Twelve mares in the corral at dusk, and Ak Bie among them. I count them every night.' }],
    steps: [
      {
        // it begins as chapter 6 ends, and waits for the dark: the horn is its first beat
        text: 'Night at the camp', objectives: [{ type: 'flag', flag: 'mares:horn', text: 'Wait for nightfall' }], marker: 'campfire',
        outro: [
          { who: 'shepherd', text: 'The horn! The mares are gone, twelve of them. Riders in red, driving them east along the floor.' },
          { who: 'shepherd', text: 'Ak Bie is with them. She was my father\'s. Ride, and turn back all you can.' },
        ],
      },
      // his first: he runs at night (src/play/firsts.ts)
      { text: 'Chase the drive east along the valley floor', objectives: [{ type: 'flag', flag: 'mares:caught', text: 'Up with the drive' }], setOnDone: ['first:night'] },
      {
        text: 'Cut the driven mares out and turn them west, before the Kings Road',
        objectives: [{ type: 'flag', flag: 'mares:turned', text: 'Six or more turned' }],
        outro: [{ who: 'shepherd', text: 'The camp\'s riders have the ones you turned. The rest are going east with the red coats.' }],
      },
      { text: 'Follow the raiders to their camp', objectives: [{ type: 'flag', flag: 'mares:camp', text: 'The red camp found' }], marker: 'mares_karabas' },
      {
        text: 'On foot at the picket line: keep the wolves off the mares and cut them loose',
        objectives: [{ type: 'kill', group: 'mares_wolves', count: 3, text: 'Wolves at the picket line' }, { type: 'flag', flag: 'mares:loose', text: 'Every mare cut loose' }],
        marker: 'mares_wolves',
      },
      {
        text: 'Karabas', objectives: [{ type: 'flag', flag: 'mares:karabas', text: 'Karabas driven off' }], marker: 'mares_karabas',
        outro: [{ who: 'raider_bek', text: 'Four of mine on the Lotus road. Nurlan, Bek-Bolat, the two brothers. I know whose sabre. We will meet.' }],
      },
      {
        text: 'Search his tent', objectives: [{ type: 'flag', flag: 'mares:plaque', text: 'His tent searched' }], marker: 'mares_karabas',
        give: [{ item: 'grave_gold' }],
        outro: [{ who: 'player', text: 'Gold, beaten thin, a curled stag. It came out of a grave.' }],
      },
      {
        text: 'Bring the mares home', objectives: [{ type: 'flag', flag: 'mares:home', text: 'All twelve home' }], marker: 'corral',
        outro: [
          { who: 'shepherd', text: 'Twelve. Ak Bie too, and not a mark on her. I owe you the price of a herd.' },
          { who: 'elder', text: 'The camp has raised you a yurt by the river. Bringer of the Mares: that is what they call you now.' },
        ],
      },
    ],
    reward: { xp: 1500, tenge: 100 },
};

/** Chapter 13's id (src/play/gold.ts). */
export const GOLD_QUEST = 'ch13_gold';

/**
 * Chapter 13, "What Was Taken" (order 8.1; V2-BUILD 10). It follows chapter 12 (the Storm Walker, the Heart) and has
 * no giver: Sarybai rides with you. The parley's words are the save's (src/play/gold.ts parleyLines: the mares that came
 * down with the camp, by name), so its step has no outro of its own. Its level is chapter 12's or more and chapter 15's
 * or less; order 8.8 sets the final 16.
 */
export const CHAPTER_13: QuestDef = {
  id: GOLD_QUEST, title: 'What Was Taken', kind: 'main', level: 12, requires: ['mq_storm'],
  summary: 'The riders in red have the grave gold. Sarybai rides with you to buy it back, and it must go into the mound again.',
  intro: [
    { who: 'elder', text: 'The verse said it. The locks hold only while the Forty lie with their gold, and Karabas has their gold.' },
    { who: 'elder', text: 'I will ride with you to the red camp. Some things an old man has to say himself.' },
  ],
  steps: [
    { text: 'Ride with Sarybai to the red camp', objectives: [{ type: 'flag', flag: 'gold:camp', text: 'At the red camp' }], marker: 'mares_karabas' },
    {
      // the words are the save's (gold.ts parleyLines); the brand is handed over at its end
      text: 'The parley: hear Karabas out, and Sarybai\'s offer', objectives: [{ type: 'flag', flag: 'gold:parley', text: 'The parley heard out' }],
      marker: 'mares_karabas', give: [{ item: 'trophy_raider_bek' }],
    },
    {
      text: 'Carry the gold across the Field of Kings to the small mound, in the saddle',
      objectives: [{ type: 'flag', flag: 'gold:carried', text: 'The gold at the barrow door' }], marker: 'barrow_door',
      outro: [{ who: 'raider_bek', text: 'Get down, herder, and put your back to mine. They will not let it go in without a fight.' }],
    },
    {
      text: 'Back to back with Karabas at the door, while Sarybai lays the gold down',
      objectives: [
        { type: 'kill', group: 'gold_wave1', count: 3, text: 'The dead come' },
        { type: 'kill', group: 'gold_wave2', count: 3, text: 'They come again' },
        { type: 'kill', group: 'gold_wave3', count: 3, text: 'A third time' },
      ],
      marker: 'barrow_door',
      outro: [{ who: 'elder', text: 'It is in. Every plaque of it back where it was taken from.' }],
    },
    {
      text: 'Watch the ridge', objectives: [{ type: 'flag', flag: 'gold:lights', text: 'The lights on the ridge' }], marker: 'barrow_door',
      // the riders in red ride with the valley from here (the horn at the end calls them: src/play/sunrise.ts)
      setOnDone: ['red:valley'],
      outro: [
        { who: 'player', text: 'Along the ridge the dead men\'s lights go out. One, and another, and then all of them.' },
        { who: 'raider_bek', text: 'The river pasture, then. My riders ride with your valley from tonight. Blow a horn and we come.' },
        { who: 'elder', text: 'It does not mend a seal. He sleeps badly still. But his riders sleep.' },
      ],
    },
  ],
  reward: { xp: 3800, tenge: 240 },
};

/** Chapters put into the chain after saves were made past them: each follows `after`, and a save already past it is
 * given it done, with what a clean run sets (V2-BUILD 7.13: all twelve mares home). */
export const CHAIN_INSERTS: ReadonlyArray<{ quest: string; after: string; clean: string[] }> = [
  {
    quest: MARES_QUEST, after: 'mq_eagle',
    clean: ['mares:horn', 'mares:caught', 'first:night', 'mares:turned', 'mares:camp', 'mares:loose', 'mares:karabas', 'mares:plaque', 'mares:home'],
  },
  // order 8.1: chapter 13 after chapter 12; a save past it has the gold laid down and the riders in red with the valley
  { quest: GOLD_QUEST, after: 'mq_storm', clean: ['gold:camp', 'gold:parley', 'gold:carried', 'gold:wave1', 'gold:wave2', 'gold:wave3', 'gold:lights', 'red:valley'] },
];

/** Bounties retired from the board (order 6.5: Karabas lives). A save that holds one is paid for it and has it closed. */
export const RETIRED_BOUNTIES: ReadonlySet<string> = new Set(['b_karabas']);
