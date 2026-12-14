// Wolves, leopards and boars.

import { angleDelta, clamp } from '../../core/math.ts';
import {
  type Arch, type Board, MODE, P, R, TAU, at, begin, board, eachAlly, face, fill, goTo, idHash, isBusy, loco, pDist,
  pYaw, poseDone, predict, rel, rr, senses, separate, setPose, steer, stop, strike, strikeAt, summonAdd, telegraph, windup,
} from './common.ts';
import type { Actor, AiWorld } from './types.ts';

const night = (w: AiWorld): boolean => w.phase === 'night' || w.phase === 'dusk';

/** Idle wandering round home: sleep (by day), amble, look about. */
function wander(a: Actor, w: AiWorld, sleepChance: number, walkSpeed: number, restPose: 'idle' | 'sleep' | 'stalk' = 'idle'): void {
  const m = a.mem;
  if (w.time >= m.next) {
    const r = w.rand();
    if (r < sleepChance) {
      setPose(a, 'sleep');
      m.walking = 0;
      m.next = w.time + rr(w, 10, 25);
    } else if (r < sleepChance + (1 - sleepChance) * 0.6) {
      const ang = w.rand() * TAU;
      const rad = Math.sqrt(w.rand()) * Math.max(2, a.homeR);
      m.wx = a.homeX + Math.sin(ang) * rad;
      m.wz = a.homeZ + Math.cos(ang) * rad;
      m.walking = 1;
      m.next = w.time + rr(w, 6, 12);
    } else {
      m.walking = 0;
      loco(a, restPose);
      m.next = w.time + rr(w, 3, 7);
    }
  }
  if (m.walking) {
    loco(a, 'walk');
    if (goTo(a, w, m.wx, m.wz, walkSpeed) < 0.6) {
      m.walking = 0;
      loco(a, restPose);
    }
  } else stop(a);
}

// ================================================================ wolf

const isMother = (a: Actor): boolean => a.def.id === 'grey_mother';

/**
 * The least a wolf holds its windup, s (Gate 4, B6; DECISIONS fe6ea7e): a first bite, lunge or snap 0.6, a combo's
 * next bite 0.45, so its stare can be seen and answered. (Below level 4, FAIR_WINDUP holds every windup longer.)
 */
export const WOLF_TELL = { first: 0.6, next: 0.45 };
/**
 * Where a wolf winds up (Gate 4, B6): where the lens shows it. src/play/fair.ts marks a beast the picture does not
 * show (mem.lensOff: out of the picture, behind the rider's body, under the right thumb) and the way round him to
 * where it would be seen (mem.lensAng); a wolf that is due to attack circles that way first, and winds up off the
 * picture only after `wait` s of it (then it is heard first, fair.ts).
 */
export const WOLF_LENS = { wait: 3, run: 1.8 };
/** Whether the picture hides this wolf and it has not waited out WOLF_LENS.wait for it. */
function lensHides(a: Actor, w: AiWorld): boolean {
  const m = a.mem;
  if (!m.lensOff) return false;
  return w.time - (m.lensWait || w.time) < WOLF_LENS.wait;
}

/** Cadence multiplier: smaller = attacks more often. */
function wolfCadence(a: Actor, b: Board, w: AiWorld): number {
  let c = a.def.tier === 'elite' ? 0.75 : a.def.tier === 'rare' ? 0.85 : 1;
  if (b.buffUntil > w.time) c *= 0.6;
  return c;
}

function wakeWolf(o: Actor, w: AiWorld): void {
  if (o.mem.mode !== MODE.idle) return;
  o.mem.mode = MODE.alert;
  setPose(o, 'alert', rr(w, 0.3, 0.7));
}

function wolfNotice(a: Actor, w: AiWorld, b: Board): void {
  a.mem.mode = MODE.alert;
  setPose(a, 'alert', a.mem.provoked ? 0.35 : 0.7);
  b.alarmT = w.time;
  b.alarmX = w.player.x;
  b.alarmZ = w.player.z;
}

function wolfEnterCombat(a: Actor, w: AiWorld): void {
  const m = a.mem;
  m.mode = MODE.combat;
  m.ang = Math.atan2(a.x - w.player.x, a.z - w.player.z) + (idHash(a, 3) - 0.5);
  m.nextAtk = Math.max(m.nextAtk, w.time + rr(w, 0.4, 1.6));
  loco(a, 'run');
}

function wolfAction(a: Actor, w: AiWorld, b: Board): void {
  const m = a.mem;
  const p = w.player;
  const d = pDist(a, w);
  const py = pYaw(a, w);
  const cad = wolfCadence(a, b, w);
  switch (a.pose) {
    case 'alert':
      stop(a);
      face(a, py);
      if (poseDone(a)) {
        if (w.time - b.howlT > 25) {
          setPose(a, 'howl', 1.5, 'howl');
          b.howlT = w.time;
          w.cue(a, 'howl', a.x, a.z);
          eachAlly(a, w, 50, wakeWolf);
        } else wolfEnterCombat(a, w);
      }
      return;
    case 'howl':
      stop(a);
      face(a, py);
      if (a.attack === 'summon' && at(a, 0.4)) {
        w.cue(a, 'howl', a.x, a.z);
        const sx = Math.cos(py) * 7;
        const sz = -Math.sin(py) * 7;
        summonAdd(a, w, 'wolf_hunter', a.x + sx, a.z + sz, a.group);
        summonAdd(a, w, 'wolf_hunter', a.x - sx, a.z - sz, a.group);
      }
      if (a.attack === 'rally' && at(a, 0.3)) {
        w.cue(a, 'howl', a.x, a.z);
        b.buffUntil = w.time + 10;
      }
      if (poseDone(a)) wolfEnterCombat(a, w);
      return;
    case 'run':
      if (a.attack === 'bite') {
        // approach to bite range holding the token: on the side of him the lens sees, where it hides the wolf
        const hid = lensHides(a, w);
        if (hid) goTo(a, w, p.x + Math.sin(m.lensAng) * WOLF_LENS.run, p.z + Math.cos(m.lensAng) * WOLF_LENS.run, a.def.speed);
        else goTo(a, w, p.x, p.z, a.def.speed);
        if (d <= 2.4 && !hid) windup(a, w, WOLF_TELL.first, 'bite');
        else if (poseDone(a)) {
          loco(a, 'stalk');
          m.nextAtk = w.time + 0.5;
        }
      } else if (a.attack === 'feint') {
        const out = a.poseT > 0.3;
        steer(a, w, out ? py + Math.PI : py, out ? 4 : 6, false);
        face(a, py);
        if (poseDone(a)) loco(a, 'stalk');
      }
      return;
    case 'windup':
      // the stare (Gate 4, B6): it stops, its head on him, and holds so till it springs
      face(a, py, 10);
      if (m.along) wolfAlongside(a, w, dt0);
      else stop(a);
      if (poseDone(a)) {
        if (a.attack === 'lunge') {
          predict(w, 0.25);
          rel(a, P.x, P.z);
          m.lv = clamp(R.d - 1.0, 3, a.def.tier === 'normal' ? 7.5 : 8.5) / 0.5;
          m.ly = R.yaw;
          setPose(a, 'leap', 0.5, 'lunge');
        } else setPose(a, 'strike', 0.25, a.attack);
      }
      return;
    case 'leap':
      a.lift = 0.8 * Math.sin((Math.PI * a.poseT) / a.poseDur);
      a.vx = Math.sin(m.ly) * m.lv;
      a.vz = Math.cos(m.ly) * m.lv;
      a.faceYaw = m.ly;
      if (at(a, 0.35)) strike(a, w, 'bite', 2.2, 1.4, 1.25, 3);
      if (poseDone(a)) {
        setPose(a, 'recover', 0.65, 'lunge');
        m.nextAtk = w.time + cad * rr(w, 1.8, 3.4);
      }
      return;
    case 'strike':
      if (at(a, 0)) {
        if (a.attack === 'snap') {
          // snap at the horse beside us: a circle between wolf and player
          const k = Math.min(1.4, d * 0.5);
          strikeAt(a, w, 'bite', a.x + Math.sin(py) * k, a.z + Math.cos(py) * k, 1.8, 0.8, 1);
        } else strike(a, w, 'bite', 2.5, 1.6, a.attack === 'combo' && m.combo === 3 ? 1.3 : 1, 2);
      }
      if (m.along) wolfAlongside(a, w, dt0);
      else if (a.poseT < 0.15) steer(a, w, a.faceYaw, 5, false);
      else stop(a);
      if (poseDone(a)) {
        if (a.attack === 'combo' && m.combo < 3) {
          m.combo++;
          windup(a, w, WOLF_TELL.next, 'combo');
        } else {
          setPose(a, 'recover', a.attack === 'combo' ? 0.8 : a.attack === 'snap' ? 0.4 : 0.5, a.attack);
          m.nextAtk = w.time + cad * rr(w, 1.6, 3.2);
        }
      }
      return;
    case 'recover':
      if (m.along) wolfAlongside(a, w, dt0);
      else {
        // back-pedal out of reach
        steer(a, w, py + Math.PI, 3.5, false);
        face(a, py);
      }
      if (poseDone(a)) {
        m.along = 0;
        loco(a, 'stalk');
      }
      return;
    default:
      if (poseDone(a) || a.poseDur === 0) loco(a, 'stalk');
  }
}

let dt0 = 1 / 60;

/** Run beside a galloping rider, matching speed. */
/**
 * Where a wolf runs on a horse at speed (order 4.5a; V2-PLAN 4: wolves come from behind for the hocks): off his
 * quarter, `HOCKS.back` m behind the rider and `HOCKS.side` m out on its own side. A wolf still ahead of the horse
 * keeps wide of his line (`HOCKS.wide` m out) while it drops back, so it never crosses in front of him.
 */
export const HOCKS = { back: 1.9, side: 1.3, wide: 4 };

function wolfAlongside(a: Actor, w: AiWorld, dt: number): void {
  const m = a.mem;
  const p = w.player;
  const sp = Math.max(0.1, p.speed);
  const fx = p.vx / sp;
  const fz = p.vz / sp;
  const px = fz;
  const pz = -fx;
  // ahead of his hocks still: keep wide of his line while dropping back to them
  const ahead = (a.x - p.x) * fx + (a.z - p.z) * fz > -HOCKS.back * 0.5;
  const out = ahead ? HOCKS.wide : HOCKS.side;
  const tx = p.x + px * out * m.dir - fx * HOCKS.back;
  const tz = p.z + pz * out * m.dir - fz * HOCKS.back;
  const dSlot = rel(a, tx, tz);
  steer(a, w, R.yaw, Math.min(a.def.speed * 1.15, p.speed + dSlot * 1.5));
  void dt;
}

function wolfCombat(a: Actor, w: AiWorld, b: Board, dt: number): void {
  const m = a.mem;
  const p = w.player;
  const d = pDist(a, w);
  const py = pYaw(a, w);
  b.lastCombatT = w.time;

  if (isMother(a)) {
    if (!m.sum1 && a.hp < 0.6 * a.maxHp) {
      m.sum1 = 1;
      setPose(a, 'howl', 1.8, 'summon');
      return;
    }
    if (!m.sum2 && a.hp < 0.3 * a.maxHp) {
      m.sum2 = 1;
      setPose(a, 'howl', 1.8, 'summon');
      return;
    }
    if (w.time > m.rallyT) {
      m.rallyT = w.time + 20;
      setPose(a, 'howl', 1.4, 'rally');
      return;
    }
  }

  // one wolf of the pack may break and run when badly hurt
  if (!m.fled && a.def.tier === 'normal' && a.hp < 0.25 * a.maxHp) {
    m.fled = 1;
    if (b.fleeing < 0 && w.rand() < 0.5) {
      b.fleeing = a.id;
      m.mode = MODE.flee;
      m.fleeUntil = w.time + rr(w, 3.5, 5.5);
      loco(a, 'run');
      return;
    }
  }

  const cad = wolfCadence(a, b, w);
  if (p.mounted && p.speed > 6) {
    // run alongside and snap at the horse: at the hocks on the side it is already on (HOCKS)
    if (!m.along) {
      const sp = Math.max(0.1, p.speed);
      m.dir = (a.x - p.x) * (p.vz / sp) - (a.z - p.z) * (p.vx / sp) >= 0 ? 1 : -1;
    }
    m.along = 1;
    wolfAlongside(a, w, dt);
    loco(a, 'run');
    if (d < 3.4 && w.time >= m.nextAtk) {
      if (!begin(a, w, 'windup', WOLF_TELL.first, 'snap')) m.nextAtk = w.time + 0.5;
    }
    return;
  }
  m.along = 0;

  // circle at 5-7 m, facing the prey; one due to attack where the lens does not show it goes round to where it does
  const due = w.time >= m.nextAtk && d < 8.5;
  if (!due || !m.lensOff) m.lensWait = 0;
  else if (!m.lensWait) m.lensWait = w.time;
  const hid = due && lensHides(a, w);
  if (hid) m.dir = angleDelta(m.ang, m.lensAng) >= 0 ? 1 : -1;
  m.ang += ((m.dir * (hid ? 4.5 : 3.2)) / m.ring) * dt;
  if (!hid && w.rand() < dt * 0.12) m.dir = -m.dir;
  const tx = p.x + Math.sin(m.ang) * m.ring;
  const tz = p.z + Math.cos(m.ang) * m.ring;
  const dSlot = rel(a, tx, tz);
  const spd = dSlot > 4 ? a.def.speed : clamp(dSlot * 1.5, 2.2, 5);
  steer(a, w, R.yaw, spd, dSlot > 6);
  separate(a, w, 3, 2.5);
  if (dSlot <= 6) face(a, py);
  loco(a, dSlot > 4 ? 'run' : 'stalk');

  if (due && !hid) {
    let ok: boolean;
    if (isMother(a) && d < 3.5) {
      ok = begin(a, w, 'windup', WOLF_TELL.first, 'combo');
      if (ok) m.combo = 1;
    } else if (d > 4.2) ok = begin(a, w, 'windup', WOLF_TELL.first, 'lunge');
    else if (d > 2.4) ok = begin(a, w, 'run', 1.2, 'bite');
    else ok = begin(a, w, 'windup', WOLF_TELL.first, 'bite');
    if (!ok) {
      m.nextAtk = w.time + rr(w, 0.4, 0.9);
      if (w.rand() < 0.3 && d < 7) setPose(a, 'run', 0.6, 'feint');
    }
  }
}

export const wolf: Arch = {
  armor: false,
  turn: 9,
  boss: false,
  arena: 0,
  init(a, w) {
    const m = a.mem;
    fill(m, 'next', w.time + rr(w, 0, 3));
    fill(m, 'walking', 0);
    fill(m, 'wx', a.x);
    fill(m, 'wz', a.z);
    fill(m, 'ang', idHash(a) * TAU);
    fill(m, 'dir', idHash(a, 1) < 0.5 ? -1 : 1);
    fill(m, 'ring', 5 + 2 * idHash(a, 2));
    fill(m, 'fled', 0);
    fill(m, 'fleeUntil', 0);
    fill(m, 'sum1', 0);
    fill(m, 'sum2', 0);
    fill(m, 'rallyT', w.time + 8);
    fill(m, 'lv', 0);
    fill(m, 'ly', 0);
    fill(m, 'along', 0);
    if (!night(w) && a.mem.provoked !== 1) setPose(a, 'sleep');
  },
  think(a, w, dt) {
    dt0 = dt;
    const m = a.mem;
    const b = board(a.group);
    if (isBusy(a.pose) || a.attack !== '') {
      wolfAction(a, w, b);
      return;
    }
    if (m.mode === MODE.idle) {
      const sleeping = a.pose === 'sleep';
      if (m.provoked || senses(a, w, a.def.aggro * (sleeping ? 0.55 : 1), sleeping ? 3.5 : 5)) {
        wolfNotice(a, w, b);
        return;
      }
      if (w.time - b.alarmT < 2 && Math.hypot(a.x - b.alarmX, a.z - b.alarmZ) < 60) {
        wakeWolf(a, w);
        return;
      }
      wander(a, w, night(w) ? 0.1 : 0.55, 1.6);
    } else if (m.mode === MODE.flee) {
      steer(a, w, pYaw(a, w) + Math.PI, a.def.speed);
      loco(a, 'run');
      if (w.time > m.fleeUntil) {
        if (b.fleeing === a.id) b.fleeing = -1;
        wolfEnterCombat(a, w);
      }
    } else if (m.mode === MODE.alert) {
      wolfEnterCombat(a, w);
    } else wolfCombat(a, w, b, dt);
  },
};

// ================================================================ leopard

const SUB_STALK = 0;
const SUB_CIRCLE = 1;
const SUB_AWAY = 2;

/** Pick a point ~12 m away, uphill and away from the player. */
function uphillAway(a: Actor, w: AiWorld): void {
  const m = a.mem;
  const away = pYaw(a, w) + Math.PI;
  const h0 = w.heightAt(a.x, a.z);
  let best = -1e9;
  m.tx = a.x + Math.sin(away) * 10;
  m.tz = a.z + Math.cos(away) * 10;
  for (let i = 0; i < 8; i++) {
    const y = away + (i - 3.5) * 0.45;
    const x = a.x + Math.sin(y) * 12;
    const z = a.z + Math.cos(y) * 12;
    if (w.blocked(x, z)) continue;
    const s = (w.heightAt(x, z) - h0) * 1.0 - Math.abs(angleDelta(away, y)) * 2 - Math.hypot(x - a.homeX, z - a.homeZ) * 0.15;
    if (s > best) {
      best = s;
      m.tx = x;
      m.tz = z;
    }
  }
}

function leopardAction(a: Actor, w: AiWorld): void {
  const m = a.mem;
  const d = pDist(a, w);
  const py = pYaw(a, w);
  const elite = a.def.id === 'ak_bars';
  switch (a.pose) {
    case 'windup':
      face(a, py, 8);
      stop(a);
      if ((a.attack === 'pounce' || a.attack === 'rake') && poseDone(a)) {
        predict(w, 0.2);
        rel(a, P.x, P.z);
        const L = clamp(R.d - 0.8, 4, 9);
        m.lv = L / 0.6;
        m.ly = R.yaw;
        setPose(a, 'leap', 0.6, a.attack);
      } else if (poseDone(a)) setPose(a, 'strike', a.attack === 'claw' ? 0.75 : 0.3, a.attack);
      return;
    case 'leap': {
      a.lift = 1.6 * Math.sin((Math.PI * a.poseT) / a.poseDur);
      a.vx = Math.sin(m.ly) * m.lv;
      a.vz = Math.cos(m.ly) * m.lv;
      a.faceYaw = m.ly;
      if (at(a, 0.5)) {
        if (a.attack === 'rake') strikeAt(a, w, 'claw', a.x + a.vx * 0.1, a.z + a.vz * 0.1, 3.5, 1.1, 6);
        else strike(a, w, 'claw', 2.4, 1.8, 1.2, 4);
      }
      if (poseDone(a)) {
        if (elite && m.chain === 0) {
          // Ak Bars chains a second pounce, raking on landing
          m.chain = 2;
          predict(w, 0.6);
          telegraph(a, w, 'circle', P.x, P.z, 0, 3.5, 0, 0.45 + 0.6);
          setPose(a, 'windup', 0.45, 'rake');
        } else if (d < 3) {
          setPose(a, 'windup', 0.4, 'claw');
        } else {
          setPose(a, 'recover', 0.7, 'pounce');
        }
      }
      return;
    }
    case 'strike':
      stop(a);
      face(a, py, 6);
      if (a.attack === 'claw') {
        if (at(a, 0) || at(a, 0.25) || at(a, 0.5)) strike(a, w, 'claw', 2.3, 1.6, 0.45, 1.5);
      } else if (at(a, 0)) strike(a, w, 'claw', 2.3, 1.6, 0.9, 3);
      if (poseDone(a)) setPose(a, 'recover', 0.8, a.attack);
      return;
    case 'recover':
      stop(a);
      if (poseDone(a)) {
        m.chain = 0;
        m.sub = SUB_AWAY;
        m.subUntil = w.time + rr(w, 1.5, 2.5);
        uphillAway(a, w);
        loco(a, 'run');
      }
      return;
    case 'alert':
      stop(a);
      face(a, py);
      if (poseDone(a)) {
        m.mode = MODE.combat;
        m.sub = SUB_STALK;
        m.subUntil = w.time + rr(w, 3, 5);
        loco(a, 'stalk');
      }
      return;
    default:
      if (poseDone(a) || a.poseDur === 0) loco(a, 'stalk');
  }
}

function leopardCombat(a: Actor, w: AiWorld, dt: number): void {
  const m = a.mem;
  const p = w.player;
  const d = pDist(a, w);
  const py = pYaw(a, w);
  const cad = a.def.tier === 'normal' ? 1 : 0.75;

  // rushed at close range: swipe
  if (d < 3 && w.time >= m.nextAtk) {
    if (begin(a, w, 'windup', 0.45, 'swipe')) {
      m.nextAtk = w.time + cad * rr(w, 2, 3);
      return;
    }
  }
  if (m.sub === SUB_AWAY) {
    goTo(a, w, m.tx, m.tz, a.def.speed);
    loco(a, 'run');
    if (w.time > m.subUntil || Math.hypot(m.tx - a.x, m.tz - a.z) < 1.5) {
      m.sub = SUB_CIRCLE;
      m.subUntil = w.time + cad * rr(w, 2, 4);
      m.ang = Math.atan2(a.x - p.x, a.z - p.z);
    }
    return;
  }
  if (m.sub === SUB_CIRCLE) {
    m.ang += ((m.dir * 2.6) / 10) * dt;
    const tx = p.x + Math.sin(m.ang) * 10;
    const tz = p.z + Math.cos(m.ang) * 10;
    const dd = rel(a, tx, tz);
    steer(a, w, R.yaw, dd > 3 ? a.def.speed * 0.7 : 2.6, dd > 5);
    if (dd <= 5) face(a, py);
    loco(a, dd > 3 ? 'run' : 'stalk');
    if (w.time > m.subUntil) {
      m.sub = SUB_STALK;
      m.subUntil = w.time + rr(w, 3, 5);
    }
    return;
  }
  // stalk to the flank, low and slow, then pounce from 7-9 m
  const side = angleDelta(p.yaw, Math.atan2(a.x - p.x, a.z - p.z)) >= 0 ? 1 : -1;
  const fy = p.yaw + side * 1.6;
  const fx = p.x + Math.sin(fy) * 7.5;
  const fz = p.z + Math.cos(fy) * 7.5;
  const df = rel(a, fx, fz);
  if (d > 14) {
    steer(a, w, R.yaw, a.def.speed * 0.7);
    loco(a, 'run');
  } else {
    steer(a, w, R.yaw, Math.min(2.6, df * 2), false);
    face(a, py);
    loco(a, 'stalk');
  }
  if ((df < 2.5 || w.time > m.subUntil) && d > 3.5 && d < 9.5 && w.time >= m.nextAtk) {
    if (begin(a, w, 'windup', 0.6, 'pounce')) {
      m.chain = 0;
      telegraph(a, w, 'line', a.x, a.z, py, clamp(d, 4, 9), 1.4, 0.6);
      m.nextAtk = w.time + cad * rr(w, 1, 2);
    } else m.subUntil = w.time + 1;
  }
}

export const leopard: Arch = {
  armor: false,
  turn: 8,
  boss: false,
  arena: 0,
  init(a, w) {
    const m = a.mem;
    fill(m, 'next', w.time + rr(w, 0, 4));
    fill(m, 'walking', 0);
    fill(m, 'wx', a.x);
    fill(m, 'wz', a.z);
    fill(m, 'sub', SUB_STALK);
    fill(m, 'subUntil', 0);
    fill(m, 'ang', 0);
    fill(m, 'dir', idHash(a, 1) < 0.5 ? -1 : 1);
    fill(m, 'tx', a.x);
    fill(m, 'tz', a.z);
    fill(m, 'lv', 0);
    fill(m, 'ly', 0);
    fill(m, 'chain', 0);
    if (m.provoked !== 1) setPose(a, 'sleep');
  },
  think(a, w, dt) {
    const m = a.mem;
    if (isBusy(a.pose) || a.attack !== '') {
      leopardAction(a, w);
      return;
    }
    if (m.mode === MODE.idle) {
      if (m.provoked || senses(a, w, a.def.aggro * (a.pose === 'sleep' ? 0.8 : 1), 5)) {
        m.mode = MODE.alert;
        setPose(a, 'alert', 0.4);
        return;
      }
      // lie up on the crag by day, prowl a little at night
      wander(a, w, night(w) ? 0.3 : 0.75, 1.4, 'stalk');
    } else leopardCombat(a, w, dt);
  },
};

// ================================================================ boar

function boarAction(a: Actor, w: AiWorld, dt: number): void {
  const m = a.mem;
  const d = pDist(a, w);
  const py = pYaw(a, w);
  const rare = a.def.tier !== 'normal';
  switch (a.pose) {
    case 'alert':
      stop(a);
      face(a, py);
      if (poseDone(a)) {
        m.mode = MODE.combat;
        m.nextAtk = w.time + rr(w, 0.2, 0.8);
        loco(a, 'run');
      }
      return;
    case 'windup':
      stop(a);
      if (a.attack === 'charge') face(a, m.cy, 6);
      else face(a, py, 6);
      if (poseDone(a)) {
        if (a.attack === 'charge') {
          m.cd = 0;
          m.chit = 0;
          const v = a.def.speed * 1.6;
          setPose(a, 'charge', (m.cl + 3) / v + 0.2, 'charge');
        } else setPose(a, 'strike', 0.25, a.attack);
      }
      return;
    case 'charge': {
      const v = a.def.speed * 1.6;
      const ahead = w.blocked(a.x + Math.sin(m.cy) * 2.5, a.z + Math.cos(m.cy) * 2.5);
      a.vx = Math.sin(m.cy) * v;
      a.vz = Math.cos(m.cy) * v;
      a.faceYaw = m.cy;
      a.turnRate = 1;
      m.cd += v * dt;
      if (!m.chit && d < 2.2 && Math.abs(angleDelta(m.cy, py)) < 1.1) {
        m.chit = 1;
        strike(a, w, 'charge', 2.4, 2.0, 1.3, 10);
      }
      if (ahead || m.cd >= m.cl + 3 || poseDone(a)) {
        setPose(a, 'recover', 1.2, 'charge');
        m.lv = ahead ? 0 : v;
      }
      return;
    }
    case 'strike':
      stop(a);
      if (at(a, 0)) strike(a, w, 'thrust', 2.4, 1.6, 1, 5);
      if (poseDone(a)) setPose(a, 'recover', 0.6, a.attack);
      return;
    case 'recover':
      if (a.attack === 'charge') {
        // skid: still sliding along the charge line, turned away
        const k = Math.max(0, 1 - a.poseT / 0.6);
        a.vx = Math.sin(m.cy) * m.lv * k;
        a.vz = Math.cos(m.cy) * m.lv * k;
        a.faceYaw = m.cy;
        a.turnRate = 0.5;
      } else stop(a);
      if (poseDone(a)) {
        loco(a, 'run');
        m.nextAtk = w.time + (rare ? rr(w, 0.6, 1.4) : rr(w, 1.2, 2.4));
      }
      return;
    default:
      if (poseDone(a) || a.poseDur === 0) loco(a, 'run');
  }
}

function boarCombat(a: Actor, w: AiWorld): void {
  const m = a.mem;
  const d = pDist(a, w);
  const py = pYaw(a, w);
  if (w.time >= m.nextAtk) {
    if (d < 3) {
      if (begin(a, w, 'windup', 0.5, 'gore')) return;
    } else if (d >= 4 && d <= 14) {
      if (begin(a, w, 'windup', 1.0, 'charge')) {
        m.cy = py;
        m.cl = clamp(d + 4, 10, 14);
        telegraph(a, w, 'line', a.x, a.z, m.cy, m.cl, 1.6, 1.0);
        return;
      }
    }
    m.nextAtk = w.time + 0.4;
  }
  // trot in from afar, back off when too close to charge
  if (d > 12) {
    steer(a, w, py, a.def.speed * 0.8);
    loco(a, 'run');
  } else if (d < 4) {
    steer(a, w, py + Math.PI, 3, false);
    face(a, py);
    loco(a, 'walk');
  } else {
    steer(a, w, py + Math.PI * 0.5, 1.5, false);
    face(a, py);
    loco(a, 'walk');
  }
}

export const boar: Arch = {
  armor: false,
  turn: 5,
  boss: false,
  arena: 0,
  init(a, w) {
    const m = a.mem;
    fill(m, 'next', w.time + rr(w, 0, 3));
    fill(m, 'walking', 0);
    fill(m, 'wx', a.x);
    fill(m, 'wz', a.z);
    fill(m, 'cy', 0);
    fill(m, 'cl', 12);
    fill(m, 'cd', 0);
    fill(m, 'chit', 0);
    fill(m, 'lv', 0);
  },
  think(a, w, dt) {
    const m = a.mem;
    if (isBusy(a.pose) || a.attack !== '') {
      boarAction(a, w, dt);
      return;
    }
    if (m.mode === MODE.idle) {
      if (m.provoked || senses(a, w, a.def.aggro * 0.7, 4)) {
        m.mode = MODE.alert;
        setPose(a, 'alert', m.provoked ? 0.3 : 0.6);
        return;
      }
      wander(a, w, 0, 1.0); // grazing: slow ambles, heads down ('idle')
    } else boarCombat(a, w);
  },
};
