// The seam between the enemy simulation (src/play/encounters.ts: spawning,
// brains, movement, strikes, projectiles; no three.js) and what the player
// sees and feels (src/play/*view*.ts, game.ts: models, VFX, sound, camera).

import type { EnemyDef, HitInfo, WeaponClass } from '../game/contract.ts';
import type { Actor, AiPlayer, ShotSpec, StrikeSpec } from '../game/ai/types.ts';
import type { LootRoll } from '../game/logic.ts';
import type { Kind } from '../game/ai/kinds.ts';
import type { StanceDef } from '../game/data/stances.ts';

/** Solid size of a body, metres (already scaled by def.scale; riders include the horse). */
export interface BodySize {
  radius: number;
  height: number;
  /** Height of the middle of the chest above the feet: where arrows are aimed. */
  aimY: number;
  /** Hits above this height above the feet count as head shots (Infinity = none). */
  headY: number;
}

/** What the simulation needs to know about the player, refreshed by the host every frame before update(). */
export interface PlayerState extends AiPlayer {
  radius: number;
  height: number;
  /** Dodge i-frames, cutscenes: nothing lands. */
  untouchable: boolean;
  /** Holding a block; the simulation checks the facing itself (blocks cover 140 degrees ahead of `yaw`). */
  blocking: boolean;
}

/** A blow that has geometrically reached the player. */
export interface PlayerHit {
  /** Already through Logic.damageToPlayer; halve nothing here. */
  amount: number;
  from: Actor | null;
  def: EnemyDef | null;
  fromX: number;
  fromZ: number;
  knock: number;
  unhorse: boolean;
  /** 'bite', 'slam', 'arrow', ... */
  kind: StrikeSpec['kind'] | ShotSpec['kind'];
  /** The player's block caught it (amount is already reduced). */
  blocked: boolean;
}

export interface LiveTelegraph {
  id: number;
  actor: Actor;
  shape: 'circle' | 'cone' | 'line';
  /** Current world placement (already follows the actor when asked to). */
  x: number;
  y: number;
  z: number;
  yaw: number;
  size: number;
  width: number;
  /** Seconds since it appeared, and its full length. Removed when t >= dur. */
  t: number;
  dur: number;
}

export interface Projectile {
  id: number;
  kind: ShotSpec['kind'] | 'player_arrow' | 'player_javelin';
  /** null = shot by the player. */
  owner: Actor | null;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** Position at the previous step (for drawing trails). */
  px: number;
  py: number;
  pz: number;
  gravity: number;
  age: number;
  /** Flying. When false it is stuck where it hit for `stuckT` more seconds, then removed. */
  flying: boolean;
  stuckT: number;
  /** Stuck in this actor (moves with it), if any. */
  stuckIn: Actor | null;
  /** A player's shot's damage inputs (its draw, its gallop, the still moment). */
  readonly hit: HitInfo;
}

export interface PlayerShot {
  kind: 'arrow' | 'javelin';
  x: number;
  y: number;
  z: number;
  /** Unit direction. */
  dx: number;
  dy: number;
  dz: number;
  speed: number;
  gravity: number;
  /** Damage inputs for Logic.damageToEnemy (headshot is filled in by the simulation). */
  hit: HitInfo;
  /** 0..1 for the brain's HitEvent and the knock-back. */
  force: number;
  /** Extra enemies it passes through (0 = stops in the first). */
  pierce?: number;
  /** Blast radius on impact, metres. */
  radius?: number;
}

export interface MeleeSweep {
  /** Attacker's feet and facing (model yaw, 0 faces +z). */
  x: number;
  y: number;
  z: number;
  yaw: number;
  range: number;
  /** Full arc in radians. */
  arc: number;
  hit: HitInfo;
  /** 0..1 for the brain's HitEvent and the knock-back. */
  force: number;
  /** At most this many enemies (default: all in the arc). */
  max?: number;
  /**
   * A stance's blow (order 3.4, V2-BUILD 7.5): each enemy's kind as it stands now (src/game/ai/kinds.ts) makes it
   * heavy on the stance's own kind and light on the rest; a boss of its kind takes a quarter more.
   */
  stance?: StanceDef | null;
  /** Push what it hits back this far, m (Herder's sweeps); bosses are not pushed. */
  push?: number;
}

export interface ActorHit {
  actor: Actor;
  amount: number;
  crit: boolean;
  killed: boolean;
  headshot: boolean;
  /** The actor could not be hurt (statue, boss transition): amount 0, play a clang. */
  immune: boolean;
  /** The actor's guard (wight 'block' pose) caught a light blow from the front: amount already reduced. */
  blocked?: boolean;
  /** World point of the hit, for sparks and numbers. */
  x: number;
  y: number;
  z: number;
  weaponClass: WeaponClass | 'eagle' | 'trample';
  /** The blow's force was V1's heavy, 0.7 or more (order 3.4: a stance's strikes are heavy on its own kind only). */
  heavy?: boolean;
  /** What the enemy was when the blow landed (src/game/ai/kinds.ts), for a stance's blow. */
  kind?: Kind | null;
}

/** Everything the simulation asks of, and tells, the presentation. All callbacks are optional. */
export interface EncounterHost {
  /** Ground height. `room` is '' on the surface, a barrow room id underground. */
  heightAt(x: number, z: number, room: string): number;
  /** Deep water, cliffs, solid props: brains should not path here. */
  blocked(x: number, z: number, room: string): boolean;
  /**
   * Shut even to a body the rider shoves aside (blocked less the cliffs: a bank the rider's horse stands on is
   * ground a fight's man beside him can be pushed onto). Absent: blocked.
   */
  shut?(x: number, z: number, room: string): boolean;
  /** Where an underground room is, or null if it is not built: its spawn groups are then skipped. */
  roomAnchor(room: string): { x: number; y: number; z: number; r: number } | null;
  /** 0..1 storm intensity at the player. */
  storm(): number;
  /** A blow reached the player. Return false if it did not land after all (the host has the last word). */
  hitPlayer(hit: PlayerHit): boolean;

  onSpawn?(a: Actor): void;
  /** The actor is gone from the world (despawned, or its corpse was cleared). */
  onRemove?(a: Actor): void;
  onDeath?(a: Actor, hit: ActorHit, loot: LootRoll): void;
  onActorHit?(hit: ActorHit): void;
  onCue?(a: Actor, name: string, x: number, z: number): void;
  onTelegraph?(t: LiveTelegraph): void;
  /** A melee attack went off (whether or not it connected): whoosh, dust, shake. */
  onStrike?(a: Actor, s: StrikeSpec, landed: boolean): void;
  onShot?(p: Projectile): void;
  /** A projectile stopped: 'ground' | 'static' | 'actor' | 'player' | 'expired'. */
  onImpact?(p: Projectile, what: 'ground' | 'static' | 'actor' | 'player' | 'expired', actor: Actor | null): void;
}
