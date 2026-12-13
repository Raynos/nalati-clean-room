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

/** Chapters put into the chain after saves were made past them: each follows `after`, and a save already past it is
 * given it done, with what a clean run sets (V2-BUILD 7.13: all twelve mares home). */
export const CHAIN_INSERTS: ReadonlyArray<{ quest: string; after: string; clean: string[] }> = [
  {
    quest: MARES_QUEST, after: 'mq_eagle',
    clean: ['mares:horn', 'mares:caught', 'first:night', 'mares:turned', 'mares:camp', 'mares:loose', 'mares:karabas', 'mares:plaque', 'mares:home'],
  },
];

/** Bounties retired from the board (order 6.5: Karabas lives). A save that holds one is paid for it and has it closed. */
export const RETIRED_BOUNTIES: ReadonlySet<string> = new Set(['b_karabas']);
