// The seam between the riding simulation (src/play/riding.ts: breaking the
// wild stallion, baiga races and the courier ride, kokpar, the wild herd; no
// three.js) and what the player sees and feels (game.ts, views, HUD, audio).
//
// All positions are world metres (x east, z south, y up); yaw = atan2(dx, dz)
// with models facing +z at yaw 0.

import type { Medal } from '../game/contract.ts';

/** The player as plain data, refreshed by the host every frame and passed to update(). */
export interface RiderState {
  x: number;
  y: number;
  z: number;
  yaw: number;
  vx: number;
  vz: number;
  /** Horizontal ground speed, m/s (the horse's when mounted). */
  speed: number;
  mounted: boolean;
  alive: boolean;
  /** Crouched / still in tall grass (the herd notices less). Optional. */
  concealed?: boolean;
}

/** Player intent for the minigames, refreshed every frame. One thumb: lean is the stick / tilt X. */
export interface RidingInput {
  /** -1 (lean left) .. 1 (lean right). Bronc ride: lean AGAINST the buck (lean = -buckDir). */
  lean: number;
  /** Grip the mane (bronc ride): softens bucks, costs grip, slows calming. */
  hold: boolean;
  /** 0..1 held pull (kokpar tug). Every rising edge past 0.5 also counts as a mash. */
  pull: number;
}

export type TamePhase = 'none' | 'approach' | 'riding' | 'thrown' | 'naming' | 'done';

/**
 * graze/lope: loping round the Running Ground with the herd (approach).
 * wary: watching you. bolt: galloping off. ridden: bucking with you on.
 * return: circling back after a throw. calm: tamed, standing. gone: he is your horse now.
 */
export type StallionState = 'graze' | 'lope' | 'wary' | 'bolt' | 'ridden' | 'return' | 'calm' | 'gone';

export interface StallionView {
  x: number;
  z: number;
  yaw: number;
  /** Ground speed m/s (gait: < 2 walk, < 5 trot, < 9 canter, else gallop). */
  speed: number;
  state: StallionState;
  /** 0..1 rear/buck pulse (peaks at the buck, decays in ~0.6 s): drive the rear-up animation. */
  buck: number;
  /** Draw him (false once he is the player's own horse). */
  visible: boolean;
  /** Which of the three stallions he is (riding.ts STALLIONS): his coat. */
  coat: number;
  /** His head is on the rider: he looks back at you (order 4.4). */
  looking: boolean;
}

export interface Checkpoint {
  x: number;
  z: number;
  r: number;
}

export interface RouteDef {
  id: string;
  /** Start line: where the rider is placed for the countdown, facing the first checkpoint. */
  start: { x: number; z: number; yaw: number };
  /** In order; the last one is the finish. Laps are already unrolled. */
  cps: Checkpoint[];
  laps: number;
  /** Start + checkpoints as a polyline, metres. */
  length: number;
  /** Rival riders (0 for the courier). */
  rivals: number;
}

/** "Press interact to start" data: shown near a start post. */
export interface ActivityOffer {
  id: string;
  name: string;
  desc: string;
  kind: 'race' | 'kokpar' | 'courier';
  /** Best score so far (seconds, or kokpar goals). */
  best: number | undefined;
  medal: Medal;
  /** The post. */
  x: number;
  z: number;
}

export interface RivalView {
  name: string;
  /** Cosmetic key: coat + clothes ('red', 'blue', 'white', 'black', 'gold', 'naiman'). */
  look: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  /** Kokpar: carrying the goat. Races: always false. */
  has: boolean;
  /** Races: crossed the line. */
  done: boolean;
  /** Races: his time, once he has crossed the line (s). */
  time?: number;
}

export interface FinishResult {
  activity: string;
  /** Seconds (races, courier) or goals (kokpar). */
  score: number;
  medal: Medal;
  /** Best score after this run. */
  best: number;
  /** This run beat the previous best (or there was none). */
  newBest: boolean;
  /** Races: 1 = first over the line (rivals that finished earlier + 1). Kokpar: 0. */
  place: number;
}

export interface RaceView {
  id: string;
  name: string;
  kind: 'race' | 'courier';
  /** Seconds since the gun (0 during the countdown). */
  t: number;
  /** The checkpoint to ride through next. */
  next: { x: number; z: number; r: number };
  /** Index of `next` in the route (== total once finished). */
  index: number;
  total: number;
  lap: number;
  laps: number;
  state: 'countdown' | 'run' | 'done';
  /** Countdown: 3, 2, 1, then 0 = go. */
  count: number;
  medalTimes: { gold: number; silver: number; bronze: number };
  /** Seconds on the clock at which the run ends with no medal (2.5x bronze). */
  limit: number;
  /** The rider touched a later checkpoint without this one: show "go back". */
  missed: boolean;
  /** Seconds left before an abort (dismounted / off the route / the clock running out), or -1. */
  abortIn: number;
  /** Set once finished (state 'done'), else null. */
  result: FinishResult | null;
}

export interface TugView {
  /** Player's grip 0..need: reach `need` to keep (or steal) the goat, 0 and the rival has it. */
  t: number;
  need: number;
  /** Index into kokpar.rivals. */
  rival: number;
  mode: 'keep' | 'steal';
}

export interface Goal {
  x: number;
  z: number;
  r: number;
}

export interface KokparView {
  /** Seconds played (0 during the countdown). */
  t: number;
  /** Seconds left in the match. */
  left: number;
  /** Player goals. */
  score: number;
  /** Rival goals (do not count, just colour). */
  rivalScore: number;
  /** countdown 3..1, play, reset (goat being thrown back in), done. */
  state: 'countdown' | 'play' | 'reset' | 'done';
  count: number;
  carrier: 'none' | 'player' | number;
  /** Where the goat is (on the ground, or the carrier's position). */
  carcass: { x: number; z: number };
  /** The player's kazan. */
  goal: Goal;
  /** The rivals' kazan at the other end. */
  rivalGoal: Goal;
  rivals: RivalView[];
  tug: TugView | null;
  /** Over the loose goat, slow enough: grab() will work. */
  canGrab: boolean;
  /** Alongside a rival carrier at his pace: pressing hold now shoulders the goat loose (order 5.6). */
  canShoulder: boolean;
  /** Carrying, with a barging rider alongside: hold now or be shouldered off the goat (order 5.6). */
  brace: boolean;
  /** Cap the player's horse at this speed now (m/s): 12.5 carrying the goat, 6 in a tug, 99 = no cap. */
  speedCap: number;
  result: FinishResult | null;
}

/** (edge: he rode out past the field's pennants; said at the rider) */
export type KokparCue = 'whistle' | 'grab' | 'steal' | 'goal' | 'lost' | 'end' | 'edge';
export type AbortReason = 'dismounted' | 'off-route' | 'died' | 'left-field' | 'time' | 'cancelled';

/** Everything the simulation asks of, and tells, the presentation. Only heightAt and blocked are required. */
export interface RidingHost {
  /** Ground height. */
  heightAt(x: number, z: number): number;
  /** Deep water, cliffs, solid props, the zone edge: horses do not go here. */
  blocked(x: number, z: number): boolean;

  /** Freeze / release the rider's controls (race and kokpar countdowns). */
  freeze?(on: boolean): void;
  /** Put the rider on the start line (race start). */
  placeRider?(x: number, z: number, yaw: number): void;

  // ---- the wild stallion
  /** The player leapt onto the stallion: seat him on `riding.stallion` until onThrown/onTamed. */
  onLeap?(): void;
  /** A buck went off (dir -1 left / 1 right, big = grip time). */
  onBuck?(dir: number, big: boolean): void;
  /** Thrown off: stand the player up at (x, z) and apply `damage` HP. */
  onThrown?(damage: number, x: number, z: number): void;
  /** He accepted the rider ('horse:tamed' already emitted). Swap the stallion for the player's own steed at stallion.x/z/yaw. */
  onTamed?(): void;
  /** Ask the player to name the horse. Call done(name) once (empty = first suggestion). */
  askName?(suggestions: string[], done: (name: string) => void): void;
  /** Herd sound/VFX hook: 'stampede', 'settle', 'snort', 'whinny'. */
  onHerdCue?(name: string, i: number, x: number, z: number): void;

  // ---- races, courier, kokpar
  /** Countdown beat: 3, 2, 1, then 0 = go. */
  onCountdown?(activity: string, n: number): void;
  onCheckpoint?(index: number, total: number): void;
  /** Rode past a later checkpoint: the one at race.next was missed. */
  onMissed?(): void;
  onFinish?(r: FinishResult): void;
  onAbort?(activity: string, reason: AbortReason): void;
  /** Kokpar moments. */
  onCue?(name: KokparCue, x: number, z: number): void;
}

export interface RidingOpts {
  seed?: number;
  /** Wild herd size (default 300). */
  herdSize?: number;
  /** Beyond this distance from the herd the sim steps 1 frame in 6 (default 230 m). */
  herdNear?: number;
}
