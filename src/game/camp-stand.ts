// How the camp's yurts stand at the high camp and at the road camp (order 8.7, "the camp pitched at whichever site
// it stands"; V2-PLAN 6, "The summer goes on"). The river camp's yurts are the world's own (src/world/props.ts); at
// the other two sites nothing of a yurt was drawn: the pack beasts stood bare where their loads had been.
//
// A household's place at a site (move.ts HOUSES) is where its loads are roped and its beasts stand, 2.6 m round it.
// Its yurt stands behind that place, away from the camp's middle, its door to the camp's fire, as the river camp's
// stand behind their meeting spots: so the beasts stand before the door and not in the wall.
//
// What stands, by the camp's move (move.ts MoveSave, a staged move's trip and phase):
//  - no move staged: the houses' yurts are up where the camp is;
//  - a move loading at this site: every yurt is struck, its poles in a sheaf where it stood, its loads beside it;
//  - a move on the road: nothing stands at either camp (the loads on the beasts are the yurts);
//  - a move in: the yurts are up once the loads are off. Chapter 12's move down ends at a camp that does not stay
//    (the loads stand roped): only the elder's is pitched until the Khan falls (docs/look/sites.md, "Households").
// A house that lost its felt on chapter 12's move stands with its lower wall open (the reed screen shows); one that
// lost its lattice has no wall to stand and is not pitched.
//
// Your own yurt is not here: you strike and pitch it yourself (home.ts), and src/play/home-view.ts draws it.
// Pure: no three.js.

import { HOUSES, LOADS, SITES, type House, type LoadWhat } from './move.ts';
import { sitePoi, type SiteId } from './site.ts';

/** The households whose yurts the camp pitches (yours is your own to pitch). */
export const CAMP_HOUSES: readonly Exclude<House, 'yours'>[] = ['elder', 'marat', 'temirkhan', 'gulzhan'];

/** Each house's yurt: its radius, m (the elder's is the camp's largest, as at the river). */
export const YURT_R: Record<Exclude<House, 'yours'>, number> = { elder: 3.3, marat: 2.8, temirkhan: 2.8, gulzhan: 2.7 };

/** A yurt's wall stands this far behind the ring of its house's beasts (their ring is `beasts` m round the place). */
export const CAMP_STAND = { beasts: 2.6, clear: 1.1 } as const;

export type Stand = 'up' | 'open' | 'struck';

export interface CampYurt {
  house: Exclude<House, 'yours'>;
  x: number;
  z: number;
  /** the door's facing: toward the camp's fire */
  yaw: number;
  r: number;
  /** up: the closed yurt; open: its lower felt off, the reed screen showing; struck: down in its sheaf and rolls */
  stand: Stand;
}

/** Where a house's yurt stands at a site: behind its place, away from the camp's middle, the door to the fire. */
export function yurtPlace(house: Exclude<House, 'yours'>, site: 'high' | 'road'): { x: number; z: number; yaw: number; r: number } {
  const h = HOUSES[house][site], c = SITES[site], r = YURT_R[house];
  let dx = h.x - c.x, dz = h.z - c.z;
  const d = Math.hypot(dx, dz);
  // (a house at the camp's very middle stands back from the fire's side)
  if (d < 0.5) {
    const f = sitePoi(site, 'campfire');
    dx = h.x - f.x;
    dz = h.z - f.z;
  }
  const n = Math.hypot(dx, dz) || 1, back = CAMP_STAND.beasts + CAMP_STAND.clear + r;
  const x = h.x + (dx / n) * back, z = h.z + (dz / n) * back;
  const f = sitePoi(site, 'campfire');
  return { x, z, yaw: Math.atan2(f.x - x, f.z - z), r };
}

export interface CampMove {
  kind: 'down' | 'summer';
  from: 'high' | 'road';
  to: 'high' | 'road';
  phase: 'load' | 'road' | 'done';
  /** its loads are off their beasts (the camp stays where it came in) */
  off: boolean;
}

/**
 * The yurts standing at the site the camp is at. `move`: the move staged now, or null. `lost`: the ids of the loads
 * lost for good (chapter 12's). `summer`: the Khan is fallen and the summer goes on (two of the houses stand open).
 */
export function campStand(site: SiteId, move: CampMove | null, o: { lost?: ReadonlySet<string>; summer?: boolean } = {}): CampYurt[] {
  if (site === 'river') return [];
  if (move && move.phase === 'road') return [];
  const struck = !!move && move.phase === 'load';
  if (move && site !== (struck ? move.from : move.to)) return [];
  const out: CampYurt[] = [];
  const gone = (house: House, what: LoadWhat): boolean => LOADS.some((d) => d.house === house && d.what === what && !!o.lost?.has(d.id));
  for (const house of CAMP_HOUSES) {
    const at = yurtPlace(house, site);
    if (struck) {
      out.push({ house, ...at, stand: 'struck' });
      continue;
    }
    // in, with the loads still roped: a camp that does not stay pitches the elder's alone
    if (move && !move.off && house !== 'elder') continue;
    if (gone(house, 'lattice')) continue;
    const open = gone(house, 'felt') || (!!o.summer && (house === 'marat' || house === 'gulzhan'));
    out.push({ house, ...at, stand: open ? 'open' : 'up' });
  }
  return out;
}
