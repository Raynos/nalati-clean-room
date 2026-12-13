// Enemy brains: one per archetype, wrapped in a shared shell that handles the
// pose clock, staggers, leash/return-home, room confinement, attack tokens,
// aggro and a final sanity pass (never a NaN out of here).
//
//   const brain = createBrain(def);
//   const a = newActor(id, def, x, z, { group: 'wm_pack', homeR: 18 });
//   brain.init(a, world);            // once at spawn
//   brain.update(a, world, dt);      // every step while alive
//   brain.onHit(a, world, hit);      // after damage is applied

import { wrapAngle } from '../../core/math.ts';
import type { EnemyDef } from '../contract.ts';
import { boar, leopard, wolf } from './beasts.ts';
import { giant, guardian, khan } from './bosses.ts';
import {
  type Arch, MODE, canEngage, confine, dropToken, fill, goTo, holdsToken, isAttackPose, loco, mend, pDist, react, refreshToken,
  ride, rideOn, setPose,
} from './common.ts';
import { stone, wight, wightArcher } from './dead.ts';
import { ghostRider, raider } from './riders.ts';
import type { Actor, AiPlayer, AiWorld, Brain, HitEvent } from './types.ts';

export { resetBoards as resetAi } from './common.ts';

const ARCHS: Record<EnemyDef['archetype'], Arch> = {
  wolf, leopard, boar, stone, wight, wightArcher, raider, ghostRider, giant, guardian, khan,
};

export interface NewActorOpts {
  group?: string;
  room?: string;
  homeR?: number;
  y?: number;
  yaw?: number;
  /** Start with this hp (default def.hp). */
  hp?: number;
}

/** A fresh actor with every field filled. Home is the spawn point. */
export function newActor(id: number, def: EnemyDef, x: number, z: number, opts: NewActorOpts = {}): Actor {
  const yaw = opts.yaw ?? 0;
  const mounted = def.archetype === 'raider' || def.archetype === 'ghostRider';
  return {
    id,
    def,
    group: opts.group ?? '',
    x,
    y: opts.y ?? 0,
    z,
    yaw,
    hp: opts.hp ?? def.hp,
    maxHp: def.hp,
    alive: true,
    homeX: x,
    homeZ: z,
    homeR: opts.homeR ?? 6,
    room: opts.room ?? '',
    vx: 0,
    vz: 0,
    faceYaw: yaw,
    turnRate: 4,
    lift: 0,
    pose: 'idle',
    poseT: 0,
    poseDur: 0,
    attack: '',
    aggro: false,
    invulnerable: false,
    superArmor: false,
    mounted,
    hidden: false,
    phase: 1,
    mem: {},
  };
}

function initCommon(a: Actor, arch: Arch): void {
  const m = a.mem;
  fill(m, 'mode', MODE.idle);
  fill(m, 'prevT', 0);
  fill(m, 'fresh', 0);
  fill(m, 'hd', a.yaw);
  fill(m, 'spd', 0);
  fill(m, 'side', 1);
  fill(m, 'provoked', 0);
  fill(m, 'hitT', -1e9);
  fill(m, 'kbx', 0);
  fill(m, 'kbz', 0);
  fill(m, 'stg1', -1e9);
  fill(m, 'stg2', -1e9);
  fill(m, 'armorUntil', 0);
  fill(m, 'nextAtk', 0);
  fill(m, 'combo', 0);
  fill(m, 'solo', arch.boss ? 1 : 0);
  fill(m, 'bound', 0);
  fill(m, 'despawn', 0);
  fill(m, 'exposed', 0);
  fill(m, 'useAnc', 0);
  fill(m, 'retT', 0);
  fill(m, 'farT', 0);
  fill(m, 'ancX', a.homeX);
  fill(m, 'ancZ', a.homeZ);
  m.inited = 1;
}

function startReturn(a: Actor, w: AiWorld): void {
  a.mem.mode = MODE.ret;
  a.mem.retT = w.time;
  a.invulnerable = true;
  dropToken(a);
  loco(a, 'run');
  if (a.def.archetype === 'ghostRider') {
    // a spirit does not ride home under the rider's blade, untouchable for a hundred metres: it fades, and is back on its line
    a.hidden = true;
    w.cue(a, 'fade', a.x, a.z);
  }
}

function returnHome(a: Actor, w: AiWorld, dt: number): void {
  const m = a.mem;
  const hx = m.useAnc ? m.ancX : a.homeX;
  const hz = m.useAnc ? m.ancZ : a.homeZ;
  a.invulnerable = true;
  const d = Math.hypot(hx - a.x, hz - a.z);
  const spd = a.def.speed * 0.85;
  const faded = a.hidden && a.def.archetype === 'ghostRider';
  if (faded) {
    const v = Math.min(28, d / Math.max(dt, 0.05));
    a.vx = d > 0.01 ? ((hx - a.x) / d) * v : 0;
    a.vz = d > 0.01 ? ((hz - a.z) / d) * v : 0;
    m.hd = Math.atan2(hx - a.x, hz - a.z);
    m.spd = 4;
  } else if (a.mounted) ride(a, w, hx, hz, Math.min(spd, d * 0.6 + 1.5), dt);
  else goTo(a, w, hx, hz, spd);
  loco(a, 'run');
  // home, or near enough for long enough: nothing circles its home untouchable because someone is standing on it
  // (and a beast that cannot get home at all, a ledge between it and its lair, is simply there after twelve seconds:
  // a leopard paced a crag untouchable for four minutes)
  const lost = w.time - m.retT > 12;
  if (d < Math.max(1.5, Math.min(a.homeR * 0.5, 4)) || (d < 12 && w.time - m.retT > 8) || lost) {
    if (lost && d >= 12) {
      a.x = hx;
      a.z = hz;
    }
    if (faded) {
      a.hidden = false;
      w.cue(a, 'appear', a.x, a.z);
    }
    // the named keep three quarters of what was cut from them: a duel broken off is not a duel begun again
    if (a.def.tier === 'elite' || a.def.tier === 'boss') mend(a);
    else a.hp = a.maxHp;
    a.invulnerable = false;
    m.mode = MODE.idle;
    m.provoked = 0;
    m.combo = 0;
    a.vx = 0;
    a.vz = 0;
    setPose(a, 'idle');
  }
}

const fin = (v: number, d = 0): number => (Number.isFinite(v) ? v : d);

function post(a: Actor, w: AiWorld, arch: Arch): void {
  const m = a.mem;
  if (w.time < m.armorUntil) a.superArmor = true;
  const keep = (a.attack !== '' && (isAttackPose(a.pose) || a.pose === 'run' || a.pose === 'walk' || a.pose === 'stalk')) || w.time - (m.shotT ?? -1e9) < 0.1;
  if (keep) refreshToken(a, w);
  else if (holdsToken(a)) dropToken(a);
  a.aggro = m.mode === MODE.alert || m.mode === MODE.combat || m.mode === MODE.flee;
  if (a.room !== '') confine(a, Math.max(a.homeR, arch.arena));
  a.vx = fin(a.vx);
  a.vz = fin(a.vz);
  a.faceYaw = wrapAngle(fin(a.faceYaw, a.yaw));
  a.turnRate = Math.max(0, fin(a.turnRate, 4));
  a.lift = Math.max(0, fin(a.lift));
  a.poseT = fin(a.poseT);
  a.poseDur = Math.max(0, fin(a.poseDur));
  if (!Number.isFinite(m.hd)) m.hd = a.yaw;
  if (!Number.isFinite(m.spd)) m.spd = 0;
}

/**
 * Who an escort's riders go for (chapter 11's outriders, order 7.3): an actor with `mem.ward = 1` thinks of WARD (Saule,
 * set each frame by the chapter) as the one it fights, wherever the rider is; struck by him, it turns on him for
 * `turn` s and then goes for her again. The brain has one target, so it is shown her in his place.
 */
export const WARD = { on: false, x: 0, z: 0, vx: 0, vz: 0, mounted: true, turn: 6 };
const wardView: AiPlayer = { x: 0, y: 0, z: 0, vx: 0, vz: 0, yaw: 0, speed: 0, alive: true, mounted: true, concealed: false, room: '' };

/** The brain for an enemy def (stateless: share one per def or per archetype). */
export function createBrain(def: EnemyDef): Brain {
  const brain = shellBrain(def);
  return {
    init: (a, w) => brain.init(a, w),
    update(a, w, dt) {
      const m = a.mem;
      if (m.ward !== 1 || !WARD.on || (m.wardOff ?? 0) > w.time) {
        brain.update(a, w, dt);
        return;
      }
      const real = w.player;
      Object.assign(wardView, real);
      wardView.x = WARD.x;
      wardView.z = WARD.z;
      wardView.y = w.heightAt(WARD.x, WARD.z);
      wardView.vx = WARD.vx;
      wardView.vz = WARD.vz;
      wardView.speed = Math.hypot(WARD.vx, WARD.vz);
      wardView.mounted = WARD.mounted;
      wardView.concealed = false;
      w.player = wardView;
      try {
        brain.update(a, w, dt);
      } finally {
        w.player = real;
      }
    },
    onHit(a, w, hit) {
      // struck by the rider, an escort's rider turns on him a while
      if (a.mem.ward === 1) a.mem.wardOff = w.time + WARD.turn;
      brain.onHit(a, w, hit);
    },
  };
}

/** The shell round an archetype's brain. */
function shellBrain(def: EnemyDef): Brain {
  const arch = ARCHS[def.archetype];
  return {
    init(a: Actor, w: AiWorld): void {
      initCommon(a, arch);
      arch.init(a, w);
    },
    update(a: Actor, w: AiWorld, dt: number): void {
      if (!a.alive) return;
      if (a.mem.inited !== 1) this.init(a, w);
      if (!(dt > 0)) return;
      if (dt > 0.1) dt = 0.1;
      const m = a.mem;
      m.prevT = m.fresh ? -1 : a.poseT;
      m.fresh = 0;
      a.poseT += dt;
      a.lift = 0;
      a.turnRate = arch.turn;
      a.superArmor = arch.armor;

      if (a.pose === 'stagger' || (a.pose === 'down' && !arch.ownsDown)) {
        const k = a.poseDur > 0 ? Math.max(0, 1 - a.poseT / a.poseDur) : 0;
        if (a.mounted) rideOn(a, m.spd * 0.97, dt);
        else {
          a.vx = m.kbx * k;
          a.vz = m.kbz * k;
        }
        if (a.poseT >= a.poseDur) setPose(a, 'idle');
      } else if (m.mode === MODE.ret) {
        returnHome(a, w, dt);
      } else {
        const engaged = m.mode === MODE.alert || m.mode === MODE.combat || m.mode === MODE.flee;
        if (!arch.boss && engaged) {
          const hx = m.useAnc ? m.ancX : a.homeX;
          const hz = m.useAnc ? m.ancZ : a.homeZ;
          // (the named hold a duel twice as far from home: Kara Bek broke off at a twentieth of his life because the fight had drifted)
          // a quarry that has got clean away is given up: nothing waits where the chase broke off, still hunting,
          // until the rider comes back (the White Leopard followed him off Lotus Ledge and sat at the foot of the
          // bluff for five minutes, its quest pointing at an empty ledge)
          if (pDist(a, w) < Math.max(40, a.def.aggro * 2.2)) m.farT = 0;
          else if (m.farT === 0) m.farT = w.time;
          const gone = m.farT > 0 && w.time - m.farT > 8;
          // (one pressing the attack, mem.press, has no leash: he is where the fight is, and only a quarry got clean
          // away sends him home. Chapter 13's dead at the door went home healed whenever the fight drifted.)
          const leashed = m.press !== 1 && Math.hypot(a.x - hx, a.z - hz) > a.def.leash * (a.def.tier === 'elite' ? 2 : 1);
          if (leashed || !canEngage(a, w) || gone) {
            m.farT = 0;
            startReturn(a, w);
          }
        }
        if (m.mode === MODE.ret) returnHome(a, w, dt);
        else arch.think(a, w, dt);
      }
      post(a, w, arch);
    },
    onHit(a: Actor, w: AiWorld, hit: HitEvent): void {
      if (!a.alive) return;
      if (a.mem.inited !== 1) this.init(a, w);
      a.mem.mended = 0;
      react(a, w, hit);
      arch.hit?.(a, w, hit);
    },
  };
}
