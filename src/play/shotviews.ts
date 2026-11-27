// Arrows, javelins, boulders and spirit bolts in flight (and stuck where they
// landed). Mirrors the simulation's projectile list every frame.

import * as THREE from 'three';
import type { Engine } from '../core/engine.ts';
import { arrowGeometry, gearLook, gearMaterial } from '../actors/gear.ts';
import { paintMaterial } from '../gfx/materials.ts';
import type { Fx } from '../gfx/fx.ts';
import type { Projectile } from './encounter-types.ts';

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _d = new THREE.Vector3();
const FWD = new THREE.Vector3(0, 0, 1);

export class ShotViews {
  private arrows: THREE.InstancedMesh;
  private javelins: THREE.InstancedMesh;
  private rocks: THREE.InstancedMesh;
  private fx: Fx;
  /** Direction each projectile was last flying, so stuck ones keep their angle. */
  private dir = new Map<number, THREE.Vector3>();
  private spin = 0;

  constructor(engine: Engine, fx: Fx) {
    this.fx = fx;
    this.arrows = new THREE.InstancedMesh(arrowGeometry(gearLook('bow_horn'), 0.86), gearMaterial(), 64);
    this.javelins = new THREE.InstancedMesh(arrowGeometry(gearLook('jav_iron'), 1.5), gearMaterial(), 24);
    const rock = new THREE.IcosahedronGeometry(1, 1);
    const pos = rock.getAttribute('position');
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const k = 0.42 + ((Math.sin(pos.getX(i) * 12.3 + pos.getY(i) * 7.1) + 1) * 0.5) * 0.14;
      colors[i * 3] = k;
      colors[i * 3 + 1] = k;
      colors[i * 3 + 2] = k * 1.04;
    }
    rock.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    rock.setAttribute('aData', new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2));
    this.rocks = new THREE.InstancedMesh(rock, paintMaterial({ wrap: 0.05, brush: 0.3, brushScale: 2 }), 12);
    for (const m of [this.arrows, this.javelins, this.rocks]) {
      m.count = 0;
      m.frustumCulled = false;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      engine.scene.add(m);
    }
    engine.castShadow(this.rocks);
  }

  forget(p: Projectile): void {
    this.dir.delete(p.id);
  }

  update(dt: number, list: readonly Projectile[], camPos: THREE.Vector3): void {
    this.spin += dt;
    let na = 0;
    let nj = 0;
    let nr = 0;
    for (const p of list) {
      let d = this.dir.get(p.id);
      if (!d) {
        d = new THREE.Vector3(0, 0, 1);
        this.dir.set(p.id, d);
      }
      if (p.flying) {
        _d.set(p.vx, p.vy, p.vz);
        if (_d.lengthSq() > 0.01) d.copy(_d).normalize();
      }
      _p.set(p.x, p.y, p.z);
      const dist = _p.distanceTo(camPos);
      // a thin shaft would vanish at range: keep it a few pixels wide
      const fat = 1.6 + Math.min(6, dist * 0.09);
      _q.setFromUnitVectors(FWD, d);
      const k = p.kind;
      if (k === 'arrow' || k === 'player_arrow') {
        if (na >= 64) continue;
        // the mesh's origin is the nock; a projectile's position is its head
        _p.addScaledVector(d, -0.86);
        _s.set(fat, fat, 1);
        _m.compose(_p, _q, _s);
        this.arrows.setMatrixAt(na++, _m);
        if (p.flying) this.fx.wake(p.x, p.y, p.z, p.vx, p.vy, p.vz, 1, 0.95, 0.8, 0.035);
      } else if (k === 'javelin' || k === 'player_javelin') {
        if (nj >= 24) continue;
        _p.addScaledVector(d, -1.5);
        _s.set(fat * 1.5, fat * 1.5, 1);
        _m.compose(_p, _q, _s);
        this.javelins.setMatrixAt(nj++, _m);
        if (p.flying) this.fx.wake(p.x, p.y, p.z, p.vx, p.vy, p.vz, 1, 0.9, 0.7, 0.05);
      } else if (k === 'boulder') {
        if (nr >= 12 || !p.flying) continue;
        _q.setFromAxisAngle(_d.set(0.6, 0.3, 0.74).normalize(), this.spin * 5 + p.id);
        _s.setScalar(0.55);
        _m.compose(_p, _q, _s);
        this.rocks.setMatrixAt(nr++, _m);
        if (Math.random() < 0.5) this.fx.dust(p.x, p.y, p.z, 0.3, 0.5, 0.48, 0.45, 0.2);
      } else if (p.flying) {
        // bolts and spirits are light, not matter
        const blue = k === 'spirit';
        const P = this.fx.particles;
        P.emit(5, p.x, p.y, p.z, 0, 0, 0, 0.09, 0.5, 0.35, blue ? 0.4 : 1.3, blue ? 0.85 : 1.1, blue ? 1.4 : 1.5);
        P.emit(5, p.x, p.y, p.z, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, 0.4, 0.16, 0.0, blue ? 0.3 : 0.9, blue ? 0.7 : 0.9, blue ? 1.2 : 1.4);
      }
    }
    this.arrows.count = na;
    this.javelins.count = nj;
    this.rocks.count = nr;
    if (na) this.arrows.instanceMatrix.needsUpdate = true;
    if (nj) this.javelins.instanceMatrix.needsUpdate = true;
    if (nr) this.rocks.instanceMatrix.needsUpdate = true;
    if (this.dir.size > 200) {
      const live = new Set(list.map((p) => p.id));
      for (const id of this.dir.keys()) if (!live.has(id)) this.dir.delete(id);
    }
  }
}
