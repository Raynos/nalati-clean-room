// The ten riders' days and their part at a call (order 5.1; V2-PLAN 6, "Other riders"). No three.js and no page:
// node tests it (tests/valley-riders.test.ts), and src/play/valley-riders-view.ts draws it.
//
// A rider's day is a string of legs on the one clock (sky.hour), laid end to end, so where he is follows from
// the hour alone: a clock moved on (a rest, a load) never strands him. He sets out from his camp beyond the edge
// of the valley, comes in by his road, takes work at the board, rides out to it, rides his race at the Valley
// Sprint, sits at the fire with the others in the evening, and goes home by his road. He rides the roads and
// trails (a graph of src/world/layout.ts's ROADS) and leaves them only for the last stretch to where he is going.
//
// At a call the nearest rider within reach leaves his day and takes the flank the player is not on: the other
// side of the call's line (where the flock is going, the herd running, the road the caravan is on), and holds
// it, crossing over if the player does, until the call is over. Then he rides back into his day. For the Storm
// Walker's call (order 8.7) the riders gather instead: the nearest few each take a place on a ring round him.

import { RACE_ROUTES } from './riding.ts';
import { ROADS } from '../world/layout.ts';
import { BOARD, CAMPFIRE, NPC_SPOTS } from './placements.ts';
import { type GestureKind, type RiderDef, RIDERS, type RoadId } from '../game/data/riders.ts';

/** What he is doing, as the plan names it (the test looks for each). */
export type Doing = 'away' | 'come' | 'water' | 'board' | 'to-work' | 'work' | 'to-race' | 'start' | 'race' | 'to-fire' | 'fire' | 'go' | 'call' | 'back';
/** How his body is held: in the saddle moving or at a stand, on foot standing, walking or sitting; drinking (his horse). */
export type Pose = 'ride' | 'halt' | 'drink' | 'stand' | 'walk' | 'sit';

/** Seconds of play to an hour of the clock (Sky.rate: a day in 22 minutes). */
export const HOUR_S = (22 * 60) / 24;

export const DAY = {
  /** the hour he sets out is his own (RiderDef.out); the day is laid from then to 4 the next morning */
  end: 28,
  /** the two races of the day at the Valley Sprint, by the clock */
  race: [11, 15] as const,
  /** to the fire from this hour (plus a little each, so they come in one by one), and away from it */
  fire: 18.8,
  leave: 22.4,
  /** paces, m/s: on the road, in the valley, racing, on foot */
  road: 6.5,
  trot: 4.5,
  walk: 1.3,
  /** at work he rides a slow ring this wide round the place (m), at this pace */
  ring: 7,
  ringPace: 1.6,
  /** at the board, on foot */
  board: 0.4,
};

export const CALL = {
  /** a call is seen and heard this far (V2-PLAN 6: from anywhere; 5.4: three hundred metres) */
  reach: 300,
  /** he holds the flank this far out from the call's line */
  flank: 16,
  /** paces to the call and back into his day */
  gallop: 11,
  back: 8,
  /** turn, radians a second, at a gallop */
  turn: 1.8,
};

/**
 * Each call's line: where the trouble is going (V2-PLAN 6, "Calls"), as a way along the ground; the flank is
 * either side of it. Wolves at the flock by the corral, the flock drifting east along the camp's edge; the wild
 * herd's stampede, south over the running ground toward the brink; the caravan on the Kings Road, west to east;
 * the foals brought in, from the running ground to the horse-master's yurt; the dead along the Rim.
 */
export const CALL_LINE: Record<string, [number, number]> = {
  hap_wolf_raid: [1, 0],
  hap_stampede: [0, 1],
  hap_caravan: [1, 0],
  hap_storm_front: [-36, -22],
  hap_ghost_procession: [1, -0.4],
  hap_storm_walker: [1, 0],
};

/**
 * The sixth call (order 8.7): the Storm Walker on the Table. The riders do not take a flank: the nearest `n` within
 * reach gather round him, each at his own place on a ring `r` m out (wider than the giant's sweep), facing in, and
 * hold it while the call is up.
 */
export const GATHER = { n: 4, r: 30, reach: 600 };

/** How long his answer to a gesture shows, seconds. */
export const ANSWER_S = 3.2;
/** A gesture made with no name tapped goes to the nearest rider this close, more to one in front. */
export const GESTURE_REACH = 30;

// ---------------------------------------------------------------- paths

interface Path {
  x: Float32Array;
  z: Float32Array;
  /** distance along at each point */
  s: Float32Array;
  length: number;
}

function makePath(pts: Array<[number, number]>): Path {
  const clean: Array<[number, number]> = [];
  for (const p of pts) {
    const q = clean[clean.length - 1];
    if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.05) clean.push(p);
  }
  if (clean.length === 1) clean.push([clean[0][0], clean[0][1] + 0.01]);
  const n = clean.length;
  const x = new Float32Array(n), z = new Float32Array(n), s = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    x[i] = clean[i][0];
    z[i] = clean[i][1];
    if (i) s[i] = s[i - 1] + Math.hypot(x[i] - x[i - 1], z[i] - z[i - 1]);
  }
  return { x, z, s, length: s[n - 1] };
}

const _at = { x: 0, z: 0, yaw: 0 };
/** The point `d` metres along, `lat` metres to its right, and the way along it there. */
function along(p: Path, d: number, lat = 0): { x: number; z: number; yaw: number } {
  const n = p.s.length;
  d = Math.max(0, Math.min(p.length, d));
  let lo = 0, hi = n - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (p.s[m] <= d) lo = m;
    else hi = m;
  }
  const seg = p.s[hi] - p.s[lo] || 1;
  const t = (d - p.s[lo]) / seg;
  const dx = p.x[hi] - p.x[lo], dz = p.z[hi] - p.z[lo];
  const len = Math.hypot(dx, dz) || 1;
  _at.yaw = Math.atan2(dx, dz);
  // right of the way along (x east, z south, yaw from +z toward +x): (dz, -dx) / len
  _at.x = p.x[lo] + dx * t + (dz / len) * lat;
  _at.z = p.z[lo] + dz * t - (dx / len) * lat;
  return _at;
}

/** A binary min-heap of [cost, node]. */
class Heap {
  private h: Array<[number, number]> = [];
  get size(): number {
    return this.h.length;
  }
  push(c: number, i: number): void {
    const h = this.h;
    h.push([c, i]);
    let k = h.length - 1;
    while (k > 0) {
      const up = (k - 1) >> 1;
      if (h[up][0] <= h[k][0]) break;
      [h[up], h[k]] = [h[k], h[up]];
      k = up;
    }
  }
  pop(): [number, number] {
    const h = this.h, top = h[0], last = h.pop()!;
    if (h.length) {
      h[0] = last;
      let k = 0;
      for (;;) {
        const l = 2 * k + 1, r = l + 1;
        let m = k;
        if (l < h.length && h[l][0] < h[m][0]) m = l;
        if (r < h.length && h[r][0] < h[m][0]) m = r;
        if (m === k) break;
        [h[m], h[k]] = [h[k], h[m]];
        k = m;
      }
    }
    return top;
  }
}

/** Is (x, z) open ground a rider can be on (play/safe-ground.ts openAt, as the game's world has it)? */
export type OpenAt = (x: number, z: number) => boolean;

/**
 * The path kept to open ground: walked every half metre, and round each stretch of it that is not open (a yurt, the
 * fire, the cairn, a gatepost, a tree by the trail) a way is found on a grid of 0.75 m cells (A*, eight ways
 * from a cell, within ten metres of the stretch) and pulled straight where it can be. A stretch with no way round
 * is left as it was. A generator: it yields now and then, so the game can lay a day over several frames.
 */
function* clearPath(p: Path, open: OpenAt, out: { path: Path }): Generator<void> {
  const n = Math.max(2, Math.ceil(p.length * 2) + 1);
  const xs = new Float32Array(n), zs = new Float32Array(n);
  const ok = new Uint8Array(n);
  for (let k = 0; k < n; k++) {
    const a = along(p, (k / (n - 1)) * p.length);
    xs[k] = a.x;
    zs[k] = a.z;
    ok[k] = open(a.x, a.z) ? 1 : 0;
    if (k % 24 === 23) yield;
  }
  const pts: Array<[number, number]> = [];
  let k = 0;
  while (k < n) {
    if (ok[k]) {
      pts.push([xs[k], zs[k]]);
      k++;
      continue;
    }
    // a stretch shut: from the last open point before it to the first after it
    let e = k;
    while (e < n && !ok[e]) e++;
    const s0 = pts.length ? pts.length - 1 : -1;
    if (s0 < 0 || e >= n) {
      for (; k < e; k++) pts.push([xs[k], zs[k]]);
      continue;
    }
    const [ax, az] = pts[s0];
    const way = yield* round(ax, az, xs[e], zs[e], open);
    if (way) for (let j = 1; j < way.length - 1; j++) pts.push(way[j]);
    else for (let j = k; j < e; j++) pts.push([xs[j], zs[j]]);
    k = e;
  }
  out.path = makePath(pts);
}

/** A way on open ground from (ax, az) to (bx, bz), both open: A* on 0.75 m cells, then pulled straight. */
function* round(ax: number, az: number, bx: number, bz: number, open: OpenAt): Generator<void, Array<[number, number]> | null> {
  const C = 0.75, PAD = 10;
  const x0 = Math.min(ax, bx) - PAD, z0 = Math.min(az, bz) - PAD;
  const W = Math.ceil((Math.max(ax, bx) + PAD - x0) / C) + 1, H = Math.ceil((Math.max(az, bz) + PAD - z0) / C) + 1;
  if (W * H > 40000) return null;
  const at = (i: number): [number, number] => [x0 + (i % W) * C, z0 + Math.floor(i / W) * C];
  const cell = (x: number, z: number): number => Math.round((z - z0) / C) * W + Math.round((x - x0) * (1 / C));
  const state = new Int8Array(W * H); // 0 unknown, 1 open, -1 shut
  const isOpen = (i: number): boolean => {
    if (!state[i]) {
      const [x, z] = at(i);
      state[i] = open(x, z) ? 1 : -1;
    }
    return state[i] > 0;
  };
  const start = cell(ax, az), goal = cell(bx, bz);
  state[start] = state[goal] = 1;
  const g = new Float32Array(W * H).fill(Infinity), prev = new Int32Array(W * H).fill(-1);
  const [gx, gz] = at(goal);
  const heur = (i: number): number => {
    const [x, z] = at(i);
    return Math.hypot(x - gx, z - gz);
  };
  const heap = new Heap();
  heap.push(heur(start), start);
  g[start] = 0;
  let found = false, steps = 0;
  while (heap.size) {
    const [f, i] = heap.pop();
    if (f > g[i] + heur(i) + 1e-6) continue;
    if (i === goal) {
      found = true;
      break;
    }
    if (++steps % 12 === 0) yield;
    if (steps > 6000) break;
    const cx = i % W, cz = Math.floor(i / W);
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dz) continue;
      const nx = cx + dx, nz = cz + dz;
      if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue;
      const j = nz * W + nx;
      if (!isOpen(j)) continue;
      // no corner cut: a diagonal step needs both cells beside it open (a rope or a fence runs on the slant)
      if (dx && dz && (!isOpen(cz * W + nx) || !isOpen(nz * W + cx))) continue;
      const c = g[i] + (dx && dz ? 1.4142 : 1) * C;
      if (c < g[j]) {
        g[j] = c;
        prev[j] = i;
        heap.push(c + heur(j), j);
      }
    }
  }
  if (!found) return null;
  const cells: Array<[number, number]> = [];
  for (let i = goal; i >= 0; i = prev[i]) {
    cells.push(at(i));
    if (i === start) break;
  }
  cells.reverse();
  cells[0] = [ax, az];
  cells[cells.length - 1] = [bx, bz];
  // pulled straight: from each kept point to the farthest it can see over open ground
  const clear = (p: [number, number], q: [number, number]): boolean => {
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.ceil(d / 0.4);
    for (let t = 1; t < m; t++) if (!open(p[0] + ((q[0] - p[0]) * t) / m, p[1] + ((q[1] - p[1]) * t) / m)) return false;
    return true;
  };
  const way: Array<[number, number]> = [cells[0]];
  let from = 0;
  while (from < cells.length - 1) {
    let to = cells.length - 1;
    while (to > from + 1 && !clear(cells[from], cells[to])) {
      to--;
      if (to % 4 === 0) yield;
    }
    way.push(cells[to]);
    from = to;
    yield;
  }
  return way;
}

/** The nearest open ground to a place he stands (rings out to four metres). */
function openNear(x: number, z: number, open?: OpenAt): [number, number] {
  if (!open || open(x, z)) return [x, z];
  for (let r = 0.5; r <= 4; r += 0.5) {
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2 + r;
      if (open(x + Math.sin(a) * r, z + Math.cos(a) * r)) return [x + Math.sin(a) * r, z + Math.cos(a) * r];
    }
  }
  return [x, z];
}

/** The middle of a work ring whose line is all open ground: the place itself, or moved up to eight metres. */
function* ringClear(x: number, z: number, i: number, open?: OpenAt): Generator<void, [number, number]> {
  if (!open) return [x, z];
  const all = (cx: number, cz: number): boolean => {
    for (let k = 0; k < 64; k++) {
      const a = (k / 64) * Math.PI * 2 + i;
      if (!open(cx + Math.sin(a) * DAY.ring, cz + Math.cos(a) * DAY.ring)) return false;
    }
    return true;
  };
  if (all(x, z)) return [x, z];
  for (let d = 2; d <= 8; d += 2) {
    for (let k = 0; k < 8; k++) {
      const cx = x + Math.sin((k * Math.PI) / 4) * d, cz = z + Math.cos((k * Math.PI) / 4) * d;
      if (all(cx, cz)) return [cx, cz];
      yield;
    }
  }
  return [x, z];
}

/** The way along a path at its end. */
function endYaw(p: Path): number {
  const n = p.x.length;
  return Math.atan2(p.x[n - 1] - p.x[n - 2], p.z[n - 1] - p.z[n - 2]);
}

/** The roads and trails as one graph: every point of every road, joined along it and where roads meet. */
interface Graph {
  x: Float32Array;
  z: Float32Array;
  edges: number[][];
}
let graph: Graph | null = null;
function roads(): Graph {
  if (graph) return graph;
  const xs: number[] = [], zs: number[] = [], edges: number[][] = [];
  const firsts: number[] = [];
  for (const r of ROADS) {
    const base = xs.length;
    r.pts.forEach((p, i) => {
      xs.push(p.x);
      zs.push(p.z);
      edges.push([]);
      if (i) {
        edges[base + i].push(base + i - 1);
        edges[base + i - 1].push(base + i);
      }
    });
    firsts.push(base, base + r.pts.length - 1);
  }
  // where a road's end lies on another road, they meet there
  for (const e of firsts) {
    for (let j = 0; j < xs.length; j++) {
      if (j === e || Math.abs(xs[j] - xs[e]) > 3 || Math.abs(zs[j] - zs[e]) > 3) continue;
      if (Math.hypot(xs[j] - xs[e], zs[j] - zs[e]) < 3 && !edges[e].includes(j)) {
        edges[e].push(j);
        edges[j].push(e);
      }
    }
  }
  graph = { x: Float32Array.from(xs), z: Float32Array.from(zs), edges };
  return graph;
}

function nearestNode(x: number, z: number): number {
  const g = roads();
  let best = 0, bd = Infinity;
  for (let i = 0; i < g.x.length; i++) {
    const d = (g.x[i] - x) ** 2 + (g.z[i] - z) ** 2;
    if (d < bd) {
      bd = d;
      best = i;
    }
  }
  return best;
}

/** The way by road from (ax, az) to (bx, bz): straight to the nearest road, along the roads, straight off. */
function byRoad(ax: number, az: number, bx: number, bz: number): Path {
  const g = roads();
  const a = nearestNode(ax, az), b = nearestNode(bx, bz);
  const n = g.x.length;
  const dist = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1);
  const heap = new Heap();
  heap.push(0, a);
  dist[a] = 0;
  while (heap.size) {
    const [c, i] = heap.pop();
    if (c > dist[i]) continue;
    if (i === b) break;
    for (const j of g.edges[i]) {
      const nc = c + Math.hypot(g.x[j] - g.x[i], g.z[j] - g.z[i]);
      if (nc < dist[j]) {
        dist[j] = nc;
        prev[j] = i;
        heap.push(nc, j);
      }
    }
  }
  const way: Array<[number, number]> = [];
  for (let i = b; i >= 0; i = prev[i]) {
    way.push([g.x[i], g.z[i]]);
    if (i === a) break;
  }
  way.reverse();
  return makePath([[ax, az], ...way, [bx, bz]]);
}

/** Where each road leaves the valley: he appears and goes at its end. */
const ROAD_END: Record<RoadId, [number, number]> = { south: [0, 300], north: [0, -300], east: [300, 0], west: [-300, 0] };

// ---------------------------------------------------------------- the day

interface Leg {
  doing: Doing;
  h0: number;
  h1: number;
  /** a leg that moves goes along this at `pace`, then waits at its end */
  path: Path | null;
  pace: number;
  /** a leg that stays: here, facing this way; a ring round it when at work */
  x: number;
  z: number;
  yaw: number;
  ring: number;
  pose: Pose;
  /** where his horse stands while he is on foot */
  hx: number;
  hz: number;
  hyaw: number;
  /** across the road from its middle, metres (racing three abreast) */
  lat: number;
}

/** Where the riders stand at the board: an arc before it. */
function boardSpot(i: number): [number, number, number] {
  const a = BOARD.yaw + (i - 4.5) * 0.24;
  const x = BOARD.x + Math.sin(a) * 3.2, z = BOARD.z + Math.cos(a) * 3.2;
  return [x, z, Math.atan2(BOARD.x - x, BOARD.z - z)];
}

/** The seats at the fire: a ring round it, clear of the bard and the hunter who stand there. */
export const FIRE_SEATS: Array<[number, number, number]> = (() => {
  const keep = [NPC_SPOTS.bard, NPC_SPOTS.hunter].filter(Boolean);
  const seats: Array<[number, number, number]> = [];
  const r = 3.3;
  for (let k = 0; k < 16 && seats.length < RIDERS.length; k++) {
    const a = Math.PI + (k / 16) * Math.PI * 2;
    const x = CAMPFIRE.x + Math.sin(a) * r, z = CAMPFIRE.z + Math.cos(a) * r;
    if (keep.some((p) => Math.hypot(p.x - x, p.z - z) < 1.6)) continue;
    seats.push([x, z, Math.atan2(CAMPFIRE.x - x, CAMPFIRE.z - z)]);
  }
  return seats;
})();

/** Where the horses stand while their riders sit at the fire: a line on the open ground west of the camp. */
export const PICKET: Array<[number, number, number]> = RIDERS.map((_, i) => [-8 + i * 1.7, 110, Math.PI / 2]);

/** The far-bank rider waters his horse on the north shore by the bridge (V2-BUILD 2.9, the corner). */
export const WATERING = { x: 18, z: 169.6, yaw: Math.PI * 0.85, until: 7.4 };

function stay(doing: Doing, h0: number, h1: number, x: number, z: number, yaw: number, pose: Pose, horse?: [number, number, number], ring = 0): Leg {
  const [hx, hz, hyaw] = horse ?? [x, z, yaw];
  return { doing, h0, h1, path: null, pace: 0, x, z, yaw, ring, pose, hx, hz, hyaw, lat: 0 };
}

/** At work: a slow ring round the place, each his own way round, starting at the angle `i`. */
function ringAt(leg: Leg, i: number, h: number): { x: number; z: number; yaw: number } {
  const w = (DAY.ringPace / leg.ring) * (i % 2 ? 1 : -1);
  const a = (h - leg.h0) * HOUR_S * w + i;
  _at.x = leg.x + Math.sin(a) * leg.ring;
  _at.z = leg.z + Math.cos(a) * leg.ring;
  _at.yaw = a + (w > 0 ? Math.PI / 2 : -Math.PI / 2);
  return _at;
}

/** Lay out one rider's day, leg after leg, each starting where the last ended. */
export function planDay(r: RiderDef, i: number, open?: OpenAt): Leg[] {
  const g = layDay(r, i, open);
  for (;;) {
    const s = g.next();
    if (s.done) return s.value;
  }
}

/** planDay, a little at a time: it yields while keeping his ways to open ground, and returns the day. */
export function* layDay(r: RiderDef, i: number, open?: OpenAt): Generator<void, Leg[]> {
  const legs: Leg[] = [];
  let h = r.out;
  let [x, z] = ROAD_END[r.road];
  legs.push(stay('away', 4, h, x, z, 0, 'halt'));
  const clear = function* (way: Path): Generator<void, Path> {
    if (!open) return way;
    const out = { path: way };
    yield* clearPath(way, open, out);
    return out.path;
  };
  const move = function* (doing: Doing, way: Path, pace: number, pose: Pose = 'ride', lat = 0): Generator<void> {
    const path = yield* clear(way);
    const dur = path.length / pace / HOUR_S;
    legs.push({ doing, h0: h, h1: h + dur, path, pace, x: 0, z: 0, yaw: 0, ring: 0, pose, hx: 0, hz: 0, hyaw: 0, lat });
    h += dur;
    x = path.x[path.x.length - 1];
    z = path.z[path.z.length - 1];
  };
  const wait = (doing: Doing, until: number, yaw: number, pose: Pose, horse?: [number, number, number], ring = 0): void => {
    const end = Math.max(h, until);
    const leg = stay(doing, h, end, x, z, yaw, pose, horse, ring);
    if (ring) {
      // he rode in to where his ring starts; it goes round its middle, and he leaves from where it has got to
      leg.x -= Math.sin(i) * ring;
      leg.z -= Math.cos(i) * ring;
      const p = ringAt(leg, i, end);
      x = p.x;
      z = p.z;
    }
    legs.push(leg);
    h = end;
  };

  // in by his road; the far-bank rider stops at the water first
  if (r.id === 'erzhan') {
    yield* move('come', byRoad(x, z, WATERING.x, WATERING.z), DAY.road);
    wait('water', WATERING.until, WATERING.yaw, 'drink');
  }
  const [bx0, bz0, byaw] = boardSpot(i);
  const [bx, bz] = openNear(bx0, bz0, open);
  // the board's work: he rides up, gets down beside his horse and reads it on foot; his horse never moves while
  // he is off it (he steps the metre and a half down and up again)
  const beside: [number, number, number] = [...openNear(bx + Math.cos(byaw) * 1.5, bz - Math.sin(byaw) * 1.5, open), byaw];
  yield* move('come', byRoad(x, z, beside[0], beside[1]), DAY.road);
  legs.push(stay('board', h, h + DAY.board, bx, bz, byaw, 'stand', [x, z, legs[legs.length - 1].path ? endYaw(legs[legs.length - 1].path!) : byaw]));
  h += DAY.board;

  // his ring at work goes round open ground: moved off a tree or a rock its line would cross
  const [wx, wz] = yield* ringClear(r.work.x, r.work.z, i, open);
  const work = function* (until: number): Generator<void> {
    yield* move('to-work', byRoad(x, z, wx + Math.sin(i) * DAY.ring, wz + Math.cos(i) * DAY.ring), DAY.trot);
    wait('work', until, 0, 'ride', undefined, DAY.ring);
  };
  if (r.race !== null) {
    const heat = RIDERS.filter((q) => q.race === r.race);
    const lane = heat.indexOf(r);
    const route = RACE_ROUTES.race_valley;
    const line = makePath([[route.start.x, route.start.z], ...route.cps.map((c) => [c.x, c.z] as [number, number])]);
    const lat = (lane - (heat.length - 1) / 2) * 2.2;
    const go = DAY.race[r.race];
    // to the line before the start: work until then if there is time
    const startAt = along(line, 0, lat);
    const sx = startAt.x, sz = startAt.z, syaw = startAt.yaw;
    const toLine = byRoad(r.work.x, r.work.z, sx, sz).length / DAY.trot / HOUR_S;
    const ready = go - 0.25;
    const firstLeg = byRoad(x, z, r.work.x, r.work.z).length / DAY.trot / HOUR_S;
    if (h + firstLeg + 0.3 + toLine < ready) yield* work(ready - toLine);
    yield* move('to-race', byRoad(x, z, sx, sz), DAY.trot);
    wait('start', go, syaw, 'halt');
    // each rides his own pace, a little apart
    const pace = 10 + ((i * 0.37) % 1) * 1.6;
    const run = Array.from({ length: Math.ceil(line.length / 2) + 1 }, (_, k) => {
      const p = along(line, k * 2, lat);
      return [p.x, p.z] as [number, number];
    });
    // past the line he runs out ten metres and pulls up on open ground
    const end = along(line, line.length, lat);
    run.push(openNear(end.x + Math.sin(end.yaw) * 10, end.z + Math.cos(end.yaw) * 10, open));
    yield* move('race', makePath(run), pace);
    wait('race', h + 0.15, 0, 'halt');
  }
  const fireAt = DAY.fire + i * 0.09;
  const [px0, pz0, pyaw] = PICKET[i];
  const [px, pz] = openNear(px0, pz0, open);
  const toFire = byRoad(r.work.x, r.work.z, px, pz).length / DAY.trot / HOUR_S;
  yield* work(fireAt - toFire);
  yield* move('to-fire', byRoad(x, z, px, pz), DAY.trot);
  const [fx0, fz0, fyaw] = FIRE_SEATS[i];
  const [fx, fz] = openNear(fx0, fz0, open);
  const horse: [number, number, number] = [px, pz, pyaw];
  // he gets down at the line and walks to the fire
  const foot0 = makePath([[px, pz - 1.2], [fx, fz]]);
  const foot = yield* clear(foot0);
  {
    const dur = foot.length / DAY.walk / HOUR_S;
    legs.push({ doing: 'to-fire', h0: h, h1: h + dur, path: foot, pace: DAY.walk, x: 0, z: 0, yaw: 0, ring: 0, pose: 'walk', hx: px, hz: pz, hyaw: pyaw, lat: 0 });
    h += dur;
    x = fx;
    z = fz;
  }
  wait('fire', DAY.leave + i * 0.13, fyaw, 'sit', horse);
  {
    const back0 = makePath([[fx, fz], [px, pz - 1.2]]);
    const back = yield* clear(back0);
    const dur = back.length / DAY.walk / HOUR_S;
    legs.push({ doing: 'go', h0: h, h1: h + dur, path: back, pace: DAY.walk, x: 0, z: 0, yaw: 0, ring: 0, pose: 'walk', hx: px, hz: pz, hyaw: pyaw, lat: 0 });
    h += dur;
    x = px;
    z = pz;
  }
  const [ex, ez] = ROAD_END[r.road];
  yield* move('go', byRoad(x, z, ex, ez), DAY.road);
  wait('away', DAY.end, 0, 'halt');
  return legs;
}

// ---------------------------------------------------------------- now

/** Where a rider is and what he is doing this frame. */
export interface RiderNow {
  def: RiderDef;
  /** in the valley (false: away at his camp) */
  present: boolean;
  doing: Doing;
  pose: Pose;
  mounted: boolean;
  /** he (and, mounted, his horse) */
  x: number;
  z: number;
  yaw: number;
  /** ground speed, m/s */
  speed: number;
  /** his horse when he is on foot (else as he is) */
  hx: number;
  hz: number;
  hyaw: number;
  /** his answer to a gesture: what was made, what he says, seconds since */
  answer: { kind: GestureKind; line: string; t: number } | null;
}

/** A call's line: its middle, and the way it runs (the flock going, the herd running, the road). */
export interface CallFrame {
  x: number;
  z: number;
  ax: number;
  az: number;
}

interface Free {
  x: number;
  z: number;
  yaw: number;
  speed: number;
}

export class ValleyRiders {
  readonly now: RiderNow[];
  readonly days: Leg[][];
  /** the call being answered: its frame each frame, and who holds the flank */
  private callOn: { id: string; frame: () => CallFrame | null; rider: number } | null = null;
  /** the riders gathered round a call (the Storm Walker's, order 8.7): its middle, while it is up, and who */
  private gathering: { id: string; x: number; z: number; on: () => boolean; riders: number[] } | null = null;
  /** a rider off his day (at a call, or riding back into it) */
  private free: Array<Free | null>;
  /** a rider held at a place (the board of the ten, a test): standing there, in the saddle or on foot */
  private pins: Array<{ x: number; z: number; yaw: number; mounted: boolean } | null> = RIDERS.map(() => null);
  /** His answer to a gesture as it is true now (chat.ts answerLine, order 5.2); none: his own words as written. */
  answerLine: ((who: RiderNow, kind: GestureKind) => string) | null = null;

  /** their days being laid over open ground a frame at a time (lay), and days laid and waiting to be taken up */
  private laying: { i: number; g: Generator<void, Leg[]> } | null = null;
  private laid = 0;
  private waiting: Array<Leg[] | null>;

  /** `open`: the world's open ground, so their ways keep to it now (none: the roads as drawn, until lay) */
  constructor(open?: OpenAt) {
    this.days = RIDERS.map((r, i) => planDay(r, i, open));
    this.waiting = RIDERS.map(() => null);
    if (open) this.laid = RIDERS.length;
    this.free = RIDERS.map(() => null);
    this.now = RIDERS.map((def) => ({
      def, present: false, doing: 'away', pose: 'halt', mounted: true, x: 0, z: 0, yaw: 0, speed: 0, hx: 0, hz: 0, hyaw: 0, answer: null,
    }));
  }

  /**
   * Lay their days over open ground for at most `ms` this frame (the game: their ways as drawn until then, so the
   * first load holds nothing up). A day laid is taken up when its rider is away, or when `unseen(i)` says he is
   * too far off for the change to show, and never while he is off his day. True once all are laid and taken up.
   */
  lay(open: OpenAt, ms: number, unseen: (i: number) => boolean): boolean {
    const t0 = performance.now();
    while (this.laid < RIDERS.length && performance.now() - t0 < ms) {
      if (!this.laying) this.laying = { i: this.laid, g: layDay(RIDERS[this.laid], this.laid, open) };
      const s = this.laying.g.next();
      if (s.done) {
        this.waiting[this.laying.i] = s.value;
        this.laying = null;
        this.laid++;
      }
    }
    let left = this.laid < RIDERS.length;
    for (let i = 0; i < RIDERS.length; i++) {
      const day = this.waiting[i];
      if (!day) continue;
      if (!this.free[i] && (!this.now[i].present || unseen(i))) {
        this.days[i] = day;
        this.waiting[i] = null;
      } else left = true;
    }
    return !left;
  }

  /** Where rider i's day puts him at this hour. */
  plan(i: number, hour: number, out: RiderNow = this.now[i]): RiderNow {
    let h = ((hour % 24) + 24) % 24;
    if (h < 4) h += 24;
    const legs = this.days[i];
    let leg = legs[legs.length - 1];
    for (const l of legs) {
      if (h < l.h1) {
        leg = l;
        break;
      }
    }
    out.doing = leg.doing;
    out.present = leg.doing !== 'away';
    out.pose = leg.pose;
    out.mounted = leg.pose === 'ride' || leg.pose === 'halt' || leg.pose === 'drink';
    if (leg.path) {
      const d = (h - leg.h0) * HOUR_S * leg.pace;
      const p = along(leg.path, d, leg.lat);
      out.x = p.x;
      out.z = p.z;
      out.yaw = p.yaw;
      out.speed = d < leg.path.length ? leg.pace : 0;
      if (out.speed === 0) out.pose = out.mounted ? 'halt' : 'stand';
    } else if (leg.ring > 0) {
      const p = ringAt(leg, i, h);
      out.x = p.x;
      out.z = p.z;
      out.yaw = p.yaw;
      out.speed = DAY.ringPace;
    } else {
      out.x = leg.x;
      out.z = leg.z;
      out.yaw = leg.yaw;
      out.speed = 0;
    }
    if (out.mounted) {
      out.hx = out.x;
      out.hz = out.z;
      out.hyaw = out.yaw;
    } else {
      out.hx = leg.hx;
      out.hz = leg.hz;
      out.hyaw = leg.hyaw;
    }
    return out;
  }

  /**
   * A call goes up: the nearest rider in the valley within reach who is not racing leaves his day for the flank
   * the player is not on. `frame` is asked each frame for the call's line (null: it is over). Returns his id.
   */
  call(id: string, frame: () => CallFrame | null, reach = CALL.reach): string | null {
    const f = frame();
    if (!f) return null;
    let best = -1, bd = reach;
    this.now.forEach((n, i) => {
      if (!n.present || n.doing === 'race' || n.doing === 'start' || n.doing === 'call') return;
      const d = Math.hypot(n.x - f.x, n.z - f.z);
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    if (best < 0) return null;
    const n = this.now[best];
    this.free[best] = { x: n.hx, z: n.hz, yaw: n.hyaw, speed: n.speed };
    this.callOn = { id, frame, rider: best };
    // he calls it, his whip up
    n.answer = { kind: 'whip', line: n.def.flank, t: 0 };
    return n.def.id;
  }

  /**
   * The riders gather for a call (the Storm Walker's, order 8.7): the `n` nearest in the valley within reach who are
   * not racing nor at another call leave their days and each rides to his place on a ring round (x, z), and holds it
   * while `on()` says the call is up. Returns their ids.
   */
  gather(id: string, x: number, z: number, on: () => boolean, n = GATHER.n, reach = GATHER.reach): string[] {
    const near = this.now
      .map((r, i) => ({ i, d: Math.hypot(r.x - x, r.z - z), r }))
      .filter((q) => q.r.present && q.r.doing !== 'race' && q.r.doing !== 'start' && q.r.doing !== 'call' && q.d < reach && !this.pins[q.i])
      .sort((a, b) => a.d - b.d)
      .slice(0, n);
    if (!near.length) return [];
    for (const { i, r } of near) {
      this.free[i] = { x: r.hx, z: r.hz, yaw: r.hyaw, speed: r.speed };
      r.answer = { kind: 'whip', line: r.def.flank, t: 0 };
    }
    this.gathering = { id, x, z, on, riders: near.map((q) => q.i) };
    return near.map((q) => q.r.def.id);
  }

  /** Those gathered for a call (empty: none). */
  get gathered(): RiderNow[] {
    return this.gathering ? this.gathering.riders.map((i) => this.now[i]) : [];
  }

  /** The call is over: its rider rides back into his day. */
  endCall(id?: string): void {
    if (!this.callOn || (id && this.callOn.id !== id)) return;
    this.callOn = null;
  }

  /** Hold rider i at a place, standing (null lets him go back to his day). */
  pin(i: number, at: { x: number; z: number; yaw: number; mounted: boolean } | null): void {
    this.pins[i] = at;
  }

  /** Who holds the flank at the call, if anyone. */
  get onCall(): RiderNow | null {
    return this.callOn ? this.now[this.callOn.rider] : null;
  }

  /** The flank a call's rider is going to: the side of its line the player is not on, `flank` metres out. */
  static flankOf(f: CallFrame, px: number, pz: number, out = { x: 0, z: 0, side: 1 }): { x: number; z: number; side: number } {
    const len = Math.hypot(f.ax, f.az) || 1;
    const ax = f.ax / len, az = f.az / len;
    // the player's side: + is to the line's left as it runs (x east, z south)
    const lat = ax * (pz - f.z) - az * (px - f.x);
    out.side = lat >= 0 ? -1 : 1;
    // (-az, ax) is a metre to the + side
    out.x = f.x - az * CALL.flank * out.side;
    out.z = f.z + ax * CALL.flank * out.side;
    return out;
  }

  /**
   * The player makes a gesture: to the rider whose name was tapped, or else the nearest within reach, more to
   * one in front of him. That rider answers. Returns who answered, or null (`dry`: who would, and no answer).
   */
  gesture(kind: GestureKind, px: number, pz: number, pyaw: number, id?: string, dry = false): RiderNow | null {
    let pick: RiderNow | null = null;
    if (id) pick = this.now.find((n) => n.def.id === id && n.present) ?? null;
    else {
      let bs = Infinity;
      for (const n of this.now) {
        if (!n.present) continue;
        const d = Math.hypot(n.x - px, n.z - pz);
        if (d > GESTURE_REACH) continue;
        let off = Math.atan2(n.x - px, n.z - pz) - pyaw;
        off = Math.atan2(Math.sin(off), Math.cos(off));
        const score = d * (1 + Math.abs(off));
        if (score < bs) {
          bs = score;
          pick = n;
        }
      }
    }
    if (!pick || dry) return pick;
    pick.answer = { kind, line: this.answerLine?.(pick, kind) ?? pick.def.says[kind], t: 0 };
    return pick;
  }

  /** Each frame: where each is by the clock, and the rider at a call steered to his flank. */
  update(dt: number, hour: number, px: number, pz: number): void {
    const c = this.callOn;
    const f = c ? c.frame() : null;
    if (c && !f) this.callOn = null;
    if (this.gathering && !this.gathering.on()) this.gathering = null;
    const g = this.gathering;
    for (let i = 0; i < this.now.length; i++) {
      const n = this.now[i];
      if (n.answer) {
        n.answer.t += dt;
        if (n.answer.t > ANSWER_S) n.answer = null;
      }
      const pin = this.pins[i];
      if (pin) {
        n.present = true;
        n.doing = 'board';
        n.mounted = pin.mounted;
        n.pose = pin.mounted ? 'halt' : 'stand';
        n.x = n.hx = pin.x;
        n.z = n.hz = pin.z;
        n.yaw = n.hyaw = pin.yaw;
        n.speed = 0;
        if (!pin.mounted) {
          n.hx = pin.x + Math.cos(pin.yaw) * 1.5;
          n.hz = pin.z - Math.sin(pin.yaw) * 1.5;
        }
        continue;
      }
      const free = this.free[i];
      if (!free) {
        this.plan(i, hour, n);
        continue;
      }
      // off his day: to the flank, or back to where his day has got to
      let tx: number, tz: number, pace: number;
      const k = g ? g.riders.indexOf(i) : -1;
      const onCall = !!(this.callOn && this.callOn.rider === i && f) || k >= 0;
      if (k >= 0) {
        // his place on the ring round the call, the ring turned so the first stands between the call and the camp
        const a = (k / g!.riders.length) * Math.PI * 2 + 2.4;
        tx = g!.x + Math.cos(a) * GATHER.r;
        tz = g!.z + Math.sin(a) * GATHER.r;
        pace = CALL.gallop;
      } else if (onCall) {
        const fl = ValleyRiders.flankOf(f!, px, pz);
        tx = fl.x;
        tz = fl.z;
        pace = CALL.gallop;
      } else {
        const p = this.plan(i, hour, _plan);
        tx = p.hx;
        tz = p.hz;
        pace = CALL.back;
        if (Math.hypot(tx - free.x, tz - free.z) < 3) {
          this.free[i] = null;
          this.plan(i, hour, n);
          continue;
        }
      }
      const dx = tx - free.x, dz = tz - free.z, d = Math.hypot(dx, dz);
      // slow into the flank and hold it
      const want = onCall ? Math.min(pace, Math.max(0, (d - 0.8) * 1.2)) : pace;
      free.speed += Math.max(-6 * dt, Math.min(4 * dt, want - free.speed));
      if (d > 0.5) {
        let turn = Math.atan2(dx, dz) - free.yaw;
        turn = Math.atan2(Math.sin(turn), Math.cos(turn));
        const most = CALL.turn * dt * (free.speed < 3 ? 2.5 : 1);
        free.yaw += Math.max(-most, Math.min(most, turn));
      } else if (k >= 0) {
        // at his place on the ring he turns to face the call
        let turn = Math.atan2(g!.x - free.x, g!.z - free.z) - free.yaw;
        turn = Math.atan2(Math.sin(turn), Math.cos(turn));
        free.yaw += Math.max(-CALL.turn * dt, Math.min(CALL.turn * dt, turn));
      }
      const step = Math.min(free.speed * dt, d);
      free.x += Math.sin(free.yaw) * step;
      free.z += Math.cos(free.yaw) * step;
      n.present = true;
      n.doing = onCall ? 'call' : 'back';
      n.mounted = true;
      n.pose = free.speed > 0.3 ? 'ride' : 'halt';
      n.x = n.hx = free.x;
      n.z = n.hz = free.z;
      n.yaw = n.hyaw = free.yaw;
      n.speed = free.speed;
    }
  }
}

const _plan: RiderNow = {
  def: RIDERS[0], present: false, doing: 'away', pose: 'halt', mounted: true, x: 0, z: 0, yaw: 0, speed: 0, hx: 0, hz: 0, hyaw: 0, answer: null,
};
