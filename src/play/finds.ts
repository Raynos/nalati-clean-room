// The ways a find is found (order 5.9; the kinds and their meanings are in src/game/data/finds.ts). Pure: no three.js,
// so the tests run it under node. The game (game.ts) asks it each frame what the snatch can take and what the horse
// turns his head to, and gives the eagle its finds to mark once.

import { EAGLE_KINDS, FIND_SENSE, SNATCH_KINDS } from '../game/data/finds.ts';
import { canSnatch } from './riding.ts';
import type { WorldMark } from './skylife-types.ts';

/** A find as the director offers it (director-types.ts PickupState). */
export interface FindLike { id: string; kind: string; x: number; z: number; taken: boolean; shown: boolean }
interface Rider { x: number; z: number; speed: number; mounted: boolean }

/** The find the rider can snatch up from the saddle now (a lamb, a ribbon, a feather, a thing for the wall), or null. */
export function snatchFind<T extends FindLike>(finds: readonly T[], r: Rider): T | null {
  let best: T | null = null;
  let bd = Infinity;
  for (const p of finds) {
    if (p.taken || !p.shown || !SNATCH_KINDS.includes(p.kind)) continue;
    const d = Math.hypot(p.x - r.x, p.z - r.z);
    if (d < bd && canSnatch(r.mounted, r.speed, d)) {
      best = p;
      bd = d;
    }
  }
  return best;
}

/** The finds the eagle marks on the map when it soars over them (tag 'find', the find's own id). */
export function eagleMarks(finds: readonly { id: string; kind: string; x: number; z: number }[]): WorldMark[] {
  return finds.filter((p) => EAGLE_KINDS.includes(p.kind)).map((p) => ({ id: 'find:' + p.id, tag: 'find', x: p.x, z: p.z }));
}

/**
 * After he has turned his head to one find, he lets the next ones go by unremarked this long, s (Gate 4, B17: "Tulpar
 * turns his head" came several times a minute on a road thick with finds). The eagle and the snatch still find them.
 */
export const HORSE_NOTICE_GAP = 240;

/**
 * The horse notices: riding within FIND_SENSE.horseR of a find of a kind he knows (grave gold, a lamb, a thing for
 * the wall, a tune), he turns his head to it, once a find, and once in HORSE_NOTICE_GAP at most. `update` gives the
 * find he turned to this frame, or null.
 */
export class FindSense {
  readonly noticed = new Set<string>();
  /** the clock he is timed on, s (a test may set it) */
  clock: () => number = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
  private lastAt = -Infinity;
  update<T extends FindLike>(finds: readonly T[], r: Rider): T | null {
    if (!r.mounted) return null;
    if (this.clock() - this.lastAt < HORSE_NOTICE_GAP) return null;
    const R2 = FIND_SENSE.horseR * FIND_SENSE.horseR;
    let best: T | null = null;
    let bd = R2;
    for (const p of finds) {
      if (p.taken || !p.shown || this.noticed.has(p.id) || !(FIND_SENSE.kinds as readonly string[]).includes(p.kind)) continue;
      const d2 = (p.x - r.x) ** 2 + (p.z - r.z) ** 2;
      if (d2 <= bd) {
        best = p;
        bd = d2;
      }
    }
    if (best) {
      this.noticed.add(best.id);
      this.lastAt = this.clock();
    }
    return best;
  }
}
