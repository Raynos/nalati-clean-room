// What is yours, seen (orders 5.8 and 5.11): your own yurt standing where you pitched it, and your horse in the saddle,
// bridle and blanket you chose. The systems are src/game/home.ts and the equipped tack in the logic; this only draws
// them. The yurt is the camp kit's own yurt (camp-kit.ts) in colours no yurt of the ring has, with a hitching post by
// its door; struck, it is not drawn. It is built again only when it is pitched somewhere else.
//
// What it holds shows outside it (5.8a, pass 1; the yurt has no inside to walk into yet): your chest by the door, the
// rack beside it with each piece of tack hung there in its own colours, and what you have won on the wall either side
// of the door, a pelt stretched, a pair of tusks, a mask on its board. One more draw, built again when any of it changes.
import * as THREE from 'three';
import { CampBuilder, campKit, campMaterial, campPalette } from '../world/camp-kit.ts';
import { MeshBuilder, col, paintMaterial } from '../gfx/materials.ts';
import { tackLook } from '../actors/tack-looks.ts';
import { yurt } from '../game/home.ts';
import type { Logic } from '../game/logic.ts';
import type { HorseBody } from '../actors/horse-body.ts';

/** Your yurt's colours: a teal band edged in gold, and a door in your coat's blue. The ring's are blue, green, ochre and red. */
const BAND = 0x1f7a86, BAND2 = 0xd8a437, DOOR = 0x2a4a8c;
/** as the ring's yurts are sized (their r 2.8 on the kit's 3 m yurt) */
const SCALE = 2.8 / 3;

export class HomeView {
  readonly group = new THREE.Group();
  private mesh: THREE.Mesh | null = null;
  private shade: THREE.Mesh | null = null;
  private mat: THREE.ShaderMaterial | null = null;
  private where = '';
  private tack = '';
  private things: THREE.Mesh | null = null;
  private thingsMat: THREE.Material | null = null;
  private held = '';
  private wait = 0;

  private engine: { castShadow(o: THREE.Mesh): THREE.Mesh };
  private logic: Logic;
  private horse: HorseBody;
  private ground: (x: number, z: number) => number;

  constructor(engine: { castShadow(o: THREE.Mesh): THREE.Mesh }, logic: Logic, horse: HorseBody, ground: (x: number, z: number) => number) {
    this.engine = engine;
    this.logic = logic;
    this.horse = horse;
    this.ground = ground;
  }

  /** Each frame; the save is read a few times a second, not every frame. */
  update(dt: number): void {
    this.wait -= dt;
    if (this.wait > 0) return;
    this.wait = 0.25;
    const L = this.logic;
    const tack = `${L.equipped('saddle')?.look},${L.equipped('bridle')?.look},${L.equipped('blanket')?.look}`;
    if (tack !== this.tack) {
      this.tack = tack;
      this.horse.setTackLook(tackLook(L.equipped('saddle')?.look, L.equipped('bridle')?.look, L.equipped('blanket')?.look));
    }
    const at = yurt(L).at;
    // (the kit may not be read yet: asked again until it is)
    const where = at && campKit() ? `${at.x.toFixed(2)},${at.z.toFixed(2)},${at.yaw.toFixed(3)}` : '';
    this.furnish(where ? at : null, where);
    if (where === this.where) return;
    this.where = where;
    if (this.mesh) {
      this.group.remove(this.mesh);
      this.shade?.removeFromParent();
      this.mesh.geometry.dispose();
      this.mesh = this.shade = null;
    }
    if (!at || !where) return;
    const kit = campKit()!;
    const b = new CampBuilder(kit.near?.yurt ? 'near' : 'lite');
    const up = new THREE.Vector3(0, 1, 0);
    const place = (x: number, z: number, yaw: number, s: number): THREE.Matrix4 =>
      new THREE.Matrix4().compose(new THREE.Vector3(x, this.ground(x, z) - 0.06, z), new THREE.Quaternion().setFromAxisAngle(up, yaw), new THREE.Vector3(s, s, s));
    b.add('yurt', place(at.x, at.z, at.yaw, SCALE), campPalette({ band: BAND, band2: BAND2, door: DOOR }));
    // the hitching post, to the door's right as you come out of it
    const dx = Math.sin(at.yaw), dz = Math.cos(at.yaw);
    b.add('post', place(at.x + dx * 3.6 - dz * 1.7, at.z + dz * 3.6 + dx * 1.7, at.yaw, 1), campPalette());
    if (b.empty) return;
    this.mesh = new THREE.Mesh(b.build(), (this.mat ??= campMaterial()));
    this.group.add(this.mesh);
    this.shade = this.engine.castShadow(this.mesh);
  }

  /** What the yurt holds, outside it: the chest, the rack and the wall. Built again when any of them changes. */
  private furnish(at: { x: number; z: number; yaw: number } | null, where: string): void {
    const L = this.logic;
    const y = yurt(L);
    const held = at ? `${where}|${y.rack.join()}|${y.wall.join()}|${Object.keys(y.chest).length > 6 ? 2 : 1}` : '';
    if (held === this.held) return;
    this.held = held;
    if (this.things) {
      this.group.remove(this.things);
      this.things.geometry.dispose();
      this.things = null;
    }
    if (!at) return;
    const y0 = this.ground(at.x, at.z);
    const sy = Math.sin(at.yaw), cy = Math.cos(at.yaw);
    /** the ground under a place of the yurt's own frame (z out of the door), over the ground at its middle */
    const gy = (lx: number, lz: number): number => this.ground(at.x + lx * cy + lz * sy, at.z - lx * sy + lz * cy) - y0;
    const b = new MeshBuilder();
    const box = new THREE.BoxGeometry(1, 1, 1);
    const ico = new THREE.IcosahedronGeometry(1, 1);
    const WOOD = col(0x6a4a2e), DARK = col(0x3a2a1e), BRASS = col(0xd09a3c);
    const bar = (x0: number, y0b: number, z0: number, x1: number, y1: number, z1: number, r: number, c: THREE.Color): void => {
      const dx = x1 - x0, dy = y1 - y0b, dz = z1 - z0, len = Math.hypot(dx, dy, dz);
      b.push().translate((x0 + x1) / 2, (y0b + y1) / 2, (z0 + z1) / 2).rotate(Math.acos(dy / len), Math.atan2(dx, dz), 0).add(new THREE.CylinderGeometry(r * 0.85, r, len, 6), c).pop();
    };
    /** a frame standing at an angle round the wall from the door, `r` m from the middle: x along the wall, z outward */
    const stand = (ang: number, r: number): void => {
      const lx = Math.sin(ang) * r, lz = Math.cos(ang) * r;
      b.push().translate(lx, gy(lx, lz), lz).rotate(0, ang, 0);
    };

    // ---- the chest, to the door's left: a painted sandyk on two runners, banded in brass
    stand(0.62, 3.75);
    for (const s of [-1, 1]) b.push().translate(s * 0.3, 0.06, 0).scale(0.1, 0.12, 0.56).add(box, DARK).pop();
    b.push().translate(0, 0.35, 0).scale(0.92, 0.46, 0.5).add(box, col(0x8a2a22)).pop();
    b.push().translate(0, 0.58, 0).rotate(0, 0, Math.PI / 2).scale(1, 0.92, 1).add(new THREE.CylinderGeometry(0.25, 0.25, 1, 10, 1, false, 0, Math.PI), col(0x7a2420)).pop();
    for (const x of [-0.34, 0, 0.34]) {
      b.push().translate(x, 0.35, 0).scale(0.05, 0.47, 0.515).add(box, BRASS, [0, 0.3]).pop();
      b.push().translate(x, 0.58, 0).rotate(0, 0, Math.PI / 2).scale(1, 0.05, 1).add(new THREE.CylinderGeometry(0.258, 0.258, 1, 10, 1, false, 0, Math.PI), BRASS, [0, 0.3]).pop();
    }
    b.push().translate(0, 0.5, 0.26).scale(0.1, 0.12, 0.02).add(box, DARK).pop();
    // (a full chest: a felt bundle roped on its lid)
    if (Object.keys(y.chest).length > 6) b.push().translate(0.05, 0.9, 0).rotate(0, 0.3, Math.PI / 2).add(new THREE.CylinderGeometry(0.15, 0.15, 0.6, 9), col(0xcfc6ae)).pop();
    b.pop();

    // ---- the rack, to the door's right: two forked posts and a rail, the tack over it
    const n = Math.max(3, y.rack.length);
    const half = n * 0.21 + 0.12;
    stand(-0.72, 4.3);
    for (const s of [-1, 1]) {
      bar(s * half, -0.15, 0, s * half, 1.2, 0, 0.045, WOOD);
      bar(s * half, 1.1, 0, s * half + s * 0.1, 1.34, 0.03, 0.03, WOOD);
    }
    bar(-half - 0.12, 1.19, 0, half + 0.12, 1.19, 0, 0.035, WOOD);
    y.rack.forEach((id, i) => {
      const it = L.data.items[id] as { icon?: string; look?: string } | undefined;
      const look = it?.look ?? '';
      const kind = it?.icon ?? '';
      b.push().translate((i - (y.rack.length - 1) / 2) * 0.42, 1.19, 0);
      if (kind === 'saddle') {
        const t = tackLook(look).saddle;
        const leather = col(t?.leather ?? 0x6a4426), metal = col(t?.metal ?? 0x4a3524);
        b.push().translate(0, 0.07, 0).scale(0.17, 0.07, 0.25).add(ico, leather).pop();
        b.push().translate(0, 0.13, 0.2).rotate(-0.35, 0, 0).scale(0.075, 0.1, 0.03).add(ico, t?.metal ? metal : leather, [0, t?.metal ? 0.35 : 0]).pop();
        b.push().translate(0, 0.13, -0.21).rotate(0.3, 0, 0).scale(0.13, 0.09, 0.03).add(ico, t?.metal ? metal : leather, [0, t?.metal ? 0.35 : 0]).pop();
        for (const s of [-1, 1]) {
          b.push().translate(s * 0.15, -0.12, 0).rotate(0, 0, s * 0.16).scale(0.025, 0.36, 0.3).add(box, leather).pop();
          bar(s * 0.16, -0.2, 0.02, s * 0.2, -0.52, 0.02, 0.012, DARK);
          b.push().translate(s * 0.2, -0.56, 0.02).rotate(0, Math.PI / 2, 0).add(new THREE.TorusGeometry(0.05, 0.012, 4, 8), col(0x8a8a8e), [0, 0.3]).pop();
        }
      } else if (kind === 'blanket') {
        const t = tackLook(undefined, undefined, look).blanket;
        const field = col(t?.field ?? 0xb8ab8a), trim = col(t?.trim ?? 0x8a2a20);
        b.push().translate(0, 0.04, 0).scale(0.36, 0.03, 0.14).add(box, field).pop();
        for (const s of [-1, 1]) {
          b.push().translate(0, -0.2, s * 0.06).rotate(s * 0.08, 0, 0).scale(0.36, 0.5, 0.025).add(box, field).pop();
          b.push().translate(0, -0.42, s * 0.085).rotate(s * 0.08, 0, 0).scale(0.365, 0.07, 0.028).add(box, trim).pop();
          for (const x of [-1, 1]) b.push().translate(x * 0.17, -0.2, s * 0.074).rotate(s * 0.08, 0, 0).scale(0.03, 0.5, 0.028).add(box, trim).pop();
          if (t?.pattern) for (const x of [-0.09, 0, 0.09]) for (const v of [-0.12, -0.28]) b.push().translate(x + (v < -0.2 ? 0.045 : 0), v, s * 0.08).scale(0.024, 0.024, 0.008).add(ico, trim).pop();
        }
      } else {
        const t = tackLook(undefined, look).bridle;
        const leather = col(t?.leather ?? 0x5a3d26), metal = col(t?.metal ?? 0x8a8a8e);
        b.push().translate(0, -0.2, 0.03).scale(1, 1.6, 1).add(new THREE.TorusGeometry(0.1, 0.013, 4, 12), leather).pop();
        b.push().translate(0, -0.25, 0.045).rotate(0, 0.5, 0).scale(1, 1.2, 1).add(new THREE.TorusGeometry(0.085, 0.011, 4, 12), leather).pop();
        bar(0.02, -0.36, 0.04, 0.1, -0.78, 0.07, 0.009, leather);
        bar(-0.02, -0.36, 0.04, -0.07, -0.74, 0.02, 0.009, leather);
        for (const s of [-1, 1]) b.push().translate(s * 0.1, -0.2, 0.03).scale(0.022, 0.022, 0.022).add(ico, metal, [0, 0.4]).pop();
      }
      b.pop();
    });
    b.pop();

    // ---- the wall, either side of the door: each thing won, on the felt
    y.wall.forEach((id, i) => {
      const icon = (L.data.items[id] as { icon?: string } | undefined)?.icon ?? '';
      const side = i % 2 ? -1 : 1;
      const ang = side * (0.42 + Math.floor(i / 2) * 0.3);
      const lx = Math.sin(ang) * 2.84, lz = Math.cos(ang) * 2.84;
      b.push().translate(lx, gy(lx, lz) + 1.12 - (Math.floor(i / 2) % 2) * 0.08, lz).rotate(0, ang, 0);
      if (icon === 'pelt') {
        // a pelt stretched head down: the hide, its four legs and its tail, darker along the spine
        const hide = col(id.includes('grey') ? 0x9c9ca2 : id.includes('smoke') ? 0xbdb6aa : 0x8c8f9a);
        b.push().translate(0, 0, 0.02).scale(0.2, 0.33, 0.02).add(ico, hide).pop();
        b.push().translate(0, 0, 0.035).scale(0.045, 0.3, 0.012).add(ico, hide.clone().multiplyScalar(0.62)).pop();
        for (const sx of [-1, 1]) for (const sv of [-1, 1]) b.push().translate(sx * 0.2, sv * 0.22, 0.02).rotate(0, 0, sx * sv * -0.7).scale(0.05, 0.14, 0.015).add(ico, hide).pop();
        b.push().translate(0, 0.42, 0.02).scale(0.035, 0.15, 0.015).add(ico, hide.clone().multiplyScalar(0.8)).pop();
        b.push().translate(0, -0.36, 0.02).scale(0.08, 0.08, 0.02).add(ico, hide).pop();
      } else if (icon === 'fang') {
        // a pair of tusks on a dark board
        b.push().translate(0, 0, 0.02).scale(0.34, 0.2, 0.025).add(box, DARK).pop();
        for (const s of [-1, 1]) {
          bar(s * 0.03, -0.05, 0.05, s * 0.12, 0.0, 0.06, 0.028, col(0xe6dcc0));
          bar(s * 0.12, 0.0, 0.06, s * 0.16, 0.1, 0.06, 0.018, col(0xd8c8a0));
        }
      } else if (icon === 'ribbon') {
        // a standard: a pole against the wall, black horsetails under its head
        bar(0, -1.2, 0.1, 0, 1.15, 0.06, 0.022, WOOD);
        b.push().translate(0, 1.18, 0.06).scale(0.05, 0.07, 0.05).add(ico, BRASS, [0, 0.4]).pop();
        for (const a of [-0.5, 0, 0.5]) bar(Math.sin(a) * 0.03, 1.1, 0.07, Math.sin(a) * 0.16, 0.62, 0.1, 0.03, col(0x17140f));
      } else {
        // a thing on its board: gold a mask or a neck-ring, stone a carved face or a crystal, a relic pale as bone
        const c = icon === 'gold' ? col(0xe2a83a) : icon === 'stone' ? col(0x8e9096) : col(0xe2dac4);
        b.push().translate(0, 0, 0.02).scale(0.3, 0.34, 0.025).add(box, DARK).pop();
        if (id.includes('khan')) b.push().translate(0, 0, 0.05).add(new THREE.TorusGeometry(0.095, 0.022, 5, 14), c, [0, 0.45]).pop();
        else {
          b.push().translate(0, 0.01, 0.05).scale(0.095, 0.125, 0.05).add(ico, c, [0, icon === 'gold' ? 0.45 : 0.1]).pop();
          if (icon !== 'stone' || id.includes('captain')) for (const s of [-1, 1]) b.push().translate(s * 0.035, 0.04, 0.095).scale(0.02, 0.014, 0.012).add(ico, DARK).pop();
        }
      }
      b.pop();
    });

    if (!b.count) return;
    this.things = new THREE.Mesh(b.build(), (this.thingsMat ??= paintMaterial({ wrap: 0.45, brush: 0.2, brushScale: 3 })));
    this.things.position.set(at.x, y0, at.z);
    this.things.rotation.y = at.yaw;
    this.group.add(this.things);
  }
}
