// The seam between the sky-and-wildlife simulation (src/play/skylife.ts: the
// eagle companion, weather and lightning, happenings, ambient animals and
// birds; no three.js, no DOM) and what the player sees (models, rain, sky,
// sound, HUD, minimap).
//
// Axes as everywhere: x east, z south, y up, yaw = atan2(dx, dz) (0 faces +z).

import type { EnemyDef } from '../game/contract.ts';
import type { HappeningDef } from '../game/data/quests.ts';

// ------------------------------------------------------------ shared inputs

/**
 * The rider, refreshed by the host every frame. `Encounters.player` (an
 * AiPlayer) satisfies this as is.
 */
export interface SkyRider {
  x: number;
  /** Feet height. */
  y: number;
  z: number;
  yaw: number;
  mounted: boolean;
  /** Ground velocity (optional: estimated from positions when absent). */
  vx?: number;
  vz?: number;
  /** Horizontal speed, m/s (optional). */
  speed?: number;
  /** Crouched or still in tall grass (animals notice later). */
  concealed?: boolean;
  /** Underground room id. null or '' = on the surface. */
  room?: string | null;
}

/**
 * An enemy the eagle can see and strike. `Actor` from src/game/ai/types.ts
 * satisfies this, so `Encounters.actors` can be passed straight in.
 */
export interface SkyEnemy {
  readonly id: number;
  readonly def: EnemyDef;
  x: number;
  y?: number;
  z: number;
  alive: boolean;
  hidden: boolean;
  /** Spawn group id ('' for summons): marking a group's member emits 'eagle:mark' {tag: group} once per actor. */
  group?: string;
  /** '' on the surface; underground actors are never seen. */
  room?: string;
  /** On horseback (the talons aim higher). */
  mounted?: boolean;
}

/** A thing in the world the eagle can mark (waking stones, a camp, a cache...). Given once at construction. */
export interface WorldMark {
  /** Unique id, remembered in the save once marked. */
  id: string;
  /** Objective tag the 'eagle:mark' event carries (e.g. 'waking_stones'). */
  tag: string;
  x: number;
  z: number;
}

// ------------------------------------------------------------ the eagle

export type EagleState = 'perched' | 'launch' | 'soar' | 'scout' | 'stoop' | 'strike' | 'return';

/** One entry of Eagle.marked: show it on the HUD / minimap while t < EAGLE.markShow. */
export interface MarkedThing {
  kind: 'enemy' | 'mark';
  /** Actor id (enemy) or WorldMark id (mark). */
  id: number | string;
  /** Objective tag for marks, the enemy def id for enemies. */
  tag: string;
  x: number;
  z: number;
  /** Seconds since it was (re)seen. */
  t: number;
}

export interface EagleHost {
  /** Ground height (surface). */
  heightAt(x: number, z: number): number;
  /** The one wind over (x, z), m/s, the way it blows (the weather's windAt). Aloft she drifts on it. */
  windAt?(x: number, z: number, out: { x: number; z: number }): { x: number; z: number };
  /** The strike landed: apply `amount` to the actor with this id (e.g. enc.damage(actor, amount, 'eagle', x, z, 0.6)). */
  damageEnemy(id: number, amount: number, x: number, z: number): void;
  /** Feathers and a screech at the hit point. Called just before damageEnemy. */
  onStrike?(id: number, x: number, y: number, z: number): void;
  /** A world mark was marked for the first time ('eagle:mark' has been emitted). */
  onMark?(m: MarkedThing): void;
  /** An enemy was revealed (first sighting, or seen again after it timed out). */
  onReveal?(m: MarkedThing): void;
  /** State changes: 'launch' (cry), 'stoop' (lining up), 'strike', 'return', 'perched' (lands on the arm), ... */
  onState?(state: EagleState, prev: EagleState): void;
  /** The dive itself begins (wings fold, swoop whistle): about 1-2 s before onStrike. */
  onDive?(x: number, y: number, z: number): void;
}

export interface EagleSave {
  marks: string[];
}

// ------------------------------------------------------------ weather

export type WeatherKind = 'clear' | 'breeze' | 'rain' | 'storm';

export interface StormCell {
  /** A cell exists (drifting, forced or quest). */
  active: boolean;
  x: number;
  z: number;
  /** Radius of the rain, metres (full intensity inside ~55% of it). */
  r: number;
  /** Drift velocity, m/s. */
  vx: number;
  vz: number;
  /** 0..1 current strength at its centre (ramps in and out). */
  strength: number;
  /** Throws lightning. */
  lightning: boolean;
}

export interface Bolt {
  x: number;
  z: number;
  /** Seconds in the current state, and its length. */
  t: number;
  dur: number;
  /** 'warn': ground telegraph (t/dur fills it), then 'strike': the bolt and its glow. */
  state: 'warn' | 'strike';
  /** Aimed at the rider (telegraphed). */
  aimed: boolean;
}

export interface WeatherHost {
  /** A bolt hit the ground: flash, thunder, scorch. */
  onBolt?(x: number, z: number): void;
  /** An aimed bolt's warning begins at (x, z): its ring is on the ground from this frame (order 7.9a: heard with it). */
  onBoltWarn?(x: number, z: number): void;
  /** The rider stood within 3.2 m of a bolt (never in a camp / at an NPC, never underground). The host applies it (i-frames, death...). */
  hurtRider?(amount: number, x: number, z: number): void;
  /** Animals around (x, z) within r should bolt (herd, critters, birds). */
  onScare?(x: number, z: number, r: number): void;
  /** kind at the rider changed. */
  onKind?(kind: WeatherKind, prev: WeatherKind): void;
}

export interface WeatherOpts {
  seed?: number;
  /** Seconds of play before the first ambient storm (default 300..600 random). */
  firstStorm?: number;
}

// ------------------------------------------------------------ happenings

export interface HappeningsHost {
  onHappening?(def: HappeningDef, id: string): void;
  /** The rider is tied up (a race, kokpar, a boss fight, a conversation or a menu): no happening starts, the roll waits. */
  busy?(): boolean;
}

export interface HappeningsOpts {
  seed?: number;
  /** Seconds between happenings (default 360). */
  gap?: number;
  /** The rider must be within this of the happening's place (default 170). */
  range?: number;
  /** Seconds before the same happening may come again (default 900). */
  repeatGap?: number;
}

// ------------------------------------------------------------ wildlife

export interface WildlifeHost {
  heightAt(x: number, z: number): number;
  /** Deep water, cliffs, solid props, the zone edge: animals keep off. */
  blocked(x: number, z: number): boolean;
  /** Sound hook: 'bleat', 'scatter', 'bolt', 'whistle', 'popup', 'dive', ... (i = critter index). */
  cue?(name: string, i: number, x: number, z: number): void;
}

export interface BirdsHost {
  heightAt(x: number, z: number): number;
  /** A flock burst up (wing clatter). */
  onBurst?(flock: number, x: number, z: number): void;
}

