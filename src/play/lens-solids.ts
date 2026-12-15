// The lens's own solids (Gate 4, B26: "the lens is inside nothing, ever"). The camera keeps out of what has a
// collider: the land, rock, walls, the barrow, a tree's trunk. Gate 4 found it inside everything else that is drawn
// and holds still: a banner and its pole, the race's awning, a red tent, a lit standing stone, a tree's crown. None
// of those has a collider, or one as big as it is drawn, and none should: a horse is not stopped by a flag.
//
// So the camera gets solids of its own, physics group LENS, which only its queries name (core/camera.ts):
//   - every mesh drawn and holding still (the props, the views' builds, the barrow): its own triangles, as drawn
//     at rest, cut into squares BUCKET m across, each square one triangle mesh, built when the rider comes within
//     NEAR of it and let go past FAR, a few milliseconds of building a frame at most;
//   - every tree's crown: a shell turned round the crown's own outline (its leaves' reach, tier by tier, measured on
//     its geometry), so the lens stops at the leaves as it would at a wall, and a rider under the crown keeps his
//     lens under it.
// A thing that moves (its matrix changes) or is taken away loses its solids; one hidden has them switched off.
// Ground cover (smaller than SMALL), anything see-through, bodies and beasts are left out.

import * as THREE from 'three';
import { GROUP, type Physics, type StaticHandle } from '../core/physics.ts';

/** m: a mesh's triangles are cut into squares this wide, each its own triangle mesh */
const BUCKET = 12;
/** m: a square (or a tree) within this of the rider is built; one past FAR is let go */
const NEAR = 26;
const FAR = 40;
/** ms a frame the building may take */
const BUDGET = 1.5;
/** m: a drawn thing whose ball is smaller than this is ground cover */
const SMALL = 0.6;
/** m: a tree instance taller than this has a crown the lens keeps out of */
const TREE = 3;
/** s between walks of what is drawn */
const RESCAN = 2;
/** a crown's outline, turned: this many tiers up it and this many sides round */
const TIERS = 8;
const SIDES = 8;

interface Square {
  /** the middle of what its triangles cover, and how far out from it they reach (m, in the plane) */
  x: number;
  z: number;
  r: number;
  tris: Float32Array;
  handle: StaticHandle | null;
}

interface Source {
  /** the mesh's uuid, and an instance's number after it */
  key: string;
  mesh: THREE.Mesh;
  /** where it is drawn: the mesh's world matrix, times an instance's own */
  m: THREE.Matrix4;
  sig: string;
  /** the world box's middle and half reach in the plane */
  x: number;
  z: number;
  half: number;
  squares: Square[] | null;
  cutting: boolean;
  on: boolean;
  seen: number;
  /** walks it has stood unmoved through: a thing gets solids only once it has held still for one */
  still: number;
}

interface Crown {
  handle: StaticHandle | null;
  seen: number;
}

/** A crown's outline in its geometry's frame: per tier its height and the reach of its leaves round the axis. */
interface Outline {
  y: number[];
  r: number[];
}

function shown(o: THREE.Object3D): boolean {
  for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) return false;
  return true;
}

function opaque(m: THREE.Mesh): boolean {
  const mats = Array.isArray(m.material) ? m.material : [m.material];
  return mats.some((x) => x && !x.transparent && x.visible !== false && x.depthWrite !== false && x.colorWrite !== false);
}

/** a beast drawn by instance (a herd), which the lens's bodies' rule keeps, not this */
function beast(m: THREE.Mesh): boolean {
  if (m.userData.horseParts) return true;
  const mats = Array.isArray(m.material) ? m.material : [m.material];
  return mats.some((x) => !!(x as THREE.ShaderMaterial | undefined)?.uniforms?.uNeckBase);
}

const _v = new THREE.Vector3();
const _box = new THREE.Box3();
const _I = new THREE.Matrix4();
const _M = new THREE.Matrix4();

export class LensSolids {
  private sources = new Map<string, Source>();
  private crowns = new Map<string, Crown>();
  private outlines = new WeakMap<THREE.BufferGeometry, Outline | null>();
  private jobs: Array<Generator<void, void, void>> = [];
  private scanT = 0;
  private tick = 0;
  /** what it holds now, for the tools (window.__game.lensSolids.stats()) */
  stats(): { meshes: number; squares: number; built: number; crowns: number; jobs: number } {
    let squares = 0;
    let built = 0;
    for (const s of this.sources.values()) for (const q of s.squares ?? []) {
      squares++;
      if (q.handle) built++;
    }
    let crowns = 0;
    for (const c of this.crowns.values()) if (c.handle) crowns++;
    return { meshes: this.sources.size, squares, built, crowns, jobs: this.jobs.length };
  }

  /**
   * @param things the roots of what is built and drawn (the props, the views, the barrow)
   * @param trees the roots of the trees (flora)
   */
  private readonly physics: Physics;
  private readonly things: () => ReadonlyArray<THREE.Object3D | null | undefined>;
  private readonly trees: () => ReadonlyArray<THREE.Object3D | null | undefined>;
  constructor(physics: Physics, things: () => ReadonlyArray<THREE.Object3D | null | undefined>, trees: () => ReadonlyArray<THREE.Object3D | null | undefined>) {
    this.physics = physics;
    this.things = things;
    this.trees = trees;
  }

  /** Each frame, with the rider's place: walk what is drawn now and then, then build near him, a little at a time. */
  update(dt: number, px: number, pz: number): void {
    this.tick++;
    this.scanT -= dt;
    if (this.scanT <= 0) {
      this.scanT = RESCAN;
      this.scan(px, pz);
    }
    for (const s of this.sources.values()) {
      // (no Math.hypot and no iterator over the squares each frame: some 5 MB a second of garbage at a ride)
      const d = Math.sqrt((s.x - px) * (s.x - px) + (s.z - pz) * (s.z - pz)) - s.half;
      if (!s.squares) {
        if (d < NEAR && !s.cutting && s.on && s.still > 0) {
          s.cutting = true;
          this.jobs.push(this.cut(s));
        }
        continue;
      }
      for (let k = 0; k < s.squares.length; k++) {
        const q = s.squares[k];
        // (from the far reach of its triangles, not its square: a cliff's face is a few triangles tens of metres long,
        // and one counted from a square far off was not built where it stood over him: the storm-walker's bank)
        const dq = Math.sqrt((q.x - px) * (q.x - px) + (q.z - pz) * (q.z - pz)) - q.r;
        if (q.handle && dq > FAR) {
          q.handle.remove();
          q.handle = null;
        } else if (!q.handle && dq < NEAR && s.on && q.tris.length) {
          q.handle = this.physics.addStaticTrimesh(q.tris, indices(q.tris.length / 3), GROUP.LENS, 'lens');
          // (one built a frame from here: a square is a few hundred triangles, a fraction of a millisecond)
          return this.work();
        }
      }
      // far off, its cut triangles are let go too
      if (d > FAR * 3) s.squares = null;
    }
    this.work();
  }

  /**
   * He was put somewhere else at once (a travel, a rescue): what is drawn round the new place is taken in and built
   * now, before the camera is put there, not a square a frame over the next second (the lens stood in the
   * storm-walker's bank for that second after each respawn). Done under the travel's fade; bounded by `ms`.
   */
  placed(px: number, pz: number, ms = 60): void {
    const t0 = performance.now();
    this.scanT = RESCAN;
    this.scan(px, pz);
    for (const s of this.sources.values()) {
      if (!s.squares && !s.cutting && s.on && Math.hypot(s.x - px, s.z - pz) - s.half < NEAR) {
        // (a thing first seen here is taken as still: one that moves loses its solids at the next walk)
        s.still = Math.max(s.still, 1);
        s.cutting = true;
        this.jobs.push(this.cut(s));
      }
    }
    while (this.jobs.length && performance.now() - t0 < ms) {
      if (this.jobs[0].next().done) this.jobs.shift();
    }
    for (const s of this.sources.values()) {
      for (const q of s.squares ?? []) {
        if (!q.handle && s.on && q.tris.length && Math.hypot(q.x - px, q.z - pz) - q.r < NEAR) q.handle = this.physics.addStaticTrimesh(q.tris, indices(q.tris.length / 3), GROUP.LENS, 'lens');
      }
    }
  }

  private work(): void {
    const t0 = performance.now();
    while (this.jobs.length && performance.now() - t0 < BUDGET) {
      const j = this.jobs[0];
      if (j.next().done) this.jobs.shift();
    }
  }

  /** what is drawn now: new things are taken in, moved ones lose their solids, hidden ones have them switched off */
  private scan(px: number, pz: number): void {
    const tick = this.tick;
    for (const root of this.things()) {
      if (!root) continue;
      root.updateMatrixWorld();
      root.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh || (m as THREE.SkinnedMesh).isSkinnedMesh) return;
        const geo = m.geometry;
        if (!geo || !geo.attributes.position || !opaque(m) || beast(m)) return;
        if (!geo.boundingSphere) geo.computeBoundingSphere();
        const on = shown(m);
        const im = m as THREE.InstancedMesh;
        // (an instanced mesh, a cliff's rock, is a thing an instance)
        if (im.isInstancedMesh) {
          for (let i = 0; i < im.count; i++) {
            _I.fromArray(im.instanceMatrix.array, i * 16);
            _M.multiplyMatrices(m.matrixWorld, _I);
            this.take(m.uuid + '#' + i, m, _M, on, tick);
          }
        } else this.take(m.uuid, m, m.matrixWorld, on, tick);
      });
    }
    for (const s of [...this.sources.values()]) if (s.seen !== tick) {
      this.drop(s);
      this.sources.delete(s.key);
    }
    this.crownsNear(px, pz, tick);
  }

  /** one thing drawn, seen on this walk: taken in, or its solids let go if it has moved, or switched as it shows */
  private take(key: string, mesh: THREE.Mesh, M: THREE.Matrix4, on: boolean, tick: number): void {
    const geo = mesh.geometry;
    const bs = geo.boundingSphere!;
    if (bs.radius * M.getMaxScaleOnAxis() < SMALL) return;
    const me = M.elements;
    let h = 0;
    for (let k = 0; k < 16; k++) h += Math.round(me[k] * 1000) * (k * 7919 + 13);
    const sig = geo.uuid + ':' + h;
    let s = this.sources.get(key);
    if (s && s.sig !== sig) {
      this.drop(s);
      s = undefined;
    } else if (s) s.still++;
    if (!s) {
      if (!geo.boundingBox) geo.computeBoundingBox();
      _box.copy(geo.boundingBox!).applyMatrix4(M);
      _box.getCenter(_v);
      s = { key, mesh, m: M.clone(), sig, x: _v.x, z: _v.z, half: Math.hypot(_box.max.x - _box.min.x, _box.max.z - _box.min.z) / 2, squares: null, cutting: false, on: true, seen: tick, still: 0 };
      this.sources.set(key, s);
    }
    s.seen = tick;
    if (on !== s.on) {
      s.on = on;
      for (const q of s.squares ?? []) q.handle?.setEnabled(on);
    }
  }

  private drop(s: Source): void {
    for (const q of s.squares ?? []) q.handle?.remove();
    s.squares = null;
    s.cutting = false;
  }

  /** a mesh's triangles into world space, cut into squares, a few thousand at a time */
  private *cut(s: Source): Generator<void, void, void> {
    const m = s.mesh;
    const sig = s.sig;
    const geo = m.geometry;
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const idx = geo.index ? geo.index.array : null;
    const n = idx ? idx.length : pos.count;
    const e = s.m.elements;
    const bins = new Map<number, number[]>();
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    const put = (v: THREE.Vector3): void => {
      const x = v.x, y = v.y, z = v.z;
      v.set(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
    };
    for (let i = 0; i + 2 < n; i += 3) {
      a.fromBufferAttribute(pos, idx ? idx[i] : i);
      b.fromBufferAttribute(pos, idx ? idx[i + 1] : i + 1);
      c.fromBufferAttribute(pos, idx ? idx[i + 2] : i + 2);
      put(a);
      put(b);
      put(c);
      // (no sliver: Rapier's mesh wants faces with an area)
      const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z;
      const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
      if (cx * cx + cy * cy + cz * cz < 1e-10) continue;
      const kx = Math.floor((a.x + b.x + c.x) / 3 / BUCKET), kz = Math.floor((a.z + b.z + c.z) / 3 / BUCKET);
      const key = (kx + 4096) * 8192 + (kz + 4096);
      let bin = bins.get(key);
      if (!bin) bins.set(key, (bin = []));
      bin.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      if (i % 6000 === 5997) {
        yield;
        if (s.sig !== sig || this.sources.get(s.key) !== s) return;
      }
    }
    const squares: Square[] = [];
    for (const bin of bins.values()) {
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (let k = 0; k < bin.length; k += 3) {
        if (bin[k] < x0) x0 = bin[k];
        if (bin[k] > x1) x1 = bin[k];
        if (bin[k + 2] < z0) z0 = bin[k + 2];
        if (bin[k + 2] > z1) z1 = bin[k + 2];
      }
      squares.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, r: Math.hypot(x1 - x0, z1 - z0) / 2, tris: new Float32Array(bin), handle: null });
    }
    s.squares = squares;
    s.cutting = false;
  }

  // ------------------------------------------------------------ crowns

  private crownsNear(px: number, pz: number, tick: number): void {
    const M = new THREE.Matrix4();
    const I = new THREE.Matrix4();
    for (const root of this.trees()) {
      if (!root) continue;
      root.traverse((o) => {
        const im = o as THREE.InstancedMesh;
        if (!im.isInstancedMesh || !im.count) return;
        const geo = im.geometry;
        if (!geo.attributes.position) return;
        if (!geo.boundingBox) geo.computeBoundingBox();
        const bb = geo.boundingBox!;
        if (bb.max.y - bb.min.y < 0.5) return;
        const arr = im.instanceMatrix.array;
        for (let i = 0; i < im.count; i++) {
          const x = arr[i * 16 + 12], z = arr[i * 16 + 14];
          const sy = Math.hypot(arr[i * 16 + 4], arr[i * 16 + 5], arr[i * 16 + 6]);
          if ((bb.max.y - bb.min.y) * sy < TREE) continue;
          // (a tree drawn at two levels of detail, or as a bole and a crown, is one key a geometry)
          const key = geo.uuid + ':' + Math.round(x * 10) + ':' + Math.round(z * 10);
          const near = Math.hypot(x - px, z - pz) < NEAR;
          const had = this.crowns.get(key);
          if (!near) continue;
          if (had) {
            had.seen = tick;
            continue;
          }
          const out = this.outline(geo);
          const crown: Crown = { handle: null, seen: tick };
          this.crowns.set(key, crown);
          if (!out) continue;
          I.fromArray(arr, i * 16);
          M.multiplyMatrices(im.matrixWorld, I);
          crown.handle = this.shell(out, M);
        }
      });
    }
    for (const [k, c] of [...this.crowns]) if (c.seen !== tick) {
      c.handle?.remove();
      this.crowns.delete(k);
    }
  }

  /** the reach of a tree geometry's leaves round its axis, tier by tier (null: no crown, a bare pole) */
  private outline(geo: THREE.BufferGeometry): Outline | null {
    if (this.outlines.has(geo)) return this.outlines.get(geo)!;
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const bb = geo.boundingBox!;
    const h = bb.max.y - bb.min.y;
    const tiers: number[][] = Array.from({ length: TIERS }, () => []);
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const t = Math.min(TIERS - 1, Math.floor(((y - bb.min.y) / h) * TIERS));
      tiers[t].push(Math.hypot(pos.getX(i), pos.getZ(i)));
    }
    // a tier's reach is where nearly all its leaves end (a lens stopped at a tighter outline still stood among the
    // outer leaves: the door sweeps found it so at the drive's meadow); a tier thinner than a trunk is no crown
    const width = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z);
    const ys: number[] = [];
    const rs: number[] = [];
    for (let t = 0; t < TIERS; t++) {
      const r = tiers[t].sort((p, q) => p - q);
      const reach = r.length ? r[Math.floor((r.length - 1) * 0.97)] : 0;
      if (reach < width * 0.12) continue;
      ys.push(bb.min.y + ((t + 0.5) / TIERS) * h);
      rs.push(reach);
    }
    const out = ys.length >= 2 ? { y: [ys[0] - h / TIERS / 2, ...ys, ys[ys.length - 1] + h / TIERS / 2], r: [0, ...rs, 0] } : null;
    this.outlines.set(geo, out);
    return out;
  }

  /** the outline turned round the axis, closed at the foot and the head, placed by M: a hollow shell */
  private shell(o: Outline, M: THREE.Matrix4): StaticHandle | null {
    const rings = o.y.length;
    const verts: number[] = [];
    for (let t = 0; t < rings; t++) {
      for (let k = 0; k < SIDES; k++) {
        const a = (k / SIDES) * Math.PI * 2;
        _v.set(Math.cos(a) * o.r[t], o.y[t], Math.sin(a) * o.r[t]).applyMatrix4(M);
        verts.push(_v.x, _v.y, _v.z);
      }
    }
    const tri: number[] = [];
    for (let t = 0; t + 1 < rings; t++) {
      for (let k = 0; k < SIDES; k++) {
        const a = t * SIDES + k, b = t * SIDES + ((k + 1) % SIDES), c = a + SIDES, d = b + SIDES;
        // (the closed ends are rings of radius 0: their faces would be slivers)
        if (o.r[t] > 0) tri.push(a, b, d);
        if (o.r[t + 1] > 0) tri.push(a, d, c);
      }
    }
    if (!tri.length) return null;
    // (its own group: the lens goes into leaves rather than into his head, core/camera.ts)
    return this.physics.addStaticTrimesh(new Float32Array(verts), new Uint32Array(tri), GROUP.LEAVES, 'lens');
  }
}

/** 0, 1, 2 .. n-1 */
function indices(n: number): Uint32Array {
  const out = new Uint32Array(n);
  for (let i = 0; i < n; i++) out[i] = i;
  return out;
}
