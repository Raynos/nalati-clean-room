// The people's days (docs/V2-BUILD.md order 5.3; V2-PLAN 6, "The people"; 7.9, the one clock): the thirteen named
// people of Aq Bulaq each have a day off the sky's clock (where they work, eat, sit at the fire and sleep) and
// a place in a storm. No three.js and no page, and no time of their own: where a person is follows from the hour and
// whether a storm is on them, nothing else (personAt). People (people.ts) walks each body to it.
//
//   the day   from 4 in the morning to 4 the next: asleep in their yurt, a chore at first light, their work at
//             their post (where V1 stood them, so the story finds them there), the midday meal on the outer ring
//             of the fire, work again, the evening meal there, the evening at the fire while Saule plays (the
//             riders of the valley sit on the inner ring from 18.8), and to bed
//   a storm   each does their own thing: the shepherd, his son and the hunter hold the flock in the corral, the
//             smith and the trader cover what they have, the healer waits at her door for the hurt, the old and the
//             young go under felt, the Horse-Master watches his herd, the Berkutchi keeps his eagle in his hut
//   walking   a person whose place changes walks there at a walk's pace, from the hour the leg begins; a person
//             going to bed or under felt walks to their door and goes in: not seen, and spoken to at the door
//             they come out (people.ts)
//
// The story comes first: a person the story is waiting on stays at their post, awake (people.ts, `wanted`).
// tests/people-days.test.ts is 7.9's check for all thirteen: it sets the hour and finds each where the hour says,
// on open ground, walking only over open ground; and in a storm, where the storm says.

import type { LoopPose } from '../actors/animator.ts';
import { getPoi } from '../world/layout.ts';
import { CAMPFIRE, NPC_SPOTS, RIBBON_POLE } from './placements.ts';
import { HOUR_S } from './valley-riders.ts';

export type PersonDoing = 'sleep' | 'chore' | 'work' | 'eat' | 'fire' | 'shelter' | 'storm';

/** A place a person stands, faces, and whether they are seen there (false: inside, behind felt). */
export interface Spot {
  x: number;
  z: number;
  yaw: number;
  inside?: boolean;
}

export interface DayLeg {
  /** the hour it begins (4 to 28: the hours after midnight are the day's last) */
  from: number;
  at: Spot;
  doing: PersonDoing;
  habit: LoopPose;
}

export interface PersonDay {
  legs: DayLeg[];
  storm: { at: Spot; doing: PersonDoing; habit: LoopPose };
}

/** Where a person is and what they are doing now. */
export interface PersonNow {
  x: number;
  z: number;
  yaw: number;
  doing: PersonDoing;
  habit: LoopPose;
  /** m/s: walking to the leg's place (0: there) */
  speed: number;
  /** seen: false once inside */
  seen: boolean;
}

/** A person's walk, m/s (the riders' on foot, valley-riders.ts DAY.walk). */
export const WALK = 1.3;
/** The day's first hour: before it, the hours are the day before's. */
export const DAY_START = 4;

const face = (x: number, z: number, tx: number, tz: number): number => Math.atan2(tx - x, tz - z);
const CAMP = { x: 36, z: 96 };

/** Each person's post: where V1 stood them, and the story looks for them. */
const post = (id: string): Spot => ({ x: NPC_SPOTS[id].x, z: NPC_SPOTS[id].z, yaw: NPC_SPOTS[id].yaw });

/** A yurt's door, outside it on the camp's side: going "in" is walking here and not being seen. */
function door(x: number, z: number, r: number): Spot {
  const d = Math.hypot(CAMP.x - x, CAMP.z - z) || 1;
  const dx = x + ((CAMP.x - x) / d) * (r + 0.9), dz = z + ((CAMP.z - z) / d) * (r + 0.9);
  return { x: dx, z: dz, yaw: face(dx, dz, x, z), inside: true };
}
/** A yurt that stands behind its POI (props.ts campPlace `behind`). */
function behindDoor(poi: string, r: number): Spot {
  const p = getPoi(poi);
  const d = Math.hypot(p.x - CAMP.x, p.z - CAMP.z) || 1;
  return door(p.x + ((p.x - CAMP.x) / d) * (r + 1.8), p.z + ((p.z - CAMP.z) / d) * (r + 1.8), r);
}

/** The camp's yurts (props.ts campPlace), by who sleeps in each. */
export const YURTS = {
  elder: behindDoor('elder_yurt', 3.7),
  healer: behindDoor('healer_yurt', 2.7),
  /** the hunter's, and a guest's (the Master of the Kokpar) */
  hunter: door(19, 76, 2.9),
  /** Marat's: him, Aruzhan and Timur */
  herder: door(61, 92, 2.8),
  /** Saule's */
  bard: door(41, 121, 2.8),
  /** the smith's, by his forge on the west */
  smith: door(11, 103, 2.9),
  /** the guests': the trader and the Steward */
  guest: door(30, 66, 2.6),
};

/**
 * The outer ring of the fire: the camp eats and sits here (5.4 m out; the riders of the valley take the inner ring,
 * 3.3 m, from the evening). Twelve seats, one each, facing the fire.
 */
export const RING = 5.4;
export const SEATS: Spot[] = Array.from({ length: 12 }, (_, k) => {
  const a = (k / 12) * Math.PI * 2 + 0.2;
  const x = CAMPFIRE.x + Math.sin(a) * RING, z = CAMPFIRE.z + Math.cos(a) * RING;
  return { x, z, yaw: face(x, z, CAMPFIRE.x, CAMPFIRE.z) };
});
const seat = (k: number): Spot => SEATS[k];

/** Other places of the day. */
const at = (x: number, z: number, tx: number, tz: number): Spot => ({ x, z, yaw: face(x, z, tx, tz) });
const CORRAL = getPoi('corral');
export const PLACES = {
  /** at the corral's rail, on the camp side */
  corral: at(CORRAL.x - 6.2, CORRAL.z - 4.8, CORRAL.x, CORRAL.z),
  corral2: at(CORRAL.x - 7.6, CORRAL.z - 1.2, CORRAL.x, CORRAL.z),
  /** before the ribbon pole */
  pole: at(RIBBON_POLE.x + 2.2, RIBBON_POLE.z - 1.6, RIBBON_POLE.x, RIBBON_POLE.z),
  /** the straw butts west of the camp, setting them up */
  butts: at(12.6, 91.2, 9, 91),
  /** at the fire, tending it before the camp is up */
  hearth: at(CAMPFIRE.x - 3.0, CAMPFIRE.z - 1.6, CAMPFIRE.x, CAMPFIRE.z),
  /** the Horse-Master's door, and the Berkutchi's hut */
  herdDoor: (() => {
    const y = getPoi('herd_yurt');
    const cx = y.x + 4.4, cz = y.z - 4.4, a = Math.atan2(-1, 1), r = 3.1 + 0.9;
    const x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r;
    return { x, z, yaw: face(x, z, cx, cz) };
  })(),
};
const inside = (s: Spot): Spot => ({ ...s, inside: true });
const out = (s: Spot): Spot => ({ x: s.x, z: s.z, yaw: s.yaw });

const leg = (from: number, at: Spot, doing: PersonDoing, habit: LoopPose = 'idle'): DayLeg => ({ from, at, doing, habit });

/**
 * The camp's day, for one who works at their post: asleep, a chore, work, the midday meal, work, the evening meal,
 * the fire, bed. `chore` the first light's work; `k` their seat; `bed` the hour to bed.
 */
function campDay(id: string, yurt: Spot, chore: DayLeg | null, k: number, bed: number, habit: LoopPose, work0 = 7, noon = 12.5): DayLeg[] {
  const legs = [leg(DAY_START, yurt, 'sleep')];
  if (chore) legs.push(chore);
  legs.push(leg(work0, post(id), 'work', habit), leg(noon, seat(k), 'eat', 'sit'), leg(noon + 0.9, post(id), 'work', habit));
  legs.push(leg(17.6, seat(k), 'eat', 'sit'), leg(18.8, seat(k), 'fire', 'sit'), leg(bed, yurt, 'sleep'));
  return legs;
}

export const PEOPLE_DAYS: Record<string, PersonDay> = {
  // Grandfather Sarybai: the ribbon pole at first light, then his door; to bed early-ish
  elder: {
    legs: campDay('elder', YURTS.elder, leg(6.4, PLACES.pole, 'chore'), 0, 21.5, 'idle', 7.5),
    storm: { at: YURTS.elder, doing: 'shelter', habit: 'idle' },
  },
  // Temirkhan: looks over the tack at the corral, then the anvil all day
  smith: {
    legs: campDay('smith', YURTS.smith, leg(6, PLACES.corral2, 'chore'), 1, 22, 'hammer'),
    storm: { at: post('smith'), doing: 'storm', habit: 'stir' },
  },
  // Apa Gulzhan: up first to the fire, her pot all day; at her door for the hurt in a storm
  healer: {
    legs: campDay('healer', YURTS.healer, leg(5.6, PLACES.hearth, 'chore', 'stir'), 2, 21.5, 'stir'),
    storm: { at: post('healer'), doing: 'storm', habit: 'idle' },
  },
  // Erbol: sets the butts at first light; in a storm, at the corral with Marat
  hunter: {
    legs: campDay('hunter', YURTS.hunter, leg(5.5, PLACES.butts, 'chore'), 3, 22.5, 'idle'),
    storm: { at: PLACES.corral2, doing: 'storm', habit: 'guard' },
  },
  // Saule: at the fire with her dombra all day and into the night; under the Elder's felt in a storm
  bard: {
    legs: [leg(DAY_START, YURTS.bard, 'sleep'), leg(7.5, post('bard'), 'work', 'sit'), leg(23, YURTS.bard, 'sleep')],
    storm: { at: YURTS.elder, doing: 'shelter', habit: 'idle' },
  },
  // Dauren: lays out his goods; in a storm, covers them where he stands
  trader: {
    legs: campDay('trader', YURTS.guest, null, 4, 21.8, 'idle'),
    storm: { at: post('trader'), doing: 'storm', habit: 'stir' },
  },
  // Marat: the milking at the corral, then the flock; in a storm, the flock in the corral
  shepherd: {
    legs: campDay('shepherd', YURTS.herder, leg(5, PLACES.corral, 'chore', 'stir'), 5, 21, 'guard', 7, 12.6),
    storm: { at: post('shepherd'), doing: 'storm', habit: 'guard' },
  },
  // Aruzhan: with her father at the corral, then at the pole; under the healer's felt in a storm
  child_aruzhan: {
    legs: campDay('child_aruzhan', YURTS.herder, leg(6.5, out(PLACES.corral), 'chore'), 6, 20.5, 'idle', 8),
    storm: { at: YURTS.healer, doing: 'shelter', habit: 'idle' },
  },
  // Timur: at the corral, then with the flock; in a storm, with his father at the rail
  child_timur: {
    legs: campDay('child_timur', YURTS.herder, leg(6.5, PLACES.corral2, 'chore'), 7, 20.5, 'idle', 8),
    storm: { at: PLACES.corral2, doing: 'storm', habit: 'guard' },
  },
  // Batyr Nurlan: the kokpar field all day (it is far for a meal); the evening at the fire, a guest's yurt
  kokpar_master: {
    legs: [
      leg(DAY_START, YURTS.smith, 'sleep'), leg(5.6, post('kokpar_master'), 'work', 'guard'),
      leg(17.2, seat(8), 'eat', 'sit'), leg(18.8, seat(8), 'fire', 'sit'), leg(22, YURTS.smith, 'sleep'),
    ],
    storm: { at: YURTS.smith, doing: 'shelter', habit: 'idle' },
  },
  // Zhanibek: the Sprint's mark all day, the meals at the fire
  race_steward: {
    legs: campDay('race_steward', YURTS.guest, null, 9, 22, 'guard', 6.5),
    storm: { at: YURTS.guest, doing: 'shelter', habit: 'idle' },
  },
  // Kozhakhmet: on the Sky Meadow with his herd, his meals at his door; he watches the herd through a storm
  horsemaster: {
    legs: [
      leg(DAY_START, inside(PLACES.herdDoor), 'sleep'), leg(5.5, post('horsemaster'), 'work', 'guard'),
      leg(12, PLACES.herdDoor, 'eat', 'sit'), leg(13, post('horsemaster'), 'work', 'guard'),
      leg(19, PLACES.herdDoor, 'fire', 'sit'), leg(21.5, inside(PLACES.herdDoor), 'sleep'),
    ],
    storm: { at: post('horsemaster'), doing: 'storm', habit: 'guard' },
  },
  // Old Bakyt: the eagle hunts at first light; at his hut all day; the eagle under the hut's roof in a storm
  eagle_hunter: {
    legs: [
      leg(DAY_START, inside(post('eagle_hunter')), 'sleep'), leg(5, post('eagle_hunter'), 'work', 'guard'),
      leg(12, post('eagle_hunter'), 'eat', 'sit'), leg(13, post('eagle_hunter'), 'work', 'guard'),
      leg(20, inside(post('eagle_hunter')), 'sleep'),
    ],
    storm: { at: inside(post('eagle_hunter')), doing: 'shelter', habit: 'idle' },
  },
};

// ---------------------------------------------------------------- the ways they walk

export interface P {
  x: number;
  z: number;
}
/** Open ground: a person may stand here (the game's openAt over the surface; a test's the same over the real world). */
export type OpenFn = (x: number, z: number) => boolean;

const CELL = 0.5;
/** A walk's way: its points and its length, m. */
export interface Way {
  pts: P[];
  len: number;
}
const wayOf = (pts: P[]): Way => {
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
  return { pts, len };
};

/**
 * A walk being laid a little at a time (layWalks): where its A* stood when a ground test ran out of time (its costs,
 * links, closed cells and heap), and whether it had found the way, so the next call goes on and does not begin again.
 */
export interface Plan {
  g?: Float32Array;
  from?: Int32Array;
  closed?: Uint8Array;
  hf: Float64Array;
  hc: Int32Array;
  hn: number;
  found: boolean;
}

/** planWalk's heap, kept between ways */
let HEAP_F = new Float64Array(4096);
let HEAP_C = new Int32Array(4096);

/**
 * A way on foot from a to b over open ground, round the fire, the yurts, the pole and the rails: A* on a half-metre
 * grid with half a metre's room each side, then pulled straight where the ground allows. `memo` keeps each cell's
 * answer between ways. Falls back to the straight line if no way is found within the box.
 */
export function planWalk(a: P, b: P, open: OpenFn, memo: Map<number, boolean> = new Map(), plan?: Plan): Way {
  const key = (i: number, j: number): number => (i + 4096) * 8192 + (j + 4096);
  const isOpenCell = (i: number, j: number): boolean => {
    const k = key(i, j);
    let v = memo.get(k);
    if (v === undefined) {
      v = open(i * CELL, j * CELL);
      memo.set(k, v);
    }
    return v;
  };
  const roomy = (i: number, j: number): boolean =>
    isOpenCell(i, j) && isOpenCell(i + 1, j) && isOpenCell(i - 1, j) && isOpenCell(i, j + 1) && isOpenCell(i, j - 1);
  const si = Math.round(a.x / CELL), sj = Math.round(a.z / CELL), ei = Math.round(b.x / CELL), ej = Math.round(b.z / CELL);
  const pad = Math.round(20 / CELL);
  const i0 = Math.min(si, ei) - pad, i1 = Math.max(si, ei) + pad, j0 = Math.min(sj, ej) - pad, j1 = Math.max(sj, ej) + pad;
  const W = i1 - i0 + 1, H = j1 - j0 + 1;
  // (a plan left part way by an earlier call goes on from where it stood: its costs, its links, its closed cells, its
  // heap; see layWalks)
  const goOn = !!plan?.g;
  const g = plan?.g ?? new Float32Array(W * H).fill(Infinity);
  const from = plan?.from ?? new Int32Array(W * H).fill(-1);
  const closed = plan?.closed ?? new Uint8Array(W * H);
  const idx = (i: number, j: number): number => (i - i0) + (j - j0) * W;
  const hEst = (i: number, j: number): number => Math.hypot(i - ei, j - ej);
  // a small binary heap of (f, cell), in two typed arrays kept between ways (no garbage per step: the walks are laid
  // during the first load, and the load's garbage is the page's memory)
  let hn = 0;
  const push = (f: number, c: number): void => {
    if (hn === HEAP_F.length) {
      const F = new Float64Array(hn * 2), C = new Int32Array(hn * 2);
      F.set(HEAP_F);
      C.set(HEAP_C);
      HEAP_F = F;
      HEAP_C = C;
    }
    const hf = HEAP_F, hc = HEAP_C;
    hf[hn] = f;
    hc[hn] = c;
    let n = hn++;
    while (n > 0) {
      const p = (n - 1) >> 1;
      if (hf[p] <= hf[n]) break;
      const tf = hf[p], tc = hc[p];
      hf[p] = hf[n];
      hc[p] = hc[n];
      hf[n] = tf;
      hc[n] = tc;
      n = p;
    }
  };
  const pop = (): number => {
    const hf = HEAP_F, hc = HEAP_C;
    const top = hc[0];
    hn--;
    if (hn) {
      hf[0] = hf[hn];
      hc[0] = hc[hn];
      let n = 0;
      for (;;) {
        const l = n * 2 + 1, r = l + 1;
        let m = n;
        if (l < hn && hf[l] < hf[m]) m = l;
        if (r < hn && hf[r] < hf[m]) m = r;
        if (m === n) break;
        const tf = hf[m], tc = hc[m];
        hf[m] = hf[n];
        hc[m] = hc[n];
        hf[n] = tf;
        hc[n] = tc;
        n = m;
      }
    }
    return top;
  };
  const s = idx(si, sj), e = idx(ei, ej);
  let found = !!plan?.found;
  if (goOn && plan) {
    for (let k = 0; k < plan.hn; k++) push(plan.hf[k], plan.hc[k]);
  } else {
    g[s] = 0;
    push(hEst(si, sj), s);
  }
  // the cell being opened out when a ground test ran out of time: it is put back to be opened again
  let at = -1;
  try {
    while (hn && !found) {
    const c = (at = pop());
    if (closed[c]) continue;
    closed[c] = 1;
    if (c === e) {
      found = true;
      break;
    }
    const ci = (c % W) + i0, cj = Math.floor(c / W) + j0;
    for (let di = -1; di <= 1; di++) {
      for (let dj = -1; dj <= 1; dj++) {
        if (!di && !dj) continue;
        const ni = ci + di, nj = cj + dj;
        if (ni < i0 || ni > i1 || nj < j0 || nj > j1) continue;
        const n = idx(ni, nj);
        if (closed[n]) continue;
        // the ends may stand close to a wall (a door, a seat); the way between keeps its room
        if (n !== e && !roomy(ni, nj)) continue;
        // no corner cut between two closed cells
        if (di && dj && (!isOpenCell(ci + di, cj) || !isOpenCell(ci, cj + dj))) continue;
        const ng = g[c] + (di && dj ? Math.SQRT2 : 1);
        if (ng < g[n]) {
          g[n] = ng;
          from[n] = c;
          push(ng + hEst(ni, nj), n);
        }
      }
    }
    at = -1;
    }
  } catch (err) {
    if (!plan) throw err;
    if (at >= 0) {
      closed[at] = 0;
      push(g[at] + hEst((at % W) + i0, Math.floor(at / W) + j0), at);
    }
    plan.g = g;
    plan.from = from;
    plan.closed = closed;
    plan.hf = HEAP_F.slice(0, hn);
    plan.hc = HEAP_C.slice(0, hn);
    plan.hn = hn;
    throw err;
  }
  if (plan) Object.assign(plan, { found, g, from, closed });
  if (!found) return wayOf([{ x: a.x, z: a.z }, { x: b.x, z: b.z }]);
  const cells: P[] = [];
  for (let c = e; c !== -1; c = from[c]) cells.push({ x: ((c % W) + i0) * CELL, z: (Math.floor(c / W) + j0) * CELL });
  cells.reverse();
  cells[0] = { x: a.x, z: a.z };
  cells[cells.length - 1] = { x: b.x, z: b.z };
  // pulled straight: from each point, on to the furthest it can see over open ground
  const clear = (p: P, q: P): boolean => {
    const n = Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) / (CELL * 0.5));
    for (let k = 1; k < n; k++) {
      const x = p.x + ((q.x - p.x) * k) / n, z = p.z + ((q.z - p.z) * k) / n;
      if (!isOpenCell(Math.round(x / CELL), Math.round(z / CELL)) || !open(x, z)) return false;
    }
    return true;
  };
  const pts: P[] = [cells[0]];
  let i = 0;
  while (i < cells.length - 1) {
    let j = cells.length - 1;
    while (j > i + 1 && !clear(cells[i], cells[j])) j--;
    pts.push(cells[j]);
    i = j;
  }
  return wayOf(pts);
}

/** The place a distance along a way, and its heading. */
function alongWay(w: Way, d: number, out: { x: number; z: number; yaw: number }): void {
  const p = w.pts;
  for (let i = 1; i < p.length; i++) {
    const L = Math.hypot(p[i].x - p[i - 1].x, p[i].z - p[i - 1].z);
    if (d <= L || i === p.length - 1) {
      const t = L > 0 ? Math.min(1, Math.max(0, d / L)) : 1;
      out.x = p[i - 1].x + (p[i].x - p[i - 1].x) * t;
      out.z = p[i - 1].z + (p[i].z - p[i - 1].z) * t;
      out.yaw = face(p[i - 1].x, p[i - 1].z, p[i].x, p[i].z);
      return;
    }
    d -= L;
  }
}

/** The ways of each day's walks once laid over open ground (layWalks), by `<person>:<leg>`. */
const WAYS = new Map<string, Way>();
const memo = new Map<number, boolean>();

/**
 * Lay the days' walks over open ground, for at most `ms` this call (the game: a few a frame, so the first load holds
 * nothing up; until a walk is laid it is the straight line). True once all are laid.
 */
export function layWalks(open: OpenFn, ms = Infinity): boolean {
  const t0 = performance.now();
  // (the ground tests are what a way costs, and one way is hundreds of them: a test asked past the budget ends this
  // call, and the next call goes on from the cells already tested (memo). One way laid whole in a frame held that frame
  // 30 to 130 ms, ten frames in a row 20 s into play, and the screen stuttered as he ran, Jake 2026-12-15)
  // (each answer kept to the centimetre, so the straightening's tests between the cells go on from where they were too)
  const timed: OpenFn = Number.isFinite(ms) ? (x, z) => {
    const k = Math.round(x * 100) * 1e7 + Math.round(z * 100);
    let v = TESTED.get(k);
    if (v === undefined) {
      if (performance.now() - t0 > ms) throw OUT_OF_TIME;
      v = open(x, z);
      TESTED.set(k, v);
    }
    return v;
  } : open;
  for (const id of Object.keys(PEOPLE_DAYS)) {
    const legs = PEOPLE_DAYS[id].legs;
    for (let i = 0; i < legs.length; i++) {
      const k = `${id}:${i}`;
      if (WAYS.has(k)) continue;
      if (performance.now() - t0 > ms) return false;
      const a = legs[(i - 1 + legs.length) % legs.length].at, b = legs[i].at;
      // (the walk part laid by the last call goes on from where it stood)
      if (LAYING.key !== k) {
        LAYING.key = k;
        LAYING.plan = { hf: new Float64Array(0), hc: new Int32Array(0), hn: 0, found: false };
      }
      try {
        WAYS.set(k, Math.hypot(a.x - b.x, a.z - b.z) < 0.01 ? wayOf([a, b]) : planWalk(a, b, timed, memo, Number.isFinite(ms) ? LAYING.plan : undefined));
      } catch (e) {
        if (e === OUT_OF_TIME) return false;
        throw e;
      }
    }
  }
  TESTED.clear();
  return true;
}
/** thrown by a ground test asked past layWalks' budget (caught there) */
const OUT_OF_TIME = new Error('layWalks: out of time this frame');
/** layWalks' ground tests by place (to the centimetre), kept between its calls; let go once every walk is laid */
const TESTED = new Map<number, boolean>();
/** the walk layWalks is part way through, and how far its A* has gone */
const LAYING: { key: string; plan: Plan } = { key: '', plan: { hf: new Float64Array(0), hc: new Int32Array(0), hn: 0, found: false } };

/** The way of one leg's walk: laid, or the straight line until it is. */
export function wayTo(id: string, i: number): Way {
  const laid = WAYS.get(`${id}:${i}`);
  if (laid) return laid;
  const legs = PEOPLE_DAYS[id].legs;
  return wayOf([legs[(i - 1 + legs.length) % legs.length].at, legs[i].at]);
}

/** A way from wherever someone is to a place (a storm's): planned over the same ground the days were. */
export function walkTo(a: P, b: P, open: OpenFn): Way {
  return planWalk(a, b, open, memo);
}

/** The hour as the day counts it: 4 to 28. */
export const dayHour = (hour: number): number => {
  const h = ((hour % 24) + 24) % 24;
  return h < DAY_START ? h + 24 : h;
};

/** Which leg of a day is on at an hour, and the one before it. */
export function legAt(day: PersonDay, hour: number): { leg: DayLeg; prev: DayLeg; i: number } {
  const h = dayHour(hour);
  const L = day.legs;
  let i = 0;
  for (let k = 0; k < L.length; k++) if (L[k].from <= h) i = k;
  return { leg: L[i], prev: L[(i - 1 + L.length) % L.length], i };
}

/**
 * Where a person is at an hour, in a storm or not. Walking from the last leg's place while the walk lasts, at
 * WALK: the walk begins as the leg does. In a storm, the storm's place (people.ts walks them there).
 */
export function personAt(id: string, hour: number, storm: boolean, out: PersonNow = { x: 0, z: 0, yaw: 0, doing: 'work', habit: 'idle', speed: 0, seen: true }): PersonNow {
  const day = PEOPLE_DAYS[id];
  if (storm) {
    const s = day.storm;
    out.x = s.at.x;
    out.z = s.at.z;
    out.yaw = s.at.yaw;
    out.doing = s.doing;
    out.habit = s.habit;
    out.speed = 0;
    out.seen = !s.at.inside;
    return out;
  }
  const { leg: l, i } = legAt(day, hour);
  const h = dayHour(hour);
  const way = wayTo(id, i);
  const walked = (h - l.from) * HOUR_S * WALK;
  out.doing = l.doing;
  out.habit = l.habit;
  if (walked < way.len) {
    alongWay(way, walked, out);
    out.speed = WALK;
    out.seen = true;
    return out;
  }
  out.x = l.at.x;
  out.z = l.at.z;
  out.yaw = l.at.yaw;
  out.speed = 0;
  out.seen = !l.at.inside;
  return out;
}
