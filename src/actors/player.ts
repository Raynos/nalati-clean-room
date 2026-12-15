// The rider. Movement on foot and in the saddle, jump, dodge, mounting, the
// melee combo and the bow. Decides what the body does; hit resolution lives in
// the combat module, which listens to the callbacks below.

import * as THREE from 'three';
import type { Engine } from '../core/engine.ts';
import { HOLD_S, type Input } from '../core/input.ts';
import type { CameraRig, CameraTarget } from '../core/camera.ts';
import { GROUP, type CharacterBody, type Physics } from '../core/physics.ts';
import { clamp, damp, dampAngle, lerp, wrapAngle } from '../core/math.ts';
import type { WeaponClass } from '../game/contract.ts';
import { BONE, Human, type HumanGear } from './humanoid.ts';
import { HumanAnimator, type Stance } from './animator.ts';
import { FIGHT_BODY, playerReaction, react, staggerSecs } from '../game/fight-body.ts';
import { gaitNumber } from './gait.ts';
import { BURST, GAITS, type Steed } from './steed.ts';
import { carriedPast, joust } from '../play/pass.ts';
import { type Band, FOOT_WATER, RIDE_WATER, SWIM, bandOf, canFightIn, wadeShare } from './swim.ts';

export interface MeleeSwing {
  cls: WeaponClass;
  /** 1..3 combo step, 4 = skill. */
  step: number;
  /** Damage multiplier. */
  power: number;
  /** Reach and arc of the blow. */
  range: number;
  arc: number;
  mounted: boolean;
  gallop: number;
  /**
   * The lance couched at a gallop (order 6.4b): held on the line through COUCH of the thrust, it strikes on the first
   * frame it meets a foe. `landed` is set when it has; `final` on the last frame of the hold.
   */
  couched?: boolean;
  landed?: boolean;
  final?: boolean;
  /** its trail has been drawn (once a blow) */
  drawn?: boolean;
}

/** The couched lance's hold, as parts of the thrust: from, to. */
export const COUCH = { from: 0.3, to: 0.9 };

export interface PlayerEnv {
  /** 0..1 tall grass cover. */
  tall(x: number, z: number): number;
  /** Water depth in metres (0 on dry land). */
  water(x: number, z: number): number;
}

const FOOT = { r: 0.32, h: 1.76 };
/**
 * The held gait (V2-PLAN 4, order 2.5). A line is being given while the stick is tilted past `line`; he keeps
 * what he holds through `slack` s of a lifted thumb, and then the reins are slack: he holds nothing and stands.
 * Eased out of the gallop, the tilt the thumb lay at is a canter's from then on, and never less than `reach`.
 */
const HOLD = { line: 0.15, slack: 0.4, reach: 0.3 };
/** Under this speed, m/s, he is at a stand: the ease held is getting down, and the prompt offers it. */
export const STAND_SPEED = 0.4;
/** How near the horse must be to swing up, m: at a stand, and while he comes to the whistle (3.2 and 5 before V2-FINISH 6). */
export const MOUNT_REACH = { stand: 4.5, coming: 6.5 } as const;

/** Climbing on marked ledges (V2-BUILD 6.1; src/play/climbing.ts): on foot, it has the body while he is on the wall. */
export interface ClimbHook {
  /** Each frame on foot, before his own move: true while the climb has the body (it places him itself). */
  move(dt: number, input: Input, rig: CameraRig, live: boolean): boolean;
  /** After the body's animation, while he climbs: the climbing pose over it. */
  pose(): void;
}
/** The speed of the gait he has been eased back to: a stand, a walk, a trot, a canter. */
const CAP_SPEED = [0, GAITS.walk, GAITS.trot, GAITS.canter];
const RIDE = { r: 0.62, h: 2.5 };
/** How far ahead (m) the horse looks for a brink. */
const BRINK = [2.5, 4, 6];
/** On a deck, how far (m) ahead he looks for its side: a drop of more than a metre there is a brink. */
const DECK_EDGE = [1.2, 2.2];
/**
 * The slide down ground too steep to stand on (V2-BUILD 7.17): along the slope it gathers at `gain` m/s2 to
 * `top` m/s, and is lost at `lose` m/s2 once the feet are on footing again.
 */
const SLIDE = { gain: 14, top: 9, lose: 36 };
/**
 * A slide held by something below it (a trunk, a rock) slips along the slope and round: after `held` s going
 * nowhere it goes sideways for `slip` s, and to the other side once that way has gone nowhere as long. Shut in on
 * both sides, it is in a pocket between the slope and a trunk: the trunk parts for it for `part` s (and for as
 * long after as the body is still inside one), as trunks part for a wedged horse.
 */
const SLIP = { held: 0.1, slip: 0.35, part: 0.6 };
/**
 * A fall on foot (V2-BUILD 7.17), measured from the highest the feet were since they last stood: more than `roll` m
 * ends in a roll forward and costs health, from `cost[0]` of his health to `cost[1]` at `wake` m, and never the last
 * of it; more than `wake` m wakes him at the fire. Landing in water over the knee breaks any fall. The roll lasts
 * `secs`, carries him on at `speed` m/s, and turns him once about a point `pivot` m up.
 */
export const FALL = { roll: 3, wake: 8, cost: [0.15, 0.65], secs: 0.75, speed: 3.2, pivot: 0.5 } as const;
/** Ground steeper than this (the y of its normal) is not stood on: the controller's maxSlope. */
const STEEP_Y = Math.cos(0.95);
/**
 * The horse's shape with a rider up (V2-BUILD 7.11). The body's capsule (RIDE) is his barrel and the rider's
 * knees; his chest and his croup are balls `r` wide, `half` ahead of and behind his middle and `up` above his
 * feet (over what he steps across). He is as long as that, and it turns with him.
 */
const LONG = { half: 0.8, r: 0.4, up: 1.0 };
/** His nose is this far ahead of his body's capsule: he holds it off what he will not go into. */
const NOSE = LONG.half + LONG.r - RIDE.r;
/** m: a teleport this long (or into or out of a room under the earth) is a cut, and the camera is put with him (onPlaced) */
const PLACED = 2.5;
/**
 * The jump he takes by himself (V2-BUILD 7.2: "jumps by himself what is under a metre"): at `pace` of a trot or
 * faster, a thing met within his nose and `lead` s of his pace, `square` on (the cosine), seen by a ball `r` wide at
 * `low` m (over what he steps across), with nothing at `top` m (a metre and his ball's half) from there to `land` m
 * past it, and the ground there no more than `drop` m below.
 */
const JUMP = { pace: 0.85, lead: 0.45, square: 0.8, r: 0.3, low: 0.6, top: 1.35, land: 3, drop: 1.5 };
/** What he looks ahead for, and what his length is kept out of: walls, rocks, rails, carts. Trees part for him and ground is footing. */
const LOOK_MASK = GROUP.STATIC | GROUP.EDGE;
const LOOK = {
  /** his width as the controller needs it: the capsule and its skin */
  r: RIDE.r + 0.02,
  /** the look runs this far above his feet: over what he steps across */
  up: 0.45,
  /** how fast he loses his pace when he holds (1/s; the brink's) */
  check: 14,
  /** met this square on (the cosine), there is nothing to turn along */
  square: 0.94,
  /** a way round is this much room (m) along what he met */
  round: 0.6,
  /** or his width clear ahead this far (m) to one side: a post, a stone, a cart's corner. He bears off that way */
  aside: 1.3,
  /** by this much of his step */
  bear: 0.5,
  /** what he meets facing up this much (the y of its normal) is under his feet, not in his way */
  floor: 0.5,
  /** how far ahead of his middle (m) he feels for a rise he cannot stand on */
  rise: 0.9,
  /** a rise met squarer than this (the cosine) he holds at; met any more aslant he goes across it, along the slope */
  riseSquare: 0.985,
  /** a trunk on his line he bears round from this many seconds of his pace off (and his nose) */
  trunk: 0.45,
  /** how fast (m/s) his length is pushed off what its ends meet */
  push: 5,
};
/**
 * The slide along what he would hold at (V2-FINISH 6, arcade: "never stopped dead"): the asked line turned by each of
 * `turns` (rad) to one side, then the other, until it is clear; the step he takes along it is `keep` of the asked;
 * his pace is lost at `lose` /s; his heading swings to it at `swing` /s; the side is kept `hold` s after a slide,
 * unless the rider steers more than `override` rad to the other side.
 */
const ALONG = { turns: [0.35, 0.7, 1.05, 1.4, 1.75], keep: 0.92, lose: 0.4, swing: 10, hold: 0.8, override: 2.2 };
/**
 * He steers himself round what stands on the rider's line (V2-FINISH 6): looked for `ahead` s of his pace on (at
 * most `far` m), his width and `wide` m more; the line leans by the least of `turns` (rad) clear to `past` m beyond
 * it. A rider's own turn of more than `free` rad is left alone.
 */
const ROUND = { ahead: 1.3, far: 18, wide: 0.4, turns: [0.12, 0.25, 0.4, 0.55, 0.75, 1], past: 3, free: 0.6 };
/** What he steers round: walls, rocks, rails, carts, yurts, and trunks. */
const ROUND_MASK = GROUP.STATIC | GROUP.EDGE | GROUP.TRUNK;
/**
 * The way (arcade, V2-FINISH 6, second list): at a trot or faster, with the rider's line within `catch` rad of the
 * way the game draws him (the waymark), he leans `lean` of the way onto the rider's line, as a kart onto its racing
 * line; once on it he holds it through a bend of up to `hold` rad while the rider asks no turn of more than `free`
 * rad off his heading. The rider's hard turn wins. Within `near` m of the mark the mark is not followed. (At a lean
 * of 1 a rider who follows the mark was slowed at the climb's hairpin, 12.7 s to 22.4 s; at 0.5 he is not.)
 */
export const WAY = { catch: 0.61, hold: 1.7, free: 0.6, near: 4, lean: 0.5 };
/** Wedged this long (s), the trees part for him (0.6 before the arcade pass: he stood that long among them). */
const WEDGE_THREAD = 0.25;
/** A horse this far (m) inside a trunk is among the trees already: they part for him at once. */
const IN_TRUNK = 0.03;
const SURFACE_MASK = GROUP.TERRAIN | GROUP.STATIC | GROUP.TRUNK | GROUP.EDGE | GROUP.ACTOR | GROUP.DUNGEON;
const BARROW_MASK = GROUP.STATIC | GROUP.ACTOR | GROUP.DUNGEON;
const COMBO: Record<string, Array<{ clip: string; dur: number; power: number; range: number; arc: number; lunge: number }>> = {
  sabre: [
    { clip: 'slash1', dur: 0.42, power: 1, range: 2.3, arc: 2.2, lunge: 2.6 },
    { clip: 'slash2', dur: 0.4, power: 1.05, range: 2.3, arc: 2.4, lunge: 2.6 },
    { clip: 'slash3', dur: 0.62, power: 1.5, range: 2.6, arc: 1.6, lunge: 4.2 },
  ],
  spear: [
    { clip: 'thrust', dur: 0.5, power: 1.1, range: 3.4, arc: 0.7, lunge: 3.2 },
    { clip: 'sweep', dur: 0.56, power: 1.0, range: 3.1, arc: 3.0, lunge: 1.6 },
    { clip: 'thrust', dur: 0.62, power: 1.6, range: 3.7, arc: 0.7, lunge: 5.0 },
  ],
  axe: [
    { clip: 'slash1', dur: 0.56, power: 1.3, range: 2.2, arc: 2.0, lunge: 2.2 },
    { clip: 'slash2', dur: 0.56, power: 1.35, range: 2.2, arc: 2.2, lunge: 2.2 },
    { clip: 'slash3', dur: 0.78, power: 2.0, range: 2.5, arc: 1.8, lunge: 3.8 },
  ],
};

const _v = new THREE.Vector3();
const _w = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _m = new THREE.Vector3();
const _n = new THREE.Vector3();
const _a = new THREE.Vector3();
const _s = new THREE.Vector3();

export class Player {
  readonly human: Human;
  readonly anim: HumanAnimator;
  readonly body: CharacterBody;
  readonly pos: THREE.Vector3;
  readonly vel = new THREE.Vector3();
  /** Facing (model yaw: 0 = +z). */
  yaw = Math.PI;
  steed: Steed | null = null;
  mounted = false;
  /** 0..1 blend into the saddle. */
  ride = 0;
  hp = 100;
  maxHp = 100;
  stamina = 100;
  maxStamina = 100;
  alive = true;
  /** What is in the hands. */
  hand: 'melee' | 'ranged' | 'none' = 'none';
  canRanged = true;
  canRide = true;
  /** Clinging to a bucking horse: the horse goes where it likes. */
  bronc = false;
  meleeClass: WeaponClass = 'sabre';
  rangedClass: WeaponClass = 'bow';
  /** Bow draw 0..1. */
  draw = 0;
  crouching = false;
  /** Hidden from beasts: crouched in tall grass. */
  concealed = false;
  inTallGrass = false;
  /** Invulnerable seconds left (dodge). */
  iframes = 0;
  blocking = false;
  private wedgeT = 0;
  private threadT = 0;
  /** Under the mounds (the barrow's mask). */
  private under = false;
  /** The slide down ground too steep to stand on: its speed along the slope (m/s), its way (level, unit) and how much of it is level. */
  private slideV = 0;
  private readonly slideDir = new THREE.Vector3();
  private slideLevel = 1;
  /** Seconds the slide has gone nowhere, seconds of slipping sideways left, and the side. */
  private slideHeld = 0;
  private slipT = 0;
  private slipSide = 1;
  /** Sides a held slide has found shut, and seconds the trunks still part for it. */
  private slipShut = 0;
  private partT = 0;
  /** The water he is in (V2-BUILD 7.17): dry, to the knee, to the chest, or over it, swimming. Mounted, the horse's. */
  band: Band = 'dry';
  /** The highest his feet were since they last stood (a fall is measured from it), and seconds of a roll left. */
  private airTop = Number.NaN;
  /**
   * The most his feet were over what stood under them since they last stood. A fall is no deeper than this: going
   * down a slope too steep to keep his feet on, he is off it in hops a few metres long, each only a metre or so
   * over the ground (Gate 4, B23: walked down the escarpment west of the Running Ground, three hops of 5 to 7 m
   * took him from 210 to 1 health with no blow seen).
   */
  private airClear = 0;
  private rollT = 0;
  /** The last fall: how far (m), the health it cost, and whether it woke him at the fire. */
  lastFall: { drop: number; cost: number; wake: boolean } | null = null;
  /** A fall of more than FALL.roll m ended (the game makes the sound and, for a wake, the fire). */
  onFall: ((drop: number, cost: number, wake: boolean) => void) | null = null;
  /** The horse is holding at what he sees ahead (a rise he cannot stand on, a gap under his width, a wall). */
  refusing = false;
  /** What he holds at is a rise too steep to stand on, met square (ground, not a thing: the balk says so in a fight too). */
  refusedRise = false;
  /** He holds at a brink (the ground ahead falls away like a cliff): ground too, said in a fight as the rise is. */
  heldAtBrink = false;
  private balkT = 0;
  private balkCd = 0;
  /** The slide along what he met (ALONG): the side he slides to, and seconds it is kept. */
  private alongSide = 1;
  private alongT = 0;
  /** Seconds since block started (parry window). */
  blockT = 0;
  sprinting = false;
  /** Underground room id or ''. */
  room = '';
  /** Movement lock for cutscenes and dialogue. */
  frozen = false;
  /** The climb (set by the game), and whether it has him on the wall now. */
  climb: ClimbHook | null = null;
  climbing = false;

  // action state
  private act = '';
  private actT = 0;
  private actDur = 0;
  private combo = 0;
  private queued = false;
  private struck = false;
  private comboReset = 0;
  private dashT = 0;
  /** Forward speed of a skill's rush (0: an ordinary dodge). */
  private rushSpeed = 0;
  private rushTurn = true;
  private skillDraw = 0;
  /** A skill move is playing: the body commits like a swing but strikes when the skill says. */
  private skilling = false;
  /** Whole-body spin for a whirling cut: seconds left, length, turns. */
  private spinT = 0;
  private spinDur = 1;
  private spinTurns = 0;
  private dashDir = new THREE.Vector3();
  private coyote = 0;
  private vy = 0;
  private hitT = 0;
  /** A blow's stagger: seconds left of it, and how long it is (src/game/fight-body.ts, 7.10). */
  private staggerT = 0;
  private staggerDur = 0;
  private deadT = 0;
  private fireHeld = false;
  private throwT = -1;
  private stepDist = 0;
  private knock = new THREE.Vector3();
  private rideYaw = 0;
  /** Seconds the stick has given no line in the saddle, and whether this push to the rim has had its answer. */
  private slackT = 0;
  /**
   * The reins dropped (order 4.5; chapter 4's first, V2-PLAN 4): from Erbol's lesson on, with the bow up and the
   * stick let go he keeps the pace he had and his line, and does not go slack. The game sets it from the save.
   */
  reinsFree = false;
  /** A pass struck nothing (order 4.5a): seconds he is still carried past on his line (play/pass.ts MISS). */
  passMissT = 0;
  /** The pace the stick last asked with the bow up, kept while the reins lie. */
  private keptTilt = 0;
  private rimUsed = false;
  /** seconds the ease has been held with him at a stand (held HOLD_S, the rider gets down: V2-BUILD 7.16) */
  private easeStandT = 0;
  /** seconds the dodge has been held on foot (held HOLD_S, he stays low, or rises: 7.16) */
  private dodgeHeldT = 0;
  private regenDelay = 0;
  private lunge = 0;
  private staminaWarn = 0;
  private eye = new THREE.Vector3();
  private camTarget: CameraTarget;

  // callbacks for combat, audio and effects
  onMelee: ((s: MeleeSwing) => void) | null = null;
  onSwing: ((cls: WeaponClass, heavy: boolean) => void) | null = null;
  onShoot: ((cls: WeaponClass, power: number) => void) | null = null;
  onStep: ((mounted: boolean, strength: number) => void) | null = null;
  onJump: (() => void) | null = null;
  /** The horse was asked for a burst and gave it: his wind is spent on it. */
  onBurst: (() => void) | null = null;
  /** a jump really started this update (jump speed given): the no-progress watch sees only these, never a refused press */
  jumped = false;
  /** The horse will not take the ground ahead (a cliff, a crag): it has pushed at it and given up. */
  onBalk: (() => boolean) | null = null;
  /** Terrain height (set by the game): the horse's sense of a brink. */
  groundAt: ((x: number, z: number) => number) | null = null;
  /** The way the game draws him to the step's place (its waymark), null with no step (set by the game). */
  wayAt: (() => { x: number; z: number } | null) | null = null;
  /** He is on the way (WAY), and holds it through its bends. */
  private onWay = false;
  /** What he stands on: terrain, or a deck over it (set by the game): a deck's side is a brink to him. */
  topAt: ((x: number, z: number) => number) | null = null;
  /** Water he cannot swim (set by the game: the plunge under the fall): refused as a brink is. */
  noSwimAt: ((x: number, z: number) => boolean) | null = null;
  /** The horse checked at a cliff's edge from speed. */
  onBrink: (() => void) | null = null;
  private brinkCd = 0;
  onLand: ((speed: number) => void) | null = null;
  onDodge: (() => void) | null = null;
  onMount: ((mounted: boolean) => void) | null = null;
  /** He was put somewhere else at once (teleport past PLACED m, or into or out of a room): the camera cuts with him. */
  onPlaced: (() => void) | null = null;
  onDrawStart: (() => void) | null = null;
  onSwap: ((first: boolean) => void) | null = null;

  private physics: Physics;
  private env: PlayerEnv;
  /** Depth of water at the feet, metres. */
  wade = 0;
  /**
   * Green at water and the steep path (the game sets it until chapter 5's first, play/firsts.ts; null once learned):
   * in water deeper than `water` m, or on ground steeper than `grade` over the run, he picks his way at `gait`.
   */
  green: { water: number; grade: number; gait: 'walk' | 'trot' } | null = null;
  /** Shy of the dark (order 6.5): until chapter 7's first, at night he will not be asked past a canter. */
  nightShy = false;
  /** The ground's rise over the run he last covered in the saddle (+ up), and where that run began. */
  grade = 0;
  private gradeAt = { x: 0, y: 0, z: 0 };

  constructor(engine: Engine, physics: Physics, look: string, env: PlayerEnv) {
    this.physics = physics;
    this.env = env;
    this.human = new Human(look, engine);
    this.anim = new HumanAnimator(this.human, 0.3);
    this.body = physics.createCharacter({ radius: FOOT.r, height: FOOT.h, stepHeight: 0.4, maxSlope: 0.95, snap: 0.45 });
    this.pos = this.body.position;
    this.camTarget = { pos: this.pos, eye: this.eye, mounted: false, travelYaw: 0, speed: 0, rush: 0, indoors: false, turn: 0, herd: { x: 0, z: 0, r: 0 } };
    engine.scene.add(this.human.root);
  }

  setGear(g: HumanGear): void {
    this.human.setGear(g);
    if (g.melee) this.meleeClass = g.melee.cls;
    if (g.ranged) this.rangedClass = g.ranged.cls;
    this.human.hold(this.hand, true);
  }

  /** Off the wall (play/climbing.ts): he falls from where he hung, moving so. */
  letGo(vx: number, vy: number, vz: number): void {
    this.vel.set(vx, 0, vz);
    this.vy = vy;
    this.coyote = 0;
    this.airTop = this.pos.y;
    this.airClear = 0;
  }

  /** @param cut put the camera with him even if he moves only a step (a waking: the lens's facing is new) */
  teleport(x: number, y: number, z: number, yaw = this.yaw, cut = false): void {
    const dx = x - this.pos.x, dy = y - this.pos.y, dz = z - this.pos.z;
    this.body.teleport(x, y, z);
    this.yaw = yaw;
    this.vel.set(0, 0, 0);
    this.vy = 0;
    this.airTop = Number.NaN;
    this.airClear = 0;
    this.rollT = 0;
    this.endSlide();
    // the camera goes with him at once, out of the room he left (camera.ts snap): its target is put right now, not
    // at his next update (his eye carried with him, the saddle and the room under the earth as they are now)
    const t = this.camTarget;
    const indoors = this.room !== '';
    const far = cut || indoors !== t.indoors || dx * dx + dy * dy + dz * dz > PLACED * PLACED;
    t.mounted = this.mounted;
    t.indoors = indoors;
    this.eye.x += dx;
    this.eye.y += dy;
    this.eye.z += dz;
    if (far) this.onPlaced?.();
  }

  /** Sliding down ground too steep to stand on. */
  get sliding(): boolean {
    return this.slideV > 0;
  }

  /** Swimming: the water is over the chest (his, on foot; the horse's, mounted) and the body floats. */
  get swimming(): boolean {
    return this.band === 'swim';
  }

  /** Rolling out of a fall. */
  get rolling(): boolean {
    return this.rollT > 0;
  }

  /** May he fight here: not with the water at his chest, nor swimming (V2-BUILD 7.17). */
  get canFight(): boolean {
    return canFightIn(this.band);
  }

  get speed(): number {
    return this.mounted && this.steed ? Math.abs(this.steed.speed) : Math.hypot(this.vel.x, this.vel.z);
  }
  get busy(): boolean {
    return this.act !== '' || this.dashT > 0;
  }
  /** Javelin throw progress 0..1, or -1 when not throwing. */
  get throwProgress(): number {
    return this.act === 'throw' && this.actDur > 0 ? this.actT / this.actDur : -1;
  }
  get firstPerson(): boolean {
    return this.hand === 'ranged';
  }

  /** Damage in. Returns true if it landed (not dodged). */
  hurt(amount: number, fromX: number, fromZ: number, knock: number, unhorse = false): boolean {
    if (!this.alive || this.iframes > 0) return false;
    this.hp = Math.max(0, this.hp - amount);
    this.hitT = FIGHT_BODY.flinchSecs;
    // a blow staggers him as it staggers a raider, for as long (the knock it throws him by is its force)
    if (!this.mounted) this.staggerT = this.staggerDur = staggerSecs(clamp(knock / 5, 0, 1));
    this.regenDelay = 4;
    const dx = this.pos.x - fromX;
    const dz = this.pos.z - fromZ;
    const d = Math.hypot(dx, dz) || 1;
    if (!this.mounted) this.knock.set((dx / d) * knock, 0, (dz / d) * knock);
    if (this.act && !this.mounted) this.endAct();
    this.draw = 0;
    if (unhorse && this.mounted) this.dismount(true);
    if (this.hp <= 0) {
      this.alive = false;
      this.deadT = 0;
      if (this.mounted) this.dismount(true);
    }
    return true;
  }

  revive(x: number, y: number, z: number): void {
    this.alive = true;
    this.hp = this.maxHp;
    this.stamina = this.maxStamina;
    this.deadT = 0;
    this.anim.s.dead = 0;
    this.teleport(x, y, z, this.yaw, true);
  }

  /** True when a skill move may start: alive, not mid-swing, not dashing, not being broken in, not in water to the chest. */
  get canAct(): boolean {
    return this.alive && !this.frozen && !this.act && this.dashT <= 0 && !this.bronc && this.canFight && this.rollT <= 0;
  }

  /** Skill: pull the bow to full over `dur` seconds, then let the string go (the skill looses the arrow). */
  drawFor(dur: number): void {
    this.skillDraw = dur;
  }

  /** Pay stamina for a skill; breath comes back after the usual pause. False (and nothing spent) if there is not enough. */
  spend(cost: number): boolean {
    if (this.stamina < cost) {
      this.staminaWarn = 0.6;
      return false;
    }
    this.stamina -= cost;
    this.regenDelay = 3.5;
    return true;
  }

  /** Skill move: play `clip` for `dur` seconds, stepping in with `lunge`; the skill itself times the hits. Draws the melee weapon if asked. */
  perform(clip: string, dur: number, lunge = 0, melee = true): void {
    if (melee && this.hand !== 'melee') {
      this.hand = 'melee';
      this.human.hold('melee');
    }
    this.startAct(clip, dur);
    this.swingInfo = null;
    this.skilling = true;
    this.queued = false;
    this.lunge = lunge;
    this.combo = 0;
    this.crouching = false;
    this.regenDelay = 3.5;
  }

  /** Skill move: the whole body turns `turns` times over `dur` seconds. */
  spin(dur: number, turns: number): void {
    this.spinT = dur;
    this.spinDur = dur;
    this.spinTurns = turns;
  }

  /**
   * Skill move: a rush straight ahead at `speed` for `dur` seconds, untouchable on the way. `turn` false: he goes
   * that way without turning to it (a stance's step aside or back keeps his eyes where they are: order 3.4).
   */
  rush(dur: number, speed: number, turn = true): void {
    this.dashT = dur;
    this.rushSpeed = speed;
    this.rushTurn = turn;
    this.dashDir.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    this.iframes = Math.max(this.iframes, dur + 0.12);
    this.regenDelay = 3.5;
  }

  private startAct(name: string, dur: number): void {
    this.act = name;
    this.actT = 0;
    this.actDur = dur;
    this.struck = false;
  }
  private endAct(): void {
    this.skilling = false;
    this.act = '';
    this.actT = 0;
    this.queued = false;
  }
  /** Play a one-off gesture (whistle, cast, cheer, pick). */
  gesture(name: string, dur: number): void {
    if (this.act) return;
    this.startAct(name, dur);
    this.combo = 0;
  }

  /**
   * How near the horse must be to swing up, m: MOUNT_REACH, more while he comes to the whistle (the game sets it),
   * so a rider can take him as he passes (V2-PLAN 3, "Keeping him"; order 4.4).
   */
  mountReach: number = MOUNT_REACH.stand;
  /** The last mount was taken with him moving (on the run): the speed he was at, m/s; 0 at a stand. */
  mountedOnRun = 0;
  /** seconds left in which a horse taken on the run keeps his pace with no thumb on him */
  private runT = 0;

  mount(): void {
    const s = this.steed;
    if (!s || this.mounted) return;
    this.mounted = true;
    const run = Math.abs(s.speed);
    this.crouching = false;
    this.endAct();
    this.body.setSize(RIDE.r, RIDE.h);
    // he is mounted where his body fits: his free walk passes through solids, and a wake can stand him in one
    const fit = this.bronc ? null : this.rideAt?.(s.x, s.z);
    if (fit) {
      s.x = fit.x;
      s.y = fit.y;
      s.z = fit.z;
    }
    this.teleport(s.x, s.y + 0.05, s.z);
    this.rideYaw = s.yaw;
    // the reins are taken up afresh: he holds no gait, and a thumb already at the rim asks for the gallop. Taken on
    // the run he is not stopped: he goes on as he was, and from a gallop he holds it until he is eased
    s.slack();
    this.mountedOnRun = !this.bronc && run > GAITS.walk ? run : 0;
    if (this.mountedOnRun > GAITS.canter && s.gallops) s.holding = true;
    this.runT = this.mountedOnRun > 0 ? 1.5 : 0;
    this.slackT = 0;
    this.rimUsed = false;
    this.vel.set(0, 0, 0);
    this.vy = 0;
    this.onMount?.(true);
  }

  /**
   * Where the feet go on stepping down at (x, z) from the saddle at (fromX, fromZ): open ground (the game
   * wires it to safe-ground). Null keeps the step as it is.
   */
  footAt: ((x: number, z: number, fromX: number, fromZ: number) => { x: number; y: number; z: number } | null) | null = null;
  /**
   * Where the horse's body fits nearest to (x, z), on open ground (the game wires it to safe-ground): he is mounted
   * there. Null keeps him where he stands.
   */
  rideAt: ((x: number, z: number) => { x: number; y: number; z: number } | null) | null = null;

  /** He left the saddle last by being thrown (the game frightens his horse off with it: he shies and runs a way). */
  wasThrown = false;

  dismount(thrown = false): void {
    // off the horse the trees are trees again
    if (this.threadT > 0) this.setUnderground(this.under);
    const s = this.steed;
    if (!s || !this.mounted) return;
    this.mounted = false;
    s.slack();
    s.burstT = 0;
    this.endSlide();
    this.body.setSize(FOOT.r, FOOT.h);
    // step down on the near side
    const sx = Math.cos(s.yaw) * 1.25;
    const sz = -Math.sin(s.yaw) * 1.25;
    s.x = this.pos.x;
    s.z = this.pos.z;
    const foot = this.footAt?.(this.pos.x + sx, this.pos.z + sz, this.pos.x, this.pos.z);
    if (foot) this.body.teleport(foot.x, foot.y + 0.1, foot.z);
    else this.body.teleport(this.pos.x + sx, this.pos.y + 0.2, this.pos.z + sz);
    this.yaw = s.yaw;
    this.vel.set(thrown ? sx * 3 : 0, 0, thrown ? sz * 3 : 0);
    this.vy = thrown ? 4 : 1.5;
    if (thrown) s.rearT = 0.9;
    this.wasThrown = thrown;
    this.onMount?.(false);
  }

  /** Main update. Reads input, moves the body, drives the animation. */
  update(dt: number, input: Input, rig: CameraRig): void {
    const s = this.anim.s;
    const steed = this.steed;
    this.iframes = Math.max(0, this.iframes - dt);
    this.hitT = Math.max(0, this.hitT - dt);
    this.staggerT = Math.max(0, this.staggerT - dt);
    this.comboReset -= dt;
    if (this.comboReset < 0) this.combo = 0;
    this.regenDelay -= dt;
    this.staminaWarn = Math.max(0, this.staminaWarn - dt);
    const live = this.alive && !this.frozen;
    input.saddle = this.mounted;

    // ---- camera-relative wish direction
    const mx = live ? input.moveX : 0;
    const my = live ? input.moveY : 0;
    const mag = Math.min(1, Math.hypot(mx, my));
    // (the stick's frame: the camera's yaw, held while the stick drawn back turns the picture round behind him)
    // (a rig with no stick frame, as the tests' stand-in cameras, steers by its yaw)
    const cy = rig.moveYaw ?? rig.yaw;
    // camera forward (-sin, -cos), right (cos, -sin)
    const wx = -Math.sin(cy) * my + Math.cos(cy) * mx;
    const wz = -Math.cos(cy) * my - Math.sin(cy) * mx;
    const first = this.hand === 'ranged';

    // ---- weapon swap: ranged in hand means first person
    if (live && input.hit('swap') && this.canRanged && !this.act && (this.canFight || first) && !this.climbing) {
      this.hand = first ? 'none' : 'ranged';
      this.human.hold(this.hand);
      this.draw = 0;
      this.onSwap?.(this.hand === 'ranged');
    }

    // ---- mount / dismount
    if (live && input.hit('interact') && steed && this.canRide && !this.bronc && !this.climbing) {
      if (this.mounted) {
        // (not while he swims: there is no ground to step down onto)
        if (Math.abs(steed.speed) < GAITS.canter && !this.swimming) this.dismount();
      } else if (Math.hypot(steed.x - this.pos.x, steed.z - this.pos.z) < this.mountReach && (!this.act || this.act === 'whistle')) {
        this.mount();
        input.pressed.delete('interact');
      }
    }
    // the ease held with him at a stand is getting down (7.16): once a press, and not while he swims
    if (live && this.mounted && steed && !this.bronc && input.held('ease') && Math.abs(steed.speed) < STAND_SPEED) {
      const was = this.easeStandT;
      this.easeStandT += dt;
      if (was < HOLD_S && this.easeStandT >= HOLD_S && !this.swimming) this.dismount();
    } else if (!input.held('ease')) this.easeStandT = 0;
    this.ride = damp(this.ride, this.mounted ? 1 : 0, 9, dt);

    // ---- stamina
    const wantSprint = live && input.held('sprint') && mag > 0.6;
    if (this.mounted && steed) {
      // the gallop is free: his wind pays only for the burst (moveMounted), and comes back once the burst is over
      steed.burstT = Math.max(0, steed.burstT - dt);
      steed.windWait = Math.max(0, steed.windWait - dt);
      if (steed.windWait <= 0) steed.stamina = Math.min(steed.maxStamina, steed.stamina + dt * (Math.abs(steed.speed) < GAITS.trot ? 14 : 7) * steed.windBack);
      steed.winded = steed.stamina < BURST.cost;
      this.sprinting = steed.holding;
      this.stamina = Math.min(this.maxStamina, this.stamina + dt * 16);
    } else {
      // (a sprint run out of wind starts again only with a quarter of it back: held at empty it went on and off every
      // frame or two, the lens's rush with it, and the screen shook as he ran, Jake 2026-12-15)
      this.sprinting = wantSprint && this.stamina > (this.sprinting ? 1 : 25) && !first && !this.crouching && !this.act;
      if (this.sprinting) this.stamina = Math.max(0, this.stamina - dt * 11);
      else if (this.regenDelay < 3.2) this.stamina = Math.min(this.maxStamina, this.stamina + dt * (this.blocking ? 8 : 22));
      if (steed) {
        steed.stamina = Math.min(steed.maxStamina, steed.stamina + dt * 12 * steed.windBack);
        steed.burstT = steed.windWait = 0;
      }
    }
    if (this.regenDelay < 0 && this.alive) this.hp = Math.min(this.maxHp, this.hp + dt * this.maxHp * 0.02);

    // ---- crouch: its own key (C), or the dodge held (7.16: "Dodge; stay low", a tap and a hold)
    if (live && input.hit('crouch') && !this.mounted) this.crouching = !this.crouching;
    if (live && !this.mounted && input.held('dodge')) {
      const was = this.dodgeHeldT;
      this.dodgeHeldT += dt;
      if (was < HOLD_S && this.dodgeHeldT >= HOLD_S) this.crouching = !this.crouching;
    } else this.dodgeHeldT = 0;
    this.inTallGrass = this.env.tall(this.pos.x, this.pos.z) > 0.45;
    this.wade = this.room ? 0 : this.env.water(this.pos.x, this.pos.z);
    this.setBand(bandOf(this.wade, this.mounted ? RIDE_WATER : FOOT_WATER, this.band === 'swim'));
    this.concealed = this.inTallGrass && (this.crouching || this.speed < 0.3) && !this.mounted;

    // ---- attacks
    const fight = live && this.canFight && this.rollT <= 0 && !this.climbing;
    this.blocking = fight && !first && input.held('block') && !this.act && this.dashT <= 0;
    // a guard is raised with steel: the blade comes out if it was at the hip
    if (this.blocking && this.hand !== 'melee') {
      this.hand = 'melee';
      this.human.hold('melee');
    }
    this.blockT = this.blocking ? this.blockT + dt : 0;
    if (fight && !first) {
      if (input.hit('attack')) {
        if (!this.act && this.dashT <= 0) this.swing();
        else if (this.actT / this.actDur > 0.35) this.queued = true;
      }
    } else if (fight && first) {
      this.ranged(dt, input, rig);
    }
    if (this.act) {
      this.actT += dt;
      const u = this.actT / this.actDur;
      const sw = this.swingInfo;
      // (the joust's assist, pass.ts JOUST: held from the press to the end of a longer thrust)
      const J = joust();
      if (sw?.couched && !this.struck && u >= (J ? 0 : COUCH.from)) {
        // the couched lance is held on the line: it strikes the first frame it meets a foe (order 6.4b)
        sw.final = u >= (J ? 0.98 : COUCH.to);
        this.onMelee?.(sw);
        if (sw.landed || sw.final) this.struck = true;
      } else if (!this.struck && u >= 0.46 && sw) {
        this.struck = true;
        this.onMelee?.(sw);
      }
      if (u >= 1 || (this.queued && u > 0.74 && this.swingInfo)) {
        const again = this.queued && !!this.swingInfo;
        this.endAct();
        this.swingInfo = null;
        if (again) this.swing();
      }
    }

    // ---- dodge
    if (fight && input.hit('dodge') && !this.mounted && this.dashT <= 0 && this.body.grounded) {
      if (this.stamina >= 18) {
        this.stamina -= 18;
        this.regenDelay = 3.6;
        this.dashT = 0.36;
        this.rushSpeed = 0;
        this.iframes = 0.3;
        if (mag > 0.2) this.dashDir.set(wx, 0, wz).normalize();
        else this.dashDir.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
        this.endAct();
        this.swingInfo = null;
        this.crouching = false;
        this.onDodge?.();
      } else this.staminaWarn = 0.6;
    }

    // ---- move
    if (this.mounted && steed) this.moveMounted(dt, input, rig, mag, wx, wz, live);
    else this.moveFoot(dt, input, rig, mag, wx, wz, live, first);

    // ---- death
    if (!this.alive) this.deadT += dt;

    // ---- animation state
    // (swimming he is neither standing nor in the air: the animator gives him his stroke)
    s.grounded = this.mounted || this.swimming || this.climbing ? true : this.body.grounded || this.coyote > 0;
    s.swim = damp(s.swim, this.swimming && !this.mounted ? 1 : 0, 6, dt);
    s.vy = this.vy;
    s.crouch = damp(s.crouch, this.crouching && !this.mounted ? 1 : 0, 12, dt);
    s.ride = this.ride;
    s.stance = (this.hand === 'melee' ? this.meleeClass : this.hand === 'ranged' ? this.rangedClass : 'none') as Stance;
    s.act = this.rollT > 0 ? 'roll' : this.dashT > 0 ? 'dash' : this.act;
    s.actT = this.rollT > 0 ? 1 - this.rollT / FALL.secs : this.dashT > 0 ? 1 - this.dashT / 0.36 : this.actDur > 0 ? this.actT / this.actDur : 0;
    s.draw = first && this.rangedClass === 'bow' ? Math.max(this.draw, 0.02) : 0;
    // guard, flinch, stagger and fall: the same as every person he fights (7.10)
    react(s, playerReaction(this.blocking, this.hitT, this.staggerT, this.staggerDur, this.alive), dt);
    s.aimPitch = first ? rig.pitch : 0;
    if (this.human.bow) {
      this.human.bow.setDraw(first ? this.draw : 0);
      this.human.bow.arrow.visible = first && this.draw > 0.05;
    }

    // ---- place the body
    const root = this.human.root;
    if (this.mounted && steed) {
      steed.seat(_v, _q);
      root.position.copy(_v);
      // twist the torso toward the aim while the legs stay with the horse
      root.quaternion.copy(_q);
      const tw = first ? wrapAngle(rig.bodyYaw - steed.yaw) : 0;
      // his head goes where the picture looks: into a turn
      s.lookYaw = first ? 0 : clamp(wrapAngle(rig.view + Math.PI - steed.yaw), -1.2, 1.2) * 0.6;
      this.twist = damp(this.twist, clamp(tw, -2.7, 2.7), 14, dt);
      s.rideGait = steed.anim.gait;
      s.ridePhase = steed.anim.phase;
      s.lean = steed.anim.turn;
      s.speed = 0;
    } else {
      root.position.copy(this.pos);
      let spin = 0;
      if (this.spinT > 0) {
        this.spinT -= dt;
        const u = clamp(1 - this.spinT / this.spinDur, 0, 1);
        // fast through the middle, settling back to the facing
        spin = this.spinTurns * 6.2832 * (u * u * (3 - 2 * u));
      }
      root.rotation.set(0, this.yaw + spin, 0);
      if (this.rollT > 0) {
        // the roll out of a fall: once over, forward, about a point FALL.pivot up
        const a = Math.PI * 2 * (1 - this.rollT / FALL.secs);
        _q.setFromAxisAngle(_n.set(1, 0, 0), a);
        root.quaternion.multiply(_q);
        const up = FALL.pivot;
        root.position.x += Math.sin(this.yaw) * (-up * Math.sin(a));
        root.position.y += up - up * Math.cos(a);
        root.position.z += Math.cos(this.yaw) * (-up * Math.sin(a));
      }
      this.twist = damp(this.twist, 0, 14, dt);
      s.lookYaw = 0;
    }
    this.anim.update(dt);
    if (this.climbing) this.climb?.pose();
    if (Math.abs(this.twist) > 0.001) this.human.bones[BONE.spine].rotation.y += this.twist;
    this.human.root.updateMatrixWorld(true);
    // first person: the body near the eye is not drawn, the arms and bow are
    this.human.material.uniforms.uNearClip.value = rig.fp > 0.5 ? 1 : 0;
    this.human.setGearVisible(rig.fp <= 0.5);
    if (this.anim.step && !this.mounted) this.onStep?.(false, this.sprinting ? 1 : 0.6);

    // ---- camera target
    const t = this.camTarget;
    t.mounted = this.mounted;
    t.speed = this.speed;
    t.rush = this.mounted && steed ? clamp((Math.abs(steed.speed) - GAITS.canter * 0.7) / (GAITS.gallop - GAITS.canter * 0.7), 0, 1) : this.sprinting ? 0.6 : 0;
    t.travelYaw = (this.mounted && steed ? steed.yaw : this.yaw) + Math.PI;
    t.turn = this.mounted && steed ? steed.yawRate : 0;
    t.indoors = this.room !== '';
    this.human.bonePos(BONE.head, this.eye);
    if (this.eye.y === 0 && this.eye.x === 0) this.eye.set(this.pos.x, this.pos.y + 1.6, this.pos.z);
    this.eye.y += 0.1 * this.human.scale;
    rig.aimDir(_w);
    this.eye.addScaledVector(_w, 0.1);
    rig.wantFirst = first && this.alive;
    rig.wantAim = first && (input.held('aim') || this.draw > 0.15);
  }
  private twist = 0;
  private swingInfo: MeleeSwing | null = null;

  camera(): CameraTarget {
    return this.camTarget;
  }

  private swing(): void {
    const cls = this.meleeClass;
    const list = COMBO[cls] ?? COMBO.sabre;
    if (this.hand !== 'melee') {
      this.hand = 'melee';
      this.human.hold('melee');
    }
    const cost = this.mounted ? 4 : 7;
    if (this.stamina < cost) {
      this.staminaWarn = 0.6;
      return;
    }
    this.stamina -= cost;
    this.regenDelay = 3.5;
    const step = list[this.combo % list.length];
    const gallop = this.mounted && this.steed ? clamp(Math.abs(this.steed.speed) / GAITS.gallop, 0, 1) : 0;
    // a lance at the gallop is a single committed thrust
    const lance = this.mounted && cls === 'spear';
    const st = lance ? list[0] : step;
    const J = lance && gallop > 0.6 ? joust() : null;
    this.startAct(st.clip, J ? J.hold : st.dur * (this.mounted ? 0.92 : 1));
    this.swingInfo = { cls, step: (this.combo % list.length) + 1, power: st.power, range: st.range + (this.mounted ? 0.9 : 0), arc: this.mounted ? Math.max(st.arc, 2.6) : st.arc, mounted: this.mounted, gallop, couched: lance && gallop > 0.6 };
    this.lunge = st.lunge;
    this.combo++;
    this.comboReset = st.dur + 0.55;
    this.crouching = false;
    this.onSwing?.(cls, this.swingInfo.step === 3);
  }

  private ranged(dt: number, input: Input, _rig: CameraRig): void {
    const cls = this.rangedClass;
    const firing = input.held('fire');
    if (cls === 'bow') {
      if (this.skillDraw > 0) {
        // a skill is drawing the bow: the string comes back fast and lets go on its own
        this.skillDraw -= dt;
        this.draw = this.skillDraw > 0 ? Math.min(1, this.draw + dt / 0.22) : 0;
        this.fireHeld = false;
      } else if (firing && !this.act) {
        if (!this.fireHeld) {
          if (this.stamina < 6) {
            this.staminaWarn = 0.6;
            return;
          }
          this.onDrawStart?.();
        }
        this.fireHeld = true;
        this.draw = Math.min(1, this.draw + dt / 0.62);
      } else if (this.fireHeld) {
        this.fireHeld = false;
        if (this.draw > 0.22) {
          this.stamina = Math.max(0, this.stamina - 6);
          this.regenDelay = 3.4;
          this.onShoot?.('bow', this.draw);
        }
        this.draw = 0;
      }
    } else {
      // javelin: a committed overhand throw
      if (input.hit('fire') && !this.act && this.stamina >= 10) {
        this.stamina -= 10;
        this.regenDelay = 3.5;
        this.startAct('throw', 0.5);
        this.swingInfo = null;
        this.throwT = 0.46 * 0.5;
      }
      if (this.throwT >= 0) {
        this.throwT -= dt;
        if (this.throwT < 0) this.onShoot?.('javelin', 1);
      }
    }
  }

  /**
   * Into a band of water. Swimming, the body is not held to the ground (the controller's snap is off), and with the
   * water at the chest a bow is put up (first person is no place to swim in).
   */
  private setBand(b: Band): void {
    if (b === this.band) return;
    const was = this.band;
    this.band = b;
    if ((b === 'swim') !== (was === 'swim')) this.body.setOptions({ snap: b === 'swim' ? 0 : 0.45 });
    // walked in, he is afloat from where he stands (the ground's hold on his feet, vy -3, is no sinking); fallen in, he sinks a little first
    if (b === 'swim' && this.body.grounded && this.vy < 0) this.vy = 0;
    if (!canFightIn(b)) {
      if (this.hand === 'ranged') {
        this.hand = 'none';
        this.human.hold('none');
        this.draw = 0;
      }
      this.blocking = false;
      if (this.act && (this.swingInfo || this.skilling)) {
        this.endAct();
        this.swingInfo = null;
      }
    }
  }

  /**
   * The step up or down of a body that swims: it comes to the line where the water is at its chest (never under the
   * bed), sinking a little first if it fell in. Its vertical speed is kept in vy.
   */
  private float(dt: number, chest: number): number {
    const bed = this.groundAt ? this.groundAt(this.pos.x, this.pos.z) : this.pos.y;
    const line = Math.max(bed, bed + this.wade - chest);
    const want = clamp((line - this.pos.y) * SWIM.float, -SWIM.rise, SWIM.rise);
    this.vy = damp(this.vy, want, 4, dt);
    return this.vy * dt;
  }

  /** A fall on foot ended at the body's feet (V2-BUILD 7.17): a roll and its cost in health, or the fire. */
  private landed(drop: number): void {
    if (!(drop > FALL.roll)) return;
    const wake = drop > FALL.wake;
    const share = FALL.cost[0] + (FALL.cost[1] - FALL.cost[0]) * clamp((drop - FALL.roll) / (FALL.wake - FALL.roll), 0, 1);
    const cost = wake ? this.hp : Math.min(Math.round(this.maxHp * share), Math.max(0, this.hp - 1));
    this.hp -= cost;
    this.regenDelay = 4;
    this.lastFall = { drop, cost, wake };
    if (wake) {
      this.hp = 0;
      this.alive = false;
      this.deadT = 0;
    } else {
      // the roll carries him on the way he was going, and once over
      this.rollT = FALL.secs;
      const l = Math.hypot(this.vel.x, this.vel.z);
      if (l > 0.3) this.dashDir.set(this.vel.x / l, 0, this.vel.z / l);
      else this.dashDir.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
      this.yaw = Math.atan2(this.dashDir.x, this.dashDir.z);
      this.endAct();
      this.swingInfo = null;
      this.crouching = false;
    }
    this.onFall?.(drop, cost, wake);
  }

  private moveFoot(dt: number, input: Input, rig: CameraRig, mag: number, wx: number, wz: number, live: boolean, first: boolean): void {
    // on the wall the climb has the body (play/climbing.ts)
    this.climbing = !!this.climb && this.climb.move(dt, input, rig, live);
    if (this.climbing) return;
    const body = this.body;
    const grounded = body.grounded;
    const acting = this.act !== '' && (this.swingInfo !== null || this.skilling);
    let top = mag < 0.55 ? 2.5 : 5.9;
    if (this.sprinting) top = 7.8;
    if (this.crouching) top = Math.min(top, 2.2);
    if (first) top = Math.min(top, this.draw > 0.1 ? 2.6 : 4.4);
    if (this.blocking) top = Math.min(top, 1.8);
    if (acting) top = 0.6;
    // in a fight on foot (the picture holding his foe), the stick drawn back backs him off with his face to it, at a
    // walk: he turned round to walk at the viewer, the picture showed his face and his swings went at the camera, and
    // the next hold of S took him the other way (Gate 4 B6 rerun, ctl-1: S 1.2 s west, then 3.5 s 20 m east)
    const backOff = !!rig.fighting && !first && !this.swimming && mag > 0.3 && input.moveY < -0.5 * mag;
    if (backOff) top = Math.min(top, 3.2);
    // wading slows him, more with the water at his chest; swimming he goes at half a walk (V2-BUILD 7.17)
    const swim = this.swimming;
    if (swim) top = SWIM.foot;
    else top *= wadeShare(this.wade, false);
    const l = Math.hypot(wx, wz) || 1;
    let tx = (wx / l) * top * Math.min(1, mag * 1.6);
    let tz = (wz / l) * top * Math.min(1, mag * 1.6);
    if (mag < 0.05 || !live) tx = tz = 0;
    const rate = grounded || swim ? (swim ? 4 : 13) : 2.5;
    this.vel.x = damp(this.vel.x, tx, rate, dt);
    this.vel.z = damp(this.vel.z, tz, rate, dt);

    // facing
    if (first) this.yaw = rig.bodyYaw;
    else if (acting && this.actT / this.actDur < 0.45) {
      // early in a swing the body can still be steered toward the stick or the camera
      // (backing off, toward the picture's middle: the foe)
      const cy = rig.moveYaw ?? rig.yaw;
      const want = backOff ? Math.atan2(-Math.sin(cy), -Math.cos(cy)) : mag > 0.2 ? Math.atan2(wx, wz) : this.yaw;
      this.yaw = dampAngle(this.yaw, want, 10, dt);
    } else if (backOff && live && !acting) {
      // (his face along the picture: the stick's frame, rig.moveYaw, is the camera's yaw in a fight)
      const cy = rig.moveYaw ?? rig.yaw;
      this.yaw = dampAngle(this.yaw, Math.atan2(-Math.sin(cy), -Math.cos(cy)), 10, dt);
    } else if (mag > 0.05 && live && !acting) this.yaw = dampAngle(this.yaw, Math.atan2(wx, wz), this.blocking ? 6 : 14, dt);

    // the step into a blow
    let ax = 0;
    let az = 0;
    if (acting) {
      const u = this.actT / this.actDur;
      const push = u > 0.22 && u < 0.5 ? this.lunge : 0;
      ax = Math.sin(this.yaw) * push;
      az = Math.cos(this.yaw) * push;
    }
    if (this.rollT > 0) {
      // rolling out of a fall: carried on, slowing as he comes up
      this.rollT = Math.max(0, this.rollT - dt);
      const k = FALL.speed * (0.4 + 0.6 * (this.rollT / FALL.secs));
      this.vel.x = this.dashDir.x * k;
      this.vel.z = this.dashDir.z * k;
    }
    if (this.dashT > 0) {
      this.dashT -= dt;
      const k = this.rushSpeed > 0 ? this.rushSpeed : lerp(4.5, 11.5, clamp(this.dashT / 0.36, 0, 1));
      if (this.dashT <= 0) this.rushSpeed = 0;
      this.vel.x = this.dashDir.x * k;
      this.vel.z = this.dashDir.z * k;
      if (this.rushTurn) this.yaw = dampAngle(this.yaw, Math.atan2(this.dashDir.x, this.dashDir.z), 20, dt);
    }

    // jump and gravity
    this.coyote = grounded ? 0.12 : this.coyote - dt;
    this.jumped = false;
    if (live && input.hit('jump') && this.coyote > 0 && this.dashT <= 0 && !acting && !this.swimming && this.rollT <= 0) {
      this.vy = 7.2;
      this.jumped = true;
      this.coyote = 0;
      this.crouching = false;
      this.onJump?.();
    }
    const wasAir = !grounded;
    const fallSpeed = this.vy;
    if (!swim) {
      this.vy -= 22 * dt;
      if (grounded && this.vy < 0) this.vy = -3;
    }
    this.knock.multiplyScalar(Math.exp(-dt * 7));
    const d = _m.set((this.vel.x + ax + this.knock.x) * dt, 0, (this.vel.z + az + this.knock.z) * dt);
    this.slide(dt, d);
    this.slid(dt, body.move(d.x, swim ? this.float(dt, FOOT_WATER.chest) : this.drop(dt), d.z));
    // a fall is measured from the highest his feet were since they stood, and is no deeper than the most they were
    // over the ground under them on the way (a run down a steep slope is hops, not a fall); water over the knee breaks it
    if (swim || body.grounded || !Number.isFinite(this.airTop)) {
      const top = this.airTop;
      const clear = this.airClear;
      this.airTop = this.pos.y;
      this.airClear = 0;
      if (wasAir && body.grounded && !swim && Number.isFinite(top) && this.alive) {
        if (this.wade <= FOOT_WATER.knee) this.landed(Math.min(top - this.pos.y, clear));
      }
    } else {
      this.airTop = Math.max(this.airTop, this.pos.y);
      this.airClear = Math.max(this.airClear, this.clearance());
    }
    if (wasAir && body.grounded && fallSpeed < -6 && !swim) this.onLand?.(-fallSpeed);

    const s = this.anim.s;
    const sp = Math.hypot(this.vel.x, this.vel.z);
    s.speed = sp / this.human.scale;
    s.moveYaw = sp > 0.3 ? wrapAngle(Math.atan2(this.vel.x, this.vel.z) - this.yaw) : 0;
    this.stepDist += sp * dt;
  }

  private moveMounted(dt: number, input: Input, rig: CameraRig, mag: number, wx: number, wz: number, live: boolean): void {
    const steed = this.steed!;
    if (this.bronc) {
      this.body.teleport(steed.x, steed.y + 0.05, steed.z);
      this.yaw = steed.yaw;
      this.vel.set(Math.sin(steed.yaw) * steed.speed, 0, Math.cos(steed.yaw) * steed.speed);
      if (steed.beat) this.onStep?.(true, steed.beat / 3);
      return;
    }
    const first = this.hand === 'ranged';
    // ---- the line and the gait (V2-PLAN 4, order 2.5): the thumb gives the line; the gait is asked for and he holds it
    // the tilt that asks a pace: the stick's, or with a bow up its forward half (the stick rides the horse itself)
    let tilt = first ? clamp(input.moveY, 0, 1) : mag;
    const line = live && (first ? tilt > HOLD.line || Math.abs(input.moveX) > HOLD.line : mag > HOLD.line);
    // the reins dropped: with the bow up and the stick let go he keeps the pace he had, and his line
    const dropped = live && first && this.reinsFree && !line;
    if (first && line) this.keptTilt = tilt;
    else if (!first) this.keptTilt = 0;
    // aiming from the saddle never stops him (Gate 4 B12: the right button held the horse with no word): with the aim
    // up and the thumb let go he keeps the pace he has until it is eased or let go of
    const aimHold = live && first && !dropped && !line && input.held('aim') && !!steed && Math.abs(steed.speed) > 0.5;
    if (dropped) tilt = this.keptTilt;
    else if (aimHold) tilt = Math.max(this.keptTilt, clamp(Math.abs(steed.speed) / (GAITS.canter * steed.speedMul), 0, 1) * steed.reach);
    // a thumb lifted for a moment loses nothing; let go, the reins are slack: he holds no gait
    if (line || dropped || aimHold) this.slackT = 0;
    else if (!live || (this.slackT += dt) > HOLD.slack) steed.slack();
    // the stick's edge (it presses sprint, as V1's does) asks for the gallop once each time the thumb comes to it
    const rim = live && input.held('sprint');
    if (!rim) this.rimUsed = false;
    if (live) {
      if (input.hit('ease')) this.easeBack(steed, tilt);
      else if (input.hit('burst')) this.burst(steed);
      else if (rim && !this.rimUsed && steed.gallops) {
        steed.slack();
        steed.holding = true;
      }
      if (rim) this.rimUsed = true;
    }
    if (!steed.gallops) steed.holding = false;
    let throttle = tilt;
    let want = steed.yaw;
    if (first) {
      // aiming free: the stick rides the horse itself (forward/back = pace, sideways = rein)
      this.rideYaw = wrapAngle(this.rideYaw - input.moveX * dt * 1.7);
      if (Math.abs(input.moveX) < 0.05) this.rideYaw = steed.yaw;
      want = this.rideYaw;
      if (throttle < 0.05 && Math.abs(input.moveX) > 0.2) throttle = 0.14;
    } else if (mag > 0.05) {
      want = Math.atan2(wx, wz);
      this.rideYaw = want;
    }
    // a pass that missed: he is carried on past on his line, and turns slowly till it is spent (play/pass.ts)
    if (this.passMissT > 0) {
      this.passMissT -= dt;
      want = carriedPast(steed.yaw, want, this.passMissT);
    }
    // arcade (V2-FINISH 6): at a trot or faster he looks along the rider's line and leans round what stands on it
    else if (live && !first && mag > HOLD.line) want = this.steerRound(this.followWay(want));
    else this.onWay = false;
    let top = GAITS.canter * steed.speedMul;
    const surge = steed.holding && steed.burstT > 0;
    if (steed.holding) {
      // the gallop, whatever the tilt: the thumb is free to steer. It costs nothing; the burst lifts it for a breath
      throttle = 1;
      top = steed.top * (surge ? BURST.over : 1);
    } else {
      // the tilt is the pace, to a canter: measured from where the thumb lay when he was eased out of the gallop,
      // and no faster than the gait he was eased back to
      throttle = Math.min(throttle / steed.reach, CAP_SPEED[steed.cap] / GAITS.canter);
    }
    // taken on the run, he keeps his pace a breath while the thumb finds him
    if (this.runT > 0) {
      this.runT -= dt;
      if (!steed.holding) throttle = Math.max(throttle, Math.min(1, this.mountedOnRun / Math.max(1, top)));
    }
    if (!live) throttle = 0;
    // wading slows him, more with the water at his chest; swimming he carries you at a walk (V2-BUILD 7.17)
    const swim = this.swimming;
    if (swim) {
      top = Math.min(top, SWIM.ride);
      throttle = Math.min(throttle, 1);
      steed.holding = false;
      steed.burstT = 0;
    } else top *= wadeShare(this.wade, true);
    // green at water and the steep path until chapter 5's first (order 6.2): he picks his way through at GREEN.gait
    const run = Math.hypot(this.pos.x - this.gradeAt.x, this.pos.z - this.gradeAt.z);
    if (run > 1.5 || run < 1e-6) {
      if (run > 1.5 && run < 6 && this.body.grounded) this.grade = (this.pos.y - this.gradeAt.y) / run;
      this.gradeAt.x = this.pos.x;
      this.gradeAt.y = this.pos.y;
      this.gradeAt.z = this.pos.z;
    }
    const green = this.green;
    if (green && !swim && (this.wade > green.water || Math.abs(this.grade) > green.grade)) top = Math.min(top, GAITS[green.gait]);
    if (this.nightShy && !swim) top = Math.min(top, GAITS.canter);
    const d = steed.drive(dt, throttle, want, top, _m, surge ? BURST.gather : 0, steed.holding && steed.windWait > 0 ? BURST.settle : 0);
    // he jumps what is asked of him, and by himself what is under a metre and lined up for him (V2-BUILD 7.2)
    if (live && !swim && (input.hit('jump') || this.jumpAhead(d)) && steed.jump()) this.onJump?.();
    if (!swim) {
      this.vy -= 22 * dt;
      if (this.body.grounded && this.vy < 0) this.vy = -3;
      // in a jump his body goes over by the jump's own arc (it clears what is under his chest)
      if (steed.air > 0) this.vy = steed.vy;
    }
    // horse sense: no horse goes over a brink. Where the ground ahead falls away like a cliff it checks and holds
    // (terrain against terrain, so a bridge deck over a river is not a brink)
    this.brinkCd = Math.max(0, this.brinkCd - dt);
    this.alongT = Math.max(0, this.alongT - dt);
    const push = Math.hypot(d.x, d.z);
    // (on ground he cannot stand on he is sliding already: the way down is the only way)
    const open = this.room === '' && push > 1e-4 && !this.body.steep;
    const step0 = _a.copy(d);
    const pace = steed.speed;
    let held = open && this.brinkAhead(d.x / push, d.z / push);
    // and he looks ahead by his length: a rise he cannot stand on, a gap under his width, a wall square on
    this.refusing = !held && open && steed.air <= 0 && this.lookAhead(dt, d);
    // arcade (V2-FINISH 6): where he would hold he slides along it instead, his heading turned along it and his pace
    // kept, as a kart along a barrier. He holds only where both ways along are shut
    if ((held || this.refusing) && steed.air <= 0 && this.slideAlong(dt, step0, want, d)) {
      held = false;
      this.refusing = false;
      this.refusedRise = false;
      steed.speed = pace * Math.exp(-dt * ALONG.lose);
    }
    if (held) {
      if (Math.abs(steed.speed) > GAITS.canter * 0.8 && this.brinkCd <= 0) {
        this.brinkCd = 4;
        steed.rearT = 0.7;
        this.onBrink?.();
      }
      steed.speed *= Math.exp(-dt * 14);
      d.x = 0;
      d.z = 0;
    }
    this.heldAtBrink = held;
    // ground too steep to stand on carries him down it, whatever he is asked
    this.slide(dt, d);
    const before = _w.copy(this.pos);
    this.slid(dt, this.body.move(d.x, swim ? this.float(dt, RIDE_WATER.chest) : this.drop(dt), d.z));
    this.longShape(dt);
    const asked = Math.hypot(d.x, d.z);
    // pinned by what his look did not see (a lip, a rail under his look, a deck over him): the step turned along it,
    // as the slide above, the side he slides to first (arcade, V2-FINISH 6)
    // (the ground made along the step asked: his ends pushed off a rail can move him and leave him where he was)
    if (throttle > 0.3 && asked > 1e-4 && !swim && this.room === '' && this.threadT <= 0 && ((this.pos.x - before.x) * d.x + (this.pos.z - before.z) * d.z) / asked < asked * 0.45) {
      const head = Math.atan2(d.x, d.z);
      // (a step of at least a trot's: the check below has taken his pace off by the time he is pinned)
      const step = Math.max(asked, GAITS.trot * dt) * ALONG.keep;
      found: for (const side of [this.alongSide, -this.alongSide]) {
        for (const a of ALONG.turns) {
          const c = head + side * a;
          const fx = Math.sin(c), fz = Math.cos(c);
          if (this.brinkAhead(fx, fz)) continue;
          const m = this.body.move(fx * step, this.drop(dt), fz * step);
          if (Math.hypot(m.x, m.z) < step * 0.6) continue;
          this.alongSide = side;
          this.alongT = ALONG.hold;
          // (his heading to the way the body went, which a wall slid along turns from the way tried)
          d.set(m.x, 0, m.z);
          steed.yaw = dampAngle(steed.yaw, Math.atan2(d.x, d.z), ALONG.swing, dt);
          // (and his length kept out of what he went along)
          this.longShape(dt);
          break found;
        }
      }
    }
    // blocked by a tree or a cliff: the horse checks instead of grinding on
    const got = Math.hypot(this.pos.x - before.x, this.pos.z - before.z);
    if (asked > 0.02 && got < asked * 0.45) {
      steed.speed *= Math.exp(-dt * 9);
      this.wedgeT += dt;
    } else if (throttle > 0.3 && got < dt * 0.3 && !held && !this.refusing) {
      // asked by the rein and going nowhere, though not holding of his own will: that is wedged too. (Held from
      // rest he makes about a metre a second, a step under the 2 cm the check above asks for at 60 frames a
      // second: he never came to shoulder through, and stood among trees for good.)
      this.wedgeT += dt;
    } else {
      this.wedgeT = Math.max(0, this.wedgeT - dt * 2);
    }
    // asked to go and going nowhere (the check above takes the pace off, so count the ground made, not the push)
    if (throttle > 0.3 && got < dt * 1.5) this.balkT += dt;
    else this.balkT = Math.max(0, this.balkT - dt * 2);
    // still held after shouldering at it: this is ground no horse takes, and the horse says so
    this.balkCd = Math.max(0, this.balkCd - dt);
    if (this.balkT > 2.2 && this.balkCd <= 0) {
      this.balkT = 0;
      if (this.onBalk?.()) {
        this.balkCd = 40;
        steed.rearT = 0.7;
      }
    }
    // wedged between trunks: after a moment of pushing the horse shoulders through the stand (trees stop meaning anything for a breath)
    // (and at once when he is held inside a trunk: his free walk passes through them, and a thread can end in one)
    if (this.threadT <= 0 && this.room === '' && (this.wedgeT > WEDGE_THREAD || (this.wedgeT > 0 && this.inTrunk()))) {
      this.threadT = 1.5;
      this.applyMask();
    }
    if (this.threadT > 0 && (this.threadT -= dt) <= 0) {
      // the trees are trees again once he is out from among them
      if (this.inTrunk()) this.threadT = 0.25;
      else {
        this.wedgeT = 0;
        this.threadT = 0;
        this.applyMask();
      }
    }
    steed.x = this.pos.x;
    steed.z = this.pos.z;
    // (in a jump the body has risen by the arc already: he is drawn where it is)
    steed.y = this.pos.y - 0.02 - steed.air;
    steed.swimming = swim;
    this.yaw = steed.yaw;
    this.vel.set(Math.sin(steed.yaw) * steed.speed, 0, Math.cos(steed.yaw) * steed.speed);
    if (steed.beat) this.onStep?.(true, steed.beat / 3);
    void rig;
  }

  /** Ease: he comes back one gait from the one he is in (order 2.5). */
  private easeBack(steed: Steed, tilt: number): void {
    if (steed.holding) {
      // out of the gallop to a canter, wherever the relaxed thumb lies: that tilt is a canter's from now on
      steed.slack();
      steed.reach = clamp(tilt, HOLD.reach, 1);
      steed.burstT = 0;
      return;
    }
    if (tilt <= HOLD.line) return;
    const asked = Math.min(1, tilt / steed.reach) * GAITS.canter;
    steed.cap = Math.max(0, Math.min(steed.cap, Math.round(gaitNumber(asked))) - 1);
  }

  /**
   * Burst (order 2.5): under the gallop it asks for the gallop, which is free; at the gallop it is the surge, and
   * his wind pays for it. A horse that will not gallop (the lent mare) is asked nothing, and nothing is spent.
   */
  private burst(steed: Steed): void {
    if (!steed.gallops) return;
    if (!steed.holding) {
      steed.slack();
      steed.holding = true;
      return;
    }
    if (steed.burstT > 0) return;
    if (steed.stamina < BURST.cost) {
      this.staminaWarn = 0.6;
      return;
    }
    steed.stamina -= BURST.cost;
    steed.burstT = BURST.secs;
    steed.windWait = BURST.secs + BURST.wait;
    this.onBurst?.();
  }

  /** Mask switch for the barrow under the mounds. */
  setUnderground(on: boolean): void {
    this.under = on;
    this.threadT = 0;
    this.applyMask();
  }

  /** What the body collides with now: the world, less the trunks a threading horse shoulders through, less the bodies a slide passes. */
  private applyMask(): void {
    let mask: number = this.under ? BARROW_MASK : SURFACE_MASK;
    if (this.threadT > 0 || this.partT > 0) mask &= ~GROUP.TRUNK;
    if (this.slideV > 0) mask &= ~GROUP.ACTOR;
    this.body.setMask(mask);
  }

  /** How far his feet are over what stands under them (the ground, a rock, a floor), to past a fall that wakes him. */
  private clearance(): number {
    const far = FALL.wake + 2;
    const p = this.pos;
    const hit = this.physics.raycast(p.x, p.y + 0.05, p.z, 0, -1, 0, far, (this.under ? BARROW_MASK : SURFACE_MASK) & ~GROUP.ACTOR);
    return hit ? p.y - hit.y : far;
  }

  /** The body is inside a trunk (not merely against one). */
  private inTrunk(): boolean {
    const b = this.mounted ? RIDE : FOOT;
    return this.physics.overlapsCapsule(this.pos.x, this.pos.y, this.pos.z, b.r - IN_TRUNK, b.h, GROUP.TRUNK);
  }

  /**
   * Ground too steep to stand on slides the body down it (V2-BUILD 7.17), on foot and in the saddle. `d` is the
   * step wanted (x, z): the part of it that pushes up the slope is taken off, and the slide's own step is added.
   * Only the world holds a sliding body. An enemy's body does not: a rider pressed on a steep face is carried
   * off it, never pinned against it.
   */
  private slide(dt: number, d: THREE.Vector3): void {
    const b = this.body;
    // the trunks that parted for a slide shut in on both sides are trunks again once it is out from among them
    if (this.partT > 0 && (this.partT -= dt) <= 0) {
      if (this.inTrunk()) this.partT = 0.25;
      else {
        this.partT = 0;
        this.applyMask();
      }
    }
    const was = this.slideV > 0;
    if (b.steep) {
      const n = b.groundNormal;
      const l = Math.hypot(n.x, n.z);
      if (l > 1e-4) this.slideDir.set(n.x / l, 0, n.z / l);
      // (a face near sheer is fallen down, not slid: the level part of the slide never drops under a walk)
      this.slideLevel = Math.max(0.25, n.y);
      this.slideV = Math.min(SLIDE.top, this.slideV + SLIDE.gain * dt);
    } else this.slideV = Math.max(0, this.slideV - SLIDE.lose * dt);
    const on = this.slideV > 0;
    if (on !== was) this.applyMask();
    if (!on) return;
    const f = this.slideDir;
    // the stick cannot push up the slope
    const up = d.x * f.x + d.z * f.z;
    if (up < 0) {
      d.x -= f.x * up;
      d.z -= f.z * up;
      // in the saddle (arcade, V2-FINISH 6) what the stick asked up the slope goes along it instead, to the side it
      // leans to (or he slid to last), and his heading with it: he works across the face, never stands pushing at it
      if (this.mounted && this.steed) {
        const lean = d.x * -f.z + d.z * f.x;
        const side = Math.abs(lean) > -up * 0.1 ? Math.sign(lean) : this.alongSide;
        this.alongSide = side;
        this.alongT = ALONG.hold;
        d.x += -f.z * side * -up * ALONG.keep;
        d.z += f.x * side * -up * ALONG.keep;
        this.steed.yaw = dampAngle(this.steed.yaw, Math.atan2(d.x, d.z), ALONG.swing * 0.5, dt);
      }
    }
    const step = this.slideV * this.slideLevel * dt;
    if (this.slipT > 0) {
      // held from below: along the slope, round what holds it (and the stick cannot push back into it)
      const sx = -f.z * this.slipSide;
      const sz = f.x * this.slipSide;
      const back = d.x * sx + d.z * sz;
      if (back < 0) {
        d.x -= sx * back;
        d.z -= sz * back;
      }
      d.x += sx * step;
      d.z += sz * step;
    } else {
      d.x += f.x * step;
      d.z += f.z * step;
    }
  }

  /**
   * The step down this frame. A sliding body on the ground is carried by its slide and kept down by the
   * controller's snap: pressed down as well, it is driven into whatever stands below it on the slope and held there.
   */
  private drop(dt: number): number {
    return this.slideV > 0 && this.body.grounded && this.vy < 0 ? 0 : this.vy * dt;
  }

  /** After the move: a slide that went nowhere is held by something below it, and slips round it. `moved` is the step the body made. */
  private slid(dt: number, moved: THREE.Vector3): void {
    if (this.slideV <= 0 || !this.body.steep) {
      this.slideHeld = 0;
      this.slipT = 0;
      this.slipShut = 0;
      return;
    }
    const went = moved.length() >= this.slideV * this.slideLevel * dt * 0.3;
    if (this.slipT > 0) {
      this.slipT -= dt;
      if (went) {
        this.slideHeld = 0;
        this.slipShut = 0;
      } else if ((this.slideHeld += dt) >= SLIP.held) {
        this.slideHeld = 0;
        if (++this.slipShut < 2) {
          // that side is shut too: the other
          this.slipSide = -this.slipSide;
          this.slipT = SLIP.slip;
        } else {
          // both are: the trunk below parts
          this.slipShut = 0;
          this.slipT = 0;
          this.partT = SLIP.part;
          this.applyMask();
        }
      }
      if (this.slipT <= 0) this.slideHeld = 0;
    } else if (went) this.slideHeld = 0;
    else if ((this.slideHeld += dt) >= SLIP.held) {
      this.slideHeld = 0;
      this.slipT = SLIP.slip;
    }
  }

  /**
   * The horse looks ahead by his length (V2-BUILD 7.11) along the step `d` he is asked for, and holds, as he does at
   * a brink, at what he would only push against: ground rising ahead that he cannot stand on, and, with his width
   * swept from his middle to a nose past where he can stop, a wall square on or a gap he does not fit. What he can
   * turn along (a wall met aslant, a rock with room beside it) he is left to slide past, and a narrow thing met
   * square on (a post) he bears off from, to the side that is clear. True when he holds.
   */
  /**
   * Something ahead he jumps by himself: met square on at a trot or faster, its top under a metre (over what he
   * steps across), clear above it and beyond, and no brink or deep water where he would land.
   */
  private jumpAhead(d: THREE.Vector3): boolean {
    const steed = this.steed!;
    const sp = Math.abs(steed.speed);
    if (steed.air > 0 || sp < GAITS.trot * JUMP.pace || this.room !== '' || this.swimming) return false;
    const push = Math.hypot(d.x, d.z);
    if (push < 1e-4) return false;
    const ph = this.physics, p = this.pos;
    const fx = d.x / push, fz = d.z / push;
    const reach = NOSE + sp * JUMP.lead;
    const t = ph.ballCast(p.x, p.y + JUMP.low, p.z, fx, 0, fz, JUMP.r, reach, LOOK_MASK, _n);
    if (!(t < reach) || Math.abs(_n.y) > LOOK.floor) return false;
    const nl = Math.hypot(_n.x, _n.z) || 1;
    if (-(fx * _n.x + fz * _n.z) / nl < JUMP.square) return false;
    // over its top and on to where he lands: clear
    const over = t + JUMP.land;
    if (ph.sphereCast(p.x, p.y + JUMP.top, p.z, fx, 0, fz, JUMP.r, over, LOOK_MASK) < over) return false;
    const lx = p.x + fx * over, lz = p.z + fz * over;
    if (this.groundAt && this.groundAt(p.x, p.z) - this.groundAt(lx, lz) > JUMP.drop) return false;
    if (this.noSwimAt?.(lx, lz)) return false;
    return true;
  }

  private lookAhead(dt: number, d: THREE.Vector3, across = true): boolean {
    const steed = this.steed!;
    const ph = this.physics;
    const p = this.pos;
    const push = Math.hypot(d.x, d.z);
    const fx = d.x / push;
    const fz = d.z / push;
    // the room he needs to lose his pace
    const stop = Math.abs(steed.speed) / LOOK.check + push;
    let room = Infinity;
    this.refusedRise = false;
    // a rise he cannot stand on, under his chest
    const a = LOOK.rise + stop;
    const g = ph.raycast(p.x + fx * a, p.y + 2.5, p.z + fz * a, 0, -1, 0, 4, GROUP.TERRAIN);
    if (g && g.ny < STEEP_Y && g.y > p.y + 0.2) {
      // met aslant, he takes it across, along the slope, where the way along is not as steep (Gate 4, act3-saddle:
      // put at a knoll's face in the dark he stood dead, whatever way it was asked of him short of straight back)
      const nl = Math.hypot(g.nx, g.nz);
      const nx = g.nx / (nl || 1);
      const nz = g.nz / (nl || 1);
      const square = -(fx * nx + fz * nz);
      if (across && nl > 1e-3 && square < LOOK.riseSquare) {
        const sx = fx + nx * square;
        const sz = fz + nz * square;
        const sl = Math.hypot(sx, sz);
        const h = ph.raycast(p.x + (sx / sl) * a, p.y + 2.5, p.z + (sz / sl) * a, 0, -1, 0, 4, GROUP.TERRAIN);
        if (!(h && h.ny < STEEP_Y && h.y > p.y + 0.2)) {
          // (and what stands on the way along is looked for as on any other)
          d.x = sx * push;
          d.z = sz * push;
          return this.lookAhead(dt, d, false);
        }
      }
      room = 0;
      this.refusedRise = true;
    } else {
      // his width, from his middle to his nose and the room to stop in
      const y = p.y + LOOK.up + LOOK.r;
      const reach = NOSE + stop;
      const t = ph.ballCast(p.x, y, p.z, fx, 0, fz, LOOK.r, reach, LOOK_MASK, _n);
      if (t < reach && Math.abs(_n.y) < LOOK.floor) {
        const nl = Math.hypot(_n.x, _n.z);
        const nx = _n.x / nl;
        const nz = _n.z / nl;
        const square = -(fx * nx + fz * nz);
        let shut = true;
        if (square < LOOK.square) {
          // met aslant: is there room to turn along it?
          let sx = fx + nx * square;
          let sz = fz + nz * square;
          const sl = Math.hypot(sx, sz) || 1;
          sx /= sl;
          sz /= sl;
          shut = ph.sphereCast(p.x + fx * t + nx * 0.02, y, p.z + fz * t + nz * 0.02, sx, 0, sz, LOOK.r, LOOK.round, LOOK_MASK) < LOOK.round;
        }
        if (shut) {
          // a narrow thing has a way past beside it: the side it turns him to first, then the other
          const first = nx * -fz + nz * fx >= 0 ? 1 : -1;
          for (const side of [first, -first]) {
            const lx = -fz * side;
            const lz = fx * side;
            if (ph.sphereCast(p.x, y, p.z, lx, 0, lz, LOOK.r, LOOK.aside, LOOK_MASK) < LOOK.aside) continue;
            if (ph.sphereCast(p.x + lx * LOOK.aside, y, p.z + lz * LOOK.aside, fx, 0, fz, LOOK.r, reach, LOOK_MASK) < reach) continue;
            d.x += lx * push * LOOK.bear;
            d.z += lz * push * LOOK.bear;
            shut = false;
            break;
          }
        }
        if (shut) room = Math.max(0, t - NOSE);
      }
    }
    // a trunk on his line he bears round, from further off the faster he goes, the side it turns him to first (Gate 4,
    // move-up: through the spruce at (66, -128) and (67, -216) he ran square into trunk after trunk and stood at each
    // to shoulder through). He never holds for a trunk: a stand too close to pass he threads as before
    if (room === Infinity && !this.refusedRise && this.threadT <= 0) {
      const y = p.y + LOOK.up + LOOK.r;
      const ahead = NOSE + Math.abs(steed.speed) * LOOK.trunk;
      const t = ph.ballCast(p.x, y, p.z, fx, 0, fz, LOOK.r, ahead, GROUP.TRUNK, _n);
      if (t < ahead) {
        const first = _n.x * -fz + _n.z * fx >= 0 ? 1 : -1;
        // (the least step aside that clears it as far as its far side: past it the next is met the same way)
        const past = t + 2 * LOOK.r;
        const mask = LOOK_MASK | GROUP.TRUNK;
        found: for (const off of [0.6, 1.2]) {
          for (const side of [first, -first]) {
            const lx = -fz * side;
            const lz = fx * side;
            if (ph.sphereCast(p.x, y, p.z, lx, 0, lz, LOOK.r, off, mask) < off) continue;
            if (ph.sphereCast(p.x + lx * off, y, p.z + lz * off, fx, 0, fz, LOOK.r, past, mask) < past) continue;
            d.x += lx * push * LOOK.bear;
            d.z += lz * push * LOOK.bear;
            break found;
          }
        }
      }
    }
    if (room > stop) return false;
    // he checks: the pace he keeps is the pace he can still lose in the room he has, and none when he has none
    const cap = room * LOOK.check;
    if (Math.abs(steed.speed) > cap) steed.speed = Math.sign(steed.speed) * cap;
    const k = Math.min(1, (cap * dt) / push);
    d.x *= k;
    d.z *= k;
    return true;
  }

  /**
   * He steers himself round (V2-FINISH 6, arcade): at a trot or faster, a trunk, a rock, a rail or a wall on the
   * rider's line within ROUND.ahead s of his pace has him lean that line by the least turn that clears it (and its
   * far side), the side he is already to of it first. The rider's own turn of more than ROUND.free is his alone.
   */
  private steerRound(want: number): number {
    const steed = this.steed!;
    const sp = Math.abs(steed.speed);
    // (sliding along what he met, the slide has him: leaning off it would only bring him back to it)
    if (sp < GAITS.trot * 0.9 || this.room !== '' || steed.air > 0 || this.swimming || this.alongT > 0) return want;
    if (Math.abs(wrapAngle(want - steed.yaw)) > ROUND.free) return want;
    const ph = this.physics, p = this.pos;
    const y = p.y + LOOK.up + LOOK.r;
    const r = LOOK.r + ROUND.wide;
    const reach = Math.min(ROUND.far, NOSE + sp * ROUND.ahead);
    const fx = Math.sin(want), fz = Math.cos(want);
    const t = ph.ballCast(p.x, y, p.z, fx, 0, fz, r, reach, ROUND_MASK, _n);
    if (!(t < reach) || Math.abs(_n.y) > LOOK.floor) return want;
    // (the side of it he is to: what he met faces him that way)
    const first = _n.x * fz - _n.z * fx >= 0 ? 1 : -1;
    const past = t + ROUND.past;
    for (const a of ROUND.turns) {
      for (const side of [first, -first]) {
        const c = want + side * a;
        const cx = Math.sin(c), cz = Math.cos(c);
        if (ph.sphereCast(p.x, y, p.z, cx, 0, cz, r, past, ROUND_MASK) < past) continue;
        if (this.brinkAhead(cx, cz)) continue;
        return wrapAngle(c);
      }
    }
    return want;
  }

  /** The rider's line, leaned onto the way when it is near it (WAY). */
  private followWay(want: number): number {
    const steed = this.steed!;
    const w = this.wayAt?.();
    if (!w || steed.speed < GAITS.trot * 0.9 || this.room || steed.air > 0 || this.swimming) {
      this.onWay = false;
      return want;
    }
    const dx = w.x - this.pos.x, dz = w.z - this.pos.z;
    if (dx * dx + dz * dz < WAY.near * WAY.near) return want;
    const off = wrapAngle(Math.atan2(dx, dz) - want);
    const held = this.onWay && Math.abs(off) < WAY.hold && Math.abs(wrapAngle(want - steed.yaw)) < WAY.free;
    this.onWay = held || Math.abs(off) < WAY.catch;
    return this.onWay ? wrapAngle(want + off * WAY.lean) : want;
  }

  /** A brink on the line (fx, fz): the ground ahead falls away like a cliff, or is water he cannot swim. */
  private brinkAhead(fx: number, fz: number): boolean {
    if (!this.groundAt) return false;
    const here = this.groundAt(this.pos.x, this.pos.z);
    // on a deck (a bridge), its side is a brink: off it is a drop into the river under it, which the terrain alone
    // does not see (arcade, V2-FINISH 6: a wobble off the Künes bridge put him in the river under its deck, stood)
    // and a deck over the ground ahead and over his head is a brink too: he never goes in under a bridge
    if (this.topAt) {
      const y = this.pos.y;
      const onDeck = this.topAt(this.pos.x, this.pos.z) > here + 0.3;
      for (const far of DECK_EDGE) {
        const ax = this.pos.x + fx * far, az = this.pos.z + fz * far;
        const t = this.topAt(ax, az);
        if (onDeck && y - t > 0.5) return true;
        if (t > this.groundAt(ax, az) + 0.3 && t > y + 0.6) return true;
      }
    }
    for (const far of BRINK) {
      const ax = this.pos.x + fx * far, az = this.pos.z + fz * far;
      // (terrain against terrain, so a bridge deck over a river is not a brink)
      if (here - this.groundAt(ax, az) >= far * 1.2 + 0.6 || this.noSwimAt?.(ax, az)) return true;
    }
    return false;
  }

  /**
   * Where he would hold at what he met (a brink, a rise, a wall, a gap), the way along it (V2-FINISH 6, arcade): the
   * asked step turned by ALONG.turns to the side the rider steers to (or the side he slid to last, while he slides),
   * then the other, the first that is clear of a brink and of what he looks ahead for. The step `out` goes that
   * way, of about the length asked, and his heading is turned to it. False when both sides are shut.
   */
  private slideAlong(dt: number, asked: THREE.Vector3, want: number, out: THREE.Vector3): boolean {
    const steed = this.steed!;
    const push = Math.hypot(asked.x, asked.z);
    if (push < 1e-4) return false;
    const head = Math.atan2(asked.x, asked.z);
    const off = wrapAngle(want - head);
    // the rider's steering decides the side; while he slides it stays (steered into what he slides along, he goes
    // on along it, as a kart does), unless the rider turns back past `override` from the way he is going
    if (this.alongT <= 0 ? Math.abs(off) > 0.05 : Math.abs(wrapAngle(want - steed.yaw)) > ALONG.override) this.alongSide = off >= 0 ? 1 : -1;
    const speed = steed.speed;
    const tmp = _s;
    for (const side of [this.alongSide, -this.alongSide]) {
      for (const a of ALONG.turns) {
        const c = head + side * a;
        const fx = Math.sin(c), fz = Math.cos(c);
        if (this.brinkAhead(fx, fz)) continue;
        tmp.set(fx * push, 0, fz * push);
        const shut = this.lookAhead(dt, tmp);
        steed.speed = speed;
        if (shut) continue;
        out.copy(tmp).multiplyScalar(ALONG.keep);
        this.alongSide = side;
        this.alongT = ALONG.hold;
        steed.yaw = dampAngle(steed.yaw, Math.atan2(tmp.x, tmp.z), ALONG.swing, dt);
        return true;
      }
    }
    this.refusedRise = false;
    // (both shut: he holds, and what held him first is what he says)
    if (this.brinkAhead(asked.x / push, asked.z / push)) return false;
    tmp.copy(asked);
    this.lookAhead(dt, tmp);
    steed.speed = speed;
    return false;
  }

  /**
   * His length turns with him: where his chest or his croup has swung into a wall, a rock or a rail, his middle is
   * pushed off it (through the controller, so never into something else).
   */
  private longShape(dt: number): void {
    if (this.room !== '') return;
    const steed = this.steed!;
    const ph = this.physics;
    const p = this.pos;
    const fx = Math.sin(steed.yaw) * LONG.half;
    const fz = Math.cos(steed.yaw) * LONG.half;
    let px = 0;
    let pz = 0;
    for (const end of [1, -1]) {
      if (ph.ballPush(p.x + fx * end, p.y + LONG.up, p.z + fz * end, LONG.r, LOOK_MASK, _n) <= 0) continue;
      px += _n.x;
      pz += _n.z;
    }
    const l = Math.hypot(px, pz);
    if (l < 1e-3) return;
    const k = Math.min(1, (LOOK.push * dt) / l);
    this.body.move(px * k, 0, pz * k);
  }

  private endSlide(): void {
    this.slideHeld = 0;
    this.slipT = 0;
    this.slipShut = 0;
    if (this.slideV <= 0 && this.partT <= 0) return;
    this.slideV = 0;
    this.partT = 0;
    this.applyMask();
  }
}
