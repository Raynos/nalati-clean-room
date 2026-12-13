// Your name and your yurt (order 5.8; V2-PLAN P6, "Your name", "Your yurt").
//
// The name: the camp's regard is one thing, told by what people call you. You arrive as Kenzhe's child and are
// renamed three times, at the stallion, at the mares brought home and at the storm. Each name opens something: a
// seat at the elder's fire, the right to ride for Aq Bulaq at the feast, the smith's best tack; and how many riders
// answer the horn at the end goes with the name. Deeds move it, at their beats; kills alone never do. A name is a
// flag (name:1 to name:3), so it is in the save as every flag is.
//
// The yurt: raised for you when the mares come home (chapter 7; until chapter 7 is built, when chapter 6 is done).
// It holds your bed (wait for dusk, night or morning), your chest, the rack where his tack hangs and a wall for
// what you have won. You strike it and pitch it yourself. It is one blob in the save ('yurt'); what is in the
// chest, on the rack and on the wall has left the bag and comes back to it when taken.
//
// Pure: it reaches the game only through Logic. The game shows the names and the yurt (src/play/game.ts).

import type { ItemDef } from './contract.ts';
import type { Logic } from './logic.ts';

// ---------------------------------------------------------------- the name

export interface NameDef {
  rank: number;
  /** what the camp calls you */
  name: string;
  /** the chapter whose end gives it ('' for the name you arrive with) */
  beat: string;
  /** what it opens: a key for opens(), and its words */
  opens: '' | 'fire' | 'feast' | 'smith';
  word: string;
  /** who gives it, and the line they say */
  who: string;
  line: string;
}

export const NAMES: readonly NameDef[] = [
  { rank: 0, name: "Kenzhe's child", beat: '', opens: '', word: '', who: '', line: '' },
  {
    rank: 1, name: 'The One Who Stayed On', beat: 'mq_horse', opens: 'fire', word: "a seat at the elder's fire", who: 'elder',
    line: 'Three stallions, and you stayed on the one who wanted you off. Sit by my fire. That is your place now.',
  },
  {
    // the mares are chapter 7 (Riders in Red, not built yet): until it is, chapter 6's end stands for them
    rank: 2, name: 'Bringer of the Mares', beat: 'mq_eagle', opens: 'feast', word: 'the right to ride for Aq Bulaq at the feast', who: 'elder',
    line: 'The mares are home and the camp has raised you a yurt. At the feast you ride for Aq Bulaq.',
  },
  {
    rank: 3, name: 'Storm-Rider', beat: 'mq_storm', opens: 'smith', word: "the smith's best tack", who: 'smith',
    line: 'They say you rode through it. Come to the forge. What I keep under the cloth is yours to buy.',
  },
];
/** the chapter that raises your yurt (the mares brought home; chapter 6 until chapter 7 is built) */
export const YURT_BEAT = 'mq_eagle';
/** how many riders answer the horn at the end, by your name's rank */
export const HORN_RIDERS: readonly number[] = [3, 5, 8, 12];

const flagOf = (rank: number): string => 'name:' + rank;

/** Your name's rank: the highest given (0 until the stallion). */
export function nameRank(L: Logic): number {
  let r = 0;
  for (const n of NAMES) if (n.rank > 0 && L.hasFlag(flagOf(n.rank))) r = Math.max(r, n.rank);
  return r;
}
export const calledName = (L: Logic): string => NAMES[nameRank(L)].name;
/** Whether your name has opened this: the elder's fire, the feast, the smith's best tack. */
export function opens(L: Logic, what: NameDef['opens']): boolean {
  const n = NAMES.find((x) => x.opens === what);
  return !!n && nameRank(L) >= n.rank;
}
export const hornRiders = (L: Logic): number => HORN_RIDERS[nameRank(L)];

/**
 * A chapter is done: the name its beat gives, or null. Every name before it is given too (a save from before the
 * names, or one that skipped a beat, comes up to where it stands).
 */
export function giveName(L: Logic, questId: string): NameDef | null {
  const n = NAMES.find((x) => x.beat === questId);
  if (!n || L.hasFlag(flagOf(n.rank))) return null;
  for (const m of NAMES) if (m.rank > 0 && m.rank <= n.rank && !L.hasFlag(flagOf(m.rank))) L.setFlag(flagOf(m.rank));
  return n;
}

/** On load: the names a save has earned by its finished chapters but was never given (quietly). */
export function settleNames(L: Logic): void {
  for (const n of NAMES) if (n.beat && L.completions(n.beat) > 0) giveName(L, n.beat);
  if (L.completions(YURT_BEAT) > 0) raiseYurt(L);
}

// ---------------------------------------------------------------- the yurt

export interface YurtAt {
  x: number;
  z: number;
  /** the door's facing */
  yaw: number;
}
export interface Yurt {
  raised: boolean;
  /** where it stands, or null while struck (carried on the horse) */
  at: YurtAt | null;
  /** the chest: item id to count */
  chest: Record<string, number>;
  /** the rack: tack hung there */
  rack: string[];
  /** the wall: what you have won */
  wall: string[];
}
const KEY = 'yurt';
/** where the camp raises it: in the ring, between the yurts at (11, 103) and (41, 121), the door toward the fire */
export const YURT_HOME: YurtAt = { x: 26, z: 116, yaw: Math.atan2(36 - 26, 96 - 116) };
/** within this of its middle, the yurt's prompt is offered */
export const YURT_REACH = 4.5;
/** its footprint: another yurt or a pitched one keeps this far off */
export const YURT_R = 3.2;

const blank = (): Yurt => ({ raised: false, at: null, chest: {}, rack: [], wall: [] });

/** The yurt as the save has it (a blank one before it is raised; anything spoiled is dropped). */
export function yurt(L: Logic): Yurt {
  const b = L.getBlob<Partial<Yurt>>(KEY);
  const y = blank();
  if (!b || typeof b !== 'object') return y;
  y.raised = b.raised === true;
  const a = b.at;
  if (a && typeof a === 'object' && [a.x, a.z, a.yaw].every((v) => typeof v === 'number' && Number.isFinite(v))) y.at = { x: a.x, z: a.z, yaw: a.yaw };
  if (b.chest && typeof b.chest === 'object') for (const [k, v] of Object.entries(b.chest)) if (L.data.items[k] && typeof v === 'number' && v > 0) y.chest[k] = Math.floor(v);
  const ids = (v: unknown, kind: ItemDef['kind']): string[] => (Array.isArray(v) ? v.filter((k): k is string => typeof k === 'string' && L.data.items[k]?.kind === kind) : []);
  y.rack = ids(b.rack, 'tack');
  y.wall = ids(b.wall, 'trophy');
  return y;
}
const put = (L: Logic, y: Yurt): void => L.setBlob(KEY, y);

/** The camp raises your yurt at home (once; a raised yurt is left where it is). */
export function raiseYurt(L: Logic): boolean {
  const y = yurt(L);
  if (y.raised) return false;
  y.raised = true;
  y.at = { ...YURT_HOME };
  put(L, y);
  return true;
}
/** Strike it: it is carried until pitched again. */
export function strikeYurt(L: Logic): boolean {
  const y = yurt(L);
  if (!y.raised || !y.at) return false;
  y.at = null;
  put(L, y);
  return true;
}
/** Pitch it where you stand (the game says whether the ground will take it). */
export function pitchYurt(L: Logic, at: YurtAt): boolean {
  const y = yurt(L);
  if (!y.raised || y.at || ![at.x, at.z, at.yaw].every(Number.isFinite)) return false;
  y.at = { x: at.x, z: at.z, yaw: at.yaw };
  put(L, y);
  return true;
}
/** Whether a place is beside the pitched yurt's door. */
export function atYurt(L: Logic, x: number, z: number): boolean {
  const a = yurt(L).at;
  return !!a && Math.hypot(x - a.x, z - a.z) < YURT_REACH;
}

/** From the bag into the chest. */
export function chestPut(L: Logic, itemId: string, n = 1): boolean {
  const y = yurt(L);
  if (!y.at || n < 1 || L.data.items[itemId]?.kind === 'quest' || !L.remove(itemId, n)) return false;
  y.chest[itemId] = (y.chest[itemId] ?? 0) + n;
  put(L, y);
  return true;
}
/** From the chest into the bag. */
export function chestTake(L: Logic, itemId: string, n = 1): boolean {
  const y = yurt(L);
  if (!y.at || n < 1 || (y.chest[itemId] ?? 0) < n) return false;
  y.chest[itemId] -= n;
  if (y.chest[itemId] <= 0) delete y.chest[itemId];
  put(L, y);
  L.add(itemId, n);
  return true;
}
/** Hang tack from the bag on the rack. */
export function rackHang(L: Logic, itemId: string): boolean {
  const y = yurt(L);
  if (!y.at || L.data.items[itemId]?.kind !== 'tack' || !L.remove(itemId, 1)) return false;
  y.rack.push(itemId);
  put(L, y);
  return true;
}
/** Take tack from the rack into the bag (an empty slot on him takes it straight away). */
export function rackTake(L: Logic, itemId: string): boolean {
  const y = yurt(L);
  const i = y.rack.indexOf(itemId);
  if (!y.at || i < 0) return false;
  y.rack.splice(i, 1);
  put(L, y);
  L.add(itemId, 1);
  return true;
}
/** Hang a trophy from the bag on the wall. */
export function wallHang(L: Logic, itemId: string): boolean {
  const y = yurt(L);
  if (!y.at || L.data.items[itemId]?.kind !== 'trophy' || !L.remove(itemId, 1)) return false;
  y.wall.push(itemId);
  put(L, y);
  return true;
}
/** Take a trophy down from the wall. */
export function wallTake(L: Logic, itemId: string): boolean {
  const y = yurt(L);
  const i = y.wall.indexOf(itemId);
  if (!y.at || i < 0) return false;
  y.wall.splice(i, 1);
  put(L, y);
  L.add(itemId, 1);
  return true;
}

/** the camp's own yurts (src/world/props.ts: the elder's, the healer's and the ring): yours stands clear of them */
export const CAMP_YURTS: ReadonlyArray<readonly [number, number, number]> = [
  [46, 80, 3.7], [54, 112, 2.7], [19, 76, 2.9], [61, 92, 2.8], [41, 121, 2.8], [11, 103, 2.9], [30, 66, 2.6],
];
/** the steepest ground a yurt is pitched on (radians, over its footprint) */
export const PITCH_SLOPE = 0.2;

/**
 * Whether the yurt can be pitched here, and if not, why (in a player's words); '' when it can. The ground is asked
 * through `slope` (radians) and `wet` (water underfoot); the camp's yurts keep their room.
 */
export function pitchWhy(x: number, z: number, ground: { slope(x: number, z: number): number; wet(x: number, z: number): boolean }): string {
  for (const [cx, cz, r] of CAMP_YURTS) if (Math.hypot(x - cx, z - cz) < r + YURT_R + 1) return 'Too near another yurt';
  for (let i = 0; i <= 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const px = i === 6 ? x : x + Math.cos(a) * YURT_R, pz = i === 6 ? z : z + Math.sin(a) * YURT_R;
    if (ground.wet(px, pz)) return 'The ground is wet here';
    if (ground.slope(px, pz) > PITCH_SLOPE) return 'The ground is too steep here';
  }
  return '';
}
