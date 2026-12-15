// Instanced meshes drawn for their instances in view only (the phone's budget, V2-BUILD section 6). A wood, a wall's
// far build or a pool of the nearest trees is one instanced draw over a large part of the zone; the renderer culls
// it whole by its bounding sphere, so a lens that sees one tree of a chunk draws all of them, and the shadow map
// draws every caster of a chunk that reaches into its box. On Lotus Ledge the phone drew 1,992k triangles a frame,
// 1,355k of them trees and rocks out of the lens or out of the shadow box (docs/DECISIONS.md, the load lane). At the
// Forty's mound as the gold goes back (the gate's phone-draws place `mound`) the phone drew 206 draws and 1.44 M
// triangles a frame at most, over its 200; with this, 192 and 1.29 M. It costs about half a millisecond a frame
// over some 11,500 instances (a loaded desktop, the phone's tier).
//
// The owner keeps writing its instances (matrices and count) as it always has. For each pass the engine asks this
// for a draw buffer with the instances that can show: in the lens's six planes for the scene, inside the shadow
// box's square across the sun for the shadow map, each by its sphere (the geometry's, scaled by the instance). It
// swaps the meshes to that buffer for the pass and back after, so nothing seen changes. Meshes that share their
// instance matrices (a tree's wood and leaves) are one entry and are culled together.
import * as THREE from 'three';

interface Entry {
  own: THREE.InstancedBufferAttribute;
  meshes: THREE.InstancedMesh[];
  radius: number;
  draw: THREE.InstancedBufferAttribute | null;
  shade: THREE.InstancedBufferAttribute | null;
  // the shadow pass's last result, kept while neither the instances nor the box moved
  shadeKey: string;
  shadeN: number;
}

const _planes = new THREE.Frustum();
const _pm = new THREE.Matrix4();
const _sphere = new THREE.Sphere();

export class InstanceCull {
  private byAttr = new Map<THREE.InstancedBufferAttribute, Entry>();
  // (the swaps of a pass, kept and reused: no object per mesh per pass)
  private swapped: Array<{ im: THREE.InstancedMesh; own: THREE.InstancedBufferAttribute; count: number }> = [];
  private swapN = 0;

  private swap(im: THREE.InstancedMesh): void {
    const s = this.swapped[this.swapN] ?? (this.swapped[this.swapN] = { im, own: im.instanceMatrix, count: 0 });
    s.im = im;
    s.own = im.instanceMatrix;
    s.count = im.count;
    this.swapN++;
  }

  /** Draw `im` for its instances in view only. */
  add(im: THREE.InstancedMesh): void {
    // (a mesh with any other per-instance value, a colour or an attribute of its own, keeps all its instances: its
    // matrices alone are gathered, and those values would then fall on the wrong instance)
    if (im.instanceColor || Object.values(im.geometry.attributes).some((a) => (a as THREE.InstancedBufferAttribute).isInstancedBufferAttribute)) return;
    const own = im.instanceMatrix;
    let e = this.byAttr.get(own);
    if (!e) {
      e = { own, meshes: [], radius: 0, draw: null, shade: null, shadeKey: '', shadeN: 0 };
      this.byAttr.set(own, e);
    }
    if (!e.meshes.includes(im)) e.meshes.push(im);
    if (!im.geometry.boundingSphere) im.geometry.computeBoundingSphere();
    const b = im.geometry.boundingSphere!;
    e.radius = Math.max(e.radius, b.center.length() + b.radius);
  }

  /** Forget `im` (and its entry once no mesh is left in it). */
  remove(im: THREE.InstancedMesh): void {
    for (const [k, e] of this.byAttr) {
      const i = e.meshes.indexOf(im);
      if (i < 0) continue;
      e.meshes.splice(i, 1);
      if (!e.meshes.length) this.byAttr.delete(k);
    }
  }

  has(im: THREE.InstancedMesh): boolean {
    return this.byAttr.has(im.instanceMatrix);
  }

  /** Before the scene's pass: each entry drawn from the instances in the lens. */
  begin(camera: THREE.Camera, visible: (o: THREE.Object3D) => boolean): void {
    camera.updateMatrixWorld();
    _pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    _planes.setFromProjectionMatrix(_pm);
    const P = _planes.planes;
    for (const e of this.byAttr.values()) {
      const m0 = e.meshes[0];
      let shown = false;
      for (let k = 0; k < e.meshes.length && !shown; k++) shown = e.meshes[k].instanceMatrix === e.own && visible(e.meshes[k]);
      if (!shown) continue;
      // (a mesh the renderer culls whole is left to it)
      if (m0.frustumCulled) {
        if (!m0.boundingSphere) m0.computeBoundingSphere();
        _sphere.copy(m0.boundingSphere!).applyMatrix4(m0.matrixWorld);
        if (!_planes.intersectsSphere(_sphere)) continue;
      }
      const count = most(e.meshes);
      if (!e.draw || e.draw.count < e.own.count) e.draw = fresh(e.own);
      const src = e.own.array as Float32Array;
      const dst = e.draw.array as Float32Array;
      let n = 0;
      for (let i = 0; i < count; i++) {
        const b = i * 16;
        const s = len3(src, b);
        if (s === 0) continue;
        const x = src[b + 12], y = src[b + 13], z = src[b + 14];
        const r = -e.radius * Math.max(s, len3(src, b + 4), len3(src, b + 8));
        let out = false;
        for (let k = 0; k < 6; k++) {
          const p = P[k];
          if (p.normal.x * x + p.normal.y * y + p.normal.z * z + p.constant < r) { out = true; break; }
        }
        if (out) continue;
        copy16(src, b, dst, n * 16);
        n++;
      }
      upload(e.draw, n);
      for (const m of e.meshes) {
        this.swap(m);
        m.instanceMatrix = e.draw;
        m.count = Math.min(m.count, n);
      }
    }
  }

  /** After a pass: every mesh back on its owner's instances. */
  end(): void {
    for (let i = this.swapN - 1; i >= 0; i--) {
      const s = this.swapped[i];
      s.im.instanceMatrix = s.own;
      s.im.count = s.count;
    }
    this.swapN = 0;
  }

  /**
   * Before the shadow map's pass: a proxy of a culled mesh (it shares the mesh's instances) is drawn from those
   * whose sphere reaches into the box: |x| and |y| under `half` in the shadow camera's own frame.
   */
  beginShadow(proxies: Array<{ src: THREE.Object3D; proxy: THREE.Mesh }>, view: THREE.Matrix4, half: number): void {
    const v = view.elements;
    const key = v.map((x) => x.toFixed(2)).join(',') + '/' + half;
    const done = new Map<Entry, number>();
    for (const p of proxies) {
      const src = p.src as THREE.InstancedMesh;
      const px = p.proxy as THREE.InstancedMesh;
      if (!src.isInstancedMesh || !px.visible) continue;
      const e = this.byAttr.get(px.instanceMatrix);
      if (!e) continue;
      let n = done.get(e);
      if (n === undefined) {
        const count = most(e.meshes);
        const k = key + '/' + e.own.version + '/' + count;
        if (e.shade && e.shadeKey === k) n = e.shadeN;
        else {
          if (!e.shade || e.shade.count < e.own.count) e.shade = fresh(e.own);
          const s0 = e.own.array as Float32Array;
          const d = e.shade.array as Float32Array;
          n = 0;
          for (let i = 0; i < count; i++) {
            const b = i * 16;
            const s = len3(s0, b);
            if (s === 0) continue;
            const x = s0[b + 12], y = s0[b + 13], z = s0[b + 14];
            const r = half + e.radius * Math.max(s, len3(s0, b + 4), len3(s0, b + 8));
            const sx = v[0] * x + v[4] * y + v[8] * z + v[12];
            const sy = v[1] * x + v[5] * y + v[9] * z + v[13];
            if (Math.abs(sx) > r || Math.abs(sy) > r) continue;
            copy16(s0, b, d, n * 16);
            n++;
          }
          upload(e.shade, n);
          e.shadeKey = k;
          e.shadeN = n;
        }
        done.set(e, n);
      }
      this.swap(px);
      px.instanceMatrix = e.shade!;
      px.count = Math.min(px.count, n);
    }
  }
}

// (no garbage per instance: a view per copy, Math.hypot's arguments and a spread of the counts each frame came to
// about 70 MB a second at a gallop through the woods, a minor collection every few frames)
function len3(a: Float32Array, b: number): number {
  return Math.sqrt(a[b] * a[b] + a[b + 1] * a[b + 1] + a[b + 2] * a[b + 2]);
}

function copy16(src: Float32Array, b: number, dst: Float32Array, o: number): void {
  for (let k = 0; k < 16; k++) dst[o + k] = src[b + k];
}

function most(meshes: THREE.InstancedMesh[]): number {
  let n = 0;
  for (const m of meshes) n = Math.max(n, m.count);
  return n;
}

function fresh(own: THREE.InstancedBufferAttribute): THREE.InstancedBufferAttribute {
  const a = new THREE.InstancedBufferAttribute(new Float32Array(own.array.length), 16);
  a.setUsage(THREE.DynamicDrawUsage);
  return a;
}

function upload(a: THREE.InstancedBufferAttribute, n: number): void {
  a.clearUpdateRanges();
  if (n > 0) a.addUpdateRange(0, n * 16);
  a.needsUpdate = true;
}
