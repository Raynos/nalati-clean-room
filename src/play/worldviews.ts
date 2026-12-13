// Things in the world the director knows about and the rider can use: the
// camp's archery butts, quest pickups (lost lambs, wish-ribbons, petroglyph
// stones, raider caches, snow lotus, eagle feathers) with their beacons, and
// every fire: flames, sparks and smoke.

import * as THREE from 'three';
import type { Engine } from '../core/engine.ts';
import type { Physics } from '../core/physics.ts';
import { globalUniforms } from '../gfx/globals.ts';
import { MeshBuilder, col, paintMaterial } from '../gfx/materials.ts';
import { P } from '../gfx/particles.ts';
import type { Fx } from '../gfx/fx.ts';
import { QuadMesh, newAnim } from '../actors/quadruped.ts';
import type { Director } from './director.ts';
import type { PickupState } from './director-types.ts';
import { SHEEP } from './skyviews.ts';

const rnd = (a = 1): number => (Math.random() * 2 - 1) * a;
const r01 = (): number => Math.random();

/** A pole between two points. */
function pole(b: MeshBuilder, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, r: number, c: THREE.Color, sides = 6): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dy, dz);
  b.push()
    .translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
    .rotate(Math.acos(dy / len), Math.atan2(dx, dz), 0)
    .add(new THREE.CylinderGeometry(r * 0.85, r, len, sides), c)
    .pop();
}

/** A straw round on a tripod, painted face toward +z, centre at the origin. */
/**
 * A mark of the long lane (order 4.5): a round of white felt on one tall pole, a red ring and a dark eye on its face
 * (the face is as wide as the straw butt's, so the same shot hits it), a red felt edge, two tassels under it, and a
 * long red pennant at the pole's head, which is what is seen first at the gallop.
 */
function laneMarkGeometry(drop: number): THREE.BufferGeometry {
  const b = new MeshBuilder();
  const felt = col(0xe9e3d2), red = col(0xb5301f), dark = col(0x2a2420), wood = col(0x5a3f28);
  b.push().rotate(Math.PI / 2, 0, 0).add(new THREE.CylinderGeometry(0.63, 0.63, 0.1, 22), (p, _n, out) => out.copy(red).multiplyScalar(0.85 + 0.15 * Math.sin(p.x * 23 + p.y * 19))).pop();
  const R = [0.57, 0.4, 0.27, 0.12, 0];
  const C = [felt, red, felt, dark];
  const N = 24;
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < N; j++) {
      const a0 = (j / N) * Math.PI * 2, a1 = ((j + 1) / N) * Math.PI * 2;
      const o0 = b.vert(Math.cos(a0) * R[i], Math.sin(a0) * R[i], 0.056, 0, 0, 1, C[i]);
      const o1 = b.vert(Math.cos(a1) * R[i], Math.sin(a1) * R[i], 0.056, 0, 0, 1, C[i]);
      const i1 = b.vert(Math.cos(a1) * R[i + 1], Math.sin(a1) * R[i + 1], 0.056, 0, 0, 1, C[i]);
      const i0 = b.vert(Math.cos(a0) * R[i + 1], Math.sin(a0) * R[i + 1], 0.056, 0, 0, 1, C[i]);
      b.quad(o0, o1, i1, i0);
    }
  }
  // the pole, behind the felt, from the ground to well over it; a cross-piece the felt is lashed to
  pole(b, 0, -drop, -0.09, 0, 2.5, -0.09, 0.045, wood);
  pole(b, -0.5, 0.05, -0.08, 0.5, 0.05, -0.08, 0.028, wood);
  b.push().translate(0, 2.52, -0.09).scale(0.07, 0.09, 0.07).add(new THREE.IcosahedronGeometry(1, 0), col(0xd09a3c), [0, 0.35]).pop();
  // the pennant: a long red tongue from the pole's head, seen from both sides, sagging to its tip
  for (const s of [-1, 1]) {
    const a = b.vert(0.04, 2.44, -0.09, 0, 0, s, red), c = b.vert(0.04, 2.0, -0.09, 0, 0, s, red);
    const m0 = b.vert(0.62, 2.26, -0.09, 0, 0, s, red), m1 = b.vert(0.62, 2.02, -0.09, 0, 0, s, red);
    const tip = b.vert(1.25, 1.96, -0.09, 0, 0, s, col(0xe6b83a));
    if (s > 0) { b.quad(c, m1, m0, a); b.tri(m1, tip, m0); } else { b.quad(a, m0, m1, c); b.tri(m0, tip, m1); }
  }
  // two tassels under the felt
  for (const x of [-0.3, 0.3]) {
    pole(b, x, -0.56, 0, x, -0.86, 0.02, 0.012, red, 4);
    b.push().translate(x, -0.9, 0.02).scale(0.045, 0.08, 0.045).add(new THREE.IcosahedronGeometry(1, 0), red).pop();
  }
  return b.build();
}

function buttGeometry(drop: number): THREE.BufferGeometry {
  const b = new MeshBuilder();
  b.push().rotate(Math.PI / 2, 0, 0).add(new THREE.CylinderGeometry(0.63, 0.63, 0.3, 22), (p, _n, out) => out.set(0xc8a45c).multiplyScalar(0.82 + 0.18 * Math.sin(p.x * 31 + p.y * 17))).pop();
  const R = [0.6, 0.47, 0.34, 0.21, 0.09, 0];
  const C = [0xe8e2d0, 0x2a2622, 0x3f6fa8, 0xb53a2c, 0xe6b83a];
  const N = 24;
  for (let i = 0; i < 5; i++) {
    const c = col(C[i]);
    for (let j = 0; j < N; j++) {
      const a0 = (j / N) * Math.PI * 2;
      const a1 = ((j + 1) / N) * Math.PI * 2;
      const o0 = b.vert(Math.cos(a0) * R[i], Math.sin(a0) * R[i], 0.156, 0, 0, 1, c);
      const o1 = b.vert(Math.cos(a1) * R[i], Math.sin(a1) * R[i], 0.156, 0, 0, 1, c);
      const i1 = b.vert(Math.cos(a1) * R[i + 1], Math.sin(a1) * R[i + 1], 0.156, 0, 0, 1, c);
      const i0 = b.vert(Math.cos(a0) * R[i + 1], Math.sin(a0) * R[i + 1], 0.156, 0, 0, 1, c);
      b.quad(o0, o1, i1, i0);
    }
  }
  const wood = col(0x5a3f28);
  pole(b, -0.5, -drop, 0.18, -0.2, 0.58, -0.14, 0.035, wood);
  pole(b, 0.5, -drop, 0.18, 0.2, 0.58, -0.14, 0.035, wood);
  pole(b, 0, -drop, -0.75, 0, 0.6, -0.14, 0.035, wood);
  pole(b, -0.36, -0.36, -0.16, 0.36, -0.36, -0.16, 0.028, wood);
  return b.build();
}

const BEAM: Record<string, number> = { lamb: 0xfff0c8, ribbon: 0xff9a8a, petroglyph: 0xffc27a, cache: 0xffd060, snow_lotus: 0xbfe6ff, feather: 0xffe6a8 };

function pickupGeometry(kind: string, variant: number): THREE.BufferGeometry {
  const b = new MeshBuilder();
  const ico = new THREE.IcosahedronGeometry(1, 0);
  const box = new THREE.BoxGeometry(1, 1, 1);
  if (kind === 'cache') {
    // an iron-bound chest half hidden in a little cairn
    const stone = col(0x7c766e);
    b.push().translate(-0.42, 0.1, 0.12).scale(0.3, 0.2, 0.26).add(ico, stone).pop();
    b.push().translate(0.44, 0.08, -0.1).rotate(0, 1, 0).scale(0.26, 0.17, 0.22).add(ico, col(0x8a847a)).pop();
    b.push().translate(0.1, 0.06, 0.34).rotate(0, 2, 0).scale(0.22, 0.13, 0.18).add(ico, col(0x6e6860)).pop();
    b.push().translate(0, 0.22, 0).scale(0.72, 0.36, 0.44).add(box, col(0x6b4a2a)).pop();
    b.push().translate(0, 0.39, 0).rotate(0, 0, Math.PI / 2).scale(0.55, 1, 1).add(new THREE.CylinderGeometry(0.225, 0.225, 0.73, 12), col(0x7a5632)).pop();
    for (const x of [-0.26, 0.26]) b.push().translate(x, 0.26, 0).scale(0.06, 0.46, 0.47).add(box, col(0x2e2a28)).pop();
    b.push().translate(0, 0.36, 0.23).scale(0.09, 0.11, 0.04).add(box, col(0xf0c040), [0, 0.6]).pop();
  } else if (kind === 'petroglyph') {
    // a standing stone with an ochre ibex and a sun scratched into its face
    b.push().translate(0, 0.62, 0).rotate(0.04, 0, 0.05).scale(0.52, 0.7, 0.16).add(new THREE.IcosahedronGeometry(1, 1), (p, _n, out) => out.set(0x7d766c).multiplyScalar(0.85 + 0.2 * Math.sin(p.x * 9 + p.y * 7))).pop();
    const och = col(0xb4532a);
    const line = (x0: number, y0: number, x1: number, y1: number): void => pole(b, x0, y0, 0.158, x1, y1, 0.158, 0.014, och, 4);
    line(-0.18, 0.62, 0.14, 0.64);
    line(-0.16, 0.62, -0.2, 0.44);
    line(-0.06, 0.63, -0.04, 0.45);
    line(0.06, 0.64, 0.04, 0.46);
    line(0.13, 0.64, 0.17, 0.46);
    line(0.14, 0.64, 0.22, 0.76);
    line(0.22, 0.76, 0.3, 0.74);
    line(0.21, 0.77, 0.12, 0.92);
    line(0.12, 0.92, 0.0, 0.96);
    line(0.23, 0.77, 0.18, 0.95);
    line(-0.18, 0.62, -0.24, 0.68);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      line(-0.14 + Math.cos(a) * 0.05, 1.0 + Math.sin(a) * 0.05, -0.14 + Math.cos(a) * 0.1, 1.0 + Math.sin(a) * 0.1);
    }
  } else if (kind === 'ribbon') {
    // a wish-ribbon snagged on a dry stem, streaming downwind
    const tint = [0xd43a30, 0x2f6fd0, 0xf0c63a, 0xf2efe6][variant % 4];
    pole(b, 0, 0, 0, 0.08, 0.95, 0.04, 0.016, col(0x6a5a40), 5);
    const seg = 8;
    const c = col(tint);
    let prevA = -1;
    let prevB = -1;
    for (let i = 0; i <= seg; i++) {
      const t = i / seg;
      const x = 0.08 + t * 0.95;
      const y = 0.92 - t * t * 0.18 + Math.sin(t * 7) * 0.03;
      const a = b.vert(x, y + 0.055, 0.04 + Math.sin(t * 5) * 0.05, 0, 0, 1, c, t * t * 1.4, 0);
      const d = b.vert(x, y - 0.055, 0.04 + Math.sin(t * 5 + 0.6) * 0.05, 0, 0, 1, c, t * t * 1.4, 0);
      if (prevA >= 0) b.quad(prevA, prevB, d, a);
      prevA = a;
      prevB = d;
    }
  } else if (kind === 'snow_lotus') {
    // pale cupped petals round a golden heart, low among dark leaves
    const leaf = col(0x4c7a4a);
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2;
      b.push().translate(Math.cos(a) * 0.16, 0.05, Math.sin(a) * 0.16).rotate(0.25, -a + Math.PI / 2, 0).scale(0.07, 0.015, 0.2).add(ico, leaf).pop();
    }
    pole(b, 0, 0, 0, 0, 0.2, 0, 0.02, col(0x5c8a52), 5);
    for (let ring = 0; ring < 2; ring++) {
      const n = ring ? 6 : 8;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + ring * 0.4;
        const tilt = ring ? 1.05 : 0.6;
        b.push().translate(Math.cos(a) * 0.05, 0.24 + ring * 0.03, Math.sin(a) * 0.05).rotate(-tilt, -a + Math.PI / 2, 0).translate(0, 0, 0.1)
          .scale(0.055, 0.012, 0.13).add(ico, col(ring ? 0xf6f2e4 : 0xdfe8dc), [0, 0.12]).pop();
      }
    }
    b.push().translate(0, 0.29, 0).scale(0.05, 0.04, 0.05).add(ico, col(0xf2c84a), [0, 0.7]).pop();
  } else if (kind === 'feather') {
    // one great flight feather standing in the stones
    b.push().translate(-0.1, 0.05, 0.05).scale(0.14, 0.08, 0.12).add(ico, col(0x807a70)).pop();
    b.push().translate(0.1, 0.04, -0.04).scale(0.11, 0.07, 0.1).add(ico, col(0x6e6860)).pop();
    pole(b, 0, 0.02, 0, 0.1, 0.74, 0, 0.008, col(0xe8dcc0), 4);
    const seg = 7;
    let pa = -1;
    let pb = -1;
    for (let i = 0; i <= seg; i++) {
      const t = i / seg;
      const w = Math.sin(Math.min(1, t * 1.15) * Math.PI) * 0.075 + 0.006;
      const cx = 0.02 + t * 0.085;
      const y = 0.16 + t * 0.6;
      const c = col(0x3a281a).lerp(col(0xdccfb4), Math.max(0, 1 - t * 2.4));
      const a = b.vert(cx - w, y, 0, 0, 0, 1, c);
      const d = b.vert(cx + w * 0.7, y + 0.02, 0, 0, 0, 1, c);
      if (pa >= 0) b.quad(pa, pb, d, a);
      pa = a;
      pb = d;
    }
  } else if (kind === 'wall' || kind === 'tune' || kind === 'wormwood' || kind === 'thyme' || kind === 'buckthorn' || kind === 'currant') {
    foundGeometry(b, kind, variant, ico, box);
  }
  return b.build();
}

/**
 * The finds of orders 5.9 and 5.12a, each as itself in the grass: a thing good enough for your yurt's wall (a copper
 * pot, a horn cup, a bridle on a forked stick), a herder's stone with his flute and his cap left on it, and the four
 * plants picked from the saddle (wormwood's grey tufts, thyme's purple cushions, buckthorn in orange berry, a
 * currant in black). Built once a kind, about what the placements say: 0.6 m, 1.5 m, 1 m.
 */
function foundGeometry(b: MeshBuilder, kind: string, variant: number, ico: THREE.BufferGeometry, box: THREE.BufferGeometry): void {
  let seed = 7 + kind.length * 31 + variant * 17;
  const r = (): number => ((seed = (seed * 16807) % 2147483647) & 0xffff) / 0xffff;
  if (kind === 'wall') {
    // on a boulder that stands over the grass, so it is not lost in it
    b.push().translate(0, 0.22, 0).rotate(0.04, 0.5, 0.03).scale(0.46, 0.3, 0.38).add(new THREE.IcosahedronGeometry(1, 1), col(0x8a847a)).pop();
    b.push().translate(0.4, 0.1, 0.2).rotate(0, 1.1, 0).scale(0.22, 0.14, 0.18).add(ico, col(0x7a746a)).pop();
    b.push().translate(0, 0.36, 0);
    if (variant === 0) {
      // a copper pot with two ears
      const copper = col(0xc2702c);
      b.push().translate(0, 0.3, 0).add(new THREE.CylinderGeometry(0.2, 0.15, 0.3, 10), copper, [0, 0.25]).pop();
      b.push().translate(0, 0.45, 0).rotate(Math.PI / 2, 0, 0).add(new THREE.TorusGeometry(0.2, 0.022, 5, 12), col(0xd8924a), [0, 0.3]).pop();
      b.push().translate(0, 0.44, 0).add(new THREE.CylinderGeometry(0.18, 0.18, 0.01, 10), col(0x2a1a12)).pop();
      for (const s of [-1, 1]) b.push().translate(s * 0.215, 0.34, 0).rotate(0, 0, 0).add(new THREE.TorusGeometry(0.05, 0.012, 4, 8), col(0x3a3230)).pop();
    } else if (variant === 1) {
      // a horn cup, rimmed in silver, lying on its side
      // (it lies along the boulder's top, its curve flat on the stone: the boulder's crown is 0.52 m up)
      let px = -0.24, py = 0.175, pz = -0.06;
      for (let i = 0; i < 5; i++) {
        const t = i / 5, a = 0.15 + t * 0.9;
        const nx = px + Math.cos(a) * 0.1, ny = py - 0.011, nz = pz + Math.sin(a) * 0.1 * 0.7;
        pole(b, px, py, pz, nx, ny, nz, 0.075 - t * 0.055, col(0xe9dcb8).lerp(col(0x4a3524), t * t), 7);
        px = nx;
        py = ny;
        pz = nz;
      }
      b.push().translate(-0.245, 0.175, -0.06).rotate(0, 0, Math.PI / 2).add(new THREE.CylinderGeometry(0.082, 0.082, 0.03, 9), col(0xd6d8dc), [0, 0.35]).pop();
    } else {
      // a bridle hung on a forked stick: red straps, brass rings
      pole(b, 0, 0.1, 0, 0.03, 0.78, 0, 0.022, col(0x5a3d26), 5);
      pole(b, 0.03, 0.62, 0, 0.16, 0.8, 0, 0.016, col(0x5a3d26), 5);
      const red = col(0xa3271c);
      b.push().translate(0.05, 0.56, 0.02).rotate(0, 0, 0.2).scale(1, 1.5, 1).add(new THREE.TorusGeometry(0.11, 0.014, 4, 12), red).pop();
      b.push().translate(0.02, 0.5, 0.03).rotate(0, 0.9, 0.1).scale(1, 1.25, 1).add(new THREE.TorusGeometry(0.1, 0.012, 4, 12), red).pop();
      pole(b, 0.05, 0.4, 0.03, 0.12, 0.16, 0.12, 0.01, red, 4);
      pole(b, 0.0, 0.4, 0.03, -0.1, 0.14, 0.1, 0.01, red, 4);
      for (const [x, y] of [[0.05, 0.4], [-0.01, 0.42]]) b.push().translate(x, y, 0.04).add(new THREE.TorusGeometry(0.028, 0.008, 4, 8), col(0xe0a83a), [0, 0.5]).pop();
    }
    b.pop();
  } else if (kind === 'tune') {
    // the herder's stone, his felt folded on it, his flute across the felt and his white cap beside it
    // (a broad stone with a flat crown, 0.5 m up; the felt lies into it and hangs over its edge, it is not a box set
    // on a ball)
    b.push().translate(0, 0.2, 0).rotate(0.03, 0.4, 0.02).scale(0.62, 0.3, 0.52).add(new THREE.IcosahedronGeometry(1, 2), col(0x7d776d)).pop();
    b.push().translate(-0.6, 0.1, 0.3).rotate(0, 1.3, 0).scale(0.26, 0.13, 0.2).add(ico, col(0x8a847a)).pop();
    b.push().translate(0, 0.478, 0).rotate(0, 0.4, 0).scale(0.46, 0.035, 0.34).add(box, col(0xa3271c)).pop();
    b.push().translate(0, 0.498, 0).rotate(0, 0.4, 0).scale(0.4, 0.02, 0.28).add(box, col(0xe2d5b2)).pop();
    // (the felt's ends hang down the stone's sides)
    b.push().rotate(0, 0.4, 0).translate(0.265, 0.4, 0).rotate(0, 0, -1.0).scale(0.035, 0.2, 0.34).add(box, col(0xa3271c)).pop();
    b.push().rotate(0, 0.4, 0).translate(-0.265, 0.4, 0).rotate(0, 0, 1.0).scale(0.035, 0.2, 0.34).add(box, col(0xa3271c)).pop();
    pole(b, -0.3, 0.522, 0.1, 0.32, 0.522, -0.12, 0.014, col(0xd9b46a), 6);
    for (let i = 0; i < 4; i++) b.push().translate(0.02 + i * 0.07, 0.537, -0.012 - i * 0.025).scale(0.008, 0.004, 0.008).add(ico, col(0x2a1a12)).pop();
    b.push().translate(0.12, 0.605, 0.1).add(new THREE.ConeGeometry(0.1, 0.17, 8), col(0xf2ecdc)).pop();
    b.push().translate(0.12, 0.525, 0.1).add(new THREE.CylinderGeometry(0.14, 0.14, 0.03, 8), col(0x1c1a18)).pop();
  } else if (kind === 'wormwood') {
    // grey-green tufts: a clump of thin upright stems, each feathered, paler at the tip
    for (let i = 0; i < 16; i++) {
      const a = r() * 6.283, d = r() * 0.2, h = 0.3 + r() * 0.28;
      const x = Math.cos(a) * d, z = Math.sin(a) * d, lx = Math.cos(a) * 0.3, lz = Math.sin(a) * 0.3;
      pole(b, x, 0, z, x + lx * h * 0.6, h, z + lz * h * 0.6, 0.009, col(0x8e9a84), 4);
      for (let j = 1; j <= 4; j++) {
        const t = j / 4.5;
        // (the leaves stand up along the stem, a feathered spike, not rungs)
        for (let q = 0; q < 2; q++) {
          b.push().translate(x + lx * h * 0.6 * t, h * t, z + lz * h * 0.6 * t).rotate(-1.0 - r() * 0.3, r() * 6.283, 0).translate(0, 0, 0.03).scale(0.016, 0.01, 0.05 * (1.2 - t * 0.5))
            .add(ico, col(0x7f8f7a).lerp(col(0xb2bfa8), t), [0, 0.04]).pop();
        }
      }
    }
  } else if (kind === 'thyme') {
    // purple cushions on dry ground: low green domes thick with flower, on a slab of pale rock that stands out of
    // the grass
    b.push().translate(0, 0.12, 0).rotate(0.03, 0.3, 0.02).scale(0.52, 0.2, 0.46).add(new THREE.IcosahedronGeometry(1, 1), col(0x9a948a)).pop();
    for (const [x, z, s, y0] of [[0, 0, 1, 0.3], [0.3, 0.12, 0.7, 0.24], [-0.22, 0.24, 0.6, 0.25], [-0.12, -0.28, 0.55, 0.25]]) {
      b.push().translate(x, y0, z).scale(0.24 * s, 0.11 * s, 0.22 * s).add(new THREE.IcosahedronGeometry(1, 1), col(0x56733f)).pop();
      for (let i = 0; i < 26 * s; i++) {
        const a = r() * 6.283, e = r() * 1.2;
        b.push().translate(x + Math.cos(a) * Math.sin(e) * 0.235 * s, y0 + Math.cos(e) * 0.118 * s, z + Math.sin(a) * Math.sin(e) * 0.215 * s).scale(0.026, 0.02, 0.026)
          .add(ico, col(r() < 0.3 ? 0xc79ae0 : 0x9a55c4), [0, 0.3]).pop();
      }
    }
  } else {
    // a bush about a metre high: buckthorn, thorny, narrow silver leaves and orange berries packed along the wood;
    // a currant, broad green leaves and strings of black berries
    const buck = kind === 'buckthorn';
    const wood = col(buck ? 0x6b5f52 : 0x5a4030);
    for (let i = 0; i < (buck ? 7 : 6); i++) {
      const a = (i / (buck ? 7 : 6)) * 6.283 + r(), lean = 0.25 + r() * 0.35, h = (buck ? 0.85 : 0.65) + r() * 0.3;
      const tx = Math.cos(a) * lean * h, tz = Math.sin(a) * lean * h;
      pole(b, Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05, tx, h, tz, 0.016, wood, 5);
      for (let j = 2; j <= 9; j++) {
        const t = j / 9.5;
        const x = tx * t, y = h * t, z = tz * t, la = r() * 6.283;
        if (buck) {
          b.push().translate(x, y, z).rotate(0.5, la, 0).translate(0, 0, 0.07).scale(0.014, 0.008, 0.075).add(ico, col(0x8fa08a).lerp(col(0xb9c4b0), r()), [0, 0.05]).pop();
          if (j > 3) for (let q = 0; q < 3; q++) b.push().translate(x + (r() - 0.5) * 0.06, y + (r() - 0.5) * 0.05, z + (r() - 0.5) * 0.06).scale(0.026, 0.026, 0.026).add(ico, col(r() < 0.5 ? 0xf2901c : 0xe6701a), [0, 0.45]).pop();
        } else {
          // (leaves every way about the wood, tilted each its own way, so the bush is a round mass and not shelves)
          for (let q = 0; q < 4; q++) {
            b.push().translate(x + (r() - 0.5) * 0.12, y + (r() - 0.5) * 0.1, z + (r() - 0.5) * 0.12).rotate(-0.5 + r() * 1.4, la + q * 1.57 + r(), (r() - 0.5) * 1.2).translate(0, 0, 0.07)
              .scale(0.075, 0.012, 0.085).add(ico, col(0x356b33).lerp(col(0x62a04c), r())).pop();
          }
          if (j % 2 === 0) for (let q = 0; q < 5; q++) b.push().translate(x + Math.cos(la) * 0.13, y - 0.02 - q * 0.036, z + Math.sin(la) * 0.13).scale(0.027, 0.027, 0.027).add(ico, col(0x1a0f22), [0, 0.12]).pop();
        }
      }
    }
  }
}

interface FireLike {
  x: number;
  y: number;
  z: number;
  size?: number;
  kind?: 'fire' | 'torch' | 'forge';
}

interface Item {
  p: PickupState;
  mesh: THREE.Mesh | null;
  twinkle: number;
}

/** Smoke leaves at this fraction of the wind's speed (V1 sent it east at 0.35 m/s, whatever the weather). */
const SMOKE_CARRY = 0.25;

export class WorldViews {
  readonly group = new THREE.Group();
  /** Distance to the nearest burning fire (for the crackle). */
  fireDist = 999;
  private director: Director;
  private fx: Fx;
  private items: Item[] = [];
  private lambs: QuadMesh;
  private anim = newAnim();
  private beams: THREE.InstancedMesh;
  private tint: THREE.InstancedBufferAttribute;
  private m = new THREE.Matrix4();
  private acc = new Float32Array(256);
  private time = 0;
  /** The waterfall's lip and foot (set by the game): mist boils where it strikes and drifts off the pool. */
  fall: { top: THREE.Vector3; foot: THREE.Vector3 } | null = null;
  private fallAcc = 0;
  /** how far a find's own mesh is drawn, m: 70 on the phone, where the zone's worst camera was over 200 draws */
  private pickupR = Infinity;

  constructor(engine: Engine, physics: Physics, director: Director, fx: Fx) {
    this.director = director;
    this.fx = fx;

    if (engine.quality.tier === 'phone') this.pickupR = 70;
    // ---- archery butts (their colliders are part of the solid world: play/solids.ts)
    void physics;
    const mat = paintMaterial({ wrap: 0.4, brush: 0.2, brushScale: 3 });
    // (the long lane's marks are felt on a pole under a pennant, to be told from the camp's straw butts at 40 m)
    // one instanced mesh a kind: the camp's seven butts were seven draws and their shadows (the load lane)
    for (const lane of [false, true]) {
      const ts = director.targets.filter((t) => !!t.lane === lane);
      if (!ts.length) continue;
      const drop = 1.1;
      const im = new THREE.InstancedMesh(lane ? laneMarkGeometry(drop) : buttGeometry(drop), mat, ts.length);
      const o = new THREE.Object3D();
      ts.forEach((t, i) => {
        o.position.set(t.x, t.y, t.z);
        o.rotation.set(0, t.yaw, 0);
        o.updateMatrix();
        im.setMatrixAt(i, o.matrix);
      });
      im.instanceMatrix.needsUpdate = true;
      im.computeBoundingSphere();
      engine.castShadow(im);
      this.group.add(im);
    }

    // ---- pickups
    const solid = paintMaterial({ wrap: 0.45, brush: 0.2, brushScale: 3, emissive: 1.6 });
    const cloth = paintMaterial({ sway: 0.35, wrap: 0.6, sheen: 0.3, doubleSide: true });
    const flat = paintMaterial({ wrap: 0.5, sheen: 0.3, doubleSide: true, emissive: 1.4 });
    const geos = new Map<string, THREE.BufferGeometry>();
    let n = 0;
    for (const p of director.pickups) {
      let mesh: THREE.Mesh | null = null;
      if (p.kind !== 'lamb') {
        const variant = p.kind === 'ribbon' ? n % 4 : p.kind === 'wall' ? n % 3 : 0;
        const key = p.kind + variant;
        let geo = geos.get(key);
        if (!geo) {
          geo = pickupGeometry(p.kind, variant);
          geos.set(key, geo);
        }
        mesh = new THREE.Mesh(geo, p.kind === 'ribbon' ? cloth : p.kind === 'feather' || p.kind === 'snow_lotus' ? flat : solid);
        mesh.position.set(p.x, p.y, p.z);
        mesh.rotation.y = (n * 2.399) % (Math.PI * 2);
        if (p.kind === 'snow_lotus') mesh.scale.setScalar(1.5);
        if (p.kind === 'feather') mesh.scale.setScalar(1.25);
        // (a find in a meadow stands over the grass, or it is not found: a tuft of wormwood is drawn as the clump)
        const big = ({ wall: 1.2, tune: 1.2, wormwood: 2.2, thyme: 1.5, buckthorn: 1.3, currant: 1.5 } as Record<string, number>)[p.kind];
        if (big) mesh.scale.setScalar(big);
        engine.castShadow(mesh);
        this.group.add(mesh);
      }
      this.items.push({ p, mesh, twinkle: r01() * 2 });
      n++;
    }
    this.lambs = new QuadMesh(SHEEP, 8, engine, { seed: 5 });
    this.group.add(this.lambs.mesh);

    // ---- beacons: a soft shaft of light over what can be taken
    const shaft = new THREE.CylinderGeometry(0.75, 0.3, 3.4, 14, 1, true).translate(0, 1.7, 0);
    this.tint = new THREE.InstancedBufferAttribute(new Float32Array(this.items.length * 3), 3);
    shaft.setAttribute('aTint', this.tint);
    const beamMat = new THREE.ShaderMaterial({
      uniforms: { uTime: globalUniforms().uTime },
      vertexShader: /* glsl */ `
        attribute vec3 aTint;
        varying vec3 vTint; varying float vH; varying float vF; varying float vSeed;
        void main() {
          vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
          vec4 mv = viewMatrix * wp;
          vec3 n = normalize(mat3(viewMatrix) * vec3(normal.x, 0.0, normal.z));
          vF = abs(dot(n, normalize(-mv.xyz)));
          vH = uv.y; vTint = aTint; vSeed = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.61;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        precision highp float;
        uniform float uTime;
        varying vec3 vTint; varying float vH; varying float vF; varying float vSeed;
        void main() {
          float h = clamp(1.0 - vH, 0.0, 1.0);
          float a = pow(h, 1.5) * pow(clamp(vF, 0.0, 1.0), 1.3) * (0.75 + 0.25 * sin(uTime * 2.3 + vSeed));
          gl_FragColor = vec4(vTint * a * 2.2, a);
        }`,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    this.beams = new THREE.InstancedMesh(shaft, beamMat, this.items.length);
    this.beams.frustumCulled = false;
    this.beams.count = 0;
    this.group.add(this.beams);
  }

  /** A hit on a butt: straw flies. */
  strawBurst(x: number, y: number, z: number): void {
    this.fx.cuttings(x, y, z, 9, 0, 0, 0.8, 0.66, 0.34);
    this.fx.sparkle(x, y, z, 1.6, 1.3, 0.6);
  }

  private burn(i: number, f: FireLike, dt: number, d: number): void {
    const size = f.size ?? 0.45;
    const p = this.fx.particles;
    const near = d < 45 ? 1 : 0.45;
    this.acc[i] += dt * (16 + 16 * size) * near;
    while (this.acc[i] >= 1) {
      this.acc[i] -= 1;
      const s = 0.14 * size + 0.03;
      // the flame: fat and yellow at the root, thin and red as it climbs
      p.emit(P.glow, f.x + rnd(s), f.y + r01() * 0.12 * size, f.z + rnd(s), rnd(0.2), 0.9 + r01() * 1.2 * (0.6 + size * 0.5), rnd(0.2), 0.3 + r01() * 0.4, 0.26 * size + 0.1, 0.02, 2.6, 1.0 + r01() * 0.6, 0.18, -0.5, 0.8);
      if (r01() < 0.1) p.emit(P.streak, f.x + rnd(s), f.y + 0.2, f.z + rnd(s), rnd(0.8), 1.8 + r01() * 2.2, rnd(0.8), 0.7 + r01() * 0.7, 0.035, 0.0, 3.2, 1.5, 0.35, -0.3, 0.5);
      if (f.kind !== 'torch' && size > 0.7 && r01() < 0.16) {
        const w = this.fx.windHere(f.x, f.z, SMOKE_CARRY);
        p.emit(P.puff, f.x + rnd(0.1), f.y + 0.8, f.z + rnd(0.1), rnd(0.15) + w.x, 0.7 + r01() * 0.5, rnd(0.15) + w.z, 2.6 + r01() * 1.6, 0.25, 1.5, 0.3, 0.3, 0.36, -0.12, 0.25);
      }
    }
  }

  /**
   * `fires`: the surface fires (camp fires always; torches when `torches`), `smokes`: smoke holes,
   * `deep`: the barrow's torches (burn when `under`).
   */
  update(
    dt: number, cam: THREE.Vector3, px: number, pz: number, under: boolean, torches: boolean,
    fires: readonly FireLike[], smokes: readonly { x: number; y: number; z: number }[], deep: readonly FireLike[],
  ): void {
    this.time += dt;
    this.group.visible = !under;
    this.fireDist = 999;
    const P0 = this.fx.particles;
    let slot = 0;
    if (under) {
      for (const f of deep) {
        const d = Math.hypot(f.x - cam.x, f.z - cam.z, f.y - cam.y);
        if (d < 34 && slot < 250) this.burn(slot, f, dt, d);
        slot++;
        this.fireDist = Math.min(this.fireDist, d);
      }
      return;
    }
    for (const f of fires) {
      const d = Math.hypot(f.x - cam.x, f.z - cam.z);
      const lit = f.kind !== 'torch' || torches;
      if (lit && d < 95 && slot < 250) {
        this.burn(slot, f, dt, d);
        this.fireDist = Math.min(this.fireDist, Math.hypot(f.x - px, f.z - pz));
      }
      slot++;
    }
    for (const s of smokes) {
      const d = Math.hypot(s.x - cam.x, s.z - cam.z);
      if (d < 150 && slot < 250) {
        this.acc[slot] += dt * 2.2;
        while (this.acc[slot] >= 1) {
          this.acc[slot] -= 1;
          // smoke leaves the hole on the one wind there: a gust passing lays the plume over
          const w = this.fx.windHere(s.x, s.z, SMOKE_CARRY);
          P0.emit(P.puff, s.x + rnd(0.08), s.y, s.z + rnd(0.08), w.x + rnd(0.12), 0.8 + r01() * 0.4, w.z + rnd(0.12), 3.6 + r01() * 1.6, 0.22, 1.9, 0.5, 0.5, 0.56, -0.1, 0.2);
        }
      }
      slot++;
    }

    // ---- the waterfall: spray thrown from the strike, mist rolling off the pool and climbing the face
    if (this.fall) {
      const f = this.fall.foot;
      const t = this.fall.top;
      const d = Math.hypot(f.x - cam.x, f.z - cam.z);
      if (d < 170) {
        const run = Math.hypot(f.x - t.x, f.z - t.z) || 1;
        const ux = (f.x - t.x) / run;
        const uz = (f.z - t.z) / run;
        this.fallAcc += dt * (d < 70 ? 16 : 8);
        while (this.fallAcc >= 1) {
          this.fallAcc -= 1;
          const side = rnd(2.6);
          const k = r01();
          if (k < 0.55) {
            // the pool
            P0.emit(P.puff, f.x - uz * side + ux * (0.5 + rnd(1.2)), f.y + 0.2 + r01() * 0.6, f.z + ux * side + uz * (0.5 + rnd(1.2)), ux * (0.5 + r01() * 0.9) + rnd(0.3), 0.5 + r01() * 1.1, uz * (0.5 + r01() * 0.9) + rnd(0.3), 2.8 + r01() * 2.2, 0.5, 2.6 + r01() * 1.4, 0.78, 0.85, 0.94, -0.05, 0.35);
          } else if (k < 0.8) {
            // where the fall strikes the face, a third of the way up
            const h = 0.25 + r01() * 0.2;
            P0.emit(P.puff, f.x - ux * run * h * 0.75 - uz * side * 0.7, f.y + (t.y - f.y) * h, f.z - uz * run * h * 0.75 + ux * side * 0.7, ux * (0.8 + r01()) + rnd(0.3), 0.3 + r01() * 0.9, uz * (0.8 + r01()) + rnd(0.3), 1.8 + r01() * 1.4, 0.35, 1.8 + r01(), 0.84, 0.9, 0.97, 0.1, 0.4);
          } else if (d < 70) {
            // drops flung out of the pool
            P0.emit(P.streak, f.x - uz * side * 0.8, f.y + 0.3, f.z + ux * side * 0.8, ux * (1 + r01() * 2.5) + rnd(1.2), 2.5 + r01() * 3.5, uz * (1 + r01() * 2.5) + rnd(1.2), 0.6 + r01() * 0.5, 0.05, 0.02, 0.9, 0.95, 1, 9, 0.1);
          }
        }
      }
    }

    let nb = 0;
    let nl = 0;
    const tint = this.tint.array as Float32Array;
    const c = _c;
    for (const it of this.items) {
      const p = it.p;
      const on = p.shown && !p.taken;
      const d = Math.hypot(p.x - cam.x, p.z - cam.z);
      // on the phone a find is drawn within `pickupR` (each is a draw of its own, and two with its shadow; its beam
      // and glint still show it from afar)
      if (it.mesh) it.mesh.visible = on && d < this.pickupR;
      if (!on) continue;
      if (d > 160) continue;
      if (p.kind === 'lamb' && nl < 8) {
        const an = this.anim;
        an.head = Math.sin(this.time * 0.8 + p.x) > 0.3 ? -1 : 0.3;
        an.gait = 0;
        this.lambs.place(nl, p.x, p.y, p.z, (p.x * 1.7 + p.z) % 6.28 + Math.sin(this.time * 0.2 + p.z) * 0.5, 0.52);
        this.lambs.setAnim(nl, an);
        this.lambs.setCoat(nl, { coat: 0xf0ebdc, points: 0x3a302a, white: 0 }, 0.3);
        nl++;
      }
      this.m.makeTranslation(p.x, p.y, p.z);
      this.beams.setMatrixAt(nb, this.m);
      c.set(BEAM[p.kind] ?? 0xffe0a0);
      tint[nb * 3] = c.r;
      tint[nb * 3 + 1] = c.g;
      tint[nb * 3 + 2] = c.b;
      nb++;
      if (d < 50) {
        it.twinkle -= dt;
        if (it.twinkle <= 0) {
          it.twinkle = 0.25 + r01() * 0.5;
          P0.emit(P.glow, p.x + rnd(0.45), p.y + 0.2 + r01() * 0.6, p.z + rnd(0.45), rnd(0.1), 0.5 + r01() * 0.7, rnd(0.1), 1.0 + r01() * 0.8, 0.07, 0.0, c.r * 1.8, c.g * 1.8, c.b * 1.8, -0.2, 0.4);
        }
      }
    }
    this.lambs.count = nl;
    if (nl) this.lambs.commit();
    this.beams.count = nb;
    if (nb) {
      this.beams.instanceMatrix.needsUpdate = true;
      this.tint.needsUpdate = true;
    }
  }
}

const _c = new THREE.Color();
