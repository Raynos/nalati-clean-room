// The save's keys and the checks a save must pass before the game trusts it (docs/SAVES.md).
// Pure TypeScript: no DOM, no physics. logic.ts reads and writes the save through these.

import type { EquipSlot, Medal, QuestProgress } from './contract.ts';
import type { Buff } from './progression.ts';

/** The save. v2: the envelope carries the world stamp (docs/SAVES.md). */
export const SAVE_KEY = 'nalati.save.v2';
/**
 * The save's second copy (order 4.7a): the last save that read back whole, kept as each new one is written. A save
 * that will not read (a write cut off, storage spoiled) is put back from it.
 */
export const SAVE_BACKUP_KEY = 'nalati.save.v2.b';
/** What a save written to a file says it is: { nalati: SAVE_FILE_MARK, ...the envelope } (order 4.7a). */
export const SAVE_FILE_MARK = 'nalati-journey';
/**
 * Keys older builds wrote that hold progress or a position. Removed on boot, before anything reads a
 * save, so every player starts clean once on this build (nalati.save.v1 held a raw x/z that was put
 * back into whatever world loaded it). Preferences (nalati.settings) are kept.
 */
export const LEGACY_SAVE_KEYS: readonly string[] = ['nalati.save.v1'];
/** Pure preferences: look speed, invert, volume, graphics. Never wiped by a new game or a nuke. */
export const SETTINGS_KEY = 'nalati.settings';

export interface KeyStore {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}

/** Remove this room's legacy save keys (never another room's: every room shares the one origin). Returns the keys removed. */
export function nukeLegacySaves(store: KeyStore): string[] {
  const gone: string[] = [];
  for (const k of LEGACY_SAVE_KEYS) {
    try {
      if (store.getItem(k) !== null) gone.push(k);
      store.removeItem(k);
    } catch {
      // storage refused: nothing to remove
    }
  }
  return gone;
}

/**
 * A new journey: this room's save keys go, its settings and every other room's keys stay. A save a newer
 * build wrote (version above `version`) stays too: an older cached build never deletes it.
 */
export function clearOwnSaves(store: KeyStore, version = Number.POSITIVE_INFINITY): void {
  for (const k of [SAVE_KEY, SAVE_BACKUP_KEY, ...LEGACY_SAVE_KEYS]) {
    try {
      const raw = k === SAVE_KEY || k === SAVE_BACKUP_KEY ? store.getItem(k) : null;
      const v = raw ? (JSON.parse(raw) as { v?: unknown } | null)?.v : undefined;
      if (typeof v === 'number' && v > version) continue;
    } catch {
      // not JSON: an unreadable save goes
    }
    try {
      store.removeItem(k);
    } catch {
      // storage refused
    }
  }
}

// ------------------------------------------------------------ field checks

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
/** A finite number in [lo, hi], else `d`. */
export const num = (v: unknown, d: number, lo = -Infinity, hi = Infinity): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;
const strs = (v: unknown, keep: (s: string) => boolean = () => true): string[] =>
  Array.isArray(v) ? [...new Set(v.filter((s): s is string => typeof s === 'string' && keep(s)))] : [];
/** A record of finite numbers (unknown keys dropped when `keep` says so). */
const nums = (v: unknown, keep: (k: string) => boolean = () => true, lo = -Infinity): Record<string, number> => {
  const out: Record<string, number> = {};
  if (!isObj(v)) return out;
  for (const [k, x] of Object.entries(v)) if (keep(k) && typeof x === 'number' && Number.isFinite(x) && x >= lo) out[k] = x;
  return out;
};

const MEDALS: readonly Medal[] = ['none', 'bronze', 'silver', 'gold'];
const SLOTS: readonly EquipSlot[] = ['melee', 'ranged', 'coat', 'hat', 'boots', 'charm', 'saddle', 'bridle', 'blanket'];
const BUFF_STATS: readonly Buff['stat'][] = ['attack', 'defense', 'speed'];

/** What a saved state is checked against: the ids this build knows. */
export interface SaveIds {
  item(id: string): boolean;
  /** Steps of a quest, or 0 when this build has no such quest; objectives(step) counts per step. */
  quest(id: string): { steps: number; objectives(step: number): number } | null;
  activity(id: string): boolean;
  poi(id: string): boolean;
  maxLevel: number;
}

/** The progress half of a save, as logic.ts keeps it (structurally the same as logic's SaveState). */
export interface SavedProgress {
  level: number;
  xp: number;
  tenge: number;
  bag: Record<string, number>;
  gear: Partial<Record<EquipSlot, string>>;
  buffs: Buff[];
  quests: Record<string, QuestProgress>;
  completions: Record<string, number>;
  tracked: string | null;
  flags: string[];
  discovered: string[];
  pickups: string[];
  pickupKinds: Record<string, number>;
  medals: Record<string, Medal>;
  best: Record<string, number>;
  board: string[];
  stock: Record<string, number>;
  happenings: Record<string, number>;
  kills: Record<string, number>;
  blobs: Record<string, unknown>;
  playTime: number;
  /** Days of the clock since the game began (orders 5.4, 5.5, 5.7). */
  day: number;
  /** The day the board was dealt, and the jobs done from it that day. */
  boardDay: number;
  boardDone: string[];
  /** Results the valley keeps (a call's outcome), and the clock's hour (day * 24 + hour) each is kept until. */
  kept: Record<string, string>;
  keptUntil: Record<string, number>;
}

/**
 * A saved state made safe: every field the right type, numbers finite, ids this build knows (unknown
 * items, quests, activities and places dropped), enums in range. Missing fields come from `fresh`.
 * Never throws on any JSON value.
 */
export function sanitizeProgress(raw: unknown, fresh: SavedProgress, ids: SaveIds): SavedProgress {
  const r = isObj(raw) ? raw : {};
  const quests: Record<string, QuestProgress> = {};
  if (isObj(r.quests)) {
    for (const [id, p] of Object.entries(r.quests)) {
      const q = ids.quest(id);
      if (!q || !isObj(p)) continue;
      const step = num(p.step, -1);
      if (!Number.isInteger(step) || step < 0 || step >= q.steps) continue;
      const counts = Array.isArray(p.counts) ? p.counts : [];
      const need = q.objectives(step);
      quests[id] = { id, step, done: p.done === true, counts: Array.from({ length: need }, (_, i) => Math.max(0, Math.floor(num(counts[i], 0)))) };
    }
  }
  const gear: Partial<Record<EquipSlot, string>> = {};
  const rg = isObj(r.gear) ? r.gear : r.gear === undefined ? fresh.gear : {};
  for (const s of SLOTS) {
    const id = (rg as Record<string, unknown>)[s];
    if (typeof id === 'string' && ids.item(id)) gear[s] = id;
  }
  const buffs: Buff[] = [];
  if (Array.isArray(r.buffs)) {
    for (const b of r.buffs) {
      if (!isObj(b) || !BUFF_STATS.includes(b.stat as Buff['stat']) || typeof b.source !== 'string') continue;
      const left = num(b.left, 0, 0, 3600);
      if (left > 0) buffs.push({ stat: b.stat as Buff['stat'], amount: num(b.amount, 0), left, source: b.source });
    }
  }
  const medals: Record<string, Medal> = {};
  if (isObj(r.medals)) for (const [k, m] of Object.entries(r.medals)) if (ids.activity(k) && MEDALS.includes(m as Medal)) medals[k] = m as Medal;
  const has = (k: string): boolean => k in r;
  return {
    level: Math.max(1, Math.min(ids.maxLevel, Math.floor(num(r.level, fresh.level)))),
    xp: num(r.xp, fresh.xp, 0),
    tenge: Math.floor(num(r.tenge, fresh.tenge, 0)),
    bag: has('bag') ? nums(r.bag, ids.item, 1) : { ...fresh.bag },
    gear,
    buffs,
    quests,
    completions: nums(r.completions, (k) => !!ids.quest(k), 0),
    tracked: typeof r.tracked === 'string' && quests[r.tracked] ? r.tracked : null,
    flags: strs(r.flags),
    discovered: has('discovered') ? strs(r.discovered, ids.poi) : [...fresh.discovered],
    pickups: strs(r.pickups),
    pickupKinds: nums(r.pickupKinds, () => true, 0),
    medals,
    best: nums(r.best, ids.activity),
    board: strs(r.board, (k) => !!ids.quest(k)),
    stock: nums(r.stock, () => true, 0),
    happenings: nums(r.happenings, (k) => !!ids.quest(k), 0),
    kills: nums(r.kills, () => true, 0),
    blobs: isObj(r.blobs) ? { ...r.blobs } : {},
    playTime: num(r.playTime, 0, 0),
    day: Math.floor(num(r.day, 0, 0)),
    boardDay: Math.floor(num(r.boardDay, -1)),
    boardDone: strs(r.boardDone, (k) => !!ids.quest(k)),
    kept: isObj(r.kept) ? Object.fromEntries(Object.entries(r.kept).filter((e): e is [string, string] => typeof e[1] === 'string')) : {},
    keptUntil: nums(r.keptUntil),
  };
}

/** Where the rider stood, as the save keeps it (x/z on the surface; y is always taken from the ground). */
export interface Where {
  x: number;
  z: number;
  yaw: number;
  hour: number;
  hp: number;
  /** He was in the saddle: the load wakes him there, his horse under him (Gate 4: a mounted save woke on foot). */
  mounted: boolean;
}

/** The saved place, or null when any of it is not a finite number. yaw, hour and hp fall back when bad; a save from before `mounted` wakes on foot. */
export function readWhere(v: unknown): Where | null {
  if (!isObj(v)) return null;
  const x = v.x;
  const z = v.z;
  if (typeof x !== 'number' || typeof z !== 'number' || !Number.isFinite(x) || !Number.isFinite(z)) return null;
  return { x, z, yaw: num(v.yaw, 0), hour: num(v.hour, Number.NaN), hp: num(v.hp, Number.NaN), mounted: v.mounted === true };
}
