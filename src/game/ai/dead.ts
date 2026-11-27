// Stone warriors (balbals), barrow wights and wight archers.

import { clamp } from '../../core/math.ts';
import {
  type Arch, MODE, P, at, begin, face, fill, goTo, homeDist, idHash, isBusy, loco, mend, pDist, pYaw, poseDone, predict,
  rr, senses, setPose, shoot, steer, stop, strike, strikeAt, telegraph,
} from './common.ts';
import type { Actor, AiWorld } from './types.ts';

const dark = (w: AiWorld): boolean => w.phase === 'dusk' || w.phase === 'night';

// ================================================================ stone

const isCaptain = (a: Actor): boolean => a.def.tier === 'elite';
const canStomp = (a: Actor): boolean => a.def.tier === 'elite' || a.def.tier === 'rare';

function stoneAction(a: Actor, w: AiWorld): void {
  const m = a.mem;
  const py = pYaw(a, w);
  switch (a.pose) {
    case 'special': // 'wake': rising from the earth
      stop(a);
      a.invulnerable = true;
      if (poseDone(a)) {
        a.invulnerable = false;
        m.awake = 1;
        loco(a, 'idle');
      }
      return;
    case 'alert':
      stop(a);
      face(a, py);
      if (poseDone(a)) {
        m.mode = MODE.combat;
        loco(a, 'walk');
      }
      return;
    case 'windup':
      stop(a);
      face(a, m.lockY, 2);
      if (poseDone(a)) setPose(a, 'strike', a.attack === 'boulder' ? 0.4 : 0.35, a.attack);
      return;
    case 'strike':
      stop(a);
      if (at(a, 0)) {
        switch (a.attack) {
          case 'slam':
            strikeAt(a, w, 'slam', m.tx, m.tz, 3.2, 1.4, 6);
            w.cue(a, 'slam', m.tx, m.tz);
            break;
          case 'sweep':
            strike(a, w, 'slam', 4.4, 2.618, 1.1, 5);
            break;
          case 'stomp':
            strikeAt(a, w, 'shockwave', a.x, a.z, 6, 1.2, 7);
            w.cue(a, 'stomp', a.x, a.z);
            break;
          case 'boulder':
            shoot(a, w, 'boulder', 18, 1.3, 2.6, m.tx, w.heightAt(m.tx, m.tz), m.tz, 12, 2.5);
            break;
        }
      }
      if (poseDone(a)) setPose(a, 'recover', a.attack === 'stomp' ? 1.0 : a.attack === 'boulder' ? 0.8 : 0.9, a.attack);
      return;
    case 'recover':
      stop(a);
      if (poseDone(a)) {
        loco(a, 'walk');
        m.nextAtk = w.time + rr(w, 0.6, 1.4) * (isCaptain(a) ? 0.75 : 1);
      }
      return;
    default:
      if (poseDone(a) || a.poseDur === 0) loco(a, 'walk');
  }
}

function stoneCombat(a: Actor, w: AiWorld): void {
  const m = a.mem;
  const d = pDist(a, w);
  const py = pYaw(a, w);
  if (w.time >= m.nextAtk) {
    m.lockY = py;
    if (canStomp(a) && d < 5.5 && w.time > m.stompT && w.rand() < 0.5) {
      if (begin(a, w, 'windup', 1.1, 'stomp')) {
        m.stompT = w.time + 8;
        telegraph(a, w, 'circle', a.x, a.z, 0, 6, 0, 1.1, true);
        return;
      }
    } else if (d < 4.0 && w.rand() < 0.45) {
      if (begin(a, w, 'windup', 0.8, 'sweep')) {
        telegraph(a, w, 'cone', a.x, a.z, py, 4.4, 2.618, 0.8, true);
        return;
      }
    } else if (d < 4.8) {
      if (begin(a, w, 'windup', 0.9, 'slam')) {
        m.tx = a.x + Math.sin(py) * 2.4;
        m.tz = a.z + Math.cos(py) * 2.4;
        telegraph(a, w, 'circle', m.tx, m.tz, 0, 3.2, 0, 0.9);
        return;
      }
    } else if (isCaptain(a) && d > 8 && d < 26 && w.time > m.boulderT) {
      if (begin(a, w, 'windup', 1.2, 'boulder')) {
        m.boulderT = w.time + 6;
        const flight = d / 18;
        predict(w, (1.2 + flight) * 0.5);
        m.tx = P.x;
        m.tz = P.z;
        m.lockY = Math.atan2(m.tx - a.x, m.tz - a.z);
        telegraph(a, w, 'circle', m.tx, m.tz, 0, 2.5, 0, 1.2 + flight);
        return;
      }
    }
  }
  if (d > 2.6) {
    steer(a, w, py, a.def.speed);
    loco(a, 'walk');
  } else {
    stop(a);
    face(a, py);
    loco(a, 'idle');
  }
}

export const stone: Arch = {
  armor: true,
  turn: 2.2,
  boss: false,
  arena: 0,
  init(a, w) {
    const m = a.mem;
    fill(m, 'awake', 0);
    fill(m, 'tx', a.x);
    fill(m, 'tz', a.z);
    fill(m, 'lockY', a.yaw);
    fill(m, 'stompT', 0);
    fill(m, 'boulderT', 0);
    if (!m.awake) {
      setPose(a, 'sleep');
      a.invulnerable = true;
    }
  },
  think(a, w) {
    const m = a.mem;
    if (isBusy(a.pose) || a.attack !== '') {
      stoneAction(a, w);
      return;
    }
    if (!m.awake) {
      // a statue: wake at dusk, rising out of the earth
      a.invulnerable = true;
      stop(a);
      loco(a, 'sleep');
      if (dark(w)) {
        setPose(a, 'special', 2.5, 'wake');
        w.cue(a, 'wake', a.x, a.z);
      }
      return;
    }
    if (!dark(w)) {
      // dawn: walk home and turn back to stone
      m.mode = MODE.idle;
      if (goTo(a, w, a.homeX, a.homeZ, a.def.speed) < 1.2) {
        m.awake = 0;
        if (a.def.tier === 'elite' || a.def.tier === 'boss') mend(a);
        else a.hp = a.maxHp;
        a.invulnerable = true;
        stop(a);
        setPose(a, 'sleep');
        w.cue(a, 'petrify', a.x, a.z);
      } else loco(a, 'walk');
      return;
    }
    a.invulnerable = false;
    if (m.mode === MODE.idle) {
      if (m.provoked || senses(a, w, a.def.aggro, 8)) {
        m.mode = MODE.alert;
        setPose(a, 'alert', 0.6);
        return;
      }
      // keep watch near home
      if (homeDist(a) > 1.5) {
        goTo(a, w, a.homeX, a.homeZ, a.def.speed * 0.6);
        loco(a, 'walk');
      } else {
        stop(a);
        loco(a, 'idle');
      }
    } else stoneCombat(a, w);
  },
};

// ================================================================ wight

function rise(a: Actor, w: AiWorld): void {
  a.hidden = false;
  a.invulnerable = true;
  setPose(a, 'special', 1.4, 'rise');
  w.cue(a, 'rise', a.x, a.z);
}

function dormant(a: Actor, w: AiWorld): boolean {
  const m = a.mem;
  if (m.risen) return false;
  a.hidden = true;
  a.invulnerable = true;
  stop(a);
  loco(a, 'sleep');
  if (m.provoked || senses(a, w, a.def.aggro, 6)) rise(a, w);
  return true;
}

function riseDone(a: Actor): void {
  stop(a);
  a.invulnerable = true;
  if (poseDone(a)) {
    a.invulnerable = false;
    a.mem.risen = 1;
    a.mem.mode = MODE.combat;
    loco(a, 'walk');
  }
}

function wightAction(a: Actor, w: AiWorld): void {
  const m = a.mem;
  const d = pDist(a, w);
  const py = pYaw(a, w);
  const rare = a.def.tier !== 'normal';
  switch (a.pose) {
    case 'special':
      riseDone(a);
      return;
    case 'block':
      stop(a);
      face(a, py, 6);
      if (poseDone(a)) {
        // counter from the guard
        if (d < 3 && begin(a, w, 'windup', 0.45, 'slash')) m.combo = 1;
        else loco(a, 'walk');
      }
      return;
    case 'windup':
      face(a, py, a.attack === 'thrust' ? 5 : 7);
      stop(a);
      if (poseDone(a)) setPose(a, 'strike', a.attack === 'thrust' ? 0.3 : 0.25, a.attack);
      return;
    case 'strike':
      if (a.attack === 'thrust') {
        steer(a, w, a.faceYaw, 7, false);
        if (at(a, 0)) strike(a, w, 'thrust', 3.0, 0.9, 1.1, 3);
      } else {
        steer(a, w, a.faceYaw, a.poseT < 0.15 ? 2.5 : 0, false);
        if (at(a, 0)) strike(a, w, 'slash', 2.5, 2.2, 0.9, 2);
      }
      if (poseDone(a)) {
        if (a.attack === 'slash' && m.combo < (rare ? 3 : 2)) {
          m.combo++;
          setPose(a, 'windup', 0.38, 'slash');
        } else {
          setPose(a, 'recover', a.attack === 'thrust' ? 0.7 : 0.8, a.attack);
          m.nextAtk = w.time + rr(w, 0.9, 2.0) * (rare ? 0.7 : 1);
        }
      }
      return;
    case 'recover':
      stop(a);
      face(a, py, 3);
      if (poseDone(a)) loco(a, 'walk');
      return;
    default:
      if (poseDone(a) || a.poseDur === 0) loco(a, 'walk');
  }
}

export const wight: Arch = {
  armor: false,
  turn: 5,
  boss: false,
  arena: 0,
  init(a) {
    const m = a.mem;
    fill(m, 'risen', 0);
    fill(m, 'blockT', 0);
    if (!m.risen && m.provoked !== 1) {
      a.hidden = true;
      a.invulnerable = true;
      setPose(a, 'sleep');
    }
  },
  think(a, w) {
    const m = a.mem;
    if (isBusy(a.pose) || a.attack !== '') {
      wightAction(a, w);
      return;
    }
    if (dormant(a, w)) return;
    if (m.mode === MODE.idle) {
      if (senses(a, w, a.def.aggro, 6) || m.provoked) m.mode = MODE.combat;
      else {
        stop(a);
        loco(a, 'idle');
        return;
      }
    }
    const d = pDist(a, w);
    const py = pYaw(a, w);
    const rare = a.def.tier !== 'normal';
    if (w.time >= m.nextAtk) {
      if (d < 2.8) {
        const blockChance = rare || a.def.look === 'gold' ? 0.35 : 0.2;
        if (w.time > m.blockT && w.rand() < blockChance) {
          m.blockT = w.time + 5;
          setPose(a, 'block', rr(w, 0.9, 1.5));
          return;
        }
        if (begin(a, w, 'windup', 0.5, 'slash')) {
          m.combo = 1;
          return;
        }
      } else if (d < 6) {
        if (begin(a, w, 'windup', 0.55, 'thrust')) return;
      }
      m.nextAtk = w.time + 0.3;
    }
    // shamble, then close the last metres suddenly
    if (d > 6) {
      steer(a, w, py, a.def.speed * 0.45);
      loco(a, 'walk');
    } else if (d > 2.2) {
      steer(a, w, py, a.def.speed, false);
      face(a, py);
      loco(a, 'run');
    } else {
      stop(a);
      face(a, py);
      loco(a, 'idle');
    }
  },
};

// ================================================================ wight archer

function archerAction(a: Actor, w: AiWorld): void {
  const m = a.mem;
  const py = pYaw(a, w);
  switch (a.pose) {
    case 'special':
      riseDone(a);
      return;
    case 'aim': {
      stop(a);
      a.turnRate = 6;
      if (a.poseT < a.poseDur - 0.3) {
        // track the target (modest lead), then lock 0.3 s before release
        const flight = pDist(a, w) / 34;
        predict(w, flight * 0.5);
        m.tx = P.x + m.sx;
        m.tz = P.z + m.sz;
        face(a, Math.atan2(m.tx - a.x, m.tz - a.z));
      }
      if (poseDone(a)) {
        shoot(a, w, 'arrow', 34, 1, 1.5, m.tx, w.player.y + 1.1, m.tz, 6);
        setPose(a, 'recover', 0.5, 'arrow');
        m.nextAtk = w.time + rr(w, 1.6, 2.8) * (a.def.tier === 'rare' ? 0.7 : 1);
      }
      return;
    }
    case 'windup':
      stop(a);
      face(a, py, 8);
      if (poseDone(a)) setPose(a, 'strike', 0.2, a.attack);
      return;
    case 'strike':
      stop(a);
      if (at(a, 0)) strike(a, w, 'kick', 2.0, 1.4, 0.6, 6);
      if (poseDone(a)) {
        setPose(a, 'recover', 0.5, a.attack);
        m.kickT = w.time + 2.5;
      }
      return;
    case 'recover':
      stop(a);
      if (poseDone(a)) loco(a, 'walk');
      return;
    default:
      if (poseDone(a) || a.poseDur === 0) loco(a, 'walk');
  }
}

export const wightArcher: Arch = {
  armor: false,
  turn: 5,
  boss: false,
  arena: 0,
  init(a, w) {
    const m = a.mem;
    fill(m, 'risen', 0);
    fill(m, 'strafe', idHash(a) < 0.5 ? -1 : 1);
    fill(m, 'strafeT', w.time + rr(w, 2, 4));
    fill(m, 'kickT', 0);
    fill(m, 'tx', a.x);
    fill(m, 'tz', a.z);
    fill(m, 'sx', 0);
    fill(m, 'sz', 0);
    if (!m.risen && m.provoked !== 1) {
      a.hidden = true;
      a.invulnerable = true;
      setPose(a, 'sleep');
    }
  },
  think(a, w) {
    const m = a.mem;
    if (isBusy(a.pose) || a.attack !== '') {
      archerAction(a, w);
      return;
    }
    if (dormant(a, w)) return;
    if (m.mode === MODE.idle) {
      if (senses(a, w, a.def.aggro, 8) || m.provoked) m.mode = MODE.combat;
      else {
        stop(a);
        loco(a, 'idle');
        return;
      }
    }
    const d = pDist(a, w);
    const py = pYaw(a, w);
    if (d < 2.8 && w.time > m.kickT) {
      if (begin(a, w, 'windup', 0.4, 'kick')) return;
    }
    if (d >= 6 && d < 26 && w.time >= m.nextAtk) {
      if (begin(a, w, 'aim', 1.1, 'arrow')) {
        const spread = a.def.tier === 'rare' ? 0.4 : 0.8;
        m.sx = (w.rand() - 0.5) * 2 * spread;
        m.sz = (w.rand() - 0.5) * 2 * spread;
        telegraph(a, w, 'line', a.x, a.z, py, clamp(d + 6, 14, 30), 0.5, 1.1, true);
        return;
      }
      m.nextAtk = w.time + 0.5;
    }
    if (w.time > m.strafeT) {
      m.strafe = -m.strafe;
      m.strafeT = w.time + rr(w, 2, 4);
    }
    if (d < 10) {
      // rushed: back off, still facing the threat
      steer(a, w, py + Math.PI + m.strafe * 0.4, a.def.speed, false);
      face(a, py);
      loco(a, 'walk');
    } else if (d > 22) {
      steer(a, w, py, a.def.speed * 0.8);
      loco(a, 'walk');
    } else {
      steer(a, w, py + m.strafe * Math.PI * 0.5, 1.8, false);
      face(a, py);
      loco(a, 'walk');
    }
  },
};
