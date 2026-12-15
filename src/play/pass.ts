// The pass (order 4.5a; V2-PLAN 4 "The pass", V2-BUILD 7.11). A fight from the saddle is a pass: you ride a line
// by an enemy and strike as you go. Speed is the force, the line is the aim, and the moment is yours to pick.
// Each weapon wants its own pass: the lance a straight gallop head on, the sabre a canter alongside, either
// side, the axe a slow pass close in, the bow any gait and any direction, the javelin thrown ahead. A miss
// costs the turning circle: he is carried past on his line. A hard enough blow throws a rider, either one.
//
// Pure: no three.js. Combat asks it which side to strike, how hard the pass struck, and whether it threw him.

import { ARCADE } from '../game/pressure.ts';

/** A gallop, m/s (gait.ts GAIT_TABLE[3]): a pass's speed is measured against it. */
export const GALLOP = 14.8;

export type PassWeapon = 'lance' | 'sabre' | 'axe' | 'bow' | 'javelin';

/**
 * Each weapon's pass: `base` its force at a stand, `speed` what a full gallop adds, and `line` where along the
 * horse it wants the enemy (ahead: head on; side: abeam, either side; any).
 */
export const PASS: Record<PassWeapon, { base: number; speed: number; line: 'ahead' | 'side' | 'any' }> = {
  lance: { base: 0.2, speed: 1.05, line: 'ahead' },
  // (at its own pass, a canter abeam, a sabre's cut lands heavy: fight-body.ts FIGHT_BODY.heavy 0.7)
  sabre: { base: 0.4, speed: 0.55, line: 'side' },
  axe: { base: 0.5, speed: 0.28, line: 'side' },
  bow: { base: 0.35, speed: 0.3, line: 'any' },
  javelin: { base: 0.4, speed: 0.4, line: 'ahead' },
};

/** A blow this hard throws a rider from the saddle (his or yours). */
export const THROW = 0.85;
/**
 * A pass that strikes nothing at a canter or more: he is carried on his line for `secs`, turning at `turn` of his
 * rate. (Arcade, Jake's play 2026-12-15: it was 1.3 s at a quarter of his turn, a whiffed pass a long way round.)
 */
export const MISS = { speed: 7, secs: 0.6, turn: 0.5 };

/**
 * The joust as an arcade game (Jake's play, 2026-12-15: the riding "needs to feel way easier, stickier, and
 * arcadey"), on with ARCADE.on (pressure.ts). Without it the couched lance is held through COUCH of a 0.46 s thrust
 * (player.ts), 7 to 15 m from a raider at a gallop, 0.37 s: pressed late, the rider is thrown. With it, for the
 * player's lance only (raiders jousting each other are as they were):
 *  - pressed at a gallop it is held couched from the press for `hold` s, striking the first foe it meets;
 *  - it reaches `reach` m farther, and what it meets at a gallop is thrown (a near miss still strikes home);
 *  - a raider's lance does not throw a rider who has his lance in hand at a gallop: he takes the blow, not the fall.
 */
export const JOUST = { hold: 1.1, reach: 2.5 };
/** The joust's assist, or null when it is off. */
export const joust = (): typeof JOUST | null => (ARCADE.on ? JOUST : null);
/** A raider's lance throws this rider? (with the assist: not one with a lance in hand at a gallop) */
export const thrownBy = (unhorse: boolean, lanceInHand: boolean, speed: number): boolean =>
  unhorse && !(ARCADE.on && lanceInHand && Math.abs(speed) > 0.6 * GALLOP) && !(ARCADE.on && Math.abs(speed) > SADDLE.moving);

/**
 * Fighting from the saddle as an arcade game (2026-12-15 finish), on with ARCADE.on, for the player in the saddle
 * only (on foot, and foes against each other, as they were):
 *  - a swing or a lance turns to the nearest foe within `reach` m more than the weapon's and `arc` either side of
 *    his heading, and strikes the whole of `hitArc` round that line;
 *  - an arrow loosed from the saddle bends to the foe nearest his aim within `cone` of it and `bowR` m;
 *  - a wolf, or a man on foot, he rides over at `bowl` m/s or more is bowled over (`bowlR` m) and hurt;
 *  - moving (over `moving` m/s), no single blow throws him from the saddle.
 */
export const SADDLE = {
  reach: 3.5, arc: (150 * Math.PI) / 180, hitArc: 1.6, cone: (25 * Math.PI) / 180, bowR: 60, bowl: 7, bowlR: 2.2, moving: 1,
  /** close by (within `nearR` m), with nothing in the cone, the arrow bends to a foe within `nearCone` of the aim */
  nearR: 15, nearCone: 1.6,
};
/** A blow from the saddle carries the horse's pace: its worth is times 1 + `pace` * speed / GALLOP (twice at a gallop). */
export const SADDLE_PACE = 1;
/** The blow's worth from the saddle at `speed`: 1 with the assist off or on foot. */
export const saddlePower = (mounted: boolean, speed: number): number =>
  ARCADE.on && mounted ? 1 + SADDLE_PACE * Math.min(1, Math.abs(speed) / GALLOP) : 1;
/** The saddle's assist, or null when it is off. */
export const saddle = (): typeof SADDLE | null => (ARCADE.on ? SADDLE : null);
/** The foe a blow from the saddle turns to: the nearest within `range` m and `arc` of `yaw`, or null. */
export function saddleFoe<T extends { x: number; z: number }>(x: number, z: number, yaw: number, range: number, arc: number, foes: Iterable<T>): T | null {
  let best: T | null = null;
  let bd = range;
  for (const f of foes) {
    const dx = f.x - x, dz = f.z - z, d = Math.hypot(dx, dz);
    if (d < bd && Math.abs(bearing(yaw, dx, dz)) <= arc) {
      bd = d;
      best = f;
    }
  }
  return best;
}

/**
 * The arrow from the saddle's order among the foes within its cone (added to the angle off the aim, lower first): the
 * foe the step names (its kill objective's group), then one that is on him (has struck or is coming at him), then the
 * rest; a foe neither named nor on him is ranked behind every one that is.
 */
export function saddleRank(a: { group?: string; aggro?: boolean }, named: ReadonlySet<string>): number {
  if (a.group && named.has(a.group)) return 0;
  return a.aggro ? 10 : 20;
}
/** The groups the steps under way name to be killed (logic's active quests, their current step's kill objectives). */
export function namedGroups(active: readonly { id: string; step: number }[], quests: Record<string, { steps: readonly { objectives: readonly { type: string; group?: string }[] }[] }>): Set<string> {
  const out = new Set<string>();
  for (const q of active) for (const o of quests[q.id]?.steps[q.step]?.objectives ?? []) if (o.type === 'kill' && o.group) out.add(o.group);
  return out;
}

/** What the bowl needs of the foes and the sweep (encounters.ts Encounters.actors and melee). */
interface BowlFoe { x: number; z: number; alive: boolean; hidden?: boolean; mounted?: boolean; def: { archetype: string; tier?: string } }
/** What a horse at a canter rides down: a wolf, or a man on foot (not a beast of a boss, not the giant). */
const BOWLED = new Set(['raider', 'ghostRider', 'wight', 'wightArcher']);
const bowls = (a: BowlFoe): boolean =>
  a.def.archetype === 'wolf' || (!a.mounted && a.def.tier !== 'boss' && BOWLED.has(a.def.archetype));
interface BowlEnc<S> { actors: readonly BowlFoe[]; melee(s: S): unknown[] }
const bowled = new WeakMap<object, number>();
/**
 * A wolf ridden over at `SADDLE.bowl` m/s or more is bowled over: a blow at the horse's full force (and once a
 * second each). Returns how many were bowled now; nothing with the assist off.
 */
export function bowlWolves<S>(enc: BowlEnc<S>, r: { x: number; y: number; z: number; yaw: number; speed: number; mounted: boolean }, time: number,
  sweep: (yaw: number, range: number) => S): number {
  const SA = saddle();
  if (!SA || !r.mounted || Math.abs(r.speed) < SA.bowl) return 0;
  let n = 0;
  for (const a of enc.actors) {
    if (!a.alive || a.hidden || !bowls(a)) continue;
    const dx = a.x - r.x, dz = a.z - r.z, d = Math.hypot(dx, dz);
    if (d > SA.bowlR || time - (bowled.get(a) ?? -9) < 1) continue;
    bowled.set(a, time);
    n += enc.melee(sweep(Math.atan2(dx, dz), d + 0.5)).length;
  }
  return n;
}

/** Where the enemy lies off the horse's heading `yaw`: rad, 0 dead ahead, + to his right, - to his left. */
export function bearing(yaw: number, dx: number, dz: number): number {
  // ahead is (sin yaw, cos yaw); his right is (-cos yaw, sin yaw) in this world's turn (yaw grows to the left)
  const ahead = dx * Math.sin(yaw) + dz * Math.cos(yaw);
  const right = -dx * Math.cos(yaw) + dz * Math.sin(yaw);
  return Math.atan2(right, ahead);
}

/** The side to strike to: +1 his right, -1 his left, 0 ahead (within 35 degrees of the line). */
export function strikeSide(b: number): -1 | 0 | 1 {
  if (Math.abs(b) < 0.6) return 0;
  return b > 0 ? 1 : -1;
}

/** How well the enemy's bearing `b` fits what the weapon's pass wants, 0..1. */
export function lineFit(w: PassWeapon, b: number): number {
  const line = PASS[w].line;
  if (line === 'any') return 1;
  if (line === 'ahead') return Math.max(0, Math.cos(b));
  // a side pass wants the whole flank, from his shoulder to his quarters (the hocks): full from 30 degrees off
  // the line to 150, less toward dead ahead and dead behind
  return Math.min(1, Math.abs(Math.sin(b)) / 0.5);
}

/**
 * The force of a pass: the weapon's own, rising with the speed (m/s) and with how well the line fits. A pass that
 * is not the weapon's own still strikes, at 40% of what the speed gives it.
 */
export function passForce(w: PassWeapon, speed: number, b: number): number {
  const P = PASS[w];
  const v = Math.min(1.15, Math.max(0, Math.abs(speed) / GALLOP));
  return (P.base + P.speed * v) * (0.4 + 0.6 * lineFit(w, b));
}

/**
 * The javelin's pass (order 7.2; V2-PLAN 4: "thrown ahead from close in, to stop a charge"). Thrown from the saddle
 * it carries the horse's speed, and a rider charging at it brings his own: `closing` is what closes the thrower and
 * the mark along the throw, m/s, and `b` where the throw goes off the horse's heading. Thrown ahead at a gallop, or
 * into a charge, it throws a rider; thrown abeam or from a stand it is only the arm's.
 */
export function javelinForce(closing: number, b: number): number {
  return passForce('javelin', closing, b);
}

/** Does a blow of this force throw a rider? */
export const throws = (force: number): boolean => force >= THROW;

/** The weapon's pass for a weapon class in the saddle: the spear at a gallop is the lance. */
export function passWeapon(cls: string, speed: number): PassWeapon {
  if (cls === 'spear') return Math.abs(speed) > 0.6 * GALLOP ? 'lance' : 'sabre';
  if (cls === 'axe' || cls === 'bow' || cls === 'javelin') return cls;
  return 'sabre';
}

/**
 * The turn of a pass that missed: the rein asks `want`, and he is carried on his line `yaw`, turning at MISS.turn
 * of the rate asked while `missT` (s) lasts. Returns the heading to ask.
 */
export function carriedPast(yaw: number, want: number, missT: number): number {
  if (missT <= 0) return want;
  const d = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw));
  return yaw + d * MISS.turn;
}
