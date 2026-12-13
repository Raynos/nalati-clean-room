// The lights on the ridge (order 8.1, chapter 13): while the dead come at the small mound's door a file of small
// pale lights stands along the Ridge of Riders, the Host watching; when the gold is laid down they go out one after
// another, from the valley's end of the ridge to the pass. One draw of a few points, seen from the door 200 m off
// and more, so each is a point of a set size on the screen, not a thing with a size in the world.

import * as THREE from 'three';
import { GHOST_PATHS } from '../world/layout.ts';
import { GOLD_TUNE, type GoldBeat } from './gold.ts';

const COUNT = 14;
/** How high over the ridge's ground a light is held, m: a rider's hand. */
const HELD = 2.3;

export class RidgeLights {
  readonly points: THREE.Points;
  private readonly colour: THREE.BufferAttribute;
  private readonly ground: (x: number, z: number) => number;
  private laid = false;
  private outT = 0;
  private time = 0;

  constructor(ground: (x: number, z: number) => number) {
    this.ground = ground;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3));
    this.colour = new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3);
    geo.setAttribute('color', this.colour);
    const mat = new THREE.PointsMaterial({ size: 5, sizeAttenuation: false, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    this.points.visible = false;
  }

  /** Each light at its place along the ridge's path, on the ground as it lies. */
  private lay(): void {
    const path = GHOST_PATHS[0], pos = this.points.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < COUNT; i++) {
      const p = path[Math.round(((i + 0.5) / COUNT) * (path.length - 1))];
      const x = p.x + Math.sin(i * 7.1) * 1.2, z = p.z + Math.cos(i * 4.3) * 1.2;
      pos.setXYZ(i, x, this.ground(x, z) + HELD + Math.sin(i * 2.9) * 0.25, z);
    }
    pos.needsUpdate = true;
    this.laid = true;
  }

  update(dt: number, beat: GoldBeat): void {
    const on = beat === 'door' || beat === 'ridge';
    this.points.visible = on;
    if (!on) {
      this.outT = 0;
      return;
    }
    if (!this.laid) this.lay();
    this.time += dt;
    this.outT = beat === 'ridge' ? this.outT + dt : 0;
    // light i goes out at its turn, over a third of a second; lit, it wavers as a flame held in the wind does
    for (let i = 0; i < COUNT; i++) {
      const at = ((i + 0.5) / COUNT) * GOLD_TUNE.lightsSecs * 0.9;
      const lit = 1 - Math.min(1, Math.max(0, (this.outT - at) / 0.35));
      const k = lit * (0.78 + 0.22 * Math.sin(this.time * (5.1 + (i % 5) * 0.9) + i * 1.7));
      this.colour.setXYZ(i, 0.82 * k * 2.2, 0.93 * k * 2.2, 1.0 * k * 2.2);
    }
    this.colour.needsUpdate = true;
  }
}
