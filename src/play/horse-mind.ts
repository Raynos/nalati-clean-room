// His mind (order 2.8a; V2-PLAN 3, "His mind"): what he does himself, as data the body is posed by and the
// steed is walked by. Pure TypeScript: the game hands it his place, the rider's, the things about him and the
// questions about the ground, and reads back where he goes, how his head is carried, what he heeds and what his
// small bones do (HorseIdle).
//
// Loose, he stands (his weight shifting, a hind leg rested, his tail at the flies), grazes a step at a time, and
// now and then goes to water near by and drinks. He notices: his ears go to a wolf in the grass, a rider on the
// ridge, the herd on the wind, a sound, before the rider has seen any of it, his head after them. Something that
// frightens him close, his ears are on it first and then he shies, away from it; loose he then bolts a way and
// stands to watch it. Patted, he drops his head and turns it to the hand. Called, he comes from where he is, by
// a way a horse takes (horse-path.ts), at a gallop from far off, and stands at the rider's side.
//
// He refuses what is stupid: loose he never walks over a brink or into water he cannot swim; the rider's
// brink and the water he cannot swim are refused in the saddle by the player's horse sense (player.ts).

import type { HorseIdle } from '../actors/horse-body.ts';
import { PATH, searchPath, walkClear, type HorsePath, type PathGround } from './horse-path.ts';

/** Something he may notice: what it is, where. A sound is noticed once, the frame it is made. */
export interface Thing {
  /** 'dead': a rider of the Host going by (chapter 10's first: he stands for them once he has learned to) */
  kind: 'wolf' | 'rider' | 'herd' | 'sound' | 'dead';
  x: number;
  z: number;
  /** hidden in the grass (a wolf lying up): heard nearer than seen */
  hidden?: boolean;
  /** a sound: how far off it is heard, m; and whether it startles (thunder close, a shout, a shot) */
  range?: number;
  startle?: boolean;
  /** a sound that is thunder (chapter 12's first: he no longer shies at it once learned) */
  thunder?: boolean;
}

/**
 * His firsts that change his mind (order 5.10a; play/firsts.ts, V2-PLAN 3 "What he learns"), set by the game from the
 * save each frame. Until each is learned:
 *  - dead (chapter 10): the Host's riders frighten him within MIND.deadAt, and he shies from them;
 *  - thunder (chapter 12): thunder close startles him, and he shies;
 *  - herd (chapter 14): whistled while the wild herd is within MIND.herdPull of him, he answers the herd first, and
 *    goes toward it at a trot for MIND.herdHold s before he turns and comes.
 * Once learned, he stands for the dead and for the thunder (his ears still go to them), and comes straight to you.
 */
export interface Learned {
  dead: boolean;
  thunder: boolean;
  herd: boolean;
}

/**
 * How far he notices each kind, m (V2-PLAN 3: "his ears and head go to a wolf in the grass, a rider on the ridge,
 * the herd on the wind"). A wolf lying up in the grass is shown to the rider at 15 m (the corner's showAt); he hears
 * it at twice that.
 */
export const NOTICE = { wolf: 50, wolfHidden: 30, rider: 80, herd: 120, sound: 40, dead: 80 };

/** The mind's numbers. */
export const MIND = {
  /** ears on it this long before he may shy: "his ears go forward before he shies" (V2-PLAN 3) */
  earsFirst: 0.45,
  /** a wolf this near frightens him; a startling sound frightens him within its own range */
  shyAt: 16,
  /** the Host's riders this near frighten him, until chapter 10's first, m */
  deadAt: 30,
  /** until chapter 14's first: whistled with the wild herd this near him, m, he goes to it this long first, s */
  herdPull: 60,
  herdHold: 4,
  /** the shy itself, s, and the most he swings away in it, rad */
  shySecs: 0.7,
  shyTurn: 0.55,
  /** loose, the bolt after a shy: how far, m */
  bolt: 22,
  /** not again from the same fright for this long, s */
  shyRest: 9,
  /** a thing that does not frighten him holds his notice this long, s, and is then let be for `bored` s */
  heedFor: 5,
  bored: 40,
  /** loose: stand and graze turns, s (from .. to) */
  stand: [7, 15],
  graze: [10, 22],
  /** he goes to drink every so often, s, to water within `drinkNear` m, and drinks for `drinkFor` s */
  thirst: [50, 110],
  drinkNear: 25,
  drinkFor: [8, 14],
  /** patted: s */
  patFor: 3.2,
  /** called: he comes to `side` m from the rider; a fresh way is found when the rider has gone `again` m from its end */
  again: 6,
  /** coming, and no nearer his way's end (along it) by this in `stuckFor` s: something the way did not know of is in it,
   * and he finds a fresh one from where he is (m, s) */
  stuck: 1.5,
  stuckFor: 4,
  side: 2.4,
  repath: 2,
  /** the search for his way, this long of it a frame at most, ms (a far call round a crag takes tens of ms in all) */
  searchMs: 3,
  /** over 0, in place of searchMs: this many slices of the search a frame (horse-path.ts's SLICE), whatever the clock.
   * The tests set it, so the way he finds does not hang on how busy the machine is */
  searchSlices: 0,
  /** how hard he slows for a corner ahead, m/s2 */
  brake: 6,
  /** water at his muzzle where he drinks: deep enough to drink (and he drinks from deep water at a bank), m */
  drinkDepth: [0.04, 3],
  /** drinking, his muzzle is this far ahead of his middle, m, and he stands in water no deeper than this */
  muzzle: 1.6,
  drinkStand: 0.2,
  /** loose, he walks into water no deeper than this of his own will, m */
  wade: 0.6,
};

/** His walking and running speeds (steed.ts GAITS), handed in so this file stays pure. */
export interface Paces {
  walk: number;
  trot: number;
  canter: number;
  gallop: number;
}

export type Act = 'stand' | 'graze' | 'drink' | 'go-drink' | 'come' | 'shy' | 'bolt' | 'patted';

export interface MindIn {
  dt: number;
  /** his place, heading (faces (sin yaw, cos yaw)) and speed */
  x: number;
  z: number;
  yaw: number;
  speed: number;
  mounted: boolean;
  /** the rider (on foot or up) */
  rx: number;
  rz: number;
  things: readonly Thing[];
}

/** A small seeded random, so a replay is the same (mulberry32). */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class HorseMind {
  act: Act = 'stand';
  /** seconds in this act, and how long it is to last */
  actT = 0;
  actFor = 10;
  /** where he goes this frame, how fast at most, and how near is there (steed.roam's arguments) */
  tx = 0;
  tz = 0;
  pace = 0;
  arrive = 1.2;
  /** his carriage: -1 head down to the grass or the water .. 1 alert (the body's `head`) */
  head = 0.35;
  /** what he heeds now (the body's `attend`), and how long his ears have been on it */
  attend: { x: number; y: number; z: number } | null = null;
  heedT = 0;
  heedKind: Thing['kind'] | null = null;
  /** his firsts that change his mind (order 5.10a): the game sets them from the save */
  learned: Learned = { dead: false, thunder: false, herd: false };
  /** called while green to the herd: how long yet he goes to it first, s, and where it was */
  private herdLeft = 0;
  private herdAt = { x: 0, z: 0 };
  /** his small bones, standing (the body's `idle`) */
  readonly idle: Required<HorseIdle> = { rest: 0, shift: 0, swish: 0, drink: 0, pat: 0, shy: 0 };
  /** in the saddle, a shy's swing this frame, rad/s (positive turns him to his left), and the pace he checks to */
  kick = 0;
  check = Infinity;
  /** said this frame: a snort (patted, a fright seen), a neigh (answering a call from far off) */
  snort = false;
  neigh = false;
  /** the way he is coming by when called, and the corner he is making for */
  path: { x: number; z: number; tight?: boolean }[] = [];
  pathAt = 0;
  /** the rider's place the way was found to */
  private callX = NaN;
  private callZ = NaN;
  private pathTime = -1e9;
  /** where the way was found from, and how far along the segment he is on he is, 0..1 */
  private pathFrom = { x: 0, z: 0 };
  private along = 0;
  /** the search for his way going on over frames, and where it was begun from */
  private seeking: Generator<HorsePath | void, HorsePath, void> | null = null;
  private seekFrom = { x: 0, z: 0 };
  private thirst: number;
  private restSide = 1;
  private shyCd = 0;
  private shyFrom = { x: 0, z: 0 };
  private shySide = 1;
  private bored = new Map<string, number>();
  private heedKey = '';
  private rand: () => number;
  private patFrom = { x: 0, z: 0 };
  /** where he is walking to of his own will: the next bite, the water's edge, away from a fright */
  private goal = { x: 0, z: 0 };
  private time = 0;
  /** coming: how near the way's end he has come, and how long since he came nearer */
  private stuckLeft = Infinity;
  private stuckT = 0;

  readonly ground: PathGround;
  readonly paces: Paces;

  constructor(ground: PathGround, paces: Paces, seed = 7) {
    this.ground = ground;
    this.paces = paces;
    this.rand = rng(seed);
    this.thirst = this.between(MIND.thirst);
  }

  private between(r: readonly number[]): number {
    return r[0] + (r[1] - r[0]) * this.rand();
  }

  /** Called (the whistle): he comes from where he is by a way a horse takes, to the rider's side. */
  call(i: MindIn): void {
    if (i.mounted) return;
    const d = Math.hypot(i.x - i.rx, i.z - i.rz);
    if (this.act !== 'come' && d > 40) this.neigh = true;
    // (a way from an earlier call is no way now)
    if (this.act !== 'come') this.path = [];
    // the wild herd near him, and he not yet hers over it (chapter 14's first): he answers the herd first
    const herd = this.learned.herd || this.act === 'come' ? undefined : i.things.find((t) => t.kind === 'herd' && Math.hypot(t.x - i.x, t.z - i.z) < MIND.herdPull);
    this.herdLeft = herd ? MIND.herdHold : 0;
    if (herd) {
      this.herdAt.x = herd.x;
      this.herdAt.z = herd.z;
      this.neigh = true;
    }
    this.go('come', 240);
    this.callX = NaN;
    this.stuckLeft = Infinity;
    this.stuckT = 0;
  }

  /** Patted by a hand at (x, z): he drops his head and turns it to the hand. */
  pat(x: number, z: number): void {
    if (this.act === 'shy' || this.act === 'bolt') return;
    this.patFrom.x = x;
    this.patFrom.z = z;
    this.snort = true;
    this.go('patted', MIND.patFor);
  }

  /** Called, he found no way at all to the rider (set here, cleared by whoever acts on it). */
  lost = false;

  get coming(): boolean {
    return this.act === 'come';
  }

  private go(act: Act, secs: number): void {
    if (act !== 'come') this.seeking = null;
    this.act = act;
    this.actT = 0;
    this.actFor = secs;
  }

  update(i: MindIn): void {
    const dt = i.dt;
    this.time += dt;
    this.actT += dt;
    this.snort = false;
    this.kick = 0;
    this.check = Infinity;
    if (this.act !== 'come') this.neigh = false;
    this.shyCd = Math.max(0, this.shyCd - dt);
    // ---- what he notices
    const fright = this.notice(i);
    // ---- a fright close, his ears on it first: he shies away from it
    // (a sound is heard the frame it is made: a crack close startles him at once, with no time for his ears first)
    if (fright && this.shyCd <= 0 && (this.heedT >= MIND.earsFirst || fright.kind === 'sound') && this.act !== 'shy') {
      this.shyFrom.x = fright.x;
      this.shyFrom.z = fright.z;
      // away: the side of him it is not on
      const side = Math.sin(i.yaw) * (fright.z - i.z) - Math.cos(i.yaw) * (fright.x - i.x);
      this.shySide = side >= 0 ? 1 : -1;
      this.shyCd = MIND.shyRest;
      this.snort = true;
      this.go('shy', MIND.shySecs);
    }
    if (i.mounted) this.ridden(i);
    else this.loose(i);
    this.small(i);
  }

  /** The thing he heeds now, if any; returns it when it frightens him. */
  private notice(i: MindIn): Thing | null {
    let best: Thing | null = null, bestScore = -Infinity, fright: Thing | null = null;
    for (const t of i.things) {
      const d = Math.hypot(t.x - i.x, t.z - i.z);
      const reach = t.kind === 'wolf' ? (t.hidden ? NOTICE.wolfHidden : NOTICE.wolf) : t.kind === 'sound' ? (t.range ?? NOTICE.sound) : NOTICE[t.kind];
      if (d > reach) continue;
      const threat = this.frightens(t);
      const key = threat ? '' : this.keyOf(t);
      if (!threat && (this.bored.get(key) ?? 0) > this.time) continue;
      // a threat first, the nearest of a kind
      const score = (threat ? 1000 : t.kind === 'sound' ? 500 : t.kind === 'rider' || t.kind === 'dead' ? 200 : 100) - d;
      if (score > bestScore) {
        bestScore = score;
        best = t;
      }
      const near = t.kind === 'sound' || d < (t.kind === 'dead' ? MIND.deadAt : MIND.shyAt);
      if (threat && near && (!fright || d < Math.hypot(fright.x - i.x, fright.z - i.z))) fright = t;
    }
    if (best) {
      const key = this.keyOf(best);
      if (key !== this.heedKey || this.heedKind !== best.kind) {
        this.heedKey = key;
        this.heedKind = best.kind;
        this.heedT = best.kind === 'sound' && this.attend ? this.heedT : 0;
      }
      this.heedT += i.dt;
      this.attend = { x: best.x, y: best.kind === 'dead' ? 1.6 : 0.6, z: best.z };
      const threat = this.frightens(best);
      if (!threat && this.heedT > MIND.heedFor) this.bored.set(key, this.time + MIND.bored);
    } else {
      this.attend = null;
      this.heedKey = '';
      this.heedKind = null;
      this.heedT = 0;
    }
    return fright;
  }

  /** Whether a thing frightens him: a wolf; a startling sound, but thunder only until chapter 12's first; the Host's
   * riders until chapter 10's (order 5.10a). */
  frightens(t: Thing): boolean {
    if (t.kind === 'wolf') return true;
    if (t.kind === 'sound') return !!t.startle && !(t.thunder && this.learned.thunder);
    if (t.kind === 'dead') return !this.learned.dead;
    return false;
  }

  /** A thing's place, in 10 m squares, by kind: the same rider moving a little is the same rider. */
  private keyOf(t: Thing): string {
    return t.kind + ':' + Math.round(t.x / 10) + ':' + Math.round(t.z / 10);
  }

  /** In the saddle the rider walks him; his mind only shies, a swing away and a check. */
  private ridden(i: MindIn): void {
    this.pace = 0;
    this.path.length = 0;
    if (this.act === 'shy') {
      const u = this.actT / this.actFor;
      // the swing comes and goes over the shy, and comes to shyTurn in all
      this.kick = ((this.shySide * MIND.shyTurn * Math.PI) / (2 * this.actFor)) * Math.sin(Math.PI * Math.min(1, u));
      this.check = this.paces.walk;
      if (this.actT >= this.actFor) this.go('stand', 1);
    } else if (this.act !== 'stand') this.go('stand', 1);
    this.head = this.attend ? 0.8 : 0.35;
  }

  /** Loose: stand, graze, drink, come when called, bolt after a shy. */
  private loose(i: MindIn): void {
    const P = this.paces;
    this.tx = i.x;
    this.tz = i.z;
    this.pace = 0;
    this.arrive = 1.2;
    const threat = this.heedKind === 'wolf' || this.heedT > 0 && this.heedKind === 'sound' || this.heedKind === 'dead' && !this.learned.dead;
    switch (this.act) {
      case 'come': {
        // green to the herd (until chapter 14's first): he answers it first, and goes toward it before he turns
        if (this.herdLeft > 0) {
          this.herdLeft -= i.dt;
          this.tx = this.herdAt.x;
          this.tz = this.herdAt.z;
          this.pace = P.trot;
          this.arrive = 4;
          break;
        }
        // held up (by a trunk or a rock the way was pulled tight past): a fresh way from where he stands
        if (!Number.isNaN(this.callX) && this.path.length && !this.seeking) {
          const left = this.pathLeft(i);
          if (left < this.stuckLeft - MIND.stuck) {
            this.stuckLeft = left;
            this.stuckT = 0;
          } else if ((this.stuckT += i.dt) > MIND.stuckFor) {
            this.callX = NaN;
            this.stuckT = 0;
            this.stuckLeft = Infinity;
          }
        }
        const moved = Math.hypot(i.rx - this.callX, i.rz - this.callZ);
        // (a fresh way when the rider has moved on, no oftener than every `repath` s: the search is not free)
        if (Number.isNaN(this.callX) || (moved > MIND.again && this.time - this.pathTime > MIND.repath)) {
          this.pathTime = this.time;
          this.seeking = this.seek(i.x, i.z, i.rx, i.rz);
          this.seekFrom = { x: i.x, z: i.z };
          this.callX = i.rx;
          this.callZ = i.rz;
        }
        // the search, a few ms of it a frame (a far call round a crag is too much for one frame on a phone); he sets
        // off along the best way it has so far, and takes the better one when it has it
        for (let n = 0, t0 = performance.now(); this.seeking && (MIND.searchSlices > 0 ? n < MIND.searchSlices : performance.now() - t0 < MIND.searchMs); n++) {
          const r = this.seeking.next();
          if (r.done) this.seeking = null;
          if (r.value) this.takeWay(r.value);
        }
        // he follows the way by a point on it a little ahead of him (more the faster he goes), and comes to each
        // corner no faster than lets him round it within the room the way was given (PATH.room)
        const P0 = this.path;
        // (no way yet, or at the end of the best so far while a better is looked for: he waits on it)
        if (!P0.length) {
          if (!this.seeking) {
            // (no way to the rider at all: the game may put him down nearer, horse-sense.ts)
            this.lost = true;
            this.go('stand', this.between(MIND.stand));
          }
          break;
        }
        const end = P0[P0.length - 1];
        if (Math.hypot(i.rx - i.x, i.rz - i.z) < MIND.side + 0.4 || (Math.hypot(end.x - i.x, end.z - i.z) < 0.8 && !this.seeking)) {
          this.go('stand', this.between(MIND.stand));
          break;
        }
        if (Math.hypot(end.x - i.x, end.z - i.z) < 0.8) break;
        // the segment he is on: from the corner before (his start for the first) to pathAt; on past it once level
        for (;;) {
          const a = this.pathAt > 0 ? P0[this.pathAt - 1] : this.pathFrom, b = P0[this.pathAt];
          const lx = b.x - a.x, lz = b.z - a.z, l2 = lx * lx + lz * lz || 1;
          const u = ((i.x - a.x) * lx + (i.z - a.z) * lz) / l2;
          if ((u < 1 && Math.hypot(b.x - i.x, b.z - i.z) > 1) || this.pathAt >= P0.length - 1) {
            this.along = Math.max(0, Math.min(1, u));
            break;
          }
          this.pathAt++;
        }
        const sp = Math.abs(i.speed);
        // (where the way is tight he walks it, on it)
        const tight = !!P0[this.pathAt].tight || !!P0[Math.min(P0.length - 1, this.pathAt + 1)].tight;
        const look = tight ? 0.8 : 1 + 0.75 * sp;
        const carrot = this.ahead(look);
        this.tx = carrot.x;
        this.tz = carrot.z;
        this.arrive = Math.hypot(end.x - carrot.x, end.z - carrot.z) < 0.01 ? 0.6 : 0.2;
        // the pace: the next corner's turn, and the room to slow for it
        const left = this.pathLeft(i);
        let pace = left > 30 ? P.gallop : left > 8 ? P.canter : P.trot;
        for (let k = this.pathAt, dist = 0, x = i.x, z = i.z; k < P0.length - 1 && dist < 40; k++) {
          dist += Math.hypot(P0[k].x - x, P0[k].z - z);
          x = P0[k].x;
          z = P0[k].z;
          const ax = P0[k].x - (k > 0 ? P0[k - 1].x : this.pathFrom.x), az = P0[k].z - (k > 0 ? P0[k - 1].z : this.pathFrom.z);
          const bx = P0[k + 1].x - P0[k].x, bz = P0[k + 1].z - P0[k].z;
          const th = Math.acos(Math.max(-1, Math.min(1, (ax * bx + az * bz) / ((Math.hypot(ax, az) * Math.hypot(bx, bz)) || 1))));
          const vc = Math.max(P.walk, Math.min(P.gallop, ((2 * PATH.room * 0.7) / Math.max(Math.sin(th / 2), 0.05) - 1) / 0.75));
          pace = Math.min(pace, Math.sqrt((P0[k + 1].tight ? P.walk * P.walk : vc * vc) + 2 * MIND.brake * dist));
        }
        this.pace = tight ? P.walk : pace;
        if (this.actT > this.actFor) this.go('stand', 5);
        break;
      }
      case 'shy': {
        // a quick jump sideways and away from it
        const ax = i.x - this.shyFrom.x, az = i.z - this.shyFrom.z, l = Math.hypot(ax, az) || 1;
        this.tx = i.x + (ax / l) * 6;
        this.tz = i.z + (az / l) * 6;
        this.pace = P.trot;
        this.arrive = 0.5;
        if (this.actT >= this.actFor) {
          this.bolt(i);
        }
        break;
      }
      case 'bolt': {
        this.tx = this.goal.x;
        this.tz = this.goal.z;
        this.pace = P.canter;
        this.arrive = 2;
        if (Math.hypot(this.tx - i.x, this.tz - i.z) < 2.5 || this.actT > this.actFor) this.go('stand', this.between(MIND.stand));
        break;
      }
      case 'go-drink': {
        this.tx = this.goal.x;
        this.tz = this.goal.z;
        this.pace = P.walk;
        // he walks at the water and stops with his muzzle over it, facing it
        this.arrive = MIND.muzzle;
        if (Math.hypot(this.tx - i.x, this.tz - i.z) < MIND.muzzle + 0.2) this.go('drink', this.between(MIND.drinkFor));
        else if (this.actT > 40) this.go('stand', 5);
        break;
      }
      case 'drink':
      case 'patted':
      case 'stand':
      case 'graze': {
        if (threat && this.act !== 'patted') {
          // something he heeds that frightens him: he stands and watches it
          if (this.act !== 'stand') this.go('stand', 4);
          this.actT = 0;
          break;
        }
        if (this.act === 'graze' && this.actT > 0) {
          // a step or two now and then to the next bite
          const k = Math.floor(this.actT / 4.5), was = Math.floor((this.actT - i.dt) / 4.5);
          if (k !== was) {
            this.goal.x = i.x;
            this.goal.z = i.z;
            // mostly on the way he faces, else wherever there is grass (it grows on dry ground)
            for (let k = 0; k < 4; k++) {
              const a = i.yaw + (this.rand() - 0.5) * (k === 0 ? 1.6 : 2 * Math.PI), s = 0.7 + this.rand() * 0.9;
              const x = i.x + Math.sin(a) * s, z = i.z + Math.cos(a) * s;
              // (and not into the rider standing by him)
              if (Math.hypot(x - i.rx, z - i.rz) > MIND.side - 0.4 && this.safe(i.x, i.z, x, z, MIND.drinkStand)) {
                this.goal.x = x;
                this.goal.z = z;
                break;
              }
            }
          }
          if (k > 0) {
            this.tx = this.goal.x;
            this.tz = this.goal.z;
            this.pace = P.walk * 0.5;
            this.arrive = 0.3;
          }
        }
        if (this.actT < this.actFor) break;
        this.thirst -= this.actFor;
        if (this.act === 'drink' || this.act === 'patted') this.go('stand', this.between(MIND.stand));
        else if (this.thirst <= 0 && this.findWater(i)) {
          this.thirst = this.between(MIND.thirst);
          this.go('go-drink', 40);
        } else if (this.act === 'stand') {
          this.go('graze', this.between(MIND.graze));
          this.goal.x = i.x;
          this.goal.z = i.z;
        } else {
          this.restSide = -this.restSide;
          this.go('stand', this.between(MIND.stand));
        }
        break;
      }
    }
  }

  /** The point `d` m along the way ahead of where he is on it. */
  private ahead(d: number): { x: number; z: number } {
    const P0 = this.path;
    let k = this.pathAt;
    const a = k > 0 ? P0[k - 1] : this.pathFrom;
    let x = a.x + (P0[k].x - a.x) * this.along, z = a.z + (P0[k].z - a.z) * this.along;
    for (; k < P0.length; k++) {
      const l = Math.hypot(P0[k].x - x, P0[k].z - z);
      if (l >= d) return { x: x + ((P0[k].x - x) / l) * d, z: z + ((P0[k].z - z) / l) * d };
      d -= l;
      x = P0[k].x;
      z = P0[k].z;
    }
    return { x, z };
  }

  /** The way left to walk when called, m. */
  /**
   * His way to the rider's side: the side of the rider he comes from, `side` m off (or the nearest side of the
   * rider to that his body fits at, and can be come to: a side shut off from him by rock or a bank is passed over
   * for the next); if none is found inside the near box (a crag or a bank between them), he looks farther round,
   * so that whatever stands between them a call he can answer is answered. A slice at a time (horse-path's
   * searchPath); it yields the best way so far when it has to look farther, and returns the best.
   */
  private *seek(x: number, z: number, rx: number, rz: number): Generator<HorsePath | void, HorsePath, void> {
    const G = this.ground, a = Math.atan2(x - rx, z - rz);
    let p: HorsePath | null = null, tries = 0;
    for (const off of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.2, -2.2, Math.PI]) {
      const sx = rx + Math.sin(a + off) * MIND.side, sz = rz + Math.cos(a + off) * MIND.side;
      if (!G.fits(sx, sz) || G.water(sx, sz) > MIND.wade) continue;
      const q: HorsePath = yield* searchPath(G, x, z, sx, sz);
      if (!p || (q.whole && !p.whole)) p = q;
      if (q.whole || ++tries >= 3) break;
    }
    p ??= yield* searchPath(G, x, z, rx + Math.sin(a) * MIND.side, rz + Math.cos(a) * MIND.side);
    if (p.whole) return p;
    yield p;
    const gx = rx + Math.sin(a) * MIND.side, gz = rz + Math.cos(a) * MIND.side;
    const ok = G.fits(gx, gz) && G.water(gx, gz) <= MIND.wade;
    for (const m of [...PATH.wider, -PATH.wider[0]]) {
      const e = p.points.length ? p.points[p.points.length - 1] : { x, z };
      const q: HorsePath = yield* searchPath(G, x, z, ok ? gx : rx, ok ? gz : rz, Math.abs(m), m < 0 ? Infinity : PATH.tight);
      const qe = q.points.length ? q.points[q.points.length - 1] : { x, z };
      if (q.whole || Math.hypot(qe.x - rx, qe.z - rz) < Math.hypot(e.x - rx, e.z - rz) - 1) {
        p = q;
        if (p.whole) return p;
        yield p;
      }
    }
    return p;
  }

  /** He takes a way the search has given (from where it was begun). */
  private takeWay(p: HorsePath): void {
    if (p.points === this.path) return;
    this.path = p.points;
    this.pathAt = 0;
    this.pathFrom = { ...this.seekFrom };
    this.stuckLeft = Infinity;
    this.stuckT = 0;
  }

  private pathLeft(i: MindIn): number {
    let s = 0, x = i.x, z = i.z;
    for (let k = this.pathAt; k < this.path.length; k++) {
      s += Math.hypot(this.path[k].x - x, this.path[k].z - z);
      x = this.path[k].x;
      z = this.path[k].z;
    }
    return s;
  }

  /** After a shy, loose: away from it at a canter, by a way he can take, then he stands to watch it. */
  private bolt(i: MindIn): void {
    const ax = i.x - this.shyFrom.x, az = i.z - this.shyFrom.z, l = Math.hypot(ax, az) || 1;
    const base = Math.atan2(ax / l, az / l);
    for (const off of [0, 0.5, -0.5, 1, -1, 1.6, -1.6]) {
      for (const far of [MIND.bolt, MIND.bolt * 0.6, MIND.bolt * 0.3]) {
        const x = i.x + Math.sin(base + off) * far, z = i.z + Math.cos(base + off) * far;
        if (this.safe(i.x, i.z, x, z)) {
          this.goal.x = x;
          this.goal.z = z;
          this.go('bolt', 8);
          return;
        }
      }
    }
    this.go('stand', 4);
  }

  /** A walk he takes of his own will: clear all the way, over no brink, and into no water past his knees. */
  private safe(ax: number, az: number, bx: number, bz: number, wet: number = MIND.wade): boolean {
    if (!walkClear(this.ground, ax, az, bx, bz)) return false;
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5));
    for (let k = 1; k <= n; k++) {
      const u = k / n;
      if (this.ground.water(ax + (bx - ax) * u, az + (bz - az) * u) > wet) return false;
    }
    return true;
  }

  /** Water to drink near by: the nearest edge where it is deep enough to drink and shallow enough to stand. */
  private findWater(i: MindIn): boolean {
    const [lo, hi] = MIND.drinkDepth;
    for (let r = MIND.muzzle + 0.3; r <= MIND.drinkNear; r += 0.5) {
      const n = Math.ceil((Math.PI * 2 * r) / 0.75);
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2;
        const x = i.x + Math.sin(a) * r, z = i.z + Math.cos(a) * r;
        const w = this.ground.water(x, z);
        if (w < lo || w > hi) continue;
        // where he stands to drink it, his muzzle's reach short of it: dry or nearly
        const sx = x - Math.sin(a) * MIND.muzzle, sz = z - Math.cos(a) * MIND.muzzle;
        if (this.ground.water(sx, sz) > MIND.drinkStand || !this.safe(i.x, i.z, sx, sz, MIND.drinkStand)) continue;
        this.goal.x = x;
        this.goal.z = z;
        return true;
      }
    }
    return false;
  }

  /** His carriage and small bones for the act he is in. */
  private small(i: MindIn): void {
    const I = this.idle, dt = i.dt;
    const ease = (v: number, to: number, rate: number): number => v + (to - v) * Math.min(1, dt * rate);
    const still = Math.abs(i.speed) < 0.15;
    const act = this.act;
    const alert = !!this.attend;
    let head = 0.35;
    if (!i.mounted) {
      if ((act === 'graze' || act === 'drink') && !alert) head = -1;
      else if (act === 'patted') head = 0.1;
      else if (alert) head = this.heedKind === 'wolf' ? 1 : 0.7;
    } else head = alert ? 0.8 : 0.35;
    if (act === 'shy') head = 1;
    this.head = head;
    // a hind leg rested, standing a while with nothing to heed; the other after the next graze
    I.rest = ease(I.rest, !i.mounted && still && act === 'stand' && !alert && this.actT > 2 ? this.restSide : 0, 1.2);
    I.shift = ease(I.shift, still ? 1 : 0, 1);
    // the flies: his tail at them now and then, standing or grazing
    const fly = Math.max(0, Math.sin(this.time * 0.31) * Math.sin(this.time * 0.17 + 1)) > 0.35 ? 1 : 0;
    I.swish = ease(I.swish, still && !alert ? fly : 0, 2);
    I.drink = ease(I.drink, act === 'drink' ? 1 : 0, 2);
    I.pat = ease(I.pat, act === 'patted' ? 1 : 0, act === 'patted' ? 4 : 1.5);
    I.shy = ease(I.shy, act === 'shy' ? 1 : 0, act === 'shy' ? 14 : 3);
    // patted, he turns his head to the hand
    if (act === 'patted' && !this.attend) this.attend = { x: this.patFrom.x, y: 1, z: this.patFrom.z };
  }
}
