// The kind of a thing coming at you (V2-BUILD 7.5, order 3.4). A kind belongs
// to what an enemy is doing, not to the enemy: it is read from its brain's
// pose and attack (src/game/ai/), and the body shows it with no icon. Ten
// kinds, the plan's table; the first four in this order of precedence:
//
//   1. charge  anything in a rush, a leap or a run at you
//   2. blade   an armed man, or one of the armed dead, squared up
//   3. pack    any beast inside 3 m that is not rushing
//   4. many    any beast beyond 3 m that is not rushing
//
// The rest are named here for the stances that come later (7.5: one weapon
// at a time, after gate 2): stone, shield and armour; nerve; one far thing;
// several close things; a loose crowd; one heavy thing. Until then what is
// not one of the first four reads as its later kind, or null.

import type { Actor } from './types.ts';

export type Kind = 'charge' | 'blade' | 'pack' | 'many' | 'stone' | 'nerve' | 'far' | 'close' | 'crowd' | 'heavy';

/** The first four, in their order of precedence. */
export const FIRST_FOUR: readonly Kind[] = ['charge', 'blade', 'pack', 'many'];

/** A beast within this, m, is a pack about you; beyond it, many small things. */
export const PACK_NEAR = 3;
/** A rider at this speed or more, m/s, heading at you within `RUSH_CONE` rad, is a charge. */
export const RUSH_SPEED = 7;
export const RUSH_CONE = 0.5;

const BEASTS = new Set(['wolf', 'leopard', 'boar']);
const ARMED = new Set(['raider', 'wight', 'wightArcher', 'ghostRider', 'khan']);
const STONE = new Set(['stone', 'giant', 'guardian']);

/** In a rush at whoever stands at (px, pz): a charge, a leap, a run in to bite, or a rider bearing down. */
export function rushing(a: Actor, px: number, pz: number): boolean {
  const p = a.pose;
  if (p === 'charge' || p === 'leap') return true;
  if (p === 'run' && a.attack !== '' && a.attack !== 'feint') return true;
  if (a.mounted && a.aggro) {
    const v = Math.hypot(a.vx, a.vz);
    if (v >= RUSH_SPEED) {
      const tx = px - a.x;
      const tz = pz - a.z;
      const d = Math.hypot(tx, tz) || 1;
      if ((a.vx * tx + a.vz * tz) / (v * d) >= Math.cos(RUSH_CONE)) return true;
    }
  }
  return false;
}

/** What `a` is to someone standing at (px, pz) now. */
export function kindOf(a: Actor, px: number, pz: number): Kind | null {
  if (!a.alive || a.pose === 'dead' || a.pose === 'sleep') return null;
  const arch = a.def.archetype;
  // the Guardian of the Vault is two kinds (order 8.3): squared up behind his shield he is a blade, and his shield bash
  // a rush; with the shield dropped he is a charger while a run is on him (its windup, the run, the stop at its end),
  // stone between his runs
  if (arch === 'guardian') {
    if (a.phase >= 2) return a.attack === 'gore' ? 'charge' : 'stone';
    return rushing(a, px, pz) ? 'charge' : 'blade';
  }
  if (STONE.has(arch)) return 'stone';
  if (rushing(a, px, pz)) return 'charge';
  if (ARMED.has(arch)) return 'blade';
  if (BEASTS.has(arch)) return Math.hypot(a.x - px, a.z - pz) <= PACK_NEAR ? 'pack' : 'many';
  return null;
}
