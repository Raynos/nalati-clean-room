// The move up (order 6.6; V2-PLAN 7, "The two moves"; V2-BUILD 7.7): chapter 8 ends at the Captain's fall with
// the stones walking in the Field of Kings, and the river camp goes up the Coiling Dragon road to the Sky Meadow.
// The player rides point; the two riders of the camp hold the flanks; the loads go as a string at a walk (on V1's
// horses until the camel is made, order 5.13a); Marat's flock is driven through the pressure field (pressure.ts),
// knowing the route as a way. One hard place, the crossroads, where the four roads pull a flock four ways, and one
// frightening one, the switchbacks above the brink. At the high camp the site moves there (site.ts).
//
//  - The route: the river camp, the River Road north to the crossroads, the North Road, up the Coiling Dragon
//    Climb (the sky road), along the plateau road and into the high camp. A point every metre.
//  - At the crossroads each sheep is pulled down one of the four roads (her own, by her id) unless a rider is
//    near her: the riders hold the flock on its way through.
//  - What is lost, and how (7.7): nothing by luck. A sheep that panics within `brink` m of the brink goes over (the
//    sign: the flock comes up on the brink); one left more than `behind` m behind the last rider is lost (the sign:
//    at `behindSign`). At the high camp each that comes within `arrive` m of its middle has arrived and beds there.
//  - What is kept: the move's own blob (UpSave): how far the string is along, the field, each sheep's state, the
//    riders and the signs given. A save in mid-move resumes there; one made once it is done reads what arrived.
//
// Pure: no three.js. The game stages it (src/play/move-up-view.ts); the test runs it under node.

import { getRoad } from '../world/layout.ts';
import type { NoticeWorld } from './notice.ts';
import { ANIMALS, ARCADE, Field, type Animal, type Source } from './pressure.ts';
import { SITE } from './site.ts';

export interface XZ {
  x: number;
  z: number;
}

export const UP = {
  /** the flock: Marat's, each a named id */
  sheep: 14,
  /** the string: its pace at a walk, m/s; how far apart the beasts go, m; it waits when the flock's middle is `hold` m behind it, and goes on at `holdOff` */
  pace: 1.2,
  gap: 4.5,
  hold: 40,
  holdOff: 25,
  /** the string waits at most this long, s, and then goes on without the flock; the riders go with it once it is `gone` m ahead of the flock */
  waitMax: 90,
  gone: 70,
  /** the flock knows the route as a way within `wayWithin` m of it, and leans to the point `wayAhead` m on */
  wayWithin: 26,
  wayAhead: 9,
  /** the crossroads: within `crossR` m of it a sheep with no rider within `held` m is pulled down her own road */
  cross: { x: 0, z: 0 } as XZ,
  crossR: 24,
  held: 16,
  /** the three ways to be lost on the move up: panicked within `brink` m of the brink; `behind` m behind the last rider */
  brink: 6,
  brinkSign: 30,
  behind: 80,
  behindSign: 60,
  /** arrived: within this of the high camp's middle, m */
  arrive: 24,
  /** the riders of the camp ride the flock's rear quarters, one each side: `drag` m behind its edge and `flank` m out, at most `riderPace` m/s */
  flank: 2,
  drag: 2.5,
  riderPace: 1.8,
  /** they hold back while the flock is this far ahead of the string's lead, m: the camp goes up together */
  ahead: 15,
  /** once the string is in, a sheep still out after this long is left behind, s */
  lastCall: 120,
  /**
   * The camp waits on the road out, loaded, the flock gathered, until the rider takes the point: in the saddle within
   * this of the flock's middle, m (Gate 4: the move went off on its own while he stood at the fire, and he never saw it)
   */
  takeR: 30,
};

/**
 * The move up as an arcade game (Jake's play, 2026-12-15: the riding quests need to feel "way easier, stickier, and
 * arcadey"). With ARCADE.on the player's rider takes the field's assist (pressure.ts: he reaches farther, never
 * scatters them, turns them straight away from him) and the flock the flock's (it holds together from farther off,
 * keeps along the road after he has pressed it, runs back to the others when it has strayed). Over that:
 *  - the crossroads pull none down another road: the flock knows its way through;
 *  - while he is with the flock (`withR`), one out of its body (`strayR` m from its middle) or fallen `back` m behind
 *    it comes on along the road by herself, at a trot;
 *  - a fright at the brink does not take her over it; one left behind is lost only past `behind` m from every rider.
 * The string and the last call are as they are without it.
 */
export const UP_ARCADE = {
  /** with the player up with the flock (within `withR` m, or out of it under `withSecs` s) the string goes at this, m/s (1.2 without) */
  pace: 6,
  strayR: 16,
  back: 20,
  behind: 160,
  /**
   * he is with the flock within this of its middle, m, and for this long after he was, s; the camp's two riders drive
   * the flank only while he is (left, they sit and wait for him)
   */
  withR: 40,
  withSecs: 10,
};

/** The brink of the climb (7.7): round its second hairpin, from (79, -125) to (84, -151) (docs/look/sites.md "Brinks"). */
export const BRINK: XZ[] = [{ x: 84.3, z: -151.3 }, { x: 81.5, z: -138.3 }, { x: 78.7, z: -125.3 }];

const dist = (a: XZ, b: XZ): number => Math.hypot(a.x - b.x, a.z - b.z);
const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);

/** How far a place is from the brink, m. */
export function brinkDist(x: number, z: number): number {
  let best = Infinity;
  for (let i = 0; i < BRINK.length - 1; i++) {
    const a = BRINK[i], b = BRINK[i + 1];
    const abx = b.x - a.x, abz = b.z - a.z, l2 = abx * abx + abz * abz;
    const t = clamp(((x - a.x) * abx + (z - a.z) * abz) / l2, 0, 1);
    best = Math.min(best, Math.hypot(x - a.x - abx * t, z - a.z - abz * t));
  }
  return best;
}

function nearIdx(pts: XZ[], p: XZ): number {
  let bi = 0, bd = Infinity;
  pts.forEach((q, i) => {
    const d = dist(p, q);
    if (d < bd) {
      bd = d;
      bi = i;
    }
  });
  return bi;
}
function along(id: string, a: XZ, b: XZ): XZ[] {
  const pts = getRoad(id).pts;
  const i = nearIdx(pts, a), j = nearIdx(pts, b);
  const out = i <= j ? pts.slice(i, j + 1) : pts.slice(j, i + 1).reverse();
  return out.map((p) => ({ x: p.x, z: p.z }));
}
function metres(line: XZ[]): XZ[] {
  const out: XZ[] = [line[0]];
  let carry = 0;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], L = dist(a, b);
    if (L < 1e-6) continue;
    let t = 1 - carry;
    while (t <= L) {
      out.push({ x: a.x + ((b.x - a.x) * t) / L, z: a.z + ((b.z - a.z) * t) / L });
      t += 1;
    }
    carry = L - (t - 1);
  }
  const last = line[line.length - 1];
  if (dist(out[out.length - 1], last) > 0.05) out.push(last);
  return out;
}

/** The move up's route, a point every metre: the river camp to the high camp by the crossroads and the Climb. */
export function upRoute(): XZ[] {
  const RC = SITE.river, HC = SITE.high, CROSS = UP.cross;
  const SKY_FOOT = { x: 21, z: -140 }, SKY_TOP = { x: 138, z: -120 };
  const river = getRoad('south').pts, plateau = getRoad('plateau').pts;
  const onRiver = river[nearIdx(river, RC)], onHigh = plateau[nearIdx(plateau, HC)];
  return metres([
    { x: RC.x, z: RC.z }, ...along('south', onRiver, CROSS), ...along('north', CROSS, SKY_FOOT), ...along('sky', SKY_FOOT, SKY_TOP),
    ...along('plateau', SKY_TOP, onHigh), { x: HC.x, z: HC.z },
  ]);
}

/** The four roads out of the crossroads, each as the point 30 m down it: a sheep with no rider near is pulled down hers. */
function crossArms(): XZ[] {
  const arms: XZ[] = [];
  for (const id of ['south', 'north', 'west', 'east']) {
    let pts: XZ[];
    try {
      pts = getRoad(id).pts;
    } catch {
      continue;
    }
    const i = nearIdx(pts, UP.cross);
    if (dist(pts[i], UP.cross) > 20) continue;
    for (const k of [i + 30, i - 30]) if (pts[k]) arms.push({ x: pts[k].x, z: pts[k].z });
  }
  return arms;
}

export type SheepState = 'flock' | 'arrived' | 'lost';
export interface Sheep { id: string; a: Animal; state: SheepState; why?: 'brink' | 'behind'; idx: number }
export interface UpRider { x: number; z: number; speed: number; mounted: boolean }
export type UpEvent = { type: 'go' } | { type: 'brink' } | { type: 'behind'; id: string } | { type: 'lost'; id: string; why: 'brink' | 'behind' } | { type: 'cross' } | { type: 'arrived'; id: string } | { type: 'done' };

/** The move's own blob in the save. */
export interface UpSave {
  v: 1;
  /** the rider has taken the point and the camp is on the road (absent in an older save: under way once a half-minute old) */
  going?: boolean;
  t: number;
  lead: number;
  waitT: number;
  inT: number;
  field: unknown;
  sheep: Array<{ id: string; state: SheepState; why?: 'brink' | 'behind'; idx: number }>;
  riders: XZ[];
  signs: string[];
  done: boolean;
}

export class MoveUp {
  readonly route: XZ[];
  readonly length: number;
  readonly field: Field;
  readonly sheep: Sheep[] = [];
  /** the string's lead, m along the route; each load follows `UP.gap` m behind the one before */
  lead = 0;
  readonly loads = ['elder', 'marat', 'temirkhan', 'gulzhan', 'yours'];
  /** the two riders of the camp, on the flanks */
  readonly riders: XZ[];
  readonly events: UpEvent[] = [];
  onEvent?: (e: UpEvent) => void;
  done = false;
  /** the rider has taken the point: until then the camp waits on the road out (UP.takeR) */
  going = false;
  t = 0;
  private waitT = 0;
  private inT = 0;
  private readonly signs = new Set<string>();
  private readonly arms: XZ[];
  private readonly player: Source;
  private readonly flankers: Source[];
  /** each sheep by her animal's id in the field (ids start at 1) */
  private readonly byId = new Map<number, Sheep>();
  private _arcade = false;
  /** how long since the player was with the flock, s */
  private withT = 0;

  /** The assist (UP_ARCADE): on from ARCADE.on when the move is made; a test of a rule turns it off. */
  get arcade(): boolean {
    return this._arcade && ARCADE.on;
  }
  set arcade(on: boolean) {
    this._arcade = on;
    this.player.assist = on;
    this.field.assist = on;
  }

  constructor(world: NoticeWorld, seed = 11) {
    this.route = upRoute();
    this.length = this.route.length - 1;
    this.arms = crossArms();
    this.field = new Field(world, seed);
    // the flock gathered on the road out of the camp, the string behind it at the camp
    const start = this.route[22], next = this.route[34];
    const yaw = Math.atan2(next.x - start.x, next.z - start.z);
    for (let i = 0; i < UP.sheep; i++) {
      const r = 3 + (i % 5) * 1.6, ang = (i / UP.sheep) * Math.PI * 2;
      const a = this.field.add(ANIMALS.sheep, start.x + Math.sin(ang) * r, start.z + Math.cos(ang) * r, yaw, i === 0);
      this.sheep.push({ id: `sheep_${i + 1}`, a, state: 'flock', idx: 22 });
      this.byId.set(a.id, this.sheep[i]);
    }
    this.riders = [{ x: start.x + 10, z: start.z - 4 }, { x: start.x + 10, z: start.z + 4 }];
    this.player = this.field.source('rider', 'rider', start.x, start.z, 2.4);
    this.flankers = this.riders.map((r) => this.field.source('rider', 'rider', r.x, r.z, 2.4));
    this.field.way = (a) => this.wayFor(a);
    this.arcade = ARCADE.on;
  }

  /** Where a load is: `k` behind the lead. */
  loadAt(k: number): XZ {
    return this.route[clamp(Math.round(this.lead - k * UP.gap), 0, this.length)];
  }

  /** The flock's middle (the ones still with it). */
  middle(): XZ {
    let x = 0, z = 0, n = 0;
    for (const s of this.sheep) if (s.state === 'flock') {
      x += s.a.x;
      z += s.a.z;
      n++;
    }
    return n ? { x: x / n, z: z / n } : this.loadAt(0);
  }

  /** How far along the route the flock's middle is, m. */
  flockAlong(): number {
    const live = this.sheep.filter((s) => s.state === 'flock');
    if (!live.length) return this.lead;
    return live.reduce((s, q) => s + q.idx, 0) / live.length;
  }

  arrived(): string[] {
    return this.sheep.filter((s) => s.state === 'arrived').map((s) => s.id);
  }

  lost(): string[] {
    return this.sheep.filter((s) => s.state === 'lost').map((s) => s.id);
  }

  private emit(e: UpEvent): void {
    this.events.push(e);
    this.onEvent?.(e);
  }

  private sign(key: string, e: UpEvent): void {
    if (this.signs.has(key)) return;
    this.signs.add(key);
    this.emit(e);
  }

  /** The way a sheep leans (a unit direction, as Field.way reads it): toward the route a little on; at the crossroads, down her own road if no rider holds her. */
  private wayFor(a: Animal): XZ | null {
    const to = this.wayPoint(a);
    if (!to) return null;
    const dx = to.x - a.x, dz = to.z - a.z, d = Math.hypot(dx, dz);
    return d > 1e-6 ? { x: dx / d, z: dz / d } : null;
  }

  private wayPoint(a: Animal): XZ | null {
    const s = this.byId.get(a.id);
    if (!s || s.state !== 'flock' || !this.going) return null;
    if (dist(a, UP.cross) < UP.crossR && this.arms.length && !this.arcade) {
      const near = [this.player, ...this.flankers].some((q) => Math.hypot(q.x - a.x, q.z - a.z) < UP.held);
      if (!near) return this.arms[a.id % this.arms.length];
    }
    const i = s.idx;
    if (dist(a, this.route[i]) > UP.wayWithin) return this.arcade ? this.route[i] : null;
    return this.route[Math.min(this.length, i + UP.wayAhead)];
  }

  /** Each sheep's place along the route: the nearest point, looked for near where she was. */
  private placeSheep(): void {
    for (const s of this.sheep) {
      if (s.state !== 'flock') continue;
      let bi = s.idx, bd = Infinity;
      for (let i = Math.max(0, s.idx - 40); i <= Math.min(this.length, s.idx + 40); i++) {
        const d = dist(s.a, this.route[i]);
        if (d < bd) {
          bd = d;
          bi = i;
        }
      }
      s.idx = bi;
    }
  }

  /** Step the move. The rider is the player, on point or wherever he rides. */
  update(dt: number, r: UpRider): void {
    if (this.done || !(dt > 0)) return;
    this.t += dt;
    // the player as a source
    const p = this.player;
    p.vx = (r.x - p.x) / dt;
    p.vz = (r.z - p.z) / dt;
    p.x = r.x;
    p.z = r.z;
    p.speed = r.speed;
    p.height = r.mounted ? 2.4 : 1.7;
    // the camp waits on the road out, the flock grazing where it was gathered, until he rides up to it and takes the point
    if (!this.going) {
      if (r.mounted && dist(r, this.middle()) < UP.takeR) {
        this.going = true;
        this.emit({ type: 'go' });
      } else {
        this.field.step(dt);
        this.placeSheep();
        return;
      }
    }
    // the riders of the camp: each holds a flank of the flock, out from its edge, at a rider's pace
    const m = this.middle(), fa = Math.round(this.flockAlong());
    this.withT = dist(p, m) < UP_ARCADE.withR ? 0 : this.withT + dt;
    const ahead = this.route[Math.min(this.length, fa + 6)], back = this.route[Math.max(0, fa - 6)];
    const hx = ahead.x - back.x, hz = ahead.z - back.z, hl = Math.hypot(hx, hz) || 1;
    // the flock's reach round its middle: the mean distance of its sheep, at least 3 m
    let sum = 0, cnt = 0;
    for (const s of this.sheep) if (s.state === 'flock') {
      sum += Math.min(30, dist(s.a, m));
      cnt++;
    }
    const spread = Math.max(3, cnt ? sum / cnt : 0);
    const holdBack = this.flockAlong() - this.lead > UP.ahead;
    // the flock lost behind: the riders of the camp go on with the string, and what is left behind is left
    const withString = this.lead - this.flockAlong() > UP.gone;
    const tail = this.loadAt(this.loads.length);
    this.flankers.forEach((q, k) => {
      const side = k === 0 ? 1 : -1;
      const out = spread * 0.6 + UP.flank, bk = spread + UP.drag;
      let tx = m.x + (-hz / hl) * side * out - (hx / hl) * bk, tz = m.z + (hx / hl) * side * out - (hz / hl) * bk;
      if (withString) {
        tx = tail.x + side * 3;
        tz = tail.z;
      }
      // (with the assist the camp's riders drive with him: when he has left the flock they sit and wait for him)
      const waiting = this.arcade && !withString && this.withT >= UP_ARCADE.withSecs;
      const d = Math.hypot(tx - q.x, tz - q.z), step = holdBack || waiting ? 0 : Math.min(d, (withString ? 2.5 : 1) * UP.riderPace * dt);
      const ox = q.x, oz = q.z;
      if (d > 1e-6) {
        q.x += ((tx - q.x) / d) * step;
        q.z += ((tz - q.z) / d) * step;
      }
      q.vx = (q.x - ox) / dt;
      q.vz = (q.z - oz) / dt;
      q.speed = Math.hypot(q.vx, q.vz);
      this.riders[k].x = q.x;
      this.riders[k].z = q.z;
    });
    // (the assist: while he is with the flock, one out of its body, or fallen behind it, comes on along the road by
    // herself; a rider who has left it has left them where they are)
    if (this.arcade) {
      for (const s of this.sheep) {
        if (s.state !== 'flock') continue;
        const out = this.withT < UP_ARCADE.withSecs && (dist(s.a, m) > UP_ARCADE.strayR || s.idx < fa - UP_ARCADE.back);
        if (out && s.a.panic <= 0) {
          const off = dist(s.a, this.route[s.idx]) > 4;
          const w = this.route[Math.min(this.length, s.idx + (off ? 1 : UP.wayAhead))];
          s.a.to = { x: w.x, z: w.z, r: 1 };
        } else s.a.to = null;
      }
    }
    this.field.step(dt);
    this.placeSheep();
    // the string: at a walk, waiting when the flock has fallen far behind
    const gapBack = this.lead - this.flockAlong();
    // waitT: 0 going; > 0 waiting that long, s; < 0 done waiting (it goes on until the flock is up with it again)
    if (gapBack < UP.holdOff) this.waitT = 0;
    else if (gapBack > UP.hold && this.waitT >= 0) this.waitT += dt;
    if (this.waitT > UP.waitMax) this.waitT = -1;
    // (arcade: the string goes at UP_ARCADE.pace while the player is with the flock, at a walk when he has left it)
    const pace = this.arcade && this.withT < UP_ARCADE.withSecs ? UP_ARCADE.pace : UP.pace;
    if (this.waitT <= 0) this.lead = Math.min(this.length, this.lead + pace * dt);
    if (dist(m, UP.cross) < UP.crossR) this.sign('cross', { type: 'cross' });
    // losses and arrivals
    const hc = SITE.high;
    const riders: XZ[] = [p, ...this.flankers];
    const lastAlong = Math.min(...riders.map((q) => nearIdx(this.route.slice(Math.max(0, fa - 120), fa + 120), q) + Math.max(0, fa - 120)));
    for (const s of this.sheep) {
      if (s.state !== 'flock') continue;
      const a = s.a;
      if (dist(a, hc) < UP.arrive) {
        s.state = 'arrived';
        a.to = { x: hc.x - 8, z: hc.z - 22, r: 8 };
        this.emit({ type: 'arrived', id: s.id });
        continue;
      }
      const bd = brinkDist(a.x, a.z);
      if (bd < UP.brinkSign) this.sign('brink', { type: 'brink' });
      if (a.panic > 0 && bd < UP.brink && !this.arcade) {
        this.lose(s, 'brink');
        continue;
      }
      const near = Math.min(...riders.map((q) => dist(a, q)));
      if (s.idx < lastAlong && near > (this.arcade ? UP_ARCADE.behind : UP.behind)) {
        this.lose(s, 'behind');
        continue;
      }
      if (s.idx < lastAlong && near > UP.behindSign) this.sign('behind:' + s.id, { type: 'behind', id: s.id });
    }
    // done: the string in, and every sheep in or lost (one still out at the last call is left behind)
    if (this.lead >= this.length) {
      this.inT += dt;
      const out = this.sheep.filter((s) => s.state === 'flock');
      // the sign: half a minute before the last call, each still out is named
      if (this.inT > UP.lastCall - 30) for (const s of out) this.sign('behind:' + s.id, { type: 'behind', id: s.id });
      if (out.length && this.inT > UP.lastCall) for (const s of out) this.lose(s, 'behind');
      if (!this.sheep.some((s) => s.state === 'flock')) {
        this.done = true;
        this.emit({ type: 'done' });
      }
    }
  }

  private lose(s: Sheep, why: 'brink' | 'behind'): void {
    s.state = 'lost';
    s.why = why;
    s.a.out = true;
    this.emit({ type: 'lost', id: s.id, why });
  }

  save(): UpSave {
    return {
      v: 1, going: this.going, t: this.t, lead: this.lead, waitT: this.waitT, inT: this.inT, field: this.field.save(),
      sheep: this.sheep.map((s) => ({ id: s.id, state: s.state, why: s.why, idx: s.idx })),
      riders: this.riders.map((r) => ({ ...r })), signs: [...this.signs], done: this.done,
    };
  }

  load(snap: UpSave): this {
    // (an older save kept no `going`: one barely begun waits for the point, one well under way goes on)
    this.going = typeof snap.going === 'boolean' ? snap.going : snap.t > 30;
    this.t = snap.t;
    this.lead = snap.lead;
    this.waitT = snap.waitT;
    this.inT = snap.inT;
    this.field.load(snap.field);
    snap.sheep.forEach((q, i) => Object.assign(this.sheep[i], q));
    snap.riders.forEach((r, k) => {
      this.riders[k].x = this.flankers[k].x = r.x;
      this.riders[k].z = this.flankers[k].z = r.z;
    });
    for (const k of snap.signs) this.signs.add(k);
    this.done = snap.done;
    return this;
  }
}
