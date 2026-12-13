// The camp as sites (order 6.4; V2-BUILD 7.7, "A site"). A site is a layout: places for the yurts, the corral, the
// fire, the board, the ribbon pole and each trader. The game has one current site, kept in the save. Rest, the board,
// the pole, the shops, the elder, every quest mark that points at the camp, and where the rider wakes after falling
// all read it; none is fixed to the river camp any more.
//
// The river camp is V1's layout (src/play/placements.ts, the camp POIs in src/world/layout.ts). The high camp and the
// road camp place the same camp POIs round their own middles (the middles are the move's, src/game/move.ts SITES; the
// forge, the healer's and Marat's stand where docs/look/sites.md "Households" pitches them). Whatever stood by a camp
// POI at the river (a keeper at his door, a seat at the fire, a person's day) stands as near that POI at the new site,
// drawn in by the site's scale. Pure: no three.js.

import { getPoi } from '../world/layout.ts';
import type { Logic } from './logic.ts';

export type SiteId = 'river' | 'high' | 'road';
export const SITE_IDS: readonly SiteId[] = ['river', 'high', 'road'];

/** Each site's middle, its pad's reach, m, and how near its POIs things stand (1: as at the river; under 1: drawn in). */
export const SITE: Record<SiteId, { x: number; z: number; r: number; scale: number; name: string }> = {
  river: { x: 36, z: 96, r: 34, scale: 1, name: 'Aq Bulaq Camp' },
  high: { x: 152, z: -146, r: 30, scale: 0.9, name: 'the High Camp' },
  road: { x: 26, z: 232, r: 14, scale: 0.6, name: 'the Road Camp' },
};

/** The POIs that are the camp's own: they stand where the camp stands. */
export type CampPoi = 'camp' | 'campfire' | 'bounty_board' | 'ribbon_pole' | 'elder_yurt' | 'smith' | 'healer_yurt' | 'corral';
export const CAMP_POIS: ReadonlySet<string> = new Set<CampPoi>(['camp', 'campfire', 'bounty_board', 'ribbon_pole', 'elder_yurt', 'smith', 'healer_yurt', 'corral']);

type XZ = { x: number; z: number };
/**
 * Where each camp POI stands at the high camp and the road camp. The high camp keeps clear of the Horse-Master's
 * yurt at its south-west (149, -149): its fire burns east of him. The road camp is tight on its pad by the road.
 */
export const SITE_POIS: Record<'high' | 'road', Record<CampPoi, XZ>> = {
  high: {
    camp: { x: 155, z: -141 }, campfire: { x: 158, z: -146 }, bounty_board: { x: 142, z: -147 }, ribbon_pole: { x: 153, z: -136 },
    elder_yurt: { x: 157, z: -156 }, smith: { x: 139, z: -139 }, healer_yurt: { x: 148, z: -132 }, corral: { x: 146, z: -164 },
  },
  road: {
    camp: { x: 26, z: 232 }, campfire: { x: 27, z: 236 }, bounty_board: { x: 20, z: 228 }, ribbon_pole: { x: 31, z: 230 },
    elder_yurt: { x: 24, z: 226 }, smith: { x: 18, z: 236 }, healer_yurt: { x: 32, z: 238 }, corral: { x: 42, z: 237 },
  },
};

/** Where a camp POI stands at this site. */
export function sitePoi(site: SiteId, poi: CampPoi): XZ {
  if (site === 'river') {
    const p = getPoi(poi);
    return { x: p.x, z: p.z };
  }
  return SITE_POIS[site][poi];
}

/** Where a thing that stood at (x, z) by a camp POI at the river stands at this site (anchor: that POI). */
export function onSite(site: SiteId, x: number, z: number, anchor: string = 'camp'): XZ {
  if (site === 'river') return { x, z };
  const a = (CAMP_POIS.has(anchor) ? anchor : 'camp') as CampPoi;
  const R = getPoi(a), S = SITE_POIS[site][a], k = SITE[site].scale;
  return { x: S.x + (x - R.x) * k, z: S.z + (z - R.z) * k };
}

/** Days a kept site lasts: for good. */
const FOR_GOOD = 1e6;

/** The current site: the river camp until the camp has moved. */
export function currentSite(L: Pick<Logic, 'kept'>): SiteId {
  const s = L.kept('site');
  return s === 'high' || s === 'road' ? s : 'river';
}

/** Move the camp: from now on everything that reads the site finds it here. Kept in the save. */
export function setSite(L: Pick<Logic, 'keep'>, site: SiteId): void {
  // kept for good (a finite span, so it survives JSON: Infinity would save as null and be lost on load)
  L.keep('site', site, FOR_GOOD);
}

/** A camp POI's place at this site; null for a POI that is not the camp's. */
export function campPoi(site: SiteId, poi: { id: string; x: number; z: number }): XZ | null {
  return CAMP_POIS.has(poi.id) ? sitePoi(site, poi.id as CampPoi) : null;
}
