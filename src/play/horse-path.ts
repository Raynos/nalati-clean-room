// The way a called horse comes (order 2.8a, Appendix A3 as the 24-hour push has it): from where he really is,
// over ground a horse takes, round rock, cliffs and water he cannot swim, never through them and never put
// down anywhere. A grid search on 2 m cells over the box that holds both ends (and a margin to go round by),
// then the corners pulled tight where a straight walk between them is clear. Pure: the game hands it the
// questions about the ground, and the tests hand it the same ones over the real world.

/** What the search asks of the ground. */
export interface PathGround {
  /** the height he stands on */
  ground(x: number, z: number): number;
  /** can his body stand here: clear of every solid (rock, trunk, wall, prop) and inside the map */
  fits(x: number, z: number): boolean;
  /** can his body stand here with room to spare (the search keeps to such ground, so a turn off the line is no snag) */
  roomy?(x: number, z: number): boolean;
  /** water depth here, m */
  water(x: number, z: number): number;
  /** water here he cannot swim (the plunge under the fall): never entered */
  noSwim?(x: number, z: number): boolean;
}

/** The search's numbers: the cell, the steepest step between cells he takes (rise over run, either way), the margin. */
export const PATH = {
  cell: 2,
  /** steeper than this between two cells is a bank he will not take, up or down (tan 35 degrees) */
  steep: 0.7,
  /** the box round both ends, m; when no way is found inside it, the wider ones in turn (a crag in between is gone
   * round), and last the wider box over any ground he fits on (a wood too thick to keep room either side in) */
  margin: 40,
  wider: [110, 200],
  /** the most cells looked at before he takes the nearest he found */
  most: 90000,
  /** water over this is swum: it costs as much again as ground */
  swim: 1.3,
  swimCost: 2,
  /** within this of either end the search takes ground he only fits on, not roomy ground: he stands in a tight
   * place among trees or rocks, or is called to one, and is not shut in by it, m */
  tight: 8,
  /** a straight walk between two corners is tried every this many metres, with this much room either side */
  probe: 1,
  room: 1.2,
};

/** How many cells ahead a corner is pulled tight over at most. */
const PULL = 24;

export interface HorsePath {
  /** the corners, from his place (not included) to the end; `tight`: the way to it has no room either side */
  points: { x: number; z: number; tight?: boolean }[];
  /** the end reached: true when the search came to the goal, false when it took the nearest it found */
  whole: boolean;
  /** cells looked at */
  looked: number;
}

class Heap {
  k: number[] = [];
  v: number[] = [];
  push(key: number, val: number): void {
    const k = this.k, v = this.v;
    let i = k.length;
    k.push(key);
    v.push(val);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (k[p] <= key) break;
      k[i] = k[p];
      v[i] = v[p];
      i = p;
    }
    k[i] = key;
    v[i] = val;
  }
  pop(): number {
    const k = this.k, v = this.v;
    const top = v[0];
    const lk = k.pop()!, lv = v.pop()!;
    const n = k.length;
    if (n > 0) {
      let i = 0;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= n) break;
        if (c + 1 < n && k[c + 1] < k[c]) c++;
        if (k[c] >= lk) break;
        k[i] = k[c];
        v[i] = v[c];
        i = c;
      }
      k[i] = lk;
      v[i] = lv;
    }
    return top;
  }
  get size(): number {
    return this.k.length;
  }
}

/**
 * Can he walk straight from a to b: every metre fits, no step too steep, no water he cannot swim; with `side`, a
 * line that far either side of it fits too (room for his length and for the turn he makes at a corner).
 */
export function walkClear(g: PathGround, ax: number, az: number, bx: number, bz: number, side = 0): boolean {
  const d = Math.hypot(bx - ax, bz - az);
  const n = Math.max(1, Math.ceil(d / PATH.probe));
  const sx = d > 0 ? (-(bz - az) / d) * side : 0, sz = d > 0 ? ((bx - ax) / d) * side : 0;
  let py = g.ground(ax, az);
  for (let i = 1; i <= n; i++) {
    const u = i / n, x = ax + (bx - ax) * u, z = az + (bz - az) * u;
    const y = g.ground(x, z);
    if (Math.abs(y - py) > PATH.steep * (d / n) + 0.05) return false;
    if (!g.fits(x, z) || g.noSwim?.(x, z)) return false;
    if (side > 0 && (!g.fits(x + sx, z + sz) || !g.fits(x - sx, z - sz))) return false;
    py = y;
  }
  return true;
}

/** The search pauses (yields) after this many cells looked at, or this many straight walks tried: a slice of it. */
export const SLICE = { cells: 8, walks: 1 };

/**
 * The way from (fx, fz) to (tx, tz). His own cell is taken as it is (he is standing in it); the goal cell must fit,
 * else the search ends at the nearest cell it found to the goal.
 */
export function findPath(g: PathGround, fx: number, fz: number, tx: number, tz: number, margin: number = PATH.margin, tight: number = PATH.tight): HorsePath {
  const s = searchPath(g, fx, fz, tx, tz, margin, tight);
  for (;;) {
    const r = s.next();
    if (r.done) return r.value;
  }
}

/** findPath a slice at a time: it yields after each slice (SLICE), so a caller can spread it over frames. */
export function* searchPath(g: PathGround, fx: number, fz: number, tx: number, tz: number, margin: number = PATH.margin, tight: number = PATH.tight): Generator<void, HorsePath, void> {
  const C = PATH.cell;
  const x0 = Math.min(fx, tx) - margin, z0 = Math.min(fz, tz) - margin;
  const nx = Math.ceil((Math.max(fx, tx) + margin - x0) / C) + 1;
  const nz = Math.ceil((Math.max(fz, tz) + margin - z0) / C) + 1;
  const N = nx * nz;
  const cx = (i: number): number => x0 + (i % nx) * C;
  const cz = (i: number): number => z0 + Math.floor(i / nx) * C;
  const at = (x: number, z: number): number => Math.round((z - z0) / C) * nx + Math.round((x - x0) / C);
  // 0 not asked, 1 open, 2 shut
  const state = new Uint8Array(N);
  const hy = new Float32Array(N);
  const cost = new Float32Array(N).fill(Infinity);
  const from = new Int32Array(N).fill(-1);
  const shut = new Uint8Array(N);
  const T2 = tight * tight;
  const nearEnd = (x: number, z: number): boolean => (x - fx) ** 2 + (z - fz) ** 2 < T2 || (x - tx) ** 2 + (z - tz) ** 2 < T2;
  const room = (x: number, z: number): boolean => (nearEnd(x, z) ? g.fits : (g.roomy ?? g.fits)).call(g, x, z);
  const open = (i: number): boolean => {
    if (state[i] === 0) {
      const x = cx(i), z = cz(i);
      hy[i] = g.ground(x, z);
      state[i] = Number.isFinite(hy[i]) && room(x, z) && !g.noSwim?.(x, z) ? 1 : 2;
    }
    return state[i] === 1;
  };
  const start = at(fx, fz), goal = at(tx, tz);
  state[start] = 1;
  hy[start] = g.ground(cx(start), cz(start));
  cost[start] = 0;
  const h = (i: number): number => Math.hypot(cx(i) - tx, cz(i) - tz);
  const heap = new Heap();
  heap.push(h(start), start);
  let best = start, bestH = h(start), looked = 0;
  const DX = [1, -1, 0, 0, 1, 1, -1, -1], DZ = [0, 0, 1, -1, 1, -1, 1, -1];
  while (heap.size > 0 && looked < PATH.most) {
    const i = heap.pop();
    if (shut[i]) continue;
    shut[i] = 1;
    looked++;
    if (looked % SLICE.cells === 0) yield;
    const hi = h(i);
    if (hi < bestH) {
      bestH = hi;
      best = i;
    }
    if (i === goal) break;
    const ix = i % nx, iz = Math.floor(i / nx);
    for (let k = 0; k < 8; k++) {
      const jx = ix + DX[k], jz = iz + DZ[k];
      if (jx < 0 || jz < 0 || jx >= nx || jz >= nz) continue;
      const j = jz * nx + jx;
      if (shut[j] || !open(j)) continue;
      const run = k < 4 ? C : C * Math.SQRT2;
      // a bank too steep to take, either way
      if (Math.abs(hy[j] - hy[i]) > PATH.steep * run) continue;
      // a diagonal does not cut the corner of a shut cell
      if (k >= 4 && (!open(iz * nx + jx) || !open(jz * nx + ix))) continue;
      // and the step between them clear (a trunk is thinner than a cell)
      const mx = (cx(i) + cx(j)) / 2, mz = (cz(i) + cz(j)) / 2;
      if (!room(mx, mz) || g.noSwim?.(mx, mz)) continue;
      const wet = g.water(cx(j), cz(j)) > PATH.swim ? PATH.swimCost : 1;
      const c = cost[i] + run * wet;
      if (c < cost[j]) {
        cost[j] = c;
        from[j] = i;
        heap.push(c + h(j), j);
      }
    }
  }
  const whole = best === goal;
  // back from the end to his cell, then the corners pulled tight
  const cells: number[] = [];
  for (let i = best; i !== -1 && i !== start; i = from[i]) cells.push(i);
  cells.reverse();
  const pts = cells.map((i) => ({ x: cx(i), z: cz(i) }));
  if (whole && walkClear(g, pts.length ? pts[pts.length - 1].x : fx, pts.length ? pts[pts.length - 1].z : fz, tx, tz)) pts.push({ x: tx, z: tz });
  const out: { x: number; z: number; tight?: boolean }[] = [];
  let ax = fx, az = fz, k = 0, walks = 0;
  while (k < pts.length) {
    // the farthest corner ahead (up to PULL of them) he can walk to straight from here
    let far = k;
    for (let m = k + 1; m < Math.min(pts.length, k + PULL); m++) {
      if (++walks % SLICE.walks === 0) yield;
      if (!walkClear(g, ax, az, pts[m].x, pts[m].z, PATH.room)) break;
      far = m;
    }
    // (a corner not pulled past has no room either side of the way to it: he walks it)
    out.push(far === k && !walkClear(g, ax, az, pts[far].x, pts[far].z, PATH.room) ? { ...pts[far], tight: true } : pts[far]);
    ax = pts[far].x;
    az = pts[far].z;
    k = far + 1;
  }
  return { points: out, whole, looked };
}
