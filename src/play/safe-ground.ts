// Open ground: where the rider may be put down (docs/SAVES.md). A loaded save, the last safe spot,
// an unstuck rescue and every designed respawn must all pass openAt(). Pure TypeScript over the
// physics wrapper: the tests run it under plain node against the real world.

import { GROUP, type Physics } from '../core/physics.ts';
import { HALF } from '../world/layout.ts';
import { boxFloor, floorBox } from './dungeon-plan.ts';

/** The rider on foot (actors/player.ts FOOT). */
export const BODY = { r: 0.32, h: 1.76 } as const;
/** The horse with a rider up (actors/player.ts RIDE). */
export const RIDE_BODY = { r: 0.62, h: 2.5 } as const;
/** The overlap test uses a body this much slimmer, so a rider leaning on a wall is not "inside" it. */
const SLIM = 0.05;
/** Steepest ground the controller climbs (player.ts maxSlope), radians. */
export const MAX_SLOPE = 0.95;
/** Deepest water a spot may stand in: the rider wades, he does not swim. */
export const WADE_MAX = 1.0;
/** Inside the four edge walls with a stride to spare (the walls' inner faces are at HALF + 1.5). */
export const SURFACE_BOUND = HALF - 1;
/** Solids the rider walks into on the surface and below it (the terrain is footing, not a solid). */
export const SURFACE_SOLIDS = GROUP.STATIC | GROUP.TRUNK | GROUP.EDGE | GROUP.DUNGEON;
export const BARROW_SOLIDS = GROUP.STATIC | GROUP.DUNGEON;

export interface Ground {
  physics: Physics;
  /** Height to stand on (the terrain or the bridge deck; a room's floor in the barrow). NaN where there is none. */
  floor(x: number, z: number): number;
  /** Water depth at the feet (0 in the barrow). */
  water(x: number, z: number): number;
  /** Colliders the body must not overlap. */
  solids: number;
  /** Colliders that count as footing under the feet. */
  footing: number;
  /** Is (x, z) inside the playable area at all (the map square; a room's floor boxes in the barrow)? */
  inside(x: number, z: number): boolean;
  /** The land's height (the terrain collider) on the surface: feet under it are sunk. None below ground. */
  underLand?(x: number, z: number): number;
}

export type Why = 'open' | 'nan' | 'bounds' | 'buried' | 'no-ground' | 'steep' | 'water';
export interface Spot {
  x: number;
  y: number;
  z: number;
}

/** Why (x, z) is or is not open ground, and the feet height there. */
export function openAt(g: Ground, x: number, z: number): { why: Why; y: number } {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return { why: 'nan', y: Number.NaN };
  if (!g.inside(x, z)) return { why: 'bounds', y: Number.NaN };
  const y = g.floor(x, z);
  if (!Number.isFinite(y)) return { why: 'no-ground', y };
  if (buriedAt(g, x, y + 0.1, z, g.solids)) return { why: 'buried', y };
  // footing: a small ball dropped from the knees lands within a short drop (a vertical ray is not enough:
  // Rapier's heightfield lets a ray straight down slip between its triangles on the grid lines)
  if (g.physics.sphereCast(x, y + 0.6, z, 0, -1, 0, 0.1, 1.2, g.footing) >= 1.2) return { why: 'no-ground', y };
  if (slopeAt(g, x, z, y) > MAX_SLOPE) return { why: 'steep', y };
  if (g.water(x, z) > WADE_MAX) return { why: 'water', y };
  return { why: 'open', y };
}

/** The feet ball: it sits 5 cm inside the capsule's foot, so an overlap is a real penetration (feet sunk in a solid, chest clear). */
export const FEET = { r: 0.2, up: 0.25 } as const;
/** Feet this far under the terrain height are sunk in the land (a capsule never sees a heightfield; the land is no solid here). */
export const UNDER_LAND = 0.3;

/**
 * The one body test every judged spot goes through (docs/SAVES.md): the slim capsule (feet at y) overlapping
 * a solid in `mask`, the feet ball overlapping one, or the body inside a closed trimesh (Rapier sees only a
 * mesh's surface; the barrow's shell is a hollow room, so only STATIC meshes count). On the surface, feet
 * under the land are buried too.
 */
export function buriedAt(g: Ground, x: number, y: number, z: number, mask: number): boolean {
  const P = g.physics;
  if (P.overlapsCapsule(x, y, z, BODY.r - SLIM, BODY.h - SLIM, mask)) return true;
  if (P.overlapsBall(x, y + FEET.up, z, FEET.r, mask)) return true;
  if (mask & GROUP.STATIC && (P.insideMesh(x, y + 0.3, z, GROUP.STATIC) || P.insideMesh(x, y + 1.2, z, GROUP.STATIC))) return true;
  if (g.underLand && y < g.underLand(x, z) - UNDER_LAND) return true;
  return false;
}

/** Knee and chest heights the reach lines run at. */
const REACH_AT = [0.5, 1.3];
/** A target this close needs no line: no wall fits between. */
export const REACH_FREE = 0.9;

/**
 * Can the rider at `from` (feet) get to `to` (feet) without crossing a wall, a gate or a door: lines at the
 * knees and the chest clear of every solid but those he is embedded in now (`skip`).
 */
export function reachable(g: Ground, from: Spot, to: Spot, skip: ReadonlySet<number>): boolean {
  if (Math.hypot(to.x - from.x, to.z - from.z) <= REACH_FREE) return true;
  for (const h of REACH_AT) {
    if (!g.physics.lineClear({ x: from.x, y: from.y + h, z: from.z }, { x: to.x, y: to.y + h, z: to.z }, g.solids, skip)) return false;
  }
  return true;
}

/** The colliders the rider's body (feet at y) overlaps now: a rescue's reach lines may leave him through them. */
export function embedding(g: Ground, x: number, y: number, z: number): Set<number> {
  return g.physics.embeddingOf(x, y, z, BODY.r - SLIM, BODY.h - SLIM, g.solids);
}

/** Slope of the floor under a body's width, radians. */
function slopeAt(g: Ground, x: number, z: number, y: number): number {
  const e = BODY.r + 0.05;
  const dx = (g.floor(x + e, z) - g.floor(x - e, z)) / (2 * e);
  const dz = (g.floor(x, z + e) - g.floor(x, z - e)) / (2 * e);
  if (!Number.isFinite(dx) || !Number.isFinite(dz)) return Number.isFinite(y) ? 0 : Infinity;
  return Math.atan(Math.hypot(dx, dz));
}

export const isOpen = (g: Ground, x: number, z: number): boolean => openAt(g, x, z).why === 'open';

/**
 * The nearest open ground to (x, z): the point itself, then rings every 0.75 m out to `maxR`. Null when
 * none. With `minR` the search starts that far out (the Unstuck button moves a rider who looks free).
 */
export function nearestOpen(g: Ground, x: number, z: number, maxR = 10, minR = 0, accept?: (s: Spot) => boolean): Spot | null {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
  if (minR <= 0) {
    const here = openAt(g, x, z);
    if (here.why === 'open' && (!accept || accept({ x, y: here.y, z }))) return { x, y: here.y, z };
  }
  for (let r = Math.max(0.75, minR); r <= maxR + 1e-6; r += 0.75) {
    const n = Math.max(8, Math.ceil((Math.PI * 2 * r) / 0.75));
    // start each ring at a different angle so the search has no favourite side
    const a0 = r * 1.7;
    for (let i = 0; i < n; i++) {
      const a = a0 + (i / n) * Math.PI * 2;
      const px = x + Math.cos(a) * r;
      const pz = z + Math.sin(a) * r;
      const o = openAt(g, px, pz);
      if (o.why === 'open' && (!accept || accept({ x: px, y: o.y, z: pz }))) return { x: px, y: o.y, z: pz };
    }
  }
  return null;
}

/** Does the horse's body fit with its feet at (x, y, z): clear of every solid, trunks too (a horse left standing against a wall still fits)? */
export function rideFits(g: Ground, x: number, y: number, z: number): boolean {
  return !g.physics.overlapsCapsule(x, y + 0.1, z, RIDE_BODY.r - 0.01, RIDE_BODY.h, g.solids);
}

/**
 * Where the horse may be stood, and mounted, nearest to (x, z): open ground his body fits on. His free walk
 * passes through solids and a wake stands him beside the rider, so every such spot is asked for here. Null
 * when there is none within `maxR`.
 */
export function rideSpot(g: Ground, x: number, z: number, maxR = 6): Spot | null {
  return nearestOpen(g, x, z, maxR, 0, (s) => rideFits(g, s.x, s.y, s.z));
}

/** The surface: terrain (or the deck) under the sky, inside the map square. */
export function surfaceGround(physics: Physics, ground: (x: number, z: number) => number, water: (x: number, z: number) => number): Ground {
  return {
    physics,
    floor: ground,
    water,
    solids: SURFACE_SOLIDS,
    footing: SURFACE_SOLIDS | GROUP.TERRAIN,
    inside: (x, z) => Math.abs(x) <= SURFACE_BOUND && Math.abs(z) <= SURFACE_BOUND,
    underLand: (x, z) => physics.terrainHeightAt(x, z),
  };
}

/** A barrow room: its floor boxes are the ground, walls and pillars the solids. */
export function barrowGround(physics: Physics, room: string): Ground {
  return {
    physics,
    floor: (x, z) => {
      const b = floorBox(x, z, room);
      return b ? boxFloor(b, x, z) : Number.NaN;
    },
    water: () => 0,
    solids: BARROW_SOLIDS,
    footing: BARROW_SOLIDS,
    inside: (x, z) => floorBox(x, z, room) !== null,
  };
}

/**
 * Where a loaded save puts the rider on the surface. `saved` is the save's place (already dropped by
 * logic.load when the save was written in another world): kept when it is open ground, else the
 * nearest open ground to it (10 m), else `home`, the designed respawn.
 */
export function resumeAt(g: Ground, saved: { x: number; z: number } | null, home: { x: number; z: number }): Spot & { from: 'saved' | 'nearest' | 'home' } {
  if (saved) {
    const o = openAt(g, saved.x, saved.z);
    if (o.why === 'open') return { x: saved.x, y: o.y, z: saved.z, from: 'saved' };
    if (o.why !== 'nan' && o.why !== 'bounds') {
      const n = nearestOpen(g, saved.x, saved.z, 10);
      if (n) return { ...n, from: 'nearest' };
    }
  }
  const h = nearestOpen(g, home.x, home.z, 10) ?? { x: home.x, y: g.floor(home.x, home.z), z: home.z };
  return { ...h, from: 'home' };
}

/**
 * The place a save may hold: where the rider stands if that is open ground with his feet on it (not
 * up on a boulder, a cart or a tent, where a load would put him inside it), else the last safe spot,
 * else home. Never a spot that is not open.
 */
export function placeToSave(g: Ground, at: Spot, lastSafe: Spot | null, home: { x: number; z: number }): { x: number; z: number } {
  const o = openAt(g, at.x, at.z);
  if (o.why === 'open' && Math.abs(at.y - o.y) < 0.3) return { x: at.x, z: at.z };
  if (lastSafe && openAt(g, lastSafe.x, lastSafe.z).why === 'open') return { x: lastSafe.x, z: lastSafe.z };
  const h = nearestOpen(g, home.x, home.z, 10);
  return h ? { x: h.x, z: h.z } : { x: home.x, z: home.z };
}

/**
 * Where a rider stepping down (or thrown) from the saddle at `from` lands, aiming for (x, z): the nearest
 * open ground to it he can reach from the saddle (never into a rock, a trunk or a tent beside the horse),
 * else the nearest open ground round the horse. Null: none within 6 m.
 */
export function stepDownAt(g: Ground, x: number, z: number, from: { x: number; z: number; y?: number }): Spot | null {
  const fy = g.floor(from.x, from.z);
  const f = { x: from.x, y: Number.isFinite(fy) ? fy : (from.y ?? Number.NaN), z: from.z };
  if (!Number.isFinite(f.y)) return nearestOpen(g, x, z, 6);
  const skip = embedding(g, f.x, f.y, f.z);
  return nearestOpen(g, x, z, 6, 0, (t) => reachable(g, f, t, skip)) ?? nearestOpen(g, from.x, from.z, 6);
}
