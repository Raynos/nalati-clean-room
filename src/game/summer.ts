// The summer after the Khan (order 8.7; V2-PLAN 6, "The summer goes on"): the valley keeps its days. Pure: no
// three.js. What it holds:
//  - the wild herd's pasture by the hour: it walks down to drink at Mirror Tarn at dawn and again at dusk, grazes
//    the Running Ground through the day and beds at its north edge for the night (the game sets the herd's home
//    from it; its range walks there, ai/herd.ts);
// The rest of the summer (the board, the rivals, the calls, the camp's moves, the Storm Walker's call, V1's rares and
// the barrow's dead at 20) lives where each already is; tests/summer.test.ts plays three days of the clock after the
// ending and finds each.

import type { Logic } from './logic.ts';

/** The ending's flag: the summer begins when it is set. */
export const SUMMER_FLAG = 'khan:fallen';

export interface Pasture { name: string; x: number; z: number; from: number; to: number }

/** Where the herd is by the hour (from, to: hours of the clock, `to` past 24 wraps). */
export const PASTURES: Pasture[] = [
  { name: 'the tarn at dawn', x: 134, z: -188, from: 5, to: 9 },
  { name: 'the Running Ground', x: 186, z: -128, from: 9, to: 17 },
  { name: 'the tarn at dusk', x: 134, z: -188, from: 17, to: 21 },
  { name: 'the bed on the north edge', x: 192, z: -96, from: 21, to: 29 },
];

/** The pasture at an hour of the clock (0..24). */
export function pastureAt(hour: number): Pasture {
  const h = ((hour % 24) + 24) % 24;
  for (const p of PASTURES) if ((h >= p.from && h < p.to) || (h + 24 >= p.from && h + 24 < p.to)) return p;
  return PASTURES[1];
}

/** The herd's home in the summer: by the hour once the Khan is fallen, else null (the Running Ground stands). */
export function summerPasture(L: Pick<Logic, 'hasFlag'>, hour: number): { x: number; z: number } | null {
  return L.hasFlag(SUMMER_FLAG) ? pastureAt(hour) : null;
}
