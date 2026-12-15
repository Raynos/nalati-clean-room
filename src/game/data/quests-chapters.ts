// The chapters new to V2 that are links of the main chain, each put in after the chapter it follows (V2-BUILD 7.13).
// Chapter 7, Riders in Red, was built rough in order 3.6 and joined the chain in order 6.5, between chapter 6 (the
// eagle) and chapter 8 (the stones). It has no giver: its first step waits for nightfall, when the horn sounds.

import type { QuestDef } from '../contract.ts';

/** Chapter 7's id (src/play/mares.ts). */
export const MARES_QUEST = 'ch7_mares';

/**
 * Chapter 7, "Riders in Red" (V2-BUILD 10). Its level is chapter 6's or more and chapter 8's or less, so levels never
 * fall along the chain (V2-BUILD 6, "Levels"); order 8.8 set it at 8.
 */
export const CHAPTER_7: QuestDef = {
    id: MARES_QUEST, title: 'Riders in Red', kind: 'main', level: 8, requires: ['mq_eagle'],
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
        // (arcade, MARES_TUNE.turnR: a driven mare he comes within 8 m of is turned, at any pace, from any side)
        text: 'Ride in among the driven mares: each one you come near turns for home. Six before the Kings Road',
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
        text: 'Karabas rides out of his camp: meet him in the saddle', objectives: [{ type: 'flag', flag: 'mares:karabas', text: 'Karabas driven off' }], marker: 'mares_karabas',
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
    reward: { xp: 5200, tenge: 100 },
};

/** Chapter 9's id (src/play/feast.ts). */
export const FEAST_QUEST = 'ch9_feast';

/**
 * Chapter 9, "Feast of Four Roads" (order 7.1; V2-BUILD 10). It follows chapter 8 and the move up, at the high camp,
 * and has no giver. The household's words are the save's (feast.ts householdLines: how the flock came up), said as
 * the bout begins. Its level is between chapter 8's and chapter 10's; order 8.8 set it at 11.
 */
export const CHAPTER_9: QuestDef = {
  id: FEAST_QUEST, title: 'Feast of Four Roads', kind: 'main', level: 11, requires: ['mq_stones'],
  summary: 'Sarybai sends his knots out by the four roads. The camps come in to the high camp to feast, to wrestle, and to decide.',
  intro: [
    { who: 'elder', text: 'Four knots, four riders, four roads. By tonight every camp in the valley will be at our fire.' },
    { who: 'elder', text: 'A seal in a circle of stones is not a thing one camp decides about. We will eat first. Then we will argue.' },
  ],
  steps: [
    { text: 'The camps come in by the four roads', objectives: [{ type: 'flag', flag: 'feast:in', text: 'The camps are in' }], marker: 'camp' },
    {
      text: 'The feast: sit with Marat, whose flock you brought up', objectives: [{ type: 'talk', npc: 'shepherd' }], marker: 'camp',
    },
    {
      text: 'The bout in the ring, on foot, against Qaisar of the Naiman', objectives: [{ type: 'flag', flag: 'feast:bout', text: 'Qaisar yields' }],
      marker: 'feast_champion',
      outro: [
        { who: 'player', text: 'Qaisar lies on his back in the trampled grass, laughing, and holds up a hand to be pulled up.' },
        { who: 'elder', text: 'Good. Now they will listen to Aq Bulaq. Walk with me to the council. Say nothing; hear everything.' },
      ],
    },
    {
      text: 'The council: walk with Sarybai and hear it', objectives: [{ type: 'talk', npc: 'elder', text: 'The council heard' }], marker: 'elder_yurt',
      outro: [
        { who: 'elder', text: 'You have heard what woke in the Field of Kings. The Watchers broke. Here is their seal.' },
        { who: 'elder', text: 'Aqsaqal Tursyn says the Kerey have summered here for nine generations and the dead can keep their own counsel.' },
        { who: 'elder', text: 'Zhaksylyk of the Naiman says a valley where the stones walk is no valley for lambs, and he will go tomorrow.' },
        { who: 'elder', text: 'Old Esim of the Argyn says nothing for a long time, and then: at the summer\'s end, all of us, together. Not before, and not one camp alone.' },
        { who: 'elder', text: 'So it is voted. At the summer\'s end the camps leave the valley. Until then, we play kokpar, under truce, Karabas and all.' },
      ],
    },
    {
      text: 'Ride down with the camps to the kokpar field', objectives: [{ type: 'reach', poi: 'kokpar_field', mounted: true, text: 'At the kokpar field' }],
      marker: 'kokpar_field',
    },
    {
      text: 'Kokpar at dusk for Aq Bulaq, against Karabas and his riders, under truce', objectives: [{ type: 'flag', flag: 'feast:host', text: 'The match' }],
      marker: 'kokpar_field',
      outro: [{ who: 'player', text: 'Off the ridge they come, the dead, at a gallop, through the middle of the game. Nobody can answer them.' }],
    },
    {
      text: 'He bolts with the rest: ride it out and bring him round', objectives: [{ type: 'flag', flag: 'feast:round', text: 'Brought round' }],
      marker: 'kokpar_field',
    },
    {
      text: 'Back to Sarybai', objectives: [{ type: 'talk', npc: 'elder' }], marker: 'elder_yurt',
      outro: [
        { who: 'elder', text: 'Forty camps at one fire, and not a rider among them could stand his horse in front of them.' },
        { who: 'elder', text: 'Neither won nor lost, they will say of the match. They will say it of the summer too, if nobody answers the dead.' },
        { who: 'elder', text: 'Someone has to.' },
      ],
    },
  ],
  reward: { xp: 3600, tenge: 130 },
};

/** Chapter 11's id (src/play/verse.ts). */
export const VERSE_QUEST = 'ch11_verse';

/**
 * Chapter 11, "The Verse No One Sings" (order 7.3; V2-BUILD 10). It follows chapter 10 and has no giver: Saule's
 * intro is said as chapter 10 ends at her fire. V1's line that sends you to Tengri's Table is at its end now. Its
 * level is between chapter 10's and chapter 12's; order 8.8 set it at 13.
 */
export const CHAPTER_11: QuestDef = {
  id: VERSE_QUEST, title: 'The Verse No One Sings', kind: 'main', level: 13, requires: ['mq_riders'],
  summary: 'The song of Altyn Khan has a last verse that nobody sings. It is cut in the rock behind the Veil of the Snow Maiden.',
  intro: [
    { who: 'bard', text: 'Nobody alive has the words of that verse. My teacher\'s teacher said they are cut in the rock behind the Veil of the Snow Maiden.' },
    { who: 'bard', text: 'I have never seen them. I cannot climb, and I cannot ride there alone, not with the Host out.' },
    { who: 'bard', text: 'Take me tonight. The dead ride at night, and so must we.' },
  ],
  steps: [
    { text: 'Wait for nightfall with Saule at the fire', objectives: [{ type: 'phase', phase: 'night', text: 'Night falls' }], marker: 'campfire' },
    {
      // the escort (src/play/verse.ts): the Host's outriders come for her; thrown, it starts again from the fire
      text: 'Bring Saule to the Veil of the Snow Maiden, and keep the Host\'s outriders off her',
      objectives: [{ type: 'flag', flag: 'verse:across', text: 'Saule at the Veil' }], marker: 'waterfall',
      outro: [
        { who: 'bard', text: 'Here. I can go no further than the pool. The words are up behind the water.' },
        { who: 'bard', text: 'Wait for the wind. When it gusts, the Veil lifts off the rock for a breath. Climb in the breath.' },
      ],
    },
    {
      text: 'On foot, alone: climb behind the fall, each reach when a gust parts the water',
      objectives: [{ type: 'flag', flag: 'climb:veil', text: 'Behind the Veil, at the top' }], marker: 'veil_cave',
    },
    {
      text: 'Read the verse cut in the rock', objectives: [{ type: 'flag', flag: 'verse:read', text: 'The verse read' }], marker: 'veil_cave',
      outro: [
        { who: 'player', text: 'Forty rode down with him into the dark, and their gold lay down with them.' },
        { who: 'player', text: 'Stone stood watch at the circle, a horn was blown over the Host, and Tengri set a storm on the Table.' },
        { who: 'player', text: 'While the forty lie with their gold, the three hold fast. Take the gold, and they fail, one after another.' },
      ],
    },
    {
      text: 'Back down to Saule at the pool: the way down is east along the shelf', objectives: [{ type: 'flag', flag: 'verse:sung', text: 'Saule sings it' }], marker: 'waterfall',
      outro: [
        { who: 'bard', text: 'Say it to me again. Slowly. ... There. Now it is sung, and it will not be lost again.' },
        { who: 'bard', text: 'The locks hold only while the forty lie with their gold. You have seen grave gold this summer, in a thieves\' camp.' },
        // V1's line from chapter 10 (mq_riders), moved here (V2-BUILD 10, chapter 11)
        { who: 'bard', text: 'If the storm is walking, the grave is open. Go up to Tengri\'s Table. Kozhakhmet will know.' },
      ],
    },
  ],
  // large: it carries a rider over the gap from 13 to chapter 12's 15, met at 14 (order 8.8; tests/levels.test.ts)
  reward: { xp: 9000, tenge: 80 },
};

/** Chapter 13's id (src/play/gold.ts). */
export const GOLD_QUEST = 'ch13_gold';

/**
 * Chapter 13, "What Was Taken" (order 8.1; V2-BUILD 10). It follows chapter 12 (the Storm Walker, the Heart) and has
 * no giver: Sarybai rides with you. The parley's words are the save's (src/play/gold.ts parleyLines: the mares that came
 * down with the camp, by name), so its step has no outro of its own. Its level is chapter 12's or more and chapter 15's
 * or less; order 8.8 set it at 16.
 */
export const CHAPTER_13: QuestDef = {
  id: GOLD_QUEST, title: 'What Was Taken', kind: 'main', level: 16, requires: ['mq_storm'],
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
  // each chapter's xp is set so the next is met a level under its own (order 8.8; tests/levels.test.ts)
  reward: { xp: 4000, tenge: 240 },
};

/** Chapter 14's id (src/play/meadow.ts; play/firsts.ts gives it his first, `herd`). */
export const MEADOW_QUEST = 'ch14_meadow';

/**
 * Chapter 14, "The Empty Meadow" (order 8.2; V2-BUILD 10). It follows chapter 13 and has no giver: its first step
 * waits for the night, when a horn sounds from the Sky Meadow. Order 8.8 set its level at 17.
 */
export const CHAPTER_14: QuestDef = {
  id: MEADOW_QUEST, title: 'The Empty Meadow', kind: 'main', level: 17, requires: [GOLD_QUEST],
  summary: 'The dead ride bone, and bone cannot go out under the sun. To leave at dawn the Forty need living horses.',
  intro: [
    { who: 'horsemaster', text: 'The dead cannot ride out under the sun on bone. They will want horses with blood in them.' },
    { who: 'horsemaster', text: 'If a horn goes on the Sky Meadow tonight, do not wait for me to tell you whose herd it is.' },
  ],
  steps: [
    {
      text: 'Night on the Sky Meadow', objectives: [{ type: 'flag', flag: 'meadow:horn', text: 'Wait for nightfall' }], marker: 'herd_range',
      outro: [{ who: 'horsemaster', text: 'The horn! The Host is on the Running Ground. They are driving the wild herd for the Golden Mound.' }],
    },
    {
      text: 'Ride up to the Running Ground with every rider in the valley', objectives: [{ type: 'flag', flag: 'meadow:up', text: 'At the herd' }], marker: 'herd_range',
      outro: [{ who: 'horsemaster', text: 'Every rider takes a flank. Turn the mares and the foals. The stallions will not turn for anyone.' }],
    },
    {
      // the drive (src/play/meadow.ts): at three places, six in ten of the mares and foals turned by the third
      // (arcade, MEADOW_TUNE.turnR: a mare or foal he comes within 8 m of is turned)
      text: 'At the three places, ride in among the mares and foals: each one you come near turns from the mound',
      objectives: [{ type: 'flag', flag: 'meadow:turned', text: 'Six in ten turned' }], marker: 'herd_range',
    },
    {
      // his first (play/firsts.ts 'herd'): at the door he chooses you over the herd
      text: 'At the Golden Mound', objectives: [{ type: 'flag', flag: 'meadow:stays', text: 'At the door' }], marker: 'great_mound',
      setOnDone: ['first:herd'],
      outro: [{ who: 'player', text: 'He stopped at the door with the stallions going under past him. He looked at them, and came back to me.' }],
    },
    {
      text: 'Tell Sarybai what went under the mound', objectives: [{ type: 'talk', npc: 'elder' }],
      outro: [
        { who: 'elder', text: 'Under the mound. Then they are alive until sunrise, and he rides out on them at dawn.' },
        { who: 'elder', text: 'So you go down tonight, and meet him before his riders are mounted.' },
      ],
    },
  ],
  reward: { xp: 6000, tenge: 260 },
};

/** Chapters put into the chain after saves were made past them: each follows `after`, and a save already past it is
 * given it done, with what a clean run sets (V2-BUILD 7.13: all twelve mares home). */
export const CHAIN_INSERTS: ReadonlyArray<{ quest: string; after: string; clean: string[] }> = [
  {
    quest: MARES_QUEST, after: 'mq_eagle',
    clean: ['mares:horn', 'mares:caught', 'first:night', 'mares:turned', 'mares:camp', 'mares:loose', 'mares:karabas', 'mares:plaque', 'mares:home'],
  },
  // order 7.1: chapter 9 after chapter 8 and the move up; a save past it has the feast had and the match broken off
  { quest: FEAST_QUEST, after: 'mq_stones', clean: ['feast:in', 'feast:bout', 'feast:host', 'feast:round'] },
  // order 7.3: chapter 11 after chapter 10; a save past it has the verse read and sung
  { quest: VERSE_QUEST, after: 'mq_riders', clean: ['verse:across', 'climb:veil', 'verse:read', 'verse:sung'] },
  // order 8.1: chapter 13 after chapter 12; a save past it has the gold laid down and the riders in red with the valley
  { quest: GOLD_QUEST, after: 'mq_storm', clean: ['gold:camp', 'gold:parley', 'gold:carried', 'gold:wave1', 'gold:wave2', 'gold:wave3', 'gold:lights', 'red:valley'] },
  // order 8.2: chapter 14 after chapter 13; a save past it has the herd turned and his first
  { quest: MEADOW_QUEST, after: GOLD_QUEST, clean: ['meadow:horn', 'meadow:up', 'meadow:turned', 'meadow:stays', 'first:herd'] },
];

/**
 * Chapter 12, Tengri's Table (order 7.7; V1's mq_storm, src/play/table.ts). It opens with the move down: at step `ask`
 * the elder is told the way over the river (logic.ts offers the two crossings), which sets `via` + the crossing; the
 * game begins the move by it, and sets `down` when the camp is in at the road camp.
 */
export const TABLE = {
  quest: 'mq_storm', ask: 1, via: 'move:via:', down: 'move:down',
  crossings: [
    { via: 'bridge', label: 'The bridge: slow, and dry' },
    { via: 'ford', label: 'The ford: quick, and wet' },
  ],
} as const;

/** Bounties retired from the board (order 6.5: Karabas lives). A save that holds one is paid for it and has it closed. */
export const RETIRED_BOUNTIES: ReadonlySet<string> = new Set(['b_karabas']);
