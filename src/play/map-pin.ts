// The pin (order 4.7): set on the map with a tap, it stands in the world
// where it was set, a brass post with a diamond turning at its head, and is on
// the minimap. Far off it is drawn larger, so it reads across the valley the
// way a felt flag on a pole does; at the rider's side it is a post his own
// height. Reaching it takes it up. The save keeps it (logic's blob 'pin').

import * as THREE from 'three';
import type { Logic } from '../game/logic.ts';

/** the post's height and the diamond's size at its head, m */
const POST = 4.2;
const GEM = 0.55;
/** within this of it, the rider has reached it and it is taken up, m */
const REACH = 6;

export class MapPin {
  readonly mesh: THREE.Group;
  at: { x: number; z: number } | null = null;
  private gem: THREE.Mesh;
  private ground: (x: number, z: number) => number;
  private logic: Logic;

  constructor(scene: THREE.Scene, logic: Logic, ground: (x: number, z: number) => number) {
    this.ground = ground;
    this.logic = logic;
    const brass = new THREE.MeshBasicMaterial({ color: 0xe6c780, fog: false });
    const dark = new THREE.MeshBasicMaterial({ color: 0x131935, fog: false });
    const g = new THREE.Group();
    g.name = 'map-pin';
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, POST, 6), brass);
    post.position.y = POST / 2;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.16, 6), dark);
    band.position.y = POST * 0.82;
    this.gem = new THREE.Mesh(new THREE.OctahedronGeometry(GEM, 0), brass);
    this.gem.scale.set(0.75, 1, 0.75);
    this.gem.position.y = POST + GEM * 0.9;
    const rim = new THREE.Mesh(new THREE.OctahedronGeometry(GEM * 1.18, 0), new THREE.MeshBasicMaterial({ color: 0x131935, wireframe: true, fog: false }));
    rim.scale.copy(this.gem.scale);
    rim.position.copy(this.gem.position);
    g.add(post, band, this.gem, rim);
    for (const m of g.children) m.renderOrder = 2;
    g.visible = false;
    scene.add(g);
    this.mesh = g;
    const saved = logic.getBlob<{ x: number; z: number }>('pin');
    if (saved && Number.isFinite(saved.x)) this.set(saved);
  }

  set(at: { x: number; z: number } | null): void {
    this.at = at ? { x: at.x, z: at.z } : null;
    this.logic.setBlob('pin', this.at);
    this.mesh.visible = !!this.at;
    if (this.at) this.mesh.position.set(this.at.x, this.ground(this.at.x, this.at.z), this.at.z);
  }

  clear(): void {
    this.set(null);
  }

  update(dt: number, px: number, pz: number, cam: THREE.Vector3): void {
    if (!this.at) return;
    const d = Math.hypot(this.at.x - px, this.at.z - pz);
    if (d < REACH) {
      this.clear();
      return;
    }
    this.gem.rotation.y += dt * 1.4;
    // larger with distance from the lens, so far off it keeps a few pixels' width
    const dc = Math.hypot(this.at.x - cam.x, this.at.z - cam.z);
    const k = THREE.MathUtils.clamp(dc / 60, 1, 6);
    this.mesh.scale.setScalar(k);
  }
}
