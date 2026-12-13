// The Leopard and the Snow (order 8.6, V2-PLAN 6 "Two side stories"): V1's two quests on the crags, Flower of the
// Snow and The White Leopard, told as one climb on foot to the snow line (quests-side.ts sq_snow). Up the goat track
// to Lotus Ledge, where Ak Bars hunts; up the Snow Crag behind it by its marked ledges (data/climbs.ts SNOW_CRAG, the
// climb's own code); on its crown, the highest place in the valley a rider can stand, the view and the snow lotus.
//
// This is what the crown does: standing on it says what can be seen from it (once each time he comes up), and while
// the quest is his the flower can be picked there. The climb's own step sets climb:snow when he stands on the top.
// On top is known from where he stands on the ground plane alone: the crag's solid fills its round, so within it he
// can only be standing on its crown.
//
// Pure: no three.js. Kept in the save as the flag snow:lotus.

import type { Logic } from '../game/logic.ts';
import { SNOW_CRAG } from '../game/data/climbs.ts';

export const SNOW_QUEST = 'sq_snow';
export const SNOW_FLAG = { top: 'climb:snow', lotus: 'snow:lotus' } as const;
/** Where the flower grows on the crown: off its middle, toward the snow range. */
export const LOTUS_AT = { x: SNOW_CRAG.x - 0.9, z: SNOW_CRAG.z - 1.1 } as const;

/** Standing on the Snow Crag's crown (x, z inside its round). */
export const onCrown = (r: { x: number; z: number }): boolean => Math.hypot(r.x - SNOW_CRAG.x, r.z - SNOW_CRAG.z) < SNOW_CRAG.r - 0.15;

export class Snow {
  /** 'top' as he comes up onto the crown, 'lotus' as he picks the flower */
  onEvent: ((e: 'top' | 'lotus') => void) | null = null;
  private readonly logic: Logic;
  private up = false;

  constructor(logic: Logic) {
    this.logic = logic;
  }

  /** The flower still grows on the crown. */
  get growing(): boolean {
    return !this.logic.hasFlag(SNOW_FLAG.lotus);
  }

  /** On the crown, with the quest his and the flower there: what pressing to act does. */
  actHere(r: { x: number; z: number }): string | null {
    if (!onCrown(r) || !this.growing || this.logic.questState(SNOW_QUEST) !== 'active') return null;
    return 'Pick the snow lotus';
  }

  press(r: { x: number; z: number }): boolean {
    if (!this.actHere(r)) return false;
    this.logic.setFlag(SNOW_FLAG.lotus);
    this.onEvent?.('lotus');
    return true;
  }

  /** Each frame: the view, once each time he comes up onto the crown. */
  update(r: { x: number; z: number }): void {
    const up = onCrown(r);
    if (up && !this.up) this.onEvent?.('top');
    this.up = up;
  }
}
