// The Snow Crag as seen (order 8.6, pass 1): a split, weathered granite tower at the back of Lotus Ledge. Its solid
// is a plumb round (src/world/props.ts, the climb's cylinder), and the wall drawn here stays inside that round
// everywhere (only a shelf's lip stands a hand's breadth out of it), so nothing stands where the climber's body goes: upright ribs that wander as they rise, a bed
// joint every ledge's rise, one deep split up its south-east side, and a shelf of rock under each of the climb's
// ledges, so the way up reads as the spiral it is. Frost lies in the hollows from half way up and old snow on every
// shelf near the top; the crown wears a mantle of snow that hangs a little way down the sides.
//
// No random numbers are drawn: every roughness is a fixed function of the angle and the height.

import * as THREE from 'three';
import type { MeshBuilder } from '../gfx/materials.ts';

export interface CragShape { r: number; top: number; first: number; rise: number; ledges: number }

const SEG = 40, ROW = 0.55;
/** The tower's foot is this far under the ledge it stands on, m (the solid's too). */
export const CRAG_FOOT = 4;
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const turn = (a: number, b: number): number => Math.atan2(Math.sin(a - b), Math.cos(a - b));

/** How far the drawn rock stands in from the solid's round, m, at angle `a` (rad, from +z toward +x) and `y` m over the tower's foot. */
function inset(a: number, y: number): number {
  const rib = 0.5 + 0.5 * Math.cos(7 * a + 0.9 * Math.sin(y * 0.31) + 0.4 * Math.sin(y * 0.11 + 1.3));
  const bed = Math.abs((((y - 0.9) / 2.1) % 1) - 0.5) * 2;
  const rough = 0.035 * Math.sin(a * 13 + y * 2.1) * Math.sin(y * 3.7 + a * 5);
  const split = 0.34 * Math.exp(-((turn(a, 2.2 + 0.05 * Math.sin(y * 0.5)) / 0.07) ** 2)) * smooth(5, 8, y);
  return clamp(0.04 + 0.3 * (1 - rib) ** 1.6 + (bed > 0.88 ? 0.09 : 0) + rough + split, 0.02, 0.55);
}

const STONE = new THREE.Color(0x8e8a86), LIGHT = new THREE.Color(0xb2aea6), DARK = new THREE.Color(0x5c5a5c), SNOW = new THREE.Color(0xf2f4f8);

/** Add the tower to `b`, its foot's middle at the builder's origin: `S` its numbers (climbs.ts SNOW_CRAG). */
export function snowCrag(b: MeshBuilder, S: CragShape): void {
  const H = S.top + CRAG_FOOT, rows = Math.ceil(H / ROW);
  // ---- the tower's wall
  const pos: number[] = [], idx: number[] = [];
  for (let j = 0; j <= rows; j++) {
    const y = (H * j) / rows;
    for (let i = 0; i <= SEG; i++) {
      const a = (i / SEG) * Math.PI * 2, r = S.r - inset(a, y);
      pos.push(Math.sin(a) * r, y, Math.cos(a) * r);
    }
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < SEG; i++) {
      const v = j * (SEG + 1) + i;
      idx.push(v, v + 1, v + SEG + 1, v + 1, v + SEG + 2, v + SEG + 1);
    }
  }
  const wall = new THREE.BufferGeometry();
  wall.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  wall.setIndex(idx);
  wall.computeVertexNormals();
  b.add(wall, (p, _n, out) => {
    const a = Math.atan2(p.x, p.z), deep = smooth(0.1, 0.36, S.r - Math.hypot(p.x, p.z)), h = p.y / H;
    const grain = 0.5 + 0.5 * Math.sin(a * 31 + p.y * 0.7) * Math.sin(p.y * 5.3 + a * 3);
    out.copy(STONE).lerp(LIGHT, grain * 0.55).lerp(DARK, deep * 0.9).multiplyScalar(1 - deep * 0.3);
    // a dark stain down from each bed joint, and lichen-grey low down
    out.multiplyScalar(0.9 + 0.1 * Math.sin(a * 17 + Math.floor(p.y / 2.1) * 2.3));
    // frost in the hollows from half way up, and the crown's mantle of snow hanging a little down the sides
    const frost = smooth(0.45, 0.95, h) * clamp(deep * 0.9 + grain * 0.35 - 0.1, 0, 1);
    const mantle = smooth(H - 1.1 - 0.35 * Math.sin(a * 5) - 0.2 * Math.sin(a * 11 + 1), H - 0.5, p.y);
    out.lerp(SNOW, clamp(frost * 0.85 + mantle, 0, 1));
  });
  // ---- a shelf under each ledge of the climb but the rim: its lip at the solid's round, its ends running into the wall
  const col = new THREE.Color();
  for (let k = 0; k < S.ledges - 1; k++) {
    const a0 = ((-60 + 65 * k - 3) * Math.PI) / 180, a1 = ((-60 + 65 * k + 73) * Math.PI) / 180;
    const y = CRAG_FOOT + S.first + S.rise * k, n = 14, old = smooth(0.4, 0.9, y / H);
    const ring: number[][] = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, a = a0 + (a1 - a0) * t, sx = Math.sin(a), cz = Math.cos(a);
      // (the shelf stands out most in its middle, and is uneven along its length)
      const out = (0.08 + 0.04 * Math.sin(t * 9 + k)) * smooth(0, 0.12, t) * smooth(1, 0.88, t);
      const back = S.r - inset(a, y) - 0.03, lip = S.r + out, under = S.r - inset(a, y - 0.45) - 0.02;
      const top = col.copy(LIGHT).lerp(SNOW, clamp(0.25 + old * 0.75 - 0.2 * Math.sin(t * 23 + k), 0, 1)).clone();
      const face = col.copy(LIGHT).multiplyScalar(0.92 + 0.08 * Math.sin(t * 31)).lerp(SNOW, old * 0.3).clone();
      const shade = col.copy(DARK).multiplyScalar(0.8).clone();
      ring.push([
        b.vert(sx * back, y, cz * back, 0, 1, 0, top), b.vert(sx * lip, y, cz * lip, 0, 1, 0, top),
        b.vert(sx * lip, y, cz * lip, sx, 0, cz, face), b.vert(sx * lip, y - 0.16, cz * lip, sx, 0, cz, face),
        b.vert(sx * lip, y - 0.16, cz * lip, sx * 0.6, -0.8, cz * 0.6, shade), b.vert(sx * under, y - 0.45, cz * under, sx * 0.6, -0.8, cz * 0.6, shade),
      ]);
    }
    for (let i = 0; i < n; i++) {
      const p = ring[i], q = ring[i + 1];
      b.quad(p[0], p[1], q[1], q[0]);
      b.quad(p[3], q[3], q[2], p[2]);
      b.quad(p[5], q[5], q[4], p[4]);
    }
  }
}
