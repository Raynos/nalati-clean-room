// The stances (V2-PLAN 5 "Stances", V2-BUILD 7.5, order 3.4). A stance is
// data: its strikes, its guard, its own move, and the kind it is strong
// against (src/game/ai/kinds.ts). No new meter: a stance's strikes are heavy
// (V1's force of 0.7 and over) against its own kind and light against the
// rest, and against a boss its own kind takes a quarter more damage and
// nothing else. The first four, built and proven before any other:
//
//   Falcon's    quick cuts, one foe     parry, then a riposte      blade
//   Whirlwind   wide arcs, hit three    a turning step aside       pack
//   Impaler's   a long thrust           set the spear to a rush    charge
//   Herder's    sweeps that push        a step back                many
//
// Each stance's own move is V1's skill of the same name (src/game/data/
// skills.ts), unchanged. Stances are for foot fights only.

import type { Kind } from '../ai/kinds.ts';
import type { WeaponClass } from '../contract.ts';

export type Guard = 'parry' | 'sidestep' | 'set' | 'stepback';

export interface StanceDef {
  id: string;
  name: string;
  weapon: WeaponClass;
  /** its own move: V1's skill of the same name */
  skill: string;
  strong: Kind;
  /** how its plain strikes reach: arc (rad) and reach added to the swing's, and how many they may hit */
  strike: { arc: number; reach: number; max: number; push: number };
  guard: Guard;
}

/** A strike on its own kind is at least this heavy; on any other, at most this light (V1's heavy line is 0.7). */
export const HEAVY = 0.85;
export const LIGHT = 0.45;
/** Against a boss a stance's own kind takes this much more damage (and nothing else). */
export const BOSS_BONUS = 1.25;

/** Falcon's: a guard pressed this long, s, or less before the blow lands is a parry, and the riposte follows. */
export const PARRY_WINDOW = 0.18;
/** Impaler's: a rush inside this cone (full angle, rad) and this reach, m, runs onto the set spear. */
export const SET_CONE = (30 * Math.PI) / 180;
export const SET_REACH = 3.6;
/** Herder's: each sweep pushes what it hits back this far, m. */
export const HERD_PUSH = 2.5;
/** Whirlwind's and Herder's guards: the step, its length in time (s) and speed (m/s). */
export const STEP = { secs: 0.24, speed: 9 } as const;

export const STANCES: Record<string, StanceDef> = {
  falcon: {
    id: 'falcon', name: 'Falcon\'s', weapon: 'sabre', skill: 'sk_riposte', strong: 'blade',
    strike: { arc: 1.3, reach: 0, max: 1, push: 0 }, guard: 'parry',
  },
  whirlwind: {
    id: 'whirlwind', name: 'Whirlwind', weapon: 'sabre', skill: 'sk_whirlwind', strong: 'pack',
    strike: { arc: 2.8, reach: 0.2, max: 3, push: 0 }, guard: 'sidestep',
  },
  impaler: {
    id: 'impaler', name: 'Impaler\'s', weapon: 'spear', skill: 'sk_impale', strong: 'charge',
    strike: { arc: 0.6, reach: 1.2, max: 2, push: 0 }, guard: 'set',
  },
  herder: {
    id: 'herder', name: 'Herder\'s', weapon: 'spear', skill: 'sk_sweep', strong: 'many',
    strike: { arc: 2.4, reach: 0.4, max: 4, push: HERD_PUSH }, guard: 'stepback',
  },
};

const BY_SKILL = new Map(Object.values(STANCES).map((s) => [s.skill, s]));

/** The stance a weapon's skill slot stands for, or null (a skill that is not yet a stance stays a plain move). */
export function stanceFor(skillId: string | null | undefined): StanceDef | null {
  return skillId ? (BY_SKILL.get(skillId) ?? null) : null;
}

/** The force of a stance's strike on a thing of kind `k`, from the swing's own `force`. */
export function stanceForce(st: StanceDef, k: Kind | null, force: number): number {
  return k === st.strong ? Math.max(force, HEAVY) : Math.min(force, LIGHT);
}
