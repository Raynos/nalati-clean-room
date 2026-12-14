// The tracker's waymark on a switchback (Appendix A item 4). On a climb whose road doubles back across a
// cliff, a straight line to the goal points into the rock. While the rider is on or near such a road, the
// tracker follows the way over the ground round the climb, in 2 m cells, as the bot's ground counts it
// (tools/bot/nav.js): no cell steeper than 1.1 m in a metre or in deep water, the steeper and wetter the
// dearer, a bank near the horse's limit and its foot dearer still, the road cheapest; round trunks, boulders
// and yurts and wide of them; and no step over a brink where the ground falls away like a cliff (the horse's
// rule). It points at the place 16 m along that way, the waymark, or at the goal once it is closer.
//
// The cost: the ground round the climb is read once, a few rows a look as he comes within 140 m of the road
// (about 16,000 cells in 23 looks, 12 s); the way to each goal is laid out from it once,
// out to him (1 to 10 ms here); each look after that walks 8 cells.
// Until the ground is read the tracker points at the goal.
import { getRoad } from '../world/layout.ts';

export const WAYMARK = {
  /** the roads that double back: the Coiling Dragon climb */
  roads: ['sky'],
  /**
   * within this far of the road's line the way is followed, m (Gate 4, storm-coming and move-up: at 30 m, from the
   * valley under the cliff at x 70, 40 to 66 m off the climb, the mark went straight at the high camp, up the rock)
   */
  near: 90,
  /** the ground looked at reaches this far round the road, m (the valley floor under the cliff to z -220) */
  margin: 80,
  /** the ground is read from this far off the road's line, `rows` rows of cells a look */
  warm: 140,
  rows: 5,
  /** the waymark is this far along the way, m */
  ahead: 16,
  /** the ground is read in cells this wide, m */
  cell: 2,
  /** the steepest cell, m of rise in a metre; water deeper than `deep` of the wading depth */
  steep: 1.1,
  deep: 0.85,
  /**
   * a bank near the horse's limit (about 40 degrees, m of rise in a metre): he balks on it and a man slides, so
   * the way goes round it where it can, `bankCost` dearer a metre, and `footCost` dearer a cell off its foot
   * (the bot's STEEP_NAV, tools/bot/nav.js: the bank at 88,-70 on the way up held a run twice)
   */
  bank: 0.85,
  bankCost: 8,
  footCost: 2,
  /** a metre of level grass costs 1; each metre of rise in a metre adds `climb`, each share of the wading depth `wet`; the road takes `road` off */
  climb: 1.6,
  wet: 5,
  road: 0.38,
  /** the road is the ground this close to its line, m (where the ground's own road share passes a half) */
  roadIn: 2.4,
  /** no way within a solid's radius + `solidIn`; dearer (up to `solidCost`) out to its radius + `solidOut`, m */
  solidIn: 0.7,
  solidOut: 2.2,
  solidCost: 1.2,
  /** a brink: the ground this far ahead lies more than `brinkRise` x that + `brinkLip` below */
  brinkAt: [2.5, 4, 6],
  brinkRise: 1.2,
  brinkLip: 0.6,
};

export interface WayGround {
  heightAt(x: number, z: number): number;
  /** how far the nearest road's line is, m */
  roadDistAt(x: number, z: number): number;
}
export interface WayWorld {
  wade(x: number, z: number): number;
  flora: { placed: ReadonlyArray<{ x: number; z: number; r: number }> };
  props: { colliders: ReadonlyArray<{ kind: string; x: number; z: number; r: number; hx: number; hz: number; yaw: number }> };
}

interface Pt {
  x: number;
  z: number;
}

/** the ground round one road, read once (it does not change) */
interface Patch {
  x0: number;
  z0: number;
  nx: number;
  nz: number;
  /** what a metre of each cell costs (0: no way over it) */
  cost: Float32Array;
  /** the heights, and what the trunks and stones add (-1: none may stand there) */
  h: Float32Array;
  near: Float32Array;
  /** rows read so far, of nz */
  read: number;
  /** per cell, one bit per heading out of it over a brink, (dj + 1) * 3 + di + 1 */
  brink: Uint16Array;
  /** per cell, 1 where it is a bank near the horse's limit */
  bank: Uint8Array;
  line: Pt[];
  /** the way to one goal: from each cell, the next cell (-1: none), laid when the goal changes */
  goal: Pt | null;
  next: Int32Array;
  /** the laying: each cell's cost to the goal, whether it is settled, and the cells still open */
  dist: Float32Array;
  done: Uint8Array;
  open: Heap;
}

const patches = new Map<string, Patch>();
const SQ2 = Math.SQRT2;

function newPatch(id: string, world: WayWorld): Patch {
  const line = getRoad(id).pts;
  let x0 = Infinity;
  let x1 = -Infinity;
  let z0 = Infinity;
  let z1 = -Infinity;
  for (const q of line) {
    x0 = Math.min(x0, q.x);
    x1 = Math.max(x1, q.x);
    z0 = Math.min(z0, q.z);
    z1 = Math.max(z1, q.z);
  }
  const m = WAYMARK.margin;
  const cs = WAYMARK.cell;
  // cell centres on odd metres, as the bot's grid has them (its cells run from -246 m, 2 m wide)
  x0 = Math.floor((x0 - m - 1) / cs) * cs + 1;
  z0 = Math.floor((z0 - m - 1) / cs) * cs + 1;
  const nx = Math.ceil((x1 + m - x0) / cs) + 1;
  const nz = Math.ceil((z1 + m - z0) / cs) + 1;
  const N = nx * nz;
  const h = new Float32Array(N);
  const cost = new Float32Array(N);
  const near = new Float32Array(N);
  // trunks, boulders, yurts: none may stand on them, and the ground beside them is dearer
  const solid: Array<{ x: number; z: number; r: number }> = [];
  for (const f of world.flora.placed) solid.push(f);
  for (const c of world.props.colliders) {
    if (c.kind === 'cyl') solid.push(c);
    else if (c.kind === 'box') {
      const cy = Math.cos(c.yaw || 0);
      const sy = Math.sin(c.yaw || 0);
      const ax = Math.max(1, Math.ceil(c.hx / 0.7));
      const az = Math.max(1, Math.ceil(c.hz / 0.7));
      for (let a = -ax; a <= ax; a++)
        for (let b = -az; b <= az; b++) {
          const lx = (a / ax) * c.hx;
          const lz = (b / az) * c.hz;
          solid.push({ x: c.x + lx * cy + lz * sy, z: c.z - lx * sy + lz * cy, r: 0.5 });
        }
    }
  }
  for (const o of solid) {
    const rb = o.r + WAYMARK.solidIn;
    const rn = o.r + WAYMARK.solidOut;
    const i0 = Math.round((o.x - x0) / cs);
    const j0 = Math.round((o.z - z0) / cs);
    const r = Math.ceil(rn / cs);
    if (i0 < -r || j0 < -r || i0 >= nx + r || j0 >= nz + r) continue;
    for (let j = Math.max(0, j0 - r); j <= Math.min(nz - 1, j0 + r); j++)
      for (let i = Math.max(0, i0 - r); i <= Math.min(nx - 1, i0 + r); i++) {
        const k = j * nx + i;
        if (near[k] < 0) continue;
        const d = Math.hypot(x0 + i * cs - o.x, z0 + j * cs - o.z);
        if (d <= rb) near[k] = -1;
        else if (d <= rn) near[k] += WAYMARK.solidCost * (1 - (d - rb) / (rn - rb));
      }
  }
  return { x0, z0, nx, nz, cost, h, near, read: 0, brink: new Uint16Array(N), bank: new Uint8Array(N), line, goal: null, next: new Int32Array(N).fill(-1), dist: new Float32Array(N), done: new Uint8Array(N), open: new Heap() };
}

/** read `rows` more rows of the ground */
function readRows(p: Patch, ground: WayGround, world: WayWorld, rows: number): void {
  const { x0, z0, nx, nz, h, cost, near } = p;
  const cs = WAYMARK.cell;
  const end = Math.min(nz, p.read + rows);
  for (let j = p.read; j < end; j++)
    for (let i = 0; i < nx; i++) {
      const k = j * nx + i;
      const x = x0 + i * cs;
      const z = z0 + j * cs;
      const hk = ground.heightAt(x, z);
      h[k] = hk;
      const sl = Math.max(
        Math.abs(ground.heightAt(x + 1, z) - hk), Math.abs(ground.heightAt(x - 1, z) - hk),
        Math.abs(ground.heightAt(x, z + 1) - hk), Math.abs(ground.heightAt(x, z - 1) - hk),
      );
      const wade = world.wade(x, z);
      if (sl > WAYMARK.bank) p.bank[k] = 1;
      if (sl > WAYMARK.steep || wade > WAYMARK.deep || near[k] < 0) {
        cost[k] = 0;
        continue;
      }
      cost[k] = near[k] + 1 + sl * WAYMARK.climb + wade * WAYMARK.wet - (ground.roadDistAt(x, z) < WAYMARK.roadIn ? WAYMARK.road : 0);
      if (p.bank[k]) cost[k] += WAYMARK.bankCost;
      // the headings out of it over a brink
      let b = 0;
      for (let dj = -1; dj <= 1; dj++)
        for (let di = -1; di <= 1; di++) {
          if (!di && !dj) continue;
          const L = Math.hypot(di, dj);
          for (const far of WAYMARK.brinkAt) {
            if (hk - ground.heightAt(x + (di / L) * far, z + (dj / L) * far) >= far * WAYMARK.brinkRise + WAYMARK.brinkLip) {
              b |= 1 << ((dj + 1) * 3 + di + 1);
              break;
            }
          }
        }
      p.brink[k] = b;
    }
  const last = end === nz && p.read < nz;
  p.read = end;
  // the ground all read: a cell off a bank's foot is dearer too (a horse cuts the corner the way turns at)
  if (last) {
    for (let j = 1; j < nz - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const k = j * nx + i;
        if (p.bank[k] || cost[k] <= 0) continue;
        if (p.bank[k - 1] || p.bank[k + 1] || p.bank[k - nx] || p.bank[k + nx]) cost[k] += WAYMARK.footCost;
      }
  }
}

/** a small binary heap of cell indices by key */
class Heap {
  private k: number[] = [];
  private v: number[] = [];
  get size(): number {
    return this.k.length;
  }
  push(key: number, val: number): void {
    const K = this.k;
    const V = this.v;
    let i = K.length;
    K.push(key);
    V.push(val);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (K[p] <= key) break;
      K[i] = K[p];
      V[i] = V[p];
      i = p;
    }
    K[i] = key;
    V[i] = val;
  }
  pop(): number {
    const K = this.k;
    const V = this.v;
    const top = V[0];
    const lk = K.pop()!;
    const lv = V.pop()!;
    const n = K.length;
    if (n) {
      let i = 0;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= n) break;
        if (c + 1 < n && K[c + 1] < K[c]) c++;
        if (K[c] >= lk) break;
        K[i] = K[c];
        V[i] = V[c];
        i = c;
      }
      K[i] = lk;
      V[i] = lv;
    }
    return top;
  }
}

function cellOf(p: Patch, x: number, z: number): number {
  const i = Math.min(p.nx - 1, Math.max(0, Math.round((x - p.x0) / WAYMARK.cell)));
  const j = Math.min(p.nz - 1, Math.max(0, Math.round((z - p.z0) / WAYMARK.cell)));
  return j * p.nx + i;
}

/** the open cell nearest k, within 6 cells (-1: none) */
function openNear(p: Patch, k: number): number {
  if (p.cost[k] > 0) return k;
  const i0 = k % p.nx;
  const j0 = Math.floor(k / p.nx);
  let best = -1;
  let bd = Infinity;
  for (let j = Math.max(0, j0 - 6); j <= Math.min(p.nz - 1, j0 + 6); j++)
    for (let i = Math.max(0, i0 - 6); i <= Math.min(p.nx - 1, i0 + 6); i++) {
      const d = (i - i0) ** 2 + (j - j0) ** 2;
      if (p.cost[j * p.nx + i] > 0 && d < bd) {
        bd = d;
        best = j * p.nx + i;
      }
    }
  return best;
}

/** the nearest cell to k (within 6 cells) the way has reached, or -1 (layWay has run to the full) */
function wayNear(p: Patch, k: number): number {
  const i0 = k % p.nx;
  const j0 = Math.floor(k / p.nx);
  let best = -1;
  let bd = Infinity;
  for (let j = Math.max(0, j0 - 6); j <= Math.min(p.nz - 1, j0 + 6); j++)
    for (let i = Math.max(0, i0 - 6); i <= Math.min(p.nx - 1, i0 + 6); i++) {
      const c = j * p.nx + i;
      const d = (i - i0) ** 2 + (j - j0) ** 2;
      if (p.done[c] && p.next[c] >= 0 && d < bd) {
        bd = d;
        best = c;
      }
    }
  return best;
}

/** start laying the way to `goal`: each cell's next cell toward it, cheapest first, the bot's costs */
function startWay(p: Patch, goal: Pt): void {
  p.next.fill(-1);
  p.dist.fill(Infinity);
  p.done.fill(0);
  p.open = new Heap();
  p.goal = { x: goal.x, z: goal.z };
  const g = openNear(p, cellOf(p, goal.x, goal.z));
  if (g < 0) return;
  p.dist[g] = 0;
  p.next[g] = g;
  p.open.push(0, g);
}

/** lay `budget` more cells of the way, or until cell `stop` is settled (its way to the goal is then final) */
function layWay(p: Patch, budget: number, stop: number): void {
  const { nx, nz, cost, brink, next, dist, done } = p;
  const open = p.open;
  const cs = WAYMARK.cell;
  for (let n = 0; n < budget && open.size && !done[stop]; ) {
    const u = open.pop();
    if (done[u]) continue;
    done[u] = 1;
    n++;
    const ui = u % nx;
    const uj = Math.floor(u / nx);
    // each cell v that steps into u: v -> u is heading (di, dj) = u - v
    for (let dj = -1; dj <= 1; dj++)
      for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const vi = ui - di;
        const vj = uj - dj;
        if (vi < 0 || vj < 0 || vi >= nx || vj >= nz) continue;
        const v = vj * nx + vi;
        if (done[v] || !cost[v]) continue;
        if ((brink[v] >> ((dj + 1) * 3 + di + 1)) & 1) continue;
        if (di && dj && (!cost[vj * nx + ui] || !cost[uj * nx + vi])) continue;
        const nd = dist[u] + cost[u] * (di && dj ? SQ2 : 1) * cs;
        if (nd < dist[v]) {
          dist[v] = nd;
          next[v] = u;
          open.push(nd, v);
        }
      }
  }
}

function offLine(pts: readonly Pt[], x: number, z: number): number {
  let best = Infinity;
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const ex = b.x - a.x;
    const ez = b.z - a.z;
    const l2 = ex * ex + ez * ez || 1e-6;
    const f = Math.min(1, Math.max(0, ((x - a.x) * ex + (z - a.z) * ez) / l2));
    best = Math.min(best, Math.hypot(a.x + ex * f - x, a.z + ez * f - z));
  }
  return best;
}

/** What the tracker points at for a rider at (x, z) making for `goal`: the goal, or a waymark on the way up or down the climb. */
export function waymark(x: number, z: number, goal: Pt, ground: WayGround, world: WayWorld): Pt {
  for (const id of WAYMARK.roads) {
    const off = offLine(getRoad(id).pts, x, z);
    if (off > WAYMARK.warm) continue;
    let p = patches.get(id);
    if (!p) {
      p = newPatch(id, world);
      patches.set(id, p);
    }
    // one piece of work a look: a few rows, then the way; put down on the climb itself (a load, a journey's end)
    // before it is read, the rest is read at once
    if (p.read < p.nz) {
      readRows(p, ground, world, off > WAYMARK.near ? WAYMARK.rows : p.nz);
      if (off > WAYMARK.near) continue;
    }
    if (off > WAYMARK.near) continue;
    if (!p.goal || p.goal.x !== goal.x || p.goal.z !== goal.z) startWay(p, goal);
    let k = openNear(p, cellOf(p, x, z));
    if (k < 0) return goal;
    // the way is laid out from the goal until it reaches him: his is then final
    if (!p.done[k]) layWay(p, Infinity, k);
    // a cell shut in by trunks has no way out of it: the way from the nearest cell that has one (Gate 4, move-up: in
    // the spruce at (66, -128) the mark went straight at the high camp, through the forest and up the rock)
    if (!p.done[k] || p.next[k] < 0) k = wayNear(p, k);
    if (k < 0) return goal;
    const cs = WAYMARK.cell;
    let left = WAYMARK.ahead;
    let a: Pt = { x, z };
    for (let i = 0; i < 64; i++) {
      const u = p.next[k];
      if (u === k) return goal;
      const b = { x: p.x0 + (u % p.nx) * cs, z: p.z0 + Math.floor(u / p.nx) * cs };
      const d = Math.hypot(b.x - a.x, b.z - a.z);
      if (d >= left) return { x: a.x + ((b.x - a.x) * left) / d, z: a.z + ((b.z - a.z) * left) / d };
      left -= d;
      a = b;
      k = u;
    }
    return a;
  }
  return goal;
}
