// Chapter 14, The Empty Meadow (order 8.2; V2-BUILD 10; V2-PLAN 7, "The five new chapters"). Its beats on V1's
// ground: no three.js and no page. The game hands in the rider and the night, and draws the herd, the Host and the
// riders on the flanks where this puts them (src/play/endgame-job.ts); the tests play it under node.
//
//   1 the horn      at night once chapter 13 is done: the Host is driving the wild herd off the Running Ground.
//   2 up            ride up to the herd (within MEADOW_AT.upR of it). Every rider in the valley comes with you: the
//                   ten (data/riders.ts) and, once they ride with the valley (red:valley), the three riders in red.
//   3 the drive     the herd (six mares and four foals, each foal at her mother's side) is in the pressure field
//                   (game/pressure.ts) with the Host's four riders behind it, driving it along the way: the Running
//                   Ground, down the Shepherds Ramp, across the Field of Kings to the mound's door. The riders hold
//                   the flanks, each his own side and place along the herd. A mare or foal that breaks back behind the
//                   Host, out of their reach, or onto a rider on a flank is turned: the riders take her home. The
//                   three stallions run ahead of it and cannot be turned. Six in ten of the mares and foals turned by
//                   the time the herd is at the door passes; fewer, and the Host has them all and drives the herd
//                   again from the Running Ground (rule 6).
//   4 the door      at the mound the stallions go under, and the mares and foals not turned. Yours stops at the door,
//                   looks at the herd going in, and comes back to you: his first, he chooses you (first:herd).
//   5 the camp      tell Sarybai (the step's talk).
//
// Each beat is a step of the quest ch14_meadow (data/quests-chapters.ts), finished by its flag (`meadow:<beat>`). The
// beat is read from the quest's step, so a save resumes the beat from its start.

import { MEADOW_QUEST } from '../game/data/quests-chapters.ts';
import { RIDERS } from '../game/data/riders.ts';
import type { Logic } from '../game/logic.ts';
import type { NoticeWorld } from '../game/notice.ts';
import { ANIMALS, ARCADE, type Animal, Field, type Source } from '../game/pressure.ts';

/** Where it happens: the herd on the Running Ground, its way down the Shepherds Ramp and the Field, the mound's door. */
export const MEADOW_AT = {
  start: { x: 200, z: -136 },
  upR: 60,
  /** the way the Host drives it (the Shepherds Ramp: layout.ts road 'ridge'), and where each of the three places ends */
  way: [
    { x: 200, z: -136 }, { x: 170, z: -114 }, { x: 176, z: -92 }, { x: 196, z: -66 }, { x: 206, z: -34 }, { x: 198, z: -3 },
    { x: 188, z: 30 }, { x: 174, z: 60 }, { x: 162, z: 80 },
  ],
  /** the last point of the way on each place: the Running Ground, the Shepherds Ramp, the Field of Kings */
  placeEnd: [2, 5, 8],
  places: ['the Running Ground', 'the Shepherds Ramp', 'the Field of Kings'],
  /** the Golden Mound's door, where they go under (dungeon-plan.ts BURST_KHAN's foot) */
  door: { x: 162, z: 80 },
  doorR: 16,
  /** he is at the door within this of it */
  atDoorR: 45,
};

export const MEADOW_TUNE = {
  mares: 6,
  foals: 4,
  stallions: 3,
  host: 4,
  /** the Host's pace, m/s, how far behind the herd's middle they ride, and how far apart */
  pace: 3.2,
  behind: 10,
  spread: 8,
  /** a mare this far behind the Host's line, or this far from every one of them, is turned */
  clearOf: 14,
  loose: 34,
  /** a rider on a flank keeps this far off the way, and takes a mare that comes within `take` of him */
  flank: 26,
  take: 9,
  /** six in ten; and at each place the riders there can take no more than `perPlace` (so it is three places' work) */
  pass: 6,
  perPlace: 4,
  /** the stallions run this far ahead of the herd's middle */
  lead: 18,
  /** a mare or foal this far wide of the way is ridden back to it by the Host, until she is within `wide * back` */
  wide: 60,
  back: 0.4,
  /** at the door he stands and looks this long, s */
  look: 4,
  /**
   * The assist (ARCADE.on; Jake's play, 2026-12-15: the riding quests are to be arcade): a mare or foal this near the
   * player's rider, at any pace and from any side, is turned at once (while the riders at the place have hands for
   * her); however fast he comes she feels him only at her own distance and never scatters from him; the Host drives
   * from `arcadeBehind` m back, so the herd goes at a walk; at the Field of Kings the riders there take any number, and
   * six turned there passes at once; and at the door with too few turned the Host sits his horses while the rider is
   * up with the herd (within MEADOW_AT.upR): only a drive he has left goes on to start again.
   */
  turnR: 8,
  arcadeBehind: 12.5,
};

export type MeadowState = 'herd' | 'turned' | 'gone';
export interface HerdNow { id: string; kind: 'mare' | 'foal' | 'stallion'; x: number; z: number; yaw: number; speed: number; state: MeadowState }
export interface RiderNow { id: string; x: number; z: number; yaw: number; speed: number }
export type MeadowBeat = 'idle' | 'night' | 'up' | 'drive' | 'door' | 'camp' | 'done';
const BEATS: MeadowBeat[] = ['night', 'up', 'drive', 'door', 'camp'];

export interface MeadowRider { x: number; z: number; speed: number; mounted: boolean }
export interface MeadowInput {
  /** it is night */
  night?: boolean;
}

const dist = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);

/** How far a place is off the drive's way (MEADOW_AT.way, its segments), m. */
export function offWay(p: { x: number; z: number }): number {
  const W = MEADOW_AT.way;
  let best = Infinity;
  for (let i = 0; i < W.length - 1; i++) {
    const a = W[i], b = W[i + 1], dx = b.x - a.x, dz = b.z - a.z;
    const u = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(p.x - a.x - dx * u, p.z - a.z - dz * u));
  }
  return best;
}

/** Every rider in the valley: the ten, and the three riders in red once they ride with it (chapter 13). */
export function flankRiders(L: Pick<Logic, 'hasFlag'>): string[] {
  const ids = RIDERS.map((r) => r.id);
  if (L.hasFlag('red:valley')) ids.push('karabas', 'red_1', 'red_2');
  return ids;
}

export class Meadow {
  readonly herd: HerdNow[] = [];
  readonly host: RiderNow[] = [];
  readonly flanks: RiderNow[] = [];
  beat: MeadowBeat = 'idle';
  /** drives begun, mares and foals turned in this one, and the place the herd is at (0..2) */
  tries = 0;
  turned = 0;
  place = 0;
  /** turned at the place the herd is at now */
  turnedHere = 0;
  /** at the door: he has stopped and looked, and come back */
  looked = 0;
  /** events, for the screen and the sound: 'horn', each beat as it begins, 'place:<n>', 'turned:<id>', 'again',
   * 'under', 'stops', 'done:<beat>' */
  onEvent: ((e: string) => void) | null = null;
  field: Field;
  private readonly logic: Logic;
  private readonly world: NoticeWorld;
  private readonly seed: number;
  private animals = new Map<string, Animal>();
  private sources: Source[] = [];
  private seg = 0;
  /** mares and foals the Host is bringing back to the way (MEADOW_TUNE.wide) */
  private wide = new Set<string>();
  private step = -1;
  private t = 0;
  /** the Host sits his horses at the door while the rider is up with the herd and too few are turned (the assist) */
  private held = false;

  constructor(logic: Logic, world: NoticeWorld, seed = 14) {
    this.logic = logic;
    this.world = world;
    this.seed = seed;
    this.field = new Field(world, seed);
  }

  /** Step the chapter. */
  update(dt: number, r: MeadowRider, input: MeadowInput = {}): void {
    this.sync();
    if (this.beat === 'idle' || this.beat === 'done' || !(dt > 0)) return;
    this.t += dt;
    switch (this.beat) {
      case 'night':
        if (input.night) this.done('horn');
        break;
      case 'up':
        this.graze(dt);
        if (dist(r, this.middle()) < MEADOW_AT.upR) this.done('up');
        break;
      case 'drive':
        this.drive(dt, r);
        break;
      case 'door':
        if (dist(r, MEADOW_AT.door) < MEADOW_AT.atDoorR) {
          if (this.looked === 0) this.onEvent?.('stops');
          this.looked += dt;
          if (this.looked >= MEADOW_TUNE.look) this.done('stays');
        }
        break;
    }
  }

  /** The herd's middle: the mares and foals still driven (or, with none left, the door). */
  middle(): { x: number; z: number } {
    let x = 0, z = 0, n = 0;
    for (const h of this.herd) if (h.state === 'herd' && h.kind !== 'stallion') {
      x += h.x;
      z += h.z;
      n++;
    }
    return n ? { x: x / n, z: z / n } : MEADOW_AT.door;
  }

  /** The mares and foals: how many there are in all, and how many are turned. */
  counts(): { all: number; turned: number } {
    const mf = this.herd.filter((h) => h.kind !== 'stallion');
    return { all: mf.length, turned: mf.filter((h) => h.state === 'turned').length };
  }

  // ---------------------------------------------------------------- the beats

  private sync(): void {
    const p = this.logic.progress(MEADOW_QUEST);
    const step = p && !p.done ? p.step : this.logic.questState(MEADOW_QUEST) === 'done' ? 99 : -1;
    if (step === this.step) return;
    this.step = step;
    this.t = 0;
    this.beat = step === 99 ? 'done' : step < 0 ? 'idle' : BEATS[step];
    if (this.beat === 'night' || this.beat === 'up') {
      this.setHerd();
      this.flanks.length = 0;
      this.host.length = 0;
    } else if (this.beat === 'drive') this.setDrive();
    else if (this.beat === 'door' || this.beat === 'camp' || this.beat === 'done') this.under();
    if (this.beat === 'door') this.looked = 0;
    if (this.beat !== 'idle' && this.beat !== 'done') this.onEvent?.(this.beat);
  }

  private done(what: string): void {
    this.logic.setFlag('meadow:' + what);
    this.onEvent?.('done:' + what);
  }

  /** The herd on the Running Ground: the mares, each foal by her mother, the stallions on its edge. */
  private setHerd(): void {
    const T = MEADOW_TUNE, S = MEADOW_AT.start;
    this.herd.length = 0;
    for (let i = 0; i < T.mares; i++) this.herd.push({ id: 'mare' + i, kind: 'mare', x: S.x + ((i % 3) - 1) * 4, z: S.z + (Math.floor(i / 3) - 0.5) * 4, yaw: 0, speed: 0, state: 'herd' });
    for (let i = 0; i < T.foals; i++) this.herd.push({ id: 'foal' + i, kind: 'foal', x: S.x + ((i % 3) - 1) * 4 + 1.4, z: S.z + (Math.floor(i / 3) - 0.5) * 4 + 0.6, yaw: 0, speed: 0, state: 'herd' });
    for (let i = 0; i < T.stallions; i++) this.herd.push({ id: 'stallion' + i, kind: 'stallion', x: S.x + (i - 1) * 7, z: S.z - 10, yaw: 0, speed: 0, state: 'herd' });
  }

  /** The herd grazing where it stands while he rides up: a step of the head now and then, no more. */
  private graze(dt: number): void {
    for (const h of this.herd) h.speed = 0;
    void dt;
  }

  /** The drive from its start: the herd on the Running Ground in the field, the Host behind it, the riders on its flanks. */
  private setDrive(): void {
    const T = MEADOW_TUNE, W = MEADOW_AT.way;
    this.tries++;
    this.turned = 0;
    this.turnedHere = 0;
    this.held = false;
    this.seg = 0;
    this.place = 0;
    this.field = new Field(this.world, this.seed + this.tries);
    // they know the way the Host drives them: pressed, each leans along it from where she is
    this.field.way = (a) => this.along(a);
    this.animals.clear();
    this.wide.clear();
    this.sources = [];
    this.setHerd();
    const h0 = Math.atan2(W[1].x - W[0].x, W[1].z - W[0].z);
    const mothers: Animal[] = [];
    for (const h of this.herd) {
      if (h.kind === 'stallion') continue;
      const a = this.field.add(ANIMALS.mare, h.x + this.field.rand(), h.z + this.field.rand(), h0, h.id === 'mare0');
      if (h.kind === 'mare') mothers.push(a);
      else a.follow = mothers[Number(h.id.slice(4)) % mothers.length].id;
      this.animals.set(h.id, a);
      Object.assign(h, { x: a.x, z: a.z, yaw: a.yaw });
    }
    this.host.length = 0;
    for (let i = 0; i < T.host; i++) {
      this.sources.push(this.field.source('rider', 'rider', W[0].x, W[0].z, 2.4));
      this.host.push({ id: 'host' + i, x: W[0].x, z: W[0].z, yaw: h0, speed: 0 });
    }
    this.flanks.length = 0;
    for (const id of flankRiders(this.logic)) this.flanks.push({ id, x: W[0].x, z: W[0].z, yaw: h0, speed: 0 });
    this.placeHost(0);
    this.placeFlanks(0);
    this.onEvent?.('place:0');
  }

  /** Where the way goes from the herd's middle: toward its next point; the segment advances, never back. */
  private heading(mid: { x: number; z: number }): number {
    const W = MEADOW_AT.way;
    // past a point once near it, or once nearer the point after it than it is (a herd cuts a corner)
    while (this.seg < W.length - 2 && (dist(mid, W[this.seg + 1]) < 16 || dist(mid, W[this.seg + 2]) < dist(W[this.seg + 1], W[this.seg + 2]))) this.seg++;
    const to = W[this.seg + 1];
    return Math.atan2(to.x - mid.x, to.z - mid.z);
  }

  /** The unit way along the drive from a place: toward the next point of the way past the nearest one ahead of it. */
  private along(p: { x: number; z: number }): { x: number; z: number } {
    const W = MEADOW_AT.way;
    let k = this.seg + 1;
    while (k < W.length - 1 && (dist(p, W[k]) < 16 || dist(p, W[k + 1]) < dist(W[k], W[k + 1]))) k++;
    const dx = W[k].x - p.x, dz = W[k].z - p.z, d = Math.hypot(dx, dz) || 1;
    return { x: dx / d, z: dz / d };
  }

  /** The Host rides behind the herd's middle, spread across its way, at its pace (faster when it falls behind). */
  private placeHost(dt: number): void {
    const T = MEADOW_TUNE, mid = this.middle(), h = this.heading(mid);
    const fx = Math.sin(h), fz = Math.cos(h);
    this.sources.forEach((s, i) => {
      const side = (i - (this.sources.length - 1) / 2) * T.spread;
      const behind = ARCADE.on ? T.arcadeBehind : T.behind;
      const tx = mid.x - fx * behind + fz * side, tz = mid.z - fz * behind - fx * side;
      const r = this.host[i];
      if (!(dt > 0)) {
        s.x = r.x = tx;
        s.z = r.z = tz;
        return;
      }
      const d = Math.hypot(tx - s.x, tz - s.z);
      const sp = this.held ? 0 : Math.min(d / dt, T.pace * (d > 6 ? 2.2 : 1));
      s.vx = d > 1e-6 ? ((tx - s.x) / d) * sp : 0;
      s.vz = d > 1e-6 ? ((tz - s.z) / d) * sp : 0;
      s.x += s.vx * dt;
      s.z += s.vz * dt;
      s.speed = sp;
      Object.assign(r, { x: s.x, z: s.z, yaw: Math.atan2(s.vx, s.vz), speed: sp });
    });
  }

  /** Each rider holds his flank: his side, and his place along the herd, off the way by MEADOW_TUNE.flank. */
  private placeFlanks(dt: number): void {
    const T = MEADOW_TUNE, mid = this.middle(), h = this.heading(mid);
    const fx = Math.sin(h), fz = Math.cos(h);
    this.flanks.forEach((r, i) => {
      const side = i % 2 ? 1 : -1, along = (Math.floor(i / 2) - (this.flanks.length / 4)) * 7;
      const tx = mid.x + fx * along + fz * T.flank * side, tz = mid.z + fz * along - fx * T.flank * side;
      const d = Math.hypot(tx - r.x, tz - r.z);
      const sp = dt > 0 ? Math.min(d / dt, 12) : 0;
      if (!(dt > 0)) Object.assign(r, { x: tx, z: tz });
      else if (d > 1e-6) {
        r.x += ((tx - r.x) / d) * sp * dt;
        r.z += ((tz - r.z) / d) * sp * dt;
        r.yaw = sp > 0.5 ? Math.atan2(tx - r.x, tz - r.z) : h;
      }
      r.speed = sp;
    });
  }

  /** The stallions run ahead of the herd along the way; nothing turns them. */
  private runStallions(dt: number): void {
    const mid = this.middle(), h = this.heading(mid);
    let k = 0;
    for (const s of this.herd) {
      if (s.kind !== 'stallion') continue;
      const tx = mid.x + Math.sin(h) * MEADOW_TUNE.lead + Math.cos(h) * (k - 1) * 6, tz = mid.z + Math.cos(h) * MEADOW_TUNE.lead - Math.sin(h) * (k - 1) * 6;
      const d = Math.hypot(tx - s.x, tz - s.z), step = Math.min(d, 9 * dt);
      if (d > 1e-6) {
        s.x += ((tx - s.x) / d) * step;
        s.z += ((tz - s.z) / d) * step;
        s.yaw = Math.atan2(tx - s.x, tz - s.z) || s.yaw;
      }
      s.speed = step / dt;
      k++;
    }
  }

  private drive(dt: number, r: MeadowRider): void {
    const T = MEADOW_TUNE;
    let you = this.field.sources.find((s) => s.id === -1);
    if (!you) {
      you = this.field.source('rider', 'rider', r.x, r.z, r.mounted ? 2.4 : 1.7);
      you.id = -1;
    }
    // (the assist: however fast he comes, a mare feels him only at her own distance and never scatters from him, so that
    // he can come up to her and turn her; to the field he is a rider standing where he is)
    const still = ARCADE.on;
    you.vx = still ? 0 : (r.x - you.x) / dt;
    you.vz = still ? 0 : (r.z - you.z) / dt;
    you.x = r.x;
    you.z = r.z;
    you.speed = r.speed;
    you.height = r.mounted ? 2.4 : 1.7;
    this.placeHost(dt);
    this.placeFlanks(dt);
    this.runStallions(dt);
    this.field.step(dt);
    const mid = this.middle(), h = this.heading(mid), fx = Math.sin(h), fz = Math.cos(h);
    const line = this.sources.reduce((s, q) => s + (q.x * fx + q.z * fz), 0) / this.sources.length;
    // the place the herd is at: the riders there take what is turned, up to their number
    const place = MEADOW_AT.placeEnd.findIndex((end) => this.seg < end);
    const now = place < 0 ? 2 : place;
    if (now > this.place) {
      this.place = now;
      this.turnedHere = 0;
      this.onEvent?.('place:' + now);
    }
    for (const m of this.herd) {
      const a = this.animals.get(m.id);
      if (!a || m.state !== 'herd') continue;
      Object.assign(m, { x: a.x, z: a.z, yaw: a.yaw, speed: a.speed });
      // the Host keeps the drive on its way: one run wide of it (pressed on and on, panicked) is ridden down and
      // brought back to it, whatever is behind her, and does not lead the Host and the drive out of the valley (a
      // mare and her foal, the last two driven, ran 900 m west with the Host behind them and the drive never ended)
      const off = offWay(a);
      if (off > T.wide || (this.wide.has(m.id) && off > T.wide * T.back)) {
        this.wide.add(m.id);
        const to = MEADOW_AT.way[Math.min(this.seg + 1, MEADOW_AT.way.length - 1)];
        a.to = { x: to.x, z: to.z, r: 8 };
        continue;
      }
      if (this.wide.delete(m.id)) a.to = null;
      // (the assist: at the Field of Kings, the last place, the riders there take any number)
      const last = ARCADE.on && this.place === MEADOW_AT.placeEnd.length - 1;
      if (this.turnedHere >= T.perPlace && !last) {
        // the riders here have their hands full: the Host rides a stray down and back into the herd
        const out = Math.min(...this.sources.map((s) => dist(s, a))) > T.loose * 0.8;
        a.to = out ? { x: mid.x, z: mid.z, r: 6 } : null;
        continue;
      }
      a.to = null;
      const back = line - (a.x * fx + a.z * fz);
      const near = Math.min(...this.sources.map((s) => dist(s, a)));
      const taken = this.flanks.some((f) => dist(f, a) < T.take);
      // (the assist: one the rider comes near is turned, at any pace and from any side)
      const cut = ARCADE.on && dist(r, a) < T.turnR;
      if (back > T.clearOf || near > T.loose || taken || cut) {
        m.state = 'turned';
        a.out = true;
        this.turned++;
        this.turnedHere++;
        this.onEvent?.('turned:' + m.id);
      }
    }
    const left = this.herd.filter((m) => m.kind !== 'stallion' && m.state === 'herd');
    const atDoor = dist(mid, MEADOW_AT.door) < MEADOW_AT.doorR;
    const lastPlace = this.place === MEADOW_AT.placeEnd.length - 1;
    // (the assist: six turned at the Field of Kings passes at once)
    if (this.turned >= T.pass && (left.length === 0 || atDoor || (ARCADE.on && lastPlace))) {
      this.done('turned');
    } else if (atDoor && left.length && ARCADE.on && dist(r, mid) < MEADOW_AT.upR) {
      // (the assist: at the door with too few turned, the Host sits his horses while the rider is up with the herd)
      this.held = true;
    } else if (atDoor || left.length === 0) {
      // too few turned by the door: the Host has them, and drives them again from the Running Ground
      this.onEvent?.('again');
      this.setDrive();
    } else this.held = false;
  }

  /** The drive done: the stallions and every mare and foal not turned go under the mound; the turned go home. */
  private under(): void {
    if (!this.herd.length) this.setHerd();
    let k = 0;
    for (const h of this.herd) {
      if (h.state === 'turned') continue;
      h.state = 'gone';
      Object.assign(h, { x: MEADOW_AT.door.x, z: MEADOW_AT.door.z, speed: 0 });
      k++;
    }
    this.host.length = 0;
    this.flanks.length = 0;
    if (k && this.beat === 'door') this.onEvent?.('under');
  }
}
