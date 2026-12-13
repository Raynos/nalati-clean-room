// The snow lotus on the crown of the Snow Crag (order 8.6), as seen: Saussurea involucrata. A rosette of dark toothed
// leaves on the snow, and over it a globe of pale green-cream papery bracts, three rings of them cupped one inside
// the next, the dark flower heads just showing at its open top; a ring of frost on the snow round it. There until
// it is picked.

import * as THREE from 'three';
import { MeshBuilder, col, paintMaterial } from '../gfx/materials.ts';
import { SNOW_CRAG, snowBase } from '../game/data/climbs.ts';
import { LOTUS_AT } from './snow.ts';

export class SnowView {
  readonly group = new THREE.Group();

  constructor(heightAt: (x: number, z: number) => number) {
    const b = new MeshBuilder();
    const y = snowBase(heightAt) + SNOW_CRAG.top + 0.02;
    const leaf = col(0x4e6a48), bract = [col(0xc9d6a4), col(0xdbe2b8), col(0xeaecd0)];
    b.push().translate(LOTUS_AT.x, y, LOTUS_AT.z);
    // frost round it on the snow
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4, r = 0.2 + ((i * 37) % 10) * 0.012;
      b.push().translate(Math.sin(a) * r, 0.004, Math.cos(a) * r).scale(0.022, 0.006, 0.022).add(new THREE.IcosahedronGeometry(1, 0), col(0xffffff)).pop();
    }
    // the leaves: long, lying out on the snow, their tips up a little
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2 + (i % 2) * 0.12;
      b.push().rotate(0, a, 0).translate(0, 0.02, 0.1).rotate(-0.18, 0, 0).scale(0.03, 0.006, 0.11).add(new THREE.SphereGeometry(1, 6, 4), leaf).pop();
    }
    // the bracts: each ring stands steeper and closer than the one under it, closing to a globe
    const rings = [{ n: 8, out: 0.085, up: 0.06, tilt: 0.85, len: 0.1 }, { n: 7, out: 0.06, up: 0.12, tilt: 0.45, len: 0.1 }, { n: 5, out: 0.034, up: 0.17, tilt: 0.16, len: 0.085 }];
    rings.forEach((g, k) => {
      for (let i = 0; i < g.n; i++) {
        const a = (i / g.n) * Math.PI * 2 + k * 0.4;
        b.push().rotate(0, a, 0).translate(0, g.up, g.out).rotate(g.tilt, 0, 0).scale(0.048, g.len, 0.012).add(new THREE.SphereGeometry(1, 7, 5), (p, _n, out) => {
          // (paper-thin and paler to the tip, a green vein at the foot)
          out.copy(bract[k]).lerp(leaf, Math.max(0, -p.y) * 0.5).multiplyScalar(0.94 + 0.06 * Math.sin(p.x * 40));
        }).pop();
      }
    });
    // the flower heads, dark in the open top
    for (let i = 0; i < 5; i++) b.push().translate(Math.sin(i * 1.26) * 0.018, 0.225, Math.cos(i * 1.26) * 0.018).scale(0.014, 0.02, 0.014).add(new THREE.IcosahedronGeometry(1, 0), col(0x4a2a4a)).pop();
    b.pop();
    const mesh = new THREE.Mesh(b.build(), paintMaterial({ wrap: 0.5, brush: 0.05 }));
    mesh.name = 'snow-lotus';
    this.group.add(mesh);
  }

  update(growing: boolean): void {
    this.group.visible = growing;
  }
}
