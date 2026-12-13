// Chapter 13, What Was Taken (order 8.1; V2-BUILD 10; V2-PLAN 7, "The five new chapters"). Its beats on V1's ground:
// no three.js and no page. The game hands in the rider and what he does, and draws Sarybai and Karabas where this puts
// them (src/play/endgame-job.ts); the tests play it under node.
//
//   1 the ride      Sarybai rides with you from the camp to the red camp (MARES_AT.camp: within GOLD_AT.campR of it).
//   2 the parley    at Karabas's tent (act within GOLD_AT.talkR): Karabas will not give the gold up, it is their winter.
//                   Sarybai offers the river pasture for good, and four of the mares that came down with the camp, by
//                   name, from the save (the move down's blob, game/move.ts MoveSave.mares). Fewer than four came down:
//                   he offers those. None did: his own horse. The four dead are spoken of, and Karabas hands over his
//                   brand (the step's give). The talk goes on until the sun is low: the game puts the hour at dusk.
//   3 the carry     the gold on your saddle and Karabas's, across the Field of Kings to the small mound, with the dead
//                   riding after it (spawn group gold_dead). It passes in the saddle within GOLD_AT.carryR of the door.
//   4 the door      on foot at the door, back to back with Karabas: the dead come three times (spawn groups
//                   gold_wave1..3, each let in by its flag once the last is laid down) while Sarybai lays the gold down.
//                   Karabas fights beside you: the game lets him strike the nearest of them (karabasStrike).
//   5 the ridge     the lights along the ridge go out; the riders in red ride with the valley from here (red:valley).
//
// Each beat is a step of the quest ch13_gold (data/quests-chapters.ts), finished by its flag (`gold:<beat>`) or, at
// the door, by the three waves' kills. The beat is read from the quest's step, so a save resumes the beat from its
// start.

import type { DialogueLine } from '../game/contract.ts';
import { GOLD_QUEST } from '../game/data/quests-chapters.ts';
import type { Logic } from '../game/logic.ts';

/** Where it happens: the red camp (chapter 7's, src/play/mares.ts MARES_AT), Karabas's tent, the barrow door. */
export const GOLD_AT = {
  camp: { x: 180, z: -12 },
  campR: 22,
  tent: { x: 176, z: -6 },
  /** at the parley Karabas stands before his tent, and you speak with him within this, m */
  karabas: { x: 178, z: -9 },
  talkR: 7,
  /** the small mound's door (layout.ts POI barrow_door) */
  door: { x: 112, z: 64 },
  carryR: 14,
  /** on foot within this of the door, the dead come */
  doorR: 16,
};

export const GOLD_TUNE = {
  /** each wave of the dead at the door, as the step's kill objectives count it */
  waves: [3, 3, 3],
  /** the lights along the ridge go out over this long, s */
  lightsSecs: 6,
  /** a companion keeps this far off the rider's flank, m, and rides at up to this (m/s) */
  flank: 4.5,
  fastest: 16,
  /** Karabas strikes the nearest of the dead within this of him, every so often, for this share of its strength */
  reach: 3.5,
  strikeEvery: 1.8,
  strikeShare: 0.34,
};

/** The camp's mares (game/move.ts MARES), for a save with no move down in it: then every one of them came down. */
export const CAMP_MARES: readonly string[] = ['Kerqula', 'Aqbas', 'Qaraqasqa', 'Sarytory', 'Torybie', 'Kokbie', 'Ala', 'Qasqa'];

/** The mares that came down with the camp: the move down's blob once it is done, or (no move in the save) all of them. */
export function cameDown(L: Pick<Logic, 'getBlob'>): string[] {
  const s = L.getBlob<{ move?: string; phase?: string; mares?: unknown }>('move');
  if (s && s.phase === 'done' && Array.isArray(s.mares)) return s.mares.filter((m): m is string => typeof m === 'string');
  return [...CAMP_MARES];
}

const listed = (names: string[]): string => (names.length < 2 ? names.join('') : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1]);

/** The parley, in the save's words: the mares Sarybai offers are those that came down with the camp, by name. */
export function parleyLines(L: Pick<Logic, 'getBlob'>): DialogueLine[] {
  const down = cameDown(L);
  const four = down.slice(0, 4);
  const lines: DialogueLine[] = [
    { who: 'raider_bek', text: 'You come for the gold. It is not for sale. It is our winter.' },
    { who: 'raider_bek', text: 'We lost our own grass two summers ago. A camp with no grass buys hay, and hay is bought with gold.' },
    { who: 'elder', text: 'Then take grass, not gold. The river pasture is yours, for good. Aq Bulaq will not come back to it.' },
  ];
  if (four.length === 4) lines.push({ who: 'elder', text: `And four mares, before both camps: ${listed(four)}. They came down through the storm with us.` });
  else if (four.length > 1) lines.push({ who: 'elder', text: `And the mares that came down through the storm with us: ${listed(four)}. The storm left us no more.` });
  else if (four.length === 1) lines.push({ who: 'elder', text: `And ${four[0]}, the one mare that came down through the storm with us. The storm left us no more.` });
  else lines.push({ who: 'elder', text: 'The storm took every mare we had on the way down. So take my horse. He is the best I ever had.' });
  lines.push(
    { who: 'raider_bek', text: 'Four of mine lie on the Lotus road. Nurlan, Bek-Bolat, the two brothers. Your rider\'s sabre.' },
    { who: 'elder', text: 'Their names will be said at our fire as they are at yours. Sabres were out on both sides that day.' },
    { who: 'player', text: 'I killed them. I will not say I did not.' },
    { who: 'raider_bek', text: 'No. You would not. Take the gold. And take this: my brand. What wears it is yours to stop on any road.' },
  );
  return lines;
}

export type GoldBeat = 'idle' | 'ride' | 'parley' | 'carry' | 'door' | 'ridge' | 'done';
const BEATS: GoldBeat[] = ['ride', 'parley', 'carry', 'door', 'ridge'];

export interface GoldRider { x: number; z: number; speed: number; mounted: boolean }
export interface GoldInput {
  /** the rider pressed to act (interact): the parley */
  act?: boolean;
}
/** Sarybai or Karabas, where the beat has him. */
export interface Companion { x: number; z: number; yaw: number; speed: number; mounted: boolean; shown: boolean }

const dist = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);

export class Gold {
  beat: GoldBeat = 'idle';
  readonly sarybai: Companion = { x: 0, z: 0, yaw: 0, speed: 0, mounted: true, shown: false };
  readonly karabas: Companion = { x: 0, z: 0, yaw: 0, speed: 0, mounted: false, shown: false };
  /** the waves at the door let in so far (0..3), and how many are laid down (cleared) */
  wave = 0;
  laid = 0;
  /** the beat's own events, for the screen and the sound: each beat as it begins ('ride', 'parley', 'carry', 'door',
   * 'ridge'), each beat's end ('done:camp', 'done:parley', 'done:carried', 'done:lights'), and 'mount', 'getdown',
   * 'wave1'..'wave3', 'laid1'..'laid3' */
  onEvent: ((e: string) => void) | null = null;
  /** lines to be said now (the parley's, which are the save's) */
  onSay: ((lines: DialogueLine[]) => void) | null = null;
  private readonly logic: Logic;
  private step = -1;
  private t = 0;
  private strikeT = 0;
  private heading = 0;
  private last: { x: number; z: number } | null = null;
  private warned = false;

  constructor(logic: Logic) {
    this.logic = logic;
  }

  /** Step the chapter. */
  update(dt: number, r: GoldRider, input: GoldInput = {}): void {
    this.sync(r);
    if (this.beat === 'idle' || this.beat === 'done' || !(dt > 0)) return;
    if (this.last) {
      const dx = r.x - this.last.x, dz = r.z - this.last.z;
      if (dx * dx + dz * dz > 0.0004) this.heading = Math.atan2(dx, dz);
    }
    this.last = { x: r.x, z: r.z };
    this.t += dt;
    switch (this.beat) {
      case 'ride':
        this.follow(this.sarybai, r, -1, dt);
        if (dist(r, GOLD_AT.camp) < GOLD_AT.campR) this.done('camp');
        break;
      case 'parley':
        // Sarybai rides up to Karabas's tent and gets down beside it
        this.goTo(this.sarybai, GOLD_AT.karabas.x - 3, GOLD_AT.karabas.z + 3, GOLD_AT.karabas, dt);
        if (input.act && this.canParley(r)) {
          this.onSay?.(parleyLines(this.logic));
          this.done('parley');
        }
        break;
      case 'carry':
        this.follow(this.sarybai, r, -1, dt);
        this.follow(this.karabas, r, 1, dt);
        if (!r.mounted && dist(r, GOLD_AT.door) > GOLD_AT.carryR) {
          if (!this.warned) this.onEvent?.('mount');
          this.warned = true;
        } else this.warned = false;
        if (r.mounted && dist(r, GOLD_AT.door) < GOLD_AT.carryR) this.done('carried');
        break;
      case 'door':
        this.door(dt, r);
        break;
      case 'ridge':
        if (this.t >= GOLD_TUNE.lightsSecs) this.done('lights');
        break;
    }
  }

  /** What acting here would do now, or null: speak with Karabas at the parley. */
  actHere(r: GoldRider): string | null {
    return this.beat === 'parley' && this.canParley(r) ? 'Speak with Karabas' : null;
  }

  /**
   * At the door, Karabas strikes the nearest of the dead within his reach, now and then: the foe to strike and the share
   * of its strength, or null. `foes` are the living dead of the waves.
   */
  karabasStrike<T extends { x: number; z: number }>(dt: number, foes: readonly T[]): T | null {
    if (this.beat !== 'door' || !this.karabas.shown) return null;
    this.strikeT -= dt;
    if (this.strikeT > 0) return null;
    let best: T | null = null, bd = GOLD_TUNE.reach;
    for (const f of foes) {
      const d = dist(f, this.karabas);
      if (d < bd) {
        bd = d;
        best = f;
      }
    }
    if (best) this.strikeT = GOLD_TUNE.strikeEvery;
    return best;
  }

  private canParley(r: GoldRider): boolean {
    return dist(r, GOLD_AT.karabas) < GOLD_AT.talkR;
  }

  // ---------------------------------------------------------------- the beats

  /** The beat from the quest's step; a new step sets its world up from the start. */
  private sync(r: GoldRider): void {
    const p = this.logic.progress(GOLD_QUEST);
    const step = p && !p.done ? p.step : this.logic.questState(GOLD_QUEST) === 'done' ? 99 : -1;
    if (step === this.step) return;
    this.step = step;
    this.t = 0;
    this.warned = false;
    const was = this.beat;
    this.beat = step === 99 ? 'done' : step < 0 ? 'idle' : BEATS[step];
    const S = this.sarybai, K = this.karabas;
    S.shown = K.shown = this.beat !== 'idle' && this.beat !== 'done';
    switch (this.beat) {
      case 'ride':
        // he rides out with you from where you are
        Object.assign(S, { x: r.x - 4, z: r.z - 4, mounted: true, speed: 0 });
        K.shown = false;
        break;
      case 'parley':
        Object.assign(K, { x: GOLD_AT.karabas.x, z: GOLD_AT.karabas.z, yaw: Math.atan2(r.x - GOLD_AT.karabas.x, r.z - GOLD_AT.karabas.z), mounted: false, speed: 0 });
        if (dist(S, GOLD_AT.camp) > GOLD_AT.campR + 30) Object.assign(S, { x: GOLD_AT.karabas.x - 3, z: GOLD_AT.karabas.z + 3 });
        break;
      case 'carry':
        // the talk went on until the sun was low: the game puts the hour at dusk
        for (const c of [S, K]) {
          c.mounted = true;
          if (dist(c, r) > 30) Object.assign(c, { x: r.x + (c === S ? -4 : 4), z: r.z - 3 });
        }
        break;
      case 'door':
        this.wave = 0;
        this.laid = 0;
        // Sarybai at the door with the gold; Karabas on his feet, his back to where yours will be
        this.stand(S, GOLD_AT.door.x, GOLD_AT.door.z + 1.5, GOLD_AT.door, false);
        this.stand(K, GOLD_AT.door.x + 3, GOLD_AT.door.z + 6, { x: GOLD_AT.door.x + 3, z: GOLD_AT.door.z + 12 }, false);
        break;
      case 'ridge':
        // the third wave down ends the step: the last of the gold is in
        if (was === 'door' && this.laid < 3) {
          this.laid = 3;
          this.onEvent?.('laid3');
        }
        this.stand(S, GOLD_AT.door.x - 1.5, GOLD_AT.door.z + 4, { x: 170, z: 40 }, false);
        this.stand(K, GOLD_AT.door.x + 1.5, GOLD_AT.door.z + 4, { x: 170, z: 40 }, false);
        break;
    }
    if (this.beat !== 'idle' && this.beat !== 'done') this.onEvent?.(this.beat);
  }

  private done(what: string): void {
    this.logic.setFlag('gold:' + what);
    this.onEvent?.('done:' + what);
  }

  /** At the door: on his feet the dead come; each wave laid down lets the next in; the step ends on the third. */
  private door(dt: number, r: GoldRider): void {
    const p = this.logic.progress(GOLD_QUEST);
    if (!p || p.done) return;
    const near = dist(r, GOLD_AT.door) < GOLD_AT.doorR;
    if (this.wave === 0 && this.logic.hasFlag('gold:wave1')) this.wave = 1;
    if (this.wave === 0) {
      if (near && !r.mounted) this.letIn(1);
      else if (near && !this.warned) {
        this.warned = true;
        this.onEvent?.('getdown');
      }
    }
    // Karabas keeps his back to yours while you stand by the door
    if (near && !r.mounted) {
      const k = this.karabas;
      const tx = r.x - Math.sin(this.heading) * 1.6, tz = r.z - Math.cos(this.heading) * 1.6;
      const d = Math.hypot(tx - k.x, tz - k.z), step = Math.min(d, 4 * dt);
      if (d > 0.05) {
        k.x += ((tx - k.x) / d) * step;
        k.z += ((tz - k.z) / d) * step;
      }
      k.yaw = this.heading + Math.PI;
      k.speed = step / dt;
    }
    for (let i = 0; i < 3; i++) {
      if ((p.counts[i] ?? 0) >= GOLD_TUNE.waves[i] && this.laid <= i) {
        this.laid = i + 1;
        this.onEvent?.('laid' + this.laid);
        if (i < 2) this.letIn(i + 2);
      }
    }
    // a save from mid-wave: the waves already let in are let in again
    for (let n = 2; n <= 3; n++) if (this.wave < n && this.logic.hasFlag('gold:wave' + n)) this.wave = n;
  }

  private letIn(n: number): void {
    if (this.wave >= n) return;
    this.wave = n;
    this.logic.setFlag('gold:wave' + n);
    this.onEvent?.('wave' + n);
  }

  /** A companion rides on the rider's flank (side -1 left, 1 right), a little behind, at the rider's pace. */
  private follow(c: Companion, r: GoldRider, side: number, dt: number): void {
    const h = this.heading, fx = Math.sin(h), fz = Math.cos(h);
    const tx = r.x - fx * 2.5 + fz * GOLD_TUNE.flank * side, tz = r.z - fz * 2.5 - fx * GOLD_TUNE.flank * side;
    const d = Math.hypot(tx - c.x, tz - c.z);
    const pace = Math.min(GOLD_TUNE.fastest, Math.max(r.speed + (d > 3 ? 2 : 0), d > 1.5 ? 2 : 0));
    const step = Math.min(d, pace * dt);
    // he faces the way he goes, and the rider's way when he keeps his place
    c.yaw = step > 0.01 && d > 1e-3 ? Math.atan2(tx - c.x, tz - c.z) : h;
    if (d > 1e-3) {
      c.x += ((tx - c.x) / d) * step;
      c.z += ((tz - c.z) / d) * step;
    }
    c.speed = step / dt;
    c.mounted = true;
  }

  /** A companion rides to a place at a canter and gets down there, facing `look`. */
  private goTo(c: Companion, x: number, z: number, look: { x: number; z: number }, dt: number): void {
    const d = Math.hypot(x - c.x, z - c.z);
    if (d < 0.3) {
      this.stand(c, x, z, look, false);
      return;
    }
    const step = Math.min(d, 6 * dt);
    c.yaw = Math.atan2(x - c.x, z - c.z);
    c.x += ((x - c.x) / d) * step;
    c.z += ((z - c.z) / d) * step;
    c.speed = step / dt;
    c.mounted = true;
  }

  private stand(c: Companion, x: number, z: number, look: { x: number; z: number }, mounted: boolean): void {
    Object.assign(c, { x, z, yaw: Math.atan2(look.x - x, look.z - z), speed: 0, mounted });
  }
}
