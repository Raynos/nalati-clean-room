// Mounted enemies: horse thieves and the ghost host. They never stand still
// in a fight: circle at a canter, peel in for passes, shoot riding parallel,
// wheel away and come round again. They steer by turning (see ride()).

import { angleDelta, clamp } from '../../core/math.ts';
import type { P2 } from '../../core/math.ts';
import { GHOST_PATHS } from '../../world/layout.ts';
import {
  type Arch, MODE, P, at, begin, board, fill, idHash, isBusy, loco, pDist, pYaw, predict, ride, rideOn, rr, senses,
  setPose, shootAtPlayer, strike, strikeAt, summonAdd, telegraph, poseDone, dropToken, face, steer, stop, windup, takeToken,
} from './common.ts';
import type { Actor, AiWorld, HitEvent } from './types.ts';
import { FIGHT_BODY } from '../fight-body.ts';

const SUB_CIRCLE = 0;
const SUB_SETUP = 1;
const SUB_WHEEL = 2;
const SUB_ALONG = 3;

interface RiderStyle {
  /** Attack names. */
  pass: string;
  passKind: 'thrust' | 'charge';
  ranged: 'arrow' | 'spirit';
  canter: number;
  /** Lance / charge strike power. */
  passPower: number;
  ghost: boolean;
}

const RAIDER: RiderStyle = { pass: 'lance', passKind: 'thrust', ranged: 'arrow', canter: 7.5, passPower: 1.3, ghost: false };
const GHOST: RiderStyle = { pass: 'charge', passKind: 'charge', ranged: 'spirit', canter: 8, passPower: 1.2, ghost: true };

/**
 * A rider pressing a man on foot home (mem.press, set by the job that wants it: chapter 13's door). He cuts within
 * `close` m, rides in to `side` m of him, and turns about him there at `slow` of his canter.
 */
export const PRESS = { close: 4, side: 2.6, slow: 0.55 };

/** He is pressing the attack: marked so, and the man he fights is on foot. */
function pressing(a: Actor, w: AiWorld): boolean {
  return a.mem.press === 1 && !w.player.mounted;
}

/** In to the man's side and round him there: at a canter from further off, slower in close. */
function pressRide(a: Actor, w: AiWorld, dt: number, st: RiderStyle): void {
  const p = w.player;
  const d = pDist(a, w);
  const th = Math.atan2(a.x - p.x, a.z - p.z) + a.mem.dir * 0.35;
  ride(a, w, p.x + Math.sin(th) * PRESS.side, p.z + Math.cos(th) * PRESS.side, d > PRESS.close + 2 ? st.canter : st.canter * PRESS.slow, dt);
  loco(a, d > 6 ? 'run' : 'walk');
}

/**
 * Riders against riders (order 6.4b; V2-PLAN 4, "The pass"): a man in red meets a rider who comes straight at him
 * with a line of his own, the lance lowered head on. A rider in the saddle is coming at him when he is `speed` m/s or
 * more, `near` to `far` m off, his horse's line within `cone` rad of him. The lance's pass throws the rider it meets
 * when what closes them along the line (his own gallop and what the rider brings toward him) is over `throws` m/s:
 * ride straight at it and strike first, or be thrown. Met standing, at a walk, or ridden across, it does not.
 */
export const MEET = { speed: 6, near: 9, far: 40, cone: 0.35, throws: 14 };

/** The rider is coming straight at him on a horse at speed. */
export function ridesAt(a: Actor, w: AiWorld, d: number): boolean {
  const p = w.player;
  if (!p.mounted || p.speed < MEET.speed || d < MEET.near || d > MEET.far) return false;
  return Math.abs(angleDelta(Math.atan2(p.vx, p.vz), Math.atan2(a.x - p.x, a.z - p.z))) < MEET.cone;
}

/** What closes the rider and him along the line: his own speed and the rider's toward him, m/s. */
export function closing(a: Actor, w: AiWorld): number {
  const p = w.player;
  const d = Math.hypot(a.x - p.x, a.z - p.z) || 1;
  return Math.max(0, a.mem.spd) + Math.max(0, (p.vx * (a.x - p.x) + p.vz * (a.z - p.z)) / d);
}

/** Meet his line: the lance lowered at once, turned onto him. */
function meet(a: Actor, w: AiWorld, st: RiderStyle, d: number): void {
  windup(a, w, 0.45, st.pass);
  a.mem.meet = 1;
  telegraph(a, w, 'line', a.x, a.z, pYaw(a, w), d + 10, 2.2, 0.8);
}

const cadence = (a: Actor): number => (a.def.tier === 'elite' ? 0.65 : a.def.tier === 'rare' ? 0.8 : 1);

/** Lateral and longitudinal position of the player in the rider's frame. */
const F = { along: 0, lat: 0 };
function frame(a: Actor, w: AiWorld): void {
  const dx = w.player.x - a.x;
  const dz = w.player.z - a.z;
  const sx = Math.sin(a.mem.hd);
  const sz = Math.cos(a.mem.hd);
  F.along = dx * sx + dz * sz;
  F.lat = dx * sz - dz * sx;
}

/** Ride the ring round the player at radius m.ring. */
function circle(a: Actor, w: AiWorld, dt: number, speed: number): void {
  const m = a.mem;
  const p = w.player;
  const th = Math.atan2(a.x - p.x, a.z - p.z) + m.dir * 0.55;
  ride(a, w, p.x + Math.sin(th) * m.ring, p.z + Math.cos(th) * m.ring, speed, dt);
}

/** Beside a moving rider, matching pace. */
function alongside(a: Actor, w: AiWorld, dt: number, maxSpeed: number): void {
  const m = a.mem;
  const p = w.player;
  const sp = Math.max(0.1, p.speed);
  const px = p.vz / sp;
  const pz = -p.vx / sp;
  const tx = p.x + px * 3.2 * m.dir + p.vx * 0.6;
  const tz = p.z + pz * 3.2 * m.dir + p.vz * 0.6;
  const err = Math.hypot(tx - a.x, tz - a.z);
  ride(a, w, tx, tz, clamp(p.speed + err * 1.2, 3, maxSpeed), dt, 7);
}

function riderAction(a: Actor, w: AiWorld, dt: number, st: RiderStyle): void {
  const m = a.mem;
  const p = w.player;
  const d = pDist(a, w);
  const gallop = a.def.speed;
  switch (a.pose) {
    case 'howl': // war cry / horn while riding on
      rideOn(a, Math.max(m.spd, 4), dt);
      if (a.attack === 'command' && at(a, 0.5)) {
        w.cue(a, 'horn', a.x, a.z);
        const py = pYaw(a, w);
        const sx = Math.cos(py) * 10;
        const sz = -Math.sin(py) * 10;
        const g = a.group + '+';
        summonAdd(a, w, 'ghost', a.x + sx, a.z + sz, g, m.bound);
        summonAdd(a, w, 'ghost', a.x - sx, a.z - sz, g, m.bound);
      }
      if (poseDone(a)) {
        m.mode = MODE.combat;
        loco(a, 'run');
      }
      return;
    case 'run':
      if (a.attack === st.pass) {
        // a rider coming straight at him: meet the line now (order 6.4b)
        if (!st.ghost && ridesAt(a, w, d)) {
          meet(a, w, st, d);
          return;
        }
        // lining up a pass: get some room, then turn onto the player
        const py = pYaw(a, w);
        if (d < 10) ride(a, w, a.x + Math.sin(m.hd) * 20, a.z + Math.cos(m.hd) * 20, st.canter, dt);
        else ride(a, w, p.x, p.z, st.canter + 1, dt);
        if (d >= 10 && d < 32 && Math.abs(angleDelta(m.hd, py)) < 0.3) {
          setPose(a, 'windup', a.def.tier === 'normal' ? 0.8 : 0.7, st.pass);
          telegraph(a, w, 'line', a.x, a.z, m.hd, d + 10, 2.2, 0.8);
        } else if (poseDone(a)) {
          m.sub = SUB_CIRCLE;
          loco(a, 'run');
          m.nextAtk = w.time + 1;
        }
      }
      return;
    case 'windup':
      if (a.attack === st.pass && m.meet) ride(a, w, p.x + p.vx * 0.4, p.z + p.vz * 0.4, gallop * 0.85, dt, 9);
      else if (a.attack === st.pass) rideOn(a, gallop * 0.85, dt);
      else if (m.sub === SUB_ALONG) alongside(a, w, dt, gallop * 1.05);
      else if (pressing(a, w)) pressRide(a, w, dt, st);
      else rideOn(a, m.spd, dt);
      if (poseDone(a)) {
        if (a.attack === st.pass) {
          m.chit = 0;
          setPose(a, 'charge', 3, st.pass);
        } else setPose(a, 'strike', 0.2, a.attack);
      }
      return;
    case 'charge': {
      // meeting a rider's line, he holds his lance on him until they close (order 6.4b)
      frame(a, w);
      if (m.meet && F.along > 7) ride(a, w, p.x + p.vx * 0.3, p.z + p.vz * 0.3, gallop, dt, 9);
      else rideOn(a, gallop, dt);
      frame(a, w);
      if (!m.chit && F.along > -0.5 && F.along < 3.2 && Math.abs(F.lat) < 2.4) {
        m.chit = 1;
        // the lance throws the rider it meets at the closing speed of a head-on pass; the host's charge as before
        const unhorse = p.mounted && (st.ghost ? w.rand() < (a.def.tier === 'normal' ? 0.35 : 0.5) : closing(a, w) >= MEET.throws);
        strike(a, w, st.passKind, 3.4, 1.4, st.passPower, 6, unhorse);
      }
      if (F.along < -6 || poseDone(a)) {
        m.meet = 0;
        setPose(a, 'recover', 0.7, a.attack);
      }
      return;
    }
    case 'aim':
      if (m.sub === SUB_ALONG) alongside(a, w, dt, gallop);
      else circle(a, w, dt, st.canter);
      if (poseDone(a)) {
        if (st.ranged === 'spirit') shootAtPlayer(a, w, 'spirit', 9, 1, 1.8, 0, 0.3, 0.5);
        else shootAtPlayer(a, w, 'arrow', 34, 0.8, 1.9, 8, 0.7, 1.0);
        setPose(a, 'recover', 0.4, a.attack);
        m.nextAtk = w.time + cadence(a) * rr(w, 1.8, 3.2);
      }
      return;
    case 'strike':
      if (m.sub === SUB_ALONG) alongside(a, w, dt, gallop * 1.05);
      else if (pressing(a, w)) pressRide(a, w, dt, st);
      else rideOn(a, m.spd, dt);
      if (at(a, 0)) {
        // a sabre cut to the side: a circle between the horses
        const py = pYaw(a, w);
        const k = Math.min(2, d * 0.5);
        strikeAt(a, w, 'slash', a.x + Math.sin(py) * k, a.z + Math.cos(py) * k, 2.2, 1, 3, p.mounted && w.rand() < 0.15);
      }
      if (poseDone(a)) {
        setPose(a, 'recover', 0.5, a.attack);
        m.nextAtk = w.time + cadence(a) * rr(w, 1.4, 2.6);
      }
      return;
    case 'recover':
      if (a.attack === st.pass) {
        rideOn(a, gallop * 0.8, dt);
        if (poseDone(a)) {
          m.sub = SUB_WHEEL;
          m.subUntil = w.time + 3;
          m.nextAtk = w.time + cadence(a) * rr(w, 1.5, 3);
          loco(a, 'run');
        }
      } else {
        if (m.sub === SUB_ALONG) alongside(a, w, dt, gallop);
        else if (pressing(a, w)) pressRide(a, w, dt, st);
        else circle(a, w, dt, st.canter);
        if (poseDone(a)) loco(a, 'run');
      }
      return;
    case 'special':
      ghostSpecial(a, w, dt);
      return;
    default:
      rideOn(a, m.spd, dt);
      if (poseDone(a) || a.poseDur === 0) loco(a, 'run');
  }
}

function riderCombat(a: Actor, w: AiWorld, dt: number, st: RiderStyle): void {
  const m = a.mem;
  const p = w.player;
  const d = pDist(a, w);
  const gallop = a.def.speed;

  if (st.ghost && w.time > m.fadeT && (w.time - m.hitT < 0.5 || w.rand() < dt * 0.08) && d < 30) {
    // fade out and reappear on a flank
    m.fadeT = w.time + rr(w, 7, 11);
    const side = w.rand() < 0.5 ? -1 : 1;
    const py = pYaw(a, w);
    predict(w, 0.8);
    m.tx = P.x + Math.cos(py) * 14 * side;
    m.tz = P.z - Math.sin(py) * 14 * side;
    a.hidden = true;
    a.invulnerable = true;
    setPose(a, 'special', 0.8, 'fade');
    w.cue(a, 'fade', a.x, a.z);
    return;
  }

  // pressed home on a man on foot (mem.press: chapter 13's door, endgame-job.ts): no long pass that carries him thirty
  // metres off and a ring he waits on out of reach, but in at a canter to his side and the sabre, a short wheel, again.
  // (The door's dead circled at ten to sixteen metres and passed by, and a fight on foot there took five minutes.)
  if (pressing(a, w)) {
    m.sub = SUB_CIRCLE;
    pressRide(a, w, dt, st);
    if (d < PRESS.close && w.time >= m.nextAtk && !begin(a, w, 'windup', 0.55, 'slash')) m.nextAtk = w.time + 0.6;
    return;
  }

  // a rider coming straight at him: he meets the line with one of his own (order 6.4b)
  if (!st.ghost && ridesAt(a, w, d) && (m.solo || takeToken(a, w))) {
    m.sub = SUB_SETUP;
    meet(a, w, st, d);
    return;
  }
  if (p.mounted && p.speed > 5 && d < 25) {
    m.sub = SUB_ALONG;
    alongside(a, w, dt, gallop * 1.05);
    loco(a, 'run');
    if (d < 4.2 && w.time >= m.nextAtk) {
      if (!begin(a, w, 'windup', 0.55, 'slash')) m.nextAtk = w.time + 0.6;
    } else if (d > 6 && d < 20 && w.time >= m.nextAtk && w.rand() < dt * 0.5) {
      begin(a, w, 'aim', 0.9, st.ranged);
    }
    return;
  }
  if (m.sub === SUB_ALONG) m.sub = SUB_CIRCLE;

  if (m.sub === SUB_WHEEL) {
    // ride out and round before the next pass
    const py = pYaw(a, w);
    ride(a, w, a.x - Math.sin(py) * 20 + Math.sin(m.hd) * 10, a.z - Math.cos(py) * 20 + Math.cos(m.hd) * 10, st.canter + 1, dt);
    loco(a, 'run');
    if (d > m.ring || w.time > m.subUntil) m.sub = SUB_CIRCLE;
    return;
  }

  circle(a, w, dt, st.canter);
  loco(a, 'run');
  if (w.time >= m.nextAtk) {
    if (w.rand() < 0.55) {
      if (begin(a, w, 'run', 4, st.pass)) {
        m.sub = SUB_SETUP;
        return;
      }
    } else if (d < 28) {
      if (begin(a, w, 'aim', 0.9, st.ranged)) {
        telegraph(a, w, 'line', a.x, a.z, pYaw(a, w), d, 0.6, 0.9);
        return;
      }
    }
    m.nextAtk = w.time + 0.7;
  }
}

function riderInit(a: Actor, w: AiWorld): void {
  const m = a.mem;
  fill(m, 'sub', SUB_CIRCLE);
  fill(m, 'subUntil', 0);
  fill(m, 'dir', idHash(a, 1) < 0.5 ? -1 : 1);
  fill(m, 'ring', 10 + 6 * idHash(a, 2));
  fill(m, 'chit', 0);
  fill(m, 'meet', 0);
  fill(m, 'thrown', 0);
  fill(m, 'pang', idHash(a) * Math.PI * 2);
  fill(m, 'tx', a.x);
  fill(m, 'tz', a.z);
  fill(m, 'fadeT', w.time + 4);
  a.mounted = m.thrown !== 1;
}

/** How long a thrown rider lies before he is up on his feet, s, and how far the blow throws him, m/s. */
export const THROWN = { downSecs: FIGHT_BODY.downSecs + 0.5, fling: 5 };

/**
 * A heavy blow throws a man in red from his horse (order 4; V2-BUILD 7.14 "can be unhorsed"): any blow of the
 * fighting body's heavy force struck from the saddle (a pass at speed, the couched lance, a heavy cut), or met in his
 * charge, unless he is a named elite or holds his seat on the anti-stun-lock armour. He lies a while where he fell,
 * then fights on foot. True when he was thrown.
 */
export function throwOff(a: Actor, w: AiWorld, h: HitEvent): boolean {
  if (!a.alive || !a.mounted || a.def.tier === 'elite' || a.def.tier === 'boss' || a.invulnerable || a.superArmor || a.hidden) return false;
  // from the saddle (a pass, the lance), or met head on in his charge (a set spear); a man on foot does not cut a
  // rider out of the saddle otherwise (Falcon's riposte staggers him and leaves him up)
  if (h.force < FIGHT_BODY.heavy || !(w.player.mounted || a.pose === 'charge')) return false;
  const m = a.mem;
  a.mounted = false;
  m.thrown = 1;
  m.spd = 0;
  dropToken(a);
  const d = Math.hypot(a.x - h.fromX, a.z - h.fromZ) || 1;
  m.kbx = ((a.x - h.fromX) / d) * THROWN.fling;
  m.kbz = ((a.z - h.fromZ) / d) * THROWN.fling;
  setPose(a, 'down', THROWN.downSecs, '');
  w.cue(a, 'thrown', a.x, a.z);
  return true;
}

/** A thrown rider on foot: he closes in at a run, winds up where it shows, and cuts with his sabre. */
function footRaider(a: Actor, w: AiWorld): void {
  const m = a.mem;
  const d = pDist(a, w);
  const py = pYaw(a, w);
  switch (a.pose) {
    case 'windup':
      face(a, py, 7);
      stop(a);
      if (poseDone(a)) setPose(a, 'strike', 0.25, 'slash');
      return;
    case 'strike':
      steer(a, w, a.faceYaw, a.poseT < 0.15 ? 2.5 : 0, false);
      if (at(a, 0)) strike(a, w, 'slash', 2.5, 2.0, 0.9, 2);
      if (poseDone(a)) {
        setPose(a, 'recover', 0.8, 'slash');
        m.nextAtk = w.time + cadence(a) * rr(w, 1.2, 2.4);
      }
      return;
    case 'recover':
      stop(a);
      face(a, py, 3);
      if (poseDone(a)) loco(a, 'walk');
      return;
    default:
      if (isBusy(a.pose) && !poseDone(a)) {
        stop(a);
        return;
      }
  }
  if (m.mode === MODE.idle) m.mode = MODE.combat;
  if (d < 2.6 && w.time >= m.nextAtk) {
    if (begin(a, w, 'windup', 0.5, 'slash')) return;
    m.nextAtk = w.time + 0.4;
  }
  if (d > 2.2) {
    steer(a, w, py, Math.min(a.def.speed * 0.55, 6.5));
    loco(a, d > 5 ? 'run' : 'walk');
  } else {
    stop(a);
    face(a, py);
    loco(a, 'idle');
  }
}

function engage(a: Actor, w: AiWorld, cue: string, attack: string, dur = 1.0): void {
  a.mem.mode = MODE.alert;
  a.mem.sub = SUB_CIRCLE;
  a.mem.nextAtk = w.time + rr(w, 0.8, 2);
  setPose(a, 'howl', dur, attack);
  w.cue(a, cue, a.x, a.z);
}

export const raider: Arch = {
  armor: false,
  turn: 2.2,
  boss: false,
  arena: 0,
  init: riderInit,
  hit(a, w, h) {
    throwOff(a, w, h);
  },
  think(a, w, dt) {
    const m = a.mem;
    // thrown from his horse, he fights on foot
    if (m.thrown === 1) {
      footRaider(a, w);
      return;
    }
    if (isBusy(a.pose) || a.attack !== '') {
      riderAction(a, w, dt, RAIDER);
      return;
    }
    if (m.mode === MODE.idle) {
      if (m.provoked || senses(a, w, a.def.aggro, 10)) {
        engage(a, w, 'warcry', 'warcry');
        return;
      }
      // patrol a loose loop round the camp at a walk
      m.pang += (2.2 / Math.max(8, a.homeR)) * dt;
      const r = Math.max(8, a.homeR);
      ride(a, w, a.homeX + Math.sin(m.pang) * r, a.homeZ + Math.cos(m.pang) * r, 2.2, dt);
      loco(a, 'walk');
      return;
    }
    if (m.mode === MODE.alert) m.mode = MODE.combat;
    riderCombat(a, w, dt, RAIDER);
  },
};

// ================================================================ ghost riders

const PATH_LEN: number[] = GHOST_PATHS.map((pts) => {
  let l = 0;
  for (let i = 0; i < pts.length - 1; i++) l += Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].z - pts[i].z);
  return l;
});

/** Point at arc length s along a ghost path, into P (no allocation). */
function pathPoint(pts: P2[], s: number): void {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const seg = Math.hypot(b.x - a.x, b.z - a.z);
    if (s <= seg || i === pts.length - 2) {
      const k = seg > 0 ? clamp(s / seg, 0, 1) : 0;
      P.x = a.x + (b.x - a.x) * k;
      P.z = a.z + (b.z - a.z) * k;
      return;
    }
    s -= seg;
  }
}

/** Ping-pong along a path of length L. */
const pingPong = (s: number, L: number): number => {
  const t = ((s % (2 * L)) + 2 * L) % (2 * L);
  return t <= L ? t : 2 * L - t;
};

function nearestPath(x: number, z: number): number {
  let best = 0;
  let bd = Infinity;
  for (let k = 0; k < GHOST_PATHS.length; k++) {
    for (const p of GHOST_PATHS[k]) {
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < bd) {
        bd = d;
        best = k;
      }
    }
  }
  return best;
}

function ghostSpecial(a: Actor, w: AiWorld, dt: number): void {
  const m = a.mem;
  if (a.attack === 'fade') {
    a.hidden = true;
    a.invulnerable = true;
    const left = Math.max(0.05, a.poseDur - a.poseT);
    const dx = m.tx - a.x;
    const dz = m.tz - a.z;
    const d = Math.hypot(dx, dz);
    const v = Math.min(30, d / left);
    a.vx = d > 0.01 ? (dx / d) * v : 0;
    a.vz = d > 0.01 ? (dz / d) * v : 0;
    if (poseDone(a)) {
      a.hidden = false;
      a.invulnerable = false;
      m.hd = pYaw(a, w);
      m.spd = 8;
      a.faceYaw = m.hd;
      w.cue(a, 'appear', a.x, a.z);
      loco(a, 'run');
      m.nextAtk = Math.min(m.nextAtk, w.time + 0.6);
    }
  } else if (a.attack === 'dissolve') {
    rideOn(a, 3, dt);
    if (poseDone(a)) {
      a.hidden = true;
      a.invulnerable = true;
      m.despawn = 1;
      loco(a, 'walk');
    }
  } else {
    rideOn(a, m.spd, dt);
    if (poseDone(a)) loco(a, 'run');
  }
}

/**
 * The standard-bearer's duel. While he fights, the rest of the Host breaks off
 * and rides its line: only his own two escorts ride with him, and a rider of
 * the line fights only if the player strikes it first.
 */
const DUEL = { until: -1e9, x: 0, z: 0 };

/**
 * Chapter 10 (order 7.2; src/play/host-ridge.ts): while the Host rides past you on the ridge it keeps its line, as it
 * does round the standard-bearer's duel: it does not turn on a rider who has not struck it. The chapter sets
 * `passing` while that beat lasts; then the Host turns on you, and the fight is passes at a gallop. Only the riders
 * within `r` m of the ridge (x, z) keep their line (the Procession on the Rim is its own).
 */
export const HOST = { passing: false, x: -150, z: -62, r: 120 };

export const ghostRider: Arch = {
  armor: false,
  turn: 2.2,
  boss: false,
  arena: 0,
  init(a, w) {
    riderInit(a, w);
    const m = a.mem;
    fill(m, 'path', nearestPath(a.homeX, a.homeZ));
    fill(m, 'slot', board(a.group).slotN++);
    fill(m, 'summoned', 0);
    fill(m, 'fray', 0);
    m.useAnc = 1;
  },
  // a heavy pass throws a rider of the Host from his horse as it throws a man in red (order 7.2): the dead unhorsed
  // are laid (encounters.ts hurt), so the Host is fought with passes at a gallop
  hit(a, w, h) {
    throwOff(a, w, h);
  },
  think(a, w, dt) {
    const m = a.mem;
    if (m.despawn) {
      // dissolved: walk off unseen until the presentation removes us
      a.hidden = true;
      a.invulnerable = true;
      m.mode = MODE.idle;
      rideOn(a, 2, dt);
      loco(a, 'walk');
      return;
    }
    if (!m.bound && (w.phase === 'dawn' || w.phase === 'day') && !(a.pose === 'special' && a.attack === 'dissolve')) {
      m.mode = MODE.idle;
      setPose(a, 'special', 1.5, 'dissolve');
      w.cue(a, 'dissolve', a.x, a.z);
      return;
    }
    const bek = a.def.tier === 'elite';
    if (bek && m.mode !== MODE.idle) {
      DUEL.until = w.time + 2;
      DUEL.x = a.x;
      DUEL.z = a.z;
    }
    if (isBusy(a.pose) || a.attack !== '') {
      riderAction(a, w, dt, GHOST);
      return;
    }
    const duel = (!bek && !a.group.endsWith('+') && w.time < DUEL.until && w.time > DUEL.until - 3 && Math.hypot(a.x - DUEL.x, a.z - DUEL.z) < 130) || (HOST.passing && !bek && Math.hypot(a.x - HOST.x, a.z - HOST.z) < HOST.r);
    if (duel && m.mode !== MODE.idle && !m.fray) {
      m.mode = MODE.idle;
      m.provoked = 0;
      m.sub = SUB_CIRCLE;
    }
    if (m.mode === MODE.idle) {
      if (duel && m.provoked) m.fray = 1;
      else if (!m.provoked) m.fray = 0;
      if (m.provoked || (!duel && senses(a, w, a.def.aggro, 12))) {
        m.ancX = a.x;
        m.ancZ = a.z;
        if (a.def.tier === 'elite' && !m.summoned) {
          m.summoned = 1;
          engage(a, w, 'wail', 'command', 1.5);
        } else engage(a, w, 'wail', 'warcry');
        return;
      }
      // the procession: in file along the ridge line, back and forth
      const k = m.path;
      const L = PATH_LEN[k];
      const s = w.time * 5.5 - m.slot * 7;
      const sNow = pingPong(s, L);
      const sAhead = pingPong(s + 6, L);
      pathPoint(GHOST_PATHS[k], sAhead);
      const tx = P.x;
      const tz = P.z;
      pathPoint(GHOST_PATHS[k], sNow);
      const lag = Math.hypot(P.x - a.x, P.z - a.z);
      ride(a, w, tx, tz, clamp(5.5 + (lag - 2) * 0.6, 3, 10), dt);
      loco(a, lag > 8 ? 'run' : 'walk');
      return;
    }
    if (m.mode === MODE.alert) m.mode = MODE.combat;
    riderCombat(a, w, dt, GHOST);
  },
};
