// The feast as seen (order 7.1, pass 1): the ring for the bout roped on its stakes with the two horsetail standards
// at its gate, the cloth laid round the camp's side of it with the food on it, the felts the guests sit on, and the
// guests themselves: the ten riders and the three elders by name, and forty more of the four roads' camps.
//
// Every guest has a plain figure in his own colours, standing or sitting, and all fifty-three of those are one mesh
// and one draw. The thirteen with names are their own built bodies when the camera is near them, a few at a time on
// the phone. The forty are plain figures always.

import * as THREE from 'three';
import type { Engine } from '../core/engine.ts';
import { MeshBuilder, col, paintMaterial } from '../gfx/materials.ts';
import { BONE, Human, type HumanLook } from '../actors/humanoid.ts';
import { HumanAnimator } from '../actors/animator.ts';
import type { Figure } from '../actors/figure.ts';
import { RIDERS } from '../game/data/riders.ts';
import { SITE_POIS } from '../game/site.ts';
import { ELDERS, FAR_GUESTS, FEAST, type FeastBeat } from './feast.ts';

/** The guests are at the ring through these beats; the ring and the cloth stay out until the chapter is done. */
const GUESTS_AT: FeastBeat[] = ['feast', 'bout', 'council'];
/** Within `near` m of the camera a named guest is his built body, at most `cap` of them at once. */
const NEAR = { desktop: { near: 45, cap: 13 }, phone: { near: 14, cap: 4 } };
const LET_GO = 95;

const R = FEAST.ring;
/** The way from the ring to the camp's fire: the place of honour is on this side, the elders in its middle. */
const HEAD = Math.atan2(SITE_POIS.high.campfire.z - R.z, SITE_POIS.high.campfire.x - R.x);
/** The gate, where the rope is open between the two standards. */
const GATE = HEAD + 1.35;
const ROW = R.r + 2.9, CLOTH = R.r + 1.6, SEAT = 1.12;

const ELDER_COATS = [0xe6dcc4, 0xb89a5a, 0x2c3e5a];
const COATS = [0x7a2e22, 0x2c4a5a, 0x8a6a3a, 0xd8ccb0, 0x4a5a3a, 0x5a3a52, 0xb0843a, 0x3a3a44, 0x9a4a2a, 0x6a7a8a];
const SASHES = [0xc8a040, 0x8e2a22, 0x2e3a4e, 0xd8ccb0];

interface Seat { x: number; z: number; yaw: number; stand: boolean }
interface Named { human: Human; anim: HumanAnimator; figure: Figure | null; asked: boolean; file: string; cloth?: string; near: boolean }

/** A point `r` m from the ring's middle at angle `a`. */
const ringAt = (a: number, r: number): [number, number] => [R.x + Math.cos(a) * r, R.z + Math.sin(a) * r];

/** Where each guest is: 0..9 the riders, 10..12 the elders (in the middle of the row), then the forty. */
function seats(): Seat[] {
  const out: Seat[] = [];
  const face = (x: number, z: number, stand: boolean, turn = 0): Seat => ({ x, z, yaw: Math.atan2(R.x - x, R.z - z) + turn, stand });
  const step = SEAT / ROW;
  // the named thirteen in the front row: five riders, the three elders, five riders
  const slot = (k: number): Seat => face(...ringAt(HEAD + (k - 6) * step, ROW), false);
  for (let i = 0; i < 10; i++) out.push(slot(i < 5 ? i : i + 3));
  for (let i = 0; i < 3; i++) out.push(slot(5 + i));
  // of the forty: ten carry the row on either side, twelve stand behind it, fourteen stand round the rest of the
  // rope, and four sit on at the row's end away from the gate
  for (let i = 0; i < 10; i++) out.push(face(...ringAt(HEAD + (i < 5 ? -(7 + i) : 7 + (i - 5)) * step, ROW), false));
  for (let i = 0; i < 4; i++) out.push(face(...ringAt(HEAD - (12 + i) * step, ROW), false));
  for (let i = 0; i < 12; i++) {
    const a = HEAD + (i - 5.5) * step * 1.9 + Math.sin(i * 7.3) * 0.02;
    out.push(face(...ringAt(a, ROW + 1.7 + ((i * 37) % 10) * 0.09), true, Math.sin(i * 3.1) * 0.25));
  }
  for (let i = 0; i < 14; i++) {
    const a = HEAD + Math.PI + (i - 6.5) * 0.2 + Math.sin(i * 5.1) * 0.03;
    if (Math.abs(Math.atan2(Math.sin(a - GATE), Math.cos(a - GATE))) < 0.2) continue;
    out.push(face(...ringAt(a, R.r + 0.9 + ((i * 53) % 10) * 0.07), true, Math.sin(i * 2.3) * 0.2));
  }
  return out.slice(0, 13 + FAR_GUESTS);
}

/** How each of the thirteen sits (the animator's `sitWay`): the ten riders by turns, the elders a hand on each knee
 *  either side of the one with his cup up. */
const SIT_WAYS = [0, 1, 2, 3, 0, 3, 1, 2, 0, 1, 0, 2, 0];

/** A white bowl with a blue rim, about the hand's own origin at its foot. */
function bowlGeometry(): THREE.BufferGeometry {
  const b = new MeshBuilder();
  b.push().translate(0, 0.0, 0).add(new THREE.CylinderGeometry(0.06, 0.035, 0.05, 10, 1), col(0xeee8d8)).pop();
  b.push().translate(0, 0.024, 0).add(new THREE.CylinderGeometry(0.063, 0.063, 0.01, 10, 1, true), col(0x2e4a7a)).pop();
  return b.build();
}

interface GuestLook { skin: number; coat: number; sash: number; trousers: number; boots: number; hat: string; hatColor: number; hatTrim: number; hair: number; beard: number | null }

const _y = new THREE.Vector3(0, 1, 0);
const _q = new THREE.Quaternion();
const _d = new THREE.Vector3();

/** A rod from a to c. */
function rod(b: MeshBuilder, a: THREE.Vector3, c: THREE.Vector3, r: number, colour: THREE.Color, r1 = r): void {
  _d.subVectors(c, a);
  const len = _d.length();
  const g = new THREE.CylinderGeometry(r1, r, len, 5, 1);
  g.applyQuaternion(_q.setFromUnitVectors(_y, _d.normalize()));
  g.translate((a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2);
  b.add(g, colour);
}

const P3 = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

/**
 * A guest's plain figure, his feet (or where he sits) at the origin and his face to +z: a long coat belted with a
 * sash, round shoulders, sleeves to the hands, a head with hair, a beard on some, and a fur hat or a kalpak. Standing,
 * his coat falls to his boots; sitting, his knees are out to either side under its skirt and his hands are on them,
 * or one holds a bowl.
 */
function guest(b: MeshBuilder, l: GuestLook, stand: boolean, k: number): void {
  const coat = col(l.coat), sash = col(l.sash), skin = col(l.skin), dark = col(l.coat).multiplyScalar(0.8);
  // where his hips are, and how far he leans
  const hip = stand ? 0.9 : 0.08, lean = stand ? 0.02 : 0.1;
  if (stand) {
    for (const s of [-1, 1]) b.push().translate(s * 0.09, 0.16, 0.02).scale(1, 1, 1.5).add(new THREE.CylinderGeometry(0.06, 0.065, 0.32, 7, 1), col(l.boots)).pop();
    b.push().translate(0, 0.61, 0).scale(1, 1, 0.8).add(new THREE.CylinderGeometry(0.21, 0.3, 0.7, 10, 2, true), coat).pop();
    // the hem's band in the sash's colour
    b.push().translate(0, 0.285, 0).scale(1, 1, 0.8).add(new THREE.CylinderGeometry(0.293, 0.303, 0.055, 10, 1, true), sash).pop();
  } else {
    b.push().translate(0, 0.1, 0.1).scale(1.2, 0.3, 1.05).add(new THREE.SphereGeometry(0.36, 10, 6), dark).pop();
    for (const s of [-1, 1]) {
      b.push().translate(s * 0.31, 0.13, 0.17).scale(1.25, 0.8, 1).add(new THREE.SphereGeometry(0.13, 8, 6), col(l.trousers)).pop();
      b.push().translate(s * 0.12, 0.08, 0.38).scale(0.8, 0.6, 1.3).add(new THREE.SphereGeometry(0.075, 7, 5), col(l.boots)).pop();
    }
  }
  b.push().translate(0, hip, 0).rotate(lean, 0, 0);
  b.push().translate(0, 0.26, 0).scale(1.12, 1, 0.74).add(new THREE.CylinderGeometry(0.185, 0.205, 0.5, 10, 1), coat).pop();
  b.push().translate(0, 0.5, 0).scale(1.24, 0.42, 0.8).add(new THREE.SphereGeometry(0.2, 10, 6), coat).pop();
  b.push().translate(0, 0.05, 0).scale(1.12, 1, 0.76).add(new THREE.CylinderGeometry(0.212, 0.212, 0.075, 10, 1, true), sash).pop();
  b.push().translate(0, 0.28, 0.152).scale(0.04, 0.42, 0.012).add(new THREE.BoxGeometry(1, 1, 1), sash).pop();
  // the sleeves and hands: at his sides, clasped at the sash, on his knees, or one raising a bowl
  // standing: by turns hands at his sides, clasped at the sash, arms folded, or a bowl raised in his right
  const way = stand ? (k % 5 === 2 ? 3 : k % 4 === 1 ? 2 : k % 2) : k % 3 === 0 ? 4 : 0;
  for (const s of [-1, 1]) {
    const sh = P3(s * 0.235, 0.5, 0);
    let el: THREE.Vector3, hd: THREE.Vector3;
    if (way === 1) { el = P3(s * 0.28, 0.2, 0.0); hd = P3(s * 0.06, 0.1, 0.19); }
    else if (way === 2) { el = P3(s * 0.25, 0.24, 0.1); hd = P3(-s * 0.15, 0.3, 0.17); }
    else if (way === 3 && s > 0) { el = P3(0.3, 0.26, 0.1); hd = P3(0.17, 0.46, 0.26); }
    else if (stand) { el = P3(s * 0.28, 0.2, -0.02); hd = P3(s * 0.27, -0.1, 0.05); }
    else if (way === 4 && s > 0) { el = P3(0.3, 0.22, 0.12); hd = P3(0.14, 0.36, 0.3); }
    else { el = P3(s * 0.31, 0.24, 0.1); hd = P3(s * 0.27, 0.17, 0.3); }
    rod(b, sh, el, 0.07, coat, 0.062);
    rod(b, el, hd, 0.062, coat, 0.05);
    // the cuff, a band of the sash's colour where the sleeve ends
    _d.subVectors(hd, el).normalize();
    b.push().translate(hd.x - _d.x * 0.03, hd.y - _d.y * 0.03, hd.z - _d.z * 0.03);
    b.add(new THREE.CylinderGeometry(0.056, 0.056, 0.035, 7, 1, true).applyQuaternion(_q.setFromUnitVectors(_y, _d)), sash).pop();
    b.push().translate(hd.x, hd.y, hd.z).add(new THREE.IcosahedronGeometry(0.046, 1), skin).pop();
    if ((way === 4 || way === 3) && s > 0) b.push().translate(hd.x - 0.03, hd.y + 0.05, hd.z + 0.02).add(new THREE.CylinderGeometry(0.07, 0.04, 0.05, 8, 1), col(0xeee8d8)).pop();
  }
  // the collar, a band of the sash's colour round the neck's foot
  b.push().translate(0, 0.565, 0.005).scale(1, 1, 0.9).add(new THREE.CylinderGeometry(0.075, 0.095, 0.05, 9, 1, true), sash).pop();
  // the head
  b.push().translate(0, 0.6, 0.01).add(new THREE.CylinderGeometry(0.05, 0.06, 0.1, 7, 1, true), skin).pop();
  b.push().translate(0, 0.74, 0.02);
  b.push().scale(0.94, 1.12, 1).add(new THREE.SphereGeometry(0.105, 10, 8), skin).pop();
  b.push().translate(0, 0.02, -0.025).scale(0.98, 1.1, 0.95).add(new THREE.SphereGeometry(0.108, 9, 7), col(l.hair)).pop();
  b.push().translate(0, -0.01, 0.1).rotate(0.3, 0, 0).scale(0.8, 1.5, 1).add(new THREE.IcosahedronGeometry(0.02, 0), skin).pop();
  // a face: dark eyes under a brow of his hair's colour, the cheeks' shade under them, and the mouth's line
  const eye = col(0x16100c), lip = col(0x5a2c22), brow = col(l.hair).multiplyScalar(0.8), shade = col(l.skin).multiplyScalar(0.78);
  for (const s of [-1, 1]) {
    b.push().translate(s * 0.036, 0.016, 0.093).rotate(0, s * 0.35, 0).scale(1.35, 0.8, 0.45).add(new THREE.IcosahedronGeometry(0.012, 0), eye).pop();
    b.push().translate(s * 0.037, 0.038, 0.095).rotate(0, s * 0.35, s * -0.12).scale(0.034, 0.008, 0.01).add(new THREE.BoxGeometry(1, 1, 1), brow).pop();
    b.push().translate(s * 0.05, -0.02, 0.083).rotate(0, s * 0.5, 0).scale(1.2, 0.7, 0.35).add(new THREE.IcosahedronGeometry(0.024, 0), shade).pop();
  }
  b.push().translate(0, -0.045, 0.095).scale(0.04, 0.006, 0.01).add(new THREE.BoxGeometry(1, 1, 1), lip).pop();
  if (l.beard !== null) b.push().translate(0, -0.085, 0.055).scale(0.9, 1.25, 0.7).add(new THREE.SphereGeometry(0.06, 7, 5), col(l.beard)).pop();
  if (l.hat === 'kalpak') {
    b.push().translate(0, 0.2, 0).add(new THREE.CylinderGeometry(0.035, 0.12, 0.25, 9, 1), col(l.hatColor)).pop();
    b.push().translate(0, 0.085, 0).add(new THREE.CylinderGeometry(0.145, 0.125, 0.05, 9, 1, true), col(l.hatTrim)).pop();
  } else {
    b.push().translate(0, 0.11, -0.005).scale(1, 0.72, 1).add(new THREE.SphereGeometry(0.122, 9, 6), col(l.hatColor)).pop();
    b.push().translate(0, 0.075, -0.005).add(new THREE.CylinderGeometry(0.138, 0.132, 0.075, 9, 1), col(l.hatTrim)).pop();
  }
  b.pop();
  b.pop();
}

/** The ring, the cloth and its food, and the felts: one mesh, laid on the ground as it lies. */
function setGeometry(ground: (x: number, z: number) => number): THREE.BufferGeometry {
  const b = new MeshBuilder();
  const wood = col(0x6a4a30), rope = col(0x8a7450), brass = col(0xc8a040), tail = col(0x2a2220);
  const V = (a: number, r: number, up: number): THREE.Vector3 => {
    const [x, z] = ringAt(a, r);
    return new THREE.Vector3(x, ground(x, z) + up, z);
  };
  // ---- the ring: stakes with a rope sagging between them and a ribbon on each, open at the gate
  const N = 18, ribbons = [0x8e2a22, 0xd8b040, 0x2e4a6a];
  for (let i = 0; i < N; i++) {
    const a = GATE + 0.17 + (i / (N - 1)) * (Math.PI * 2 - 0.34);
    const foot = V(a, R.r, -0.1), top = V(a + Math.sin(i * 9.1) * 0.006, R.r + Math.sin(i * 4.7) * 0.05, 1.12);
    rod(b, foot, top, 0.045, wood, 0.035);
    const rib = col(ribbons[i % 3]);
    b.push().translate(top.x, top.y - 0.24, top.z).rotate(0, -a, 0).rotate(0, 0, 0.12).scale(0.012, 0.36, 0.07).add(new THREE.BoxGeometry(1, 1, 1), rib).pop();
    if (i === N - 1) break;
    const a2 = GATE + 0.17 + ((i + 1) / (N - 1)) * (Math.PI * 2 - 0.34);
    let p = V(a, R.r, 1.04);
    for (let k = 1; k <= 4; k++) {
      const t = k / 4, n = V(a + (a2 - a) * t, R.r, 1.04 - 0.13 * 4 * t * (1 - t));
      rod(b, p, n, 0.014, rope);
      p = n;
    }
  }
  // the two standards at the gate: a tall pole, a brass ball, and a horse's tail hung under it
  for (const s of [-1, 1]) {
    const foot = V(GATE + s * 0.17, R.r + 0.25, -0.1), top = foot.clone().setY(foot.y + 3.9);
    rod(b, foot, top, 0.06, wood, 0.04);
    b.push().translate(top.x, top.y + 0.07, top.z).add(new THREE.SphereGeometry(0.085, 8, 6), brass).pop();
    b.push().translate(top.x, top.y - 0.42, top.z).add(new THREE.ConeGeometry(0.13, 0.8, 7, 3), tail).pop();
    b.push().translate(top.x, top.y - 0.05, top.z).add(new THREE.CylinderGeometry(0.075, 0.075, 0.07, 7), col(0x8e2a22)).pop();
  }
  // ---- a strip laid on the ground along the row: `w` m wide at `r` m, from seat k0 to k1
  const step = SEAT / ROW;
  const strip = (r: number, w: number, k0: number, k1: number, up: number, paint: (u: number, v: number) => THREE.Color): void => {
    const n = Math.ceil((k1 - k0) * 3);
    const across = [0, 0.14, 0.5, 0.86, 1];
    for (let i = 0; i < n; i++) {
      const a0 = HEAD + (k0 + ((k1 - k0) * i) / n) * step, a1 = HEAD + (k0 + ((k1 - k0) * (i + 1)) / n) * step;
      for (let j = 0; j < 4; j++) {
        const r0 = r - w / 2 + w * across[j], r1 = r - w / 2 + w * across[j + 1];
        const c = paint((i + 0.5) / n, (across[j] + across[j + 1]) / 2);
        const p = [V(a0, r0, up), V(a0, r1, up), V(a1, r1, up), V(a1, r0, up)].map((v) => b.vert(v.x, v.y, v.z, 0, 1, 0, c));
        b.quad(p[0], p[3], p[2], p[1]);
      }
    }
  };
  // the felts the guests sit on: a patterned one a few seats long, each its own red or blue, cream at its edges
  const felts = [0x7a2e22, 0x2e3a4e, 0x8a5a2a, 0x6a2a3a];
  strip(ROW + 0.1, 1.5, -15.6, 11.6, 0.03, (u, v) => {
    const k = Math.floor(u * 9), edge = v < 0.14 || v > 0.86 || Math.abs(((u * 9) % 1) - 0.5) > 0.46;
    return col(edge ? 0xd8ccb0 : felts[k % 4]).multiplyScalar(0.9 + 0.1 * Math.sin(u * 190));
  });
  // the cloth before them, white with a red edge
  strip(CLOTH, 0.95, -15.2, 11.2, 0.045, (_u, v) => col(v < 0.14 || v > 0.86 ? 0x8e2a22 : 0xe8e0cc));
  // ---- the food on it: by turns a bowl, bread, a dish of meat, fried dough and a skin of kumis
  const white = col(0xeee8d8), blue = col(0x2e4a7a), bread = col(0xd8a85a), dish = col(0x6a4a30), meat = col(0x6a3a28);
  const dough = col(0xc8923a), skin = col(0x5a3a24), noodle = col(0xe0d4a8);
  for (let k = -29; k <= 21; k++) {
    const a = HEAD + (k * 0.52 + Math.sin(k * 3.7) * 0.08) * step, r = CLOTH + Math.sin(k * 5.3) * 0.2;
    const p = V(a, r, 0.05), kind = ((k % 5) + 5) % 5;
    b.push().translate(p.x, p.y, p.z).rotate(0, k * 1.3, 0);
    if (kind === 0) {
      b.push().translate(0, 0.03, 0).add(new THREE.CylinderGeometry(0.075, 0.04, 0.055, 9, 1), white).pop();
      b.push().translate(0, 0.058, 0).add(new THREE.CylinderGeometry(0.078, 0.078, 0.012, 9, 1, true), blue).pop();
      b.push().translate(0, 0.052, 0).add(new THREE.CylinderGeometry(0.066, 0.066, 0.004, 9, 1), col(0xf4f0e4)).pop();
    } else if (kind === 1) {
      for (let j = 0; j < 3; j++) b.push().translate(Math.sin(j * 2.1) * 0.02, 0.02 + j * 0.032, Math.cos(j * 1.7) * 0.02).scale(1, 0.16, 1).add(new THREE.SphereGeometry(0.16, 10, 6), bread).pop();
    } else if (kind === 2) {
      b.push().translate(0, 0.018, 0).add(new THREE.CylinderGeometry(0.27, 0.22, 0.036, 12, 1), dish).pop();
      b.push().translate(0, 0.04, 0).scale(1, 0.2, 1).add(new THREE.SphereGeometry(0.22, 10, 5), noodle).pop();
      for (let j = 0; j < 4; j++) b.push().translate(Math.cos(j * 1.9) * 0.08, 0.085, Math.sin(j * 1.9) * 0.08).scale(1, 0.6, 0.8).add(new THREE.IcosahedronGeometry(0.06, 0), meat).pop();
    } else if (kind === 3) {
      b.push().translate(0, 0.012, 0).add(new THREE.CylinderGeometry(0.17, 0.15, 0.024, 10, 1), dish).pop();
      for (let j = 0; j < 9; j++) b.push().translate(Math.cos(j * 2.4) * 0.07 * (j < 6 ? 1 : 0.3), 0.045 + (j < 6 ? 0 : 0.04), Math.sin(j * 2.4) * 0.07 * (j < 6 ? 1 : 0.3)).add(new THREE.IcosahedronGeometry(0.036, 0), dough).pop();
    } else {
      b.push().translate(0, 0.15, 0).scale(0.7, 1, 1).add(new THREE.SphereGeometry(0.15, 9, 7), skin).pop();
      b.push().translate(0, 0.33, 0).add(new THREE.CylinderGeometry(0.03, 0.05, 0.12, 7, 1), skin).pop();
      b.push().translate(0, 0.4, 0).add(new THREE.CylinderGeometry(0.036, 0.036, 0.03, 7, 1), wood).pop();
    }
    b.pop();
  }
  // the elders' place: a quilt folded under each, brighter than the felt
  const quilts = [0xb0843a, 0x8e2a22, 0x2e4a6a];
  for (let i = 0; i < 3; i++) {
    const a = HEAD + (i - 1) * step, p = V(a, ROW + 0.05, 0.035);
    b.push().translate(p.x, p.y + 0.04, p.z).rotate(0, -a, 0).scale(0.8, 0.08, 0.95).add(new THREE.BoxGeometry(1, 1, 1), col(quilts[i])).pop();
    b.push().translate(p.x, p.y + 0.1, p.z).rotate(0, -a, 0).scale(0.72, 0.05, 0.88).add(new THREE.BoxGeometry(1, 1, 1), col(quilts[(i + 1) % 3])).pop();
  }
  return b.build();
}

export class FeastView {
  readonly group = new THREE.Group();
  private readonly engine: Engine;
  private readonly ground: (x: number, z: number) => number;
  private set: THREE.Mesh | null = null;
  /** every guest's plain figure in one mesh: guest i's corners are `at[i]` to `at[i + 1]`, and `rest` is them all in place */
  private crowd: THREE.Mesh | null = null;
  private at: number[] = [];
  private rest = new Float32Array(0);
  private readonly seats = seats();
  private readonly named: Named[] = [];
  private readonly order: number[] = [];
  private readonly dist: number[] = [];
  private fetching = false;
  private placed = false;
  private bowlMat: THREE.Material | null = null;

  constructor(engine: Engine, ground: (x: number, z: number) => number) {
    this.engine = engine;
    this.ground = ground;
    this.group.visible = false;
    engine.scene.add(this.group);
  }

  /** The ring and the cloth, the plain figures and the thirteen's own figures, made when the feast first shows. */
  private build(): void {
    this.set = new THREE.Mesh(setGeometry(this.ground), paintMaterial({ wrap: 0.45, brush: 0.2, brushScale: 3 }));
    this.set.castShadow = true;
    this.group.add(this.set);
    const base = { skin: 0xc68a5e, trousers: 0x3a2e28, boots: 0x3a2418, hair: 0x1a1210, beard: null };
    const looks: GuestLook[] = [];
    for (const r of RIDERS) looks.push({ ...base, coat: r.look.coat, sash: r.look.sash, hat: r.look.hat, hatColor: r.look.hatColor, hatTrim: r.look.hatTrim, beard: r.look.beard ? 0x1a1210 : null });
    ELDERS.forEach((_, i) => looks.push({ ...base, skin: 0xb87a52, hair: 0xd8d8d8, beard: 0xd8d8d8, coat: ELDER_COATS[i], sash: 0x8a2a1e, hat: 'kalpak', hatColor: 0xf0ead8, hatTrim: 0x1a1614 }));
    for (let i = 0; looks.length < this.seats.length; i++) {
      const fur = i % 3 !== 1, old = i % 7 === 3;
      looks.push({
        ...base, skin: [0xc68a5e, 0xb87a52, 0xd09a6a][i % 3], hair: old ? 0xb8b4ac : 0x1a1210, beard: old ? 0xc8c4bc : i % 4 === 1 ? 0x1a1210 : null,
        coat: COATS[(i * 7) % COATS.length], sash: SASHES[i % SASHES.length], hat: fur ? 'fur' : 'kalpak',
        hatColor: fur ? (i % 2 ? 0x3a2a20 : 0x6a5a48) : 0xf0ead8, hatTrim: fur ? (i % 2 ? 0x241a14 : 0x4a3c30) : 0x1a1614,
      });
    }
    const b = new MeshBuilder();
    this.seats.forEach((s, i) => {
      this.at.push(b.count);
      b.push().translate(s.x, this.ground(s.x, s.z) + 0.03, s.z).rotate(0, s.yaw, 0);
      guest(b, looks[i], s.stand, i);
      b.pop();
    });
    this.at.push(b.count);
    this.crowd = new THREE.Mesh(b.build(), paintMaterial({ wrap: 0.5, brush: 0.18, brushScale: 2.5 }));
    this.crowd.castShadow = true;
    this.crowd.frustumCulled = false;
    this.rest = (this.crowd.geometry.getAttribute('position').array as Float32Array).slice();
    this.group.add(this.crowd);
    for (let i = 0; i < 13; i++) {
      const r = RIDERS[i] as (typeof RIDERS)[number] | undefined;
      const look: HumanLook | string = r ? { skin: 0xc68a5e, hair: 0x1a1210, trousers: 0x3a2e28, boots: 0x3a2418, ...r.look } : 'elder';
      const human = new Human(look, this.engine);
      human.root.visible = false;
      this.group.add(human.root);
      const anim = new HumanAnimator(human);
      anim.s.sitWay = SIT_WAYS[i];
      // a cup raised: a white bowl held in the right hand
      if (SIT_WAYS[i] === 2) {
        const cup = new THREE.Mesh(bowlGeometry(), this.bowlMat ??= paintMaterial({ wrap: 0.4, brush: 0 }));
        cup.position.set(0.0, -0.075, 0.035);
        human.bones[BONE.handR].add(cup);
      }
      this.named.push({ human, anim, figure: null, asked: false, file: r ? r.body.file : 'elder', cloth: r?.body.cloth, near: false });
      this.order.push(i);
      this.dist.push(0);
    }
  }

  /** Guest i's plain figure is drawn, or (he is his own built body now) folded to a point. */
  private plain(i: number, shown: boolean): void {
    const pos = this.crowd!.geometry.getAttribute('position') as THREE.BufferAttribute, a = pos.array as Float32Array;
    const from = this.at[i] * 3, to = this.at[i + 1] * 3;
    if (shown) a.set(this.rest.subarray(from, to), from);
    else a.fill(0, from, to);
    pos.needsUpdate = true;
  }

  private async dress(i: number): Promise<void> {
    const b = this.named[i];
    b.asked = true;
    this.fetching = true;
    try {
      const { dress } = await import('../actors/figure.ts');
      b.figure = await dress(b.human, b.file, this.engine, this.group, { seed: 0.11 + i * 0.07, look: b.cloth, alive: () => b.asked });
    } finally {
      this.fetching = false;
    }
  }

  private undress(i: number): void {
    const b = this.named[i];
    b.figure?.dispose();
    b.figure = null;
    b.asked = false;
  }

  update(dt: number, beat: FeastBeat, cam: THREE.Vector3): void {
    const on = beat !== 'idle' && beat !== 'done' && beat !== 'knots';
    this.group.visible = on;
    if (!on) {
      if (this.placed) for (let i = 0; i < this.named.length; i++) this.undress(i);
      this.placed = false;
      return;
    }
    if (!this.set) this.build();
    const crowd = this.crowd!;
    const guests = GUESTS_AT.includes(beat);
    if (!guests) {
      crowd.visible = false;
      for (let i = 0; i < this.named.length; i++) {
        this.named[i].human.root.visible = false;
        if (this.named[i].near) this.plain(i, true);
        this.named[i].near = false;
        this.undress(i);
      }
      this.placed = false;
      return;
    }
    crowd.visible = true;
    this.placed = true;
    // the thirteen by name: the nearest of them are their own figures, sitting
    const T = NEAR[this.engine.quality.tier];
    for (let i = 0; i < 13; i++) this.dist[i] = Math.hypot(this.seats[i].x - cam.x, this.seats[i].z - cam.z);
    this.order.sort((a, c) => this.dist[a] - this.dist[c]);
    for (let k = 0; k < 13; k++) {
      const i = this.order[k], b = this.named[i], s = this.seats[i];
      const near = k < T.cap && this.dist[i] < T.near;
      if (near !== b.near) {
        b.near = near;
        this.plain(i, !near);
      }
      b.human.root.visible = near;
      if (b.figure) b.figure.root.visible = near;
      if (near && !b.asked && !this.fetching) void this.dress(i);
      else if (b.figure && this.dist[i] > LET_GO) this.undress(i);
      if (!near) continue;
      b.human.root.position.set(s.x, this.ground(s.x, s.z) + 0.04, s.z);
      b.human.root.rotation.y = s.yaw;
      const st = b.anim.s;
      st.loop = 'sit';
      st.sitWay = SIT_WAYS[i];
      st.speed = 0;
      st.lookYaw = Math.sin(i * 2.7 + performance.now() / 4000) * 0.35;
      b.anim.update(dt);
      b.figure?.pose({ dt, mood: 'warm' });
    }
  }
}
