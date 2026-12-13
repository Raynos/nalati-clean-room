// The ten riders far off: each one a few hundred triangles in his own colours,
// all ten one mesh and one draw (the load lane's budget for the phone: fifty
// thousand triangles and ten draws for all ten, where a V1 figure each was
// 15.6k triangles and two draws out to 320 m).
//
// A far rider is a figure built in his saddle's space, or on his feet: the coat's body
// and its skirt over the horse's back, the sash, the arms forward to the
// reins, the legs down his flanks in boots, the head and the hat (a fur hat's
// round crown, a kalpak's tall white one). His seat is the herd's (HorseHerd
// .seat), so he sits his horse at every gait. The CPU lays each one's corners
// out where his seat (or his feet) is, a few hundred a rider.

import * as THREE from 'three';
import { MeshBuilder, col, paintMaterial } from '../gfx/materials.ts';

export interface FarLook {
  skin: number;
  coat: number;
  sash: number;
  trousers: number;
  boots: number;
  hat: string;
  hatColor: number;
  hatTrim: number;
}

/** One rider's template, in the saddle and on his feet: corners and their normals (the same corners in both). */
interface Template {
  pos: Float32Array;
  nrm: Float32Array;
  stand: Float32Array;
  standN: Float32Array;
}

/**
 * His parts, seated (origin at the seat, the horse's head along +z) or standing (origin at his feet): the same
 * parts in the same order either way, so the two have the same corners.
 */
function build(l: FarLook, stand: boolean): THREE.BufferGeometry {
  const b = new MeshBuilder();
  const C = (hex: number): THREE.Color => col(hex);
  // on his feet all above the hips stands on legs 0.85 m long
  const up = stand ? 0.9 : 0;
  // coat: the trunk (a little forward in the saddle), and its skirt (over the saddle, or to the knee)
  b.push().translate(0, 0.42 + up, 0.02).rotate(stand ? 0.02 : 0.12, 0, 0).add(new THREE.CylinderGeometry(0.17, 0.21, 0.6, 6, 1), C(l.coat)).pop();
  if (stand) b.push().translate(0, 0.72, 0).scale(0.85, 1.7, 0.75).add(new THREE.CylinderGeometry(0.22, 0.3, 0.22, 6, 1, true), C(l.coat)).pop();
  else b.push().translate(0, 0.08, -0.02).add(new THREE.CylinderGeometry(0.22, 0.34, 0.22, 6, 1, true), C(l.coat)).pop();
  b.push().translate(0, 0.2 + up, 0.0).add(new THREE.CylinderGeometry(0.205, 0.205, 0.08, 6, 1, true), C(l.sash)).pop();
  for (const s of [-1, 1]) {
    // arms: forward to the reins, or down at his sides; then the hands
    if (stand) b.push().translate(s * 0.23, 0.45 + up, 0.02).rotate(0, 0, s * 0.08).add(new THREE.BoxGeometry(0.1, 0.5, 0.1), C(l.coat)).pop();
    else b.push().translate(s * 0.22, 0.48, 0.12).rotate(-0.75, 0, s * 0.12).add(new THREE.BoxGeometry(0.1, 0.42, 0.1), C(l.coat)).pop();
    if (stand) b.push().translate(s * 0.25, 0.17 + up, 0.03).add(new THREE.BoxGeometry(0.07, 0.08, 0.07), C(l.skin)).pop();
    else b.push().translate(s * 0.14, 0.27, 0.33).add(new THREE.BoxGeometry(0.07, 0.07, 0.08), C(l.skin)).pop();
    // the legs: down the horse's flanks to the stirrups, or straight to the ground; then the boots
    if (stand) b.push().translate(s * 0.1, 0.62, 0).scale(1, 1.05, 1).add(new THREE.BoxGeometry(0.13, 0.42, 0.14), C(l.trousers)).pop();
    else b.push().translate(s * 0.25, -0.12, 0.08).rotate(0.25, 0, s * 0.2).add(new THREE.BoxGeometry(0.13, 0.42, 0.14), C(l.trousers)).pop();
    if (stand) b.push().translate(s * 0.1, 0.17, 0.03).add(new THREE.BoxGeometry(0.11, 0.34, 0.18), C(l.boots)).pop();
    else b.push().translate(s * 0.31, -0.42, 0.12).rotate(0.1, 0, s * 0.1).add(new THREE.BoxGeometry(0.11, 0.3, 0.18), C(l.boots)).pop();
  }
  // the head, and the hat (a kalpak's tall crown, or a fur hat's round one)
  b.push().translate(0, 0.84 + up, 0.05).scale(1, 1.12, 1).add(new THREE.IcosahedronGeometry(0.11, 0), C(l.skin)).pop();
  if (l.hat === 'kalpak') {
    b.push().translate(0, 1.02 + up, 0.04).add(new THREE.CylinderGeometry(0.05, 0.13, 0.26, 6, 1), C(l.hatColor)).pop();
    b.push().translate(0, 0.9 + up, 0.04).add(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 6, 1, true), C(l.hatTrim)).pop();
  } else {
    b.push().translate(0, 0.95 + up, 0.04).scale(1, 0.75, 1).add(new THREE.IcosahedronGeometry(0.15, 0), C(l.hatColor)).pop();
    b.push().translate(0, 0.9 + up, 0.04).add(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 6, 1, true), C(l.hatTrim)).pop();
  }
  return b.build().toNonIndexed();
}

function template(l: FarLook): { t: Template; g: THREE.BufferGeometry } {
  const g = build(l, false), s = build(l, true);
  const arr = (x: THREE.BufferGeometry, n: string): Float32Array => (x.getAttribute(n).array as Float32Array).slice();
  const t = { pos: arr(g, 'position'), nrm: arr(g, 'normal'), stand: arr(s, 'position'), standN: arr(s, 'normal') };
  s.dispose();
  return { t, g };
}

const _v = new THREE.Vector3();
const _n = new THREE.Vector3();

export class FarRiders {
  readonly mesh: THREE.Mesh;
  private temps: Template[] = [];
  private at: number[] = [];
  private pos: THREE.BufferAttribute;
  private nrm: THREE.BufferAttribute;
  private shown: boolean[] = [];
  private dirty = false;

  constructor(looks: FarLook[]) {
    const parts: THREE.BufferGeometry[] = [];
    let n = 0;
    for (const l of looks) {
      const { t, g } = template(l);
      this.temps.push(t);
      this.at.push(n);
      this.shown.push(true);
      n += t.pos.length / 3;
      parts.push(g);
    }
    // one geometry of every rider's corners in turn: his colours and data fixed, his corners written where he sits
    const geo = new THREE.BufferGeometry();
    const merge = (name: string, size: number): Float32Array => {
      const out = new Float32Array(n * size);
      let o = 0;
      for (const g of parts) {
        const a = g.getAttribute(name);
        if (a) out.set(a.array as Float32Array, o);
        o += g.getAttribute('position').count * size;
      }
      return out;
    };
    this.pos = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.nrm = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', this.pos);
    geo.setAttribute('normal', this.nrm);
    geo.setAttribute('aColor', new THREE.BufferAttribute(merge('aColor', 3), 3));
    geo.setAttribute('aData', new THREE.BufferAttribute(merge('aData', 2), 2));
    for (const g of parts) g.dispose();
    this.mesh = new THREE.Mesh(geo, paintMaterial({ cloth: true, wrap: 0.2, sheen: 0.22, brush: 0.12, brushScale: 0.9, emissive: 3.2 }));
    // (its corners move: the box is the valley's)
    this.mesh.frustumCulled = false;
    this.mesh.matrixAutoUpdate = false;
    for (let i = 0; i < looks.length; i++) this.hide(i);
    this.flush();
  }

  /** Rider i sits at `at` (his seat), or stands there (his feet), turned by `q`. */
  place(i: number, at: THREE.Vector3, q: THREE.Quaternion, stand = false): void {
    const t = this.temps[i], p = this.pos.array as Float32Array, nn = this.nrm.array as Float32Array;
    const P = stand ? t.stand : t.pos, N = stand ? t.standN : t.nrm;
    let o = this.at[i] * 3;
    for (let k = 0; k < P.length; k += 3, o += 3) {
      _v.set(P[k], P[k + 1], P[k + 2]).applyQuaternion(q).add(at);
      p[o] = _v.x; p[o + 1] = _v.y; p[o + 2] = _v.z;
      _n.set(N[k], N[k + 1], N[k + 2]).applyQuaternion(q);
      nn[o] = _n.x; nn[o + 1] = _n.y; nn[o + 2] = _n.z;
    }
    this.shown[i] = true;
    this.dirty = true;
  }

  /** Rider i is not drawn far off (he is near, or gone): his corners fold to a point. */
  hide(i: number): void {
    if (!this.shown[i]) return;
    const t = this.temps[i], p = this.pos.array as Float32Array;
    p.fill(0, this.at[i] * 3, this.at[i] * 3 + t.pos.length);
    this.shown[i] = false;
    this.dirty = true;
  }

  /** Hand the frame's corners to the GPU, if any moved. */
  flush(): void {
    this.mesh.visible = this.shown.some(Boolean);
    if (!this.dirty) return;
    this.dirty = false;
    this.pos.needsUpdate = true;
    this.nrm.needsUpdate = true;
  }

  /** Triangles drawn when every rider is far off. */
  get triangles(): number {
    return (this.pos.count / 3) | 0;
  }
}
