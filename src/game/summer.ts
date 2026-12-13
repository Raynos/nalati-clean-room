// The summer after the Khan (order 8.7; V2-PLAN 6, "The summer goes on"): the valley keeps its days. Pure: no
// three.js. What it holds:
//  - the wild herd's pasture by the hour: it walks down to drink at Mirror Tarn at dawn and again at dusk, grazes
//    the Running Ground through the day and beds at its north edge for the night (the game sets the herd's home
//    from it; its range walks there, ai/herd.ts);
//  - the camp's moves with the grass, a day at each camp, with the rider on point if he told the elder so (the move
//    itself is move.ts's, staged by move-job.ts; src/play/summer-camp.ts asks this when to go).
// The rest of the summer (the board, the rivals, the calls, the Storm Walker's call, V1's rares and the barrow's dead
// at 20) lives where each already is; tests/summer.test.ts plays three days of the clock after the ending and finds
// each.

import type { Logic } from './logic.ts';
import { SITE, type SiteId, currentSite } from './site.ts';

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

// ---------------------------------------------------------------- the camp moves with the grass

/**
 * The camp's moves in the summer (V2-PLAN 6: "The camp goes on moving with the grass, between the bridge and the high
 * pasture, and you can ride point whenever it goes"). A day at each: at dawn of each day after the one it came in, it
 * goes to the other camp (the road camp by the bridge, the high camp on the Sky Meadow), by the move down's route either
 * way (move.ts Trip).
 *  - On point (the elder was told, POINT_FLAG): it waits for him at the camp until `waitTill`, and goes when he is
 *    within `near` m of its middle; he rides the move as he rode the move down (move-job.ts).
 *  - Without him (not on point, or he did not come by `waitTill`): it goes on its own when he is out of sight of
 *    both camps (`unseen` m from each), and is in at the other camp, pitched, the next time he sees it.
 */
export const SUMMER_CAMP = { dawn: 6, waitTill: 11, near: 60, unseen: 160 } as const;
/** The rider has told the elder he will ride point when the camp moves. */
export const POINT_FLAG = 'summer:point';
/** The summer's move as the save keeps it (move.ts MoveSave, `move: 'summer'`): under way, or done where it went. */
export const SUMMER_BLOB = 'summerMove';
/** kept: the day of the clock the camp last moved (the day the summer began, to begin with) */
const MOVED = 'summer:moved';
const FOR_GOOD = 1e6;

export type CampWant = { go: 'high' | 'road'; point: boolean } | null;

/** The other camp from this one (the river camp is long left: the summer goes from the road camp). */
export const otherCamp = (site: SiteId): 'high' | 'road' => (site === 'road' || site === 'river' ? 'high' : 'road');

/**
 * Whether the camp should move now, and how: with the rider on point, or on its own. `moving`: a summer's move is
 * under way. The first call of the summer keeps its day (the camp stays the day it comes in).
 */
export function campWant(L: Pick<Logic, 'hasFlag' | 'kept' | 'keep' | 'day'>, hour: number, rider: { x: number; z: number }, moving: boolean): CampWant {
  if (!L.hasFlag(SUMMER_FLAG) || moving) return null;
  const moved = L.kept(MOVED);
  if (moved === undefined) {
    L.keep(MOVED, String(L.day), FOR_GOOD);
    return null;
  }
  if (L.day <= Number(moved) || hour < SUMMER_CAMP.dawn) return null;
  const site = currentSite(L), go = otherCamp(site), at = SITE[site];
  if (L.hasFlag(POINT_FLAG) && hour < SUMMER_CAMP.waitTill) return Math.hypot(rider.x - at.x, rider.z - at.z) < SUMMER_CAMP.near ? { go, point: true } : null;
  const unseen = (s: SiteId): boolean => Math.hypot(rider.x - SITE[s].x, rider.z - SITE[s].z) > SUMMER_CAMP.unseen;
  return unseen('high') && unseen('road') ? { go, point: false } : null;
}

/** The camp has set out (or gone on its own) today: it stays at the other camp until the next dawn. */
export function campMoved(L: Pick<Logic, 'keep' | 'day'>): void {
  L.keep(MOVED, String(L.day), FOR_GOOD);
}

/** The camp moves today and has not gone yet (the screen says so at dawn). */
export function campDue(L: Pick<Logic, 'hasFlag' | 'kept' | 'day'>, hour: number): boolean {
  const moved = L.kept(MOVED);
  return L.hasFlag(SUMMER_FLAG) && moved !== undefined && L.day > Number(moved) && hour >= SUMMER_CAMP.dawn;
}

/**
 * Who sets out on a summer's move: what came down in chapter 12 (the move down's blob). What that move lost stays lost;
 * what a summer's move leaves behind comes in by itself (the next sets out whole again: nothing here is a checklist
 * that empties). None kept: all of them.
 */
export function campSetsOut(down: { herd: Record<string, { state: string }>; loads: Record<string, { state: string }> } | null | undefined): { herd?: string[]; loads?: string[] } {
  if (!down) return {};
  return {
    herd: Object.entries(down.herd).filter(([, k]) => k.state !== 'lost').map(([id]) => id),
    loads: Object.entries(down.loads).filter(([, k]) => k.state !== 'lost').map(([id]) => id),
  };
}
