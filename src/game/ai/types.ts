// The seam between enemy brains (pure logic, src/game/ai) and the presentation
// (models, animation, collision, VFX). A brain reads the world through AiWorld,
// writes its intent onto the Actor, and triggers attacks through AiWorld.
//
// Brains never import three.js. Units: metres, seconds, radians. World axes:
// x east, z south, y up. Yaw 0 faces +z; yaw = atan2(dx, dz).

import type { EnemyDef, TimePhase } from '../contract.ts';

/** What the body is doing. The presentation maps each to animation. */
export type Pose =
  | 'idle' // standing, looking about
  | 'sleep' // dormant: wolves curled up, stone warriors as statues, wights in the ground
  | 'walk'
  | 'run'
  | 'alert' // noticed something, staring at it
  | 'stalk' // low, slow approach (wolves in grass, leopards)
  | 'howl' // or roar / war cry: a beat of theatre
  | 'windup' // telegraphing an attack (poseDur = time until the strike)
  | 'strike' // the attack's active frames
  | 'recover' // after the strike, open to punishment
  | 'charge' // committed straight-line rush
  | 'leap' // airborne pounce (lift > 0)
  | 'aim' // drawing a bow / holding a throw
  | 'block'
  | 'stagger' // flinching from a hit
  | 'down' // knocked flat, getting up
  | 'special' // boss set-piece move, see `attack`
  | 'dead';

export interface Actor {
  readonly id: number;
  readonly def: EnemyDef;
  /** Spawn group id ('' for summoned). */
  group: string;

  // ---- owned by the presentation (brains read these)
  x: number;
  y: number;
  z: number;
  /** Actual facing; the presentation turns it toward faceYaw at turnRate. */
  yaw: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  homeX: number;
  homeZ: number;
  /** Radius of the spawn area around home. */
  homeR: number;
  /** Underground room id for barrow enemies, '' on the surface. */
  room: string;

  // ---- written by the brain every update
  /** Desired ground velocity in m/s. The presentation moves and collides. */
  vx: number;
  vz: number;
  faceYaw: number;
  /** rad/s */
  turnRate: number;
  /** Height above the ground for leaps and falls, metres. */
  lift: number;
  pose: Pose;
  /** Seconds spent in the current pose. */
  poseT: number;
  /** Planned length of the pose in seconds (0 = open-ended / looping). */
  poseDur: number;
  /** Name of the current attack or special, for picking the animation: 'bite', 'lunge', 'slam', ... */
  attack: string;
  /** In combat with the player (shows the health bar, drives battle music). */
  aggro: boolean;
  /** Cannot be damaged (dormant statue, boss transition). */
  invulnerable: boolean;
  /** Hits do not stagger. */
  superArmor: boolean;
  /** On horseback: the presentation draws a horse under the rider. */
  mounted: boolean;
  /** Not drawn and not targetable (waiting in ambush, despawning). */
  hidden: boolean;
  /** Boss phase, 1-based. */
  phase: number;
  /** Scratch space for the brain. */
  mem: Record<string, number>;
}

export interface AiPlayer {
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  /** Horizontal speed, m/s. */
  speed: number;
  alive: boolean;
  mounted: boolean;
  /** Crouched or still inside tall grass: wolves and leopards lose sight beyond a few metres. */
  concealed: boolean;
  /** Owned by a minigame (breaking a horse, a race, kokpar): nobody picks a fight with a rider who cannot answer. */
  away?: boolean;
  /** Underground room id, '' on the surface. */
  room: string;
  /** The rider's level (Logic's). Below 4, one enemy attacks at a time (V2-PLAN 5, "Fair first"); unset counts as 4. */
  level?: number;
}

export interface StrikeSpec {
  kind: 'bite' | 'claw' | 'slash' | 'thrust' | 'slam' | 'kick' | 'charge' | 'shockwave' | 'trample';
  /** Reach from the actor's centre, metres. */
  range: number;
  /** Full width of the arc in front of the actor, radians (6.283 = all around). */
  arc: number;
  /** Multiplier on def.damage. */
  power: number;
  /** Knock-back speed given to the player, m/s. */
  knock: number;
  /** If set, the hit is a circle of `radius` at this world point instead of an arc at the actor. */
  atX?: number;
  atZ?: number;
  radius?: number;
  /** Knocks a rider out of the saddle. */
  unhorse?: boolean;
}

export interface ShotSpec {
  kind: 'arrow' | 'javelin' | 'boulder' | 'bolt' | 'spirit';
  /** m/s */
  speed: number;
  /** Multiplier on def.damage. */
  power: number;
  /** Launch height above the actor's feet. */
  fromY: number;
  /** Where it is aimed (world). The brain leads the target and adds spread itself. */
  aimX: number;
  aimY: number;
  aimZ: number;
  /** Downward acceleration, m/s^2 (0 = flies straight). */
  gravity: number;
  /** Blast radius on impact (0 = single target). */
  radius?: number;
}

/** A warning painted on the ground before a heavy attack lands. */
export interface TelegraphSpec {
  shape: 'circle' | 'cone' | 'line';
  x: number;
  z: number;
  yaw: number;
  /** circle: radius. cone: reach. line: length. */
  size: number;
  /** cone: arc in radians. line: width in metres. */
  width: number;
  /** Seconds until the hit. */
  dur: number;
  /** Stays attached to the actor (moves and turns with it). */
  follow?: boolean;
}

export interface AiWorld {
  /** Seconds since the session started. */
  time: number;
  phase: TimePhase;
  /** 0..1 storm intensity at the player. */
  storm: number;
  player: AiPlayer;
  heightAt(x: number, z: number): number;
  /** Deep water, cliffs, the zone edge, solid props: do not path here. */
  blocked(x: number, z: number): boolean;
  /** Resolve a melee hit now. Returns true if the player was hit (not dodged or out of reach). */
  strike(a: Actor, s: StrikeSpec): boolean;
  shoot(a: Actor, s: ShotSpec): void;
  telegraph(a: Actor, t: TelegraphSpec): void;
  /** Named moment for sound and VFX: 'howl', 'roar', 'wake', 'phase2', 'stomp', 'lightning', ... */
  cue(a: Actor, name: string, x?: number, z?: number): void;
  /** Bring in an add near a point. Returns null if the budget is full. */
  summon(enemyId: string, x: number, z: number): Actor | null;
  /** Set a logic flag ('khan:phase2', ...). */
  flag(name: string): void;
  /** Fill `out` with other living actors within `radius` of `a`; returns the count. */
  near(a: Actor, radius: number, out: Actor[]): number;
  /** Deterministic 0..1. */
  rand(): number;
}

export interface HitEvent {
  damage: number;
  /** Where the blow came from. */
  fromX: number;
  fromZ: number;
  /** 0..1: light hits ~0.3, heavy ~0.7, skills / lance at gallop 1. */
  force: number;
  /** The actor was unaware (stealth hit). */
  ambush: boolean;
}

export interface Brain {
  /** Called once when the actor spawns. */
  init(a: Actor, w: AiWorld): void;
  /** Called every simulation step while the actor is alive. */
  update(a: Actor, w: AiWorld, dt: number): void;
  /** Called after damage has been applied (hp already reduced, still alive). */
  onHit(a: Actor, w: AiWorld, hit: HitEvent): void;
}
