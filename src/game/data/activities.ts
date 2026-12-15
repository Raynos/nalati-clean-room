// Races (baiga), kokpar and the courier ride. Medal rewards are granted once
// per tier (see logic). Race and courier medals are times in seconds (lower is
// better); kokpar medals are points (higher is better) and are called ranks.

import type { ActivityDef, Medal } from '../contract.ts';

export const ACTIVITIES: Record<string, ActivityDef> = {
  race_valley: {
    id: 'race_valley', name: 'Valley Sprint', kind: 'race', poi: 'race_valley',
    desc: 'A flat-out baiga from the crossroads cairn down the valley to the camp and back. Pure speed.',
    medals: { gold: 40, silver: 52, bronze: 70 },
    rewards: {
      bronze: { xp: 80, tenge: 30, items: [{ item: 'bridle_rope' }] },
      silver: { xp: 180, tenge: 60, items: [{ item: 'blanket_felt' }] },
      gold: { xp: 260, tenge: 120, items: [{ item: 'saddle_red' }] },
    },
  },
  race_dragon: {
    id: 'race_dragon', name: 'Coiling Dragon Run', kind: 'race', poi: 'race_dragon',
    desc: 'Up the switchbacks of the Coiling Dragon to the Rim of the Sky. Cut the corners if you dare.',
    medals: { gold: 48, silver: 60, bronze: 90 },
    rewards: {
      bronze: { xp: 260, tenge: 60, items: [{ item: 'bridle_studded' }] },
      silver: { xp: 380, tenge: 110, items: [{ item: 'blanket_red' }] },
      gold: { xp: 520, tenge: 200, items: [{ item: 'bridle_silver' }] },
    },
  },
  race_sky: {
    id: 'race_sky', name: 'Sky Circuit', kind: 'race', poi: 'race_sky',
    desc: 'A long loop of the Sky Grasslands past the tarn and the running ground. Save his wind for the last hill.',
    medals: { gold: 60, silver: 75, bronze: 105 },
    rewards: {
      bronze: { xp: 420, tenge: 90, items: [{ item: 'blanket_stitched' }] },
      silver: { xp: 600, tenge: 160, items: [{ item: 'saddle_silver' }] },
      gold: { xp: 800, tenge: 300, items: [{ item: 'saddle_sky' }] },
    },
  },
  kokpar: {
    id: 'kokpar', name: 'Kokpar', kind: 'kokpar', poi: 'kokpar_field',
    desc: 'Snatch the goat from the scrum and carry it to the kazan. Points per goal. Ranks: Jigit, Batyr, Champion.',
    medals: { gold: 11, silver: 7, bronze: 3 },
    rewards: {
      bronze: { xp: 120, tenge: 50, items: [{ item: 'charm_kamshy' }, { item: 'bridle_studded' }] },
      silver: { xp: 380, tenge: 120, items: [{ item: 'bridle_kokpar' }] },
      gold: { xp: 600, tenge: 250, items: [{ item: 'blanket_snow' }] },
    },
  },
  kokpar_naiman: {
    id: 'kokpar_naiman', name: 'Kokpar against the Naiman', kind: 'kokpar', poi: 'kokpar_field',
    desc: 'The Naiman ride over from the pass. They do not wrestle for the goat: they hunt it, and shoulder a carrier off it. Brace, or be thrown.',
    medals: { gold: 11, silver: 7, bronze: 3 },
    rewards: {
      bronze: { xp: 200, tenge: 80, items: [{ item: 'blanket_red' }] },
      silver: { xp: 450, tenge: 150, items: [{ item: 'bridle_silver' }] },
      gold: { xp: 700, tenge: 300, items: [{ item: 'blanket_stitched' }] },
    },
  },
  courier_lotus: {
    id: 'courier_lotus', name: 'The Lotus Ride', kind: 'courier', poi: 'camp',
    desc: 'Carry word from Aq Bulaq up Snow Lotus Valley to the eagle hunter\'s hut. Speed is respect.',
    medals: { gold: 24, silver: 34, bronze: 60 },
    rewards: {
      bronze: { xp: 100, tenge: 40, items: [{ item: 'kumis', count: 3 }] },
      silver: { xp: 150, tenge: 80, items: [{ item: 'boots_riding' }] },
      gold: { xp: 400, tenge: 160, items: [{ item: 'bridle_wind' }] },
    },
  },
};

/** Kokpar ranks by medal, for the UI. */
export const KOKPAR_RANKS: Record<Exclude<Medal, 'none'>, string> = { bronze: 'Jigit', silver: 'Batyr', gold: 'Champion of the Aul' };

/** Medal earned by a score on an activity. */
export function medalFor(def: ActivityDef, score: number): Medal {
  const higher = def.kind === 'kokpar';
  const beats = (t: number): boolean => (higher ? score >= t : score <= t);
  if (beats(def.medals.gold)) return 'gold';
  if (beats(def.medals.silver)) return 'silver';
  if (beats(def.medals.bronze)) return 'bronze';
  return 'none';
}

export const MEDAL_RANK: Record<Medal, number> = { none: 0, bronze: 1, silver: 2, gold: 3 };
