// Life in the sky and on the grass: the golden eagle companion (cast, mark,
// strike), the weather (drifting storm cells, rain, wind, lightning, the quest
// storm on Tengri's Table), the happenings trigger, and ambient animals
// (Critters wrapped with spawn placement, plus small bird flocks). No three.js,
// no DOM: the renderer reads plain fields every frame and reacts to the
// optional host callbacks (see skylife-types.ts).
//
// Frame order (host), after Encounters.update:
//   eagle.update(dt, rider, enc.actors)
//   weather.update(dt, rider)            -> host.storm() returns weather.storm
//   happenings.update(dt, phase, rider)
//   wildlife.update(dt, time, rider, enc.actors)
//   birds.update(dt, time, rider)
// cast/strike/recall/scare/force may be called at any time; they act on the
// next update.
//
// Reuse rules (no per-frame allocation): `marked`, `bolts` are stable arrays
// whose elements are pooled and swap-removed (do not cache indices or keep
// elements past the frame). Typed arrays never change identity.

import { TAU, angleDelta, clamp, clamp01, damp, makeRng, smoothstep, wrapAngle } from '../core/math.ts';
import { stormFront } from '../core/storm-front.ts';
import { type WindVec, WindField } from '../core/wind.ts';
import { CRITTER, type CritterKind, Critters } from '../game/ai/critters.ts';
import type { AnimalWorld } from '../game/ai/herd.ts';
import type { Archetype, Bus, EnemyDef, QuestDef, TimePhase } from '../game/contract.ts';
import type { HappeningDef } from '../game/data/quests.ts';
import type { Logic } from '../game/logic.ts';
import { SITE, type SiteId, currentSite } from '../game/site.ts';
import { HALF, POIS, type SurfaceSample, type Zone, getPoi, getZone, newSurface } from '../world/layout.ts';
import type {
  BirdsHost, Bolt, EagleHost, EagleSave, EagleState, HappeningsHost, HappeningsOpts, MarkedThing, SkyEnemy, SkyRider,
  StormCell, WeatherHost, WeatherKind, WeatherOpts, WildlifeHost, WorldMark,
} from './skylife-types.ts';
import { storyHold } from './story-hold.ts';

const G = 9.81;
const MAX_STEP = 0.1;
const NO_ENEMIES: ArrayLike<SkyEnemy> = [];

const isUnder = (r: SkyRider): boolean => !!r.room;
const isBeast = (a: Archetype): boolean => a === 'wolf' || a === 'leopard' || a === 'boar';

/** Rider velocity: given, or estimated from the last position. */
class Motion {
  vx = 0;
  vz = 0;
  speed = 0;
  private px = 0;
  private pz = 0;
  private has = false;
  step(r: SkyRider, dt: number): void {
    if (r.vx !== undefined && r.vz !== undefined) {
      this.vx = r.vx;
      this.vz = r.vz;
    } else if (this.has && dt > 0) {
      const ix = (r.x - this.px) / dt;
      const iz = (r.z - this.pz) / dt;
      // a respawn / room change is not a velocity
      if (Math.hypot(ix, iz) < 40) {
        this.vx = damp(this.vx, ix, 8, dt);
        this.vz = damp(this.vz, iz, 8, dt);
      }
    }
    this.px = r.x;
    this.pz = r.z;
    this.has = true;
    this.speed = r.speed ?? Math.hypot(this.vx, this.vz);
  }
}

// ================================================================ the eagle

export const EAGLE = {
  /** Circle over the rider: radius (grows by 2 m per m/s of rider speed) and height above him. */
  orbitR: 35,
  orbitUp: 30,
  /** Circle over a cast point. */
  scoutR: 26,
  scoutUp: 28,
  /** Enemies within this (horizontal) of her are revealed. */
  seeR: 70,
  /** World marks within this for markDwell seconds are marked. */
  markR: 40,
  markDwell: 1.5,
  /** HUD shows a marked thing for this long after it was last seen. */
  markShow: 20,
  /** strike() refuses targets farther than this from the rider (the lead picks within 60). */
  strikeRange: 70,
  stoopSpeed: 45,
  cooldown: 9,
  maxAloft: 60,
  /** Minimum height above the ground while flying free (soar, scout, return far out). */
  minClear: 6,
  /** Yaw rate limits, rad/s. */
  turnSoar: 1.3,
  turnStoop: 3.2,
  /** Cast points farther than this from the rider are pulled in. */
  aimMax: 150,
} as const;

/** The waking stones of the Field of Kings (the stone warriors' spawn centres): mark three for mq_eagle. */
export const WAKING_STONES: WorldMark[] = [
  { id: 'waking_stone_1', tag: 'waking_stones', x: 130, z: 50 },
  { id: 'waking_stone_2', tag: 'waking_stones', x: 204, z: 64 },
  { id: 'waking_stone_3', tag: 'waking_stones', x: 196, z: 112 },
  { id: 'waking_stone_4', tag: 'waking_stones', x: 150, z: 124 },
  { id: 'waking_stone_5', tag: 'waking_stones', x: 190, z: 138 },
];

const newMarked = (): MarkedThing => ({ kind: 'enemy', id: 0, tag: '', x: 0, z: 0, t: 0 });

/** Chest height of an enemy above its feet (where the talons land). */
function chestY(def: EnemyDef, mounted: boolean): number {
  if (def.archetype === 'giant') return 5 * def.scale;
  if (mounted) return 2.0 * def.scale;
  return (isBeast(def.archetype) ? 0.55 : 1.2) * def.scale;
}

/** The share of the wind's speed that carries the eagle aloft (her own steering makes up the rest). */
const EAGLE_DRIFT = 0.5;

/**
 * Aqqanat, the golden eagle. Plain-data flight state for the renderer:
 * x, y, z (body centre), yaw (heading), pitch (radians, + nose up), bank
 * (radians, |bank| <= 1.1; positive while yaw increases, i.e. turning toward
 * the model's left (+x at yaw 0): left wing down), speed (m/s), flap (0 glide
 * .. 1 flapping; in the 'stoop' dive flap is 0: fold the wings), state.
 */
export class Eagle {
  x = 0;
  y = 0;
  z = 0;
  yaw = 0;
  pitch = 0;
  bank = 0;
  speed = 0;
  flap = 0;
  state: EagleState = 'perched';
  /** Seconds until strike() works again, and its full length. */
  cooldown = 0;
  readonly cooldownMax: number = EAGLE.cooldown;
  /** Seconds aloft this flight (auto recall at EAGLE.maxAloft). */
  aloft = 0;
  /** Seconds in the current state. */
  stateT = 0;
  /** Strike target actor id (-1 none). */
  targetId = -1;
  /** Cast point she circles in 'scout' (valid while hasAim). */
  aimX = 0;
  aimZ = 0;
  hasAim = false;
  /** Revealed enemies and marked world marks for the HUD / minimap. Stable array; pooled elements. */
  readonly marked: MarkedThing[] = [];
  /** World marks given at construction. */
  readonly marks: readonly WorldMark[];

  private readonly logic: Logic;
  private readonly bus: Bus;
  private readonly host: EagleHost;
  private readonly rm = new Motion();
  private readonly rng = makeRng(0xea61e);
  private readonly pool: MarkedThing[] = [];
  private readonly dwell: Float32Array;
  private readonly done = new Set<string>();
  private readonly seen = new Set<number>();
  private hs = 0;
  private vy = 0;
  private w = 0;
  private want = 0;
  private dir = 1;
  private inited = false;
  // arm
  private ax = 0;
  private ay = 0;
  private az = 0;
  private ryaw = 0;
  // pending orders (applied on update)
  private orderCast = false;
  private orderStrike = false;
  // stoop
  private sub = 0;
  private sp = 0;
  private s = 0;
  private p0x = 0;
  private p0y = 0;
  private p0z = 0;
  private p1x = 0;
  private p1y = 0;
  private p1z = 0;
  private tx = 0;
  private ty = 0;
  private tz = 0;
  private tdef: EnemyDef | null = null;
  private tref: SkyEnemy | null = null;
  private landing = false;
  /** Launch heading. */
  private lh = 0;
  private readonly wv = { x: 0, z: 0 };

  constructor(logic: Logic, bus: Bus, host: EagleHost, marks: readonly WorldMark[] = WAKING_STONES) {
    this.logic = logic;
    this.bus = bus;
    this.host = host;
    this.marks = marks;
    this.dwell = new Float32Array(Math.max(1, marks.length));
    for (let i = 0; i < 16; i++) this.pool.push(newMarked());
  }

  /** The eagle has been won (flag unlock:eagle). */
  get unlocked(): boolean {
    return this.logic.hasFlag('unlock:eagle');
  }

  /** On the rider's arm. */
  get perched(): boolean {
    return this.state === 'perched';
  }

  /** strike() would be accepted now (a target still has to be given). */
  get canStrike(): boolean {
    return this.unlocked && this.cooldown <= 0 && this.state !== 'stoop' && this.state !== 'strike';
  }

  /** World marks already marked (ids). */
  isMarked(id: string): boolean {
    return this.done.has(id);
  }

  /**
   * Send her up. aim null: climb and circle over the rider. aim {x, z}: fly
   * there and circle it ('scout'). Works perched or aloft. False when not
   * unlocked or the rider is underground.
   */
  cast(aim: { x: number; z: number } | null): boolean {
    if (!this.unlocked) return false;
    if (aim) {
      this.aimX = aim.x;
      this.aimZ = aim.z;
      this.hasAim = true;
    } else this.hasAim = false;
    this.orderCast = true;
    return true;
  }

  /**
   * Stoop on an enemy (the one under the crosshair, or the nearest marked one
   * within 60 m). Launches from the arm if perched. False on cooldown, while
   * already striking, when locked, or for a dead / hidden / too far target.
   */
  strike(target: SkyEnemy): boolean {
    if (!this.canStrike || !target.alive || target.hidden || (target.room ?? '') !== '') return false;
    const d = Math.hypot(target.x - this.ax, target.z - this.az);
    if (this.inited && d > EAGLE.strikeRange) return false;
    this.targetId = target.id;
    this.tref = target;
    this.tdef = target.def;
    this.orderStrike = true;
    return true;
  }

  /** Call her back to the arm. */
  recall(): void {
    this.orderCast = false;
    this.orderStrike = false;
    if (this.state === 'perched' || this.state === 'return') return;
    this.targetId = -1;
    this.setState('return');
  }

  save(): EagleSave {
    return { marks: [...this.done] };
  }

  load(s: EagleSave | null | undefined): void {
    this.done.clear();
    for (const id of s?.marks ?? []) this.done.add(id);
  }

  // ---------------------------------------------------------------- the frame

  update(dt: number, rider: SkyRider, enemies: ArrayLike<SkyEnemy> = NO_ENEMIES): void {
    if (!(dt > 0)) return;
    if (dt > MAX_STEP) dt = MAX_STEP;
    this.rm.step(rider, dt);
    this.armFrom(rider);
    if (!this.inited) {
      this.inited = true;
      this.snapToArm();
    }
    if (this.cooldown > 0) this.cooldown = Math.max(0, this.cooldown - dt);

    if (isUnder(rider)) {
      // she follows him in on the arm (the switch is hidden by the room change)
      this.orderCast = false;
      this.orderStrike = false;
      this.targetId = -1;
      if (this.state !== 'perched') this.setState('perched');
      this.snapToArm();
      this.ageMarks(dt, enemies);
      return;
    }

    if (!this.unlocked && this.state !== 'perched' && this.state !== 'return') this.recall();

    // orders
    if (this.orderStrike) {
      this.orderStrike = false;
      this.orderCast = false;
      if (this.state === 'perched') this.launch(true);
      else {
        this.setState('stoop');
        this.sub = 0;
      }
    } else if (this.orderCast) {
      this.orderCast = false;
      if (this.state === 'perched') this.launch(false);
      else if (this.state === 'soar' || this.state === 'scout' || this.state === 'return') {
        this.landing = false;
        this.setState(this.hasAim ? 'scout' : 'soar');
      }
      // stoop / strike / launch: the aim applies when they end
    }

    if (this.state !== 'perched') {
      this.aloft += dt;
      if (this.aloft > EAGLE.maxAloft && (this.state === 'soar' || this.state === 'scout')) this.setState('return');
    }
    this.stateT += dt;

    const yaw0 = this.yaw;
    switch (this.state) {
      case 'perched':
        this.snapToArm();
        this.flap = damp(this.flap, 0, 6, dt);
        break;
      case 'launch':
        this.stepLaunch(dt);
        break;
      case 'soar':
        this.stepOrbit(dt, rider, false);
        break;
      case 'scout':
        this.stepOrbit(dt, rider, true);
        break;
      case 'stoop':
        this.stepStoop(dt, enemies);
        break;
      case 'strike':
        this.stepStrike(dt);
        break;
      case 'return':
        this.stepReturn(dt, rider);
        break;
    }
    if (this.state !== 'perched' && !(this.state === 'stoop' && this.sub === 1) && !this.landing) {
      // body attitude from the flight
      this.w = angleDelta(yaw0, this.yaw) / dt;
      this.bank = damp(this.bank, clamp(Math.atan((this.hs * this.w) / G), -1.1, 1.1), 6, dt);
      this.pitch = damp(this.pitch, Math.atan2(this.vy, Math.max(this.hs, 1)), 8, dt);
      this.speed = Math.hypot(this.hs, this.vy);
    }

    if (this.state === 'soar' || this.state === 'scout') this.scan(dt, enemies);
    else for (let i = 0; i < this.dwell.length; i++) this.dwell[i] = 0;
    this.ageMarks(dt, enemies);
  }

  // ---------------------------------------------------------------- states

  private setState(s: EagleState): void {
    if (s === this.state) return;
    const prev = this.state;
    this.state = s;
    this.stateT = 0;
    if (s === 'return') this.landing = false;
    if (s === 'perched') {
      this.aloft = 0;
      this.landing = false;
      this.hasAim = false;
    }
    this.host.onState?.(s, prev);
  }

  private armFrom(r: SkyRider): void {
    const fx = Math.sin(r.yaw);
    const fz = Math.cos(r.yaw);
    // right of a model facing +z at yaw 0 is -x: (-cos, sin)
    this.ax = r.x - fz * 0.32 + fx * 0.18;
    this.az = r.z + fx * 0.32 + fz * 0.18;
    this.ay = r.y + (r.mounted ? 2.35 : 1.45);
    this.ryaw = r.yaw;
  }

  private snapToArm(): void {
    this.x = this.ax;
    this.y = this.ay;
    this.z = this.az;
    this.yaw = this.ryaw;
    this.pitch = 0;
    this.bank = 0;
    this.speed = 0;
    this.hs = 0;
    this.vy = 0;
    this.w = 0;
  }

  private launch(forStrike: boolean): void {
    this.setState('launch');
    this.aloft = 0;
    this.sub = forStrike ? 2 : 0; // 2: go on to the stoop
    this.lh = wrapAngle(this.ryaw - 0.6); // off to the right and forward
    this.hs = 5 + this.rm.speed * 0.8;
    this.vy = 5;
    this.w = 0;
    this.flap = Math.max(this.flap, 0.6);
    this.dir = this.rng() < 0.5 ? 1 : -1;
  }

  /** Steer toward a heading (dirX, dirZ), airspeed `want`, height `ty`, under a turn limit; keep `clear` above the ground. */
  private fly(dt: number, dirX: number, dirZ: number, want: number, ty: number, maxTurn: number, clear: number, climb = 7): void {
    const h = dirX * dirX + dirZ * dirZ > 1e-8 ? Math.atan2(dirX, dirZ) : this.yaw;
    const err = angleDelta(this.yaw, h);
    const wWant = clamp(err * 1.8, -maxTurn, maxTurn);
    const acc = 3 * dt;
    this.w = clamp(this.w + clamp(wWant - this.w, -acc, acc), -maxTurn, maxTurn);
    this.yaw = wrapAngle(this.yaw + this.w * dt);
    this.want = want;
    this.hs += clamp(want - this.hs, -9 * dt, 7 * dt);
    const vyWant = clamp((ty - this.y) * 0.8, -7, climb);
    this.vy += clamp(vyWant - this.vy, -10 * dt, 10 * dt);
    this.x += Math.sin(this.yaw) * this.hs * dt;
    this.z += Math.cos(this.yaw) * this.hs * dt;
    // she rides the wind: a soaring bird is carried downwind, and her circle slides with it until she works back
    if (this.host.windAt) {
      const w = this.host.windAt(this.x, this.z, this.wv);
      this.x += w.x * EAGLE_DRIFT * dt;
      this.z += w.z * EAGLE_DRIFT * dt;
    }
    this.y += this.vy * dt;
    this.floor(clear);
    let f = 0;
    if (this.vy > 1.2) f = clamp01((this.vy - 1.2) / 2.5) * 0.6 + 0.4;
    if (this.hs < want - 2.5) f = Math.max(f, 0.7);
    this.flap = damp(this.flap, f, 4, dt);
  }

  private floor(clear: number): void {
    const g = this.host.heightAt(this.x, this.z) + clear;
    if (this.y < g) {
      this.y = g;
      if (this.vy < 0) this.vy = 0;
    }
  }

  /** Highest ground under and ahead of her (1 and 2.5 s of flight). */
  private groundAhead(): number {
    const fx = Math.sin(this.yaw) * this.hs;
    const fz = Math.cos(this.yaw) * this.hs;
    const H = this.host;
    return Math.max(H.heightAt(this.x, this.z), H.heightAt(this.x + fx, this.z + fz), H.heightAt(this.x + fx * 2.5, this.z + fz * 2.5));
  }

  private stepLaunch(dt: number): void {
    const g = this.host.heightAt(this.x, this.z);
    const clear = Math.min(EAGLE.minClear, this.stateT * 3);
    this.fly(dt, Math.sin(this.lh), Math.cos(this.lh), 12 + this.rm.speed * 0.6, Math.max(this.ay, g) + 16, 1.2, clear);
    this.flap = Math.max(this.flap, 0.85);
    if (this.y - g >= 10 || this.stateT > 3) {
      if (this.sub === 2) {
        this.setState('stoop');
        this.sub = 0;
      } else this.setState(this.hasAim ? 'scout' : 'soar');
    }
  }

  private stepOrbit(dt: number, r: SkyRider, scout: boolean): void {
    const m = this.rm;
    let cx: number;
    let cz: number;
    let cvx = 0;
    let cvz = 0;
    let R: number;
    let base: number;
    let ty: number;
    if (scout) {
      let ox = this.aimX - r.x;
      let oz = this.aimZ - r.z;
      const od = Math.hypot(ox, oz);
      if (od > EAGLE.aimMax) {
        ox *= EAGLE.aimMax / od;
        oz *= EAGLE.aimMax / od;
      }
      cx = r.x + ox;
      cz = r.z + oz;
      R = EAGLE.scoutR;
      base = 13;
      ty = this.host.heightAt(cx, cz) + EAGLE.scoutUp;
    } else {
      cvx = m.vx;
      cvz = m.vz;
      cx = r.x + cvx * 1.5;
      cz = r.z + cvz * 1.5;
      const rs = Math.hypot(cvx, cvz);
      R = EAGLE.orbitR + rs * 2;
      base = 13 + rs * 0.7;
      ty = r.y + EAGLE.orbitUp;
    }
    let rx = this.x - cx;
    let rz = this.z - cz;
    let d = Math.hypot(rx, rz);
    if (d < 1e-3) {
      rx = Math.sin(this.yaw);
      rz = Math.cos(this.yaw);
      d = 1;
    }
    const ux = rx / d;
    const uz = rz / d;
    const tnx = -uz * this.dir;
    const tnz = ux * this.dir;
    const corr = clamp((d - R) * 0.06, -1, 1);
    const vx = tnx * base - ux * corr * base + cvx;
    const vz = tnz * base - uz * corr * base + cvz;
    const want = clamp(Math.hypot(vx, vz), 11, 30);
    ty = Math.max(ty, this.groundAhead() + EAGLE.minClear + 10);
    this.fly(dt, vx, vz, want, ty, EAGLE.turnSoar, EAGLE.minClear);
  }

  private refreshTarget(enemies: ArrayLike<SkyEnemy>): boolean {
    let e: SkyEnemy | null = null;
    for (let i = 0; i < enemies.length; i++) {
      if (enemies[i].id === this.targetId) {
        e = enemies[i];
        break;
      }
    }
    if (!e && this.tref && this.tref.id === this.targetId) e = this.tref;
    if (!e || !e.alive || e.hidden || (e.room ?? '') !== '') return false;
    const mounted = e.mounted === true;
    const feet = e.y ?? this.host.heightAt(e.x, e.z);
    this.tx = e.x;
    this.ty = feet + chestY(e.def, mounted);
    this.tz = e.z;
    this.tdef = e.def;
    return true;
  }

  private stepStoop(dt: number, enemies: ArrayLike<SkyEnemy>): void {
    if (this.targetId < 0 || !this.refreshTarget(enemies)) {
      // lost it: break off and climb
      this.targetId = -1;
      this.cooldown = Math.max(this.cooldown, 2);
      this.sub = 0;
      this.setState(this.hasAim ? 'scout' : 'soar');
      this.stepOrbit(dt, { x: this.ax, y: this.ay, z: this.az, yaw: this.ryaw, mounted: false }, this.hasAim);
      return;
    }
    const dx = this.tx - this.x;
    const dz = this.tz - this.z;
    const dh = Math.hypot(dx, dz);
    const up = this.y - this.ty;
    if (this.sub === 0) {
      // set-up: get height and room, then turn in
      const toward = Math.atan2(dx, dz);
      const err = Math.abs(angleDelta(this.yaw, toward));
      if (up >= 15 && dh >= 14 && dh <= 95 && err < 0.75) {
        this.beginDive();
      } else if (this.stateT > 7 && dh > 4) {
        this.beginDive();
      } else if (up < 15 || dh < 14) {
        // climb out, away from it
        const ax = dh > 1e-3 ? -dx / dh : Math.sin(this.yaw);
        const az = dh > 1e-3 ? -dz / dh : Math.cos(this.yaw);
        const g = Math.max(this.groundAhead(), this.ty);
        this.fly(dt, ax, az, 15, Math.max(this.ty + 24, g + 12), 1.6, Math.min(EAGLE.minClear, this.stateT * 3 + 2), 9);
        this.flap = Math.max(this.flap, 0.75);
      } else {
        this.fly(dt, dx, dz, 16, Math.max(this.y, this.ty + 20), 1.8, EAGLE.minClear);
      }
      if (this.sub === 0) return;
    }
    // the dive: a quadratic curve from where it began, bending onto the (moving) target
    this.sp = Math.min(EAGLE.stoopSpeed, this.sp + 22 * dt);
    const a = Math.hypot(this.p1x - this.p0x, this.p1y - this.p0y, this.p1z - this.p0z);
    const b = Math.hypot(this.tx - this.p1x, this.ty - this.p1y, this.tz - this.p1z);
    const c = Math.hypot(this.tx - this.p0x, this.ty - this.p0y, this.tz - this.p0z);
    const len = Math.max(1, (a + b + c) * 0.5);
    this.s += (this.sp * dt) / len;
    if (this.s >= 1) {
      this.hit();
      return;
    }
    const s = this.s;
    const u = 1 - s;
    const nx = u * u * this.p0x + 2 * u * s * this.p1x + s * s * this.tx;
    let ny = u * u * this.p0y + 2 * u * s * this.p1y + s * s * this.ty;
    const nz = u * u * this.p0z + 2 * u * s * this.p1z + s * s * this.tz;
    const gx = 2 * u * (this.p1x - this.p0x) + 2 * s * (this.tx - this.p1x);
    const gy = 2 * u * (this.p1y - this.p0y) + 2 * s * (this.ty - this.p1y);
    const gz = 2 * u * (this.p1z - this.p0z) + 2 * s * (this.tz - this.p1z);
    if (Math.hypot(nx - this.tx, nz - this.tz) > 5) ny = Math.max(ny, this.host.heightAt(nx, nz) + 1);
    const yaw = Math.atan2(gx, gz);
    const gh = Math.hypot(gx, gz);
    const gl = Math.hypot(gh, gy) || 1;
    this.w = angleDelta(this.yaw, yaw) / dt;
    this.yaw = yaw;
    this.x = nx;
    this.y = ny;
    this.z = nz;
    this.hs = (this.sp * gh) / gl;
    this.vy = (this.sp * gy) / gl;
    this.speed = this.sp;
    this.pitch = damp(this.pitch, Math.atan2(gy, gh), 10, dt);
    this.bank = damp(this.bank, clamp(Math.atan((this.hs * this.w) / G), -1.1, 1.1), 8, dt);
    this.flap = damp(this.flap, 0, 6, dt);
  }

  private beginDive(): void {
    this.sub = 1;
    this.s = 0;
    this.sp = Math.max(12, Math.hypot(this.hs, this.vy));
    this.p0x = this.x;
    this.p0y = this.y;
    this.p0z = this.z;
    const L = 0.45 * Math.hypot(this.tx - this.x, this.ty - this.y, this.tz - this.z);
    this.p1x = this.x + Math.sin(this.yaw) * L;
    this.p1y = this.y;
    this.p1z = this.z + Math.cos(this.yaw) * L;
    this.host.onDive?.(this.x, this.y, this.z);
  }

  private hit(): void {
    this.x = this.tx;
    this.y = this.ty;
    this.z = this.tz;
    const id = this.targetId;
    const amount = this.tdef ? this.logic.eagleDamage(this.tdef) : 0;
    this.host.onStrike?.(id, this.x, this.y, this.z);
    this.host.damageEnemy(id, amount, this.x, this.z);
    this.bus.emit('eagle:strike', {});
    this.cooldown = EAGLE.cooldown;
    this.targetId = -1;
    this.tref = null;
    this.sub = 0;
    this.hs = Math.min(this.hs, 24);
    this.vy = 3;
    this.setState('strike');
  }

  private stepStrike(dt: number): void {
    const clear = Math.min(EAGLE.minClear, 0.3 + this.stateT * 4);
    this.fly(dt, Math.sin(this.yaw), Math.cos(this.yaw), 14, this.ty + 18, 1.2, clear, 9);
    this.flap = Math.max(this.flap, 0.9);
    if (this.stateT > 0.8) this.setState(this.hasAim ? 'scout' : 'soar');
  }

  private stepReturn(dt: number, r: SkyRider): void {
    const m = this.rm;
    let dx = this.ax - this.x;
    let dy = this.ay - this.y;
    let dz = this.az - this.z;
    const dh = Math.hypot(dx, dz);
    let d3 = Math.hypot(dh, dy);
    if (!this.landing && (d3 < 7 || this.stateT > 14)) this.landing = true;
    if (!this.landing) {
      const want = clamp(dh * 0.7, 8, 24) + m.speed;
      const clear = dh > 30 ? EAGLE.minClear : (EAGLE.minClear * dh) / 30;
      let ty = this.ay + clamp(dh * 0.3, 0, 26);
      if (dh > 30) ty = Math.max(ty, this.groundAhead() + clear + 4);
      this.fly(dt, dx + m.vx, dz + m.vz, want, ty, 2.0, clear);
      return;
    }
    // glide in and settle on the arm
    const v = Math.min(30, d3 * 6 + m.speed + 2);
    const mv = Math.min(d3, v * dt);
    if (d3 > 1e-6) {
      this.x += (dx / d3) * mv;
      this.y += (dy / d3) * mv;
      this.z += (dz / d3) * mv;
    }
    if (d3 > 3) this.floor(0.3);
    dx = this.ax - this.x;
    dy = this.ay - this.y;
    dz = this.az - this.z;
    d3 = Math.hypot(dx, dy, dz);
    const turn = 3 * dt;
    const yaw0 = this.yaw;
    this.yaw = wrapAngle(this.yaw + clamp(angleDelta(this.yaw, r.yaw), -turn, turn));
    this.w = angleDelta(yaw0, this.yaw) / dt;
    this.hs = damp(this.hs, m.speed, 6, dt);
    this.vy = damp(this.vy, 0, 6, dt);
    this.speed = mv / dt;
    this.bank = damp(this.bank, 0, 6, dt);
    this.pitch = damp(this.pitch, 0.35, 6, dt);
    this.flap = damp(this.flap, 1, 8, dt);
    if (d3 < 0.06 && Math.abs(angleDelta(this.yaw, r.yaw)) < 0.1) this.setState('perched');
  }

  // ---------------------------------------------------------------- marking

  private entry(kind: MarkedThing['kind'], id: number | string): MarkedThing | null {
    for (let i = 0; i < this.marked.length; i++) {
      const m = this.marked[i];
      if (m.kind === kind && m.id === id) return m;
    }
    return null;
  }

  private add(kind: MarkedThing['kind'], id: number | string, tag: string, x: number, z: number): MarkedThing {
    const m = this.pool.pop() ?? newMarked();
    m.kind = kind;
    m.id = id;
    m.tag = tag;
    m.x = x;
    m.z = z;
    m.t = 0;
    this.marked.push(m);
    return m;
  }

  private scan(dt: number, enemies: ArrayLike<SkyEnemy>): void {
    const R2 = EAGLE.seeR * EAGLE.seeR;
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e.alive || e.hidden || (e.room ?? '') !== '') continue;
      const dx = e.x - this.x;
      const dz = e.z - this.z;
      if (dx * dx + dz * dz > R2) continue;
      let m = this.entry('enemy', e.id);
      if (m) {
        m.t = 0;
        m.x = e.x;
        m.z = e.z;
      } else {
        m = this.add('enemy', e.id, e.def.id, e.x, e.z);
        this.host.onReveal?.(m);
      }
      if (e.group && !this.seen.has(e.id)) {
        if (this.seen.size > 4096) this.seen.clear();
        this.seen.add(e.id);
        this.bus.emit('eagle:mark', { tag: e.group });
      }
    }
    const M2 = EAGLE.markR * EAGLE.markR;
    for (let i = 0; i < this.marks.length; i++) {
      const k = this.marks[i];
      const dx = k.x - this.x;
      const dz = k.z - this.z;
      if (dx * dx + dz * dz > M2) {
        this.dwell[i] = 0;
        continue;
      }
      this.dwell[i] += dt;
      if (this.dwell[i] < EAGLE.markDwell) continue;
      let m = this.entry('mark', k.id);
      if (m) m.t = 0;
      else m = this.add('mark', k.id, k.tag, k.x, k.z);
      if (!this.done.has(k.id)) {
        this.done.add(k.id);
        this.bus.emit('eagle:mark', { tag: k.tag });
        this.host.onMark?.(m);
      }
    }
  }

  private ageMarks(dt: number, enemies: ArrayLike<SkyEnemy>): void {
    const list = this.marked;
    for (let i = list.length - 1; i >= 0; i--) {
      const m = list[i];
      m.t += dt;
      let drop = m.t >= EAGLE.markShow;
      if (!drop && m.kind === 'enemy') {
        // follow the living, forget the dead
        let found: SkyEnemy | null = null;
        for (let k = 0; k < enemies.length; k++) {
          if (enemies[k].id === m.id) {
            found = enemies[k];
            break;
          }
        }
        if (!found || !found.alive || found.hidden) drop = true;
        else {
          m.x = found.x;
          m.z = found.z;
        }
      }
      if (drop) {
        const last = list.pop()!;
        if (i < list.length) list[i] = last;
        this.pool.push(m);
      }
    }
  }
}

// ================================================================ weather

export const WEATHER = {
  /** Ambient storms every cycleMin..cycleMax seconds (x0.6 near Tengri's Table). */
  cycleMin: 480,
  cycleMax: 720,
  /** An ambient cell lives this long (ramping in over 20 s and out over 25 s). */
  stormLen: 150,
  boltMin: 3,
  boltMax: 9,
  /** Share of bolts aimed near the rider (telegraphed). */
  aimed: 0.25,
  warn: 1.2,
  hurtR: 3.2,
  /** Random (untelegraphed) bolts land at least this far from the rider. */
  safeR: 14,
  scareR: 30,
  /** Seconds the quest storm lasts after the Storm Walker dies. */
  questEnd: 10,
  /**
   * The weather of the move down (order 7.6; V2-PLAN "The two moves"): the storm over the rider for the whole of
   * the move, this wide, m. Once the camp has arrived it stands back over the high ground, north of `moveNorth`
   * (z) and `walkerR` wide, until the Walker falls: the road camp under clear sky, the rider back in it a few
   * seconds after he crosses the river going up. On Tengri's Table (within `tableNear` m of it) the quest's own
   * storm takes over without a gap, and ends `questEnd` s after the kill as V1's does.
   */
  moveR: 140,
  walkerR: 90,
  moveNorth: 105,
  tableNear: 60,
  /** after the Walker falls no storm forms for this long, s: the valley's sky is clear the rest of that night */
  afterWalker: 1800,
} as const;

/**
 * Quest-driven storms. mq_storm: from the step that sends the rider onto
 * Tengri's Table through the step that kills the Storm Walker (found from the
 * quest data), unless 'storm:broken' is set. Happening quests listed here get a
 * storm over their place while active.
 */
/** The storm coming: how far its shelf is built when first seen, and the seconds of play it takes to stand whole. */
const FRONT = { first: 0.35, grow: 240, far: 300, near: 60 };

const QUEST_STORMS: ReadonlyArray<{ quest: string; poi: string; r: number; aimed: boolean }> = [
  { quest: 'mq_storm', poi: 'storm_ground', r: 72, aimed: false },
  { quest: 'hap_storm_front', poi: 'herd_range', r: 90, aimed: true },
];

const SAFE_POIS = POIS.filter((p) => p.kind === 'camp' || p.kind === 'npc');
/**
 * Inside a camp or at an NPC: lightning never aims here and never hurts here. `site`: where the camp stands now (the
 * camp moves, site.ts): its ground is a camp's too (Gate 4, Codex move-up: at the high camp a rider standing to
 * pitch his yurt was struck for a fifth of his health every quarter minute, the shelter being where the camp was).
 */
export function inShelter(x: number, z: number, site: SiteId = 'river'): boolean {
  if (site !== 'river') {
    const s = SITE[site];
    if ((x - s.x) ** 2 + (z - s.z) ** 2 <= s.r * s.r) return true;
  }
  for (let i = 0; i < SAFE_POIS.length; i++) {
    const p = SAFE_POIS[i];
    const dx = x - p.x;
    const dz = z - p.z;
    if (dx * dx + dz * dz <= p.r * p.r) return true;
  }
  return false;
}

type CellSource = '' | 'ambient' | 'forced' | 'quest' | 'move';

const newBolt = (): Bolt => ({ x: 0, z: 0, t: 0, dur: 0, state: 'warn', aimed: false });

/**
 * Weather at the rider plus one moving storm cell. Renderer fields: kind,
 * storm (0..1, smoothed: Encounters' host.storm() returns this), rain (0..1),
 * wind {x, z} in m/s (the way it blows) and gust (0..1), cloud (0..1 cover
 * target for the sky), flash (0..1, decays ~4/s), cell, bolts.
 */
export class Weather {
  kind: WeatherKind = 'clear';
  storm = 0;
  rain = 0;
  cloud = 0.2;
  flash = 0;
  /** The wind at the rider (m/s, the way it blows) and its gust front there (0..1): the one wind, sampled. */
  readonly wind = { x: 2, z: 0, gust: 0 };
  /** The one wind (src/core/wind.ts), everywhere: the game copies it into the shaders' uWind / uWindT each frame. */
  readonly field = new WindField();
  readonly cell: StormCell = { active: false, x: 0, z: 0, r: 80, vx: 0, vz: 0, strength: 0, lightning: false };
  /** The storm seen from far off, where it stands and how far built (src/core/storm-front.ts): the sky draws this. */
  readonly front = stormFront;
  /** Lightning: telegraphs ('warn') and strikes ('strike'). Stable array; pooled elements. */
  readonly bolts: Bolt[] = [];
  /** What drives the cell now. */
  source: CellSource = '';
  /** Seconds of play so far. */
  time = 0;
  /** Play time at which the next ambient storm forms. */
  nextStorm: number;

  private readonly logic: Logic;
  private readonly host: WeatherHost;
  private readonly rng: () => number;
  private readonly boltPool: Bolt[] = [];
  private readonly offs: Array<() => void> = [];
  private readonly rm = new Motion();
  private readonly qSteps: { reach: number; kill: number };
  // ambient cell
  private ambT = -1;
  private ambLen = 0;
  private ambPeak = 0;
  private ambX = 0;
  private ambZ = 0;
  private ambVx = 0;
  private ambVz = 0;
  private ambR = 80;
  // forced
  private fKind: WeatherKind = 'storm';
  private fX = 0;
  private fZ = 0;
  private fR = 0;
  private fLeft = 0;
  // quest
  private qi = -1;
  private walkerT = -1;
  private calm = false;
  private aimedOk = true;
  /** the move's storm has just come in: what the rider feels is set to it at once */
  private snap = false;
  // wind
  private windAng = Math.PI / 2;
  private windAngT = Math.PI / 2;
  private windBase = 2.5;
  private windBaseT = 2.5;
  private windNext = 0;
  private gustNext = 4;
  private baseCloud = 0.2;
  private nextBolt = 4;
  /** seconds the coming storm has been watched (the shelf over the Table builds on it) */
  private frontT = 0;

  constructor(logic: Logic, bus: Bus, host: WeatherHost = {}, opts: WeatherOpts = {}) {
    this.logic = logic;
    this.host = host;
    this.rng = makeRng((opts.seed ?? 7) ^ 0x5eed);
    this.nextStorm = opts.firstStorm ?? 300 + this.rng() * 300;
    const q: QuestDef | undefined = logic.data.quests.mq_storm;
    this.qSteps = {
      reach: q ? q.steps.findIndex((s) => s.objectives.some((o) => o.type === 'reach' && o.poi === 'storm_ground')) : -1,
      kill: q ? q.steps.findIndex((s) => s.objectives.some((o) => o.type === 'kill' && o.enemy === 'storm_walker')) : -1,
    };
    for (let i = 0; i < 8; i++) this.boltPool.push(newBolt());
    this.offs.push(bus.on('enemy:killed', (e) => {
      if (e.def.id !== 'storm_walker') return;
      this.walkerT = WEATHER.questEnd;
      // and no second storm that night
      this.nextStorm = Math.max(this.nextStorm, this.time + WEATHER.afterWalker);
    }));
  }

  /** A quest storm is on (Tengri's Table, or a storm happening). */
  get questStorm(): boolean {
    return this.source === 'quest';
  }

  /**
   * Put weather somewhere for a while (seconds may be Infinity). 'storm':
   * rain and lightning; 'rain': rain only; 'breeze': wind only; 'clear':
   * holds off ambient storms. Quest storms still win.
   */
  force(kind: WeatherKind, at: { x: number; z: number; r: number }, seconds: number): void {
    this.fKind = kind;
    this.fX = at.x;
    this.fZ = at.z;
    this.fR = Math.max(10, at.r);
    this.fLeft = seconds > 0 ? seconds : 0;
  }

  clearForce(): void {
    this.fLeft = 0;
  }

  /** Rain intensity of the cell at a point, 0..1 (the renderer's rain curtain / puddles). */
  intensityAt(x: number, z: number): number {
    const c = this.cell;
    if (!c.active || c.strength <= 0) return 0;
    const d = Math.hypot(x - c.x, z - c.z);
    return c.strength * (1 - smoothstep(c.r * 0.55, c.r, d));
  }

  /** Lightning from elsewhere (the Storm Walker's 'lightning' cue): sky flash and scare, no damage. */
  flashAt(x: number, z: number, riderX: number, riderZ: number): void {
    const d = Math.hypot(x - riderX, z - riderZ);
    this.flash = Math.max(this.flash, 0.35 + 0.65 * (1 - smoothstep(20, 350, d)));
    this.host.onScare?.(x, z, WEATHER.scareR);
  }

  dispose(): void {
    for (const off of this.offs) off();
    this.offs.length = 0;
  }

  // ---------------------------------------------------------------- the frame

  update(dt: number, rider: SkyRider): void {
    if (!(dt > 0)) return;
    if (dt > MAX_STEP) dt = MAX_STEP;
    this.time += dt;
    this.rm.step(rider, dt);
    const under = isUnder(rider);

    this.stepWind(dt);
    this.stepQuest(dt, rider);
    this.stepCell(dt, rider);

    // at the rider
    const c = this.cell;
    const local = under ? 0 : this.intensityAt(rider.x, rider.z);
    const stormT = c.lightning ? local : 0;
    const rainT = this.source === 'forced' && this.fKind === 'breeze' ? 0 : local;
    if (this.snap) {
      this.snap = false;
      this.storm = Math.max(this.storm, stormT);
      this.rain = Math.max(this.rain, rainT);
    }
    this.storm = damp(this.storm, stormT, 0.5, dt);
    this.rain = damp(this.rain, rainT, 0.6, dt);
    if (this.storm < 1e-4 && stormT === 0) this.storm = 0;
    if (this.rain < 1e-4 && rainT === 0) this.rain = 0;
    const near = c.active ? c.strength * (1 - smoothstep(c.r, c.r * 3.5, Math.hypot(rider.x - c.x, rider.z - c.z))) : 0;
    const breezeBoost = this.source === 'forced' && this.fKind === 'breeze' ? near * 6 : 0;
    // the one wind: its base strength rises near a storm; a storm's fronts hit harder. A storm seen coming (the
    // shelf standing off, stormFront.k) raises it as it builds, up to 2 m/s and gusts a third harder, so the grass
    // and the trees are already working before the first drop (Gate 4, B10)
    const fk = stormFront.k * (1 - smoothstep(0, 0.3, this.storm));
    const base = this.windBase + near * 4 + this.storm * 7 + breezeBoost + fk * 2;
    this.field.set(this.windAng, base, 0.8 + this.storm * 0.7 + fk * 0.3, this.time);
    this.field.at(rider.x, rider.z, this.wind);
    this.wind.gust = this.field.gust(rider.x, rider.z);
    const mag = base * (under ? 0.1 : 1);
    this.cloud = damp(this.cloud, Math.max(this.baseCloud, 0.3 + 0.7 * near * (this.fKind === 'breeze' && this.source === 'forced' ? 0.3 : 1)), 0.15, dt);
    this.flash = damp(this.flash, 0, 4.5, dt);
    if (this.flash < 1e-3) this.flash = 0;
    this.stepFront(dt, rider);

    let kind: WeatherKind = 'clear';
    if (this.storm >= 0.45) kind = 'storm';
    else if (this.rain >= 0.15) kind = 'rain';
    else if (mag >= 3.6) kind = 'breeze';
    if (kind !== this.kind) {
      const prev = this.kind;
      this.kind = kind;
      this.host.onKind?.(kind, prev);
    }

    this.stepBolts(dt, rider, under);
  }

  private stepWind(dt: number): void {
    const r = this.rng;
    if (this.time >= this.windNext) {
      this.windNext = this.time + 40 + r() * 50;
      // prevailing westerly (blowing east), wandering
      this.windAngT = Math.PI / 2 + (r() - 0.5) * 1.2;
      this.windBaseT = 1.5 + r() * 4.5;
      this.baseCloud = 0.08 + r() * 0.32;
    }
    // it turns slowly (a front far out swings with it, so not fast), and its strength drifts
    this.windAng += angleDelta(this.windAng, this.windAngT) * (1 - Math.exp(-0.02 * dt));
    this.windBase = damp(this.windBase, this.windBaseT, 0.08, dt);
    // V1's gust clock is gone (the gusts are the field's fronts), but its dice are still thrown on its
    // schedule: the storms roll on the same generator, and fall as they did
    this.gustNext -= dt;
    if (this.gustNext <= 0) {
      this.gustNext = 3 + r() * 7;
      r();
      r();
    }
  }

  /** The one wind over (x, z), m/s, the way it blows. */
  windAt(x: number, z: number, out?: WindVec): WindVec {
    return this.field.at(x, z, out);
  }

  /**
   * The move down's storm (order 7.6), from the save's own blob for the move (src/game/move.ts MoveSave): over the
   * rider while the camp is loaded and on the road; once it has arrived, back over the high ground north of the
   * river until the Walker falls, giving way to the quest's own storm near Tengri's Table and in the seconds after
   * the kill. Null when it is not on.
   */
  private moveStorm(rider: SkyRider): { x: number; z: number; r: number } | null {
    const mv = this.logic.getBlob<{ move?: string; phase?: string }>('move');
    if (!mv || mv.move !== 'down') return null;
    if (mv.phase === 'load' || mv.phase === 'road') return { x: rider.x, z: rider.z, r: WEATHER.moveR };
    if (mv.phase !== 'done' || this.walkerT > 0 || this.logic.hasFlag('storm:broken')) return null;
    const sg = getPoi('storm_ground');
    if (this.qi === 0 && Math.hypot(rider.x - sg.x, rider.z - sg.z) < WEATHER.tableNear) return null;
    return { x: rider.x, z: Math.min(rider.z, WEATHER.moveNorth), r: WEATHER.walkerR };
  }

  /**
   * The storm seen from far off (Gate 4, B10: chapter 12 opens on "the storm is coming down off the Table" and the
   * sky was clear and blue for eighty minutes of it). While that chapter waits for the rider, a shelf of cloud
   * stands over Tengri's Table, a third built when he first looks and a wall four minutes on; and any storm that
   * is on, seen from outside it, stands in the sky where it is. The sky draws it (src/core/storm-front.ts).
   */
  private stepFront(dt: number, rider: SkyRider): void {
    const f = stormFront, c = this.cell;
    const p = this.logic.progress('mq_storm');
    const coming = !!p && !p.done && !this.logic.hasFlag('storm:broken') && this.qSteps.reach >= 0 && p.step < this.qSteps.reach && !this.moveStorm(rider);
    let x = f.x, z = f.z, k = 0;
    if (coming) {
      this.frontT += dt;
      // it stands beyond the Table, on the side away from the valley's middle, and comes in over it as it builds
      const sg = getPoi('storm_ground'), sl = Math.hypot(sg.x, sg.z) || 1;
      k = FRONT.first + (1 - FRONT.first) * smoothstep(0, FRONT.grow, this.frontT);
      const off = FRONT.near + (FRONT.far - FRONT.near) * (1 - k);
      x = sg.x + (sg.x / sl) * off;
      z = sg.z + (sg.z / sl) * off;
    } else {
      this.frontT = 0;
      if (c.active && c.lightning && c.strength > 0) {
        x = c.x;
        z = c.z;
        k = c.strength * smoothstep(c.r * 0.6, c.r * 1.3, Math.hypot(rider.x - c.x, rider.z - c.z));
      }
    }
    // a storm that is somewhere else than the last one: the old shelf goes down before the new one stands
    if (Math.hypot(x - f.x, z - f.z) > 40 && f.k > 0.02) k = 0;
    else if (k > 0) { f.x = x; f.z = z; }
    f.k = this.frontT > 0 && this.frontT <= dt ? k : damp(f.k, k, 0.35, dt);
    if (f.k < 1e-3 && k === 0) f.k = 0;
  }

  /** Which quest storm (index into QUEST_STORMS) applies now, or -1. */
  private questIndex(rider: SkyRider): number {
    const L = this.logic;
    // the storm outlives its walker by a few seconds, even though the kill completed the step
    if (this.walkerT > 0 && this.qi === 0) return 0;
    const p = L.progress('mq_storm');
    if (p && !p.done && !L.hasFlag('storm:broken') && p.step >= this.qSteps.reach && p.step <= this.qSteps.kill && this.qSteps.reach >= 0) {
      const sg = getPoi('storm_ground');
      if (this.calm && Math.hypot(rider.x - sg.x, rider.z - sg.z) > 150) this.calm = false;
      if (!this.calm) return 0;
    }
    for (let i = 1; i < QUEST_STORMS.length; i++) if (L.questState(QUEST_STORMS[i].quest) === 'active') return i;
    return -1;
  }

  private stepQuest(dt: number, rider: SkyRider): void {
    if (this.walkerT > 0) {
      this.walkerT -= dt;
      if (this.walkerT <= 0) {
        this.walkerT = -1;
        this.calm = true;
      }
    }
    this.qi = this.questIndex(rider);
  }

  private stepCell(dt: number, rider: SkyRider): void {
    const c = this.cell;
    let src: CellSource = '';
    let x = 0;
    let z = 0;
    let r = 80;
    let vx = 0;
    let vz = 0;
    let strength = 0;
    let lightning = false;

    // the move down's storm (order 7.6), over the rider while the camp moves, and over the high ground after it
    const mv = this.moveStorm(rider);
    // ambient schedule (held off while something else rules)
    if (mv || this.qi >= 0 || this.fLeft > 0) {
      if (this.ambT >= 0) this.ambT = -1;
      this.nextStorm = Math.max(this.nextStorm, this.time + 120);
    } else if (this.ambT < 0 && this.time >= this.nextStorm) this.startAmbient(rider);
    if (this.fLeft > 0) this.fLeft = Math.max(0, this.fLeft - dt);

    if (mv) {
      src = 'move';
      x = mv.x;
      z = mv.z;
      r = mv.r;
      strength = 1;
      lightning = true;
      // no bolt is aimed at a rider bringing a camp down
      this.aimedOk = false;
    } else if (this.qi >= 0) {
      const q = QUEST_STORMS[this.qi];
      const p = getPoi(q.poi);
      src = 'quest';
      x = p.x;
      z = p.z;
      r = q.r;
      const inside = Math.hypot(rider.x - p.x, rider.z - p.z) <= p.r + 10;
      strength = inside ? 1 : 0.7;
      lightning = true;
      this.aimedOk = q.aimed;
    } else if (this.fLeft > 0) {
      src = 'forced';
      x = this.fX;
      z = this.fZ;
      r = this.fR;
      strength = this.fKind === 'storm' ? 1 : this.fKind === 'rain' ? 0.6 : this.fKind === 'breeze' ? 0.5 : 0;
      lightning = this.fKind === 'storm';
      this.aimedOk = true;
    } else if (this.ambT >= 0) {
      src = 'ambient';
      this.ambT += dt;
      this.ambX += this.ambVx * dt;
      this.ambZ += this.ambVz * dt;
      x = this.ambX;
      z = this.ambZ;
      r = this.ambR;
      vx = this.ambVx;
      vz = this.ambVz;
      strength = this.ambPeak * smoothstep(0, 20, this.ambT) * (1 - smoothstep(this.ambLen - 25, this.ambLen, this.ambT));
      lightning = true;
      this.aimedOk = true;
      if (this.ambT >= this.ambLen) {
        this.ambT = -1;
        const table = Math.hypot(rider.x - getPoi('storm_ground').x, rider.z - getPoi('storm_ground').z) < 150;
        this.nextStorm = this.time + (WEATHER.cycleMin + this.rng() * (WEATHER.cycleMax - WEATHER.cycleMin)) * (table ? 0.6 : 1);
      }
    }

    // the move's storm comes in at once, and hands the Table over to the quest's own without a gap
    const handOver = this.source === 'move' && src === 'quest';
    if (src !== this.source && src !== 'move' && !handOver && c.active && c.strength > 0.02) {
      // fade the old cell out before the new one forms
      c.strength = Math.max(0, c.strength - dt / 5);
      c.x += c.vx * dt;
      c.z += c.vz * dt;
      return;
    }
    if (src !== this.source) {
      // the move's storm is on the camp when the move begins (it is why the camp moves): no ramp
      if (src === 'move') this.snap = true;
      this.source = src;
      if (!handOver) {
        c.strength = src === 'move' ? 1 : 0;
        c.x = x;
        c.z = z;
        if (src === 'move') c.r = r;
      }
    }
    c.active = src !== '';
    if (!c.active) {
      c.strength = 0;
      c.lightning = false;
      return;
    }
    // quest / forced cells sit still; ambient ones follow their path exactly
    if (src === 'ambient') {
      c.x = x;
      c.z = z;
    } else {
      c.x = damp(c.x, x, 0.5, dt);
      c.z = damp(c.z, z, 0.5, dt);
    }
    c.r = damp(c.r, r, 0.5, dt);
    c.vx = vx;
    c.vz = vz;
    if (src === 'ambient' || src === 'move') c.strength = strength;
    else c.strength += clamp(strength - c.strength, -dt / 8, dt / 8);
    c.lightning = lightning;
  }

  private startAmbient(rider: SkyRider): void {
    const r = this.rng;
    const sg = getPoi('storm_ground');
    const nearTable = Math.hypot(rider.x - sg.x, rider.z - sg.z) < 150;
    this.ambT = 0;
    this.ambLen = WEATHER.stormLen * (0.85 + r() * 0.3);
    const dx = Math.sin(this.windAng);
    const dz = Math.cos(this.windAng);
    if (r() < (nearTable ? 0.6 : 0.3)) {
      // Tengri's Table brews its own: stronger, lingering, slow
      this.ambR = 75;
      this.ambPeak = 1;
      const a = r() * TAU;
      this.ambX = sg.x + Math.sin(a) * 25 - dx * 60;
      this.ambZ = sg.z + Math.cos(a) * 25 - dz * 60;
      this.ambVx = (dx * 120) / this.ambLen;
      this.ambVz = (dz * 120) / this.ambLen;
    } else {
      this.ambR = 80 + r() * 25;
      this.ambPeak = 0.7 + r() * 0.15;
      // cross the zone downwind, on a line that passes near the rider more often than not
      const px = dz;
      const pz = -dx;
      const o = clamp(rider.x * px + rider.z * pz + (r() - 0.5) * 200, -HALF + 40, HALF - 40);
      const back = HALF + this.ambR * 0.6;
      this.ambX = px * o - dx * back;
      this.ambZ = pz * o - dz * back;
      const v = (2 * back) / this.ambLen;
      this.ambVx = dx * v;
      this.ambVz = dz * v;
    }
  }

  private stepBolts(dt: number, rider: SkyRider, under: boolean): void {
    const list = this.bolts;
    for (let i = list.length - 1; i >= 0; i--) {
      const b = list[i];
      b.t += dt;
      if (b.state === 'warn' && b.t >= b.dur) {
        b.state = 'strike';
        b.t = 0;
        b.dur = 0.4;
        this.boltHits(b, rider);
      } else if (b.state === 'strike' && b.t >= b.dur) {
        const last = list.pop()!;
        if (i < list.length) list[i] = last;
        this.boltPool.push(b);
      }
    }
    const c = this.cell;
    if (!c.active || !c.lightning || c.strength < 0.45) {
      this.nextBolt = Math.max(this.nextBolt, 2);
      return;
    }
    this.nextBolt -= dt;
    if (this.nextBolt > 0) return;
    const q = this.source === 'quest';
    this.nextBolt = (WEATHER.boltMin + this.rng() * (WEATHER.boltMax - WEATHER.boltMin)) * (q ? 0.7 : 1);
    const r = this.rng;
    const site = currentSite(this.logic);
    const riderIn = !under && this.intensityAt(rider.x, rider.z) > 0.3 && !inShelter(rider.x, rider.z, site);
    if (riderIn && this.aimedOk && r() < WEATHER.aimed) {
      // telegraphed, near the rider, a little ahead of where they are going
      const a = r() * TAU;
      const d = r() * 2;
      const x = rider.x + this.rm.vx * 0.5 + Math.sin(a) * d;
      const z = rider.z + this.rm.vz * 0.5 + Math.cos(a) * d;
      if (!inShelter(x, z, site)) this.addBolt(x, z, 'warn', WEATHER.warn, true, rider);
      return;
    }
    for (let k = 0; k < 8; k++) {
      const a = r() * TAU;
      const d = Math.sqrt(r()) * c.r * 0.75;
      const x = c.x + Math.sin(a) * d;
      const z = c.z + Math.cos(a) * d;
      if (Math.abs(x) > HALF || Math.abs(z) > HALF) continue;
      if (Math.hypot(x - rider.x, z - rider.z) < WEATHER.safeR || inShelter(x, z, site)) continue;
      this.addBolt(x, z, 'strike', 0.4, false, rider);
      return;
    }
  }

  private addBolt(x: number, z: number, state: Bolt['state'], dur: number, aimed: boolean, rider: SkyRider): void {
    const b = this.boltPool.pop() ?? newBolt();
    b.x = x;
    b.z = z;
    b.t = 0;
    b.dur = dur;
    b.state = state;
    b.aimed = aimed;
    this.bolts.push(b);
    if (state === 'strike') this.boltHits(b, rider);
    else this.host.onBoltWarn?.(x, z);
  }

  private boltHits(b: Bolt, rider: SkyRider): void {
    this.host.onBolt?.(b.x, b.z);
    const d = Math.hypot(b.x - rider.x, b.z - rider.z);
    this.flash = Math.max(this.flash, 0.35 + 0.65 * (1 - smoothstep(20, 350, d)));
    this.host.onScare?.(b.x, b.z, WEATHER.scareR);
    if (!isUnder(rider) && d <= WEATHER.hurtR && !inShelter(rider.x, rider.z, currentSite(this.logic))) {
      const amount = Math.max(8, Math.round(this.logic.stats().maxHp * 0.2));
      this.host.hurtRider?.(amount, b.x, b.z);
    }
  }
}

// ================================================================ happenings

/**
 * Starts happenings (logic.data.happenings) on their own: at most one every
 * `gap` seconds (first one after gap / 2), only when none is running, and only
 * one whose def allows the phase, whose quest is available, whose level is at
 * most the player's + 1, and whose place (poi or x/z) is within `range` of the
 * rider. Each happening rests `repeatGap` seconds after it ran. Nothing starts
 * while the rider is underground or tied up (host.busy), or while a story beat
 * holds the valley (story-hold.ts: the Khan, the barrow, a boss): the roll waits
 * for him. A happening already running is never cut short.
 */
export class Happenings {
  /** Seconds until the next start is allowed. */
  wait: number;
  /** Id of the last one started ('' none). */
  last = '';
  private readonly logic: Logic;
  private readonly host: HappeningsHost;
  private readonly rng: () => number;
  private readonly gap: number;
  private readonly range: number;
  private readonly repeatGap: number;
  private readonly ids: string[];
  private readonly ran = new Map<string, number>();
  private readonly pick: string[] = [];
  private time = 0;
  private check = 0;

  constructor(logic: Logic, host: HappeningsHost = {}, opts: HappeningsOpts = {}) {
    this.logic = logic;
    this.host = host;
    this.rng = makeRng((opts.seed ?? 5) ^ 0x4a99);
    this.gap = opts.gap ?? 360;
    this.range = opts.range ?? 170;
    this.repeatGap = opts.repeatGap ?? 900;
    this.wait = this.gap * 0.5;
    this.ids = Object.keys(logic.data.happenings);
  }

  /** Where a happening is staged. */
  static place(def: HappeningDef): { x: number; z: number } | null {
    if (def.poi) {
      try {
        const p = getPoi(def.poi);
        return { x: p.x, z: p.z };
      } catch {
        return null;
      }
    }
    if (def.x !== undefined && def.z !== undefined) return { x: def.x, z: def.z };
    return null;
  }

  /** A happening is running now. */
  get running(): boolean {
    for (const id of this.ids) if (this.logic.happeningLeft(this.logic.data.happenings[id].quest) !== undefined) return true;
    return false;
  }

  /** Whether `id` could start now for a rider at (x, z) in `phase` (ignores the global gap). */
  eligible(id: string, phase: TimePhase, x: number, z: number): boolean {
    const L = this.logic;
    const def = L.data.happenings[id];
    if (!def) return false;
    const q = L.data.quests[def.quest];
    if (!q || L.questState(def.quest) !== 'available') return false;
    if (def.phases && !def.phases.includes(phase)) return false;
    // never over the rider's level (a level 2 wolf raid rolled at level 1: V2-PLAN Appendix A1)
    if (q.level > L.level) return false;
    const last = this.ran.get(id);
    if (last !== undefined && this.time - last < this.repeatGap) return false;
    const p = Happenings.place(def);
    if (!p || Math.hypot(p.x - x, p.z - z) > this.range) return false;
    return true;
  }

  update(dt: number, phase: TimePhase, rider: SkyRider): void {
    if (!(dt > 0)) return;
    this.time += dt;
    if (this.wait > 0) this.wait -= dt;
    this.check -= dt;
    if (this.check > 0) return;
    this.check = 2;
    if (this.running) {
      this.wait = Math.max(this.wait, this.gap * 0.5);
      return;
    }
    if (this.wait > 0 || isUnder(rider) || this.host.busy?.() || storyHold(this.logic)) return;
    this.pick.length = 0;
    for (const id of this.ids) if (this.eligible(id, phase, rider.x, rider.z)) this.pick.push(id);
    while (this.pick.length) {
      const k = Math.floor(this.rng() * this.pick.length);
      const id = this.pick[k];
      this.pick[k] = this.pick[this.pick.length - 1];
      this.pick.pop();
      if (this.logic.startHappening(id)) {
        this.ran.set(id, this.time);
        this.last = id;
        this.wait = this.gap;
        this.host.onHappening?.(this.logic.data.happenings[id], id);
        return;
      }
    }
  }
}

// ================================================================ wildlife

/** Ground checks shared by the placement code (and the tests). */
export function dryGround(zone: Zone, x: number, z: number, maxSlope: number, s: SurfaceSample = newSurface()): boolean {
  if (Math.abs(x) > HALF - 8 || Math.abs(z) > HALF - 8) return false;
  if (zone.waterDepthAt(x, z) > 0) return false;
  if (zone.slopeAt(x, z) > maxSlope) return false;
  zone.surfaceAt(x, z, s);
  return s.wet < 0.6 && s.gravel < 0.5;
}

export type BiomeTest = (s: SurfaceSample, h: number, slope: number) => boolean;

/** The biome each kind lives in (spawn placement and tests). */
export const BIOME: Record<'sheep' | 'deer' | 'ibex' | 'marmot' | 'birds', BiomeTest> = {
  sheep: (s) => s.forest < 0.2 && s.rock < 0.2 && s.road < 0.5,
  deer: (s) => s.forest >= 0.2 && s.forest <= 0.8 && s.rock < 0.3,
  ibex: (s, h, slope) => h > 40 && (s.rock >= 0.3 || (s.alpine > 0.3 && slope > 0.45)) && s.snow < 0.7,
  marmot: (s) => s.alpine >= 0.5 && s.rock < 0.2 && s.snow < 0.2 && s.forest < 0.1,
  birds: (s) => s.forest < 0.1 && s.rock < 0.1 && s.snow < 0.05 && s.road < 0.3 && s.pad < 0.3,
};

/** Max slope (radians) each kind may stand on. */
export const MAX_SLOPE = { sheep: 0.45, deer: 0.6, ibex: 1.25, marmot: 0.35, birds: 0.35 } as const;

export interface WildGroup {
  kind: CritterKind;
  /** Biome key. */
  biome: keyof typeof BIOME;
  x: number;
  z: number;
  count: number;
  /** Index of its first animal in critters. */
  first: number;
}

export interface WildlifeOpts {
  seed?: number;
  /** Zone used for placement (default: the baked zone). */
  zone?: Zone;
  /** Critter capacity (default 128). */
  cap?: number;
}

const MAX_THREATS = 48;
const MAX_SCARES = 8;

/**
 * Ambient animals: a Critters sim with groups placed on the real zone (sheep
 * at the corral and beside the kokpar field, deer at forest edges, ibex on the
 * crags and high rock, marmot colonies on the Sky Grasslands).
 *
 * Renderer reads `critters` (n; x, z, yaw, speed, gait 0..4, kind CRITTER,
 * state CRITTER_STATE, fear 0..1; Float32Array/Uint8Array, index < n) and
 * `y` (ground height per animal, refreshed each update). Marmots in state
 * 'hidden' (4) are in their burrows: do not draw them.
 */
export class Wildlife {
  readonly critters: Critters;
  /** Ground height of each animal (index < critters.n). */
  readonly y: Float32Array;
  readonly groups: WildGroup[] = [];
  private readonly host: WildlifeHost;
  private readonly world: AnimalWorld & { wolves: Float32Array; player: { x: number; z: number; speed: number; mounted: boolean; concealed: boolean } };
  private readonly scares = new Float32Array(MAX_SCARES * 4);
  private readonly rm = new Motion();
  private nScares = 0;

  constructor(host: WildlifeHost, opts: WildlifeOpts = {}) {
    this.host = host;
    const seed = opts.seed ?? 11;
    this.critters = new Critters(opts.cap ?? 128, seed);
    this.y = new Float32Array(this.critters.cap);
    this.world = {
      time: 0,
      heightAt: (x, z) => this.host.heightAt(x, z),
      blocked: (x, z) => this.host.blocked(x, z),
      player: { x: 0, z: 0, speed: 0, mounted: false, concealed: false },
      wolves: new Float32Array(MAX_THREATS * 2),
      wolfCount: 0,
      cue: (name, i, x, z) => this.host.cue?.(name, i, x, z),
    };
    this.place(opts.zone ?? getZone(), seed);
    for (let i = 0; i < this.critters.n; i++) this.y[i] = host.heightAt(this.critters.x[i], this.critters.z[i]);
  }

  /** Make animals around (x, z) within r flee (lightning, explosions, a war cry). Lasts ~2.5 s. */
  scare(x: number, z: number, r: number): void {
    let k = this.nScares;
    if (k >= MAX_SCARES) {
      // replace the oldest (least time left)
      k = 0;
      for (let i = 1; i < MAX_SCARES; i++) if (this.scares[i * 4 + 3] < this.scares[k * 4 + 3]) k = i;
    } else this.nScares++;
    this.scares[k * 4] = x;
    this.scares[k * 4 + 1] = z;
    this.scares[k * 4 + 2] = r;
    this.scares[k * 4 + 3] = 2.5;
  }

  /**
   * Step the animals. threats: Encounters.actors (living, visible wolves and
   * leopards within 120 m of the rider make animals flee).
   */
  update(dt: number, time: number, rider: SkyRider, threats: ArrayLike<SkyEnemy> = NO_ENEMIES): void {
    if (!(dt > 0)) return;
    this.rm.step(rider, dt);
    const w = this.world;
    w.time = time;
    const under = isUnder(rider);
    w.player.x = under ? 1e5 : rider.x;
    w.player.z = under ? 1e5 : rider.z;
    w.player.speed = this.rm.speed;
    w.player.mounted = rider.mounted;
    w.player.concealed = rider.concealed ?? false;
    const buf = w.wolves;
    let n = 0;
    for (let i = 0; i < threats.length && n < MAX_THREATS; i++) {
      const a = threats[i];
      if (!a.alive || a.hidden || (a.room ?? '') !== '') continue;
      const t = a.def.archetype;
      if (t !== 'wolf' && t !== 'leopard') continue;
      if (Math.abs(a.x - rider.x) > 120 || Math.abs(a.z - rider.z) > 120) continue;
      buf[n * 2] = a.x;
      buf[n * 2 + 1] = a.z;
      n++;
    }
    // scares: the centre, plus a ring for wide ones (animals notice threats within 18..36 m)
    for (let k = this.nScares - 1; k >= 0; k--) {
      const o = k * 4;
      this.scares[o + 3] -= dt;
      if (this.scares[o + 3] <= 0) {
        this.nScares--;
        for (let j = 0; j < 4; j++) this.scares[o + j] = this.scares[this.nScares * 4 + j];
        continue;
      }
      const sx = this.scares[o];
      const sz = this.scares[o + 1];
      const r = this.scares[o + 2];
      if (n < MAX_THREATS) {
        buf[n * 2] = sx;
        buf[n * 2 + 1] = sz;
        n++;
      }
      if (r > 20) {
        for (let j = 0; j < 4 && n < MAX_THREATS; j++) {
          const a = (j / 4) * TAU;
          buf[n * 2] = sx + Math.sin(a) * r * 0.55;
          buf[n * 2 + 1] = sz + Math.cos(a) * r * 0.55;
          n++;
        }
      }
    }
    w.wolfCount = n;
    this.critters.update(dt, w);
    const c = this.critters;
    for (let i = 0; i < c.n; i++) this.y[i] = this.host.heightAt(c.x[i], c.z[i]);
  }

  // ---------------------------------------------------------------- placement

  private place(zone: Zone, seed: number): void {
    const rng = makeRng(seed ^ 0x77a1);
    const s = newSurface();
    const ok = (biome: keyof typeof BIOME, x: number, z: number): boolean => {
      if (!dryGround(zone, x, z, MAX_SLOPE[biome], s)) return false;
      return BIOME[biome](s, zone.heightAt(x, z), zone.slopeAt(x, z));
    };
    const c = this.critters;
    const group = (kind: CritterKind, biome: keyof typeof BIOME, x: number, z: number, count: number, homeR?: number): void => {
      const first = c.n;
      for (let k = 0; k < count; k++) {
        if (kind === CRITTER.marmot) {
          // each marmot has its own burrow near the colony
          for (let t = 0; t < 12; t++) {
            const a = rng() * TAU;
            const d = 2 + rng() * 6;
            const bx = x + Math.sin(a) * d;
            const bz = z + Math.cos(a) * d;
            if (ok(biome, bx, bz)) {
              c.add(kind, bx, bz);
              break;
            }
          }
        } else c.add(kind, x, z, homeR);
      }
      if (c.n > first) this.groups.push({ kind, biome, x, z, count: c.n - first, first });
    };
    /** First spot passing `biome` on rings around (cx, cz). */
    const near = (biome: keyof typeof BIOME, cx: number, cz: number, r0: number, r1: number): { x: number; z: number } | null => {
      for (let t = 0; t < 160; t++) {
        const a = rng() * TAU;
        const d = r0 + rng() * (r1 - r0);
        const x = cx + Math.sin(a) * d;
        const z = cz + Math.cos(a) * d;
        if (ok(biome, x, z)) return { x, z };
      }
      return null;
    };
    /** Spread picks over the zone grid. */
    const scatter = (biome: keyof typeof BIOME, n: number, spacing: number, keep: (x: number, z: number) => boolean): Array<{ x: number; z: number }> => {
      const cand: Array<{ x: number; z: number }> = [];
      for (let z = -HALF + 12; z <= HALF - 12; z += 8) {
        for (let x = -HALF + 12; x <= HALF - 12; x += 8) {
          const jx = x + (rng() - 0.5) * 6;
          const jz = z + (rng() - 0.5) * 6;
          if (keep(jx, jz) && ok(biome, jx, jz)) cand.push({ x: jx, z: jz });
        }
      }
      const out: Array<{ x: number; z: number }> = [];
      for (let t = 0; t < 400 && out.length < n && cand.length; t++) {
        const p = cand[Math.floor(rng() * cand.length)];
        if (out.every((o) => Math.hypot(o.x - p.x, o.z - p.z) >= spacing)) out.push(p);
      }
      return out;
    };
    const camp = getPoi('camp');
    const awayFromCamp = (x: number, z: number): boolean => Math.hypot(x - camp.x, z - camp.z) > camp.r + 50;

    // sheep: the corral flock and one beside the kokpar field
    const corral = getPoi('corral');
    const cp = ok('sheep', corral.x, corral.z) ? { x: corral.x, z: corral.z } : near('sheep', corral.x, corral.z, 4, 24);
    if (cp) group(CRITTER.sheep, 'sheep', cp.x, cp.z, 18, 9);
    const kok = getPoi('kokpar_field');
    const kp = near('sheep', kok.x, kok.z, kok.r + 8, kok.r + 30);
    if (kp) group(CRITTER.sheep, 'sheep', kp.x, kp.z, 12, 9);

    // deer at the forest edges
    for (const p of scatter('deer', 5, 70, awayFromCamp)) group(CRITTER.deer, 'deer', p.x, p.z, 3, 20);
    // ibex on the crags and high rock (one herd at the Leopard Crags if it has rock)
    const crag = getPoi('leopard_crags');
    const ip = near('ibex', crag.x, crag.z, 0, crag.r + 20);
    const ibexSpots = scatter('ibex', ip ? 3 : 4, 60, (x, z) => !ip || Math.hypot(x - ip.x, z - ip.z) > 60);
    if (ip) ibexSpots.unshift(ip);
    for (const p of ibexSpots) group(CRITTER.ibex, 'ibex', p.x, p.z, 3, 16);
    // marmot colonies on the Sky Grasslands
    const sky = getPoi('sky_grasslands');
    const cols: Array<{ x: number; z: number }> = [];
    for (let t = 0; t < 30 && cols.length < 3; t++) {
      const p = near('marmot', sky.x, sky.z, 0, sky.r - 10);
      if (p && cols.every((o) => Math.hypot(o.x - p.x, o.z - p.z) > 30)) cols.push(p);
    }
    for (const p of cols) group(CRITTER.marmot, 'marmot', p.x, p.z, 4);
  }
}

// ================================================================ birds

export const BIRDS = {
  /** Sitting birds flush when the rider is this close. */
  flushR: 9,
  /** Seconds in the air before they look for a new place to settle. */
  settle: 15,
  speed: 11,
  /** Birds per flock. */
  min: 12,
  max: 20,
} as const;

/** Bird / flock states: 0 sitting, 1 flying, 2 landing. */
export const BIRD_STATE = { sit: 0, fly: 1, land: 2 } as const;

export interface BirdsOpts {
  seed?: number;
  /** Number of flocks (default 5). */
  flocks?: number;
  zone?: Zone;
}

/**
 * Small birds that sit in the grass in flocks, burst up and wheel away when
 * the rider comes near (or on scare()), then settle somewhere else.
 * Renderer reads per bird (index < n): x, y, z, yaw, flap (0..1; 0 sitting or
 * gliding), state (BIRD_STATE), flock (its flock index). Per flock:
 * flockX/flockZ (sitting place or leader), flockState.
 */
export class Birds {
  readonly n: number;
  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly z: Float32Array;
  readonly yaw: Float32Array;
  readonly flap: Float32Array;
  readonly state: Uint8Array;
  readonly flock: Uint8Array;
  readonly nFlocks: number;
  readonly flockX: Float32Array;
  readonly flockZ: Float32Array;
  readonly flockState: Uint8Array;

  private readonly host: BirdsHost;
  private readonly zone: Zone;
  private readonly rng: () => number;
  private readonly surf = newSurface();
  private readonly vx: Float32Array;
  private readonly vy: Float32Array;
  private readonly vz: Float32Array;
  private readonly ox: Float32Array;
  private readonly oy: Float32Array;
  private readonly oz: Float32Array;
  private readonly sx: Float32Array;
  private readonly sz: Float32Array;
  private readonly idle: Float32Array;
  private readonly start: Int32Array;
  private readonly count: Int32Array;
  private readonly fT: Float32Array;
  private readonly lx: Float32Array;
  private readonly ly: Float32Array;
  private readonly lz: Float32Array;
  private readonly lyaw: Float32Array;
  private readonly lsp: Float32Array;
  private readonly tx: Float32Array;
  private readonly tz: Float32Array;
  private readonly phase: Float32Array;
  private readonly fleeX: Float32Array;
  private readonly fleeZ: Float32Array;

  constructor(host: BirdsHost, opts: BirdsOpts = {}) {
    this.host = host;
    this.zone = opts.zone ?? getZone();
    this.rng = makeRng((opts.seed ?? 3) ^ 0xb12d);
    const F = this.nFlocks = Math.max(1, Math.min(32, opts.flocks ?? 5));
    const sizes: number[] = [];
    let total = 0;
    for (let f = 0; f < F; f++) {
      const c = BIRDS.min + Math.floor(this.rng() * (BIRDS.max - BIRDS.min + 1));
      sizes.push(c);
      total += c;
    }
    this.n = total;
    const B = (): Float32Array => new Float32Array(total);
    const FL = (): Float32Array => new Float32Array(F);
    this.x = B();
    this.y = B();
    this.z = B();
    this.yaw = B();
    this.flap = B();
    this.vx = B();
    this.vy = B();
    this.vz = B();
    this.ox = B();
    this.oy = B();
    this.oz = B();
    this.sx = B();
    this.sz = B();
    this.idle = B();
    this.state = new Uint8Array(total);
    this.flock = new Uint8Array(total);
    this.flockX = FL();
    this.flockZ = FL();
    this.flockState = new Uint8Array(F);
    this.start = new Int32Array(F);
    this.count = new Int32Array(F);
    this.fT = FL();
    this.lx = FL();
    this.ly = FL();
    this.lz = FL();
    this.lyaw = FL();
    this.lsp = FL();
    this.tx = FL();
    this.tz = FL();
    this.phase = FL();
    this.fleeX = FL();
    this.fleeZ = FL();
    let i = 0;
    for (let f = 0; f < F; f++) {
      this.start[f] = i;
      this.count[f] = sizes[f];
      this.phase[f] = this.rng() * TAU;
      const p = this.spot(0, 0, 0, HALF * 1.4, 0, 0, 60, f);
      this.flockX[f] = p.x;
      this.flockZ[f] = p.z;
      for (let k = 0; k < sizes[f]; k++, i++) {
        this.flock[i] = f;
        const a = this.rng() * TAU;
        const d = Math.sqrt(this.rng()) * 3.5;
        this.sx[i] = Math.sin(a) * d;
        this.sz[i] = Math.cos(a) * d;
        this.ox[i] = (this.rng() - 0.5) * 2;
        this.oy[i] = (this.rng() - 0.5) * 1.2;
        this.oz[i] = (this.rng() - 0.5) * 2;
        this.idle[i] = this.rng() * 4;
        this.sit(i, p.x, p.z);
        this.yaw[i] = this.rng() * TAU - Math.PI;
      }
    }
  }

  /** Flush sitting flocks within r (+ their spread) of (x, z); flying ones keep flying longer. */
  scare(x: number, z: number, r: number): void {
    for (let f = 0; f < this.nFlocks; f++) {
      const st = this.flockState[f];
      if (st === BIRD_STATE.sit) {
        if (Math.hypot(this.flockX[f] - x, this.flockZ[f] - z) <= r + 4) this.burst(f, x, z);
      } else if (Math.hypot(this.lx[f] - x, this.lz[f] - z) <= r + 10) {
        this.flockState[f] = BIRD_STATE.fly;
        this.fT[f] = 0;
      }
    }
  }

  update(dt: number, time: number, rider: SkyRider): void {
    if (!(dt > 0)) return;
    if (dt > MAX_STEP) dt = MAX_STEP;
    const under = isUnder(rider);
    for (let f = 0; f < this.nFlocks; f++) {
      const st = this.flockState[f];
      this.fT[f] += dt;
      if (st === BIRD_STATE.sit) {
        if (!under && this.riderNear(f, rider)) this.burst(f, rider.x, rider.z);
        else this.stepSitting(f, dt);
        continue;
      }
      this.stepLeader(f, dt, time, rider);
      this.stepFlying(f, dt, time);
    }
  }

  // ---------------------------------------------------------------- internals

  private ground(x: number, z: number): number {
    return this.host.heightAt(x, z);
  }

  private sit(i: number, cx: number, cz: number): void {
    this.x[i] = cx + this.sx[i];
    this.z[i] = cz + this.sz[i];
    this.y[i] = this.ground(this.x[i], this.z[i]);
    this.vx[i] = this.vy[i] = this.vz[i] = 0;
    this.flap[i] = 0;
    this.state[i] = BIRD_STATE.sit;
  }

  private okSpot(x: number, z: number): boolean {
    if (Math.abs(x) > HALF - 20 || Math.abs(z) > HALF - 20) return false;
    const s = this.surf;
    if (!dryGround(this.zone, x, z, MAX_SLOPE.birds, s)) return false;
    return BIOME.birds(s, 0, 0);
  }

  /** A grass spot r0..r1 from (cx, cz), at least `away` from (ax, az) and other flocks. */
  private spot(cx: number, cz: number, r0: number, r1: number, ax: number, az: number, away: number, self: number): { x: number; z: number } {
    for (let t = 0; t < 200; t++) {
      const a = this.rng() * TAU;
      const d = r0 + this.rng() * (r1 - r0);
      const x = cx + Math.sin(a) * d;
      const z = cz + Math.cos(a) * d;
      if (Math.hypot(x - ax, z - az) < away && t < 150) continue;
      let crowd = false;
      for (let g = 0; g < self && !crowd; g++) if (Math.hypot(this.flockX[g] - x, this.flockZ[g] - z) < 30) crowd = true;
      if (crowd && t < 150) continue;
      if (this.okSpot(x, z)) return { x, z };
    }
    return { x: cx, z: cz };
  }

  private riderNear(f: number, r: SkyRider): boolean {
    const dx = this.flockX[f] - r.x;
    const dz = this.flockZ[f] - r.z;
    if (dx * dx + dz * dz > (BIRDS.flushR + 5) ** 2) return false;
    const R2 = BIRDS.flushR * BIRDS.flushR;
    const a = this.start[f];
    const b = a + this.count[f];
    for (let i = a; i < b; i++) {
      const ex = this.x[i] - r.x;
      const ez = this.z[i] - r.z;
      if (ex * ex + ez * ez <= R2) return true;
    }
    return false;
  }

  private stepSitting(f: number, dt: number): void {
    const a = this.start[f];
    const b = a + this.count[f];
    for (let i = a; i < b; i++) {
      this.idle[i] -= dt;
      if (this.idle[i] <= 0) {
        // a peck and a turn
        this.idle[i] = 1.5 + this.rng() * 4;
        this.yaw[i] = wrapAngle(this.yaw[i] + (this.rng() - 0.5) * 2.4);
      }
      this.flap[i] = damp(this.flap[i], 0, 8, dt);
    }
  }

  private burst(f: number, fromX: number, fromZ: number): void {
    this.flockState[f] = BIRD_STATE.fly;
    this.fT[f] = 0;
    this.fleeX[f] = fromX;
    this.fleeZ[f] = fromZ;
    const cx = this.flockX[f];
    const cz = this.flockZ[f];
    let ax = cx - fromX;
    let az = cz - fromZ;
    const al = Math.hypot(ax, az);
    if (al < 1e-3) {
      ax = 1;
      az = 0;
    } else {
      ax /= al;
      az /= al;
    }
    this.lx[f] = cx;
    this.lz[f] = cz;
    this.ly[f] = this.ground(cx, cz) + 1.5;
    this.lyaw[f] = Math.atan2(ax, az);
    this.lsp[f] = 4;
    const a = this.start[f];
    const b = a + this.count[f];
    for (let i = a; i < b; i++) {
      this.state[i] = BIRD_STATE.fly;
      const out = 2 + this.rng() * 3;
      this.vx[i] = ax * out + (this.rng() - 0.5) * 3;
      this.vz[i] = az * out + (this.rng() - 0.5) * 3;
      this.vy[i] = 4 + this.rng() * 3;
      this.flap[i] = 1;
    }
    this.host.onBurst?.(f, cx, cz);
  }

  private stepLeader(f: number, dt: number, time: number, rider: SkyRider): void {
    const st = this.flockState[f];
    let x = this.lx[f];
    let z = this.lz[f];
    let yaw = this.lyaw[f];
    let sp = this.lsp[f];
    let ty: number;
    if (st === BIRD_STATE.fly) {
      // wheel about, keep inside the zone
      let turn = 0.9 * Math.sin(time * 0.7 + this.phase[f]);
      if (Math.abs(x) > HALF - 40 || Math.abs(z) > HALF - 40) {
        turn = clamp(angleDelta(yaw, Math.atan2(-x, -z)) * 1.5, -1.4, 1.4);
      }
      yaw = wrapAngle(yaw + turn * dt);
      sp = damp(sp, BIRDS.speed, 1.5, dt);
      ty = this.ground(x, z) + 10 + 3 * Math.sin(time * 0.5 + this.phase[f]);
      if (this.fT[f] >= BIRDS.settle) {
        const p = this.spot(x, z, 40, 120, rider.x, rider.z, 35, -1);
        this.tx[f] = p.x;
        this.tz[f] = p.z;
        this.flockState[f] = BIRD_STATE.land;
        this.fT[f] = 0;
      }
    } else {
      const dx = this.tx[f] - x;
      const dz = this.tz[f] - z;
      const d = Math.hypot(dx, dz);
      yaw = wrapAngle(yaw + clamp(angleDelta(yaw, Math.atan2(dx, dz)) * 2, -1.6, 1.6) * dt);
      sp = damp(sp, Math.min(BIRDS.speed, d * 0.6 + 1), 2, dt);
      ty = this.ground(x, z) + Math.min(10, d * 0.2);
      if (d < 2) {
        x = this.tx[f];
        z = this.tz[f];
        sp = 0;
      }
    }
    x += Math.sin(yaw) * sp * dt;
    z += Math.cos(yaw) * sp * dt;
    let y = this.ly[f];
    y += clamp(ty - y, -4 * dt, 5 * dt);
    this.lx[f] = x;
    this.ly[f] = y;
    this.lz[f] = z;
    this.lyaw[f] = yaw;
    this.lsp[f] = sp;
    this.flockX[f] = x;
    this.flockZ[f] = z;
  }

  private stepFlying(f: number, dt: number, time: number): void {
    const st = this.flockState[f];
    const a = this.start[f];
    const b = a + this.count[f];
    const lvx = Math.sin(this.lyaw[f]) * this.lsp[f];
    const lvz = Math.cos(this.lyaw[f]) * this.lsp[f];
    const near = st === BIRD_STATE.land && Math.hypot(this.tx[f] - this.lx[f], this.tz[f] - this.lz[f]) < 6;
    let sitting = 0;
    const acc = 30 * dt;
    for (let i = a; i < b; i++) {
      if (this.state[i] === BIRD_STATE.sit) {
        sitting++;
        this.stepSittingBird(i, dt);
        continue;
      }
      let gx: number;
      let gy: number;
      let gz: number;
      let dvx: number;
      let dvy: number;
      let dvz: number;
      if (near) {
        // drop to its own spot round the landing place
        this.state[i] = BIRD_STATE.land;
        gx = this.tx[f] + this.sx[i];
        gz = this.tz[f] + this.sz[i];
        gy = this.ground(gx, gz);
        const ex = gx - this.x[i];
        const ey = gy - this.y[i];
        const ez = gz - this.z[i];
        const d = Math.hypot(ex, ey, ez);
        const v = Math.min(9, d * 2.2 + 0.5);
        dvx = d > 1e-4 ? (ex / d) * v : 0;
        dvy = d > 1e-4 ? (ey / d) * v : 0;
        dvz = d > 1e-4 ? (ez / d) * v : 0;
        if (d < 0.25) {
          this.x[i] = gx;
          this.y[i] = gy;
          this.z[i] = gz;
          this.vx[i] = this.vy[i] = this.vz[i] = 0;
          this.state[i] = BIRD_STATE.sit;
          this.flap[i] = 0;
          this.idle[i] = 1 + this.rng() * 3;
          sitting++;
          continue;
        }
      } else {
        const spread = 3;
        gx = this.lx[f] + this.ox[i] * spread;
        gy = this.ly[f] + this.oy[i] * spread;
        gz = this.lz[f] + this.oz[i] * spread;
        dvx = lvx + (gx - this.x[i]) * 1.2;
        dvy = (gy - this.y[i]) * 1.2;
        dvz = lvz + (gz - this.z[i]) * 1.2;
      }
      this.vx[i] += clamp(dvx - this.vx[i], -acc, acc);
      this.vy[i] += clamp(dvy - this.vy[i], -acc, acc);
      this.vz[i] += clamp(dvz - this.vz[i], -acc, acc);
      this.x[i] += this.vx[i] * dt;
      this.y[i] += this.vy[i] * dt;
      this.z[i] += this.vz[i] * dt;
      const g = this.ground(this.x[i], this.z[i]);
      if (this.y[i] < g + 0.1) {
        this.y[i] = g + 0.1;
        if (this.vy[i] < 0) this.vy[i] = 0;
      }
      const hv = Math.hypot(this.vx[i], this.vz[i]);
      if (hv > 0.3) this.yaw[i] = Math.atan2(this.vx[i], this.vz[i]);
      // flap on climbs and on the landing, bounding flight in between
      let fl = this.vy[i] > 0.8 || this.state[i] === BIRD_STATE.land ? 1 : Math.sin(time * 1.6 + i * 0.7) > -0.2 ? 0.75 : 0.05;
      if (this.fT[f] < 1.2 && st === BIRD_STATE.fly) fl = 1;
      this.flap[i] = damp(this.flap[i], fl, 10, dt);
    }
    if (st === BIRD_STATE.land && sitting === this.count[f]) {
      this.flockState[f] = BIRD_STATE.sit;
      this.flockX[f] = this.tx[f];
      this.flockZ[f] = this.tz[f];
      this.fT[f] = 0;
    }
  }

  private stepSittingBird(i: number, dt: number): void {
    this.idle[i] -= dt;
    if (this.idle[i] <= 0) {
      this.idle[i] = 1.5 + this.rng() * 4;
      this.yaw[i] = wrapAngle(this.yaw[i] + (this.rng() - 0.5) * 2.4);
    }
    this.flap[i] = damp(this.flap[i], 0, 8, dt);
  }
}
