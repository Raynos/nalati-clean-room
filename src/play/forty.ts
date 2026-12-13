// The Forty (order 8.5, V2-PLAN 6 "Two side stories"): put the grave gold back in the mounds it came from. Each
// raider hoard (the 'cache' pickups) holds the gold of one mound on the Field of Kings; found, you carry it, and
// at that mound you can put it back. Each hoard returned lays some of the Khan's forty riders to rest, and they do
// not ride against you at the end: the Forty who ride in the last chase are `fortyRiders`, from six with none
// returned to none with every hoard back. The game hands the number to the Khan's brain (mem.forty), whose
// mounted summons call that many.
//
// Pure: no three.js. Kept in the save as flags: forty:<hoard id> for each hoard returned.

import type { Actor } from '../game/ai/types.ts';
import type { Logic } from '../game/logic.ts';
import { MOUNDS, type Mound } from '../world/layout.ts';
import { PICKUPS } from './placements.ts';

/** The hoards: every 'cache' pickup. */
export const HOARDS: readonly string[] = PICKUPS.filter((p) => p.kind === 'cache').map((p) => p.id);
/** The small mounds of the Field of Kings (not the Golden Mound, not the barrow's). */
const SMALL: readonly Mound[] = MOUNDS.filter((m) => !m.great && m.h < 6);

/** The mound a hoard's gold came from. */
export function moundOf(hoard: string): Mound {
  return SMALL[Math.max(0, HOARDS.indexOf(hoard)) % SMALL.length];
}

/** The most of the Forty who ride in the last chase (none returned). */
export const FORTY_MOST = 6;
/** Within this of a mound's edge, m, its gold can be put back. */
export const RETURN_R = 5;

export const returned = (L: Logic, hoard: string): boolean => L.hasFlag('forty:' + hoard);
export const returnedCount = (L: Logic): number => HOARDS.filter((h) => returned(L, h)).length;
/** Hoards found and not yet put back: the gold you carry. */
export const carried = (L: Logic): string[] => HOARDS.filter((h) => L.pickedUp(h) && !returned(L, h));

/** How many of the Forty ride against you in the last chase. */
export function fortyRiders(L: Logic): number {
  const all = Math.min(12, HOARDS.length);
  return Math.max(0, Math.ceil((FORTY_MOST * (all - Math.min(all, returnedCount(L)))) / all));
}

export class Forty {
  /** 'returned:<hoard>' as each goes back; for the screen */
  onEvent: ((e: string) => void) | null = null;
  private readonly logic: Logic;
  private here: string | null = null;

  constructor(logic: Logic) {
    this.logic = logic;
  }

  /** At the mound of a hoard you carry: what pressing to act does. */
  actHere(r: { x: number; z: number }): string | null {
    this.here = null;
    for (const h of carried(this.logic)) {
      const m = moundOf(h);
      if (Math.hypot(r.x - m.x, r.z - m.z) <= m.r + RETURN_R) {
        this.here = h;
        return 'Put the grave gold back in the mound';
      }
    }
    return null;
  }

  press(r: { x: number; z: number }): boolean {
    if (!this.actHere(r) || !this.here) return false;
    this.logic.setFlag('forty:' + this.here);
    this.onEvent?.('returned:' + this.here);
    return true;
  }

  /** Each frame: the Khan's brain is told how many of the Forty still ride. */
  update(khan: Actor | null): void {
    if (khan) khan.mem.forty = fortyRiders(this.logic);
  }
}
