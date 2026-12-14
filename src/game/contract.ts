// The seam between the two halves of the game.
//
//   presentation (src/world, src/actors, src/gfx, src/ui): three.js, Rapier,
//     input, camera, animation, HUD. Owns positions, hit detection, timing.
//   logic (src/game): rules and data. Stats, damage maths, XP, items, loot,
//     quests, bounties, saves. Pure TypeScript, runs under plain node.
//
// The two talk only through the typed bus below and the `Logic` facade.
// Logic never imports three.js or touches the DOM.

import type { Emitter } from '../core/events.ts';

// ------------------------------------------------------------ Shared enums

export type TimePhase = 'dawn' | 'day' | 'dusk' | 'night';
export type Tier = 'normal' | 'rare' | 'elite' | 'boss';
export type Medal = 'none' | 'bronze' | 'silver' | 'gold';

/** Visual + behavioural archetypes the presentation layer knows how to build. */
export type Archetype =
  | 'wolf' // pack hunter, circles, lunges
  | 'leopard' // ambusher on the crags, pounces
  | 'boar' // charges in a straight line
  | 'stone' // stone warrior (balbal): slow, heavy, wakes at dusk
  | 'wight' // restless dead with a blade
  | 'wightArcher' // restless dead with a bow
  | 'raider' // mounted horse-thief: lance and bow from the saddle
  | 'ghostRider' // spectral horseman, night only
  | 'giant' // the Storm Walker
  | 'guardian' // dungeon mini-boss
  | 'khan'; // final boss

export type PassiveKind = 'sheep' | 'deer' | 'ibex' | 'marmot' | 'horse';

export type WeaponClass = 'sabre' | 'spear' | 'axe' | 'bow' | 'javelin';
export const isRanged = (c: WeaponClass): boolean => c === 'bow' || c === 'javelin';

export type ItemKind = 'weapon' | 'armor' | 'tack' | 'consumable' | 'material' | 'quest' | 'trophy';
export type Rarity = 'common' | 'fine' | 'rare' | 'epic' | 'legendary';
export type EquipSlot = 'melee' | 'ranged' | 'coat' | 'hat' | 'boots' | 'charm' | 'saddle' | 'bridle' | 'blanket';

// ------------------------------------------------------------ Data shapes

export interface SkillDef {
  id: string;
  name: string;
  desc: string;
  /** Weapon class this skill belongs to, or 'any' for utilities. */
  weapon: WeaponClass | 'any';
  cooldown: number; // seconds
  staminaCost: number;
  unlockLevel: number;
  /** Damage multiplier on weapon damage (0 for non-damaging). */
  power: number;
  /**
   * Presentation hook: which move the player performs. The presentation layer
   * implements exactly these: 'whirlwind' (sabre spin), 'riposte' (sabre dash
   * cut), 'impale' (spear lunge that pierces a line), 'sweep' (spear wide
   * arc knock-back), 'cleave' (axe overhead slam, AoE), 'warcry' (axe: buff +
   * stagger around), 'volley' (bow: 3-arrow fan), 'piercing' (bow: charged
   * shot through enemies), 'barrage' (javelin: three quick throws),
   * 'thunderspear' (javelin: heavy AoE throw).
   */
  move: 'whirlwind' | 'riposte' | 'impale' | 'sweep' | 'cleave' | 'warcry' | 'volley' | 'piercing' | 'barrage' | 'thunderspear';
  icon: string; // icon key, see ICONS in ui
}

export interface ItemDef {
  id: string;
  name: string;
  kind: ItemKind;
  rarity: Rarity;
  desc: string;
  icon: string;
  level?: number; // required level
  value: number; // tenge
  stack?: number; // max stack, default 1 for gear, 99 otherwise
  slot?: EquipSlot;
  // weapon
  weaponClass?: WeaponClass;
  damage?: number;
  /** Extra damage multiplier when used from the saddle (e.g. lance at gallop). */
  mountedBonus?: number;
  // armor / tack / charm stat bonuses
  bonus?: Partial<{ hp: number; attack: number; defense: number; stamina: number; crit: number; horseSpeed: number; horseStamina: number; horseRecover: number; xp: number }>;
  // consumable
  heal?: number; // fraction of max hp
  buff?: { stat: 'attack' | 'defense' | 'speed'; amount: number; seconds: number };
  /** Cosmetic key the presentation layer maps to colours/meshes. */
  look?: string;
}

export interface LootEntry {
  item: string;
  chance: number; // 0..1
  min?: number;
  max?: number;
}

export interface EnemyDef {
  id: string;
  /** the enemy this one is a twin of (the barrow's dead at level 20 after the Khan): a kill of it counts as one of that */
  of?: string;
  name: string;
  archetype: Archetype;
  tier: Tier;
  level: number;
  hp: number;
  damage: number;
  /** Fraction of incoming damage removed, 0..0.8 */
  armor: number;
  speed: number; // m/s at full chase
  aggro: number; // metres
  leash: number; // metres from spawn before it gives up
  xp: number;
  tenge: [number, number];
  loot: LootEntry[];
  /** Model scale multiplier (rares are bigger). */
  scale: number;
  /** Cosmetic variant key: 'grey' | 'white' | 'black' | 'gold' | 'moss' | 'frost' | 'ember' ... */
  look: string;
  /** Title shown under the name plate for elites and bosses. */
  title?: string;
}

export interface SpawnGroup {
  id: string;
  enemy: string; // EnemyDef id
  count: number;
  /** Centre: a POI id, or explicit coordinates. */
  poi?: string;
  x?: number;
  z?: number;
  radius: number;
  respawn: number; // seconds, 0 = never
  /** Only present in these phases (omit = always). */
  phases?: TimePhase[];
  /** Only present while this quest step is active: "questId:stepIndex". */
  whenStep?: string;
  /** Only present once this flag is set / not set. */
  whenFlag?: string;
  unlessFlag?: string;
  /** Only present once this quest has been completed. */
  afterQuest?: string;
  /** Underground (inside the barrow). Presentation places these by room id. */
  room?: string;
}

export type Objective =
  | { type: 'talk'; npc: string; text?: string }
  /** mounted: only kills from the saddle count; foot: only kills on foot (chapter 2, order 4.3) */
  | { type: 'kill'; enemy?: string; archetype?: Archetype; tier?: Tier; group?: string; count: number; mounted?: boolean; foot?: boolean; weaponClass?: WeaponClass; text?: string }
  | { type: 'reach'; poi: string; text?: string; mounted?: boolean }
  | { type: 'collect'; item: string; count: number; text?: string }
  | { type: 'pickup'; kind: string; count: number; text?: string; untold?: boolean } // world pickups: 'snow_lotus', 'petroglyph', 'ribbon', 'lamb', 'feather', 'cache'; untold: the screen keeps no count (5.4a)
  | { type: 'interact'; target: string; text?: string } // presentation-defined interactables
  | { type: 'tame'; text?: string }
  | { type: 'name_horse'; text?: string }
  /** run: taken as he passes, at more than a walk (order 4.4, the whistle) */
  | { type: 'mount'; run?: boolean; text?: string }
  | { type: 'eagle_mark'; tag: string; count: number; text?: string } // tag = SpawnGroup id or poi id
  | { type: 'eagle_strike'; count: number; text?: string }
  | { type: 'activity'; activity: string; medal?: Medal; text?: string } // race / kokpar / courier ids
  | { type: 'phase'; phase: TimePhase; text?: string } // wait until dusk etc.
  | { type: 'hit_target'; count: number; text?: string } // archery butts
  /** marks on the long lane (order 4.5); gallop: only shots loosed at the gallop count */
  | { type: 'hit_lane'; count: number; gallop?: boolean; text?: string }
  /** the reins dropped: he holds the gallop and his line with the bow up (order 4.5, bow.ts REINS) */
  | { type: 'reins'; text?: string }
  | { type: 'flag'; flag: string; text?: string }; // set by presentation scripts (boss phases, dungeon doors)

export interface QuestStep {
  /** One line shown in the tracker. */
  text: string;
  objectives: Objective[];
  /** POI id or SpawnGroup id the compass points at (optional). */
  marker?: string;
  /** Flags set when the step starts / completes (drive world scripts). */
  setOnStart?: string[];
  setOnDone?: string[];
  /** Things handed over when the step completes (a gift in the middle of a chapter: Erbol's bow).
   *  A thing the save already holds is not given again (V2-BUILD 7.13). */
  give?: Array<{ item: string; count?: number }>;
  /** Dialogue played when the step completes (speaker npc id + lines). */
  outro?: DialogueLine[];
}

export interface DialogueLine {
  who: string; // npc id or 'player'
  text: string;
}

export interface QuestReward {
  xp: number;
  tenge: number;
  items?: Array<{ item: string; count?: number }>;
  unlock?: string[]; // flags, e.g. 'unlock:bow', 'unlock:eagle'
}

export interface QuestDef {
  id: string;
  title: string;
  kind: 'main' | 'side' | 'bounty' | 'happening';
  level: number;
  giver?: string; // npc id
  summary: string;
  /** Quest ids that must be complete first. */
  requires?: string[];
  intro?: DialogueLine[];
  steps: QuestStep[];
  reward: QuestReward;
  repeatable?: boolean;
}

export interface NpcDef {
  id: string;
  name: string;
  title: string;
  poi: string; // where they stand
  /** Cosmetic key: 'elder' | 'smith' | 'healer' | 'hunter' | 'horsemaster' | 'child' | 'herder' | 'bard' | 'trader' ... */
  look: string;
  /** Idle chatter when they have nothing to offer. */
  barks: string[];
  /** what is sold; `flag`: kept back until the rider has that flag (order 5.8: a name opens the smith's best tack) */
  vendor?: Array<{ item: string; stock?: number; flag?: string }>;
}

export interface ActivityDef {
  id: string;
  name: string;
  kind: 'race' | 'kokpar' | 'courier';
  poi: string;
  desc: string;
  /** race: seconds for gold/silver/bronze. kokpar: points. courier: seconds. */
  medals: { gold: number; silver: number; bronze: number };
  rewards: Record<Exclude<Medal, 'none'>, QuestReward>;
}

// ------------------------------------------------------------ Runtime state

export interface DerivedStats {
  level: number;
  maxHp: number;
  maxStamina: number;
  attack: number; // flat bonus added to weapon damage
  defense: number; // 0..0.75 fraction
  crit: number; // 0..1
  horseSpeed: number; // multiplier, 1 = base
  horseStamina: number; // multiplier
  /** how fast his wind comes back: a multiplier (order 5.11, the blanket) */
  horseRecover: number;
}

export interface QuestProgress {
  id: string;
  step: number;
  /** One counter per objective of the current step. */
  counts: number[];
  done: boolean;
}

export interface DamageResult {
  amount: number;
  crit: boolean;
  killed: boolean;
}

/** What the presentation layer tells logic about a hit it has detected. */
export interface HitInfo {
  weaponClass: WeaponClass;
  /** Multiplier from the move: combo finisher 1.4, heavy 2.0, skill power, ... */
  power: number;
  mounted: boolean;
  /** Player horse speed 0..1 of max (lance damage scales with it). */
  gallop: number;
  headshot?: boolean;
  backstab?: boolean; // struck from tall grass / unaware
  /** a shot loosed on the still moment (order 4.5) */
  still?: boolean;
}

// ------------------------------------------------------------ Events

export interface GameEvents {
  // ---- presentation -> logic (facts about the world)
  'enemy:killed': { def: EnemyDef; group?: string; x: number; y: number; z: number; mounted: boolean; weaponClass: WeaponClass | 'eagle' | 'trample' };
  'npc:talk': { npc: string };
  'poi:enter': { poi: string };
  'world:pickup': { kind: string; id: string };
  'world:interact': { target: string };
  'horse:tamed': Record<string, never>;
  'horse:named': { name: string };
  /** run: his speed when he was taken, m/s (0 at a stand) */
  'player:mount': { mounted: boolean; run?: number };
  'eagle:mark': { tag: string };
  'eagle:strike': Record<string, never>;
  'target:hit': Record<string, never>;
  /** a mark on the long lane struck (order 4.5): on the still moment, and at the gallop */
  'lane:hit': { still: boolean; gallop: boolean };
  /** he held the gallop and his line with the reins dropped (order 4.5) */
  'reins:held': Record<string, never>;
  'time:phase': { phase: TimePhase };
  'activity:done': { activity: string; score: number; medal: Medal };
  'player:died': Record<string, never>;

  // ---- logic -> presentation (things to show)
  'quest:started': { quest: QuestDef };
  'quest:progress': { quest: QuestDef; progress: QuestProgress };
  'quest:step': { quest: QuestDef; step: number };
  /** `xp`: the experience it paid (side work pays in step with the story, order 8.8; logic.rewardXp(id, true)) */
  'quest:done': { quest: QuestDef; xp?: number };
  /** An active quest went away without completing (abandoned, or a happening ran out of time). */
  'quest:removed': { quest: QuestDef; reason: 'abandoned' | 'expired' };
  'flag:set': { flag: string };
  'xp:gain': { amount: number; total: number; toNext: number };
  'level:up': { level: number; stats: DerivedStats };
  'item:gain': { item: ItemDef; count: number };
  'tenge:change': { amount: number; total: number };
  'gear:change': { slot: EquipSlot; item: ItemDef | null };
  'discover': { poi: string };
  'dialogue': { lines: DialogueLine[]; then?: () => void };
  'toast': { text: string; tone?: 'info' | 'good' | 'warn' | 'lore' };
  'save': Record<string, never>;
}

export type Bus = Emitter<GameEvents>;

/** Services the presentation layer hands to logic. */
export interface WorldQuery {
  phase(): TimePhase;
  playerPos(): { x: number; y: number; z: number };
  isMounted(): boolean;
}
