// The rules half of the game behind one facade. Pure TypeScript: it listens to
// the presentation's facts on the bus, keeps the player's progress, and emits
// what to show. Positions, HP bars and timing stay in the presentation.

import type {
  Bus, DerivedStats, DialogueLine, EnemyDef, EquipSlot, HitInfo, ItemDef, Medal, NpcDef, Objective, QuestDef,
  QuestProgress, QuestReward, SkillDef, SpawnGroup, TimePhase, WeaponClass, WorldQuery,
} from './contract.ts';
import { makeRng } from '../core/math.ts';
import { landNear, unpackLand } from '../core/world-stamp.ts';
import { POIS } from '../world/layout.ts';
import { DATA, type GameData } from './data/index.ts';
import { stackOf } from './data/items.ts';
import { MEDAL_RANK } from './data/activities.ts';
import { GATHER, HEALER, MILKING } from './data/gathering.ts';
import { SIDE_FATES, sideOffered } from './data/quests-side.ts';
import { CHAIN_INSERTS, RETIRED_BOUNTIES, TABLE } from './data/quests-chapters.ts';
import { POINT_FLAG, SUMMER_FLAG } from './summer.ts';
import { SAVE_BACKUP_KEY, SAVE_FILE_MARK, SAVE_KEY, type SaveIds, sanitizeProgress } from './saves.ts';
import { SHIPPED_LANDS } from './shipped-lands.ts';
import {
  type Buff, MAX_LEVEL, XP_TO_NEXT, arrivalLevel, computeDamageToEnemy, computeDamageToPlayer, deriveStats, gearScore,
  levelMult, ridePay, sideCap, sidePay, weaponSlot, xpBonus, xpForLevel, xpLevelFactor,
} from './progression.ts';

export { LEGACY_SAVE_KEYS, SAVE_KEY } from './saves.ts';
/**
 * The save envelope's version: { v, world, savedAt, state }. Bump it when the shape of `state` changes,
 * and either migrate the old shape in load() or let it be dropped (docs/SAVES.md).
 * v2: the envelope carries the world stamp; v1 saves (key nalati.save.v1) are removed on boot.
 */
export const SAVE_VERSION = 2;
const AUTOSAVE_EVERY = 30;
/** The flag of a save on the levels to 20 (order 8.8): one without it is carried over once by carryLevels. */
export const LEVELS_20 = 'levels:20';

// ------------------------------------------------------------ public shapes

export interface StorageLike {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}

export interface TalkOption {
  /** 'accept:<questId>', 'vendor', 'activity:<activityId>', 'rest', 'via:<crossing>' (order 7.7) or 'bye'. */
  id: string;
  label: string;
  kind: 'accept' | 'turnin' | 'vendor' | 'activity' | 'rest' | 'choice' | 'bye';
}
export interface TalkResult { npc: NpcDef; lines: DialogueLine[]; options: TalkOption[] }
/** `verb`: the bindable thing (core/input.ts BINDABLE id) the step asks of the hands, so a HUD can name its key */
export interface ObjectiveLine { text: string; have: number; need: number; done: boolean; verb?: string }

/**
 * What a step asks of the hands, where one key does it (Gate 4, B20: a rider on keys found the lock in the pause
 * panel): mounting is the use key, the eagle's mark and stoop the eagle's, a fight on foot the next enemy's lock,
 * getting down at the grass the ease held at a stand.
 */
export function stepVerb(o: Objective): string | undefined {
  switch (o.type) {
    case 'mount': return 'use';
    case 'eagle_mark': case 'eagle_strike': return 'eagle';
    case 'kill': return o.foot ? 'target' : undefined;
    case 'flag': return o.flag === 'wolves:down' ? 'dodge' : undefined;
    default: return undefined;
  }
}
export type QuestStatus = 'locked' | 'available' | 'active' | 'done';
export interface UseEffect { item: ItemDef; heal: number; buff?: ItemDef['buff'] }
export interface LootRoll { items: Array<{ item: string; count: number }>; tenge: number }
export interface BagEntry { item: ItemDef; count: number }
export interface TradeResult { ok: boolean; reason?: string; tenge?: number }
export type { Buff } from './progression.ts';

export interface LogicOptions {
  /** Seed for loot, crit and spread rolls (default: Math.random). */
  seed?: number;
  /**
   * The stamp of the solid world this build put together (core/world-stamp.ts). Written into every
   * save; a save written in any other world keeps its progress but loses its place ('where').
   */
  world?: string;
  /**
   * The stamp of the same world without the flora whose number the graphics tier sets (trees and
   * boulders). A save whose world stamp differs but whose core matches (a tier change, the zoom or the
   * monitor flipping 'auto') keeps its place: the load puts it on open ground in the forest it finds.
   */
  core?: string;
  /**
   * The land round a place in this build (core/world-stamp.ts landNear). A save whose stamps both differ
   * still keeps its place when the land round it is the land it was written on (its where.land, or for a
   * shipped build's save its core's line in shipped-lands.ts): only solids changed there, and the load
   * puts it on the nearest open ground.
   */
  land?: (x: number, z: number) => string;
}

/** Everything that is saved. */
export interface SaveState {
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
  day: number;
  boardDay: number;
  boardDone: string[];
  kept: Record<string, string>;
  keptUntil: Record<string, number>;
}

export interface Logic {
  /** All content tables (items, skills, enemies, spawns, npcs, quests, happenings, activities). */
  readonly data: GameData;

  // ---- progression
  /** Current level, 1..15. */
  readonly level: number;
  /** XP into the current level. */
  readonly xp: number;
  /** XP needed for the next level (0 at the cap). */
  readonly xpToNext: number;
  /** Purse. */
  readonly tenge: number;
  /** Level + gear + buffs. */
  stats(): DerivedStats;
  /** Grant XP (applies the gear XP bonus), levelling up as needed. */
  addXp(amount: number): void;
  /**
   * The xp a quest's reward pays now, before the gear's bonus (order 8.8: side work's is cut past the side cap while a
   * chapter is in hand); `paid`: what it paid when last finished.
   */
  rewardXp(questId: string, paid?: boolean): number;
  /** Add (or with a negative amount, spend) tenge; false if the purse is too thin. */
  addTenge(amount: number): boolean;
  /** Damage the player deals to `def` for a hit the presentation detected. */
  damageToEnemy(def: EnemyDef, hit: HitInfo): { amount: number; crit: boolean };
  /** Damage `def` deals to the player for an attack of `power` (1 = normal, 2 = heavy). */
  damageToPlayer(def: EnemyDef, power: number): number;
  /** Damage of an eagle strike on `def` (scales with player level). */
  eagleDamage(def: EnemyDef): number;

  // ---- inventory & gear
  /** Put items in the bag (emits item:gain; fills an empty gear slot automatically). */
  add(itemId: string, count?: number): void;
  /** Take items out of the bag; false if there are not enough. */
  remove(itemId: string, count?: number): boolean;
  /** How many of an item are in the bag (equipped gear not counted). */
  count(itemId: string): number;
  /** Bag contents, split into stacks and sorted (kind, rarity, level, name). */
  list(): BagEntry[];
  /** Equip a bag item into its slot (weapons: 'melee' or 'ranged'). */
  equip(itemId: string): boolean;
  /** Move the item in `slot` back to the bag. */
  unequip(slot: EquipSlot): boolean;
  /** Item in a gear slot. */
  equipped(slot: EquipSlot): ItemDef | undefined;
  /** Equip the best usable item for every slot (keeps the melee weapon class if given). */
  autoEquip(meleeClass?: WeaponClass): void;
  /** Drink/eat a consumable: removes one, applies its buff, returns what to apply (heal = fraction of max HP). */
  use(itemId: string): UseEffect | null;
  /** Active buffs with seconds left. */
  buffs(): readonly Buff[];
  /** Buy from an NPC vendor. */
  buy(npcId: string, itemId: string, count?: number): TradeResult;
  /** Sell bag items to any vendor (quest items cannot be sold). */
  sell(itemId: string, count?: number): TradeResult;
  /** Unit price to buy from or sell to a vendor. */
  price(itemId: string, mode: 'buy' | 'sell'): number;
  /** Vendor stock left (Infinity when unlimited, 0 when not sold). */
  stockLeft(npcId: string, itemId: string): number;
  /** Milk the camp's mares (order 5.12a): kumis into the bag once a day; how much (0 when they are milked already). */
  milk(): number;

  // ---- skills
  /** Skills of a weapon class unlocked at the current level. */
  skillsFor(weaponClass: WeaponClass): SkillDef[];

  // ---- loot
  /** Roll an enemy's loot table (does not grant it). */
  rollLoot(def: EnemyDef): LootRoll;

  // ---- quests
  /** Where a quest stands for this player. */
  questState(id: string): QuestStatus;
  /** Progress record of an active or finished quest. */
  progress(id: string): QuestProgress | undefined;
  /** Active (not finished) quests, main first. */
  active(): QuestProgress[];
  /** Id of the quest shown in the tracker. */
  readonly tracked: string | undefined;
  /** Choose the tracked quest (undefined = auto: the main quest). */
  track(id: string | undefined): void;
  /** Accept an available quest; false if locked/active/done. */
  accept(id: string): boolean;
  /** Drop an active side quest, bounty or happening (main quests cannot be dropped). */
  abandon(id: string): boolean;
  /** Tracker lines for the quest's current step. */
  objectiveLines(questId: string): ObjectiveLine[];
  /** Compass target (POI id or SpawnGroup id) for the tracked quest. */
  marker(): string | undefined;
  /** Compass target for a given quest's current step. */
  markerFor(questId: string): string | undefined;
  /** How many times a quest has been completed. */
  completions(questId: string): number;
  /** Start a happening (presentation decides when); false if not allowed now. */
  startHappening(id: string): boolean;
  /** Seconds left on an active happening. */
  happeningLeft(id: string): number | undefined;

  // ---- conversations
  /** Open a conversation: progresses talk objectives, returns lines and choices. */
  talk(npcId: string): TalkResult;
  /** Pick a conversation option. Returns the next page, or null to close (UI then opens vendor/activity/rest). */
  choose(npcId: string, optionId: string): TalkResult | null;
  /** Display name for a dialogue speaker id (npc, enemy or 'player'). */
  speaker(who: string): string;

  // ---- bounties
  /**
   * The board (order 5.7): three jobs dealt each day of the clock from the pool of bounties and everyday jobs
   * (active ones stay until done). A job done is replaced by one not yet up that day.
   */
  bountyBoard(): QuestDef[];

  // ---- the days of the clock (orders 5.4, 5.5, 5.7)
  /** Days of the clock since the game began. */
  readonly day: number;
  /** The sky's hour, given each frame: an hour earlier than the last one given is the next day. */
  clock(hour: number): void;
  /** Keep a result in the valley for `days` days of the clock (24 hours each) (a call's outcome: the flock whole, the foals out). */
  keep(key: string, value: string, days?: number): void;
  /** A result the valley still keeps, or undefined once its days are up. */
  kept(key: string): string | undefined;

  // ---- activities
  /** Best medal won in an activity. */
  medal(activityId: string): Medal;
  /** Best score (lowest time, or highest kokpar points). */
  bestScore(activityId: string): number | undefined;

  // ---- discovery & world
  /** POIs the player has found (known ones included). */
  discovered(): string[];
  /** Whether a POI has been found. */
  isDiscovered(poi: string): boolean;
  /** Whether a world pickup (by its unique id) has already been taken. */
  pickedUp(id: string): boolean;
  /** How many pickups of a kind the player has taken. */
  pickupCount(kind: string): number;
  /** Whether a spawn group should be in the world right now. */
  spawnActive(group: SpawnGroup, phase?: TimePhase): boolean;
  /** All spawn groups that should be in the world right now. */
  activeSpawns(phase?: TimePhase): SpawnGroup[];

  // ---- flags
  /** Whether a story flag is set. */
  hasFlag(flag: string): boolean;
  /** Set a story flag (emits flag:set the first time). */
  setFlag(flag: string): void;
  /** Clear a story flag (e.g. a boss phase on a retry). */
  clearFlag(flag: string): void;

  // ---- save
  /** Write the save to storage; false without storage. */
  save(): boolean;
  /** Read the save; false if none or unreadable (an unreadable or other-version save is removed). */
  load(): boolean;
  /** The save as a file's text (order 4.7a): written now, then read back from storage; null without storage. */
  exportSave(): string | null;
  /**
   * A save file's text put into storage (order 4.7a), to be read by the next load(): ok, or why not. Its version
   * must be this build's; the place it holds is kept only in the same world, as any save's is.
   */
  importSave(text: string): { ok: boolean; why: string };
  /** After load(): whether the save was written in this same world (same stamp). */
  readonly sameWorld: boolean;
  /** After load(): whether the save's place was kept (same world, the same core under another tier's flora, or the same land round it). */
  readonly samePlace: boolean;
  /** A save a newer build wrote is in storage: it is never loaded, removed or written over by this build. */
  readonly newerSave: boolean;
  /** Wipe the save and begin a new game (emits the opening quest and intro). */
  reset(): void;
  /** Read presentation state stored in the save (position, hp, horse name, time of day...). */
  getBlob<T>(key: string): T | undefined;
  /** Store JSON-safe presentation state in the save. */
  setBlob(key: string, value: unknown): void;
  /** Testing: finish the current step of an active quest (the main quest when no id is given). Returns the quest and step now current. */
  debugStep(id?: string): string;

  /** Tick buffs, happening timers and the autosave. */
  update(dt: number): void;
  /** Stop listening to the bus. */
  dispose(): void;
}

// ------------------------------------------------------------ helpers

const QUESTS = DATA.quests;
const ITEMS = DATA.items;
const NPCS = DATA.npcs;
const ENEMIES = DATA.enemies;
const POI_BY_ID = new Map(POIS.map((p) => [p.id, p]));

const KIND_ORDER: Record<ItemDef['kind'], number> = { weapon: 0, armor: 1, tack: 2, consumable: 3, material: 4, quest: 5, trophy: 6 };
const RARITY_ORDER: Record<ItemDef['rarity'], number> = { legendary: 0, epic: 1, rare: 2, fine: 3, common: 4 };
const SLOTS: EquipSlot[] = ['melee', 'ranged', 'coat', 'hat', 'boots', 'charm', 'saddle', 'bridle', 'blanket'];

/** A phase objective is met by its phase or a later one that still counts (dusk -> night). */
const PHASE_OK: Record<TimePhase, TimePhase[]> = { dawn: ['dawn'], day: ['day'], dusk: ['dusk', 'night'], night: ['night'] };

const PICKUP_LABEL: Record<string, string> = {
  lamb: 'Lost lambs', snow_lotus: 'Snow lotus', ribbon: 'Wish-ribbons', petroglyph: 'Petroglyphs', feather: 'Eagle feathers', cache: 'Raider hoards',
};
const INTERACT_LABEL: Record<string, string> = {
  barrow_door: 'Open the barrow door', gold_door: 'Open the gold door', ribbon_pole: 'Tie the ribbons to the pole',
};
const ARCH_LABEL: Record<string, string> = {
  wolf: 'Wolves', leopard: 'Leopards', boar: 'Boars', stone: 'Stone warriors', wight: 'Wights', wightArcher: 'Wight archers',
  raider: 'Raiders', ghostRider: 'Ghost riders', giant: 'Giants', guardian: 'Guardians', khan: 'Khans',
};
/** Which NPC offers which activities (people.ts: a host waits at his post while a step needs his activity). */
export const ACTIVITY_HOSTS: Record<string, string[]> = {
  race_steward: ['race_valley', 'race_dragon', 'race_sky'],
  kokpar_master: ['kokpar'],
  elder: ['courier_lotus'],
};
const CACHE_LOOT = ['kumis', 'kurt', 'baursak', 'stolen_silver', 'grave_gold', 'honey', 'kazy', 'kumis_old'];
const DISCOVER_XP: Partial<Record<string, number>> = { vista: 80, secret: 60, den: 40, arena: 40, dungeon: 40 };

/** The ids a save is checked against on load (saves.ts sanitizeProgress). */
const SAVE_IDS: SaveIds = {
  item: (id) => !!ITEMS[id],
  quest: (id) => {
    const q = QUESTS[id];
    return q ? { steps: q.steps.length, objectives: (step) => q.steps[step].objectives.length } : null;
  },
  activity: (id) => !!DATA.activities[id],
  poi: (id) => POI_BY_ID.has(id),
  maxLevel: MAX_LEVEL,
};

const need = (o: Objective): number => ('count' in o ? o.count : 1);

/** Steps put into a chapter after saves were made in it: where, how many, and the flag of its new order. */
export const STEPS_ADDED: Record<string, { at: number; n: number; flag: string; past: string[] }> = {
  // the reins and the long lane, before the wolves (order 4.5); a save past them has his first
  mq_bow: { at: 2, n: 2, flag: 'steps:mq_bow:4.5', past: ['lesson:reins', 'first:reins'] },
  // Temirkhan's axe, before dusk (order 6.7; V1's wait for dusk is the circle's step now, which opens at dusk). The
  // move up and your yurt come after the last of V1's steps, so they move no save.
  mq_stones: { at: 0, n: 1, flag: 'steps:mq_stones:6.7', past: [] },
  // the Host riding past, before the fight (order 7.2): a save at the fight or past it has his first
  mq_riders: { at: 2, n: 1, flag: 'steps:mq_riders:7.2', past: ['first:dead'] },
  // the move down, before Kozhakhmet (order 7.7): a save at V1's first step plays it; one on the Table or past it has
  // it behind it, and his first
  mq_storm: { at: 1, n: 2, flag: 'steps:mq_storm:7.7', past: ['move:down', 'first:thunder'] },
};

/**
 * Chapters whose steps were made anew after saves were made in them (orders 4.2 and 4.3: V1's chapters 1 and 2). A
 * save in one without its flag wakes at a fair beat: V1's step `s` becomes the new step `to[s]`, its count begun
 * again, with `set[s]`'s flags set. A save past the chapter is not touched.
 */
export const STEPS_REMADE: Record<string, { flag: string; to: number[]; set: string[][] }> = {
  // V1: the road up to camp, then Sarybai. Either begins the chapter again on the south bank, at Marat and his ewe.
  mq_arrival: { flag: 'steps:mq_arrival:4.2', to: [0, 0], set: [[], []] },
  // V1: six wolves, then back to Sarybai. The hunt begins at the grass's edge, on Marat's lent mare; the way back is
  // the way back, where Marat takes her again.
  mq_wolves: { flag: 'steps:mq_wolves:4.3', to: [0, 3], set: [['lent:mare'], ['lent:mare']] },
};

function freshState(): SaveState {
  return {
    level: 1, xp: 0, tenge: 15,
    bag: { kumis: 2, baursak: 2 },
    gear: { coat: 'coat_felt', boots: 'boots_felt' },
    // a game begun on the levels to 20 carries their mark, so its load never lifts it (carryLevels)
    buffs: [], quests: {}, completions: {}, tracked: null, flags: [LEVELS_20],
    discovered: POIS.filter((p) => p.known).map((p) => p.id),
    pickups: [], pickupKinds: {}, medals: {}, best: {}, board: [], stock: {}, happenings: {}, kills: {}, blobs: {}, playTime: 0,
    day: 0, boardDay: -1, boardDone: [], kept: {}, keptUntil: {},
  };
}

// ------------------------------------------------------------ the facade

export function createLogic(bus: Bus, world: WorldQuery, storage?: StorageLike, opts: LogicOptions = {}): Logic {
  const rand = opts.seed === undefined ? Math.random : makeRng(opts.seed);
  let S: SaveState = freshState();
  let flags = new Set<string>(S.flags);
  let autosaveIn = AUTOSAVE_EVERY;
  /** The last hour the clock was given (NaN until the first). */
  let lastHour = Number.NaN;
  let loading = false;
  let sameWorld = false;
  let samePlace = false;
  /** Quest ids currently being advanced (guards re-entrant flag/step events). */
  const busy = new Set<string>();
  /** While a conversation is open, dialogue is collected here instead of emitted. */
  let capture: DialogueLine[] | null = null;

  const say = (lines: DialogueLine[] | undefined): void => {
    if (!lines || !lines.length) return;
    if (capture) capture.push(...lines);
    else bus.emit('dialogue', { lines });
  };
  const toast = (text: string, tone: 'info' | 'good' | 'warn' | 'lore' = 'info'): void => bus.emit('toast', { text, tone });
  const randInt = (a: number, b: number): number => a + Math.floor(rand() * (b - a + 1));

  // ---------------------------------------------------------- progression

  const gearItems = (): ItemDef[] => SLOTS.map((s) => S.gear[s]).filter((id): id is string => !!id && !!ITEMS[id]).map((id) => ITEMS[id]);
  const stats = (): DerivedStats => deriveStats(S.level, gearItems(), S.buffs);
  const toNext = (): number => (S.level >= MAX_LEVEL ? 0 : XP_TO_NEXT[S.level]);

  /**
   * The level the story means a rider to have as he takes up the chapter it has reached (the first one not yet
   * finished): its own level for chapters 1 to 4, a level under it after (order 8.8; progression.ts arrivalLevel).
   * With the story told there is nothing to pull toward: the Khan's own reward brings a rider to the top.
   */
  const storyLevel = (): number => {
    for (const [i, id] of DATA.mainOrder.entries()) if (!S.completions[id]) return arrivalLevel(i, QUESTS[id].level);
    return S.level;
  };

  /** Where side work stops paying in full (order 8.8; progression.ts sideCap): none with the story told. */
  const sideCapNow = (): number => {
    const id = DATA.mainOrder.find((q) => !S.completions[q]);
    return id ? sideCap(QUESTS[id].level) : Infinity;
  };
  /** What `amount` of side xp pays now, before the gear's bonus and the story's pull. */
  const sideXp = (amount: number): number => Math.round(sidePay(amount, xpForLevel(S.level) + S.xp, sideCapNow()));
  /** What each quest last paid in xp (for its paid card; not saved). */
  const paidXp: Record<string, number> = {};

  /** `side`: side work's pay, cut past the cap while a chapter is in hand (sideCapNow); kills and the story never are. */
  function addXp(amount: number, side = false): void {
    if (S.level >= MAX_LEVEL || amount <= 0) return;
    // the story pulls a rider up: behind the main quest's level, everything teaches faster, so
    // someone who only follows the story still meets each chapter near its level
    const bonused = amount * (1 + xpBonus(gearItems()));
    const base = Math.round(side ? sidePay(bonused, xpForLevel(S.level) + S.xp, sideCapNow()) : bonused);
    if (base <= 0) return;
    const story = storyLevel();
    let bonus = Math.round(base * 0.5 * Math.min(3, Math.max(0, story - S.level)));
    if (bonus > 0) {
      // the pull stops at the story's level: it never carries a rider past the chapter in hand
      let need = -S.xp;
      for (let l = S.level; l < story; l++) need += XP_TO_NEXT[l];
      bonus = Math.max(0, Math.min(bonus, need - base));
    }
    const gained = base + bonus;
    S.xp += gained;
    let levelled = false;
    while (S.level < MAX_LEVEL && S.xp >= XP_TO_NEXT[S.level]) {
      S.xp -= XP_TO_NEXT[S.level];
      S.level++;
      levelled = true;
      bus.emit('level:up', { level: S.level, stats: stats() });
    }
    if (S.level >= MAX_LEVEL) S.xp = 0;
    bus.emit('xp:gain', { amount: gained, total: S.xp, toNext: toNext() });
    if (levelled) {
      pruneBoard();
      autosave();
    }
  }

  function addTenge(amount: number): boolean {
    if (amount === 0) return true;
    if (S.tenge + amount < 0) return false;
    S.tenge += amount;
    bus.emit('tenge:change', { amount, total: S.tenge });
    return true;
  }

  // ---------------------------------------------------------- inventory

  const count = (id: string): number => S.bag[id] ?? 0;

  function add(itemId: string, n = 1): void {
    const def = ITEMS[itemId];
    if (!def || n <= 0) return;
    S.bag[itemId] = count(itemId) + n;
    bus.emit('item:gain', { item: def, count: n });
    if (def.slot) {
      const slot = def.weaponClass ? weaponSlot(def.weaponClass) : def.slot;
      if (!S.gear[slot] && (def.level ?? 1) <= S.level) equip(itemId);
    }
    refreshDynamic();
  }

  function remove(itemId: string, n = 1): boolean {
    if (n <= 0) return true;
    if (count(itemId) < n) return false;
    S.bag[itemId] = count(itemId) - n;
    if (S.bag[itemId] <= 0) delete S.bag[itemId];
    refreshDynamic();
    return true;
  }

  function list(): BagEntry[] {
    const out: BagEntry[] = [];
    for (const [id, n] of Object.entries(S.bag)) {
      const item = ITEMS[id];
      if (!item || n <= 0) continue;
      const max = stackOf(item);
      for (let left = n; left > 0; left -= max) out.push({ item, count: Math.min(max, left) });
    }
    out.sort((a, b) =>
      KIND_ORDER[a.item.kind] - KIND_ORDER[b.item.kind] ||
      RARITY_ORDER[a.item.rarity] - RARITY_ORDER[b.item.rarity] ||
      (b.item.level ?? 0) - (a.item.level ?? 0) ||
      a.item.name.localeCompare(b.item.name) ||
      b.count - a.count,
    );
    return out;
  }

  const slotOf = (def: ItemDef): EquipSlot | undefined => (def.weaponClass ? weaponSlot(def.weaponClass) : def.slot);

  function equip(itemId: string): boolean {
    const def = ITEMS[itemId];
    if (!def) return false;
    const slot = slotOf(def);
    if (!slot || count(itemId) < 1 || (def.level ?? 1) > S.level) return false;
    S.bag[itemId] = count(itemId) - 1;
    if (S.bag[itemId] <= 0) delete S.bag[itemId];
    const old = S.gear[slot];
    if (old) S.bag[old] = count(old) + 1;
    S.gear[slot] = itemId;
    bus.emit('gear:change', { slot, item: def });
    refreshDynamic();
    return true;
  }

  function unequip(slot: EquipSlot): boolean {
    const id = S.gear[slot];
    if (!id) return false;
    delete S.gear[slot];
    S.bag[id] = count(id) + 1;
    bus.emit('gear:change', { slot, item: null });
    return true;
  }

  function autoEquip(meleeClass?: WeaponClass): void {
    for (const slot of SLOTS) {
      let best = S.gear[slot] ? ITEMS[S.gear[slot]!] : undefined;
      const fits = (d: ItemDef): boolean =>
        slotOf(d) === slot && (d.level ?? 1) <= S.level && (slot !== 'melee' || !meleeClass || d.weaponClass === meleeClass);
      if (best && !fits(best)) best = undefined;
      for (const id of Object.keys(S.bag)) {
        const d = ITEMS[id];
        if (d && fits(d) && (!best || gearScore(d) > gearScore(best))) best = d;
      }
      if (best && best.id !== S.gear[slot]) equip(best.id);
    }
  }

  function use(itemId: string): UseEffect | null {
    const def = ITEMS[itemId];
    if (!def || def.kind !== 'consumable' || count(itemId) < 1) return null;
    remove(itemId, 1);
    if (def.buff) {
      S.buffs = S.buffs.filter((b) => b.source !== itemId);
      S.buffs.push({ stat: def.buff.stat, amount: def.buff.amount, left: def.buff.seconds, source: itemId });
    }
    return { item: def, heal: def.heal ?? 0, buff: def.buff };
  }

  function price(itemId: string, mode: 'buy' | 'sell'): number {
    const def = ITEMS[itemId];
    if (!def) return 0;
    if (mode === 'buy') return def.value;
    if (def.kind === 'quest') return 0;
    return Math.max(1, Math.floor(def.value * (def.kind === 'trophy' ? 0.5 : 0.25)));
  }

  function stockLeft(npcId: string, itemId: string): number {
    const entry = NPCS[npcId]?.vendor?.find((v) => v.item === itemId);
    // what the vendor keeps under the cloth until a name opens it (order 5.8: the smith's best tack)
    if (!entry || (entry.flag && !flags.has(entry.flag))) return 0;
    if (entry.stock === undefined) return Infinity;
    return S.stock[`${npcId}:${itemId}`] ?? entry.stock;
  }

  function buy(npcId: string, itemId: string, n = 1): TradeResult {
    if (!NPCS[npcId]?.vendor?.some((v) => v.item === itemId)) return { ok: false, reason: 'Not sold here' };
    const left = stockLeft(npcId, itemId);
    if (left <= 0) return { ok: false, reason: 'Sold out' };
    if (left < n) return { ok: false, reason: 'Not enough in stock' };
    const cost = price(itemId, 'buy') * n;
    if (S.tenge < cost) return { ok: false, reason: 'Not enough tenge' };
    addTenge(-cost);
    if (left !== Infinity) S.stock[`${npcId}:${itemId}`] = left - n;
    add(itemId, n);
    return { ok: true, tenge: -cost };
  }

  function sell(itemId: string, n = 1): TradeResult {
    const def = ITEMS[itemId];
    if (!def) return { ok: false, reason: 'Unknown item' };
    if (def.kind === 'quest') return { ok: false, reason: 'You cannot part with that' };
    if (count(itemId) < n) return { ok: false, reason: 'You do not have that many' };
    remove(itemId, n);
    const got = price(itemId, 'sell') * n;
    addTenge(got);
    return { ok: true, tenge: got };
  }

  // ---------------------------------------------------------- loot

  function rollLoot(def: EnemyDef): LootRoll {
    const items: LootRoll['items'] = [];
    for (const e of def.loot) {
      if (rand() >= e.chance) continue;
      const n = randInt(e.min ?? 1, e.max ?? e.min ?? 1);
      if (n > 0) items.push({ item: e.item, count: n });
    }
    return { items, tenge: randInt(def.tenge[0], def.tenge[1]) };
  }

  // ---------------------------------------------------------- flags

  function setFlag(flag: string): void {
    if (flags.has(flag)) return;
    flags.add(flag);
    S.flags.push(flag);
    bus.emit('flag:set', { flag });
  }

  function clearFlag(flag: string): void {
    if (!flags.delete(flag)) return;
    S.flags = S.flags.filter((f) => f !== flag);
    refreshDynamic();
  }

  // ---------------------------------------------------------- quests

  const reqsMet = (q: QuestDef): boolean => (q.requires ?? []).every((r) => (S.completions[r] ?? 0) > 0);
  const isActive = (id: string): boolean => !!S.quests[id] && !S.quests[id].done;

  function questState(id: string): QuestStatus {
    const q = QUESTS[id];
    if (!q) return 'locked';
    if (isActive(id)) return 'active';
    const done = (S.completions[id] ?? 0) > 0;
    if (done && !q.repeatable) return 'done';
    return reqsMet(q) ? 'available' : 'locked';
  }

  const activeList = (): QuestProgress[] => Object.values(S.quests).filter((p) => !p.done && QUESTS[p.id]);

  function emitProgress(p: QuestProgress): void {
    bus.emit('quest:progress', { quest: QUESTS[p.id], progress: { ...p, counts: [...p.counts] } });
  }

  /** Recompute the objectives that mirror state (collect, pickup, flag). Returns true if any changed. */
  function recompute(p: QuestProgress): boolean {
    const st = QUESTS[p.id].steps[p.step];
    let changed = false;
    st.objectives.forEach((o, i) => {
      let v: number | undefined;
      if (o.type === 'collect') v = Math.min(o.count, count(o.item));
      else if (o.type === 'pickup') v = Math.min(o.count, S.pickupKinds[o.kind] ?? 0);
      else if (o.type === 'flag') v = flags.has(o.flag) ? 1 : 0;
      if (v !== undefined && v !== p.counts[i]) {
        p.counts[i] = v;
        changed = true;
      }
    });
    return changed;
  }

  function refreshDynamic(): void {
    if (loading) return;
    for (const p of activeList()) {
      if (busy.has(p.id)) {
        recompute(p);
        continue;
      }
      if (recompute(p)) {
        emitProgress(p);
        check(p);
      }
    }
  }

  const stepDone = (p: QuestProgress): boolean =>
    QUESTS[p.id].steps[p.step].objectives.every((o, i) => (p.counts[i] ?? 0) >= need(o));

  function startStep(p: QuestProgress, i: number): void {
    const q = QUESTS[p.id];
    const st = q.steps[i];
    p.step = i;
    p.counts = st.objectives.map(() => 0);
    for (const f of st.setOnStart ?? []) setFlag(f);
    const phase = world.phase();
    st.objectives.forEach((o, k) => {
      if (o.type === 'phase' && PHASE_OK[o.phase].includes(phase)) p.counts[k] = 1;
      // side quests ("stand in the five high places") honour places already found
      if (o.type === 'reach' && !o.mounted && q.kind === 'side' && S.discovered.includes(o.poi)) p.counts[k] = 1;
    });
    recompute(p);
    bus.emit('quest:step', { quest: q, step: i });
    autosave();
  }

  function check(p: QuestProgress): void {
    if (busy.has(p.id)) return;
    busy.add(p.id);
    try {
      while (!p.done && S.quests[p.id] === p && stepDone(p)) completeStep(p);
    } finally {
      busy.delete(p.id);
    }
  }

  function completeStep(p: QuestProgress): void {
    const q = QUESTS[p.id];
    const st = q.steps[p.step];
    // a thing handed over mid-chapter; a save that already holds it is not given it again (7.13)
    for (const it of st.give ?? []) if (!holds(it.item)) add(it.item, it.count ?? 1);
    for (const f of st.setOnDone ?? []) setFlag(f);
    say(st.outro);
    if (p.step + 1 < q.steps.length) startStep(p, p.step + 1);
    else finishQuest(p);
  }

  const holds = (item: string): boolean => count(item) > 0 || Object.values(S.gear).includes(item);

  /** `side`: the xp is side work's pay (order 8.8); the coin, the things and the unlocks are paid whole. */
  function grantReward(r: QuestReward, side: boolean): void {
    addXp(r.xp, side);
    addTenge(r.tenge);
    for (const it of r.items ?? []) add(it.item, it.count ?? 1);
    for (const f of r.unlock ?? []) setFlag(f);
  }

  function finishQuest(p: QuestProgress): void {
    const q = QUESTS[p.id];
    p.done = true;
    S.completions[q.id] = (S.completions[q.id] ?? 0) + 1;
    // collected goods are handed over at turn-in
    for (const st of q.steps) for (const o of st.objectives) if (o.type === 'collect') remove(o.item, Math.min(o.count, count(o.item)));
    delete S.happenings[q.id];
    // a kept side quest leaves its result in the valley for a day (5.4a): the chat talks of it, and it holds calls
    const fate = SIDE_FATES[q.id];
    if (fate?.keeps) {
      S.kept[`side:${q.id}`] = fate.keeps;
      S.keptUntil[`side:${q.id}`] = hoursNow() + 24;
    }
    // side work pays in step with the story (order 8.8); the main story's own reward is paid whole
    const side = q.kind !== 'main';
    paidXp[q.id] = side ? sideXp(q.reward.xp) : q.reward.xp;
    grantReward(q.reward, side);
    bus.emit('quest:done', { quest: q, xp: paidXp[q.id] });
    if (q.kind === 'bounty') {
      S.board = S.board.filter((id) => id !== q.id);
      if (S.boardDay === S.day && !S.boardDone.includes(q.id)) S.boardDone.push(q.id);
      fillBoard(q.id);
    }
    if (S.tracked === q.id) S.tracked = null;
    for (const id of DATA.mainOrder) if (questState(id) === 'available') accept(id);
    retrack();
    autosave();
  }

  function retrack(): void {
    if (S.tracked && isActive(S.tracked)) return;
    const main = activeList().find((p) => QUESTS[p.id].kind === 'main');
    S.tracked = (main ?? activeList()[0])?.id ?? null;
  }

  function accept(id: string, silent = false): boolean {
    const q = QUESTS[id];
    if (!q || questState(id) !== 'available') return false;
    if (STEPS_ADDED[id]) setFlag(STEPS_ADDED[id].flag);
    if (STEPS_REMADE[id]) setFlag(STEPS_REMADE[id].flag);
    const p: QuestProgress = { id, step: 0, counts: [], done: false };
    S.quests[id] = p;
    if (!silent) {
      bus.emit('quest:started', { quest: q });
      say(q.intro);
    }
    if (q.kind === 'main' || !S.tracked || !isActive(S.tracked)) S.tracked = id;
    busy.add(id);
    try {
      startStep(p, 0);
    } finally {
      busy.delete(id);
    }
    check(p);
    return true;
  }

  function dropQuest(id: string, reason: 'abandoned' | 'expired'): boolean {
    const q = QUESTS[id];
    if (!q || !isActive(id)) return false;
    delete S.quests[id];
    delete S.happenings[id];
    if (S.tracked === id) S.tracked = null;
    retrack();
    bus.emit('quest:removed', { quest: q, reason });
    autosave();
    return true;
  }

  function abandon(id: string): boolean {
    if (QUESTS[id]?.kind === 'main') return false;
    return dropQuest(id, 'abandoned');
  }

  /** Bump every matching objective of every active quest by one. */
  function progressWhere(match: (o: Objective) => boolean): void {
    for (const p of activeList()) {
      if (p.done) continue;
      const st = QUESTS[p.id].steps[p.step];
      let changed = false;
      st.objectives.forEach((o, i) => {
        if (p.counts[i] >= need(o) || !match(o)) return;
        p.counts[i]++;
        changed = true;
      });
      if (changed) {
        emitProgress(p);
        check(p);
      }
    }
  }

  function defaultText(o: Objective): string {
    switch (o.type) {
      case 'talk': return `Speak with ${NPCS[o.npc]?.name ?? o.npc}`;
      case 'kill': {
        if (o.enemy) return `Defeat ${ENEMIES[o.enemy]?.name ?? o.enemy}`;
        if (o.archetype) return `${ARCH_LABEL[o.archetype] ?? o.archetype} slain`;
        return 'Enemies slain';
      }
      case 'reach': return `Reach ${POI_BY_ID.get(o.poi)?.name ?? o.poi}${o.mounted ? ' on horseback' : ''}`;
      case 'collect': return ITEMS[o.item]?.name ?? o.item;
      case 'pickup': return PICKUP_LABEL[o.kind] ?? o.kind;
      case 'interact': return INTERACT_LABEL[o.target] ?? o.target;
      case 'tame': return 'Tame a wild stallion';
      case 'name_horse': return 'Name your horse';
      case 'mount': return o.run ? 'Swing up as he comes' : 'Mount your horse';
      case 'eagle_mark': return 'Marked by your eagle';
      case 'eagle_strike': return 'Eagle strikes';
      case 'activity': {
        const a = DATA.activities[o.activity];
        return `${a?.name ?? o.activity}${o.medal && o.medal !== 'none' ? `: ${o.medal} or better` : ''}`;
      }
      case 'phase': return `Wait for ${o.phase}`;
      case 'hit_target': return 'Targets hit';
      case 'hit_lane': return 'Marks hit at the gallop';
      case 'reins': return 'He holds his line, reins dropped';
      case 'flag': return o.flag;
    }
  }

  function objectiveLines(questId: string): ObjectiveLine[] {
    const p = S.quests[questId];
    const q = QUESTS[questId];
    if (!p || !q || p.done) return [];
    return q.steps[p.step].objectives.map((o, i) => {
      const n = need(o);
      const have = Math.min(n, p.counts[i] ?? 0);
      // a kept side quest's lambs are not a count to fill (5.4a): the line is done or not, and the giver says the rest
      if (o.type === 'pickup' && o.untold) return { text: o.text ?? defaultText(o), have: have >= n ? 1 : 0, need: 1, done: have >= n };
      const verb = stepVerb(o);
      return verb ? { text: o.text ?? defaultText(o), have, need: n, done: have >= n, verb } : { text: o.text ?? defaultText(o), have, need: n, done: have >= n };
    });
  }

  function markerFor(questId: string): string | undefined {
    const p = S.quests[questId];
    const q = QUESTS[questId];
    if (!p || !q || p.done) return undefined;
    const st = q.steps[p.step];
    if (st.marker) return st.marker;
    const i = st.objectives.findIndex((o, k) => (p.counts[k] ?? 0) < need(o));
    const o = st.objectives[i < 0 ? 0 : i];
    switch (o.type) {
      case 'reach': return o.poi;
      case 'talk': return NPCS[o.npc]?.poi;
      case 'kill':
        if (o.group) return o.group;
        if (o.enemy) return DATA.spawns.find((g) => g.enemy === o.enemy)?.id;
        return undefined;
      case 'interact': return POI_BY_ID.has(o.target) ? o.target : undefined;
      case 'activity': return DATA.activities[o.activity]?.poi;
      default: return undefined;
    }
  }

  // ---------------------------------------------------------- happenings

  function startHappening(id: string): boolean {
    const h = DATA.happenings[id];
    if (!h) return false;
    if (Object.keys(S.happenings).length) return false;
    if (h.phases && !h.phases.includes(world.phase())) return false;
    if (questState(h.quest) !== 'available') return false;
    // a kept side quest's result holds a call while it is kept: the Grey Mother dead, the wolves leave the flock (5.4a)
    for (const [sid, f] of Object.entries(SIDE_FATES)) {
      const key = `side:${sid}`;
      if (f.holds?.includes(h.quest) && key in S.kept && (S.keptUntil[key] ?? -1) >= hoursNow()) return false;
    }
    S.happenings[h.quest] = h.seconds;
    if (!accept(h.quest)) {
      delete S.happenings[h.quest];
      return false;
    }
    return true;
  }

  // ---------------------------------------------------------- bounties

  /** A bounty is put up near the rider's level; an everyday job at any level once its chapter is reached. */
  const onLevel = (q: QuestDef): boolean => DATA.everyday.has(q.id) || (q.level <= S.level + 2 && q.level >= S.level - 4);

  function pruneBoard(): void {
    S.board = S.board.filter((id) => isActive(id) || (QUESTS[id] && onLevel(QUESTS[id]) && questState(id) === 'available'));
  }

  function fillBoard(exclude?: string): void {
    // a new day of the clock deals a new board: what is taken stays, the rest goes back in the pool
    if (S.boardDay !== S.day) {
      S.boardDay = S.day;
      S.boardDone = [];
      S.board = S.board.filter((id) => isActive(id));
    }
    pruneBoard();
    while (S.board.length < 3) {
      const cands = Object.values(QUESTS).filter(
        (q) => q.kind === 'bounty' && q.id !== exclude && !RETIRED_BOUNTIES.has(q.id) && !S.board.includes(q.id) && !S.boardDone.includes(q.id) &&
          questState(q.id) === 'available' && onLevel(q),
      );
      if (!cands.length) break;
      // the nearest to his level first (an everyday job counts as two off), a few of them in play
      const off = (q: QuestDef): number => (DATA.everyday.has(q.id) ? 2 : Math.abs(q.level - S.level));
      cands.sort((a, b) => off(a) - off(b) || (a.id < b.id ? -1 : 1));
      const pick = cands[Math.floor(rand() * Math.min(5, cands.length))];
      S.board.push(pick.id);
    }
  }

  // ---------------------------------------------------------- the days of the clock

  function clock(hour: number): void {
    if (!Number.isFinite(hour)) return;
    // the hour only runs forward: one read earlier than the last is past midnight (a night slept, a day ridden)
    if (Number.isFinite(lastHour) && hour < lastHour - 1e-6) {
      S.day++;
      
    }
    lastHour = hour;
    for (const [k, until] of Object.entries(S.keptUntil)) if (until < hoursNow()) { delete S.keptUntil[k]; delete S.kept[k]; }
  }

  /** The clock's hours since the game began. */
  const hoursNow = (): number => S.day * 24 + (Number.isFinite(lastHour) ? lastHour : 0);

  // ---------------------------------------------------------- conversations

  function options(npcId: string): TalkOption[] {
    const npc = NPCS[npcId];
    const out: TalkOption[] = [];
    for (const q of Object.values(QUESTS)) {
      if (q.giver !== npcId || q.kind === 'main' || q.kind === 'happening') continue;
      // a V1 side quest folded into the board, a race, kokpar or the finds is no longer offered (5.4a)
      if (q.kind === 'side' && !sideOffered(q.id)) continue;
      if (questState(q.id) === 'available' && q.level <= S.level + 3) out.push({ id: `accept:${q.id}`, label: q.title, kind: 'accept' });
    }
    for (const aid of ACTIVITY_HOSTS[npcId] ?? []) {
      const a = DATA.activities[aid];
      if (!a || !flags.has('unlock:horse')) continue;
      if (a.kind === 'courier') {
        const p = S.quests.mq_courier;
        const open = (S.completions.mq_courier ?? 0) > 0 || (p && !p.done && p.step === 1);
        if (!open) continue;
      }
      const verb = a.kind === 'race' ? 'Race' : a.kind === 'kokpar' ? 'Ride in the' : 'Ride';
      out.push({ id: `activity:${aid}`, label: `${verb} ${a.kind === 'kokpar' ? 'kokpar' : a.name}`, kind: 'activity' });
    }
    // chapter 12 (order 7.7): the elder asks the way over the river, until the camp has set off by one
    if (npcId === 'elder' && crossingAsked()) for (const c of TABLE.crossings) out.push({ id: `via:${c.via}`, label: c.label, kind: 'choice' });
    // the summer (order 8.7, summer.ts): the camp moves with the grass, and he may ride point whenever it goes
    if (npcId === 'elder' && flags.has(SUMMER_FLAG)) {
      out.push(flags.has(POINT_FLAG)
        ? { id: 'point:off', label: 'Let the camp move without me', kind: 'choice' }
        : { id: 'point:on', label: 'I will ride point when the camp moves', kind: 'choice' });
    }
    if (npc.vendor?.length) out.push({ id: 'vendor', label: 'Trade', kind: 'vendor' });
    if (npcId === 'bard') out.push({ id: 'rest', label: 'Rest by the fire', kind: 'rest' });
    // the first name opens a seat at the elder's fire (order 5.8)
    else if (npcId === 'elder' && flags.has('name:1')) out.push({ id: 'rest', label: 'Sit at the elder\'s fire', kind: 'rest' });
    out.push({ id: 'bye', label: 'Farewell', kind: 'bye' });
    return out;
  }

  function talk(npcId: string): TalkResult {
    const npc = NPCS[npcId];
    if (!npc) throw new Error(`unknown npc ${npcId}`);
    capture = [];
    let lines: DialogueLine[];
    try {
      bus.emit('npc:talk', { npc: npcId });
    } finally {
      lines = capture ?? [];
      capture = null;
    }
    // chapter 12: the way over the river told, the elder answers to it, not with a bark (Gate 4: the step asked for
    // an answer he no longer offered, and nothing said it was given)
    const told = npcId === 'elder' && !lines.length ? toldCrossing() : null;
    if (told) lines.push({ who: npcId, text: `${told === 'bridge' ? 'The bridge, then' : 'The ford, then'}. Rope what you can reach onto the beasts; we go when the storm breaks, and what is not roped stays.` });
    if (!lines.length) {
      const waiting = activeList().find((p) => QUESTS[p.id].giver === npcId && QUESTS[p.id].kind !== 'main');
      const intro = waiting ? QUESTS[waiting.id].intro : undefined;
      if (intro && intro.length) lines.push(intro[intro.length - 1]);
      else lines.push({ who: npcId, text: npc.barks[Math.floor(rand() * npc.barks.length)] ?? '...' });
    }
    return { npc, lines, options: options(npcId) };
  }

  function choose(npcId: string, optionId: string): TalkResult | null {
    const npc = NPCS[npcId];
    if (!npc) return null;
    if (optionId.startsWith('accept:')) {
      capture = [];
      let ok = false;
      let lines: DialogueLine[];
      try {
        ok = accept(optionId.slice(7));
      } finally {
        lines = capture ?? [];
        capture = null;
      }
      if (!ok) return null;
      return { npc, lines, options: options(npcId) };
    }
    // the way over the river, told the elder (order 7.7): the game begins the move down by it (src/play/table.ts)
    if (optionId.startsWith('via:') && npcId === 'elder' && crossingAsked()) {
      const c = TABLE.crossings.find((x) => x.via === optionId.slice(4));
      if (c) setFlag(TABLE.via + c.via);
    }
    // on point when the camp moves, or not (order 8.7)
    if (npcId === 'elder' && flags.has(SUMMER_FLAG) && (optionId === 'point:on' || optionId === 'point:off')) {
      if (optionId === 'point:on') setFlag(POINT_FLAG);
      else clearFlag(POINT_FLAG);
      const text = optionId === 'point:on'
        ? 'Then the camp waits for you at dawn on the day it moves. Come before the sun is high, or we go without you.'
        : 'Asan and Bolat will bring them. Find us where the grass is.';
      return { npc, lines: [{ who: npcId, text }], options: options(npcId) };
    }
    return null;
  }

  /** Chapter 12's crossing as told the elder, while the move it begins is still the step; else null. */
  function toldCrossing(): 'bridge' | 'ford' | null {
    const p = S.quests[TABLE.quest];
    if (!p || p.done || p.step !== TABLE.ask) return null;
    return TABLE.crossings.find((c) => flags.has(TABLE.via + c.via))?.via ?? null;
  }

  /** Chapter 12's crossing is still to be told the elder: its step is on and no crossing is set. */
  function crossingAsked(): boolean {
    const p = S.quests[TABLE.quest];
    return !!p && !p.done && p.step === TABLE.ask && !TABLE.crossings.some((c) => flags.has(TABLE.via + c.via));
  }

  function speaker(who: string): string {
    if (who === 'player') return 'You';
    return NPCS[who]?.name ?? ENEMIES[who]?.name ?? who;
  }

  // ---------------------------------------------------------- spawns

  function spawnActive(g: SpawnGroup, phase: TimePhase = world.phase()): boolean {
    if (g.phases && !g.phases.includes(phase)) return false;
    if (g.whenFlag && !flags.has(g.whenFlag)) return false;
    if (g.unlessFlag && flags.has(g.unlessFlag)) return false;
    if (g.afterQuest && !S.quests[g.afterQuest]?.done) return false;
    if (g.whenStep) {
      const [qid, s] = g.whenStep.split(':');
      const p = S.quests[qid];
      if (!p || p.done || p.step !== Number(s)) return false;
    }
    return true;
  }

  // ---------------------------------------------------------- save

  /** The version of the save in storage, when it is a number (else NaN). */
  function storedVersion(): number {
    try {
      const raw = storage?.getItem(SAVE_KEY);
      const v = raw ? (JSON.parse(raw) as { v?: unknown } | null)?.v : undefined;
      return typeof v === 'number' ? v : Number.NaN;
    } catch {
      return Number.NaN;
    }
  }
  const newer = (): boolean => storedVersion() > SAVE_VERSION;

  /** a journey read from a file waits in storage for the page to start again: this page's journey never goes over it */
  let readIn = false;
  function save(): boolean {
    if (!storage || readIn) return false;
    // a newer build's save is the player's real journey: never written over by an older build
    if (newer()) return false;
    try {
      // the save there now becomes the second copy, if it reads back whole
      const was = storage.getItem(SAVE_KEY);
      if (was && whole(was)) storage.setItem(SAVE_BACKUP_KEY, was);
    } catch {
      // the second copy is not kept this time
    }
    try {
      storage.setItem(SAVE_KEY, JSON.stringify({ v: SAVE_VERSION, world: opts.world ?? null, core: opts.core ?? null, savedAt: Date.now(), state: S }));
    } catch {
      return false;
    }
    autosaveIn = AUTOSAVE_EVERY;
    bus.emit('save', {});
    return true;
  }

  /** Does this text read as some build's save (a number for its version)? */
  function hasVersion(raw: string): boolean {
    try {
      return typeof (JSON.parse(raw) as { v?: unknown } | null)?.v === 'number';
    } catch {
      return false;
    }
  }
  /** Does this text read as a save of this build's version, whole? */
  function whole(raw: string): boolean {
    try {
      const e = JSON.parse(raw) as { v?: unknown; state?: unknown } | null;
      return !!e && typeof e === 'object' && e.v === SAVE_VERSION && typeof e.state === 'object' && e.state !== null;
    } catch {
      return false;
    }
  }

  function exportSave(): string | null {
    if (!storage) return null;
    save();
    const raw = storage.getItem(SAVE_KEY);
    if (!raw || !whole(raw)) return null;
    return JSON.stringify({ nalati: SAVE_FILE_MARK, ...(JSON.parse(raw) as object) });
  }

  function importSave(text: string): { ok: boolean; why: string } {
    if (!storage) return { ok: false, why: 'this browser keeps nothing' };
    let e: { nalati?: unknown; v?: unknown; state?: unknown } | null;
    try {
      e = JSON.parse(text) as typeof e;
    } catch {
      return { ok: false, why: 'the file is not a journey' };
    }
    if (!e || typeof e !== 'object' || e.nalati !== SAVE_FILE_MARK) return { ok: false, why: 'the file is not a journey' };
    if (typeof e.v === 'number' && e.v > SAVE_VERSION) return { ok: false, why: 'a newer game wrote it' };
    const { nalati: _mark, ...env } = e;
    void _mark;
    const raw = JSON.stringify(env);
    if (!whole(raw)) return { ok: false, why: 'the journey in it is from an older game, or spoiled' };
    if (newer()) return { ok: false, why: 'a newer game has a journey here' };
    try {
      const was = storage.getItem(SAVE_KEY);
      if (was && whole(was)) storage.setItem(SAVE_BACKUP_KEY, was);
      storage.setItem(SAVE_KEY, raw);
    } catch {
      return { ok: false, why: 'this browser would not keep it' };
    }
    readIn = true;
    return { ok: true, why: '' };
  }

  function autosave(): void {
    if (!loading) save();
  }

  /** Whether the land round a saved place is the land it was written on (docs/SAVES.md, "A world that changed"). */
  function sameLand(where: unknown, core: unknown): boolean {
    if (!opts.land || typeof where !== 'object' || where === null) return false;
    const w = where as { x?: unknown; z?: unknown; land?: unknown };
    if (typeof w.x !== 'number' || typeof w.z !== 'number' || !Number.isFinite(w.x) || !Number.isFinite(w.z)) return false;
    let was: string | null = typeof w.land === 'string' ? w.land : null;
    if (was === null && typeof core === 'string' && Object.hasOwn(SHIPPED_LANDS, core)) {
      const t = unpackLand(SHIPPED_LANDS[core]);
      was = t ? landNear(t, w.x, w.z) : null;
    }
    return was !== null && was === opts.land(w.x, w.z);
  }

  function load(): boolean {
    if (!storage) return false;
    sameWorld = samePlace = false;
    let parsed: unknown;
    try {
      let raw = storage.getItem(SAVE_KEY);
      // a save cut off or spoiled (it does not read at all, so it says no version) is put back from the second copy;
      // one an older or newer build wrote is that build's, and is left to the rules below
      if (raw !== null && !whole(raw) && !hasVersion(raw)) {
        const b = storage.getItem(SAVE_BACKUP_KEY);
        if (b && whole(b)) {
          storage.setItem(SAVE_KEY, b);
          raw = b;
        }
      } else if (raw === null) {
        const b = storage.getItem(SAVE_BACKUP_KEY);
        if (b && whole(b)) {
          storage.setItem(SAVE_KEY, b);
          raw = b;
        }
      }
      if (!raw) return false;
      parsed = JSON.parse(raw);
    } catch {
      parsed = null;
    }
    const env = parsed as { v?: unknown; world?: unknown; core?: unknown; state?: unknown } | null;
    // a newer build wrote it (an older cached build on the shared origin): left alone, not loaded
    if (env && typeof env === 'object' && typeof env.v === 'number' && env.v > SAVE_VERSION) return false;
    if (!env || typeof env !== 'object' || env.v !== SAVE_VERSION || typeof env.state !== 'object' || env.state === null) {
      // unreadable, or an older version with no migration: dropped, never half-loaded
      try {
        storage.removeItem(SAVE_KEY);
      } catch {
        // storage refused
      }
      return false;
    }
    const st = sanitizeProgress(env.state, freshState(), SAVE_IDS) as SaveState;
    // a place is only worth keeping in the world it was written in
    sameWorld = typeof env.world === 'string' && env.world === (opts.world ?? null);
    // another graphics tier grows another forest over the same land: the place is kept (and put on open ground)
    samePlace = sameWorld || (typeof env.core === 'string' && env.core === (opts.core ?? null));
    // the solids changed (a butt, a slab), not the land round the place: the place is kept (and put on open ground)
    if (!samePlace) samePlace = sameLand(st.blobs.where, env.core);
    if (!samePlace) delete st.blobs.where;
    S = st;
    flags = new Set(S.flags);
    capture = null;
    busy.clear();
    autosaveIn = AUTOSAVE_EVERY;
    loading = true;
    try {
      carryChain();
      for (const p of activeList()) recompute(p);
    } finally {
      loading = false;
    }
    return true;
  }

  /**
   * V2-BUILD 7.13: when the chain's order changes, a save keeps every chapter it has finished and
   * everything it holds. A chapter in hand whose chapters before it are not all finished is out of
   * the new order: it is put down, and the save's chapter in hand becomes the first one it has not
   * finished, at its first step. A chapter in hand that is still in order keeps its step. So a V1 save
   * in the middle of the bow chapter, with no horse yet, wakes at the start of the horse chapter with
   * its bow. A save that is in order is not touched.
   */
  function carryChain(): void {
    carrySteps();
    carryInserts();
    carryLevels();
    retireBounties();
    const out = activeList().filter((p) => QUESTS[p.id].kind === 'main' && !reqsMet(QUESTS[p.id]));
    if (!out.length) return;
    for (const p of out) delete S.quests[p.id];
    if (activeList().some((p) => QUESTS[p.id].kind === 'main')) return;
    const first = DATA.mainOrder.find((id) => !S.completions[id]);
    if (first && reqsMet(QUESTS[first]) && !S.quests[first]) accept(first, true);
    if (S.tracked && !isActive(S.tracked)) S.tracked = null;
    retrack();
  }

  /**
   * Steps put into a chapter after saves were made in it (order 4.5 put two into the bow chapter): a save
   * in that chapter past where they went in moves on by as many, so it keeps the step it was on, with that
   * step's count begun again. A save that accepted the chapter since carries the flag and is not moved.
   */
  function carrySteps(): void {
    for (const [id, add] of Object.entries(STEPS_ADDED)) {
      const p = S.quests[id];
      if (p && !p.done && !flags.has(add.flag) && p.step >= add.at) {
        p.step = Math.min(p.step + add.n, QUESTS[id].steps.length - 1);
        p.counts = [];
        for (const f of add.past) setFlag(f);
      }
      if (S.completions[id] && !flags.has(add.flag)) for (const f of add.past) setFlag(f);
      if (p || S.completions[id]) setFlag(add.flag);
    }
    for (const [id, re] of Object.entries(STEPS_REMADE)) {
      const p = S.quests[id];
      if (p && !p.done && !flags.has(re.flag)) {
        const s = Math.max(0, Math.min(p.step, re.to.length - 1));
        p.step = re.to[s];
        p.counts = [];
        for (const f of re.set[s]) setFlag(f);
      }
      if (p || S.completions[id]) setFlag(re.flag);
    }
  }

  /**
   * V2-BUILD 7.13: a chapter put into the chain later is marked done for a save that is already past it (one that has
   * finished or holds a chapter after it), with what a clean run of it sets: all twelve mares home. Its rewards are not
   * given: the save has gone on without them.
   */
  function carryInserts(): void {
    for (const ins of CHAIN_INSERTS) {
      if (S.completions[ins.quest]) continue;
      const later = DATA.mainOrder.slice(DATA.mainOrder.indexOf(ins.quest) + 1);
      if (!later.some((id) => S.completions[id] || (S.quests[id] && !S.quests[id].done))) continue;
      S.completions[ins.quest] = 1;
      S.quests[ins.quest] = { id: ins.quest, step: QUESTS[ins.quest].steps.length - 1, counts: [], done: true };
      for (const f of ins.clean) setFlag(f);
    }
    // an inserted chapter has no giver: a save whose next chapter it is takes it up (it waits on its first step)
    const first = DATA.mainOrder.find((id) => !S.completions[id]);
    if (first && CHAIN_INSERTS.some((i) => i.quest === first) && !S.quests[first] && reqsMet(QUESTS[first])) accept(first, true);
  }

  /**
   * Order 8.8: the levels run to 20 and every chapter took its final level. A save from before keeps its level and its
   * xp; if the chapter it has reached now means a rider to be higher, it is lifted to that level. It never loses one.
   */
  function carryLevels(): void {
    if (flags.has(LEVELS_20)) return;
    setFlag(LEVELS_20);
    // a save that has told the whole story stands where a rider who told it now stands: at the top
    const want = DATA.mainOrder.every((id) => S.completions[id]) ? MAX_LEVEL : storyLevel();
    if (S.level < want) {
      S.level = want;
      S.xp = 0;
    }
    S.xp = S.level >= MAX_LEVEL ? 0 : Math.min(S.xp, XP_TO_NEXT[S.level] - 1);
  }

  /** Order 6.5: a retired bounty (Karabas lives) leaves the board; a save that holds it is paid for it and has it closed. */
  function retireBounties(): void {
    S.board = S.board.filter((id) => !RETIRED_BOUNTIES.has(id));
    for (const id of RETIRED_BOUNTIES) {
      const p = S.quests[id];
      if (p && !p.done) finishQuest(p);
    }
  }

  function reset(): void {
    if (!newer()) {
      storage?.removeItem(SAVE_KEY);
      storage?.removeItem(SAVE_BACKUP_KEY);
    }
    S = freshState();
    flags = new Set(S.flags);
    busy.clear();
    capture = null;
    accept('mq_arrival');
  }

  // ---------------------------------------------------------- bus listeners

  const offs: Array<() => void> = [];

  offs.push(bus.on('enemy:killed', (ev) => {
    const def = ev.def;
    S.kills[def.id] = (S.kills[def.id] ?? 0) + 1;
    const counts = (o: Objective): boolean =>
      o.type === 'kill' &&
      (!o.enemy || o.enemy === def.id || o.enemy === def.of) &&
      (!o.archetype || o.archetype === def.archetype) &&
      (!o.tier || o.tier === def.tier) &&
      (!o.group || o.group === ev.group) &&
      (!o.mounted || ev.mounted) &&
      (!o.foot || !ev.mounted) &&
      (!o.weaponClass || o.weaponClass === ev.weaponClass);
    // a kill for a side job, or of a rare, an elite or a boss, that the story does not ask for is side work's pay
    // (order 8.8): the story's own fights pay whole, and so does the hunt of plain enemies
    const asks = (kind: (k: string) => boolean): boolean =>
      activeList().some((p) => kind(QUESTS[p.id].kind) && QUESTS[p.id].steps[p.step]?.objectives.some(counts));
    const side = !asks((k) => k === 'main') && (def.tier !== 'normal' || asks((k) => k !== 'main'));
    addXp(def.xp * xpLevelFactor(def.level, S.level), side);
    const loot = rollLoot(def);
    addTenge(loot.tenge);
    for (const it of loot.items) add(it.item, it.count);
    progressWhere(counts);
  }));
  offs.push(bus.on('npc:talk', (ev) => progressWhere((o) => o.type === 'talk' && o.npc === ev.npc)));
  // Apa Gulzhan takes what he gathered and makes draughts of it: her stock grows with what he brings (order 5.12a)
  offs.push(bus.on('npc:talk', (ev) => {
    if (ev.npc !== HEALER) return;
    let made = 0;
    for (const g of Object.values(GATHER)) {
      const n = Math.floor(count(g.item) / g.per);
      if (n <= 0) continue;
      remove(g.item, n * g.per);
      made += n;
      const key = `${HEALER}:${g.makes}`;
      const left = stockLeft(HEALER, g.makes);
      if (left !== Infinity) S.stock[key] = left + n;
    }
    if (made > 0) toast(`Apa Gulzhan makes ${made === 1 ? 'a draught' : made + ' draughts'} of what you brought`, 'good');
  }));
  offs.push(bus.on('poi:enter', (ev) => {
    if (!S.discovered.includes(ev.poi) && POI_BY_ID.has(ev.poi)) {
      S.discovered.push(ev.poi);
      bus.emit('discover', { poi: ev.poi });
      addXp(DISCOVER_XP[POI_BY_ID.get(ev.poi)!.kind] ?? 25, true);
    }
    const mounted = world.isMounted();
    progressWhere((o) => o.type === 'reach' && o.poi === ev.poi && (!o.mounted || mounted));
  }));
  offs.push(bus.on('world:pickup', (ev) => {
    if (S.pickups.includes(ev.id)) return;
    S.pickups.push(ev.id);
    S.pickupKinds[ev.kind] = (S.pickupKinds[ev.kind] ?? 0) + 1;
    addXp(15, true);
    if (ev.kind === 'cache') {
      addTenge(randInt(10, 30));
      add(CACHE_LOOT[Math.floor(rand() * CACHE_LOOT.length)], 1);
    } else if (GATHER[ev.kind]) add(GATHER[ev.kind].item, 1);
    refreshDynamic();
  }));
  offs.push(bus.on('world:interact', (ev) => progressWhere((o) => o.type === 'interact' && o.target === ev.target)));
  offs.push(bus.on('horse:tamed', () => progressWhere((o) => o.type === 'tame')));
  offs.push(bus.on('horse:named', (ev) => {
    S.blobs['horse.name'] = ev.name;
    progressWhere((o) => o.type === 'name_horse');
  }));
  offs.push(bus.on('player:mount', (ev) => {
    if (ev.mounted) progressWhere((o) => o.type === 'mount' && (!o.run || (ev.run ?? 0) > 2));
  }));
  offs.push(bus.on('eagle:mark', (ev) => progressWhere((o) => o.type === 'eagle_mark' && o.tag === ev.tag)));
  offs.push(bus.on('eagle:strike', () => progressWhere((o) => o.type === 'eagle_strike')));
  offs.push(bus.on('target:hit', () => progressWhere((o) => o.type === 'hit_target')));
  offs.push(bus.on('lane:hit', (ev) => progressWhere((o) => o.type === 'hit_lane' && (!o.gallop || ev.gallop))));
  offs.push(bus.on('reins:held', () => progressWhere((o) => o.type === 'reins')));
  offs.push(bus.on('time:phase', (ev) => progressWhere((o) => o.type === 'phase' && PHASE_OK[o.phase].includes(ev.phase))));
  offs.push(bus.on('flag:set', (ev) => {
    if (!flags.has(ev.flag)) {
      flags.add(ev.flag);
      S.flags.push(ev.flag);
    }
    refreshDynamic();
  }));
  offs.push(bus.on('activity:done', (ev) => {
    const a = DATA.activities[ev.activity];
    if (!a) return;
    const higher = a.kind === 'kokpar';
    const prevBest = S.best[a.id];
    if (prevBest === undefined || (higher ? ev.score > prevBest : ev.score < prevBest)) S.best[a.id] = ev.score;
    const prev = MEDAL_RANK[S.medals[a.id] ?? 'none'];
    const got = MEDAL_RANK[ev.medal] ?? 0;
    const tiers: Array<Exclude<Medal, 'none'>> = ['bronze', 'silver', 'gold'];
    // a ride is side work (order 8.8) unless the chapter in hand asks for it, as chapter 5 asks for the Lotus Ride
    const side = !activeList().some((p) => QUESTS[p.id].kind === 'main' && QUESTS[p.id].steps[p.step]?.objectives.some((o) => o.type === 'activity' && o.activity === a.id));
    for (let r = prev + 1; r <= got; r++) {
      const tier = tiers[r - 1];
      grantReward(a.rewards[tier], side);
      toast(`${a.name}: ${a.kind === 'kokpar' ? DATA.kokparRanks[tier] : `${tier} medal`}!`, 'good');
    }
    if (got > prev) S.medals[a.id] = ev.medal;
    // the valley's other work pays (order 5.12): every ride to a medal pays a share of the level in hand, so a rider
    // who only races and herds still climbs (past the side cap at a tenth: order 8.8); the medal's own reward above is
    // paid once, this every time
    if (got > 0) addXp(ridePay(S.level, ev.medal as Exclude<Medal, 'none'>), side);
    progressWhere((o) => o.type === 'activity' && o.activity === a.id && (!o.medal || MEDAL_RANK[ev.medal] >= MEDAL_RANK[o.medal]));
    autosave();
  }));

  // fresh game state: the opening quest is already underway (reset() replays its intro)
  loading = true;
  try {
    accept('mq_arrival', true);
  } finally {
    loading = false;
  }

  // ---------------------------------------------------------- facade

  const logic: Logic = {
    data: DATA,
    get level() { return S.level; },
    get xp() { return S.xp; },
    get xpToNext() { return toNext(); },
    get tenge() { return S.tenge; },
    stats,
    addXp,
    rewardXp: (id, paid = false) => {
      const q = QUESTS[id];
      if (!q) return 0;
      if (paid && id in paidXp) return paidXp[id];
      return q.kind === 'main' ? q.reward.xp : sideXp(q.reward.xp);
    },
    addTenge,
    damageToEnemy: (def, hit) => {
      const w = S.gear[weaponSlot(hit.weaponClass)];
      return computeDamageToEnemy(stats(), w ? ITEMS[w] : undefined, def, hit, rand);
    },
    damageToPlayer: (def, power) => computeDamageToPlayer(stats(), def, power, rand),
    eagleDamage: (def) => Math.max(1, Math.round((18 + 6 * S.level) * levelMult(S.level, def.level) * (1 - def.armor * 0.5))),

    add,
    remove,
    count,
    list,
    equip,
    unequip,
    equipped: (slot) => (S.gear[slot] ? ITEMS[S.gear[slot]!] : undefined),
    autoEquip,
    use,
    buffs: () => S.buffs,
    buy,
    sell,
    price,
    stockLeft,
    milk: () => {
      if (S.kept['milked'] && (S.keptUntil['milked'] ?? -1) >= hoursNow()) {
        toast('The mares are milked already today');
        return 0;
      }
      S.kept['milked'] = 'yes';
      S.keptUntil['milked'] = hoursNow() + 24 * MILKING.perDay;
      add('kumis', MILKING.kumis);
      toast(`You milk the mares: ${MILKING.kumis} flasks of kumis`, 'good');
      return MILKING.kumis;
    },

    skillsFor: (c) => Object.values(DATA.skills).filter((s) => s.weapon === c && s.unlockLevel <= S.level).sort((a, b) => a.unlockLevel - b.unlockLevel),

    rollLoot,

    questState,
    progress: (id) => S.quests[id],
    active: () => activeList().sort((a, b) => (QUESTS[a.id].kind === 'main' ? 0 : 1) - (QUESTS[b.id].kind === 'main' ? 0 : 1)),
    get tracked() { return S.tracked ?? undefined; },
    track: (id) => {
      S.tracked = id && isActive(id) ? id : null;
      retrack();
    },
    accept: (id) => (QUESTS[id]?.kind === 'happening' ? startHappening(id) : accept(id)),
    abandon,
    objectiveLines,
    marker: () => (S.tracked ? markerFor(S.tracked) : undefined),
    markerFor,
    completions: (id) => S.completions[id] ?? 0,
    startHappening,
    happeningLeft: (id) => S.happenings[id],

    talk,
    choose,
    speaker,

    get day() { return S.day; },
    clock,
    keep: (key, value, days = 1) => {
      S.kept[key] = value;
      S.keptUntil[key] = hoursNow() + 24 * Math.max(0, days);
    },
    kept: (key) => (key in S.kept && (S.keptUntil[key] ?? -1) >= hoursNow() ? S.kept[key] : undefined),
    bountyBoard: () => {
      fillBoard();
      return S.board.map((id) => QUESTS[id]);
    },

    medal: (id) => S.medals[id] ?? 'none',
    bestScore: (id) => S.best[id],

    discovered: () => [...S.discovered],
    isDiscovered: (poi) => S.discovered.includes(poi),
    pickedUp: (id) => S.pickups.includes(id),
    pickupCount: (kind) => S.pickupKinds[kind] ?? 0,
    spawnActive,
    activeSpawns: (phase) => DATA.spawns.filter((g) => spawnActive(g, phase)),

    hasFlag: (f) => flags.has(f),
    setFlag,
    clearFlag,

    save,
    load,
    exportSave,
    importSave,
    get sameWorld() { return sameWorld; },
    get samePlace() { return samePlace; },
    get newerSave() { return newer(); },
    reset,
    getBlob: <T>(key: string) => S.blobs[key] as T | undefined,
    setBlob: (key, value) => {
      S.blobs[key] = value;
    },
    debugStep: (id) => {
      let p = id ? S.quests[id] : Object.values(S.quests).find((q) => !q.done && QUESTS[q.id].kind === 'main');
      if (!p) {
        const next = Object.values(QUESTS).find((q) => q.kind === 'main' && questState(q.id) === 'available');
        if (next && accept(next.id, true)) p = S.quests[next.id];
      } else if (!p.done) completeStep(p);
      const cur = Object.values(S.quests).find((q) => !q.done && QUESTS[q.id].kind === 'main');
      return cur ? cur.id + ':' + cur.step : 'none';
    },

    update: (dt) => {
      S.playTime += dt;
      if (S.buffs.length) {
        for (const b of S.buffs) b.left -= dt;
        S.buffs = S.buffs.filter((b) => b.left > 0);
      }
      for (const id of Object.keys(S.happenings)) {
        S.happenings[id] -= dt;
        if (S.happenings[id] <= 0) {
          toast(`${QUESTS[id]?.title ?? id}: the moment has passed.`, 'warn');
          dropQuest(id, 'expired');
        }
      }
      autosaveIn -= dt;
      if (autosaveIn <= 0) save();
    },
    dispose: () => {
      for (const off of offs) off();
      offs.length = 0;
    },
  };
  return logic;
}
