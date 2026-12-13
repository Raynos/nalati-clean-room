// The four stances' guards (V2-BUILD 7.5, order 3.4), on foot:
//
//   Falcon's    parry   a guard pressed 0.18 s or less before the blow lands
//                       takes nothing, staggers the one who struck, and the
//                       riposte follows at once
//   Whirlwind   step    the guard's press is a turning step aside, out of
//                       the line of the nearest coming at him
//   Impaler's   set     holding guard sets the spear: a rush inside a 30
//                       degree cone runs onto it, takes a heavy hit and is
//                       stopped
//   Herder's    step    the guard's press is a step back
//
// Whirlwind's and Herder's guards still block once the step is done and the
// guard is held, as V1's guard does. Played by src/play/combat.ts; written
// down in `log` for the tests and the replays.

import { angleDelta } from '../core/math.ts';
import type { WeaponClass } from '../game/contract.ts';
import { dropToken, setPose } from '../game/ai/common.ts';
import { kindOf } from '../game/ai/kinds.ts';
import type { Actor } from '../game/ai/types.ts';
import { HEAVY, PARRY_WINDOW, SET_CONE, SET_REACH, STEP, type StanceDef } from '../game/data/stances.ts';
import type { PlayerHit } from './encounter-types.ts';
import type { Encounters } from './encounters.ts';

/** What the guards read of, and do to, the rider (src/actors/player.ts Player). */
export interface GuardRider {
  readonly pos: { x: number; y: number; z: number };
  yaw: number;
  readonly mounted: boolean;
  readonly alive: boolean;
  readonly blocking: boolean;
  readonly room: string;
  readonly canAct: boolean;
  readonly hand: 'melee' | 'ranged' | 'none';
  readonly meleeClass: WeaponClass;
  rush(dur: number, speed: number, turn?: boolean): void;
  perform(clip: string, dur: number, lunge?: number, melee?: boolean): void;
}

export interface GuardEvent {
  t: number;
  guard: StanceDef['guard'];
  /** parried, riposte (how many it hit), step (which way, rad), set (the rush stopped) */
  what: 'parried' | 'riposte' | 'step' | 'set';
  id?: number;
  n?: number;
  yaw?: number;
}

/** The riposte's cut: reach, m, arc, rad, power (V1's plain cut is 1) and force. */
export const RIPOSTE = { reach: 2.8, arc: 1.4, power: 1.8, force: 0.95, dur: 0.42 } as const;
/** The set spear's blow: power, and how long the one who ran onto it is stopped, s. */
export const SET_BLOW = { power: 2.2, stop: 0.9, again: 1.2 } as const;

export class Guards {
  /** The stance he stands in (set by the game from the weapon's skill slot). */
  stance: StanceDef | null = null;
  readonly log: GuardEvent[] = [];
  private time = 0;
  /** when the guard was last pressed */
  private blockAt = -1e9;
  /** a rush once stopped on the spear is not stopped again for SET_BLOW.again s */
  private setAt = new Map<number, number>();

  /** The stance, if it is his now: on foot, his blade drawn and of its weapon. */
  active(r: GuardRider): StanceDef | null {
    const st = this.stance;
    return st && !r.mounted && r.alive && r.hand === 'melee' && r.meleeClass === st.weapon ? st : null;
  }

  /** Once a frame, after the simulation: `pressed` is the guard's press this frame. */
  update(time: number, r: GuardRider, pressed: boolean, enc: Encounters, powerMul = 1): void {
    this.time = time;
    if (pressed) this.blockAt = time;
    const st = this.active(r);
    if (!st) return;
    if (pressed && r.canAct && (st.guard === 'sidestep' || st.guard === 'stepback')) this.step(st, r, enc);
    if (st.guard === 'set' && r.blocking) this.setSpear(r, enc, powerMul);
    if (this.setAt.size > 32) for (const [id, t] of this.setAt) if (time - t > SET_BLOW.again) this.setAt.delete(id);
  }

  /** Falcon's: the blow `hit` is about to land; true if it is parried (it does not land), and the riposte is cut. */
  parry(hit: PlayerHit, r: GuardRider, enc: Encounters, powerMul = 1): boolean {
    const st = this.active(r);
    const a = hit.from;
    if (!st || st.guard !== 'parry' || !a || !hit.blocked || !r.blocking) return false;
    if (this.time - this.blockAt > PARRY_WINDOW) return false;
    this.log.push({ t: this.time, guard: 'parry', what: 'parried', id: a.id });
    // the one who struck is thrown off his line
    dropToken(a);
    setPose(a, 'stagger', 0.7, a.attack);
    a.vx = 0;
    a.vz = 0;
    // and the riposte follows
    const yaw = Math.atan2(a.x - r.pos.x, a.z - r.pos.z);
    r.yaw = yaw;
    r.perform('slash3', RIPOSTE.dur, 0.3);
    const hits = enc.melee({
      x: r.pos.x, y: r.pos.y, z: r.pos.z, yaw, range: RIPOSTE.reach, arc: RIPOSTE.arc, max: 1,
      hit: { weaponClass: st.weapon, power: RIPOSTE.power * powerMul, mounted: false, gallop: 0 }, force: RIPOSTE.force, stance: st,
    });
    this.log.push({ t: this.time, guard: 'parry', what: 'riposte', id: a.id, n: hits.length });
    return true;
  }

  /** Whirlwind's step aside, out of the line of the nearest coming at him; Herder's step back from it. */
  private step(st: StanceDef, r: GuardRider, enc: Encounters): void {
    let near: Actor | null = null;
    let nd = 12;
    for (const a of enc.actors) {
      if (!a.alive || a.hidden || !a.aggro || a.room !== r.room) continue;
      const d = Math.hypot(a.x - r.pos.x, a.z - r.pos.z);
      if (d < nd) {
        nd = d;
        near = a;
      }
    }
    const to = near ? Math.atan2(near.x - r.pos.x, near.z - r.pos.z) : r.yaw;
    // aside: to whichever hand the one coming is not already going round to
    const side = near && near.vx * Math.cos(to) - near.vz * Math.sin(to) > 0 ? -1 : 1;
    const way = st.guard === 'sidestep' ? to + side * (Math.PI / 2) : to + Math.PI;
    const face = r.yaw;
    r.yaw = way;
    r.rush(STEP.secs, STEP.speed, false);
    // he steps without turning his back: Whirlwind's turning step squares him to it, Herder's keeps him as he was
    r.yaw = st.guard === 'sidestep' ? to : face;
    this.log.push({ t: this.time, guard: st.guard, what: 'step', yaw: way, id: near?.id });
  }

  /** Impaler's: what rushes onto the set spear takes a heavy blow and is stopped. */
  private setSpear(r: GuardRider, enc: Encounters, powerMul: number): void {
    for (const a of enc.actors) {
      if (!a.alive || a.hidden || a.room !== r.room) continue;
      const dx = a.x - r.pos.x;
      const dz = a.z - r.pos.z;
      const d = Math.hypot(dx, dz);
      if (d > SET_REACH || d < 0.05) continue;
      if (Math.abs(angleDelta(r.yaw, Math.atan2(dx, dz))) > SET_CONE / 2) continue;
      if (kindOf(a, r.pos.x, r.pos.z) !== 'charge') continue;
      const last = this.setAt.get(a.id);
      if (last !== undefined && this.time - last < SET_BLOW.again) continue;
      this.setAt.set(a.id, this.time);
      const yaw = Math.atan2(dx, dz);
      const hits = enc.melee({
        x: r.pos.x, y: r.pos.y, z: r.pos.z, yaw, range: d + 0.5, arc: 0.3, max: 1,
        hit: { weaponClass: 'spear', power: SET_BLOW.power * powerMul, mounted: false, gallop: 0 }, force: HEAVY,
      });
      // stopped on the point, whatever it is doing (a charge or a leap does not stagger by V1's rule)
      if (a.alive) {
        dropToken(a);
        setPose(a, 'stagger', SET_BLOW.stop, a.attack);
        a.vx = 0;
        a.vz = 0;
      }
      this.log.push({ t: this.time, guard: 'set', what: 'set', id: a.id, n: hits.length });
    }
  }
}
