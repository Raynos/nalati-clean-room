// Physics: a thin, allocation-conscious wrapper over Rapier 0.21 for a game
// that moves everything by hand. There are no dynamic bodies: the terrain is a
// heightfield, statics are body-less fixed colliders, actors are body-less
// capsules teleported every frame, and the player is a capsule driven by
// Rapier's KinematicCharacterController.
//
// Rapier's scene queries (rays, shape casts, the character controller) walk the
// broad-phase BVH, which only refreshes inside world.step(). The wrapper keeps a
// dirty flag: any add/remove/enable/move marks it, and the next query (or
// step()) runs one zero-gravity world.step() first, so queries always see the
// current state even if the caller forgets to call step().
//
// Pure TypeScript, no DOM: tests run it under plain node.

import RAPIER from '@dimforge/rapier3d-compat';
import type { Ball, Capsule, Collider, KinematicCharacterController, Ray, World } from '@dimforge/rapier3d-compat';
import { type LandTiles, type StampCollider, type StampField, type StampWorld, landTiles, worldStamp } from './world-stamp.ts';
import { Quaternion, Vector3 } from 'three';
import { type P3, insideMesh, lineClear, overlapsInto } from './unstuck.ts';
import type { Zone } from '../world/layout.ts';
import { CELL, GRID_MIN } from '../world/layout.ts';

/** TRUNK: tree trunks. Bodies and shots stop on them like on any STATIC thing; the camera does not (it passes a trunk, the foliage fades around it). */
/**
 * LENS: what is drawn and holds still, as the camera alone sees it (src/play/lens-solids.ts): a banner and its pole,
 * an awning, a tent. Nothing walks into it or stops on it; only a query that names it meets it.
 * LEAVES: a tree's crown, as the camera alone sees it, apart from LENS because the lens may go into leaves when the
 * other way is into his head (core/camera.ts): the leaves within a metre or so of the lens are not drawn
 * (world/trees.ts treeHole). Like LENS, only a query that names it meets it.
 */
export const GROUP = { TERRAIN: 1, STATIC: 2, PLAYER: 4, ACTOR: 8, DUNGEON: 16, TRIGGER: 32, TRUNK: 64, EDGE: 128, LENS: 256, LEAVES: 512 } as const;

/** The solid world: what the world stamp fingerprints (never the player, actors or triggers). */
export const SOLID_GROUPS = GROUP.TERRAIN | GROUP.STATIC | GROUP.TRUNK | GROUP.EDGE | GROUP.DUNGEON;

/** The user value of a flora collider (a tree or boulder flora placed; their number follows the graphics tier). */
export const FLORA = 'flora';

/** Default query mask: everything but TRIGGER, PLAYER and the lens's own solids. */
const DEFAULT_MASK = 0xffff & ~(GROUP.TRIGGER | GROUP.PLAYER | GROUP.LENS | GROUP.LEAVES);

export interface RayHit {
  x: number;
  y: number;
  z: number;
  nx: number;
  ny: number;
  nz: number;
  dist: number;
  group: number;
  user: unknown;
}

export interface StaticHandle {
  remove(): void;
  setEnabled(on: boolean): void;
}

/** A kinematic capsule that the game moves by hand (enemies, NPCs, horses). Blocks the player, catches rays. */
export interface ActorCollider {
  /** Feet position (bottom of the capsule). */
  setPosition(x: number, y: number, z: number): void;
  setSize(radius: number, height: number): void;
  setEnabled(on: boolean): void;
  remove(): void;
  user: unknown;
}

export interface CharacterOpts {
  radius: number;
  /** Total, feet to crown. */
  height: number;
  /** Default 0.35. */
  stepHeight?: number;
  /** Radians, default 0.9. */
  maxSlope?: number;
  /** Snap-to-ground distance, default 0.4. */
  snap?: number;
}

/** The player's body: a capsule moved with Rapier's KinematicCharacterController. */
export interface CharacterBody {
  /** Feet position (bottom of the capsule). */
  readonly position: Vector3;
  grounded: boolean;
  /** Ground normal under the feet when grounded. */
  readonly groundNormal: Vector3;
  /** Grounded on ground steeper than maxSlope: too steep to stand on. The body is to slide down it (V2-BUILD 7.17). */
  readonly steep: boolean;
  /** Times the terrain safety net had to lift the body back above the heightfield (debug). */
  readonly lifts: number;
  /** Try to move by this displacement (metres, already multiplied by dt); collides, steps, slides. Returns the displacement actually applied (same reused vector). */
  move(dx: number, dy: number, dz: number): Vector3;
  teleport(x: number, y: number, z: number): void;
  /** Resize (mounting a horse makes the capsule bigger). */
  setSize(radius: number, height: number): void;
  /** Which groups this body collides with (bitmask of GROUP values). Used to walk under the terrain inside the barrow: mask = STATIC|ACTOR|DUNGEON. */
  setMask(mask: number): void;
  /** The groups it collides with now (a horse threading a stand of trees leaves TRUNK out for a breath). */
  readonly collides: number;
  setOptions(o: Partial<CharacterOpts>): void;
  remove(): void;
}

/** Registry entry: `ref.user` is read at query time (an Actor's user can change). */
interface Entry {
  ref: { user: unknown };
  group: number;
}

/** Collider groups: member of `group`, interacts with everything. */
const memberOf = (group: number): number => ((group << 16) | 0xffff) >>> 0;
/** Query groups: the query belongs to every group, filters by `mask`. */
const queryGroups = (mask: number): number => ((0xffff << 16) | (mask & 0xffff)) >>> 0;
/** Sensors (TRIGGER) are skipped unless the mask asks for them. */
const queryFlags = (mask: number): number => (mask & GROUP.TRIGGER ? 0 : RAPIER.QueryFilterFlags.EXCLUDE_SENSORS);

/** Capsule centre height above the feet and Rapier half-height for a total height. */
function capsuleDims(radius: number, height: number): { half: number; centre: number } {
  const total = Math.max(height, 2 * radius + 0.02);
  return { half: (total - 2 * radius) / 2, centre: total / 2 };
}

/** Heightfield subdivisions per zone grid cell. */
const TERRAIN_SUB = 2;
const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
/** a point's bounds, as an AABB's half extents */
const POINT = { x: 0.001, y: 0.001, z: 0.001 };
const _q = new Quaternion();
const _v = new Vector3();
const _up = new Vector3(0, 1, 0);

export class Physics {
  readonly world: World;
  private readonly entries = new Map<number, Entry>();
  private dirty = true;
  private zone: Zone | null = null;
  private heights: Float32Array | null = null;
  private n = 0;
  private cell = CELL;
  // reused query scratch
  private readonly ray: Ray;
  private readonly ball: Ball;
  private readonly capsule: Capsule;
  private overlapHit = false;
  /** a closed trimesh's bounds hold the point insideMesh asks after (its prefilter) */
  private meshNear = false;
  private readonly meshAny = (c: RAPIER.Collider): boolean => {
    if (c.shapeType() !== RAPIER.ShapeType.TriMesh || c.isSensor()) return true;
    this.meshNear = true;
    return false;
  };
  private readonly overlapAny = (): boolean => {
    this.overlapHit = true;
    return false;
  };
  private readonly pos = { x: 0, y: 0, z: 0 };
  private readonly vel = { x: 0, y: 0, z: 0 };
  private readonly hit: RayHit = { x: 0, y: 0, z: 0, nx: 0, ny: 1, nz: 0, dist: 0, group: 0, user: null };
  private overlapFn: ((user: unknown) => void) | null = null;
  private readonly overlapCb = (c: Collider): boolean => {
    const e = this.entries.get(c.handle);
    this.overlapFn?.(e ? e.ref.user : undefined);
    return true;
  };

  private constructor() {
    this.world = new RAPIER.World({ x: 0, y: 0, z: 0 });
    this.world.timestep = 1 / 60;
    this.ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });
    this.ball = new RAPIER.Ball(0.5);
    this.capsule = new RAPIER.Capsule(0.5, 0.3);
    // (after each step Rapier walks every collider back into JS to map any made inside the step: 0.22 ms of a 0.23 ms
    // step with the valley's 3300, several steps a frame, and some 30 MB a second of garbage at a ride. Every collider
    // here is made and removed through the JS API, which maps it there and then, so the walk runs only when the count
    // has changed)
    const w = this.world as unknown as { mapNewSoftBodies(): void };
    const mapAll = w.mapNewSoftBodies.bind(w);
    let known = -1;
    w.mapNewSoftBodies = (): void => {
      const n = this.world.colliders.len();
      if (n === known) return;
      known = n;
      mapAll();
    };
  }

  static async create(): Promise<Physics> {
    await RAPIER.init();
    return new Physics();
  }

  // ------------------------------------------------------------ internals

  /** Refresh the broad phase if anything moved since the last step. */
  flush(): void {
    if (!this.dirty) return;
    this.world.step();
    this.dirty = false;
  }

  /** @internal */ markDirty(): void {
    this.dirty = true;
  }

  /** @internal */ register(c: Collider, group: number, ref: { user: unknown }): void {
    this.entries.set(c.handle, { ref, group });
    this.dirty = true;
  }

  /** @internal */ unregister(c: Collider): void {
    this.entries.delete(c.handle);
    this.world.removeCollider(c, false);
    this.dirty = true;
  }

  private makeStatic(desc: RAPIER.ColliderDesc, group: number, user: unknown): StaticHandle {
    desc.setCollisionGroups(memberOf(group));
    if (group & GROUP.TRIGGER) desc.setSensor(true);
    const c = this.world.createCollider(desc);
    this.register(c, group, { user });
    let alive = true;
    return {
      remove: () => {
        if (!alive) return;
        alive = false;
        this.unregister(c);
      },
      setEnabled: (on: boolean) => {
        if (!alive) return;
        c.setEnabled(on);
        this.dirty = true;
      },
    };
  }

  // ------------------------------------------------------------ terrain

  /**
   * Build the terrain collider from the zone height grid. Group TERRAIN.
   * The heightfield is the 2 m zone grid subdivided once (1 m cells, new
   * vertices on zone.heightAt's bilinear patch), which keeps the triangles
   * within a few cm of heightAt and of the render mesh whatever its diagonal.
   */
  addTerrain(zone: Zone): void {
    const n = zone.n;
    const src = zone.heights;
    const m = (n - 1) * TERRAIN_SUB + 1;
    const cell = CELL / TERRAIN_SUB;
    // Rapier wants column-major with rows along local z and columns along x
    // (heights[zi + xi * m]); the zone stores heights[zi * n + xi].
    const col = new Float32Array(m * m);
    for (let xi = 0; xi < m; xi++) {
      const cx = xi / TERRAIN_SUB;
      const ix = Math.min(cx | 0, n - 2);
      const tx = cx - ix;
      for (let zi = 0; zi < m; zi++) {
        const cz = zi / TERRAIN_SUB;
        const iz = Math.min(cz | 0, n - 2);
        const tz = cz - iz;
        const i = iz * n + ix;
        const h00 = src[i];
        const h10 = src[i + 1];
        const h01 = src[i + n];
        const h11 = src[i + n + 1];
        col[zi + xi * m] = (h00 + (h10 - h00) * tx) * (1 - tz) + (h01 + (h11 - h01) * tx) * tz;
      }
    }
    const size = (m - 1) * cell;
    const desc = RAPIER.ColliderDesc.heightfield(m - 1, m - 1, col, { x: size, y: 1, z: size })
      .setTranslation(GRID_MIN + size / 2, 0, GRID_MIN + size / 2)
      .setCollisionGroups(memberOf(GROUP.TERRAIN));
    const c = this.world.createCollider(desc);
    this.register(c, GROUP.TERRAIN, { user: null });
    this.zone = zone;
    this.heights = col;
    this.n = m;
    this.cell = cell;
  }

  /**
   * Height of the terrain collider itself (the heightfield's triangles; in
   * each 1 m cell the diagonal runs from (x1, z0) to (x0, z1)). Within a few
   * cm of zone.heightAt on gentle ground. NaN without terrain.
   */
  terrainHeightAt(x: number, z: number): number {
    const a = this.heights;
    if (!a) return Number.NaN;
    const m = this.n;
    let fx = (x - GRID_MIN) / this.cell;
    let fz = (z - GRID_MIN) / this.cell;
    fx = fx < 0 ? 0 : fx > m - 1.001 ? m - 1.001 : fx;
    fz = fz < 0 ? 0 : fz > m - 1.001 ? m - 1.001 : fz;
    const ix = fx | 0;
    const iz = fz | 0;
    const tx = fx - ix;
    const tz = fz - iz;
    // column-major: (xi, zi) -> zi + xi * m
    const i00 = iz + ix * m;
    const h10 = a[i00 + m];
    const h01 = a[i00 + 1];
    if (tx + tz <= 1) {
      const h00 = a[i00];
      return h00 + (h10 - h00) * tx + (h01 - h00) * tz;
    }
    const h11 = a[i00 + m + 1];
    return h11 + (h01 - h11) * (1 - tx) + (h10 - h11) * (1 - tz);
  }

  /** @internal */ terrainZone(): Zone | null {
    return this.zone;
  }

  /** @internal */ inTerrain(x: number, z: number): boolean {
    const lim = GRID_MIN + (this.n - 1) * this.cell;
    return this.heights !== null && x > GRID_MIN && x < lim && z > GRID_MIN && z < lim;
  }

  // ------------------------------------------------------------ statics

  /** Box with half extents, centre (cx,cy,cz), rotated by `yaw` about +y (same sense as Object3D.rotation.y). */
  addStaticBox(cx: number, cy: number, cz: number, hx: number, hy: number, hz: number, yaw = 0, group: number = GROUP.STATIC, user?: unknown): StaticHandle {
    const desc = RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(cx, cy, cz);
    if (yaw !== 0) desc.setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) });
    return this.makeStatic(desc, group, user);
  }

  /** Upright cylinder centred at (cx,cy,cz). */
  addStaticCylinder(cx: number, cy: number, cz: number, radius: number, halfHeight: number, group: number = GROUP.STATIC, user?: unknown): StaticHandle {
    return this.makeStatic(RAPIER.ColliderDesc.cylinder(halfHeight, radius).setTranslation(cx, cy, cz), group, user);
  }

  addStaticBall(cx: number, cy: number, cz: number, radius: number, group: number = GROUP.STATIC, user?: unknown): StaticHandle {
    return this.makeStatic(RAPIER.ColliderDesc.ball(radius).setTranslation(cx, cy, cz), group, user);
  }

  /** Capsule around the segment a-b. */
  addStaticCapsule(ax: number, ay: number, az: number, bx: number, by: number, bz: number, radius: number, group: number = GROUP.STATIC, user?: unknown): StaticHandle {
    _v.set(bx - ax, by - ay, bz - az);
    const len = _v.length();
    const desc = RAPIER.ColliderDesc.capsule(len / 2, radius).setTranslation((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
    if (len > 1e-6) {
      _q.setFromUnitVectors(_up, _v.multiplyScalar(1 / len));
      desc.setRotation({ x: _q.x, y: _q.y, z: _q.z, w: _q.w });
    }
    return this.makeStatic(desc, group, user);
  }

  /** Triangle mesh from world-space vertices (xyz triples) and triangle indices. */
  addStaticTrimesh(vertices: Float32Array, indices: Uint32Array, group: number = GROUP.STATIC, user?: unknown): StaticHandle {
    return this.makeStatic(RAPIER.ColliderDesc.trimesh(vertices, indices), group, user);
  }

  // ------------------------------------------------------------ actors & player

  addActor(radius: number, height: number, user?: unknown): ActorCollider {
    return new Actor(this, radius, height, user);
  }

  createCharacter(opts: CharacterOpts): CharacterBody {
    return new Character(this, opts);
  }

  // ------------------------------------------------------------ queries

  /**
   * Closest hit along a ray (direction need not be normalised; `dist` is in
   * metres). Without `out` the result is a shared object overwritten by the
   * next raycast.
   */
  raycast(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, maxDist: number, mask: number = DEFAULT_MASK, out?: RayHit): RayHit | null {
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-9) return null;
    this.flush();
    const r = this.ray;
    r.origin.x = ox;
    r.origin.y = oy;
    r.origin.z = oz;
    r.dir.x = dx / len;
    r.dir.y = dy / len;
    r.dir.z = dz / len;
    const h = this.world.castRayAndGetNormal(r, maxDist, true, queryFlags(mask), queryGroups(mask));
    if (!h) return null;
    const o = out ?? this.hit;
    const t = h.timeOfImpact;
    o.x = ox + r.dir.x * t;
    o.y = oy + r.dir.y * t;
    o.z = oz + r.dir.z * t;
    o.nx = h.normal.x;
    o.ny = h.normal.y;
    o.nz = h.normal.z;
    o.dist = t;
    const e = this.entries.get(h.collider.handle);
    o.group = e ? e.group : 0;
    o.user = e ? e.ref.user : undefined;
    return o;
  }

  /** Sweep a sphere. Returns distance travelled before contact, or maxDist if clear. Shapes the sphere starts inside of and moves out of are ignored. */
  sphereCast(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, radius: number, maxDist: number, mask: number = DEFAULT_MASK): number {
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-9) return maxDist;
    this.flush();
    this.pos.x = ox;
    this.pos.y = oy;
    this.pos.z = oz;
    this.vel.x = dx / len;
    this.vel.y = dy / len;
    this.vel.z = dz / len;
    this.ball.radius = radius;
    const h = this.world.castShape(this.pos, IDENTITY, this.vel, this.ball, 0, maxDist, false, queryFlags(mask), queryGroups(mask));
    return h ? Math.min(h.time_of_impact, maxDist) : maxDist;
  }

  /**
   * How far a ball is inside the nearest solid in `mask`: writes the push (metres) that frees it from that solid
   * to `out` and returns its length. 0, and `out` untouched, when the ball touches nothing.
   */
  ballPush(x: number, y: number, z: number, radius: number, mask: number, out: { x: number; y: number; z: number }): number {
    this.flush();
    this.pos.x = x;
    this.pos.y = y;
    this.pos.z = z;
    // hollow: a middle inside the solid is projected on its skin, and the way out is through it
    const p = this.world.projectPoint(this.pos, false, queryFlags(mask), queryGroups(mask));
    if (!p) return 0;
    const dx = x - p.point.x;
    const dy = y - p.point.y;
    const dz = z - p.point.z;
    const d = Math.hypot(dx, dy, dz);
    const depth = p.isInside ? radius + d : radius - d;
    if (depth <= 0 || d < 1e-6) return 0;
    const k = (p.isInside ? -depth : depth) / d;
    out.x = dx * k;
    out.y = dy * k;
    out.z = dz * k;
    return depth;
  }

  /**
   * Sweep a ball and say what it met: returns the distance travelled before contact, and writes the way off what
   * it touched there (unit, from that solid to the ball's middle) to `out`. Returns maxDist, and leaves `out`
   * alone, when the way is clear. A solid the ball starts inside of and is leaving is not met.
   */
  ballCast(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, radius: number, maxDist: number, mask: number, out: { x: number; y: number; z: number }): number {
    const t = this.sphereCast(ox, oy, oz, dx, dy, dz, radius, maxDist, mask);
    if (t >= maxDist) return maxDist;
    const len = Math.hypot(dx, dy, dz);
    this.pos.x = ox + (dx / len) * t;
    this.pos.y = oy + (dy / len) * t;
    this.pos.z = oz + (dz / len) * t;
    const p = this.world.projectPoint(this.pos, false, queryFlags(mask), queryGroups(mask));
    if (!p) return maxDist;
    let nx = this.pos.x - p.point.x;
    let ny = this.pos.y - p.point.y;
    let nz = this.pos.z - p.point.z;
    const d = Math.hypot(nx, ny, nz);
    if (d < 1e-6) {
      // met at its very middle (it began inside): the way off is the way back
      nx = -dx / len;
      ny = -dy / len;
      nz = -dz / len;
    } else {
      const k = (p.isInside ? -1 : 1) / d;
      nx *= k;
      ny *= k;
      nz *= k;
    }
    out.x = nx;
    out.y = ny;
    out.z = nz;
    return t;
  }

  /** Call fn for the user value of every collider in `mask` that overlaps the sphere (terrain passes null; colliders added without a user pass undefined). */
  overlapSphere(x: number, y: number, z: number, radius: number, mask: number, fn: (user: unknown) => void): void {
    this.flush();
    this.pos.x = x;
    this.pos.y = y;
    this.pos.z = z;
    this.ball.radius = radius;
    this.overlapFn = fn;
    this.world.intersectionsWithShape(this.pos, IDENTITY, this.ball, this.overlapCb, queryFlags(mask), queryGroups(mask));
    this.overlapFn = null;
  }

  /**
   * True when an upright capsule (feet at y, `height` feet to crown) overlaps any collider in `mask`
   * (sensors skipped). The safe-ground checks ask this with a body a few cm slimmer than the player's,
   * so standing against a wall is not "inside" it.
   */
  overlapsCapsule(x: number, y: number, z: number, radius: number, height: number, mask: number): boolean {
    this.flush();
    const d = capsuleDims(radius, height);
    this.capsule.radius = radius;
    this.capsule.halfHeight = d.half;
    this.pos.x = x;
    this.pos.y = y + d.centre;
    this.pos.z = z;
    this.overlapHit = false;
    this.world.intersectionsWithShape(this.pos, IDENTITY, this.capsule, this.overlapAny, queryFlags(mask), queryGroups(mask));
    return this.overlapHit;
  }

  /**
   * The closed trimesh in `mask` that (x, y, z) is inside, if any (core/unstuck.ts insideMesh: per-mesh ray
   * parity; Rapier's overlap tests see only a trimesh's surface). A hollow room shell the rider walks inside
   * must be left out of `mask`.
   */
  insideMesh(x: number, y: number, z: number, mask: number): boolean {
    this.flush();
    // a point outside the bounds of every trimesh is inside none: the parity rays (and the garbage of their hits, a
    // great deal of the first load's, as the people's walks are laid) are cast only where a mesh might hold it
    this.pos.x = x;
    this.pos.y = y;
    this.pos.z = z;
    this.meshNear = false;
    this.world.collidersWithAabbIntersectingAabb(this.pos, POINT, this.meshAny);
    if (!this.meshNear) return false;
    return insideMesh(RAPIER, this.world, x, y, z, queryGroups(mask), (c) => !c.isSensor()) !== null;
  }

  /** True when a ball overlaps any collider in `mask` (a ball, unlike a capsule, sees a heightfield). */
  overlapsBall(x: number, y: number, z: number, radius: number, mask: number): boolean {
    this.flush();
    this.pos.x = x;
    this.pos.y = y;
    this.pos.z = z;
    this.ball.radius = radius;
    this.overlapHit = false;
    this.world.intersectionsWithShape(this.pos, IDENTITY, this.ball, this.overlapAny, queryFlags(mask), queryGroups(mask));
    return this.overlapHit;
  }

  /** The handles of the colliders in `mask` an upright capsule (feet at y) overlaps, and those a ball at its feet does. */
  embeddingOf(x: number, y: number, z: number, radius: number, height: number, mask: number): Set<number> {
    this.flush();
    const out = new Set<number>();
    const d = capsuleDims(radius, height);
    this.capsule.radius = radius;
    this.capsule.halfHeight = d.half;
    this.world.intersectionsWithShape({ x, y: y + d.centre, z }, IDENTITY, this.capsule, (c) => { out.add(c.handle); return true; }, queryFlags(mask), queryGroups(mask));
    overlapsInto(RAPIER, this.world, x, y + 0.25, z, 0.2, queryGroups(mask), out);
    return out;
  }

  /** Nothing in `mask` on the straight line a -> b but the colliders in `skip`. */
  lineClear(a: P3, b: P3, mask: number, skip: ReadonlySet<number>): boolean {
    this.flush();
    return lineClear(RAPIER, this.world, a, b, queryGroups(mask), skip);
  }

  /**
   * The solid world as the world stamp reads it: only colliders registered in SOLID_GROUPS. The
   * player's and the actors' capsules are body-less colliders too, so they are left out here by group.
   * `core`: leave out the colliders added with user FLORA too (trees and boulders, whose number the
   * graphics tier sets).
   */
  stampView(core = false): StampWorld {
    const world = this.world;
    const entries = this.entries;
    return {
      colliders: {
        forEach(f: (c: StampCollider) => void): void {
          world.colliders.forEach((c) => {
            const e = entries.get(c.handle);
            if (core && e?.ref.user === FLORA) return;
            if (e && e.group & SOLID_GROUPS && !(e.group & (GROUP.PLAYER | GROUP.ACTOR | GROUP.TRIGGER))) f(c as unknown as StampCollider);
          });
        },
      },
    };
  }

  /**
   * The world stamp of every solid built so far (docs/SAVES.md). Take it once the world is whole, before a save is applied.
   * `core`: the world without the tier-dependent flora (a graphics tier change leaves it alone).
   */
  stamp(fields?: StampField[], core = false): string {
    return worldStamp(this.stampView(core), { fields });
  }

  /** The terrain in tiles, each with its hash (docs/SAVES.md): a save keeps its place where the land round it is the same. */
  landTiles(): LandTiles | null {
    const h = this.heights;
    return h ? landTiles({ heights: h, m: this.n, minX: GRID_MIN, minZ: GRID_MIN, cell: this.cell }) : null;
  }

  /** Advance queries/broad-phase after moving kinematic things. Call once per frame after moving actors. */
  step(_dt: number): void {
    this.dirty = true;
    this.flush();
  }

  /** Counts for a debug overlay. */
  stats(): { colliders: number; bodies: number } {
    return { colliders: this.world.colliders.len(), bodies: this.world.bodies.len() };
  }
}

// ------------------------------------------------------------ actor

class Actor implements ActorCollider {
  user: unknown;
  private readonly ph: Physics;
  private readonly col: Collider;
  private readonly t = { x: 0, y: 0, z: 0 };
  private fx = 0;
  private fy = 0;
  private fz = 0;
  private centre: number;
  private alive = true;

  constructor(ph: Physics, radius: number, height: number, user: unknown) {
    this.ph = ph;
    this.user = user;
    const d = capsuleDims(radius, height);
    this.centre = d.centre;
    const desc = RAPIER.ColliderDesc.capsule(d.half, radius).setTranslation(0, d.centre, 0).setCollisionGroups(memberOf(GROUP.ACTOR));
    this.col = ph.world.createCollider(desc);
    ph.register(this.col, GROUP.ACTOR, this);
  }

  setPosition(x: number, y: number, z: number): void {
    if (!this.alive) return;
    this.fx = x;
    this.fy = y;
    this.fz = z;
    this.t.x = x;
    this.t.y = y + this.centre;
    this.t.z = z;
    this.col.setTranslation(this.t);
    this.ph.markDirty();
  }

  setSize(radius: number, height: number): void {
    if (!this.alive) return;
    const d = capsuleDims(radius, height);
    this.centre = d.centre;
    this.col.setRadius(radius);
    this.col.setHalfHeight(d.half);
    this.setPosition(this.fx, this.fy, this.fz);
  }

  setEnabled(on: boolean): void {
    if (!this.alive) return;
    this.col.setEnabled(on);
    this.ph.markDirty();
  }

  remove(): void {
    if (!this.alive) return;
    this.alive = false;
    this.ph.unregister(this.col);
  }
}

// ------------------------------------------------------------ character

const OFFSET = 0.02;
/** Tolerance before the terrain safety net counts the body as under ground. */
const UNDER_EPS = 0.05;

class Character implements CharacterBody {
  readonly position = new Vector3();
  grounded = false;
  readonly groundNormal = new Vector3(0, 1, 0);
  steep = false;
  lifts = 0;
  private readonly ph: Physics;
  private readonly col: Collider;
  private readonly ctrl: KinematicCharacterController;
  private readonly applied = new Vector3();
  private readonly desired = { x: 0, y: 0, z: 0 };
  private readonly computed = { x: 0, y: 0, z: 0 };
  private readonly t = { x: 0, y: 0, z: 0 };
  private radius: number;
  private height: number;
  private centre: number;
  private stepHeight = 0.35;
  private maxSlope = 0.9;
  private snap = 0.4;
  private mask: number = GROUP.TERRAIN | GROUP.STATIC | GROUP.TRUNK | GROUP.EDGE | GROUP.ACTOR | GROUP.DUNGEON;
  private alive = true;

  constructor(ph: Physics, o: CharacterOpts) {
    this.ph = ph;
    this.radius = o.radius;
    this.height = o.height;
    const d = capsuleDims(o.radius, o.height);
    this.centre = d.centre;
    const desc = RAPIER.ColliderDesc.capsule(d.half, o.radius).setTranslation(0, d.centre, 0).setCollisionGroups(memberOf(GROUP.PLAYER));
    this.col = ph.world.createCollider(desc);
    ph.register(this.col, GROUP.PLAYER, { user: this });
    this.ctrl = ph.world.createCharacterController(OFFSET);
    this.ctrl.setSlideEnabled(true);
    this.ctrl.setApplyImpulsesToDynamicBodies(false);
    this.setOptions(o);
  }

  setOptions(o: Partial<CharacterOpts>): void {
    if (o.stepHeight !== undefined) this.stepHeight = o.stepHeight;
    if (o.maxSlope !== undefined) this.maxSlope = o.maxSlope;
    if (o.snap !== undefined) this.snap = o.snap;
    if (o.radius !== undefined || o.height !== undefined) this.setSize(o.radius ?? this.radius, o.height ?? this.height);
    const c = this.ctrl;
    c.setMaxSlopeClimbAngle(this.maxSlope);
    c.setMinSlopeSlideAngle(this.maxSlope);
    if (this.stepHeight > 0) c.enableAutostep(this.stepHeight, Math.max(0.05, this.radius * 0.5), false);
    else c.disableAutostep();
    if (this.snap > 0) c.enableSnapToGround(this.snap);
    else c.disableSnapToGround();
  }

  private sync(): void {
    this.t.x = this.position.x;
    this.t.y = this.position.y + this.centre;
    this.t.z = this.position.z;
    this.col.setTranslation(this.t);
  }

  move(dx: number, dy: number, dz: number): Vector3 {
    const ph = this.ph;
    if (!this.alive) return this.applied.set(0, 0, 0);
    ph.flush();
    const p = this.position;
    const d = this.desired;
    d.x = dx;
    // Grounded on walkable ground, a downward push only makes Rapier slide the
    // body sideways down sideslopes; snap-to-ground keeps the feet down instead.
    // On ground steeper than maxSlope the push is kept so the body slides off.
    d.y = this.grounded && dy < 0 && this.groundNormal.y >= Math.cos(this.maxSlope) ? 0 : dy;
    d.z = dz;
    this.ctrl.computeColliderMovement(this.col, d, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, queryGroups(this.mask));
    const m = this.ctrl.computedMovement(this.computed);
    const x0 = p.x;
    const y0 = p.y;
    const z0 = p.z;
    p.x += m.x;
    p.y += m.y;
    p.z += m.z;
    this.grounded = this.ctrl.computedGrounded();

    // safety net: never end up under the heightfield while colliding with it
    if (this.mask & GROUP.TERRAIN && ph.inTerrain(p.x, p.z)) {
      const surf = ph.terrainHeightAt(p.x, p.z);
      if (p.y < surf - UNDER_EPS) {
        const zone = ph.terrainZone();
        const h = zone ? Math.max(surf, zone.heightAt(p.x, p.z)) : surf;
        p.y = h + OFFSET;
        this.grounded = true;
        this.lifts++;
      }
    }
    this.sync();
    this.applied.set(p.x - x0, p.y - y0, p.z - z0);

    // ground normal from a short ray under the feet. On a slope the capsule rests on its uphill side, and the
    // ground under its middle lies lower by up to its radius at 60 degrees: the ray reaches that far
    this.groundNormal.set(0, 1, 0);
    if (this.grounded) {
      const reach = 0.3 + this.snap + OFFSET + 0.1 + this.radius;
      const hit = ph.raycast(p.x, p.y + 0.3, p.z, 0, -1, 0, reach, this.mask);
      if (hit) this.groundNormal.set(hit.nx, hit.ny, hit.nz);
    }
    this.steep = this.grounded && this.groundNormal.y < Math.cos(this.maxSlope);
    return this.applied;
  }

  teleport(x: number, y: number, z: number): void {
    if (!this.alive) return;
    this.position.set(x, y, z);
    this.grounded = false;
    this.steep = false;
    this.groundNormal.set(0, 1, 0);
    this.sync();
    this.ph.markDirty();
  }

  setSize(radius: number, height: number): void {
    if (!this.alive) return;
    this.radius = radius;
    this.height = height;
    const d = capsuleDims(radius, height);
    this.centre = d.centre;
    this.col.setRadius(radius);
    this.col.setHalfHeight(d.half);
    if (this.stepHeight > 0) this.ctrl.enableAutostep(this.stepHeight, Math.max(0.05, radius * 0.5), false);
    this.sync();
    this.ph.markDirty();
  }

  setMask(mask: number): void {
    this.mask = mask & 0xffff & ~(GROUP.PLAYER | GROUP.TRIGGER);
  }

  get collides(): number {
    return this.mask;
  }

  remove(): void {
    if (!this.alive) return;
    this.alive = false;
    this.ph.world.removeCharacterController(this.ctrl);
    this.ph.unregister(this.col);
  }
}
