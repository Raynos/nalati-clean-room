// The move up's placeholder view (order 6.6): the flock as pale blocks, each load as a brown block at its place in
// the string, the two riders of the camp as dark posts. The bodies (sheep, camels under their loads, the riders on
// their horses) are the Fable lane's (notes-for-fable.md, "The move up"); this only shows where each one is.

import * as THREE from 'three';
import type { MoveUp } from '../game/move-up.ts';

const SHEEP = 0xe8e0cc, LOAD = 0x7a5432, RIDER = 0x3a2a22;

export class MoveUpView {
  readonly group = new THREE.Group();
  private readonly sheep: THREE.InstancedMesh;
  private readonly loads: THREE.InstancedMesh;
  private readonly riders: THREE.InstancedMesh;
  private readonly heightAt: (x: number, z: number) => number;
  private readonly m4 = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly up = new THREE.Vector3(0, 1, 0);
  private readonly p = new THREE.Vector3();
  private readonly s = new THREE.Vector3(1, 1, 1);

  constructor(heightAt: (x: number, z: number) => number, sheep = 14, loads = 5) {
    this.heightAt = heightAt;
    const mk = (n: number, w: number, h: number, d: number, c: number): THREE.InstancedMesh => {
      const g = new THREE.BoxGeometry(w, h, d);
      g.translate(0, h / 2, 0);
      const mesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: c }), n);
      mesh.frustumCulled = false;
      this.group.add(mesh);
      return mesh;
    };
    this.sheep = mk(sheep, 0.6, 0.7, 1.1, SHEEP);
    this.loads = mk(loads, 1.4, 2.2, 2.4, LOAD);
    this.riders = mk(2, 0.7, 2.4, 0.7, RIDER);
    this.group.visible = false;
  }

  private put(mesh: THREE.InstancedMesh, i: number, x: number, z: number, yaw: number, shown: boolean): void {
    this.q.setFromAxisAngle(this.up, yaw);
    this.p.set(x, this.heightAt(x, z), z);
    this.s.setScalar(shown ? 1 : 0);
    this.m4.compose(this.p, this.q, this.s);
    mesh.setMatrixAt(i, this.m4);
  }

  update(m: MoveUp | null): void {
    this.group.visible = !!m && !m.done;
    if (!m || m.done) return;
    m.sheep.forEach((s, i) => this.put(this.sheep, i, s.a.x, s.a.z, s.a.yaw, s.state !== 'lost'));
    for (let k = 0; k < m.loads.length; k++) {
      const a = m.loadAt(k), b = m.loadAt(k - 0.3);
      this.put(this.loads, k, a.x, a.z, Math.atan2(b.x - a.x, b.z - a.z), true);
    }
    m.riders.forEach((r, k) => this.put(this.riders, k, r.x, r.z, 0, true));
    this.sheep.instanceMatrix.needsUpdate = true;
    this.loads.instanceMatrix.needsUpdate = true;
    this.riders.instanceMatrix.needsUpdate = true;
  }
}
