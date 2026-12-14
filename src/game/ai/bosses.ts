// The three bosses: the Storm Walker (fought from the saddle), the Guardian of
// the Vault (barrow mini-boss) and Altyn Khan, the Sleeper in Gold.
// Bosses carry mem.solo = 1: no group tokens, no leash, never stagger.

import { angleDelta, wrapAngle } from '../../core/math.ts';
import type { P2 } from '../../core/math.ts';
import {
  type Arch, MODE, P, R, TAU, at, canEngage, face, fill, goTo, isBusy, loco, mend, pDist, pYaw, poseDone, predict, rel,
  ride, rideOn, rr, senses, setPose, shoot, shootAtPlayer, steer, stop, strike, strikeAt, strikeLine, summonAdd,
  telegraph,
} from './common.ts';
import type { Actor, AiWorld } from './types.ts';

// ================================================================ the Storm Walker

const LX = ['l0x', 'l1x', 'l2x', 'l3x', 'l4x', 'l5x'];
const LZ = ['l0z', 'l1z', 'l2z', 'l3z', 'l4z', 'l5z'];
const BOLT_GAP = 0.35;

function giantStride(a: Actor, w: AiWorld, dt: number, k: number): void {
  const m = a.mem;
  // his round keeps to the level of the Table (44 m), with room outside it for a horse at the gallop
  const RAD = 30;
  const p = w.player;
  m.ga += ((a.def.speed * k) / RAD) * dt;
  let tx = a.homeX + Math.sin(m.ga + 0.35) * RAD;
  let tz = a.homeZ + Math.cos(m.ga + 0.35) * RAD;
  if (m.mode === MODE.combat && pDist(a, w) > 60 && Math.hypot(p.x - a.homeX, p.z - a.homeZ) < 110) {
    // never lose the rider: wander toward them
    tx = p.x;
    tz = p.z;
  }
  rel(a, tx, tz);
  steer(a, w, R.yaw, a.def.speed * k, false);
  a.faceYaw = Math.atan2(a.vx, a.vz) || a.faceYaw;
  a.turnRate = 0.7;
}

function giantKneel(a: Actor, w: AiWorld): void {
  setPose(a, 'down', 7, 'kneel');
  a.mem.exposed = 1;
  w.cue(a, 'kneel', a.x, a.z);
  stop(a);
}

function giantAction(a: Actor, w: AiWorld): void {
  const m = a.mem;
  switch (a.pose) {
    case 'howl': // 'roar' / 'rise': striding slowly, theatre
      if (poseDone(a)) loco(a, 'walk');
      return;
    case 'special':
      if (at(a, 0)) w.cue(a, 'gale', a.x, a.z);
      if (poseDone(a)) loco(a, 'walk');
      return;
    case 'windup':
      if (a.attack === 'sweep') {
        a.faceYaw = m.lockY;
        a.turnRate = 2;
      }
      if (poseDone(a)) {
        const n = m.bolts;
        setPose(a, 'strike', a.attack === 'lightning' ? BOLT_GAP * (n - 1) + 0.25 : 0.35, a.attack);
      }
      return;
    case 'strike':
      if (a.attack === 'lightning') {
        for (let k = 0; k < m.bolts; k++) {
          if (at(a, k * BOLT_GAP)) {
            strikeAt(a, w, 'shockwave', m[LX[k]], m[LZ[k]], 4, 1.1, 6);
            w.cue(a, 'lightning', m[LX[k]], m[LZ[k]]);
          }
        }
      } else if (at(a, 0)) {
        if (a.attack === 'stomp') {
          strikeAt(a, w, 'shockwave', m.tx, m.tz, 7, 1.3, 10, true);
          w.cue(a, 'stomp', m.tx, m.tz);
        } else if (a.attack === 'sweep') {
          a.faceYaw = m.lockY;
          strike(a, w, 'slam', 16, 2.094, 1.2, 8, true);
        }
      }
      if (poseDone(a)) setPose(a, 'recover', a.attack === 'sweep' ? 1.0 : 0.8, a.attack);
      return;
    case 'recover':
      if (poseDone(a)) {
        loco(a, 'walk');
        const c = a.phase === 1 ? 1 : a.phase === 2 ? 0.8 : 0.6;
        m.nextAtk = w.time + c * rr(w, 2.6, 3.6);
      }
      return;
    default:
      if (poseDone(a) || a.poseDur === 0) loco(a, 'walk');
  }
}

function giantChoose(a: Actor, w: AiWorld): void {
  const m = a.mem;
  const p = w.player;
  const d = pDist(a, w);
  const py = pYaw(a, w);
  const r = w.rand();
  if (p.mounted) {
    if (d < 16 && Math.abs(angleDelta(a.yaw, py)) < 1.0 && r < 0.3) {
      m.lockY = py;
      setPose(a, 'windup', 1.1, 'sweep');
      telegraph(a, w, 'cone', a.x, a.z, py, 16, 2.094, 1.1, true);
      return;
    }
    if (d < 30 && r < 0.58) return giantStomp(a, w, d);
    if (d < 22 && w.time > m.galeT && r < 0.68) {
      m.galeT = w.time + 14;
      setPose(a, 'special', 2.0, 'gale');
      return;
    }
  } else if (d < 14 && r < 0.25) return giantStomp(a, w, d);
  giantLightning(a, w);
}

function giantStomp(a: Actor, w: AiWorld, d: number): void {
  const m = a.mem;
  predict(w, 1.0);
  rel(a, P.x, P.z);
  const reach = Math.min(R.d, 22);
  m.tx = a.x + Math.sin(R.yaw) * reach;
  m.tz = a.z + Math.cos(R.yaw) * reach;
  setPose(a, 'windup', 1.0, 'stomp');
  telegraph(a, w, 'circle', m.tx, m.tz, 0, 7, 0, 1.0);
  void d;
}

function giantLightning(a: Actor, w: AiWorld): void {
  const m = a.mem;
  const p = w.player;
  const n = Math.min(LX.length, 2 + a.phase + (p.mounted ? 0 : 1));
  m.bolts = n;
  for (let k = 0; k < n; k++) {
    const t = 1.2 + BOLT_GAP * k;
    predict(w, t);
    let x = P.x;
    let z = P.z;
    if (p.speed < 2 && k > 0) {
      const ang = w.rand() * TAU;
      const rad = 3 + k * 1.5;
      x += Math.sin(ang) * rad;
      z += Math.cos(ang) * rad;
    }
    m[LX[k]] = x;
    m[LZ[k]] = z;
    telegraph(a, w, 'circle', x, z, 0, 4, 0, t);
  }
  setPose(a, 'windup', 1.2, 'lightning');
}

export const giant: Arch = {
  armor: true,
  turn: 0.7,
  boss: true,
  arena: 0,
  ownsDown: true,
  init(a, w) {
    const m = a.mem;
    fill(m, 'ga', Math.atan2(a.x - a.homeX, a.z - a.homeZ));
    fill(m, 'riseT', -1e9);
    fill(m, 'galeT', 0);
    fill(m, 'bolts', 3);
    fill(m, 'lockY', 0);
    fill(m, 'tx', a.x);
    fill(m, 'tz', a.z);
    for (let k = 0; k < LX.length; k++) {
      fill(m, LX[k], a.x);
      fill(m, LZ[k], a.z);
    }
    a.phase = Math.max(1, a.phase);
    loco(a, 'walk');
  },
  think(a, w, dt) {
    const m = a.mem;
    a.superArmor = true;
    if (a.pose === 'down') {
      // stumbled to a knee: head and heart in reach
      stop(a);
      m.exposed = 1;
      if (poseDone(a)) {
        m.exposed = 0;
        a.phase = Math.min(3, a.phase + 1);
        m.riseT = w.time;
        m.nextAtk = w.time + 3;
        setPose(a, 'howl', 2.0, 'rise');
        w.cue(a, 'roar', a.x, a.z);
        w.cue(a, a.phase === 2 ? 'phase2' : 'phase3', a.x, a.z);
      }
      return;
    }
    m.exposed = 0;
    if ((a.phase === 1 && a.hp <= 0.66 * a.maxHp) || (a.phase === 2 && a.hp <= 0.33 * a.maxHp && w.time > m.riseT + 4)) {
      giantKneel(a, w);
      return;
    }
    const engaged = canEngage(a, w) && pDist(a, w) < (m.mode === MODE.combat ? a.def.leash : a.def.aggro);
    if (!engaged) m.mode = MODE.idle;
    else if (m.mode === MODE.idle) {
      m.mode = MODE.combat;
      m.nextAtk = w.time + 3.5;
      setPose(a, 'howl', 2.5, 'roar');
      w.cue(a, 'roar', a.x, a.z);
    }
    // always walking: slower while it swings
    const k = a.pose === 'windup' || a.pose === 'strike' ? 0.35 : a.pose === 'howl' || a.pose === 'special' ? 0.25 : 1;
    giantStride(a, w, dt, k);
    if (isBusy(a.pose) || a.attack !== '') giantAction(a, w);
    else {
      loco(a, 'walk');
      if (m.mode === MODE.combat && w.time >= m.nextAtk) giantChoose(a, w);
    }
  },
};

// ================================================================ the Guardian of the Vault

const PX = ['p0x', 'p1x', 'p2x'];
const PZ = ['p0z', 'p1z', 'p2z'];

function placePillar(a: Actor, w: AiWorld, k: number): void {
  a.mem[PX[k]] = w.player.x;
  a.mem[PZ[k]] = w.player.z;
  telegraph(a, w, 'circle', w.player.x, w.player.z, 0, 2.6, 0, 0.9);
}
function hitPillar(a: Actor, w: AiWorld, k: number): void {
  strikeAt(a, w, 'slam', a.mem[PX[k]], a.mem[PZ[k]], 2.6, 1.1, 5);
  w.cue(a, 'pillar', a.mem[PX[k]], a.mem[PZ[k]]);
}

function guardianAction(a: Actor, w: AiWorld): void {
  const m = a.mem;
  const d = pDist(a, w);
  const py = pYaw(a, w);
  switch (a.pose) {
    case 'howl':
      stop(a);
      face(a, py, 2);
      if (a.attack === 'phase2' && at(a, 0.5)) {
        for (let k = 0; k < 2; k++) {
          const ang = (k / 2) * TAU + 0.5;
          summonAdd(a, w, 'wight', a.homeX + Math.sin(ang) * 7, a.homeZ + Math.cos(ang) * 7, a.group + '+');
        }
      }
      if (poseDone(a)) {
        m.mode = MODE.combat;
        loco(a, 'walk');
      }
      return;
    case 'windup':
      stop(a);
      if (a.attack === 'pillar') {
        if (at(a, 0.6)) placePillar(a, w, 1);
      } else face(a, m.lockY, 3);
      if (poseDone(a)) {
        if (a.attack === 'shield_bash') {
          m.chit = 0;
          setPose(a, 'charge', 0.5, 'shield_bash');
        } else if (a.attack === 'gore') {
          m.chit = 0;
          setPose(a, 'charge', 1.3, 'gore');
        } else setPose(a, 'strike', a.attack === 'whirl' ? 2.5 : a.attack === 'pillar' ? 1.4 : 0.3, a.attack);
      }
      return;
    case 'charge': {
      // the gore (phase 2, order 8.3): a longer, faster run that strikes only what is in its way; a miss carries him
      // on into the vault and leaves him winded, long enough for any stance to answer it
      const gore = a.attack === 'gore';
      const sp = gore ? 13 : 11;
      a.vx = Math.sin(m.lockY) * sp;
      a.vz = Math.cos(m.lockY) * sp;
      a.faceYaw = m.lockY;
      if (gore) {
        // he strikes once, as he reaches you or at the end of his run; m.chit 2: it landed
        if (!m.chit && ((d < 2.4 && Math.abs(angleDelta(m.lockY, py)) < 0.6) || poseDone(a))) m.chit = strike(a, w, 'slam', 2.6, 1.0, 1.6, 10) ? 2 : 1;
        if (poseDone(a)) {
          if (m.chit !== 2) w.cue(a, 'winded', a.x, a.z);
          setPose(a, 'recover', m.chit === 2 ? 0.8 : 2.6, a.attack);
        }
        return;
      }
      if (!m.chit && (d < 2.8 || poseDone(a))) {
        m.chit = 1;
        strike(a, w, 'slam', 3, 1.4, 1.2, 8);
      }
      if (poseDone(a)) setPose(a, 'recover', 0.7, a.attack);
      return;
    }
    case 'strike':
      if (a.attack === 'whirl') {
        steer(a, w, py, 2.5, false);
        a.faceYaw = wrapAngle(a.yaw + 1.5); // keeps spinning
        a.turnRate = 12;
        for (let k = 0; k < 5; k++) if (at(a, k * 0.5)) strike(a, w, 'slash', 3.8, TAU, 0.6, 4);
      } else if (a.attack === 'pillar') {
        stop(a);
        if (at(a, 0)) hitPillar(a, w, 0);
        if (at(a, 0.3)) placePillar(a, w, 2);
        if (at(a, 0.6)) hitPillar(a, w, 1);
        if (at(a, 1.2)) hitPillar(a, w, 2);
      } else {
        stop(a);
        if (at(a, 0)) strike(a, w, 'slash', 5.5, Math.PI, 1.5, 6);
      }
      if (poseDone(a)) setPose(a, 'recover', a.attack === 'whirl' ? 1.6 : a.attack === 'cleave' ? 1.3 : 0.8, a.attack);
      return;
    case 'recover':
      stop(a);
      if (poseDone(a)) {
        loco(a, 'walk');
        m.nextAtk = w.time + (a.phase === 2 ? rr(w, 0.6, 1.3) : rr(w, 1.0, 2.0));
      }
      return;
    default:
      if (poseDone(a) || a.poseDur === 0) loco(a, 'walk');
  }
}

export const guardian: Arch = {
  armor: true,
  turn: 3,
  boss: true,
  arena: 11,
  init(a) {
    const m = a.mem;
    fill(m, 'summoned', 0);
    fill(m, 'lockY', 0);
    fill(m, 'chit', 0);
    fill(m, 'pillarT', 0);
    for (let k = 0; k < 3; k++) {
      fill(m, PX[k], a.x);
      fill(m, PZ[k], a.z);
    }
  },
  think(a, w) {
    const m = a.mem;
    a.superArmor = true;
    if (!canEngage(a, w)) {
      // the player left or fell: walk back to the dais and reset
      m.mode = MODE.idle;
      if (goTo(a, w, a.homeX, a.homeZ, a.def.speed * 0.6) < 1) {
        stop(a);
        // the vault closes a quarter of his wounds, once, and no more
        mend(a);
        a.phase = 1;
        loco(a, 'idle');
      } else loco(a, 'walk');
      return;
    }
    if (isBusy(a.pose) || a.attack !== '') {
      guardianAction(a, w);
      return;
    }
    const d = pDist(a, w);
    const py = pYaw(a, w);
    if (m.mode === MODE.idle) {
      stop(a);
      loco(a, 'idle');
      if (m.provoked || senses(a, w, a.def.aggro, a.def.aggro)) {
        m.mode = MODE.alert;
        m.nextAtk = w.time + 1;
        setPose(a, 'howl', 1.6, 'roar');
        w.cue(a, 'roar', a.x, a.z);
      }
      return;
    }
    if (a.phase === 1 && a.hp <= 0.5 * a.maxHp) {
      a.phase = 2;
      w.cue(a, 'phase2', a.x, a.z);
      w.cue(a, 'roar', a.x, a.z);
      setPose(a, 'howl', 2.0, m.summoned ? 'roar' : 'phase2');
      m.summoned = 1;
      return;
    }
    if (w.time >= m.nextAtk && a.phase === 2) {
      // phase 2 is another kind (order 8.3): the shield is down and he is a charger. Close in, he whirls; with room,
      // he gores across the vault; now and then the pillars
      const r = w.rand();
      m.lockY = py;
      if (d < 4.5 && r < 0.6) {
        setPose(a, 'windup', 0.8, 'whirl');
        telegraph(a, w, 'circle', a.x, a.z, 0, 4, 0, 0.8, true);
        return;
      }
      if (d >= 3 && d <= 20 && r < 0.9) {
        setPose(a, 'windup', 0.9, 'gore');
        telegraph(a, w, 'line', a.x, a.z, py, Math.min(d + 6, 18), 2.6, 0.9);
        return;
      }
      if (w.time > m.pillarT) {
        m.pillarT = w.time + 9;
        setPose(a, 'windup', 0.9, 'pillar');
        placePillar(a, w, 0);
        return;
      }
      m.nextAtk = w.time + 0.3;
    }
    if (a.phase === 2) {
      // he backs off to have room for his run
      if (d < 4.5) {
        steer(a, w, wrapAngle(py + Math.PI), a.def.speed * 0.6);
        a.faceYaw = py;
        loco(a, 'walk');
      } else if (d > 9) {
        steer(a, w, py, a.def.speed * 0.8);
        loco(a, 'walk');
      } else {
        stop(a);
        face(a, py);
        loco(a, 'idle');
      }
      return;
    }
    if (w.time >= m.nextAtk) {
      const r = w.rand();
      m.lockY = py;
      if (d < 5 && r < 0.75) {
        setPose(a, 'windup', 0.9, 'cleave');
        telegraph(a, w, 'cone', a.x, a.z, py, 5.5, Math.PI, 0.9, true);
        return;
      }
      // the bash is also his shove at one who hugs him (order 8.3: one of his two kinds' moves, seen by all)
      if (d <= 10 && r < 0.85) {
        setPose(a, 'windup', 0.7, 'shield_bash');
        telegraph(a, w, 'line', a.x, a.z, py, Math.min(d + 1.5, 9), 2.4, 0.7);
        return;
      }
      if (w.time > m.pillarT) {
        m.pillarT = w.time + 9;
        setPose(a, 'windup', 0.9, 'pillar');
        placePillar(a, w, 0);
        return;
      }
      m.nextAtk = w.time + 0.3;
    }
    if (d > 2.8) {
      steer(a, w, py, a.def.speed * 0.8);
      loco(a, 'walk');
    } else {
      stop(a);
      face(a, py);
      loco(a, 'idle');
    }
  },
};

// ================================================================ Altyn Khan

/**
 * Phase 3 gallop-duel loop: from the east foot of the Great Mound north past
 * the eastern mounds, across the Kings Road, west along the open steppe,
 * south down the western edge of the Field of Kings, east between the mounds
 * and the river terrace (through the Circle of the Watchers on a chord that
 * threads two gaps between its stones, well north of the altar), and back up
 * the eastern edge. ~611 m, slopes < 17
 * deg, no water or forest (checked in tests/ai.test.ts).
 */
export const KHAN_ROUTE: readonly P2[] = [
  { x: 214, z: 92 }, { x: 216, z: 60 }, { x: 234, z: 40 }, { x: 232, z: 15 }, { x: 196, z: 12 }, { x: 168, z: 2 },
  { x: 150, z: -20 }, { x: 115, z: -25 }, { x: 72, z: -8 }, { x: 62, z: 30 }, { x: 66, z: 78 }, { x: 76, z: 112 },
  { x: 100, z: 117 }, { x: 135, z: 118 }, { x: 155, z: 130 }, { x: 178, z: 132.3 }, { x: 202, z: 132.3 }, { x: 222, z: 127 }, { x: 240, z: 116 }, { x: 240, z: 95 },
];

const VOLLEY = [-0.3, -0.15, 0, 0.15, 0.3];

/** How far from his mound the Khan follows a rider in phase 2 (the Field of Kings; the camp's edge is 130 m off). */
const KHAN_FIELD = 118;

/** Player in the khan's riding frame. */
const KF = { along: 0, lat: 0 };
function kframe(a: Actor, w: AiWorld): void {
  const dx = w.player.x - a.x;
  const dz = w.player.z - a.z;
  const sx = Math.sin(a.mem.hd);
  const sz = Math.cos(a.mem.hd);
  KF.along = dx * sx + dz * sz;
  KF.lat = dx * sz - dz * sx;
}

function nearestWaypoint(x: number, z: number): number {
  let best = 0;
  let bd = Infinity;
  for (let i = 0; i < KHAN_ROUTE.length; i++) {
    const d = Math.hypot(KHAN_ROUTE[i].x - x, KHAN_ROUTE[i].z - z);
    if (d < bd) {
      bd = d;
      best = i;
    }
  }
  return best;
}

/**
 * Chapter 16 (order 8.4): at the horn the game sends him off the loop for the South Road, by the ford (mem.south 1),
 * along this. At the ford the game looks for the herd across his path: across, he is turned and held at bay in it
 * (mem.south 2, circling `KHAN_BAY`); not, the game wheels him back onto the loop (mem.south 0) and sends him again.
 */
export const KHAN_SOUTH: readonly P2[] = [{ x: 30, z: 70 }, { x: -7, z: 82 }, { x: -9, z: 114 }, { x: -5, z: 142 }, { x: -3, z: 160 }];
/** The ford's end of his run: where the herd must be across his path. */
export const KHAN_FORD: P2 = KHAN_SOUTH[KHAN_SOUTH.length - 1];
/** Held at bay: he circles here, this far out, at this share of his pace. */
export const KHAN_BAY = { x: -3, z: 150, r: 7, band: 0.55 } as const;
/** His share of health at which he bursts out of the mound (phase 2), and at which the last ride begins (phase 3). */
export const KHAN_PHASE = { burst: 0.6, ride: 0.28 } as const;

/** The horn: off the loop for the South Road. */
export function khanToFord(a: Actor): void {
  a.mem.south = 1;
  a.mem.swp = 0;
}
/** Missed at the ford: he wheels back onto the loop, at its nearest point. */
export function khanWheel(a: Actor): void {
  a.mem.south = 0;
  a.mem.wp = nearestWaypoint(a.x, a.z);
  a.mem.wp0 = a.mem.wp;
}
/** Turned at the ford: held at bay there. */
export function khanAtBay(a: Actor): void {
  a.mem.south = 2;
}

function khanSouth(a: Actor, w: AiWorld, dt: number): void {
  const m = a.mem;
  if (m.south === 2) {
    const ang = Math.atan2(a.x - KHAN_BAY.x, a.z - KHAN_BAY.z) + 0.6;
    const tx = KHAN_BAY.x + Math.sin(ang) * KHAN_BAY.r;
    const tz = KHAN_BAY.z + Math.cos(ang) * KHAN_BAY.r;
    ride(a, w, tx, tz, a.def.speed * KHAN_BAY.band, dt, 6);
    return;
  }
  let wp = KHAN_SOUTH[m.swp];
  if (m.swp < KHAN_SOUTH.length - 1 && Math.hypot(wp.x - a.x, wp.z - a.z) < 10) wp = KHAN_SOUTH[++m.swp];
  const band = w.time - m.spurT < 1.6 ? 1.1 : 0.85;
  ride(a, w, wp.x, wp.z, a.def.speed * band, dt, 6);
}

/** Phase 3: run the loop with rubber-banding against the player. */
function khanRun(a: Actor, w: AiWorld, dt: number): void {
  const m = a.mem;
  if (m.south) {
    khanSouth(a, w, dt);
    return;
  }
  let wp = KHAN_ROUTE[m.wp];
  if (Math.hypot(wp.x - a.x, wp.z - a.z) < 12) {
    m.wp = (m.wp + 1) % KHAN_ROUTE.length;
    if (m.wp === m.wp0) m.laps++;
    wp = KHAN_ROUTE[m.wp];
  }
  // pinned (a bank between him and his line, a rider's horse across his nose): a horse that has not gone a stride in
  // a breath and a half stops picking its way and goes straight at the line, up a bank no living horse would take
  // (mem.sureT: see the mover in encounters); pinned even so, he takes the next leg
  if (w.time - m.stT > 1.5) {
    if (m.stT > 0 && Math.hypot(a.x - m.stX, a.z - m.stZ) < 0.8) {
      if (w.time < m.sureT) {
        m.wp = (m.wp + 1) % KHAN_ROUTE.length;
        wp = KHAN_ROUTE[m.wp];
      }
      m.sureT = w.time + 5;
    }
    m.stX = a.x;
    m.stZ = a.z;
    m.stT = w.time;
  }
  kframe(a, w);
  // He is run down, not outrun: level with a rider he holds a pace a canter loses and a gallop beats, so the
  // chase is won in bursts of the horse's wind; the further the rider falls behind, the more he eases, until
  // even a blown horse at a canter closes on him. Only a rider who gets ahead makes him spur on.
  let band = 0.75;
  if (canEngage(a, w)) {
    const gap = Math.hypot(w.player.x - a.x, w.player.z - a.z);
    const back = Math.min(1, Math.max(0, (gap - 8) / 22));
    band = KF.along > 2 && gap < 30 ? 1.1 : 0.82 - 0.26 * back;
  }
  // struck, he spurs: the rider gets a blow or two and must run him down again (level with him the whole
  // quarter of his life went in six seconds and there was no ride at all)
  if (w.time - m.spurT < 1.6) band = 1.3;
  m.band += (band - m.band) * Math.min(1, (band > m.band ? 5 : 1.5) * dt);
  if (w.time < m.sureT) rideOn(a, a.def.speed * m.band, dt, Math.atan2(wp.x - a.x, wp.z - a.z));
  else ride(a, w, wp.x, wp.z, a.def.speed * m.band, dt, 6);
}

/**
 * The Khan out of his mound and in the saddle (phase 2). Used at the burst, and when he is brought back after the
 * rider fell with the mound already broken: he does not go back to sleep in a chamber that no longer holds him.
 */
export function khanAbroad(a: Actor, time: number): void {
  const m = a.mem;
  a.phase = 2;
  a.mounted = true;
  a.invulnerable = false;
  m.awake = 1;
  m.hd = a.yaw;
  m.spd = 0;
  m.p2T = time;
  m.nextAtk = time + 2;
  m.mode = MODE.combat;
  loco(a, 'run');
}

function khanSummon(a: Actor, w: AiWorld, id: string, n: number, bound: number): void {
  const py = a.mem.hd;
  for (let k = 0; k < n; k++) {
    // either side of him, and further back for each pair
    const s = k % 2 === 0 ? 1 : -1;
    const back = Math.floor(k / 2) * 4;
    summonAdd(a, w, id, a.x + Math.cos(py) * 5 * s - Math.sin(py) * back, a.z - Math.sin(py) * 5 * s - Math.cos(py) * back, a.group + '+', bound);
  }
}

function khanAction(a: Actor, w: AiWorld, dt: number): void {
  const m = a.mem;
  const p = w.player;
  const d = pDist(a, w);
  const py = pYaw(a, w);
  const mounted = a.phase >= 2;
  // movement first: on horseback the horse never stops
  if (a.phase === 3) khanRun(a, w, dt);
  else if (mounted && a.pose !== 'charge') {
    if (a.attack === 'lance' && a.pose === 'windup') rideOn(a, a.def.speed * 0.85, dt);
    else if (a.attack === 'lance' && a.pose === 'run') {
      if (d < 12) ride(a, w, a.x + Math.sin(m.hd) * 20, a.z + Math.cos(m.hd) * 20, 10, dt);
      else ride(a, w, p.x, p.z, 11, dt);
    } else if (a.attack === 'lance' && a.pose === 'recover') rideOn(a, a.def.speed * 0.8, dt);
    else khanCircle(a, w, dt);
  }

  switch (a.pose) {
    case 'special':
      if (!mounted) stop(a);
      a.invulnerable = true;
      if (poseDone(a)) {
        a.invulnerable = false;
        if (a.attack === 'awaken') {
          m.awake = 1;
          m.mode = MODE.combat;
          m.nextAtk = w.time + 0.8;
          loco(a, 'walk');
        } else if (a.attack === 'burst') {
          // the mound is broken; we are outside now, on a golden horse
          khanAbroad(a, w.time);
        }
      }
      return;
    case 'howl':
      if (!mounted) {
        stop(a);
        face(a, py, 3);
      }
      if (a.attack === 'summon' && at(a, 0.5)) {
        w.cue(a, 'summon', a.x, a.z);
        // the Forty who still ride (order 8.5: mem.forty, from the hoards put back; V1's two if the game says nothing)
        if (mounted) khanSummon(a, w, 'ghost', m.forty >= 0 ? m.forty : 2, 1);
        else khanSummon(a, w, 'wight_gilded', 2, 0);
      }
      if (poseDone(a)) loco(a, mounted ? 'run' : 'walk');
      return;
    case 'run':
      if (a.attack === 'lance') {
        if (d >= 10 && d < 34 && Math.abs(angleDelta(m.hd, py)) < 0.3) {
          setPose(a, 'windup', 0.7, 'lance');
          telegraph(a, w, 'line', a.x, a.z, m.hd, d + 12, 2.6, 0.7);
        } else if (poseDone(a)) {
          loco(a, 'run');
          m.nextAtk = w.time + 0.8;
        }
      }
      return;
    case 'windup':
      if (!mounted) {
        stop(a);
        if (a.attack === 'combo') face(a, py, 6);
        else face(a, m.lockY, 4);
      }
      if (poseDone(a)) {
        switch (a.attack) {
          case 'leap_slam': {
            rel(a, m.tx, m.tz);
            m.lv = Math.min(20, R.d / 0.8);
            m.lockY = R.yaw;
            setPose(a, 'leap', 0.8, 'leap_slam');
            break;
          }
          case 'lance':
            m.chit = 0;
            setPose(a, 'charge', 3, 'lance');
            break;
          case 'gold_wave':
            m.whit = 0;
            setPose(a, 'strike', a.phase === 3 ? 0.8 : 0.5, 'gold_wave');
            break;
          default:
            setPose(a, 'strike', 0.25, a.attack);
        }
      }
      return;
    case 'leap':
      a.lift = 3 * Math.sin((Math.PI * a.poseT) / a.poseDur);
      a.vx = Math.sin(m.lockY) * m.lv;
      a.vz = Math.cos(m.lockY) * m.lv;
      a.faceYaw = m.lockY;
      if (poseDone(a)) setPose(a, 'strike', 0.2, 'leap_slam');
      return;
    case 'charge': {
      rideOn(a, a.def.speed, dt);
      kframe(a, w);
      if (!m.chit && KF.along > -0.5 && KF.along < 3.4 && Math.abs(KF.lat) < 2.6) {
        m.chit = 1;
        strike(a, w, 'thrust', 3.6, 1.4, 1.6, 8, p.mounted && w.rand() < 0.5);
      }
      if (KF.along < -7 || poseDone(a)) setPose(a, 'recover', 0.7, 'lance');
      return;
    }
    case 'aim':
      if (poseDone(a)) {
        if (a.attack === 'volley') {
          const t = d / 36;
          predict(w, t * 0.7);
          rel(a, P.x, P.z);
          for (let k = 0; k < VOLLEY.length; k++) {
            const y = R.yaw + VOLLEY[k];
            shoot(a, w, 'arrow', 36, 0.8, 2.2, a.x + Math.sin(y) * R.d, p.y + 1.1, a.z + Math.cos(y) * R.d, 7);
          }
        } else {
          m.parth = 1 - m.parth;
          if (m.parth) shootAtPlayer(a, w, 'arrow', 38, 1, 2.2, 6, 0.8, 0.8);
          else shootAtPlayer(a, w, 'spirit', 12, 1.1, 2.2, 0, 0.5, 0.4);
        }
        setPose(a, 'recover', 0.35, a.attack);
      }
      return;
    case 'strike':
      switch (a.attack) {
        case 'combo':
          if (a.poseT < 0.2) steer(a, w, a.faceYaw, 4, false);
          else stop(a);
          if (at(a, 0)) strike(a, w, 'slash', 2.9, 1.8, m.combo === 3 ? 1.3 : 0.9, m.combo === 3 ? 6 : 2);
          break;
        case 'leap_slam':
          stop(a);
          if (at(a, 0)) {
            strikeAt(a, w, 'slam', m.tx, m.tz, 4, 1.5, 8);
            w.cue(a, 'slam', m.tx, m.tz);
          }
          break;
        case 'gold_wave':
          if (!mounted) stop(a);
          if (a.phase === 3) {
            // laid across the path behind: lands all at once
            if (at(a, 0.6)) {
              w.cue(a, 'gold_wave', m.wx, m.wz);
              strikeLine(a, w, 'shockwave', m.wx, m.wz, m.wy, 14, 2.4, 1.3, 6);
            }
          } else {
            // a travelling wave: four authored hits along the line
            for (let k = 0; k < 4; k++) {
              if (at(a, k * 0.12)) {
                if (k === 0) w.cue(a, 'gold_wave', m.wx, m.wz);
                if (!m.whit && strikeLine(a, w, 'shockwave', m.wx, m.wz, m.wy, 14, 2.4, 1.3, 6, k / 4, (k + 1) / 4)) m.whit = 1;
              }
            }
          }
          break;
        case 'side_slash':
          if (at(a, 0)) {
            const k = Math.min(2.4, d * 0.5);
            strikeAt(a, w, 'slash', a.x + Math.sin(py) * k, a.z + Math.cos(py) * k, 2.6, 1.2, 6, p.mounted && w.rand() < 0.3);
          }
          break;
      }
      if (poseDone(a)) {
        if (a.attack === 'combo' && m.combo < 3) {
          m.combo++;
          setPose(a, 'windup', m.combo === 3 ? 0.45 : 0.4, 'combo');
        } else {
          setPose(a, 'recover', a.attack === 'combo' ? 0.9 : a.attack === 'leap_slam' ? 1.0 : mounted ? 0.4 : 0.8, a.attack);
        }
      }
      return;
    case 'recover':
      if (!mounted) stop(a);
      if (poseDone(a)) {
        loco(a, mounted ? 'run' : 'walk');
        const c = a.phase === 3 ? rr(w, 2.0, 3.2) : a.phase === 2 ? rr(w, 1.2, 2.4) : rr(w, 0.6, 1.4);
        m.nextAtk = w.time + c;
      }
      return;
    default:
      if (poseDone(a) || a.poseDur === 0) loco(a, mounted ? 'run' : 'walk');
  }
}

function khanCircle(a: Actor, w: AiWorld, dt: number): void {
  const m = a.mem;
  const p = w.player;
  // nobody to fight, or the rider has left the Field of Kings: he walks his horse round his mound and waits.
  // He is not drawn off his own ground (a rider led him 150 m west and fought him among the yurts of Aq Bulaq)
  if (!canEngage(a, w) || Math.hypot(p.x - a.homeX, p.z - a.homeZ) > KHAN_FIELD) {
    m.pang += (3 / 20) * dt;
    const back = Math.hypot(a.x - a.homeX, a.z - a.homeZ) > 40;
    ride(a, w, a.homeX + Math.sin(m.pang) * 20, a.homeZ + Math.cos(m.pang) * 20, back ? a.def.speed * 0.8 : 3, dt);
    return;
  }
  const d = pDist(a, w);
  if (d > 60) {
    ride(a, w, p.x, p.z, a.def.speed, dt);
    return;
  }
  const th = Math.atan2(a.x - p.x, a.z - p.z) + m.dir * 0.55;
  ride(a, w, p.x + Math.sin(th) * m.ring, p.z + Math.cos(th) * m.ring, 9, dt, 6);
}

/** Lay a gold-wave line telegraph and remember it in mem.wx/wz/wy. */
function waveToward(a: Actor, w: AiWorld, yaw: number, dur: number): void {
  const m = a.mem;
  m.wx = a.x;
  m.wz = a.z;
  m.wy = yaw;
  telegraph(a, w, 'line', m.wx, m.wz, m.wy, 14, 2.4, dur);
}

function khanChoose1(a: Actor, w: AiWorld): void {
  const m = a.mem;
  const d = pDist(a, w);
  const py = pYaw(a, w);
  if (w.time < m.nextAtk) return;
  m.lockY = py;
  if (d < 3.8) {
    m.combo = 1;
    setPose(a, 'windup', 0.6, 'combo');
  } else if (d >= 5 && d <= 14 && w.rand() < 0.5) {
    m.tx = w.player.x;
    m.tz = w.player.z;
    setPose(a, 'windup', 0.7, 'leap_slam');
    telegraph(a, w, 'circle', m.tx, m.tz, 0, 4, 0, 0.7 + 0.8);
  } else if (d >= 4 && w.time > m.waveT) {
    m.waveT = w.time + 7;
    setPose(a, 'windup', 0.9, 'gold_wave');
    waveToward(a, w, py, 1.1);
  } else m.nextAtk = w.time + 0.3;
}

function khanChoose2(a: Actor, w: AiWorld): void {
  const m = a.mem;
  const d = pDist(a, w);
  const py = pYaw(a, w);
  if (w.time < m.nextAtk || !canEngage(a, w)) return;
  if (Math.hypot(w.player.x - a.homeX, w.player.z - a.homeZ) > KHAN_FIELD) return; // off his ground: he waits
  const r = w.rand();
  if (r < 0.45) {
    setPose(a, 'run', 4, 'lance');
  } else if (r < 0.75 && d < 34) {
    setPose(a, 'aim', 1.0, 'volley');
    telegraph(a, w, 'cone', a.x, a.z, py, Math.min(34, d + 6), 0.7, 1.0);
  } else if (d < 16 && w.time > m.waveT) {
    m.waveT = w.time + 6;
    setPose(a, 'windup', 0.9, 'gold_wave');
    waveToward(a, w, py, 1.1);
  } else m.nextAtk = w.time + 0.4;
}

function khanChoose3(a: Actor, w: AiWorld): void {
  const m = a.mem;
  if (w.time < m.nextAtk || !canEngage(a, w)) return;
  const d = pDist(a, w);
  const py = pYaw(a, w);
  kframe(a, w);
  if (Math.abs(KF.along) < 4 && Math.abs(KF.lat) > 1.2 && Math.abs(KF.lat) < 5.5) {
    setPose(a, 'windup', 0.5, 'side_slash');
    telegraph(a, w, 'cone', a.x, a.z, py, 4.8, 1.4, 0.5, true);
  } else if (KF.along < -8 && d < 40 && w.time > m.waveT) {
    m.waveT = w.time + 6;
    // across the path behind him
    const cx = a.x - Math.sin(m.hd) * 12;
    const cz = a.z - Math.cos(m.hd) * 12;
    const perp = m.hd + Math.PI * 0.5;
    m.wx = cx - Math.sin(perp) * 7;
    m.wz = cz - Math.cos(perp) * 7;
    m.wy = perp;
    telegraph(a, w, 'line', m.wx, m.wz, m.wy, 14, 2.4, 1.2);
    setPose(a, 'windup', 0.6, 'gold_wave');
  } else if (KF.along < -5 && d < 45) {
    setPose(a, 'aim', 0.7, 'parthian');
    telegraph(a, w, 'line', a.x, a.z, py, d, 0.6, 0.7);
  } else m.nextAtk = w.time + 0.3;
}

export const khan: Arch = {
  armor: true,
  turn: 5,
  boss: true,
  arena: 12,
  init(a) {
    const m = a.mem;
    fill(m, 'awake', 0);
    fill(m, 'sumW', 0);
    fill(m, 'sumG', 0);
    fill(m, 'wp', 0);
    fill(m, 'wp0', 0);
    fill(m, 'laps', 0);
    fill(m, 'south', 0);
    fill(m, 'forty', -1);
    fill(m, 'swp', 0);
    fill(m, 'band', 1);
    fill(m, 'stX', 0);
    fill(m, 'stZ', 0);
    fill(m, 'stT', 0);
    fill(m, 'sureT', 0);
    fill(m, 'spurT', -99);
    fill(m, 'p2T', 0);
    fill(m, 'waveT', 0);
    fill(m, 'parth', 0);
    fill(m, 'lockY', 0);
    fill(m, 'lv', 0);
    fill(m, 'tx', a.x);
    fill(m, 'tz', a.z);
    fill(m, 'wx', a.x);
    fill(m, 'wz', a.z);
    fill(m, 'wy', 0);
    fill(m, 'chit', 0);
    fill(m, 'whit', 0);
    fill(m, 'pang', 0);
    fill(m, 'dir', 1);
    fill(m, 'ring', 15);
    a.phase = Math.max(1, a.phase);
    if (a.phase === 1 && !m.awake) {
      setPose(a, 'sleep');
      a.invulnerable = true;
    }
  },
  hit(a, w) {
    const m = a.mem;
    if (a.phase === 3 && w.time - m.spurT > 3.4) m.spurT = w.time;
  },
  think(a, w, dt) {
    const m = a.mem;
    a.superArmor = true;

    // ---- phase gates
    if (a.phase === 1 && m.awake && a.hp <= KHAN_PHASE.burst * a.maxHp && a.attack !== 'burst') {
      w.flag('khan:phase2');
      w.cue(a, 'phase2', a.x, a.z);
      a.invulnerable = true;
      stop(a);
      setPose(a, 'special', 6, 'burst');
      return;
    }
    if (a.phase === 2 && a.hp <= KHAN_PHASE.ride * a.maxHp) {
      w.flag('khan:phase3');
      w.cue(a, 'phase3', a.x, a.z);
      a.phase = 3;
      a.mounted = true;
      a.invulnerable = false;
      const i = nearestWaypoint(a.x, a.z);
      m.wp = (i + 1) % KHAN_ROUTE.length;
      m.wp0 = m.wp;
      m.band = 1;
      // wherever the fight had drifted (the river flats, under a bank), he goes straight to his line
      m.sureT = w.time + 6;
      m.spurT = w.time;
      // the sun is on him now: every blow at the gallop bites half again as deep, and the last ride is short and hard
      m.exposed = 1;
      m.nextAtk = w.time + 2;
      m.mode = MODE.combat;
      loco(a, 'run');
    }

    if (isBusy(a.pose) || a.attack !== '') {
      khanAction(a, w, dt);
      return;
    }

    if (a.phase === 1) {
      if (!m.awake) {
        a.invulnerable = true;
        stop(a);
        loco(a, 'sleep');
        if (m.provoked || senses(a, w, Math.min(a.def.aggro, 16), 16)) {
          setPose(a, 'special', 3, 'awaken');
          w.cue(a, 'awaken', a.x, a.z);
        }
        return;
      }
      if (!canEngage(a, w)) {
        // the challenger left or fell: back to the throne, back to sleep
        m.mode = MODE.idle;
        if (goTo(a, w, a.homeX, a.homeZ, 3) < 1) {
          // the gold closes over a quarter of what was cut from him: every attempt starts further on than the last
          // (at a half, a rider who cut 2,000 a life stood still at 10,000 for ever)
          mend(a);
          m.awake = 0;
          setPose(a, 'sleep');
        } else loco(a, 'walk');
        return;
      }
      m.mode = MODE.combat;
      if (!m.sumW && a.hp <= 0.8 * a.maxHp) {
        m.sumW = 1;
        setPose(a, 'howl', 1.6, 'summon');
        return;
      }
      const d = pDist(a, w);
      const py = pYaw(a, w);
      if (d > 3) {
        steer(a, w, py, d > 8 ? 5.5 : 3.2);
        loco(a, d > 8 ? 'run' : 'walk');
      } else {
        stop(a);
        face(a, py);
        loco(a, 'idle');
      }
      khanChoose1(a, w);
      return;
    }

    m.mode = canEngage(a, w) ? MODE.combat : MODE.idle;
    if (a.phase === 2) {
      khanCircle(a, w, dt);
      loco(a, 'run');
      if (!m.sumG && (a.hp <= 0.45 * a.maxHp || w.time > m.p2T + 8) && canEngage(a, w)) {
        m.sumG = 1;
        setPose(a, 'howl', 1.4, 'summon');
        return;
      }
      khanChoose2(a, w);
      return;
    }
    khanRun(a, w, dt);
    loco(a, 'run');
    khanChoose3(a, w);
  },
};
