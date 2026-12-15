// The combat director: the host of the enemy simulation. Turns what the
// simulation decides into what the player sees, hears and feels, and turns
// what the player does (swings, shots) into questions for the simulation.

import * as THREE from 'three';
import type { Engine } from '../core/engine.ts';
import { levelTone } from '../game/progression.ts';
import type { CameraRig } from '../core/camera.ts';
import type { Input } from '../core/input.ts';
import { GROUP, type Physics } from '../core/physics.ts';
import { clamp, lerp } from '../core/math.ts';
import type { World } from '../world/world.ts';
import type { Player, MeleeSwing } from '../actors/player.ts';
import type { AudioEngine, SfxId } from '../audio/audio.ts';
import type { Bus, HitInfo, TimePhase, WeaponClass } from '../game/contract.ts';
import type { Logic, LootRoll } from '../game/logic.ts';
import type { Actor, StrikeSpec } from '../game/ai/types.ts';
import { Fx } from '../gfx/fx.ts';
import { Floaters, type PlateInfo } from '../ui/floaters.ts';
import { ActorViews } from './actorviews.ts';
import { FairFirst, type Lens } from './fair.ts';
import { Guards } from './guards.ts';
import { warn, type TwinSink } from './corner-sound.ts';
import { ShotViews } from './shotviews.ts';
import { VOICE, hitLayer, hitSound, strikeSound } from './opening-sound.ts';
import { cueSound } from './act-sound.ts';
import { AIM_HOLD, REINS, Reins, STILL, aimSlow, looseShot, onStill, type Shot } from './bow.ts';
import { MISS, THROW, bearing, bowlWolves, javelinForce, joust, namedGroups, passForce, passWeapon, saddle, saddleFoe, saddlePower, saddleRank, strikeSide, thrownBy } from './pass.ts';
import { DATA } from '../game/data/index.ts';
import { WALL, stoneAhead } from './stones.ts';
import { FIGHT_BODY, HIT_STOP, hitStopFor } from '../game/fight-body.ts';
import { Encounters } from './encounters.ts';
import { blockedAt, floorAt } from './dungeon-plan.ts';
import { BUTTS, LANE_MARKS } from './placements.ts';

/** Butts and lane marks keep the fight's men and horses off them (clip QA B): ground within this of one is shut. */
const MARK_CLEAR = 1.3;
const MARKS = [...BUTTS, ...LANE_MARKS];
/** A beast of the fight (warnBody hides its warnings): a wolf, a leopard, a boar, a hound of the Forty. */
const beast = (a: Actor | null | undefined): boolean => !!a && (a.def.archetype === 'wolf' || a.def.archetype === 'leopard' || a.def.archetype === 'boar');
/** s the foe the camera keeps in the picture on foot is held before a nearer one takes its place (markFoe) */
const FOE_KEEP = 2.5;
import type { ActorHit, EncounterHost, LiveTelegraph, PlayerHit, Projectile } from './encounter-types.ts';

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _hold = { x: 0, y: 0, z: 0 };
/** A skill's shot (see Combat.skillShot). */
export interface SkillShot {
  /** Damage multiplier on weapon damage. */
  power: number;
  /** Sideways fan angle, radians. */
  yaw?: number;
  speed?: number;
  force?: number;
  /** Extra enemies it passes through. */
  pierce?: number;
  /** Blast radius where it lands. */
  blast?: number;
}

/** A skill's blow (see Combat.skillMelee). */
export interface SkillBlow {
  cls: WeaponClass;
  power: number;
  range: number;
  arc: number;
  force: number;
  look: 'ring' | 'arc' | 'line' | 'slam' | 'dash' | 'cry';
  /** Mirror the cut. */
  flip?: boolean;
  /** Where a dash began. */
  fx?: number;
  fz?: number;
}

const _aim = { x: 0, y: 0, z: 0 };

export class Combat implements EncounterHost {
  readonly fx: Fx;
  readonly views: ActorViews;
  readonly shots: ShotViews;
  readonly floaters: Floaters;
  readonly enc: Encounters;
  private readonly bus: Bus;
  private readonly logic: Logic;
  /** Seconds of hit-stop requested this frame (the game applies it). */
  hitStop = 0;
  /** Seconds of slow motion left (boss kills). */
  slowMo = 0;
  /** Multiplier on the player's blows and shots (the war cry). */
  powerMul = 1;
  /** For the HUD: a hit marker to flash on the crosshair. */
  onMarker: ((kind: 'hit' | 'crit' | 'head' | 'kill') => void) | null = null;
  onPlayerHurt: ((amount: number, fromX: number, fromZ: number) => void) | null = null;
  onPlayerDeath: (() => void) | null = null;
  /** Seconds since the player last dealt or took damage. */
  calm = 99;
  /**
   * A talk card or the title is up (set by the game each frame): no foe engages him and no blow lands, so a fight
   * never starts under a card (Gate 4, act3-foot: Qaisar struck under a villager's card and under the title).
   */
  carded = false;
  /** A minigame owns the rider (set by the game each frame): enemies do not engage. */
  away = false;
  /** The foe the camera keeps on foot, and how long it has been the one (markFoe). */
  private foeKept: Actor | null = null;
  private foeT = 0;

  private engine: Engine;
  private world: World;
  private player: Player;
  private rig: CameraRig;
  private audio: AudioEngine;
  private input: Input;
  private plates: PlateInfo[] = [];
  private platePool: PlateInfo[] = [];
  private touched = new Map<number, number>();
  private trampled = new Map<number, number>();
  /** when the horse last stood checked at a stone, and when his forefeet come down from a rear at one (stoneWall) */
  private stoneT = -9;
  private rearDown = 0;
  private time = 0;
  private stormCloud = 0;
  private stormMist = 0;
  private stormGlow = 0;
  private stormFork = 1;

  private physics: Physics;

  constructor(engine: Engine, world: World, physics: Physics, player: Player, rig: CameraRig, audio: AudioEngine, logic: Logic, bus: Bus, input: Input, ui: HTMLElement) {
    this.engine = engine;
    this.world = world;
    this.physics = physics;
    this.player = player;
    this.rig = rig;
    this.audio = audio;
    this.input = input;
    this.bus = bus;
    this.logic = logic;
    this.fx = new Fx(engine.quality.grassRange > 60 ? engine.quality.fx : 1280);
    engine.scene.add(this.fx.group);
    this.views = new ActorViews(engine, (x, z) => world.ground(x, z));
    this.shots = new ShotViews(engine, this.fx);
    this.floaters = new Floaters(ui);
    this.enc = new Encounters(logic, bus, physics, this);

    // a rider of the Host laid over his saddle leaves his mist there (7.2)
    this.views.onLaid = (_a, x, y, z) => this.fx.laid(x, y, z);
    this.views.onStep = (a, x, y, z, weight) => {
      const d = Math.hypot(x - player.pos.x, z - player.pos.z);
      if (weight >= 2) {
        audio.play('giant_step', { x, y, z, vol: 1 });
        this.fx.shock(x, y, z, 5, 0.8, 0.9, 1.1);
        this.fx.dust(x, y, z, 3, 0.55, 0.52, 0.48, 1.5);
        rig.shake(clamp(0.6 - d / 90, 0, 0.5));
      } else if (d < 60) {
        audio.play('hoof_grass', { x, y, z, vol: 0.35 + weight * 0.45 });
        if (Math.random() < 0.4) this.fx.dust(x, y, z, 0.4);
      }
      void a;
    };

    player.onMelee = (s) => this.playerMelee(s);
    const shoot = player.onShoot;
    player.onShoot = (cls, power) => {
      shoot?.(cls, power);
      this.playerShoot(cls, power);
    };

    bus.on('xp:gain', (e) => {
      const p = player.pos;
      // (not in the saddle: the ride's middle third is clear, and the feed at the top says it, Gate 4 B21)
      if (!player.mounted) this.floaters.gain(e.amount, 'XP', p.x, p.y + 2.3, p.z, 'xp');
    });
    bus.on('level:up', () => {
      const p = player.pos;
      this.fx.fountain(p.x, p.y, p.z);
      audio.stinger('level_up');
      engine.fx.flash.setRGB(0.5, 0.4, 0.15);
    });
  }

  // ---------------------------------------------------------------- per frame

  update(dt: number, time: number, phase: TimePhase): void {
    this.time = time;
    this.calm += dt;
    const p = this.player;
    const s = this.enc.player;
    s.x = p.pos.x;
    s.y = p.pos.y;
    s.z = p.pos.z;
    s.vx = p.vel.x;
    s.vz = p.vel.z;
    s.yaw = p.yaw;
    s.speed = p.speed;
    s.alive = p.alive;
    s.mounted = p.mounted;
    s.concealed = p.concealed;
    s.away = this.away || this.carded;
    // (the saddle's assist, pass.ts SADDLE: a wolf ridden over at a canter or more is bowled over)
    if (p.mounted && p.alive && !s.away) {
      bowlWolves(this.enc, { x: p.pos.x, y: p.pos.y, z: p.pos.z, yaw: p.yaw, speed: p.speed, mounted: p.mounted }, time, (yaw, range) => ({
        x: p.pos.x, y: p.pos.y, z: p.pos.z, yaw, range, arc: 0.4, max: 1, force: 1,
        hit: { weaponClass: p.meleeClass, power: this.powerMul, mounted: true, gallop: 1 },
      }));
    }
    s.room = p.room;
    s.radius = p.mounted ? 0.62 : 0.32;
    s.height = p.mounted ? 2.5 : 1.76;
    s.untouchable = p.iframes > 0 || p.frozen || !p.alive || this.carded;
    s.blocking = p.blocking;
    this.enc.update(dt, time, phase);
    // the stance's guard (order 3.4): Falcon's parry is in hitPlayer; the steps and the set spear here
    this.guards.update(time, p, this.input.hit('block'), this.enc, this.powerMul);
    if (p.mounted && p.alive && p.speed > 9.5) this.trample();
    // stone is a wall to ride outside of (order 6.7, stones.ts): a balbal awake square ahead checks him
    if (p.mounted && p.alive && p.steed) this.stoneWall(dt);
    this.sinceAloft = p.mounted && p.steed?.stride.aloft ? 0 : this.sinceAloft + dt;
    this.holdAim();
    // the reins dropped: at a canter or more, the bow up, the stick let go (order 4.5, bow.ts); from the lesson on
    // he holds his pace and line so (player.reinsFree)
    const st = p.steed;
    p.reinsFree = this.logic.hasFlag('lesson:reins');
    const free = p.mounted && p.alive && !!st && Math.abs(st.speed) >= REINS.speed && p.hand === 'ranged' && Math.abs(this.input.moveX) < 0.05 && this.input.moveY < 0.15;
    if (this.reins.update(dt, free, st ? st.yaw : 0)) this.bus.emit('reins:held', {});
    // a wolf's stare is on him (Gate 4, B6): on his middle, so its muzzle is level at a rider on foot
    this.views.prey.x = p.pos.x;
    this.views.prey.y = p.pos.y + (p.mounted ? 1.9 : 0.9);
    this.views.prey.z = p.pos.z;
    this.views.update(dt);
    this.markFoe(dt);
    this.fairFirst(dt);
  }

  /** The stance he stands in, and its guard (order 3.4, V2-BUILD 7.5): the game sets `guards.stance`. */
  readonly guards = new Guards();

  /** Where a warning's seen twin goes up (the game's src/ui/twins.ts; none in a test). */
  twins: TwinSink | null = null;
  /**
   * `?warn=body` (a review of the beasts' tells, Gate 4 B6): a beast's warnings on the screen are not drawn, neither
   * its badge (its seen twin) nor its ground arc or charge lane, so only its body can say what it is about to do. Its
   * sounds, the rider's own HUD and every other foe's warnings are as in play. False in play.
   */
  warnBody = false;
  private readonly telsShown: LiveTelegraph[] = [];
  private readonly fair = new FairFirst();
  private readonly lensV = new THREE.Vector3();
  private readonly lensF = new THREE.Vector3();
  private readonly lensOut: [number, number, number] = [0, 0, 0];
  private readonly lensOf: Lens = {
    at: (x, y, z) => {
      const cam = this.engine.camera, v = this.lensV.set(x, y, z).sub(cam.position);
      if (cam.getWorldDirection(this.lensF).dot(v) <= 0) return null;
      const o = this.lensOut;
      o[2] = v.length();
      v.add(cam.position).project(cam);
      o[0] = (v.x + 1) / 2;
      o[1] = (1 - v.y) / 2;
      return o;
    },
    rider: [0, 0, 0, 0],
    riderD: 0,
    upright: false,
  };

  /** The picture as fair.ts reads it (Gate 4, B6): where the rider's body covers it, from his feet to his head. */
  private lens(): Lens {
    const L = this.lensOf, p = this.player.pos, cam = this.engine.camera;
    let u0 = 1, v0 = 1, u1 = 0, v1 = 0;
    // (his feet and the top of his head, a shoulder's breadth either side as the lens sees him)
    for (const dy of [0, this.player.mounted ? 2.6 : 1.8]) {
      for (const s of [-0.34, 0.34]) {
        const at = L.at(p.x + Math.cos(this.rig.yaw) * s, p.y + dy, p.z - Math.sin(this.rig.yaw) * s);
        if (!at) continue;
        u0 = Math.min(u0, at[0]); u1 = Math.max(u1, at[0]);
        v0 = Math.min(v0, at[1]); v1 = Math.max(v1, at[1]);
      }
    }
    L.rider[0] = u0; L.rider[1] = v0; L.rider[2] = u1; L.rider[3] = v1;
    L.riderD = cam.position.distanceTo(p);
    L.upright = cam.aspect < 0.8;
    return L;
  }

  /** Fair first (order 4.9): the grass parts where a beast moves, and a blow begun off the picture is heard first. */
  private fairFirst(dt: number): void {
    const p = this.player;
    const cam = this.engine.camera;
    const halfW = Math.atan(Math.tan((cam.fov * Math.PI) / 360) * cam.aspect);
    const f = this.fair;
    f.update(dt, this.enc.actors, { x: p.pos.x, z: p.pos.z, room: p.room }, this.rig.yaw, halfW, this.lens());
    if (p.room === '') {
      for (const [x, z, w, dx, dz, k] of f.parting.prints) this.world.press(x, z, w, dx, dz, k);
      for (const [x, y, z, w] of f.parting.pushes) this.world.push(x, y, z, w, true);
    }
    for (const h of f.heard) {
      const a = h.a;
      // what an attack begun out of the picture sounds like, by kind (order 4.9; opening-sound.ts)
      const sfx = VOICE[a.def.archetype]?.heard ?? 'cloth';
      if (this.twins && !(this.warnBody && beast(a))) warn(this.audio, this.twins, h.kind, sfx, a.x, a.y + 0.8, a.z, { vol: 1 });
      else this.audio.play(sfx, { x: a.x, y: a.y + 0.8, z: a.z, vol: 1 });
    }
  }

  /**
   * What he is fighting, for the camera on foot (order 3.3): the nearest enemy that has turned on him, within 16 m
   * and in his room, the one whose turn it is first. None in the saddle.
   */
  private markFoe(dt: number): void {
    const p = this.player;
    const tg = p.camera();
    const foe = (tg.foe ??= { x: 0, y: 0, z: 0, r: 0 });
    foe.r = 0;
    if (p.mounted || !p.alive) {
      this.foeKept = null;
      return;
    }
    let best: Actor | null = null;
    let bd = 16;
    let kept = Infinity;
    for (const a of this.enc.actors) {
      if (!a.alive || a.hidden || !a.aggro || a.room !== p.room) continue;
      // the one winding up or striking counts as nearer than he is
      const d = Math.hypot(a.x - p.pos.x, a.z - p.pos.z) * (a.attack !== '' && a.pose !== 'recover' ? 0.6 : 1);
      if (a === this.foeKept) kept = d;
      if (d < bd) {
        bd = d;
        best = a;
      }
    }
    // the one he fights is kept a while: a pack circling him hands the nearest round every second, and the camera
    // swung to each in turn (Gate 4, ctl-2); another takes its place once it is gone, far, or held FOE_KEEP s and
    // the other is plainly nearer
    this.foeT += dt;
    if (this.foeKept && kept < 16 && best !== this.foeKept && (this.foeT < FOE_KEEP || bd > kept * 0.6)) best = this.foeKept;
    if (best !== this.foeKept) {
      this.foeKept = best;
      this.foeT = 0;
    }
    if (!best) return;
    foe.x = best.x;
    foe.y = best.y;
    foe.z = best.z;
    foe.r = 0.6;
  }

  /**
   * A horse at the gallop rides down what stands in its way: a knock and a
   * bite of health for anything on foot and smaller than the horse. Each foe
   * is ridden down at most once every couple of seconds.
   */
  private trample(): void {
    const p = this.player;
    const sx = Math.sin(p.yaw);
    const sz = Math.cos(p.yaw);
    for (const a of this.enc.actors) {
      if (!a.alive || a.hidden || a.mounted || a.room !== p.room || a.def.tier === 'boss' || a.def.scale > 1.5) continue;
      // a stone is not ridden down: it is a wall (stoneWall)
      if (a.def.archetype === 'stone') continue;
      const dx = a.x - p.pos.x;
      const dz = a.z - p.pos.z;
      const fwd = dx * sx + dz * sz;
      if (fwd < -0.3 || fwd > 2.1) continue;
      const side = Math.abs(dx * sz - dz * sx);
      if (side > 1.05 || Math.abs(a.y - p.pos.y) > 2) continue;
      const last = this.trampled.get(a.id);
      if (last !== undefined && this.time - last < 2.2) continue;
      this.trampled.set(a.id, this.time);
      const gallop = clamp((p.speed - 9.5) / 5.3, 0, 1);
      const elite = a.def.tier === 'elite';
      const h = this.enc.damage(a, (6 + a.maxHp * (elite ? 0.06 : 0.13)) * (0.7 + gallop * 0.5), 'trample', p.pos.x, p.pos.z, elite ? 0.5 : 1);
      if (h.amount <= 0) continue;
      this.fx.dust(a.x, a.y, a.z, 2.2);
      this.audio.play('land_heavy', { x: a.x, y: a.y, z: a.z, vol: 0.8, pitch: 1.2 });
      this.hitStop = Math.max(this.hitStop, HIT_STOP.light);
      this.rig.shake(0.28);
    }
    if (this.trampled.size > 64) this.trampled.clear();
  }

  /**
   * A balbal awake is a wall that walks (order 6.7, stones.ts): square ahead of the horse and close, he checks and
   * holds as at a brink, and at a canter or more he rears and the rider is shaken. The pass goes by its side.
   */
  private stoneWall(dt: number): void {
    const p = this.player;
    const st = p.steed!;
    // (his forefeet come down from the rear: the ground jumps under them)
    if (this.rearDown > 0 && this.time >= this.rearDown) {
      this.rearDown = 0;
      this.foreDust(0.45, 0.9);
    }
    for (const a of this.enc.actors) {
      if (!a.alive || a.hidden || a.def.archetype !== 'stone' || a.pose === 'sleep' || a.room !== p.room) continue;
      if (!stoneAhead(p.yaw, st.speed, a.x - p.pos.x, a.z - p.pos.z)) continue;
      // the check as seen, once a check: his forefeet dig in and throw the ground at the stone's foot, and the
      // stone does not give: grit sifts down its face
      const fast = Math.abs(st.speed);
      if (this.time - this.stoneT > 0.6 && fast > 1.2) {
        this.foreDust(clamp((fast - 1.2) / 7, 0.12, 1), 1.25);
        this.fx.sift(a.x, a.y + 1.55, a.z, 0.34);
      }
      this.stoneT = this.time;
      if (fast > WALL.rear && (this.trampled.get(-a.id - 1) ?? -9) < this.time - 2) {
        this.trampled.set(-a.id - 1, this.time);
        st.rearT = 0.7;
        this.rearDown = this.time + 0.72;
        this.audio.play('hit_stone', { x: a.x, y: a.y + 1, z: a.z, vol: 0.9 });
        this.rig.shake(0.35);
        this.hitStop = Math.max(this.hitStop, HIT_STOP.light);
      }
      st.speed *= Math.exp(-dt * 14);
      return;
    }
  }

  /** Ground thrown from under the horse's forefeet, `ahead` m before the rider, and the grass there torn forward. */
  private foreDust(hard: number, ahead: number): void {
    const p = this.player, fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
    for (const s of [-1, 1]) {
      const x = p.pos.x + fx * ahead + fz * s * 0.2, z = p.pos.z + fz * ahead - fx * s * 0.2;
      const surf = this.world.surface(x, z);
      this.fx.check(x, this.world.zone.heightAt(x, z), z, fx, fz, hard, surf.road + surf.gravel + surf.rock + surf.pad > 0.5 ? 0.12 : 0.6);
      this.world.press(x + fx * 0.3, z + fz * 0.3, 0.4, fx, fz, 0.6 + hard * 0.4);
    }
  }

  /** The ground warnings less the beasts' (warnBody). */
  private telsOfMen(): LiveTelegraph[] {
    const out = this.telsShown;
    out.length = 0;
    for (const t of this.enc.telegraphs) if (!beast(t.actor)) out.push(t);
    return out;
  }

  /** After the camera has moved: everything drawn relative to it. */
  present(dt: number, rawDt: number): void {
    const cam = this.engine.camera;
    this.shots.update(dt, this.enc.projectiles, cam.position);
    this.fx.telegraphs(this.warnBody ? this.telsOfMen() : this.enc.telegraphs, this.player.room ? this.player.pos.y : undefined);
    // the Storm Walker carries his weather: thunderheads boil round his head and shoulders, light walks inside them, mist pours off his feet
    for (const a of this.enc.actors) {
      if (!a.alive || a.hidden || a.def.archetype !== 'giant') continue;
      const P = this.fx.particles;
      const top = this.views.top(a) * (a.pose === 'down' ? 0.62 : 1);
      // he is a hill of a man: everything about his weather is sized to him
      const s = top / 9;
      const rnd = Math.random;
      this.stormCloud += dt * 13;
      while (this.stormCloud >= 1) {
        this.stormCloud--;
        const ang = rnd() * 6.283;
        const r = (0.6 + rnd() * 2.2) * s;
        const sp = (0.5 + rnd() * 0.6) * s;
        const k = 0.5 + rnd() * 0.5;
        P.emit(3, a.x + Math.sin(ang) * r, a.y + top * (0.72 + rnd() * 0.34), a.z + Math.cos(ang) * r, Math.cos(ang) * sp + a.vx * 0.7, (0.1 + rnd() * 0.2) * s, -Math.sin(ang) * sp + a.vz * 0.7, 3 + rnd() * 1.6, (1.4 + rnd()) * s, (2.6 + rnd() * 1.4) * s, 0.2 * k, 0.24 * k, 0.36 * k, 0, 0.25);
      }
      this.stormMist += dt * 8;
      while (this.stormMist >= 1) {
        this.stormMist--;
        const ang = rnd() * 6.283;
        const r = (0.5 + rnd() * 1.1) * s;
        P.emit(3, a.x + Math.sin(ang) * r, a.y + 0.4 + rnd() * 0.3 * s, a.z + Math.cos(ang) * r, Math.sin(ang) * 0.5 * s + a.vx * 0.5, 0.3, Math.cos(ang) * 0.5 * s + a.vz * 0.5, 2 + rnd() * 1.2, 0.5 * s, 1.5 * s, 0.46, 0.54, 0.74, 0, 0.7);
      }
      // light inside the cloud: a flicker most of the time, and now and then a fork that runs down him to the grass
      this.stormGlow += dt * (a.phase >= 2 ? 8 : 4.5);
      while (this.stormGlow >= 1) {
        this.stormGlow--;
        const ang = rnd() * 6.283;
        const r = rnd() * 1.8 * s;
        P.emit(5, a.x + Math.sin(ang) * r, a.y + top * (0.76 + rnd() * 0.28), a.z + Math.cos(ang) * r, 0, 0, 0, 0.1 + rnd() * 0.16, 1.2 * s, (2.2 + rnd() * 1.4) * s, 0.8, 1.2, 2.3);
      }
      if ((this.stormFork -= dt) <= 0) {
        this.stormFork = (a.phase >= 3 ? 0.5 : a.phase === 2 ? 0.9 : 1.5) + rnd() * 1.2;
        const ang = rnd() * 6.283;
        let fx = a.x + Math.sin(ang) * 0.9 * s;
        let fz = a.z + Math.cos(ang) * 0.9 * s;
        const n = 26;
        for (let i = 0; i < n; i++) {
          const y = a.y + top * (0.9 - (i / n) * 0.86);
          fx += (rnd() - 0.5) * 0.36 * s;
          fz += (rnd() - 0.5) * 0.36 * s;
          P.emit(1, fx, y, fz, (rnd() - 0.5) * 6, -7 * s, (rnd() - 0.5) * 6, 0.16, 0.11 * s, 0.03 * s, 1.3, 1.6, 2.8);
          if (i % 3 === 0) P.emit(5, fx, y, fz, 0, 0, 0, 0.18, 0.5 * s, 1.1 * s, 0.6, 0.9, 1.9);
        }
      }
    }
    this.fx.update(dt);

    // name plates: whoever is fighting us, or has been hurt lately
    for (const pl of this.plates) this.platePool.push(pl);
    this.plates.length = 0;
    const pp = this.player.pos;
    const onBar = this.enc.boss;
    for (const a of this.enc.actors) {
      // whoever has the big bar at the top of the screen needs no plate of their own
      if (!a.alive || a.hidden || a.def.tier === 'boss' || a === onBar) continue;
      const seen = this.touched.get(a.id);
      const recent = seen !== undefined && this.time - seen < 6;
      if (!a.aggro && !recent) continue;
      const d = Math.hypot(a.x - pp.x, a.z - pp.z);
      if (d > 46) continue;
      const pl = this.platePool.pop() ?? { key: 0, name: '', level: 1, tier: 'normal' as const, frac: 1, x: 0, y: 0, z: 0 };
      pl.key = a.id;
      pl.name = a.def.name;
      pl.level = a.def.level;
      pl.tier = a.def.tier;
      pl.tone = levelTone(a.def.level, this.logic.level);
      pl.frac = a.hp / a.maxHp;
      pl.x = a.x;
      pl.y = a.y + this.views.top(a);
      pl.z = a.z;
      this.plates.push(pl);
    }
    this.floaters.setPlates(this.plates, cam);
    this.floaters.update(rawDt, cam);

    // screen feedback settles on its own
    const f = this.engine.fx;
    f.flash.multiplyScalar(Math.exp(-rawDt * 9));
    f.punch *= Math.exp(-rawDt * 8);
    if (this.slowMo > 0) this.slowMo -= rawDt;
  }

  get inCombat(): boolean {
    return this.enc.inCombat;
  }

  // ---------------------------------------------------------------- the player's blows

  /** The nearest living foe within `range` m of the rider, for the side of a pass (pass.ts), or null. */
  private passFoe(range: number): { x: number; z: number } | null {
    const p = this.player;
    let best: { x: number; z: number } | null = null;
    let bd = range;
    for (const a of this.enc.actors) {
      if (!a.alive || a.hidden || a.room !== p.room) continue;
      const d = Math.hypot(a.x - p.pos.x, a.z - p.pos.z);
      if (d < bd) {
        bd = d;
        best = a;
      }
    }
    return best;
  }

  private playerMelee(s: MeleeSwing): void {
    const p = this.player;
    const fx = this.fx;
    // the couched lance is held on the line a while (order 6.4b): drawn once, struck each frame until it meets one
    const draw = !s.drawn;
    s.drawn = true;
    // the pass (order 4.5a, pass.ts): in the saddle the blow goes to the side the nearest foe is on, and its
    // force is the speed of the pass and how well the line fits the weapon
    const pw = s.mounted ? passWeapon(s.cls, p.speed) : null;
    const foe = pw ? this.passFoe(s.range + 2.5) : null;
    const b = foe ? bearing(p.yaw, foe.x - p.pos.x, foe.z - p.pos.z) : 0;
    const side = foe ? strikeSide(b) : 0;
    // (the saddle's assist, pass.ts SADDLE: the blow turns to the nearest foe in a wide arc ahead, and reaches him)
    const SA = s.mounted ? saddle() : null;
    const live = SA ? this.enc.actors.filter((a) => a.alive && !a.hidden && a.room === p.room) : [];
    const aimed = SA ? saddleFoe(p.pos.x, p.pos.z, p.yaw, s.range + 0.7 + SA.reach, SA.arc, live) : null;
    const yaw = aimed ? Math.atan2(aimed.x - p.pos.x, aimed.z - p.pos.z) : side === 0 ? p.yaw : p.yaw - side * Math.PI * 0.5 * 0.85;
    const passF = pw ? passForce(pw, p.speed, b) : 0;
    const fxd = Math.sin(yaw);
    const fzd = Math.cos(yaw);
    const cy = p.pos.y + (s.mounted ? 2.0 : 1.2);
    const heavy = s.step >= 3;
    if (!draw) {
      // held: drawn on its first frame
    } else if (s.cls === 'spear' && s.arc < 1.2) {
      // a thrust: a line of light down the shaft
      for (let i = 0; i < 6; i++) {
        const d = 0.8 + (i / 5) * (s.range - 0.8);
        fx.particles.emit(1, p.pos.x + fxd * d, cy - 0.1, p.pos.z + fzd * d, fxd * 16, 0, fzd * 16, 0.12, 0.09, 0.02, 1.4, 1.3, 1.1);
      }
    } else {
      const tilt = heavy ? 1.05 : s.step === 2 ? 0.42 : -0.36;
      const dir = s.step === 2 ? -1 : 1;
      fx.arc(p.pos.x + fxd * 0.15, cy, p.pos.z + fzd * 0.15, yaw, tilt, s.range * 1.02, heavy ? 2.4 : s.arc, dir, s.cls === 'axe' ? 0xffd9a8 : 0xeaf4ff, heavy ? 0.24 : 0.19);
    }
    // blades through tall grass leave cuttings in the air
    const sx = p.pos.x + fxd * s.range * 0.6;
    const sz = p.pos.z + fzd * s.range * 0.6;
    const surf = this.world.surface(sx, sz);
    if (draw && !s.mounted && surf.tall > 0.3) fx.cuttings(sx, this.world.zone.heightAt(sx, sz) + 0.3, sz, heavy ? 16 : 9, fxd * 4, fzd * 4);

    const lance = s.mounted && s.cls === 'spear' && s.gallop > 0.6;
    // (the joust's assist, pass.ts JOUST: the couched lance reaches farther, and what it meets is thrown)
    const J = lance && s.couched ? joust() : null;
    const force = J ? Math.max(THROW + 0.01, clamp(passF + (s.power - 1) * 0.4, 0.3, 1)) : pw ? clamp(passF + (s.power - 1) * 0.4, 0.3, 1) : clamp(0.32 + (s.power - 1) * 0.7 + s.gallop * 0.45, 0.3, 1);
    // the stance's strikes (order 3.4): their reach, arc and count, heavy on its own kind and light on the rest
    const st = s.cls === p.meleeClass ? this.guards.active(p) : null;
    const k = st ? st.strike : null;
    const hits = this.enc.melee({
      x: p.pos.x, y: p.pos.y, z: p.pos.z, yaw, range: s.range + (s.mounted ? 0.7 : 0) + (k ? k.reach : 0) + (J ? J.reach : 0) + (SA ? SA.reach : 0),
      arc: Math.max(k ? k.arc : s.arc, SA ? SA.hitArc : 0),
      hit: { weaponClass: s.cls, power: s.power * this.powerMul * saddlePower(s.mounted, p.speed), mounted: s.mounted, gallop: s.gallop }, force,
      max: k ? k.max : undefined, push: k ? k.push : undefined, stance: st,
    });
    // a pass that strikes nothing at a canter or more costs the turn: he is carried on past (pass.ts MISS)
    if (hits.length === 0 && pw && Math.abs(p.speed) >= MISS.speed && (!s.couched || s.final)) p.passMissT = MISS.secs;
    if (hits.length === 0) return;
    s.landed = true;
    let killed = false;
    let crit = false;
    for (const h of hits) {
      if (h.killed) killed = true;
      if (h.crit) crit = true;
    }
    if (lance) {
      this.audio.play('lance_impact', { vol: 1 });
      this.rig.punchFov(5);
    }
    // the hold by the blow's weight (order 4.9a, fight-body.ts HIT_STOP): the couched lance is heavy whatever its force
    this.hitStop = Math.max(this.hitStop, hitStopFor({ heavy: lance || force >= FIGHT_BODY.heavy, crit, killed }));
    this.rig.shake(0.16 + force * 0.22 + (crit ? 0.1 : 0));
    this.engine.fx.punch = Math.max(this.engine.fx.punch, 0.35 + force * 0.5);
  }

  private readonly reins = new Reins();
  /** The beast the crosshair is held on (an aim a thumb can hold), and its bearing last frame. */
  private held: unknown = null;
  private heldBearing = 0;

  /** On a phone, a raised bow or javelin: the look thumb slows on a beast, and the lens keeps a running one. */
  private holdAim(): void {
    const rig = this.rig;
    rig.aimSlow = 1;
    const aiming = this.input.touch && this.player.hand === 'ranged' && (rig.fp > 0.5 || rig.shoulder > 0.5) && this.player.alive;
    const cam = this.engine.camera.position;
    const dir = aiming ? rig.aimDir(_a) : null;
    const t = dir ? this.enc.aimTarget(cam.x, cam.y, cam.z, dir.x, dir.y, dir.z, 95, AIM_HOLD.cone, _hold) : null;
    if (!dir || !t) {
      this.held = null;
      return;
    }
    const dx = _hold.x - cam.x;
    const dy = _hold.y - cam.y;
    const dz = _hold.z - cam.z;
    const d = Math.hypot(dx, dy, dz) || 1;
    rig.aimSlow = aimSlow(Math.acos(clamp((dx * dir.x + dy * dir.y + dz * dir.z) / d, -1, 1)));
    // the camera's yaw looks down -z at 0 (yaw = atan2(-dx, -dz))
    const bearing = Math.atan2(-dx, -dz);
    if (this.held === t && this.input.lookX === 0) {
      const turn = Math.atan2(Math.sin(bearing - this.heldBearing), Math.cos(bearing - this.heldBearing));
      if (Math.abs(turn) < 0.2) rig.yaw += turn * AIM_HOLD.follow;
    }
    this.held = t;
    this.heldBearing = bearing;
  }
  /** Seconds since his horse last had no foot down (the still moment's window, bow.ts). */
  private sinceAloft = 99;
  private readonly shot: Shot = { dx: 0, dy: 0, dz: 1, speed: 0, gravity: 0, power: 1, force: 0 };

  private playerShoot(cls: WeaponClass, power: number, o: SkillShot | null = null): void {
    const p = this.player;
    const cam = this.engine.camera;
    const dir = this.rig.aimDir(_a);
    const bow = cls === 'bow';
    // on the still moment: at the gallop with no hoof down, the shot is at its best (order 4.5, bow.ts)
    const st = p.steed;
    const still = bow && p.mounted && !!st && onStill(st.stride.number, st.stride.aloft, this.sinceAloft);
    const over = this.rig.shoulder > 0.5;
    let ox = cam.position.x + dir.x * 0.55;
    let oy = cam.position.y + dir.y * 0.55 - 0.06;
    let oz = cam.position.z + dir.z * 0.55;
    // a thumb is not a mouse: bend the shot toward what the crosshair is all but on
    // (the saddle's assist, pass.ts SADDLE: from the saddle it bends to the foe nearest the aim within a wide cone)
    const SA = p.mounted ? saddle() : null;
    const cone = SA ? SA.cone : (this.input.touch ? 0.075 : 0.032) * (bow ? 1 : 1.3);
    // (from the saddle the arrow takes the step's foe first, then one on him, never one who is not his foe first)
    const named = SA ? namedGroups(this.logic.active(), DATA.quests) : null;
    const rank = named ? (a: Actor): number => saddleRank(a, named) : undefined;
    const target = this.enc.aimTarget(ox, oy, oz, dir.x, dir.y, dir.z, bow ? 95 : 45, cone, _aim, rank)
      ?? (SA ? this.enc.aimTarget(ox, oy, oz, dir.x, dir.y, dir.z, SA.nearR, SA.nearCone, _aim, rank) : null);
    // the mark: what the crosshair is on, and how it moves; or the point forty metres out (over his shoulder the
    // lens stands off to one side of him, so the shot is zeroed on what the mark is on when that is nearer)
    let ax: number;
    let ay: number;
    let az: number;
    let avx = 0;
    let avz = 0;
    if (target) {
      ax = _aim.x;
      ay = _aim.y;
      az = _aim.z;
      avx = target.vx;
      avz = target.vz;
    } else {
      let d = 40;
      if (over) {
        const h = this.physics.raycast(ox, oy, oz, dir.x, dir.y, dir.z, d, GROUP.TERRAIN | GROUP.STATIC | GROUP.DUNGEON | GROUP.TRUNK);
        if (h) d = Math.max(3, h.dist);
      }
      ax = ox + dir.x * d;
      ay = oy + dir.y * d;
      az = oz + dir.z * d;
    }
    if (over) {
      // the lens is over his shoulder, outside him: the shot leaves from his own eye for what the mark is on
      const eye = p.camera().eye;
      ox = eye.x + dir.x * 0.6;
      oy = eye.y + dir.y * 0.6 - 0.06;
      oz = eye.z + dir.z * 0.6;
    }
    // the shot's way to the mark at its own speed (bow.ts): on the still moment or off it, it comes down on the mark
    const sh = looseShot({ cls: bow ? 'bow' : 'javelin', draw: power, still, ox, oy, oz, ax, ay, az, avx, avz, speed: o?.speed }, this.shot);
    // the game says when a shot was on the still moment (order 4.5)
    if (still) this.floaters.number('Still moment', p.pos.x, p.pos.y + 2.6, p.pos.z, 'crit');
    _b.set(sh.dx, sh.dy, sh.dz);
    if (o?.yaw) {
      // fan the shot out sideways
      const c = Math.cos(o.yaw);
      const sn = Math.sin(o.yaw);
      const bx = _b.x * c + _b.z * sn;
      _b.z = _b.z * c - _b.x * sn;
      _b.x = bx;
    }
    const k = still ? STILL.power : 1;
    let force = o?.force ? o.force * (still ? STILL.force : 1) : sh.force;
    if (!bow && p.mounted && !o?.force) {
      // the javelin's pass (order 7.2, pass.ts): from the saddle it carries his speed along the throw, and a rider
      // charging at it brings his own; thrown ahead at a gallop or into a charge it throws a rider from his horse
      const fl = Math.hypot(_b.x, _b.z) || 1;
      const toward = target ? Math.max(0, -(target.vx * _b.x + target.vz * _b.z) / fl) : 0;
      force = javelinForce(Math.abs(p.speed) + toward, bearing(p.yaw, _b.x, _b.z));
    }
    this.enc.fire({
      kind: bow ? 'arrow' : 'javelin', x: ox, y: oy, z: oz, dx: _b.x, dy: _b.y, dz: _b.z, speed: sh.speed, gravity: sh.gravity,
      hit: { weaponClass: cls, power: (o?.power ? o.power * k : sh.power) * this.powerMul, mounted: p.mounted, gallop: p.mounted ? clamp(p.speed / 14.8, 0, 1) : 0, still },
      force,
      radius: o?.blast ?? 0,
      pierce: o?.pierce ?? 0,
    });
  }

  /** A skill's shot from the eye: an arrow or javelin with its own power, fan angle, pierce or blast. */
  skillShot(cls: WeaponClass, o: SkillShot): void {
    this.playerShoot(cls, 1, o);
    this.audio.play(cls === 'bow' ? 'bow_release' : 'javelin_throw', { vol: 0.9 });
    this.rig.punchFov(o.blast || o.pierce ? 4 : 1.5);
  }

  /**
   * A skill's blow. Like a swing, but the skill gives its shape and its look:
   * 'ring' a full turn of the blade, 'arc' a wide cut, 'line' a thrust of
   * light, 'slam' a shock through the ground, 'dash' a streak from (fx, fz)
   * to the rider then a cut, 'cry' a ring of breath and no blade.
   */
  skillMelee(o: SkillBlow): number {
    const p = this.player;
    const fx = this.fx;
    const yaw = p.yaw;
    const sx = Math.sin(yaw);
    const sz = Math.cos(yaw);
    const mounted = p.mounted;
    const range = o.range + (mounted ? 0.9 : 0);
    const gy = this.world.zone.heightAt(p.pos.x, p.pos.z);
    const base = p.room ? p.pos.y : gy;
    const cy = p.pos.y + (mounted ? 2.0 : 1.15);
    const warm = o.cls === 'axe';
    const tint = warm ? 0xffd9a8 : 0xeaf4ff;
    switch (o.look) {
      case 'ring': {
        // the blade's whole turn: a bright wheel of streaks at the edge's height, a ring racing out under it
        const dir = o.flip ? -1 : 1;
        const cr = warm ? 1.9 : 1.5;
        const cg = warm ? 1.5 : 1.7;
        const cb = warm ? 1.0 : 2.0;
        for (let i = 0; i < 40; i++) {
          const a = (i / 40) * 6.283;
          const r = range * (0.72 + (i % 4) * 0.09);
          const ca = Math.cos(a);
          const sa = Math.sin(a);
          fx.particles.emit(1, p.pos.x + sa * r, cy - 0.15 + (i % 3) * 0.06, p.pos.z + ca * r, ca * 15 * dir, 0, -sa * 15 * dir, 0.2, 0.16, 0.02, cr, cg, cb, 0, 2, (i / 40) * 0.07);
        }
        fx.shock(p.pos.x, cy - 0.5, p.pos.z, range * 2.2, cr * 0.8, cg * 0.8, cb * 0.8, 0.28);
        fx.dust(p.pos.x + sx * range * 0.5, base, p.pos.z + sz * range * 0.5, 1.2);
        fx.dust(p.pos.x - sx * range * 0.5, base, p.pos.z - sz * range * 0.5, 1.2);
        break;
      }
      case 'arc':
        fx.arc(p.pos.x + sx * 0.15, cy, p.pos.z + sz * 0.15, yaw, o.flip ? 0.9 : 0.08, range, Math.min(o.arc, 5.6), o.flip ? -1 : 1, tint, 0.26);
        break;
      case 'dash': {
        const x0 = o.fx ?? p.pos.x;
        const z0 = o.fz ?? p.pos.z;
        const n = 14;
        for (let i = 0; i < n; i++) {
          const t = i / (n - 1);
          fx.particles.emit(1, x0 + (p.pos.x - x0) * t, cy - 0.1 + (Math.random() - 0.5) * 0.5, z0 + (p.pos.z - z0) * t, sx * 9, 0, sz * 9, 0.22 + t * 0.12, 0.1, 0.01, 1.3, 1.5, 1.8);
        }
        fx.arc(p.pos.x + sx * 0.15, cy, p.pos.z + sz * 0.15, yaw, 1.0, range, 2.6, 1, 0xd8ecff, 0.26);
        break;
      }
      case 'line':
        for (let i = 0; i < 12; i++) {
          const d = 0.8 + (i / 11) * (range - 0.8);
          fx.particles.emit(1, p.pos.x + sx * d, cy - 0.1, p.pos.z + sz * d, sx * 22, 0, sz * 22, 0.16, 0.13, 0.02, 1.6, 1.45, 1.1);
        }
        fx.shock(p.pos.x + sx * range, cy - 0.2, p.pos.z + sz * range, 1.4, 1.5, 1.3, 1.0, 0.3);
        break;
      case 'slam': {
        const ix = p.pos.x + sx * 1.3;
        const iz = p.pos.z + sz * 1.3;
        fx.shock(ix, base + 0.1, iz, range * 2.2, 1.5, 1.15, 0.7, 0.5);
        fx.shock(ix, base + 0.1, iz, range * 1.2, 1.7, 1.4, 1.0, 0.35);
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * 6.283;
          fx.dust(ix + Math.cos(a) * range * 0.55, base, iz + Math.sin(a) * range * 0.55, 2.2);
        }
        for (let i = 0; i < 18; i++) {
          const a = Math.random() * 6.283;
          const v = 2 + Math.random() * 4;
          fx.particles.emit(2, ix + Math.cos(a) * 0.6, base + 0.2, iz + Math.sin(a) * 0.6, Math.cos(a) * v, 4 + Math.random() * 5, Math.sin(a) * v, 0.8 + Math.random() * 0.5, 0.1 + Math.random() * 0.12, 0.03, 0.36, 0.28, 0.2, 15, 0.2);
        }
        this.audio.play('land_heavy', { vol: 1 });
        this.rig.shake(0.6);
        break;
      }
      case 'cry':
        fx.shock(p.pos.x, base + 0.3, p.pos.z, range * 2.2, 1.6, 1.2, 0.7, 0.6);
        fx.shock(p.pos.x, cy, p.pos.z, range * 1.2, 1.6, 1.3, 0.9, 0.45);
        fx.dust(p.pos.x, base, p.pos.z, 2.4, 0.6, 0.52, 0.4, 1.2);
        break;
    }
    const surf = this.world.surface(p.pos.x + sx * range * 0.5, p.pos.z + sz * range * 0.5);
    if (!mounted && !p.room && surf.tall > 0.3 && o.look !== 'cry') fx.cuttings(p.pos.x + sx * range * 0.4, gy + 0.3, p.pos.z + sz * range * 0.4, 22, sx * 3, sz * 3);

    const gallop = mounted ? clamp(p.speed / 14.8, 0, 1) : 0;
    // a stance's own move is V1's skill, its blow heavy on the stance's kind and light on the rest (order 3.4)
    const st = o.cls === p.meleeClass ? this.guards.active(p) : null;
    const hits = this.enc.melee({
      x: p.pos.x, y: p.pos.y, z: p.pos.z, yaw, range: range + (mounted ? 0.7 : 0), arc: o.arc,
      hit: { weaponClass: o.cls, power: o.power * this.powerMul, mounted, gallop }, force: o.force,
      stance: st, push: st ? st.strike.push || undefined : undefined,
    });
    if (hits.length === 0) return 0;
    this.hitStop = Math.max(this.hitStop, hitStopFor({ heavy: o.force >= FIGHT_BODY.heavy, crit: hits.some((h) => h.crit), killed: hits.some((h) => h.killed) }));
    this.rig.shake(0.3 + o.force * 0.3);
    this.engine.fx.punch = Math.max(this.engine.fx.punch, 0.5 + o.force * 0.4);
    return hits.length;
  }

  // ---------------------------------------------------------------- EncounterHost

  heightAt(x: number, z: number, room: string): number {
    if (room) return floorAt(x, z, room);
    return this.world.ground(x, z);
  }

  blocked(x: number, z: number, room: string): boolean {
    if (this.shut(x, z, room)) return true;
    if (room) return false;
    const zone = this.world.zone;
    // cliffs: too steep to stand on
    const h = zone.heightAt(x, z);
    const s = Math.max(Math.abs(zone.heightAt(x + 1, z) - h), Math.abs(zone.heightAt(x, z + 1) - h));
    return s > 1.25;
  }

  /** blocked less the cliffs (EncounterHost.shut): the zone's edge, deep water, the butts and lane marks, a room's walls. */
  shut(x: number, z: number, room: string): boolean {
    if (room) return blockedAt(x, z, room);
    if (Math.abs(x) > 246 || Math.abs(z) > 246) return true;
    if (this.world.wade(x, z) > 0.9) return true;
    for (const m of MARKS) if (Math.abs(x - m.x) < MARK_CLEAR && Math.abs(z - m.z) < MARK_CLEAR && Math.hypot(x - m.x, z - m.z) < MARK_CLEAR) return true;
    return false;
  }

  /** The barrow, once the director exists. */
  rooms: { roomAnchor(room: string): { x: number; y: number; z: number; r: number } | null } | null = null;
  roomAnchor(room: string): { x: number; y: number; z: number; r: number } | null {
    return this.rooms ? this.rooms.roomAnchor(room) : null;
  }

  storm(): number {
    return this.world.sky.storm;
  }

  hitPlayer(hit: PlayerHit): boolean {
    const p = this.player;
    if (!p.alive) return false;
    // Falcon's: a guard pressed just before the blow is a parry, and the riposte follows (order 3.4)
    if (this.guards.parry(hit, p, this.enc, this.powerMul)) {
      const d = Math.hypot(p.pos.x - hit.fromX, p.pos.z - hit.fromZ) || 1;
      const cy = p.pos.y + 1.2;
      this.audio.play('parry', { vol: 1 });
      this.fx.hit('armor', p.pos.x - ((p.pos.x - hit.fromX) / d) * 0.5, cy, p.pos.z - ((p.pos.z - hit.fromZ) / d) * 0.5, (p.pos.x - hit.fromX) / d, (p.pos.z - hit.fromZ) / d, 1);
      this.floaters.number('Parried', p.pos.x, cy + 0.7, p.pos.z, 'block');
      this.hitStop = Math.max(this.hitStop, HIT_STOP.heavy);
      this.rig.shake(0.18);
      return false;
    }
    const before = p.hp;
    // (the joust's assist: a raider's lance does not throw a rider with his lance in hand at a gallop)
    const landed = p.hurt(hit.amount, hit.fromX, hit.fromZ, hit.knock, thrownBy(!!hit.unhorse, p.mounted && p.meleeClass === 'spear' && p.hand === 'melee', p.speed));
    if (!landed) return false;
    this.calm = 0;
    const cx = p.pos.x;
    const cy = p.pos.y + (p.mounted ? 2.1 : 1.2);
    const cz = p.pos.z;
    const dx = cx - hit.fromX;
    const dz = cz - hit.fromZ;
    const d = Math.hypot(dx, dz) || 1;
    if (hit.blocked) {
      this.audio.play('parry', { vol: 0.9 });
      this.fx.hit('armor', cx - (dx / d) * 0.5, cy, cz - (dz / d) * 0.5, dx / d, dz / d, 0.8);
      this.floaters.number('Blocked', cx, cy + 0.7, cz, 'block');
      this.rig.shake(0.22);
    } else {
      const heavy = hit.amount > p.maxHp * 0.18;
      this.audio.play(heavy ? 'hit_flesh_heavy' : 'hit_flesh', { vol: 1 });
      this.fx.hit('flesh', cx, cy, cz, dx / d, dz / d, heavy ? 1.2 : 0.7);
      this.rig.shake(clamp(0.28 + (hit.amount / p.maxHp) * 1.6, 0.25, 0.85));
      this.engine.fx.flash.setRGB(0.55, 0.06, 0.04);
      this.engine.fx.punch = Math.max(this.engine.fx.punch, heavy ? 1 : 0.6);
      this.hitStop = Math.max(this.hitStop, hitStopFor({ heavy }));
    }
    this.floaters.number(String(Math.max(1, Math.round(before - p.hp))), cx, cy + 0.6, cz, 'hurt');
    this.onPlayerHurt?.(before - p.hp, hit.fromX, hit.fromZ);
    if (!p.alive) this.onPlayerDeath?.();
    return true;
  }

  onSpawn(a: Actor): void {
    this.views.add(a);
  }

  onRemove(a: Actor): void {
    this.views.remove(a);
    this.touched.delete(a.id);
  }

  onActorHit(h: ActorHit): void {
    const a = h.actor;
    const p = this.player.pos;
    this.calm = 0;
    this.touched.set(a.id, this.time);
    const mat = this.views.material(a);
    let dx = h.x - p.x;
    let dz = h.z - p.z;
    const d = Math.hypot(dx, dz) || 1;
    dx /= d;
    dz /= d;
    const ranged = h.weaponClass === 'bow' || h.weaponClass === 'javelin';
    if (h.immune) {
      this.audio.play('hit_stone', { x: h.x, y: h.y, z: h.z, vol: 0.8, pitch: 1.3 });
      this.fx.hit('stone', h.x, h.y, h.z, -dx, -dz, 0.5);
      this.floaters.number('Immune', h.x, h.y + 0.4, h.z, 'miss');
      return;
    }
    const strength = clamp(0.5 + h.amount / Math.max(40, a.maxHp) * 2 + (h.crit ? 0.4 : 0), 0.5, 1.6);
    this.views.hit(a, strength);
    this.fx.hit(mat, h.x, h.y, h.z, dx, dz, strength);
    this.floaters.number(String(Math.round(h.amount)), h.x, h.y + 0.35, h.z, h.headshot ? 'head' : h.crit ? 'crit' : 'hit');
    const at = { x: h.x, y: h.y, z: h.z, vol: 1 };
    // the blow on this kind of body (opening-sound.ts): on a man's guard, steel on steel
    const k = a.def.archetype;
    this.audio.play(hitSound(mat, k, h.weaponClass, strength, h.blocked), at);
    const layer = h.blocked ? null : hitLayer(k, h.weaponClass);
    if (layer) this.audio.play(layer, { ...at, vol: 0.5 });
    if (ranged) {
      if (h.headshot) this.audio.play('headshot', { vol: 0.9 });
      // a distant hit still has to feel like one
      this.hitStop = Math.max(this.hitStop, hitStopFor({ shot: true, crit: h.headshot, killed: h.killed }));
      this.rig.shake(h.headshot ? 0.18 : 0.08);
    }
    if (h.crit) this.audio.play('crit', { vol: 0.8 });
    // its cry, one blow in two (a guarded blow is not felt); its last is in onDeath
    const hurt = VOICE[k]?.hurt;
    if (hurt && !h.killed && !h.blocked && Math.random() < 0.5) this.audio.play(hurt, { ...at, vol: 0.7 });
    this.onMarker?.(h.killed ? 'kill' : h.headshot ? 'head' : h.crit ? 'crit' : 'hit');
  }

  onDeath(a: Actor, h: ActorHit, loot: LootRoll): void {
    const mat = this.views.material(a);
    const big = a.def.tier === 'boss' || a.def.tier === 'elite';
    this.fx.death(mat, h.x, h.y, h.z, a.def.scale * (big ? 1.6 : 1));
    this.audio.play('kill', { vol: big ? 1 : 0.75 });
    const last = VOICE[a.def.archetype]?.death;
    if (last) this.audio.play(last, { x: a.x, y: a.y + 0.8, z: a.z, vol: 0.85, pitch: 0.92 });
    if (mat === 'stone') this.audio.play('stone_crumble', { x: a.x, y: a.y, z: a.z });
    this.hitStop = Math.max(this.hitStop, hitStopFor({ killed: true, heavy: big, boss: a.def.tier === 'boss' }));
    if (a.def.tier === 'boss') this.slowMo = 1.6;
    // spoils go straight to the bag (Logic grants them on the kill): just say so
    if (loot.tenge > 0) {
      // in the saddle the middle of the picture is the ride's: the feed at the top says it (Gate 4, B21)
      if (!this.player.mounted) this.floaters.number(`+${loot.tenge} tenge`, a.x, a.y + 1.2, a.z, 'loot');
      this.audio.play('coin', { vol: 0.5, delay: 0.25 });
    }
    if (loot.tenge > 0 || loot.items.length > 0) this.fx.sparkle(a.x, a.y + 0.6, a.z);
  }

  onCue(a: Actor, name: string, x: number, z: number): void {
    const y = this.world.zone.heightAt(x, z);
    const k = a.def.archetype;
    // its sound by its body (act-sound.ts cueSound, order 6.9a)
    const sfx = cueSound(name, k);
    if (sfx) this.audio.play(sfx, { x, y: y + 1, z, vol: 1 });
    const d = Math.hypot(x - this.player.pos.x, z - this.player.pos.z);
    const near = clamp(1 - d / 45, 0, 1);
    switch (name) {
      case 'wake':
      case 'rise':
        this.fx.dust(x, y, z, 2.5, 0.5, 0.46, 0.4, 0.8);
        this.fx.shock(x, y, z, 2.2, 0.9, 0.8, 0.6);
        break;
      case 'slam':
      case 'stomp':
      case 'pillar':
      case 'kneel':
        this.fx.shock(x, y, z, k === 'giant' ? 9 : 4, 1, 0.8, 0.5);
        this.fx.dust(x, y, z, k === 'giant' ? 5 : 2.5, 0.55, 0.5, 0.42, k === 'giant' ? 3 : 1.2);
        this.rig.shake(near * (k === 'giant' ? 0.8 : 0.45));
        break;
      case 'lightning':
        this.engine.fx.flash.setRGB(0.7, 0.8, 1.0);
        this.fx.shock(x, y, z, 6, 0.6, 0.8, 1.4, 0.35);
        for (let i = 0; i < 14; i++) this.fx.particles.emit(1, x, y + i * 1.6, z, (Math.random() - 0.5) * 3, -30, (Math.random() - 0.5) * 3, 0.16, 0.5, 0.1, 0.9, 1.1, 1.8);
        this.rig.shake(near * 0.7);
        break;
      case 'roar':
      case 'phase2':
      case 'phase3':
      case 'awaken':
        this.rig.shake(near * 0.5);
        this.fx.shock(x, y, z, 7, 1.3, 1.0, 0.5, 0.7);
        break;
      case 'gold_wave':
        this.fx.shock(x, y, z, 10, 1.6, 1.2, 0.4, 0.6);
        break;
      case 'appear':
      case 'fade':
      case 'dissolve':
        for (let i = 0; i < 16; i++) this.fx.particles.emit(5, x + (Math.random() - 0.5) * 1.6, y + Math.random() * 2.2, z + (Math.random() - 0.5) * 1.6, 0, 0.6 + Math.random(), 0, 0.9, 0.16, 0.0, 0.35, 0.75, 1.3, -0.3, 0.5);
        break;
      default:
        break;
    }
  }

  onTelegraph(t: LiveTelegraph): void {
    void t;
  }

  onStrike(a: Actor, s: StrikeSpec, landed: boolean): void {
    const k = a.def.archetype;
    const x = s.atX ?? a.x + Math.sin(a.yaw) * s.range * 0.6;
    const z = s.atZ ?? a.z + Math.cos(a.yaw) * s.range * 0.6;
    const y = this.world.zone.heightAt(x, z);
    const at = { x, y: y + 1, z, vol: 0.9 };
    // its blow, by kind and body (opening-sound.ts)
    const sfx = strikeSound(s.kind, k);
    if (sfx) this.audio.play(sfx, at);
    if (s.kind === 'slash' || s.kind === 'thrust') {
      const sc = this.views.top(a) / 1.95;
      if (s.kind === 'slash') this.fx.arc(a.x, a.y + 1.2 * sc, a.z, a.yaw, -0.3, s.range, Math.min(s.arc, 3), 1, k === 'ghostRider' ? 0x9ad8ff : k === 'khan' ? 0xffd070 : 0xffc8a8, 0.22);
    } else if (s.kind === 'slam' || s.kind === 'shockwave') {
      const r = s.radius ?? s.range;
      this.fx.shock(x, y, z, r, 1, 0.75, 0.45);
      this.fx.dust(x, y, z, 2 + r * 0.4, 0.55, 0.5, 0.42, r * 0.4);
      const d = Math.hypot(x - this.player.pos.x, z - this.player.pos.z);
      this.rig.shake(clamp(0.6 - d / 40, 0, 0.6));
    } else if (s.kind === 'charge' || s.kind === 'trample') this.fx.dust(x, y, z, 1.5);
    void landed;
  }

  onShot(p: Projectile): void {
    if (!p.owner) return;
    const sfx: SfxId = p.kind === 'arrow' ? 'bow_release' : p.kind === 'javelin' ? 'javelin_throw' : p.kind === 'boulder' ? 'swing_heavy' : 'spirit_release';
    this.audio.play(sfx, { x: p.x, y: p.y, z: p.z, vol: 0.8 });
  }

  /** A player's shot stuck in something solid. True if the host made its own noise about it. */
  onShotRest: ((x: number, y: number, z: number, hit: HitInfo) => boolean) | null = null;

  onImpact(p: Projectile, what: 'ground' | 'static' | 'actor' | 'player' | 'expired', actor: Actor | null): void {
    void actor;
    if (what === 'expired') {
      this.shots.forget(p);
      return;
    }
    const at = { x: p.x, y: p.y, z: p.z, vol: 0.8 };
    if (p.kind === 'boulder') {
      this.audio.play('stone_slam', at);
      this.fx.shock(p.x, p.y, p.z, 3, 0.9, 0.8, 0.6);
      this.fx.dust(p.x, p.y, p.z, 3, 0.5, 0.48, 0.44, 1);
      this.fx.hit('stone', p.x, p.y + 0.3, p.z, 0, 0, 1.2);
      return;
    }
    if (p.kind === 'bolt' || p.kind === 'spirit') {
      this.fx.hit('ghost', p.x, p.y, p.z, 0, 0, 1);
      this.audio.play('hit_ghost', at);
      return;
    }
    if (what === 'ground') {
      this.audio.play('arrow_hit_ground', at);
      const s = this.world.surface(p.x, p.z);
      if (this.world.zone.waterDepthAt(p.x, p.z) > 0.05) this.fx.splash(p.x, p.y, p.z, 0.4);
      else if (s.tall > 0.3 || s.road + s.rock + s.gravel + s.snow < 0.4) this.fx.cuttings(p.x, p.y, p.z, 4);
      else this.fx.dust(p.x, p.y, p.z, 0.5);
    } else if (what === 'static') {
      if (p.owner === null && this.onShotRest?.(p.x, p.y, p.z, p.hit)) return;
      this.audio.play('arrow_hit_wood', at);
      this.fx.dust(p.x, p.y, p.z, 0.3, 0.5, 0.4, 0.3, 0.1);
    }
  }
}
