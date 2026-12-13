// The move up as seen (order 6.6, pass 1): Marat's flock as sheep that walk, each load of the camp on a pack horse of
// the string (the roof felts rolled either side of the saddle, the folded lattice across the top), and the two riders
// of the camp mounted. It reads MoveUp each frame (sheep[i].a, loadAt(k), riders[k]). The sheep are one simple body
// drawn many times, not the flocks' built ewes; camels wait on order 5.13a.

import * as THREE from 'three';
import type { Engine } from '../core/engine.ts';
import { MeshBuilder, col, paintMaterial } from '../gfx/materials.ts';
import { Gait } from '../actors/gait.ts';
import { horseRig } from '../actors/horse-body.ts';
import { HorseHerd } from '../actors/horse-herd.ts';
import { Human } from '../actors/humanoid.ts';
import type { Figure } from '../actors/figure.ts';
import { HumanAnimator } from '../actors/animator.ts';
import { HORSE_COATS, newAnim } from '../actors/quadruped.ts';
import type { MoveUp } from '../game/move-up.ts';

/** A fat-tailed ewe of the steppe, 0.7 m at the back: pale wool, a dark face and legs. z is the way she walks. */
function sheepGeometry(): THREE.BufferGeometry {
  const b = new MeshBuilder();
  const wool = (p: THREE.Vector3, _n: THREE.Vector3, out: THREE.Color): void => {
    const k = Math.sin(p.x * 19 + p.y * 13) * Math.sin(p.z * 17 + p.y * 7);
    out.set(0xe4dac4).multiplyScalar(0.84 + 0.12 * k).multiplyScalar(0.7 + 0.3 * Math.min(1, Math.max(0, (p.y - 0.3) / 0.25)));
  };
  const g = new THREE.SphereGeometry(1, 14, 10);
  const P = g.getAttribute('position');
  // (the fleece is lumpy)
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), d = 1 + 0.07 * Math.sin(x * 9 + y * 7) * Math.sin(z * 8 + y * 5);
    P.setXYZ(i, x * d, y * d, z * d);
  }
  g.computeVertexNormals();
  b.push().translate(0, 0.5, 0).scale(0.27, 0.25, 0.44).add(g, wool).pop();
  const dark = col(0x3a3028), face = col(0x4a3c30);
  b.push().translate(0, 0.6, 0.42).rotate(-0.5, 0, 0).scale(0.1, 0.1, 0.17).add(new THREE.SphereGeometry(1, 9, 7), wool).pop();
  b.push().translate(0, 0.62, 0.56).rotate(0.35, 0, 0).scale(0.075, 0.085, 0.13).add(new THREE.SphereGeometry(1, 9, 7), face).pop();
  for (const s of [-1, 1]) {
    b.push().translate(s * 0.1, 0.66, 0.5).rotate(0, 0, s * 0.9).scale(0.022, 0.07, 0.04).add(new THREE.SphereGeometry(1, 6, 5), face).pop();
    for (const z of [0.26, -0.27]) b.push().translate(s * 0.13, 0.17, z).add(new THREE.CylinderGeometry(0.036, 0.028, 0.36, 6), dark).pop();
  }
  b.push().translate(0, 0.5, -0.43).scale(0.13, 0.11, 0.09).add(new THREE.SphereGeometry(1, 8, 6), wool).pop();
  return b.build();
}

/** A load on a pack saddle, about its horse's seat (y up, z the way he goes): felts rolled either side, the lattice on top, roped. */
function loadGeometry(): THREE.BufferGeometry {
  const b = new MeshBuilder();
  const felt = col(0xd6ccb4), feltD = col(0xbdb39a), lattice = col(0x7a3a26), rope = col(0x5a4630), red = col(0x8e2a22);
  for (const s of [-1, 1]) {
    b.push().translate(s * 0.42, -0.12, -0.05).rotate(Math.PI / 2, 0, 0).add(new THREE.CylinderGeometry(0.21, 0.21, 1.05, 10), s > 0 ? felt : feltD).pop();
    b.push().translate(s * 0.42, -0.12, -0.05).rotate(Math.PI / 2, 0, 0).add(new THREE.CylinderGeometry(0.215, 0.215, 0.08, 10), red).pop();
  }
  // the folded lattice across the top, its laths showing at the ends
  b.push().translate(0, 0.2, -0.05).scale(0.62, 0.2, 1.3).add(new THREE.BoxGeometry(1, 1, 1), lattice).pop();
  for (let i = 0; i < 5; i++) b.push().translate(-0.24 + i * 0.12, 0.2, -0.05).scale(0.025, 0.215, 1.36).add(new THREE.BoxGeometry(1, 1, 1), col(0x5a2a1c)).pop();
  // a rolled felt on top of it, and the ropes over all
  b.push().translate(0, 0.44, -0.1).rotate(0, 0, Math.PI / 2).add(new THREE.CylinderGeometry(0.16, 0.16, 0.9, 9), felt).pop();
  for (const z of [-0.38, 0.28]) b.push().translate(0, 0.08, z).rotate(Math.PI / 2, 0, 0).scale(1.08, 1, 1).add(new THREE.TorusGeometry(0.6, 0.016, 4, 16), rope).pop();
  return b.build();
}

interface Walker { x: number; z: number; yaw: number; speed: number; seen: boolean }
interface Rider { human: Human; anim: HumanAnimator; figure: Figure | null }

/** The riders of the camp: the racer's built body in two of its coats. */
const RIDER_CLOTH = ['rider_teal', 'rider_rust'];

export class MoveUpView {
  readonly group = new THREE.Group();
  private readonly sheep: THREE.InstancedMesh;
  private readonly loads: THREE.InstancedMesh;
  private readonly pack: HorseHerd;
  private readonly mounts: HorseHerd;
  private readonly strides: Gait[] = [];
  private readonly anim = newAnim();
  private readonly walkers: Walker[] = [];
  private readonly riders: Rider[] = [];
  private readonly engine: Engine | null;
  private readonly heightAt: (x: number, z: number) => number;
  private readonly m4 = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly e = new THREE.Euler();
  private readonly p = new THREE.Vector3();
  private readonly s = new THREE.Vector3(1, 1, 1);
  private readonly nSheep: number;
  private readonly nLoads: number;
  private last = 0;
  private walk = 0;
  private coated = false;

  constructor(heightAt: (x: number, z: number) => number, engine: Engine | null = null, sheep = 14, loads = 5) {
    this.heightAt = heightAt;
    this.engine = engine;
    this.nSheep = sheep;
    this.nLoads = loads;
    const mat = paintMaterial({ wrap: 0.5, brush: 0.2, brushScale: 3 });
    this.sheep = new THREE.InstancedMesh(sheepGeometry(), mat, sheep);
    this.loads = new THREE.InstancedMesh(loadGeometry(), mat, loads);
    this.sheep.frustumCulled = this.loads.frustumCulled = false;
    this.pack = new HorseHerd(loads, engine, { tack: true });
    this.mounts = new HorseHerd(2, engine, { tack: true });
    this.group.add(this.sheep, this.loads, this.pack.mesh, this.mounts.mesh);
    for (let i = 0; i < loads + 2; i++) {
      this.strides.push(new Gait(horseRig(), { plant: false, phase: (i * 0.618) % 1 }));
      this.walkers.push({ x: 0, z: 0, yaw: 0, speed: 0, seen: false });
    }
    this.group.visible = false;
  }

  /** A rider of the camp, made when the move first shows him: V1's figure until his built body is read. */
  private rider(i: number): Rider | null {
    if (this.riders[i] || !this.engine) return this.riders[i] ?? null;
    const human = new Human('herder', this.engine);
    const r: Rider = (this.riders[i] = { human, anim: new HumanAnimator(human), figure: null });
    this.group.add(human.root);
    void import('../actors/figure.ts').then(({ dress }) => dress(human, 'racer', this.engine, this.group, { seed: 60 + i, look: RIDER_CLOTH[i % 2], alive: () => this.riders[i] === r })).then((f) => (r.figure = f));
    return r;
  }

  /** A horse of the string or of a rider stepped to where he is now: his way and pace are read from how he moved. */
  private horse(herd: HorseHerd, slot: number, k: number, x: number, z: number, dt: number, yaw?: number): void {
    const w = this.walkers[k];
    const dx = x - w.x, dz = z - w.z, d = Math.hypot(dx, dz);
    if (w.seen && d > 1e-3 && d < 5) {
      w.speed += (d / dt - w.speed) * Math.min(1, dt * 4);
      if (yaw === undefined) {
        const want = Math.atan2(dx, dz);
        w.yaw += Math.atan2(Math.sin(want - w.yaw), Math.cos(want - w.yaw)) * Math.min(1, dt * 5);
      }
    } else if (d <= 1e-3) w.speed += (0 - w.speed) * Math.min(1, dt * 4);
    if (yaw !== undefined) w.yaw = yaw;
    w.x = x;
    w.z = z;
    w.seen = true;
    const y = this.heightAt(x, z);
    const s = this.strides[k];
    s.step({ dt, x, y, z, yaw: w.yaw, speed: w.speed, dist: w.speed * dt, turn: 0, scale: 1 });
    const an = this.anim;
    an.phase = s.ridePhase;
    an.gait = s.number;
    an.turn = 0;
    an.head = w.speed < 0.5 ? -0.3 : 0.25;
    an.rear = 0;
    herd.place(slot, x, y, z, w.yaw, 0.97);
    herd.setStride(slot, s, an, w.speed);
  }

  update(m: MoveUp | null): void {
    this.group.visible = !!m && !m.done;
    if (!m || m.done) return;
    const now = performance.now() / 1000;
    const dt = Math.min(0.05, Math.max(0.001, now - (this.last || now - 0.016)));
    this.last = now;
    if (!this.coated) {
      this.coated = true;
      for (let i = 0; i < this.nLoads; i++) this.pack.setCoat(i, HORSE_COATS[[0, 4, 2, 7, 1][i % 5]], (i * 0.31) % 1);
      for (let i = 0; i < 2; i++) this.mounts.setCoat(i, HORSE_COATS[[1, 6][i]], 0.4 + i * 0.3);
    }
    // the flock: each ewe on the ground under her, nodding as she walks
    this.walk += dt;
    m.sheep.forEach((s, i) => {
      if (i >= this.nSheep) return;
      const a = s.a, sp = Math.min(1, Math.abs(a.speed) / 1.2);
      const ph = this.walk * (5 + sp * 4) + i * 1.7;
      this.e.set(Math.sin(ph) * 0.035 * sp, a.yaw, Math.sin(ph * 0.5) * 0.03 * sp, 'YXZ');
      this.q.setFromEuler(this.e);
      this.p.set(a.x, this.heightAt(a.x, a.z) + Math.abs(Math.sin(ph)) * 0.018 * sp, a.z);
      this.s.setScalar(s.state !== 'lost' ? 0.92 + ((i * 37) % 10) * 0.016 : 0);
      this.sheep.setMatrixAt(i, this.m4.compose(this.p, this.q, this.s));
    });
    this.sheep.instanceMatrix.needsUpdate = true;
    // the string: a pack horse under each load, the load on his back where a rider would sit
    const nl = Math.min(this.nLoads, m.loads.length);
    for (let k = 0; k < nl; k++) {
      const a = m.loadAt(k), b = m.loadAt(k - 0.3);
      this.horse(this.pack, k, k, a.x, a.z, dt, Math.atan2(b.x - a.x, b.z - a.z));
    }
    this.pack.count = nl;
    this.pack.commit();
    this.s.setScalar(1);
    for (let k = 0; k < this.nLoads; k++) {
      if (k < nl) {
        this.pack.seat(k, this.p, this.q);
        this.m4.compose(this.p, this.q, this.s);
      } else this.m4.makeScale(0, 0, 0);
      this.loads.setMatrixAt(k, this.m4);
    }
    this.loads.instanceMatrix.needsUpdate = true;
    // the two riders of the camp, mounted
    const nr = Math.min(2, m.riders.length);
    for (let k = 0; k < nr; k++) {
      this.horse(this.mounts, k, this.nLoads + k, m.riders[k].x, m.riders[k].z, dt);
      const r = this.rider(k);
      if (!r) continue;
      r.human.root.visible = true;
      this.mounts.seat(k, r.human.root.position, r.human.root.quaternion);
      const st = r.anim.s;
      st.ride = 1;
      st.rideGait = this.anim.gait;
      st.ridePhase = this.anim.phase;
      st.speed = 0;
      st.lean = 0;
      r.anim.update(dt);
      // the phone's budget: past 25 m he is V1's figure, not his built body (as the stolen mares' raiders; the load lane)
      const cam = this.engine?.camera.position;
      const built = this.engine?.quality.tier !== 'phone' || !cam || Math.hypot(m.riders[k].x - cam.x, m.riders[k].z - cam.z) < 25;
      if (r.figure) {
        r.figure.root.visible = built;
        r.human.mesh.visible = !built;
        if (built) r.figure.pose({ dt });
      }
    }
    this.mounts.count = nr;
    this.mounts.commit();
  }
}
