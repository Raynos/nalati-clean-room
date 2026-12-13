// First-person view model: what the rider sees of their own hands when a
// ranged weapon is up. A horn bow that flexes as it is drawn, the string, the
// nocked arrow, the bow hand and the draw hand; or a javelin over the shoulder.
//
// Built in lens space (x right, y up, -z forward) and pinned to the camera
// every frame. Its screen size does not change with the zoom, and its depth
// is squeezed toward the lens so grass and walls never cut through it.

import * as THREE from 'three';
import { MeshBuilder, col, paintMaterial } from '../gfx/materials.ts';
import { arrowGeometry, gearLook, type GearLook } from './gear.ts';
import { clamp, damp, lerp } from '../core/math.ts';

type V3 = THREE.Vector3;
const V = (x: number, y: number, z: number): V3 => new THREE.Vector3(x, y, z);

/** Sweep an elliptical section along a path. `side` fixes the section's x axis. */
function sweep(b: MeshBuilder, pts: V3[], rx: number[], ry: number[], side: V3, colours: THREE.Color[], sides = 8, caps = true, em = 0): void {
  const n = pts.length;
  const base = b.count;
  const t = new THREE.Vector3();
  const X = new THREE.Vector3();
  const Y = new THREE.Vector3();
  const nrm = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    t.subVectors(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize();
    X.copy(side).addScaledVector(t, -side.dot(t)).normalize();
    Y.crossVectors(t, X);
    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const p = pts[i];
      nrm.set(0, 0, 0).addScaledVector(X, c / Math.max(1e-4, rx[i])).addScaledVector(Y, s / Math.max(1e-4, ry[i])).normalize();
      b.vert(p.x + X.x * c * rx[i] + Y.x * s * ry[i], p.y + X.y * c * rx[i] + Y.y * s * ry[i], p.z + X.z * c * rx[i] + Y.z * s * ry[i], nrm.x, nrm.y, nrm.z, colours[i], 0, em);
    }
  }
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < sides; j++) {
      const j1 = (j + 1) % sides;
      const a = base + i * sides + j;
      const bb = base + i * sides + j1;
      const c = base + (i + 1) * sides + j;
      const d = base + (i + 1) * sides + j1;
      b.tri(a, bb, c);
      b.tri(bb, d, c);
    }
  }
  if (caps) {
    t.subVectors(pts[1], pts[0]).normalize();
    const c0 = b.vert(pts[0].x, pts[0].y, pts[0].z, -t.x, -t.y, -t.z, colours[0], 0, em);
    for (let j = 0; j < sides; j++) b.tri(c0, base + ((j + 1) % sides), base + j);
    t.subVectors(pts[n - 1], pts[n - 2]).normalize();
    const c1 = b.vert(pts[n - 1].x, pts[n - 1].y, pts[n - 1].z, t.x, t.y, t.z, colours[n - 1], 0, em);
    const o = base + (n - 1) * sides;
    for (let j = 0; j < sides; j++) b.tri(c1, o + j, o + ((j + 1) % sides));
  }
}

/** A rounded limb from a to c (finger joints, forearms). */
function limb(b: MeshBuilder, a: V3, c: V3, r0: number, r1: number, colour: THREE.Color, side: V3, flat = 1, sides = 7): void {
  const pts: V3[] = [];
  const rx: number[] = [];
  const ry: number[] = [];
  const cs: THREE.Color[] = [];
  const steps = [0, 0.06, 0.3, 0.7, 0.94, 1];
  for (const u of steps) {
    pts.push(a.clone().lerp(c, u));
    const round = u === 0 || u === 1 ? 0.45 : u === 0.06 || u === 0.94 ? 0.86 : 1;
    const r = lerp(r0, r1, u) * round;
    rx.push(r);
    ry.push(r * flat);
    cs.push(colour);
  }
  sweep(b, pts, rx, ry, side, cs, sides, true);
}

/** An ellipsoid (palm, knuckles). */
function blob(b: MeshBuilder, c: V3, rx: number, ry: number, rz: number, colour: THREE.Color, sides = 8): void {
  const pts: V3[] = [];
  const ax: number[] = [];
  const az: number[] = [];
  const cs: THREE.Color[] = [];
  const m = 6;
  for (let i = 0; i <= m; i++) {
    const u = -1 + (2 * i) / m;
    const w = Math.sqrt(Math.max(0.04, 1 - u * u * 0.96));
    pts.push(V(c.x, c.y + u * ry, c.z));
    ax.push(rx * w);
    az.push(rz * w);
    cs.push(colour);
  }
  sweep(b, pts, ax, az, V(1, 0, 0), cs, sides, true);
}

export interface ViewColours {
  skin: number;
  sleeve: number;
  trim: number;
}

export interface ViewState {
  /** 0 hidden .. 1 fully first person. */
  show: number;
  cls: 'bow' | 'javelin';
  /** Bow draw 0..1. */
  draw: number;
  /** Aim-zoom 0..1. */
  aim: number;
  /** Look deltas this frame, radians. */
  lookX: number;
  lookY: number;
  /** Ground speed m/s and whether mounted (bob). */
  speed: number;
  mounted: boolean;
  /** Mounted: the horse's stride phase, strides (the gait model's). The hands bob on it. */
  stride: number;
  /** Javelin throw progress 0..1, or -1. */
  throwT: number;
  time: number;
}

const HALF = 0.58; // limb half length
const GRIP_Z = 0.08; // braced string stands this far behind the grip
const DRAW = 0.47; // visible draw length

export class ViewModel {
  readonly group = new THREE.Group();
  private mat: THREE.ShaderMaterial;
  private rig = new THREE.Group();
  private bowRoot = new THREE.Group();
  private javRoot = new THREE.Group();
  private bowMesh: THREE.Mesh | null = null;
  private bowBase: Float32Array = new Float32Array(0);
  private stringPos: THREE.BufferAttribute;
  private arrow: THREE.Mesh;
  private drawHand: THREE.Mesh;
  private jav: THREE.Mesh | null = null;
  private colours: ViewColours;
  private drawn = -1;
  private swayX = 0;
  private swayY = 0;
  private bob = 0;
  private kick = 0;
  private twang = 0;
  /** how long the bow has been held at full draw, s: past 1.5 s the hands begin to tremble (4.5; no penalty) */
  private heldT = 0;
  private nockT = 1;
  private lastDraw = 0;
  private raise = 0;
  private cls: 'bow' | 'javelin' = 'bow';
  private _q = new THREE.Quaternion();
  private _a = new THREE.Vector3();
  private _b = new THREE.Vector3();

  constructor(colours: ViewColours, bowLook?: string, javLook?: string) {
    this.colours = colours;
    this.mat = paintMaterial({ wrap: 0.28, sheen: 0.25, gloss: 0.3, brush: 0.05, doubleSide: true, emissive: 2.5 });
    this.mat.uniforms.uDepthK.value = 0.06;
    this.group.add(this.rig);
    this.rig.add(this.bowRoot, this.javRoot);
    this.group.visible = false;
    this.group.renderOrder = 20;

    // string: tip -> nock -> tip
    const sb = new MeshBuilder();
    const sc = col(0xefe6d2);
    for (let i = 0; i < 6; i++) sb.vert(0, 0, 0, 0, 0, 1, sc);
    sb.tri(0, 1, 2);
    sb.tri(1, 3, 2);
    sb.tri(2, 3, 4);
    sb.tri(3, 5, 4);
    const sg = sb.build();
    this.stringPos = sg.getAttribute('position') as THREE.BufferAttribute;
    const sm = new THREE.Mesh(sg, this.mat);
    sm.frustumCulled = false;
    this.bowRoot.add(sm);

    this.arrow = new THREE.Mesh(arrowGeometry(gearLook(bowLook), 0.86), this.mat);
    this.arrow.frustumCulled = false;
    this.arrow.scale.set(0.72, 0.72, 1);
    this.bowRoot.add(this.arrow);

    this.drawHand = new THREE.Mesh(this.drawHandGeo(), this.mat);
    this.drawHand.frustumCulled = false;
    this.bowRoot.add(this.drawHand);

    this.setBow(bowLook);
    this.setJavelin(javLook);
  }

  // ------------------------------------------------------------------ builders

  private bowGeo(L: GearLook): THREE.BufferGeometry {
    const b = new MeshBuilder();
    const em = L.glow ?? 0;
    const wood = col(L.wood);
    const wrap = col(L.wrap);
    const horn = col(L.wood).lerp(col(0xe8dcc0), 0.55);
    const leather = col(0x2c1c12);
    const pts: V3[] = [];
    const rx: number[] = [];
    const rz: number[] = [];
    const cs: THREE.Color[] = [];
    const n = 44;
    for (let i = 0; i <= n; i++) {
      const u = (i / n) * 2 - 1;
      const a = Math.abs(u);
      // set-back grip, working limbs bending toward the archer, ears recurving away
      const z = 0.02 + 0.17 * Math.sin(Math.min(1, a / 0.8) * Math.PI * 0.5) - 0.13 * Math.pow(Math.max(0, a - 0.7) / 0.3, 1.4);
      pts.push(V(0, u * HALF, z - 0.02));
      const grip = a < 0.1;
      const band = (a > 0.2 && a < 0.235) || (a > 0.47 && a < 0.5) || (a > 0.74 && a < 0.775);
      const ear = a > 0.8;
      rx.push(grip ? 0.0165 : ear ? lerp(0.0085, 0.0065, (a - 0.8) / 0.2) : lerp(0.019, 0.0105, (a - 0.1) / 0.7) + (band ? 0.0012 : 0));
      rz.push(grip ? 0.0175 : ear ? lerp(0.0075, 0.006, (a - 0.8) / 0.2) : lerp(0.0105, 0.0058, (a - 0.1) / 0.7) + (band ? 0.0012 : 0));
      cs.push(grip ? leather : band ? wrap : ear ? horn : wood);
    }
    sweep(b, pts, rx, rz, V(1, 0, 0), cs, 10, true, em * 0.5);
    // a bone arrow pass on the thumb side of the grip
    limb(b, V(0.017, 0.048, -0.012), V(0.017, 0.062, -0.004), 0.005, 0.004, horn, V(0, 0, 1), 1, 6);
    this.bowHand(b);
    return b.build();
  }

  /** Left fist around the grip, seen from behind, with the cuff and sleeve. */
  private bowHand(b: MeshBuilder): void {
    const C = this.colours;
    const skin = col(C.skin);
    const dark = col(C.skin).multiplyScalar(0.82);
    const sleeve = col(C.sleeve);
    const trim = col(C.trim);
    const S = V(0, 1, 0);
    // heel of the hand behind the grip
    blob(b, V(-0.006, -0.004, 0.03), 0.031, 0.047, 0.021, skin, 9);
    // four fingers wrapping round the left side to the front
    for (let k = 0; k < 4; k++) {
      const y = 0.034 - k * 0.0235;
      const r = k === 3 ? 0.0092 : 0.0104;
      limb(b, V(-0.026, y, 0.024), V(-0.03, y - 0.002, -0.006), r, r * 0.96, skin, S);
      limb(b, V(-0.03, y - 0.002, -0.006), V(-0.012, y - 0.004, -0.027), r * 0.96, r * 0.9, skin, S);
      limb(b, V(-0.012, y - 0.004, -0.027), V(0.008, y - 0.004, -0.021), r * 0.9, r * 0.8, dark, S);
    }
    // thumb lying along the right side, under the arrow pass
    limb(b, V(0.012, 0.012, 0.036), V(0.027, 0.03, 0.012), 0.0135, 0.0118, skin, S);
    limb(b, V(0.027, 0.03, 0.012), V(0.022, 0.036, -0.016), 0.0118, 0.0095, skin, S);
    // wrist, cuff and sleeve running back to the shoulder
    const w0 = V(-0.008, -0.03, 0.05);
    const dir = V(-0.42, -0.5, 0.75).normalize();
    limb(b, w0, w0.clone().addScaledVector(dir, 0.06), 0.027, 0.03, skin, V(1, 0, 0), 0.8);
    const c0 = w0.clone().addScaledVector(dir, 0.05);
    const pts: V3[] = [];
    const rx: number[] = [];
    const ry: number[] = [];
    const cs: THREE.Color[] = [];
    const prof: Array<[number, number, THREE.Color]> = [
      [0, 0.034, trim], [0.012, 0.04, trim], [0.03, 0.041, trim], [0.034, 0.039, sleeve], [0.12, 0.046, sleeve], [0.3, 0.058, sleeve], [0.46, 0.066, sleeve],
    ];
    for (const [d, r, c] of prof) {
      pts.push(c0.clone().addScaledVector(dir, d));
      rx.push(r);
      ry.push(r * 0.86);
      cs.push(c);
    }
    sweep(b, pts, rx, ry, V(1, 0, 0), cs, 10, true);
  }

  /** Right hand on the string (thumb draw), origin at the nock. */
  private drawHandGeo(): THREE.BufferGeometry {
    const b = new MeshBuilder();
    const C = this.colours;
    const skin = col(C.skin);
    const sleeve = col(C.sleeve);
    const trim = col(C.trim);
    const S = V(0, 1, 0);
    blob(b, V(0.03, -0.012, 0.03), 0.03, 0.04, 0.034, skin, 9);
    // thumb hooked over the string, index locking it
    limb(b, V(0.02, 0.008, 0.012), V(-0.006, 0.004, 0.0), 0.012, 0.0105, skin, S);
    limb(b, V(0.012, 0.03, 0.02), V(-0.01, 0.018, 0.006), 0.0105, 0.009, skin, S);
    for (let k = 0; k < 3; k++) {
      const y = -0.012 - k * 0.02;
      limb(b, V(0.05, y, 0.012), V(0.022, y - 0.002, -0.004), 0.0102, 0.0095, skin, S);
    }
    const w0 = V(0.045, -0.03, 0.05);
    const dir = V(0.5, -0.55, 0.66).normalize();
    limb(b, w0, w0.clone().addScaledVector(dir, 0.06), 0.027, 0.03, skin, V(1, 0, 0), 0.8);
    const c0 = w0.clone().addScaledVector(dir, 0.05);
    const pts: V3[] = [];
    const rx: number[] = [];
    const ry: number[] = [];
    const cs: THREE.Color[] = [];
    const prof: Array<[number, number, THREE.Color]> = [[0, 0.034, trim], [0.012, 0.04, trim], [0.03, 0.041, trim], [0.034, 0.039, sleeve], [0.14, 0.048, sleeve], [0.34, 0.06, sleeve]];
    for (const [d, r, c] of prof) {
      pts.push(c0.clone().addScaledVector(dir, d));
      rx.push(r);
      ry.push(r * 0.86);
      cs.push(c);
    }
    sweep(b, pts, rx, ry, V(1, 0, 0), cs, 10, true);
    return b.build();
  }

  private javGeo(L: GearLook): THREE.BufferGeometry {
    const b = new MeshBuilder();
    const em = L.glow ?? 0;
    const wood = col(L.wood);
    const steel = col(L.metal);
    const acc = col(L.accent);
    const C = this.colours;
    const skin = col(C.skin);
    // shaft along -z, held at the origin, point far ahead
    const pts = [V(0, 0, 0.62), V(0, 0, 0.2), V(0, 0, -0.5), V(0, 0, -0.86)];
    sweep(b, pts, [0.0085, 0.0095, 0.0095, 0.008], [0.0085, 0.0095, 0.0095, 0.008], V(1, 0, 0), [wood, wood, wood, wood], 8, true);
    // binding and the leaf head
    sweep(b, [V(0, 0, -0.8), V(0, 0, -0.87)], [0.0115, 0.0115], [0.0115, 0.0115], V(1, 0, 0), [acc, acc], 8, true);
    sweep(b, [V(0, 0, -0.86), V(0, 0, -0.9), V(0, 0, -0.98), V(0, 0, -1.08)], [0.007, 0.021, 0.015, 0.001], [0.006, 0.0055, 0.004, 0.001], V(1, 0, 0), [steel, steel, steel, steel], 8, true, em);
    sweep(b, [V(0, 0, 0.02), V(0, 0, 0.1)], [0.0112, 0.0112], [0.0112, 0.0112], V(1, 0, 0), [acc, acc], 8, true);
    // right fist under the shaft, knuckles up
    const S = V(0, 0, 1);
    blob(b, V(0.004, -0.03, 0.0), 0.03, 0.03, 0.045, skin, 9);
    for (let k = 0; k < 4; k++) {
      const z = -0.034 + k * 0.0225;
      limb(b, V(0.028, -0.022, z), V(0.026, 0.008, z), 0.0104, 0.01, skin, S);
      limb(b, V(0.026, 0.008, z), V(0.0, 0.019, z), 0.01, 0.0094, skin, S);
      limb(b, V(0.0, 0.019, z), V(-0.018, 0.004, z), 0.0094, 0.0086, skin, S);
    }
    limb(b, V(-0.02, -0.03, -0.01), V(-0.026, -0.004, -0.036), 0.0128, 0.0105, skin, S);
    const sleeve = col(C.sleeve);
    const trim = col(C.trim);
    const w0 = V(0.008, -0.05, 0.02);
    const dir = V(0.34, -0.62, 0.7).normalize();
    limb(b, w0, w0.clone().addScaledVector(dir, 0.06), 0.027, 0.03, skin, V(1, 0, 0), 0.8);
    const c0 = w0.clone().addScaledVector(dir, 0.05);
    const p2: V3[] = [];
    const rx: number[] = [];
    const ry: number[] = [];
    const cs: THREE.Color[] = [];
    const prof: Array<[number, number, THREE.Color]> = [[0, 0.034, trim], [0.012, 0.04, trim], [0.03, 0.041, trim], [0.034, 0.039, sleeve], [0.14, 0.048, sleeve], [0.36, 0.062, sleeve]];
    for (const [d, r, c] of prof) {
      p2.push(c0.clone().addScaledVector(dir, d));
      rx.push(r);
      ry.push(r * 0.86);
      cs.push(c);
    }
    sweep(b, p2, rx, ry, V(1, 0, 0), cs, 10, true);
    return b.build();
  }

  setBow(lookKey?: string): void {
    if (this.bowMesh) {
      this.bowRoot.remove(this.bowMesh);
      this.bowMesh.geometry.dispose();
    }
    const geo = this.bowGeo(gearLook(lookKey ?? 'bow_horn'));
    this.bowBase = (geo.getAttribute('position').array as Float32Array).slice();
    this.bowMesh = new THREE.Mesh(geo, this.mat);
    this.bowMesh.frustumCulled = false;
    this.bowRoot.add(this.bowMesh);
    this.drawn = -1;
  }

  setJavelin(lookKey?: string): void {
    if (this.jav) {
      this.javRoot.remove(this.jav);
      this.jav.geometry.dispose();
    }
    this.jav = new THREE.Mesh(this.javGeo(gearLook(lookKey ?? 'jav_iron')), this.mat);
    this.jav.frustumCulled = false;
    this.javRoot.add(this.jav);
  }

  // ------------------------------------------------------------------ per frame

  /** Bend the limbs, pull the string, seat the arrow. */
  private setDraw(d: number, twang: number): void {
    const key = Math.round(d * 400) + Math.round(twang * 200) * 1000;
    if (key === this.drawn || !this.bowMesh) return;
    this.drawn = key;
    const pos = this.bowMesh.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;
    const base = this.bowBase;
    for (let i = 0; i < arr.length; i += 3) {
      const y = base[i + 1];
      const a = Math.abs(y) / HALF;
      // only the bow itself bends: the hand sits inside |y| < 0.1 and behind
      if (a < 0.16 || a > 1.05 || Math.abs(base[i]) > 0.03) continue;
      const w = Math.pow((a - 0.16) / 0.84, 1.7);
      arr[i + 1] = y * (1 - 0.085 * d * w);
      arr[i + 2] = base[i + 2] + 0.15 * d * w;
    }
    pos.needsUpdate = true;
    const tipY = HALF * (1 - 0.085 * d);
    const tipZ = 0.02 + 0.17 - 0.13 - 0.02 + 0.15 * d;
    const nz = GRIP_Z + d * DRAW + Math.sin(twang * 40) * twang * 0.012;
    const ny = 0.058;
    const w = 0.0016;
    const p = this.stringPos;
    p.setXYZ(0, -w, tipY, tipZ);
    p.setXYZ(1, w, tipY, tipZ);
    p.setXYZ(2, -w, ny, nz);
    p.setXYZ(3, w, ny, nz);
    p.setXYZ(4, -w, -tipY, tipZ);
    p.setXYZ(5, w, -tipY, tipZ);
    p.needsUpdate = true;
  }

  /** The arrow has left the string. */
  shot(): void {
    this.kick = 1;
    this.twang = 1;
    this.nockT = 0;
  }

  update(dt: number, cam: THREE.PerspectiveCamera, s: ViewState): void {
    const g = this.group;
    this.raise = damp(this.raise, s.show > 0.6 ? 1 : 0, s.show > 0.6 ? 9 : 16, dt);
    if (s.show < 0.02 && this.raise < 0.02) {
      g.visible = false;
      this.cls = s.cls;
      return;
    }
    g.visible = true;
    // swapping bow <-> javelin dips the hands out of view first
    if (this.cls !== s.cls) {
      this.raise = 0;
      this.cls = s.cls;
    }
    const bow = this.cls === 'bow';
    this.bowRoot.visible = bow;
    this.javRoot.visible = !bow;

    // pin to the lens; constant size on screen whatever the zoom
    g.position.copy(cam.position);
    g.quaternion.copy(cam.quaternion);
    const tanV = Math.tan((cam.fov * Math.PI) / 360);
    const portrait = cam.aspect < 1;
    const k = (tanV / Math.tan((37 * Math.PI) / 180)) * (portrait ? 1 : 1.5);
    g.scale.set(k, k, 1);

    // ---- sway: the hands lag the eyes, bob with the stride, breathe
    this.swayX = damp(this.swayX, clamp(-s.lookX * 3.2, -0.07, 0.07), 9, dt);
    this.swayY = damp(this.swayY, clamp(s.lookY * 3.2, -0.07, 0.07), 9, dt);
    const steady = 1 - s.aim * 0.7 - s.draw * 0.2;
    // on a horse the hands bob on his stride, down as each half of it lands (at the trot, each diagonal pair);
    // on foot they keep their own time
    if (s.mounted) this.bob = s.stride * Math.PI * 2;
    else this.bob += dt * (6.5 + s.speed * 0.9) * (s.speed > 0.4 ? 1 : 0);
    const amp = Math.min(1, s.speed / (s.mounted ? 12 : 5)) * (s.mounted ? 0.016 : 0.009) * steady;
    const bx = Math.sin(this.bob) * amp;
    const by = Math.abs(Math.cos(this.bob)) * amp * 1.2 + Math.sin(s.time * 1.3) * 0.0022 * steady;
    this.kick = Math.max(0, this.kick - dt * 5.5);
    this.twang = Math.max(0, this.twang - dt * 3.2);
    this.nockT = Math.min(1, this.nockT + dt / 0.42);
    const hide = 1 - this.raise;
    this.rig.position.set(this.swayX * 0.5 + bx, this.swayY * 0.5 - by - hide * 0.42, 0);
    this.rig.rotation.set(this.swayY * 0.6 - hide * 0.5, 0, this.swayX * 0.5);

    if (bow) {
      const d = s.draw;
      const e = d * d * (3 - 2 * d);
      const up = clamp(Math.max(e, s.aim), 0, 1);
      const kick = this.kick * this.kick;
      // a bow held at full draw is alive: past a second and a half the arms tire and it trembles, a millimetre or two
      this.heldT = d > 0.97 ? this.heldT + dt : 0;
      const tire = clamp((this.heldT - 1.5) / 1.2, 0, 1) * 0.0019;
      const tx = (Math.sin(s.time * 31.0) + Math.sin(s.time * 47.3 + 1.3) * 0.6) * tire;
      const ty = (Math.sin(s.time * 37.1 + 0.7) + Math.sin(s.time * 53.9) * 0.6) * tire;
      // lowered and canted at rest, brought up beside the line of sight to draw
      this.bowRoot.position.set(lerp(-0.14, -0.125, up) + tx, lerp(-0.37, -0.185, up) + kick * 0.008 + ty, lerp(-0.8, -0.85, up) - kick * 0.05);
      this.bowRoot.rotation.set(lerp(-0.12, 0.06, up) - kick * 0.1, lerp(-0.3, -0.045, up), lerp(-0.85, -0.2, up) - kick * 0.05, 'YXZ');
      this.setDraw(d, this.twang);
      // the arrow: gone on release, brought up from the quiver, then on the string
      const has = this.nockT > 0.35;
      this.arrow.visible = has;
      this.drawHand.visible = true;
      const nz = GRIP_Z + d * DRAW;
      const rise = clamp((this.nockT - 0.35) / 0.65, 0, 1);
      const er = 1 - (1 - rise) * (1 - rise);
      const N = this._a.set(0.004 + (1 - er) * 0.1, 0.058 - (1 - er) * 0.2, nz + (1 - er) * 0.1);
      this._b.set(0.026, 0.066, -0.02);
      this.arrow.position.copy(N);
      this._b.sub(N).normalize();
      this._q.setFromUnitVectors(Z, this._b);
      this.arrow.quaternion.copy(this._q);
      this.drawHand.position.copy(N);
      // the draw hand rolls a little as it comes back to the jaw
      this.drawHand.rotation.set(0.1 + e * 0.25, 0, -0.25 - e * 0.2);
      if (d < this.lastDraw - 0.3) this.twang = Math.max(this.twang, 0.6);
      this.lastDraw = d;
    } else {
      // javelin over the right shoulder: cock back, whip through, a new one comes up
      const t = s.throwT;
      let back = 0;
      let fwd = 0;
      if (t >= 0) {
        if (t < 0.4) back = Math.sin((t / 0.4) * Math.PI * 0.5);
        else if (t < 0.56) {
          back = 1 - (t - 0.4) / 0.16;
          fwd = (t - 0.4) / 0.16;
        } else fwd = 1;
      }
      const gone = t >= 0.5 ? 1 : 0;
      this.javRoot.visible = gone === 0;
      const aim = s.aim;
      this.javRoot.position.set(lerp(0.15, 0.115, aim) + back * 0.03, lerp(-0.13, -0.095, aim) + back * 0.04 - fwd * 0.05, -0.34 + back * 0.16 - fwd * 0.3);
      this.javRoot.rotation.set(0.07 + back * 0.16 - fwd * 0.2, 0.09 + back * 0.05, 0.12, 'YXZ');
      if (t < 0 && this.lastDraw > 0.5) this.raise = Math.min(this.raise, 0.15);
      this.lastDraw = t >= 0.5 ? 1 : 0;
    }
  }
}

const Z = new THREE.Vector3(0, 0, 1);
