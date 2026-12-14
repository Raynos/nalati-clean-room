// The Forty's gold going back into its mound, as seen (order 8.5). Where the rider stands at the mound's foot the
// turf is opened on dark earth and the grave gold goes down out of his hand: three discs, two belt plaques, a neck
// ring and a cup. The earth takes them, a gold light wells up among the blades and dims, and the turf closes. A
// breath goes out from the mound and the grass lies down away from it in a widening ring. One rider of the Forty
// sits his pale horse on the mound, watching; his horse bows its head, he turns away down the far side and both
// thin out of the world. Nothing is made until the first hoard goes back, and nothing is drawn between times.

import * as THREE from 'three';
import type { Engine } from '../core/engine.ts';
import { Gait } from '../actors/gait.ts';
import { horseRig } from '../actors/horse-body.ts';
import { HorseHerd } from '../actors/horse-herd.ts';
import { Human } from '../actors/humanoid.ts';
import type { Figure } from '../actors/figure.ts';
import { HumanAnimator } from '../actors/animator.ts';
import { newAnim } from '../actors/quadruped.ts';
import { MeshBuilder, col, paintMaterial } from '../gfx/materials.ts';
import { P } from '../gfx/particles.ts';
import type { Fx } from '../gfx/fx.ts';
import type { Mound } from '../world/layout.ts';

/** What the view asks of the world: the ground, the particles, and the grass parted and laid over. */
export interface FortyWorld {
  ground(x: number, z: number): number;
  fx: Fx;
  /** grass parted round a point this frame (World.push) */
  push(x: number, y: number, z: number, r: number): void;
  /** grass laid over and left to stand again (World.press) */
  press(x: number, z: number, r: number, dx: number, dz: number, k: number): void;
}

/** The moment's clock, s: when each part of it begins and ends. */
const T = {
  fall: 0.55, // a piece's fall from the hand
  sink: [1.0, 3.1], // the earth takes them
  breath: [1.3, 2.9], // the ring goes out through the grass
  close: [3.0, 4.6], // the turf closes
  seen: [0.5, 1.3], // the rider of the Forty comes to be seen
  bow: [1.9, 2.9], // his horse bows its head
  turn: 3.1, // he turns away
  thin: [3.5, 5.9], // and thins out
  end: 6.1,
};
/** How far the breath's ring runs from the opened turf, m. */
const BREATH_R = 11;
/** The pale light the Forty's horse is drawn in (as the Host's are: meadow-view.ts). */
const SPIRIT = new THREE.Vector4(0.45, 0.8, 1.25, 0.72);
const PALE = { coat: 0xb9b6b0, points: 0x8a8c90, white: 0 };
/** No nearer the rider than this, m: on the mound's crown when the rider is at its foot. */
const STAND_OFF = 9;
/** He sits his horse this far to the side of the crown, m: a small mound's stele stands on the crown itself (props.ts). */
const BESIDE = 2.6;

const GOLD = 0xc8962c, GOLD_HI = 0xecc766, GOLD_LO = 0x8a6418;

/** One piece of the grave gold, lying flat at the origin (y up), about a hand across. */
function piece(kind: number): THREE.BufferGeometry {
  const b = new MeshBuilder();
  const glow: [number, number] = [0, 0.3];
  if (kind === 0) {
    // a sewn disc: a flat round with a raised rim and a boss
    b.push().add(new THREE.CylinderGeometry(0.07, 0.07, 0.008, 14, 1), col(GOLD), glow).pop();
    b.push().translate(0, 0.006, 0).rotate(Math.PI / 2, 0, 0).add(new THREE.TorusGeometry(0.064, 0.007, 4, 14), col(GOLD_HI), glow).pop();
    b.push().translate(0, 0.004, 0).scale(1, 0.45, 1).add(new THREE.SphereGeometry(0.026, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), col(GOLD_HI), glow).pop();
  } else if (kind === 1) {
    // a belt plaque: a long plate with a border and two bosses
    b.push().add(new THREE.BoxGeometry(0.13, 0.008, 0.075), col(GOLD), glow).pop();
    for (const s of [-1, 1]) {
      b.push().translate(0, 0.006, s * 0.031).add(new THREE.BoxGeometry(0.13, 0.008, 0.012), col(GOLD_HI), glow).pop();
      b.push().translate(s * 0.034, 0.004, 0).scale(1, 0.5, 1).add(new THREE.SphereGeometry(0.018, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2), col(GOLD_HI), glow).pop();
    }
  } else if (kind === 2) {
    // a neck ring: open at the throat, a knob on each end
    b.push().rotate(Math.PI / 2, 0, 0).add(new THREE.TorusGeometry(0.1, 0.011, 5, 16, Math.PI * 1.78), col(GOLD), glow).pop();
    for (const a of [0, Math.PI * 1.78]) b.push().translate(Math.cos(a) * 0.1, 0, -Math.sin(a) * 0.1).add(new THREE.IcosahedronGeometry(0.019, 0), col(GOLD_HI), glow).pop();
  } else {
    // a small cup, on its side
    b.push().rotate(0, 0, Math.PI / 2).translate(0, 0, 0).add(new THREE.CylinderGeometry(0.055, 0.034, 0.075, 10, 1, true), col(GOLD), glow).pop();
    b.push().rotate(0, 0, Math.PI / 2).translate(0, -0.0375, 0).add(new THREE.CylinderGeometry(0.034, 0.034, 0.006, 10, 1), col(GOLD_LO), glow).pop();
  }
  return b.build().toNonIndexed();
}

/** The pieces in the order they leave the hand, and where each comes to lie on the opened earth (m, and a turn). */
const PIECES: { kind: number; x: number; z: number; yaw: number; size: number }[] = [
  { kind: 0, x: -0.16, z: 0.1, yaw: 0.3, size: 1.1 },
  { kind: 1, x: 0.14, z: -0.14, yaw: 1.9, size: 1 },
  { kind: 2, x: 0.02, z: 0.02, yaw: 4.1, size: 1 },
  { kind: 0, x: 0.2, z: 0.15, yaw: 2.2, size: 0.85 },
  { kind: 3, x: -0.2, z: -0.16, yaw: 5.2, size: 1 },
  { kind: 1, x: -0.02, z: 0.26, yaw: 0.8, size: 0.9 },
  { kind: 0, x: -0.04, z: -0.27, yaw: 3.3, size: 0.95 },
];

/** The opened turf: a ragged round of dark earth, a little hollow, with the cut sods' clods on its rim. */
function earth(): THREE.BufferGeometry {
  const b = new MeshBuilder();
  const N = 14;
  const rim: THREE.Vector3[] = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const r = 0.5 + Math.sin(i * 2.4) * 0.07 + Math.sin(i * 5.3 + 1) * 0.05;
    rim.push(new THREE.Vector3(Math.cos(a) * r, 0.045, Math.sin(a) * r));
  }
  const g = new THREE.BufferGeometry();
  const v: number[] = [];
  for (let i = 0; i < N; i++) {
    const p = rim[i], q = rim[(i + 1) % N];
    // the floor inside (a finger lower at the middle), and a lip falling away outside under the grass
    v.push(0, 0.02, 0, q.x, q.y, q.z, p.x, p.y, p.z);
    v.push(p.x, p.y, p.z, q.x, q.y, q.z, q.x * 1.3, -0.06, q.z * 1.3, p.x, p.y, p.z, q.x * 1.3, -0.06, q.z * 1.3, p.x * 1.3, -0.06, p.z * 1.3);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  b.add(g, (p, _n, out) => {
    const d = Math.hypot(p.x, p.z);
    out.set(d < 0.3 ? 0x211a14 : 0x2e241b).multiplyScalar(0.85 + 0.3 * Math.abs(Math.sin(p.x * 31 + p.z * 17)));
  });
  for (let i = 0; i < 9; i++) {
    const a = i * 0.71 + 0.3, r = 0.44 + (i % 3) * 0.05, s = 0.035 + (i % 4) * 0.012;
    b.push().translate(Math.cos(a) * r, 0.035, Math.sin(a) * r).rotate(i, i * 2, 0).scale(1.3, 0.7, 1).add(new THREE.IcosahedronGeometry(s, 0), col(i % 2 ? 0x382c20 : 0x2a2018)).pop();
  }
  return b.build();
}

const smooth = (a: number, b: number, t: number): number => {
  const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

const _v = new THREE.Vector3();
const _n = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _up = new THREE.Vector3(0, 1, 0);

export class FortyView {
  readonly group = new THREE.Group();
  private readonly engine: Engine;
  private readonly w: FortyWorld;
  private made = false;
  /** the moment's clock; under 0 between times */
  private t = -1;
  // the gold: every piece's corners in one mesh, laid out each frame where the piece is
  private gold!: THREE.Mesh;
  private temps: { pos: Float32Array; nrm: Float32Array; at: number }[] = [];
  private goldPos!: THREE.BufferAttribute;
  private goldNrm!: THREE.BufferAttribute;
  private soil!: THREE.Mesh;
  // the rider of the Forty
  private pale!: HorseHerd;
  private stride!: Gait;
  private readonly anim = newAnim();
  private human!: Human;
  private ha!: HumanAnimator;
  private figure: Figure | null = null;
  /** the opened turf, the hand the gold leaves, and the mound */
  private readonly at = new THREE.Vector3();
  private readonly hand = new THREE.Vector3();
  private readonly tilt = new THREE.Quaternion();
  private readonly ghost = { x: 0, z: 0, yaw: 0, speed: 0 };
  private ringT = 0;
  private moteT = 0;
  private landed = 0;

  constructor(engine: Engine, world: FortyWorld) {
    this.engine = engine;
    this.w = world;
    this.group.visible = false;
  }

  private make(): void {
    this.made = true;
    const parts = PIECES.map((p) => piece(p.kind));
    let n = 0;
    for (const g of parts) {
      const a = (name: string): Float32Array => (g.getAttribute(name).array as Float32Array).slice();
      this.temps.push({ pos: a('position'), nrm: a('normal'), at: n });
      n += g.getAttribute('position').count;
    }
    const merge = (name: string, size: number): Float32Array => {
      const out = new Float32Array(n * size);
      let o = 0;
      for (const g of parts) {
        out.set(g.getAttribute(name).array as Float32Array, o);
        o += g.getAttribute('position').count * size;
      }
      return out;
    };
    const geo = new THREE.BufferGeometry();
    this.goldPos = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.goldNrm = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', this.goldPos);
    geo.setAttribute('normal', this.goldNrm);
    geo.setAttribute('aColor', new THREE.BufferAttribute(merge('aColor', 3), 3));
    geo.setAttribute('aData', new THREE.BufferAttribute(merge('aData', 2), 2));
    for (const g of parts) g.dispose();
    this.gold = new THREE.Mesh(geo, paintMaterial({ wrap: 0.35, sheen: 0.5, gloss: 0.85, brush: 0.04, emissive: 1.5 }));
    this.gold.frustumCulled = false;
    this.soil = new THREE.Mesh(earth(), paintMaterial({ wrap: 0.3, sheen: 0.02, brush: 0.3, brushScale: 7 }));
    this.pale = new HorseHerd(1, this.engine, { tack: true, spirit: SPIRIT });
    this.pale.setCoat(0, PALE, 0.4);
    this.stride = new Gait(horseRig(), { plant: false, phase: 0.2 });
    this.human = new Human('ghost_pale', this.engine);
    this.ha = new HumanAnimator(this.human, 3);
    this.human.root.visible = false;
    this.group.add(this.soil, this.gold, this.pale.mesh, this.human.root);
    // (his built body: the wight's in the Host's cloth, as the ghost riders wear it, actorviews.ts BUILT_BODY)
    const h = this.human;
    void import('../actors/figure.ts')
      .then(({ dress }) => dress(h, 'wight', this.engine, this.group, { seed: 7, look: 'ghost_pale', glow: h.look.eyes, spirit: h.look.skin, alive: () => this.human === h }))
      .then((f) => (this.figure = f));
  }

  /** A hoard's gold goes back into mound `m`, the rider at `r` (in the saddle or on his feet). */
  begin(m: Mound, r: { x: number; z: number; mounted?: boolean }): void {
    if (!this.made) this.make();
    const w = this.w;
    let ux = m.x - r.x, uz = m.z - r.z;
    const d = Math.hypot(ux, uz);
    if (d < 0.5) { ux = 0; uz = 1; } else { ux /= d; uz /= d; }
    // the turf is opened a stride and a half in front of him, toward the mound's heart
    const ax = r.x + ux * 1.9, az = r.z + uz * 1.9;
    this.at.set(ax, w.ground(ax, az), az);
    // (it lies as the ground lies)
    _n.set(w.ground(ax - 0.5, az) - w.ground(ax + 0.5, az), 1, w.ground(ax, az - 0.5) - w.ground(ax, az + 0.5)).normalize();
    this.tilt.setFromUnitVectors(_up, _n);
    this.hand.set(r.x + ux * 0.75, w.ground(r.x, r.z) + (r.mounted ? 1.55 : 1.0), r.z + uz * 0.75);
    // the rider of the Forty: on the crown, or as far again beyond it when the rider stands on the mound himself
    const g = this.ghost, off = Math.max(d, STAND_OFF);
    // (to the side he will turn away by, so he never rides through the stone)
    g.x = r.x + ux * off - uz * BESIDE;
    g.z = r.z + uz * off + ux * BESIDE;
    g.yaw = Math.atan2(-ux, -uz);
    g.speed = 0;
    this.pale.setCoat(0, PALE, 0.4);
    this.t = 0;
    this.ringT = 0;
    this.moteT = 0;
    this.landed = 0;
    this.group.visible = true;
  }

  update(dt: number): void {
    if (this.t < 0) return;
    const t = (this.t += dt);
    if (t > T.end) {
      this.t = -1;
      this.group.visible = false;
      this.human.root.visible = false;
      if (this.figure) this.figure.root.visible = false;
      return;
    }
    this.layGold(t);
    this.turf(t, dt);
    this.breath(t, dt);
    this.rider(t, dt);
  }

  /** Each piece from the hand to the earth, then down into it. */
  private layGold(t: number): void {
    const p = this.goldPos.array as Float32Array, nn = this.goldNrm.array as Float32Array, fx = this.w.fx;
    const sink = smooth(T.sink[0], T.sink[1], t);
    for (let i = 0; i < PIECES.length; i++) {
      const d = PIECES[i], tm = this.temps[i];
      const t0 = i * 0.075;
      const k = Math.min(1, Math.max(0, (t - t0) / T.fall));
      // where it comes to lie, in the earth's own lie
      _v.set(d.x, 0.02, d.z).applyQuaternion(this.tilt).add(this.at);
      const lx = _v.x, ly = _v.y, lz = _v.z;
      const x = this.hand.x + (lx - this.hand.x) * k, z = this.hand.z + (lz - this.hand.z) * k;
      // (it leaves the hand with a little lift and falls; in the earth it goes down a hand and a half, the last piece last)
      const y = this.hand.y + (ly - this.hand.y) * k * k + 0.22 * k * (1 - k) - smooth(i * 0.04, 0.72 + i * 0.04, sink) * 0.2;
      const tum = (1 - k) * (1 - k);
      _e.set(tum * (5 + i * 1.3), d.yaw + tum * 3, tum * (4 - i * 0.7));
      _q.setFromEuler(_e).premultiply(this.tilt);
      const s = k <= 0 ? 0 : d.size;
      let o = tm.at * 3;
      for (let j = 0; j < tm.pos.length; j += 3, o += 3) {
        _v.set(tm.pos[j] * s, tm.pos[j + 1] * s, tm.pos[j + 2] * s).applyQuaternion(_q);
        p[o] = _v.x + x; p[o + 1] = _v.y + y; p[o + 2] = _v.z + z;
        _n.set(tm.nrm[j], tm.nrm[j + 1], tm.nrm[j + 2]).applyQuaternion(_q);
        nn[o] = _n.x; nn[o + 1] = _n.y; nn[o + 2] = _n.z;
      }
      // it rings on the others as it lands: a glint
      if (k >= 1 && this.landed <= i) {
        this.landed = i + 1;
        fx.particles.emit(P.glow, lx, ly + 0.05, lz, 0, 0.2, 0, 0.22, 0.05, 0.16, 1.7, 1.25, 0.45);
        for (let j = 0; j < 3; j++) fx.particles.emit(P.streak, lx, ly + 0.04, lz, Math.sin(i * 3 + j * 2.1) * 1.3, 1.1 + j * 0.5, Math.cos(i * 3 + j * 2.1) * 1.3, 0.28, 0.035, 0.008, 1.8, 1.3, 0.4, 9, 2);
      }
    }
    this.goldPos.needsUpdate = true;
    this.goldNrm.needsUpdate = true;
    // their own light dims as the earth takes them
    (this.gold.material as THREE.ShaderMaterial).uniforms.uEmissive.value = 1.5 * (1 - sink * 0.8);
    this.gold.visible = sink < 1;
  }

  /** The opened earth, the grass parted round it, the gold light welling up, and the turf closing. */
  private turf(t: number, dt: number): void {
    const open = smooth(0, 0.28, t) * (1 - smooth(T.close[0], T.close[1], t));
    this.soil.visible = open > 0.01;
    this.soil.position.copy(this.at);
    this.soil.quaternion.copy(this.tilt);
    this.soil.scale.set(open, Math.min(1, open * 1.5), open);
    if (open > 0.02) this.w.push(this.at.x, this.at.y, this.at.z, 0.35 + 1.0 * open);
    // the light of the gold going down: warm motes among the blades, most as it sinks, none once the turf is shut
    const well = smooth(T.sink[0] - 0.2, T.sink[0] + 0.5, t) * (1 - smooth(T.sink[1] - 0.3, T.close[1] - 0.4, t));
    this.moteT -= dt;
    if (well > 0.02 && this.moteT <= 0) {
      this.moteT = 0.05;
      const p = this.w.fx.particles, a = t * 37.7, r = 0.1 + ((t * 13.3) % 1) * 0.42;
      const x = this.at.x + Math.cos(a) * r, z = this.at.z + Math.sin(a) * r;
      p.emit(P.glow, x, this.at.y + 0.05, z, Math.cos(a * 1.7) * 0.12, 0.35 + ((t * 7.1) % 1) * 0.5, Math.sin(a * 1.3) * 0.12, 1.1 + ((t * 3.3) % 1) * 0.7, 0.03, 0.006, 1.7 * well, 1.2 * well, 0.38 * well, -0.25, 0.9);
      // and a low warm bloom on the ground itself, seen through the grass
      if (((t * 20) | 0) % 4 === 0) p.emit(P.glow, this.at.x, this.at.y + 0.12, this.at.z, 0, 0.05, 0, 0.5, 0.5, 0.66, 0.38 * well, 0.25 * well, 0.07 * well);
    }
  }

  /** A breath out of the mound: the grass lies down away from the opened turf in a ring that widens, and chaff goes with it. */
  private breath(t: number, dt: number): void {
    if (t < T.breath[0] || t > T.breath[1]) return;
    this.ringT -= dt;
    if (this.ringT > 0) return;
    this.ringT = 0.07;
    const k = (t - T.breath[0]) / (T.breath[1] - T.breath[0]);
    // (it runs fast at first and spends itself)
    const r = 1.2 + (BREATH_R - 1.2) * (1 - (1 - k) * (1 - k));
    const hard = 0.62 * (1 - k * 0.75);
    const n = Math.max(8, Math.round(r * 2.6));
    const fx = this.w.fx;
    for (let i = 0; i < n; i++) {
      const a = ((i + (k * 17) % 1) / n) * Math.PI * 2;
      const dx = Math.cos(a), dz = Math.sin(a);
      const x = this.at.x + dx * r, z = this.at.z + dz * r;
      this.w.press(x, z, 0.85, dx, dz, hard);
      // seed heads and chaff lifted on it, one place in three
      if (i % 3 === ((k * 9) | 0) % 3) {
        const y = this.w.ground(x, z);
        fx.particles.emit(P.shard, x, y + 0.4 + (i % 4) * 0.08, z, dx * (5.5 - k * 3) + dz * 0.6, 0.6 + (i % 3) * 0.6, dz * (5.5 - k * 3) - dx * 0.6, 0.9 + (i % 4) * 0.15, 0.032, 0.02, 0.86, 0.8, 0.52, 2.0, 1.5);
      }
    }
  }

  /** The rider of the Forty on his horse: seen, the bow, the turn away, gone. */
  private rider(t: number, dt: number): void {
    const g = this.ghost, w = this.w;
    const going = t > T.turn;
    if (going) {
      // he turns his horse away by the left and walks it down the far side
      const k = smooth(T.turn, T.turn + 1.7, t);
      g.yaw += dt * 2.5 * (1 - k);
      g.speed = 0.5 + 1.2 * k;
      g.x += Math.sin(g.yaw) * g.speed * dt;
      g.z += Math.cos(g.yaw) * g.speed * dt;
    }
    const y = w.ground(g.x, g.z);
    const fx = Math.sin(g.yaw), fz = Math.cos(g.yaw);
    const pitch = Math.atan2(w.ground(g.x + fx, g.z + fz) - w.ground(g.x - fx, g.z - fz), 2) * 0.6;
    // (the gait model steps his horse and hands the body its pose, as every drawn horse's: tests/gait-clock.test.ts)
    const gait = this.stride;
    gait.step({ dt, x: g.x, y, z: g.z, yaw: g.yaw, speed: g.speed, dist: g.speed * dt, turn: 0, scale: 1.04 });
    const an = this.anim;
    an.phase = gait.ridePhase;
    an.gait = gait.number;
    an.turn = going ? 0.5 * (1 - smooth(T.turn, T.turn + 1.7, t)) : 0;
    // head up and watching; then the bow; then carried as he goes
    const bow = smooth(T.bow[0], T.bow[0] + 0.45, t) * (1 - smooth(T.bow[1] - 0.35, T.bow[1], t));
    an.head = 0.38 - bow * 0.6;
    an.rear = 0;
    const seen = smooth(T.seen[0], T.seen[1], t), thin = 1 - smooth(T.thin[0], T.thin[1], t);
    this.pale.place(0, g.x, y, g.z, g.yaw, 1.04, pitch);
    this.pale.setStride(0, gait, an, g.speed);
    this.pale.setShare(0, Math.min(seen, thin ** 1.4));
    this.pale.count = seen > 0.01 && thin > 0.01 ? 1 : 0;
    this.pale.commit();
    // the man on him, in the saddle
    const h = this.human;
    const shown = seen > 0.01 && thin > 0.01;
    h.root.visible = shown;
    this.pale.seat(0, h.root.position, h.root.quaternion);
    const s = this.ha.s;
    s.ride = 1;
    s.rideGait = an.gait;
    s.ridePhase = an.phase;
    s.speed = 0;
    s.lean = 0;
    this.ha.update(dt);
    // (the man goes a little before the horse does, as the Host's do: actorviews.ts)
    h.setOpacity(0.62 * seen * (1 - smooth(T.thin[0] - 0.2, T.thin[1] - 0.7, t)));
    if (this.figure) {
      this.figure.root.visible = shown;
      h.mesh.visible = false;
      if (shown) this.figure.pose({ dt });
    } else h.mesh.visible = t > 1.5;
    // what he was goes up as mist while he thins
    if (shown && t > T.thin[0] && ((t * 30) | 0) % 3 === 0) {
      const p = w.fx.particles, a = t * 23.1;
      p.emit(P.glow, g.x + Math.cos(a) * 0.5, y + 0.6 + ((t * 5.7) % 1) * 1.6, g.z + Math.sin(a) * 0.5, Math.cos(a * 1.9) * 0.3, 0.7 + ((t * 3.1) % 1) * 0.9, Math.sin(a * 1.9) * 0.3, 0.8, 0.12, 0.4, 0.16 * thin, 0.27 * thin, 0.4 * thin, 0, 1.2);
    }
  }
}
