// Chapters built rough ahead of their place in the chain (V2-BUILD stage 3). Each is a quest of its own, started by
// its own beat and not by a giver, and is not yet a link of the main chain: the order that builds it in full joins it
// (chapter 7, Riders in Red: order 6.5, by 7.13).

import type { QuestDef } from '../contract.ts';

/** The rough chapter 7's id (order 3.6, src/play/mares.ts). */
export const MARES_QUEST = 'ch7_mares';

export const CHAPTERS_ROUGH: QuestDef[] = [
  {
    // V2-BUILD 10, chapter 7, "Riders in Red", rough (order 3.6): its beats on V1's ground with V1's bodies
    id: MARES_QUEST, title: 'Riders in Red', kind: 'side', level: 8, requires: ['mq_eagle'],
    summary: 'Twelve of the camp\'s mares were driven off in the night, Marat\'s old mare among them.',
    intro: [
      { who: 'shepherd', text: 'The horn! The mares are gone, twelve of them. Riders in red, driving them east along the floor.' },
      { who: 'shepherd', text: 'Ak Bie is with them. She was my father\'s. Ride, and turn back all you can.' },
    ],
    steps: [
      { text: 'Chase the drive east along the valley floor', objectives: [{ type: 'flag', flag: 'mares:caught', text: 'Up with the drive' }] },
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
  },
];
