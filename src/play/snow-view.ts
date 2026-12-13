// The snow lotus on the crown of the Snow Crag (order 8.6), as seen: a working stand-in until the graphics lane draws
// it (scratchpad notes-for-fable.md, "the Snow Crag"): a low rosette of pale felted leaves and a cream flower head,
// there until it is picked.

import * as THREE from 'three';
import { MeshBuilder, col, paintMaterial } from '../gfx/materials.ts';
import { SNOW_CRAG, snowBase } from '../game/data/climbs.ts';
import { LOTUS_AT } from './snow.ts';

export class SnowView {
  readonly group = new THREE.Group();

  constructor(heightAt: (x: number, z: number) => number) {
    const b = new MeshBuilder();
    const y = snowBase(heightAt) + SNOW_CRAG.top + 0.02;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      b.push().translate(LOTUS_AT.x + Math.sin(a) * 0.09, y + 0.04, LOTUS_AT.z + Math.cos(a) * 0.09).rotate(0.9, a, 0).scale(0.06, 0.015, 0.13).add(new THREE.SphereGeometry(1, 6, 4), col(0xcfd6c4)).pop();
    }
    b.push().translate(LOTUS_AT.x, y + 0.13, LOTUS_AT.z).scale(0.09, 0.1, 0.09).add(new THREE.SphereGeometry(1, 8, 6), col(0xf1ead2)).pop();
    const mesh = new THREE.Mesh(b.build(), paintMaterial({ wrap: 0.5, brush: 0.05 }));
    mesh.name = 'snow-lotus';
    this.group.add(mesh);
  }

  update(growing: boolean): void {
    this.group.visible = growing;
  }
}
