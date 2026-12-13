// Navigation for the playthrough bot: a cost grid over the surface (2 m cells,
// built from the real zone, its colliders and the bridge) and a fine grid for
// the barrow under the mounds (0.5 m cells from the dungeon plan). A* with
// octile moves, then greedy line-of-sight smoothing.
//
// Plain browser JS, imported by tools/bot/bot.js through the Vite dev server.

import { BOXES, OBSTACLES, CHASM } from '/src/play/dungeon-plan.ts';

const SQ2 = Math.SQRT2;

class Heap {
  constructor() {
    this.k = [];
    this.v = [];
  }
  get size() {
    return this.k.length;
  }
  push(key, val) {
    const k = this.k;
    const v = this.v;
    k.push(key);
    v.push(val);
    let i = k.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (k[p] <= k[i]) break;
      [k[p], k[i]] = [k[i], k[p]];
      [v[p], v[i]] = [v[i], v[p]];
      i = p;
    }
  }
  pop() {
    const k = this.k;
    const v = this.v;
    const top = v[0];
    const lk = k.pop();
    const lv = v.pop();
    if (k.length) {
      k[0] = lk;
      v[0] = lv;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1;
        const r = l + 1;
        let m = i;
        if (l < k.length && k[l] < k[m]) m = l;
        if (r < k.length && k[r] < k[m]) m = r;
        if (m === i) break;
        [k[m], k[i]] = [k[i], k[m]];
        [v[m], v[i]] = [v[i], v[m]];
        i = m;
      }
    }
    return top;
  }
}

/** A grid of walk costs (0 = blocked). */
export class Grid {
  constructor(x0, z0, cs, nx, nz) {
    this.x0 = x0;
    this.z0 = z0;
    this.cs = cs;
    this.nx = nx;
    this.nz = nz;
    this.cost = new Float32Array(nx * nz);
    this.flag = new Uint8Array(nx * nz); // 1 = jump here
    this.dyn = new Float64Array(nx * nz); // cells blocked at run time (stuck spots) until this time
    this.now = 0; // the bot's clock, set every frame
  }
  ix(x) {
    return Math.floor((x - this.x0) / this.cs);
  }
  iz(z) {
    return Math.floor((z - this.z0) / this.cs);
  }
  cx(i) {
    return this.x0 + (i + 0.5) * this.cs;
  }
  cz(j) {
    return this.z0 + (j + 0.5) * this.cs;
  }
  at(i, j) {
    if (i < 0 || j < 0 || i >= this.nx || j >= this.nz) return 0;
    const k = j * this.nx + i;
    return this.dyn[k] > this.now ? 0 : this.cost[k];
  }
  costAt(x, z) {
    return this.at(this.ix(x), this.iz(z));
  }
  /** Block a disc for `ttl` seconds (a wall the grid did not know, or a crowd in a doorway). */
  block(x, z, r, ttl = 90) {
    const n = Math.ceil(r / this.cs);
    const i0 = this.ix(x);
    const j0 = this.iz(z);
    for (let j = j0 - n; j <= j0 + n; j++)
      for (let i = i0 - n; i <= i0 + n; i++) {
        if (i < 0 || j < 0 || i >= this.nx || j >= this.nz) continue;
        if (Math.hypot(this.cx(i) - x, this.cz(j) - z) <= r) this.dyn[j * this.nx + i] = this.now + ttl;
      }
  }
  /** Label 4-connected open regions (call after the costs are filled). */
  label() {
    const nx = this.nx;
    const N = nx * this.nz;
    const comp = new Int32Array(N).fill(-1);
    const st = [];
    let n = 0;
    for (let k0 = 0; k0 < N; k0++) {
      if (comp[k0] >= 0 || this.cost[k0] <= 0) continue;
      comp[k0] = n;
      st.push(k0);
      while (st.length) {
        const k = st.pop();
        const i = k % nx;
        const j = (k / nx) | 0;
        const nb = [i > 0 ? k - 1 : -1, i < nx - 1 ? k + 1 : -1, j > 0 ? k - nx : -1, j < this.nz - 1 ? k + nx : -1];
        for (const q of nb) {
          if (q < 0 || comp[q] >= 0 || this.cost[q] <= 0) continue;
          comp[q] = n;
          st.push(q);
        }
      }
      n++;
    }
    this.comp = comp;
  }
  /** Nearest open cell to (x, z) within `maxR` cells (in region `region` if given), or -1. */
  nearestOpen(x, z, maxR = 12, region = -1) {
    const i0 = this.ix(x);
    const j0 = this.iz(z);
    const okReg = (k) => region < 0 || !this.comp || this.comp[k] === region;
    if (this.at(i0, j0) > 0 && okReg(j0 * this.nx + i0)) return j0 * this.nx + i0;
    let best = -1;
    let bd = Infinity;
    for (let r = 1; r <= maxR; r++) {
      for (let j = j0 - r; j <= j0 + r; j++)
        for (let i = i0 - r; i <= i0 + r; i++) {
          if (Math.max(Math.abs(i - i0), Math.abs(j - j0)) !== r) continue;
          if (this.at(i, j) <= 0 || !okReg(j * this.nx + i)) continue;
          const d = Math.hypot(this.cx(i) - x, this.cz(j) - z);
          if (d < bd) {
            bd = d;
            best = j * this.nx + i;
          }
        }
      if (best >= 0) return best;
    }
    return -1;
  }
  /** Straight walk from a to b stays on cheap open cells. */
  los(ax, az, bx, bz, maxCost = 2.6) {
    const d = Math.hypot(bx - ax, bz - az);
    const step = this.cs * 0.4;
    const n = Math.max(1, Math.ceil(d / step));
    // the brink bit for this heading (nearest of the 8 grid directions)
    let bit = -1;
    if (this.brink && d > 1e-3) {
      const a = Math.atan2(bz - az, bx - ax);
      const o = Math.round(a / (Math.PI / 4));
      const di = Math.round(Math.cos(o * (Math.PI / 4)));
      const dj = Math.round(Math.sin(o * (Math.PI / 4)));
      bit = (dj + 1) * 3 + di + 1;
    }
    for (let s = 0; s <= n; s++) {
      const t = s / n;
      const x = ax + (bx - ax) * t;
      const z = az + (bz - az) * t;
      const c = this.costAt(x, z);
      if (c <= 0 || c > maxCost) return false;
      if (bit >= 0) {
        const i = this.ix(x);
        const j = this.iz(z);
        if (i >= 0 && j >= 0 && i < this.nx && j < this.nz && (this.brink[j * this.nx + i] >> bit) & 1) return false;
      }
    }
    return true;
  }
  /** A* from (sx, sz) to (gx, gz): world points, smoothed; null if none. */
  path(sx, sz, gx, gz, maxIter = 400000) {
    const nx = this.nx;
    const s = this.nearestOpen(sx, sz, 6);
    const g = s < 0 ? -1 : this.nearestOpen(gx, gz, 24, this.comp ? this.comp[s] : -1);
    if (s < 0 || g < 0) return null;
    const N = nx * this.nz;
    const gs = new Float32Array(N).fill(Infinity);
    const par = new Int32Array(N).fill(-1);
    const closed = new Uint8Array(N);
    const gi = g % nx;
    const gj = (g / nx) | 0;
    const h = (k) => {
      const di = Math.abs((k % nx) - gi);
      const dj = Math.abs(((k / nx) | 0) - gj);
      return (Math.max(di, dj) + (SQ2 - 1) * Math.min(di, dj)) * 0.62;
    };
    const open = new Heap();
    gs[s] = 0;
    open.push(h(s), s);
    let it = 0;
    let found = false;
    while (open.size && it++ < maxIter) {
      const k = open.pop();
      if (closed[k]) continue;
      closed[k] = 1;
      if (k === g) {
        found = true;
        break;
      }
      const i = k % nx;
      const j = (k / nx) | 0;
      for (let dj = -1; dj <= 1; dj++)
        for (let di = -1; di <= 1; di++) {
          if (!di && !dj) continue;
          const ni = i + di;
          const nj = j + dj;
          const c = this.at(ni, nj);
          if (c <= 0) continue;
          if (di && dj && (this.at(i + di, j) <= 0 || this.at(i, j + dj) <= 0)) continue;
          // a horse will not go over a brink: no step down where the ground falls away like a cliff
          if (this.brink && (this.brink[k] >> ((dj + 1) * 3 + di + 1)) & 1) continue;
          const nk = nj * nx + ni;
          if (closed[nk]) continue;
          const ng = gs[k] + c * (di && dj ? SQ2 : 1);
          if (ng < gs[nk]) {
            gs[nk] = ng;
            par[nk] = k;
            open.push(ng + h(nk), nk);
          }
        }
    }
    if (!found) return null;
    const cells = [];
    for (let k = g; k >= 0; k = par[k]) cells.push(k);
    cells.reverse();
    const pts = cells.map((k) => ({ x: this.cx(k % nx), z: this.cz((k / nx) | 0), jump: this.flag[k] === 1 }));
    pts[pts.length - 1] = { x: gx, z: gz, jump: false };
    return this.smooth(pts);
  }
  smooth(pts) {
    if (pts.length <= 2) return pts;
    const out = [pts[0]];
    let i = 0;
    while (i < pts.length - 1) {
      let j = Math.min(pts.length - 1, i + 30);
      // never smooth across a jump: keep its cells
      for (let k = i + 1; k <= j; k++) if (pts[k].jump) {
        j = k;
        break;
      }
      while (j > i + 1 && !this.los(pts[i].x, pts[i].z, pts[j].x, pts[j].z)) j--;
      out.push(pts[j]);
      i = j;
    }
    return out;
  }
}

/** A rise per metre over this (about 40 degrees) is a cell gone round where it can be. */
const STEEP_NAV = 0.85;

/** The surface: 2 m cells over the playable zone. */
export function buildSurface(g) {
  const t0 = performance.now();
  const H = 246;
  const cs = 2;
  const n = (H * 2) / cs;
  const grid = new Grid(-H, -H, cs, n, n);
  const zone = g.world.zone;
  const world = g.world;
  const steep = new Uint8Array(n * n);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = grid.cx(i);
      const z = grid.cz(j);
      let c = 1;
      const h = zone.heightAt(x, z);
      const sl = Math.max(
        Math.abs(zone.heightAt(x + 1, z) - h), Math.abs(zone.heightAt(x - 1, z) - h),
        Math.abs(zone.heightAt(x, z + 1) - h), Math.abs(zone.heightAt(x, z - 1) - h),
      );
      const wade = world.wade(x, z);
      if (sl > 1.1 || wade > 0.85) c = 0;
      else {
        c += sl * 1.6 + wade * 5;
        // a bank near the horse's limit: he balks on it and a man slides (the bank at 88,-70 on the way up to the high
        // camp, forty to fifty degrees, held a run twice): only where there is no way round
        if (sl > STEEP_NAV) c += 8;
        const s = world.surface(x, z);
        if (s.road > 0.5) c -= 0.38;
      }
      if (sl > STEEP_NAV) steep[j * n + i] = 1;
      grid.cost[j * n + i] = c;
    }
  // and a cell's width off its foot: a horse cuts the corner the plan turns at, and five metres up such a bank he is
  // held there (at 88,-70 the plan ran along the bank's foot)
  for (let j = 1; j < n - 1; j++)
    for (let i = 1; i < n - 1; i++) {
      const k = j * n + i;
      if (steep[k] || grid.cost[k] <= 0) continue;
      if (steep[k - 1] || steep[k + 1] || steep[k - n] || steep[k + n]) grid.cost[k] += 2;
    }
  // the bridge deck is walkable over the water
  const mesh = world.props.colliders.find((c) => c.kind === 'mesh');
  if (mesh && mesh.verts) {
    const v = mesh.verts;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let k = 0; k < v.length; k += 3) {
      x0 = Math.min(x0, v[k]);
      x1 = Math.max(x1, v[k]);
      z0 = Math.min(z0, v[k + 2]);
      z1 = Math.max(z1, v[k + 2]);
    }
    // only the cells the deck is over: it crosses aslant, and its box is half river (a run rode off its side under
    // the rail and swam under it, wedged, chapter 14 at the road camp)
    const t = mesh.tris;
    const onDeck = (px, pz) => {
      for (let k = 0; k < t.length; k += 3) {
        const ax = v[t[k] * 3], az = v[t[k] * 3 + 2], bx = v[t[k + 1] * 3], bz = v[t[k + 1] * 3 + 2], cx = v[t[k + 2] * 3], cz = v[t[k + 2] * 3 + 2];
        const d1 = (px - bx) * (az - bz) - (ax - bx) * (pz - bz);
        const d2 = (px - cx) * (bz - cz) - (bx - cx) * (pz - cz);
        const d3 = (px - ax) * (cz - az) - (cx - ax) * (pz - az);
        if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) return true;
      }
      return false;
    };
    for (let j = grid.iz(z0); j <= grid.iz(z1); j++)
      for (let i = grid.ix(x0); i <= grid.ix(x1); i++) {
        if (i < 0 || j < 0 || i >= n || j >= n) continue;
        if (t ? onDeck(grid.cx(i), grid.cz(j)) : true) grid.cost[j * n + i] = 0.7;
      }
    grid.bridge = { x0, x1, z0, z1 };
  }
  // trunks, boulders, yurts, fences
  const solid = [];
  for (const p of world.flora.placed) solid.push({ x: p.x, z: p.z, r: p.kind === 'rock' ? p.r : p.r });
  for (const c of world.props.colliders) {
    if (c.kind === 'cyl') solid.push({ x: c.x, z: c.z, r: c.r });
    else if (c.kind === 'box') {
      // sample the box footprint as small discs
      const cy = Math.cos(c.yaw || 0);
      const sy = Math.sin(c.yaw || 0);
      const nx = Math.max(1, Math.ceil(c.hx / 0.7));
      const nz = Math.max(1, Math.ceil(c.hz / 0.7));
      for (let a = -nx; a <= nx; a++)
        for (let b = -nz; b <= nz; b++) {
          const lx = (a / nx) * c.hx;
          const lz = (b / nz) * c.hz;
          solid.push({ x: c.x + lx * cy + lz * sy, z: c.z - lx * sy + lz * cy, r: 0.5 });
        }
    }
  }
  for (const s of solid) {
    const rb = s.r + 0.7;
    const rn = s.r + 2.2;
    const m = Math.ceil(rn / cs);
    const i0 = grid.ix(s.x);
    const j0 = grid.iz(s.z);
    for (let j = j0 - m; j <= j0 + m; j++)
      for (let i = i0 - m; i <= i0 + m; i++) {
        if (i < 0 || j < 0 || i >= n || j >= n) continue;
        const k = j * n + i;
        if (grid.cost[k] <= 0) continue;
        const d = Math.hypot(grid.cx(i) - s.x, grid.cz(j) - s.z);
        if (d <= rb) grid.cost[k] = 0;
        else if (d <= rn) grid.cost[k] += 1.2 * (1 - (d - rb) / (rn - rb));
      }
  }
  // the horse's brink rule (5df2c08): where the ground 2.5, 4 or 6 m ahead lies more than 1.2 x that + 0.6 m
  // below, it refuses; mark that heading out of the cell as closed (one bit per grid direction)
  const brink = new Uint16Array(n * n);
  let nb = 0;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = j * n + i;
      if (grid.cost[k] <= 0) continue;
      const x = grid.cx(i);
      const z = grid.cz(j);
      const h = zone.heightAt(x, z);
      for (let dj = -1; dj <= 1; dj++)
        for (let di = -1; di <= 1; di++) {
          if (!di && !dj) continue;
          const L = Math.hypot(di, dj);
          const ux = di / L;
          const uz = dj / L;
          for (const far of [2.5, 4, 6]) {
            if (h - zone.heightAt(x + ux * far, z + uz * far) >= far * 1.2 + 0.6) {
              brink[k] |= 1 << ((dj + 1) * 3 + di + 1);
              nb++;
              break;
            }
          }
        }
    }
  grid.brink = brink;
  grid.brinkEdges = nb;
  grid.label();
  grid.ms = performance.now() - t0;
  return grid;
}

/** The barrow: 0.5 m cells over the dungeon plan's floor boxes. */
export function buildBarrow() {
  const cs = 0.5;
  const x0 = 100;
  const z0 = 16;
  const nx = Math.ceil((185 - x0) / cs);
  const nz = Math.ceil((106 - z0) / cs);
  const grid = new Grid(x0, z0, cs, nx, nz);
  const m = 0.45;
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const x = grid.cx(i);
      const z = grid.cz(j);
      let ok = false;
      for (const b of BOXES) {
        if (x >= b.x - b.w / 2 + m && x <= b.x + b.w / 2 - m && z >= b.z - b.d / 2 + m && z <= b.z + b.d / 2 - m) ok = true;
      }
      // doorways join boxes edge to edge: the margin would close them
      if (!ok) {
        for (const b of BOXES) {
          // within a margin of both boxes: the cells either side of the shared edge
          const e = m + 0.01;
          const inx = x >= b.x - b.w / 2 - e && x <= b.x + b.w / 2 + e;
          const inz = z >= b.z - b.d / 2 - e && z <= b.z + b.d / 2 + e;
          if (!inx || !inz) continue;
          for (const c of BOXES) {
            if (c === b) continue;
            const cinx = x >= c.x - c.w / 2 - e && x <= c.x + c.w / 2 + e;
            const cinz = z >= c.z - c.d / 2 - e && z <= c.z + c.d / 2 + e;
            if (cinx && cinz) {
              // on the shared edge: open if well inside both boxes along the edge
              const ex = Math.min(b.x + b.w / 2, c.x + c.w / 2) - Math.max(b.x - b.w / 2, c.x - c.w / 2);
              const ez = Math.min(b.z + b.d / 2, c.z + c.d / 2) - Math.max(b.z - b.d / 2, c.z - c.d / 2);
              if (ex > ez) {
                const lo = Math.max(b.x - b.w / 2, c.x - c.w / 2) + m;
                const hi = Math.min(b.x + b.w / 2, c.x + c.w / 2) - m;
                if (x >= lo && x <= hi) ok = true;
              } else {
                const lo = Math.max(b.z - b.d / 2, c.z - c.d / 2) + m;
                const hi = Math.min(b.z + b.d / 2, c.z + c.d / 2) - m;
                if (z >= lo && z <= hi) ok = true;
              }
            }
          }
        }
      }
      if (ok) for (const o of OBSTACLES) if (Math.hypot(x - o.x, z - o.z) < o.r + 0.45) ok = false;
      let c = ok ? 1 : 0;
      // the gap in the span: a jump
      const sp = CHASM.span;
      if (x >= CHASM.gap.x0 - m - 0.01 && x <= CHASM.gap.x1 + m + 0.01 && Math.abs(z - sp.z) <= sp.w / 2 - m) {
        c = 1.5;
        grid.flag[j * nx + i] = 1;
      }
      // keep to the middle of the span
      if (ok && x > sp.x0 && x < sp.x1 && Math.abs(z - sp.z) > 0.3) c += 3;
      grid.cost[j * nx + i] = c;
    }
  grid.label();
  return grid;
}
