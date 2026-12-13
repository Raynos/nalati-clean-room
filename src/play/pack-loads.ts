// The camp's loads on their beasts' backs (order 7.5, pass 1): what each load of the move down is, roped over a pack
// saddle. A load is built about its beast's seat (y up, z the way he goes) and hung on his body there, so it goes
// where he goes. Five kinds, as src/game/move.ts LOADS names them: the felts rolled, the lattice walls folded with
// the roof poles along the flank, the door with the crown ring over it, the smith's anvil in panniers, the chests.

import * as THREE from 'three';
import { MeshBuilder, col, paintMaterial } from '../gfx/materials.ts';
import type { HorseBody } from '../actors/horse-body.ts';

export type LoadWhat = 'felt' | 'lattice' | 'door' | 'anvil' | 'chest';

const _y = new THREE.Vector3(0, 1, 0);
const _q = new THREE.Quaternion();
const _d = new THREE.Vector3();
const P3 = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

function rod(b: MeshBuilder, a: THREE.Vector3, c: THREE.Vector3, r: number, colour: THREE.Color, r1 = r): void {
  _d.subVectors(c, a);
  const len = _d.length();
  const g = new THREE.CylinderGeometry(r1, r, len, 6, 1);
  g.applyQuaternion(_q.setFromUnitVectors(_y, _d.normalize()));
  g.translate((a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2);
  b.add(g, colour);
}

/** A felt rolled and tied, lying along z at (x, y): `r` thick, `len` long, a tie near each end. */
function roll(b: MeshBuilder, x: number, y: number, z: number, r: number, len: number, felt: THREE.Color, tie: THREE.Color, across = false): void {
  b.push().translate(x, y, z).rotate(across ? 0 : Math.PI / 2, 0, across ? Math.PI / 2 : 0);
  b.add(new THREE.CylinderGeometry(r, r, len, 10, 1), (p, _n, out) => {
    // the spiral of the roll shows at its ends, and the felt is uneven along it
    out.copy(felt).multiplyScalar(0.9 + 0.1 * Math.sin(p.y * 23 + p.x * 9));
  });
  for (const s of [-1, 1]) b.push().translate(0, s * len * 0.32, 0).add(new THREE.CylinderGeometry(r + 0.006, r + 0.006, 0.035, 10, 1, true), tie).pop();
  b.pop();
}

function loadGeometry(what: LoadWhat, seed: number): THREE.BufferGeometry {
  const b = new MeshBuilder();
  const felts = [0xd6ccb4, 0xbdb39a, 0xa89a80, 0xc8bca0];
  const felt = (k: number): THREE.Color => col(felts[(Math.floor(seed * 4) + k) % 4]);
  const rope = col(0x5a4630), red = col(0x8e2a22), lath = col(0x7a3a26), lathD = col(0x5a2a1c), brass = col(0xc8a040), wood = col(0x6a4a30);
  // the pack saddle's pad under every load, and the two girth ropes over it
  b.push().translate(0, -0.03, -0.05).scale(0.62, 0.07, 1.0).add(new THREE.BoxGeometry(1, 1, 1), col(0x4a3a2c)).pop();
  const girths = (top: number): void => {
    for (const z of [-0.36, 0.26]) b.push().translate(0, top * 0.5 - 0.22, z).rotate(Math.PI / 2, 0, 0).scale(1.06, 1, (top + 0.5) / 1.2).add(new THREE.TorusGeometry(0.6, 0.016, 4, 16), rope).pop();
  };
  if (what === 'felt') {
    for (const s of [-1, 1]) {
      roll(b, s * 0.43, -0.14, -0.05, 0.215, 1.08, felt(s > 0 ? 0 : 1), red);
      roll(b, s * 0.36, 0.2, -0.08, 0.17, 0.98, felt(s > 0 ? 2 : 0), rope);
    }
    b.push().translate(0, 0.14, -0.05).scale(0.5, 0.2, 1.0).add(new THREE.BoxGeometry(1, 1, 1), felt(3)).pop();
    roll(b, 0, 0.42, -0.1, 0.18, 0.95, felt(1), red, true);
    girths(0.62);
  } else if (what === 'lattice') {
    // the wall's sections folded flat, one a flank, their laths' ends showing; the roof poles above them, long past his tail
    for (const s of [-1, 1]) {
      b.push().translate(s * 0.44, -0.05, -0.05).scale(0.17, 0.74, 1.28).add(new THREE.BoxGeometry(1, 1, 1), lath).pop();
      for (let i = 0; i < 7; i++) b.push().translate(s * 0.53, -0.05, -0.6 + i * 0.185).rotate(0.5, 0, 0).scale(0.012, 0.86, 0.03).add(new THREE.BoxGeometry(1, 1, 1), lathD).pop();
      for (let i = 0; i < 7; i++) {
        const o = (i % 4) * 0.045, u = Math.floor(i / 4) * 0.05;
        rod(b, P3(s * (0.4 + o), 0.36 + u, 0.72), P3(s * (0.36 + o), 0.72 + u, -1.55 - (i % 3) * 0.08), 0.017, i % 3 ? red : lath);
      }
    }
    roll(b, 0, 0.42, 0.05, 0.16, 0.8, felt(0), rope, true);
    girths(0.6);
  } else if (what === 'door') {
    // the door on his near side, its panels painted; the frame's posts and the door felt on the other; the crown
    // ring of the roof upright across his back
    b.push().translate(-0.46, 0.02, -0.05);
    b.push().scale(0.07, 0.82, 1.42).add(new THREE.BoxGeometry(1, 1, 1), red).pop();
    for (const z of [-0.36, 0.36]) {
      b.push().translate(-0.04, 0, z).scale(0.02, 0.6, 0.52).add(new THREE.BoxGeometry(1, 1, 1), col(0x2e5a5a)).pop();
      b.push().translate(-0.052, 0, z).rotate(Math.PI / 4, 0, 0).scale(0.01, 0.22, 0.22).add(new THREE.BoxGeometry(1, 1, 1), brass).pop();
    }
    b.pop();
    for (let i = 0; i < 3; i++) rod(b, P3(0.42 + i * 0.05, -0.3 + i * 0.09, -0.8), P3(0.42 + i * 0.05, -0.3 + i * 0.09, 0.7), 0.035, i === 1 ? red : wood);
    roll(b, 0.44, 0.12, -0.05, 0.16, 1.0, felt(0), red);
    b.push().translate(0, 0.74, -0.1);
    b.add(new THREE.TorusGeometry(0.6, 0.04, 6, 22), lath);
    for (const t of [-0.2, 0, 0.2]) {
      rod(b, P3(-0.59, t * 1.2, 0), P3(0.59, t * 1.2, 0.0), 0.016, lathD);
      rod(b, P3(t * 1.2, -0.59, 0), P3(t * 1.2, 0.59, 0), 0.016, lathD);
    }
    b.pop();
    girths(0.5);
  } else if (what === 'anvil') {
    // a pannier a flank: the anvil's horn out of one, the hammers' hafts and the bellows out of the other, sacks on top
    const basket = col(0x9a7a4a), iron = col(0x2a2a2e), hide = col(0x5a3a24);
    for (const s of [-1, 1]) {
      b.push().translate(s * 0.44, -0.12, -0.05).scale(1, 1, 1.5).add(new THREE.CylinderGeometry(0.25, 0.2, 0.56, 10, 3, true), (p, _n, out) => {
        out.copy(basket).multiplyScalar(0.82 + 0.18 * Math.abs(Math.sin(p.y * 40)));
      }).pop();
      b.push().translate(s * 0.44, 0.16, -0.05).scale(1, 1, 1.5).add(new THREE.TorusGeometry(0.25, 0.02, 4, 12).rotateX(Math.PI / 2), col(0x7a5a34)).pop();
    }
    b.push().translate(-0.44, 0.2, -0.05).scale(0.2, 0.16, 0.42).add(new THREE.BoxGeometry(1, 1, 1), iron).pop();
    b.push().translate(-0.44, 0.2, 0.3).rotate(Math.PI / 2, 0, 0).add(new THREE.ConeGeometry(0.075, 0.26, 7), iron).pop();
    for (let i = 0; i < 3; i++) rod(b, P3(0.4 + i * 0.05, 0.0, -0.2 + i * 0.12), P3(0.42 + i * 0.07, 0.52 + i * 0.05, -0.34 + i * 0.16), 0.016, wood);
    b.push().translate(0.46, 0.2, 0.22).rotate(0.3, 0, 0.2).scale(0.3, 0.1, 0.4).add(new THREE.SphereGeometry(1, 8, 6), hide).pop();
    for (const z of [-0.3, 0.16]) b.push().translate(0, 0.2, z).scale(0.34, 0.2, 0.26).add(new THREE.SphereGeometry(1, 9, 7), col(z < 0 ? 0x8a7450 : 0x9a8660)).pop();
    girths(0.42);
  } else {
    // a painted chest a flank, bound in brass; a carpet rolled over them, and the kettle tied on behind
    for (const s of [-1, 1]) {
      b.push().translate(s * 0.45, -0.08, -0.05);
      b.push().scale(0.34, 0.44, 0.76).add(new THREE.BoxGeometry(1, 1, 1), red).pop();
      for (const z of [-0.26, 0.26]) b.push().translate(0, 0, z).scale(0.35, 0.45, 0.045).add(new THREE.BoxGeometry(1, 1, 1), brass).pop();
      b.push().translate(0, 0.13, 0).scale(0.352, 0.014, 0.77).add(new THREE.BoxGeometry(1, 1, 1), col(0x4a1a14)).pop();
      b.push().translate(s * 0.176, 0.06, 0).scale(0.012, 0.09, 0.07).add(new THREE.BoxGeometry(1, 1, 1), brass).pop();
      b.pop();
    }
    b.push().translate(0, 0.34, -0.05).rotate(Math.PI / 2, 0, 0).add(new THREE.CylinderGeometry(0.17, 0.17, 1.1, 10, 6), (p, _n, out) => {
      const band = Math.floor((p.y + 0.55) * 9) % 3;
      out.set(band === 0 ? 0x7a1e1a : band === 1 ? 0x2e3a5a : 0xd8c8a0);
    }).pop();
    b.push().translate(0.2, 0.12, -0.72).scale(1, 0.8, 1).add(new THREE.SphereGeometry(0.14, 9, 7), col(0x2e2a28)).pop();
    girths(0.5);
  }
  return b.build();
}

/** The gold's two saddle-bags, behind the saddle: woven bags heavy on either flank, a strap over his back, a plaque showing under each flap. */
function bagsGeometry(): THREE.BufferGeometry {
  const b = new MeshBuilder();
  const weave = (p: THREE.Vector3, _n: THREE.Vector3, out: THREE.Color): void => {
    const band = Math.floor((p.y + 2) * 14) % 4;
    out.set(band === 0 ? 0x2e3a5a : band === 2 ? 0xc8b890 : 0x7a1e1a);
  };
  const strap = col(0x4a3220), gold = col(0xe0b040), flap = col(0x5a1612);
  b.push().translate(0, 0.02, -0.5).scale(0.62, 0.035, 0.3).add(new THREE.BoxGeometry(1, 1, 1), strap).pop();
  for (const s of [-1, 1]) {
    b.push().translate(s * 0.4, -0.22, -0.5);
    b.push().scale(0.15, 0.24, 0.2).add(new THREE.SphereGeometry(1, 9, 7), weave).pop();
    b.push().translate(s * 0.07, 0.1, 0).rotate(0, 0, s * -0.25).scale(0.05, 0.14, 0.19).add(new THREE.SphereGeometry(1, 8, 6), flap).pop();
    b.push().translate(s * 0.125, -0.02, 0).rotate(0, 0, Math.PI / 2).add(new THREE.CylinderGeometry(0.05, 0.05, 0.012, 9, 1), gold).pop();
    b.pop();
  }
  return b.build();
}

let material: THREE.Material | null = null;

/** The load `what`, hung on this beast's body at his seat. Call once his body is placed; it goes with his body from then on. */
export function packLoad(body: HorseBody, what: LoadWhat, seed = 0): THREE.Mesh {
  material ??= paintMaterial({ wrap: 0.5, brush: 0.2, brushScale: 3 });
  const mesh = new THREE.Mesh(loadGeometry(what, seed), material);
  mesh.castShadow = true;
  // the seat in his body's own space, read once as he stands
  body.root.updateWorldMatrix(true, true);
  body.seat(mesh.position, mesh.quaternion);
  body.root.worldToLocal(mesh.position);
  mesh.quaternion.premultiply(body.root.getWorldQuaternion(_q).invert());
  body.root.add(mesh);
  return mesh;
}

/** The gold in two saddle-bags behind this horse's saddle (order 8.1, the carry). */
export function saddleBags(body: HorseBody): THREE.Mesh {
  material ??= paintMaterial({ wrap: 0.5, brush: 0.2, brushScale: 3 });
  const mesh = new THREE.Mesh(bagsGeometry(), material);
  mesh.castShadow = true;
  body.root.updateWorldMatrix(true, true);
  body.seat(mesh.position, mesh.quaternion);
  body.root.worldToLocal(mesh.position);
  mesh.quaternion.premultiply(body.root.getWorldQuaternion(_q).invert());
  body.root.add(mesh);
  return mesh;
}
