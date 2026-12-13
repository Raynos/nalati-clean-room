// The puzzles in the game (V2-BUILD 6.1a): src/game/puzzles.ts's four on the rider's interact, the sky's hour, the
// weather's wind and the save. The prompt names the part he stands at; its button works it. Each pays its prize
// once (the item and the flag puzzle:<id>, which a chapter's step can wait on), and the arrangement is kept in the
// save, so a half-turned circle is as it was left.
//
// What is drawn is a working stand-in until the graphics lane draws it (scratchpad notes-for-fable.md, "the
// puzzles"): the Watchers' turning stones and hands with a dark strip for each hand's shadow and a pale mark stone
// where it must fall; the crag's holed stones; the basin's water as a level; the ossuary's stones and marks.

import * as THREE from 'three';
import type { Input } from '../core/input.ts';
import type { Player } from '../actors/player.ts';
import { PUZZLE, type PuzzlePart, type WindRead, sunAt } from '../game/puzzles.ts';
import { PRIZES, type Puzzles } from '../game/data/puzzles.ts';
import { MeshBuilder, col, paintMaterial } from '../gfx/materials.ts';

export interface PuzzleGame {
  hour(): number;
  wind(): WindRead;
  setFlag(flag: string): void;
  hasFlag(flag: string): boolean;
  give(item: string): void;
  banner(title: string, line: string): void;
  getBlob<T>(key: string): T | undefined;
  setBlob(key: string, value: unknown): void;
  /** a part worked, a puzzle solved: heard (act-sound.ts puzzleSound) */
  sound?(id: string, what: 'work' | 'solved'): void;
}

type Id = keyof Puzzles;
const IDS: Id[] = ['circle', 'crags', 'veil', 'barrow'];
/** Which room a puzzle is in ('' above ground). */
const ROOM: Record<Id, string> = { circle: '', crags: '', veil: '', barrow: 'ossuary' };

const mat = (): THREE.ShaderMaterial => paintMaterial({ wrap: 0.4, brush: 0.06, doubleSide: true });
/** Give a geometry the paint material's colour and data. */
function paint(g: THREE.BufferGeometry, hex: number): THREE.BufferGeometry {
  const n = g.getAttribute('position').count;
  const c = new THREE.Color(hex);
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aData', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  return g;
}
/** A smooth unevenness of a place, -1..1: three sines at odd angles, enough for weathered stone. */
const lump = (x: number, y: number, z: number, f: number, seed: number): number =>
  (Math.sin(x * f * 1.7 + y * f * 0.9 + seed) + Math.sin(y * f * 2.3 - z * f * 1.3 + seed * 1.7) + Math.sin(z * f * 1.9 + x * f * 1.1 + seed * 2.3)) / 3;
/** Weather a smooth geometry: its surface pushed in and out along its normals by `amt` m, its normals made again. */
function rough(g: THREE.BufferGeometry, amt: number, seed = 0, f = 2.6): THREE.BufferGeometry {
  const P = g.getAttribute('position'), N = g.getAttribute('normal');
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    const d = (lump(x, y, z, f, seed) + lump(x, y, z, f * 2.7, seed + 5) * 0.4) * amt;
    P.setXYZ(i, x + N.getX(i) * d, y + N.getY(i) * d, z + N.getZ(i) * d);
  }
  g.computeVertexNormals();
  return g;
}
/** Stone's paint: its tone broken in patches, darker toward its foot, a little lichen where the patch is high. */
const stonePaint = (hex: number, foot = 0, seed = 0) => (p: THREE.Vector3, _n: THREE.Vector3, out: THREE.Color): void => {
  const k = lump(p.x, p.y, p.z, 3.1, seed + 9);
  out.set(hex).multiplyScalar(0.86 + 0.2 * k).multiplyScalar(0.72 + 0.28 * Math.min(1, Math.max(0, (p.y - foot) / 0.6)));
  if (k > 0.45) out.lerp(_lichen, (k - 0.45) * 0.9);
};
const _lichen = new THREE.Color(0x9a9a58);
/** A round bar between two places. */
function bar(b: MeshBuilder, a: number[], c: number[], r: number, paint: THREE.Color, r1 = r): void {
  const dx = c[0] - a[0], dy = c[1] - a[1], dz = c[2] - a[2], len = Math.hypot(dx, dy, dz);
  b.push().translate((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2).rotate(Math.acos(dy / len), Math.atan2(dx, dz), 0).add(new THREE.CylinderGeometry(r1, r, len, 7), paint).pop();
}

/**
 * A Watcher (6.1a, pass 1): a stone warrior as the steppe's balbals are cut, a slab that narrows to the shoulders, a
 * round head with a brow, a nose and a moustache, a belt, a cup held to the chest in his left hand, and in his right
 * a spear levelled out ahead of him (z), its head `out` m from his middle and `h` m up: the hand whose shadow is read.
 */
function watcherGeometry(out: number, h: number): THREE.BufferGeometry {
  const b = new MeshBuilder();
  const dark = col(0x5a584f), pale = col(0xa9a598);
  b.push().translate(0, 1.2, 0).scale(1, 1, 0.62).add(rough(new THREE.CylinderGeometry(0.3, 0.43, 1.9, 14, 7), 0.035, 1), stonePaint(STONE, 0.25, 1)).pop();
  b.push().translate(0, 2.33, 0).scale(0.27, 0.3, 0.25).add(rough(new THREE.SphereGeometry(1, 14, 10), 0.05, 2, 3.5), stonePaint(STONE, 0, 2)).pop();
  b.push().translate(0, 2.42, 0.2).scale(0.32, 0.05, 0.08).add(new THREE.SphereGeometry(1, 8, 6), dark).pop();
  b.push().translate(0, 2.32, 0.235).scale(0.04, 0.1, 0.05).add(new THREE.SphereGeometry(1, 8, 6), pale).pop();
  b.push().translate(0, 2.2, 0.215).scale(0.15, 0.03, 0.05).add(new THREE.SphereGeometry(1, 8, 6), dark).pop();
  b.push().translate(0, 1.02, 0).scale(1.06, 1, 0.68).add(new THREE.CylinderGeometry(0.41, 0.42, 0.1, 14), dark).pop();
  // the left arm across the chest, a cup in its hand
  bar(b, [-0.3, 1.82, 0.06], [-0.33, 1.42, 0.17], 0.075, pale);
  bar(b, [-0.33, 1.42, 0.17], [-0.06, 1.5, 0.27], 0.065, pale);
  b.push().translate(-0.04, 1.58, 0.28).add(new THREE.CylinderGeometry(0.075, 0.05, 0.13, 9), dark).pop();
  // the right arm down to the spear, and the spear levelled: its shaft, its leaf head, its butt behind the hand
  bar(b, [0.3, 1.82, 0.06], [0.2, 1.2, 0.26], 0.075, pale);
  bar(b, [0.2, 1.2, 0.26], [0.03, h + 0.03, 0.42], 0.065, pale);
  bar(b, [0, h, 0.12], [0, h, out - 0.34], 0.036, dark);
  bar(b, [0, h, out - 0.36], [0, h, out], 0.085, pale, 0.004);
  b.push().translate(0, h, 0.42).scale(0.07, 0.07, 0.09).add(new THREE.SphereGeometry(1, 8, 6), pale).pop();
  return b.build();
}

/** A holed stone of the crags (6.1a): an upright slab the wind has worn through, its hole's line along z, a rag tied in it. */
function holedStoneGeometry(): THREE.BufferGeometry {
  const b = new MeshBuilder();
  b.push().scale(1.18, 1.42, 0.62).add(rough(new THREE.TorusGeometry(0.55, 0.25, 9, 18), 0.055, 3, 3.2), stonePaint(0x9a968c, -0.9, 3)).pop();
  const rag = col(0xa83426);
  b.push().translate(0.06, 0.2, 0.02).rotate(0.1, 0.3, 0.25).scale(0.09, 0.56, 0.012).add(new THREE.BoxGeometry(1, 1, 1), rag).pop();
  b.push().translate(-0.03, 0.28, -0.02).rotate(-0.12, -0.2, -0.18).scale(0.07, 0.4, 0.012).add(new THREE.BoxGeometry(1, 1, 1), col(0xd8c8a0)).pop();
  return b.build();
}

/** The stair mouth the grille bars: the hall of the Forty's east door (dungeon-plan.ts d_hall_e), 3 m wide and 3.5 tall. */
const GRILLE = { x: 145.8, y: -7, z: 44, w: 3, h: 3.5 };

/**
 * The grille (8.3): bronze, gone green in its hollows. Upright bars a hand apart ending in spear points at the foot,
 * three flat bands across them, and on the middle band the Forty's mark, a ring with a bar through it, three times.
 * It stands in the y-z plane, its foot at the origin.
 */
function grilleGeometry(): THREE.BufferGeometry {
  const b = new MeshBuilder();
  const bronze = (p: THREE.Vector3, _n: THREE.Vector3, out: THREE.Color): void => {
    const k = 0.5 + 0.5 * Math.sin(p.y * 7.3 + p.z * 11.1) * Math.sin(p.z * 5.7 - p.y * 3.1);
    out.set(0x8a6230).lerp(_patina, k * k * 0.55);
  };
  const W = GRILLE.w, H = GRILLE.h;
  for (let i = 0; i < 11; i++) {
    const z = -W / 2 + 0.15 + (i * (W - 0.3)) / 10;
    b.push().translate(0, H / 2 + 0.1, z).add(new THREE.CylinderGeometry(0.032, 0.032, H - 0.2, 6, 1), bronze).pop();
    b.push().translate(0, 0.1, z).rotate(Math.PI, 0, 0).add(new THREE.ConeGeometry(0.05, 0.2, 6), bronze).pop();
  }
  for (const y of [0.55, H / 2, H - 0.3]) b.push().translate(0, y, 0).scale(0.05, y === H / 2 ? 0.5 : 0.12, W).add(new THREE.BoxGeometry(1, 1, 1), bronze).pop();
  for (const z of [-0.95, 0, 0.95]) {
    for (const s of [-1, 1]) {
      b.push().translate(s * 0.032, H / 2, z).rotate(0, 0, Math.PI / 2).add(new THREE.TorusGeometry(0.16, 0.028, 5, 18).rotateX(Math.PI / 2), col(0xb08a48)).pop();
      b.push().translate(s * 0.036, H / 2, z).scale(0.02, 0.05, 0.44).add(new THREE.BoxGeometry(1, 1, 1), col(0xb08a48)).pop();
    }
  }
  return b.build();
}
const _patina = new THREE.Color(0x4a7a66);

/** A stone of the ossuary (6.1a): a squared block to be pushed, a sunk panel cut in each side and the Forty's ring on its top. */
function pushStoneGeometry(): THREE.BufferGeometry {
  const b = new MeshBuilder();
  const dark = col(0x55534c), pale = col(0xc9c0a8);
  b.add(new THREE.BoxGeometry(1.1, 1.0, 1.1), stonePaint(STONE, -0.5, 4));
  for (let i = 0; i < 4; i++) {
    b.push().rotate(0, (i * Math.PI) / 2, 0);
    b.push().translate(0, 0, 0.553).scale(0.74, 0.62, 0.01).add(new THREE.BoxGeometry(1, 1, 1), dark).pop();
    b.push().translate(0, 0, 0.556).scale(0.56, 0.44, 0.012).add(new THREE.BoxGeometry(1, 1, 1), stonePaint(0x7f7c73, -0.5, 5)).pop();
    b.pop();
  }
  b.push().translate(0, 0.503, 0).rotate(-Math.PI / 2, 0, 0).add(new THREE.RingGeometry(0.26, 0.36, 20), pale).pop();
  return b.build();
}

const STONE = 0x8d8a80;
const PALE = 0xd9d0b8;
const DARK = 0x1c1c26;
const WATER = 0x3f6d86;

export class PuzzleRoom {
  readonly all: Puzzles;
  readonly group = new THREE.Group();
  /** paid this session (for the bot and the tests): ids */
  readonly paid: string[] = [];
  private player: Player;
  private game: PuzzleGame;
  private material = mat();
  private turners: THREE.Object3D[][] = [[], [], []];
  private shadows: THREE.Mesh[] = [];
  private basin: THREE.Mesh | null = null;
  private stones: THREE.Mesh[] = [];
  /** the grille across the chasm stair's mouth (8.3), and how far it has ground up into the roof (0..1) */
  private grille: THREE.Mesh | null = null;
  private grilleUp = 0;
  private saveT = 0;

  constructor(player: Player, all: Puzzles, game: PuzzleGame, scene: THREE.Object3D | null = null) {
    this.player = player;
    this.all = all;
    this.game = game;
    const kept = game.getBlob<Record<string, number[]>>('puzzles');
    for (const id of IDS) {
      const p = all[id];
      if (kept?.[id]) p.load(kept[id]);
      if (game.hasFlag(PRIZES[id].flag)) p.solved = true;
    }
    this.build();
    if (scene) scene.add(this.group);
  }

  /** The part he stands at (in its room, on foot, within reach), nearest first. */
  near(): { id: Id; i: number; part: PuzzlePart } | null {
    const P = this.player;
    if (P.mounted || !P.alive || P.climbing) return null;
    let best: { id: Id; i: number; part: PuzzlePart } | null = null;
    let bd = PUZZLE.reach;
    for (const id of IDS) {
      if (ROOM[id] !== P.room || this.all[id].solved) continue;
      this.all[id].parts().forEach((part, i) => {
        const d = Math.hypot(part.x - P.pos.x, part.z - P.pos.z);
        if (d < bd && Math.abs(part.y - P.pos.y) < 2.5) {
          bd = d;
          best = { id, i, part };
        }
      });
    }
    return best;
  }

  prompt(): string {
    return this.near()?.part.word ?? '';
  }

  /** Before the rider's update: the prompt's button at a part works it (and is not also a mount or a talk). */
  input(input: Input): boolean {
    if (!input.hit('interact')) return false;
    const n = this.near();
    if (!n) return false;
    this.work(n.id, n.i);
    input.pressed.delete('interact');
    return true;
  }

  /** Work part i of a puzzle, from where he stands (the bot, the tests and the button come here). */
  work(id: Id, i: number): void {
    const P = this.player;
    if (id === 'barrow') this.all.barrow.act(i, P.pos.x, P.pos.z);
    else this.all[id].act(i);
    this.game.sound?.(id, 'work');
    this.saveT = 0.01;
  }

  update(dt: number): void {
    const A = this.all;
    A.circle.update(this.game.hour());
    A.crags.update(dt, this.game.wind());
    A.veil.update(dt);
    this.grilleUp += ((A.barrow.solved ? 1 : 0) - this.grilleUp) * Math.min(1, dt * 0.6);
    for (const id of IDS) {
      const p = A[id];
      const pr = PRIZES[id];
      if (p.solved && !this.game.hasFlag(pr.flag)) {
        this.game.setFlag(pr.flag);
        this.game.give(pr.item);
        this.game.banner(pr.title, pr.line);
        this.game.sound?.(id, 'solved');
        this.paid.push(id);
        this.saveT = 0.01;
      }
    }
    // the arrangement into the save, a moment after it changes (and the basin's level now and then)
    if (this.saveT > 0 && (this.saveT -= dt) <= 0) this.keep();
    this.draw();
  }

  keep(): void {
    const out: Record<string, number[]> = {};
    for (const id of IDS) out[id] = this.all[id].save();
    this.game.setBlob('puzzles', out);
  }

  // ------------------------------------------------------------------ the stand-ins

  private add(g: THREE.BufferGeometry, hex: number, x: number, y: number, z: number, yaw = 0): THREE.Mesh {
    const m = new THREE.Mesh(paint(g, hex), this.material);
    m.position.set(x, y, z);
    m.rotation.y = yaw;
    this.group.add(m);
    return m;
  }

  private build(): void {
    const A = this.all;
    let watcher: THREE.BufferGeometry | null = null;
    let holed: THREE.BufferGeometry | null = null;
    // the Watchers: a stone on a turning disc with a hand held out; the hand's shadow; its mark stone
    A.circle.watchers.forEach((w) => {
      this.add(new THREE.CylinderGeometry(1.2, 1.3, 0.25, 16), STONE, w.x, w.y + 0.12, w.z);
      const turn = new THREE.Group();
      turn.position.set(w.x, w.y, w.z);
      // (a stone warrior with a spear levelled, one mesh, the same for the three: he was a slab, an arm and a post)
      turn.add(new THREE.Mesh((watcher ??= watcherGeometry(PUZZLE.hand.out, PUZZLE.hand.h)), this.material));
      this.group.add(turn);
      this.turners[0].push(turn);
      // (his mark: a small pale stone, cut with a ring on its crown)
      this.add(rough(new THREE.SphereGeometry(0.5, 12, 8).scale(1, 0.5, 0.9), 0.04, 6), PALE, w.mark.x, w.y + 0.12, w.mark.z);
      this.add(new THREE.RingGeometry(0.16, 0.24, 16).rotateX(-Math.PI / 2), 0x6a6658, w.mark.x, w.y + 0.375, w.mark.z);
      const sh = this.add(new THREE.PlaneGeometry(0.22, 1).rotateX(-Math.PI / 2), DARK, w.x, w.y + 0.04, w.z);
      this.shadows.push(sh);
    });
    // the crag's holed stones: a ring on a plinth, turned to its hole's line
    A.crags.stones.forEach((s) => {
      // (a wind-worn slab holed through, a rag tied in the hole, on a rough foot of rock)
      this.add(rough(new THREE.SphereGeometry(1, 12, 8).scale(0.72, 0.4, 0.66), 0.07, 7), STONE, s.x, s.y + 0.28, s.z);
      const ring = new THREE.Mesh((holed ??= holedStoneGeometry()), this.material);
      ring.position.set(s.x, s.y + 1.32, s.z);
      this.group.add(ring);
      this.turners[1].push(ring);
    });
    // the basin: its water a disc at its level; the spout, the channel stone, the plug as stones
    const V = A.veil;
    this.add(new THREE.CylinderGeometry(1.3, 1.1, 0.12, 16), STONE, (V.at.spout.x + V.at.plug.x) / 2, V.at.spout.y - 0.05, (V.at.spout.z + V.at.plug.z) / 2);
    this.basin = this.add(new THREE.CylinderGeometry(1.2, 1.2, 0.05, 16), WATER, (V.at.spout.x + V.at.plug.x) / 2, V.at.spout.y, (V.at.spout.z + V.at.plug.z) / 2);
    // (the basin has a lip of worn stone, and its three stones are stones, not boxes)
    this.add(rough(new THREE.TorusGeometry(1.24, 0.13, 7, 22).rotateX(Math.PI / 2), 0.035, 8), STONE, (V.at.spout.x + V.at.plug.x) / 2, V.at.spout.y - 0.01, (V.at.spout.z + V.at.plug.z) / 2);
    V.parts().forEach((p, i) => this.add(rough(new THREE.SphereGeometry(1, 10, 8).scale(0.24, 0.3, 0.26), 0.05, 10 + i), i === 1 ? 0x7f7c73 : STONE, p.x, p.y + 0.24, p.z));
    // the ossuary: marks on the floor, and the two stones
    const B = A.barrow;
    for (const [c, r] of B.floor.marks) {
      const p = B.cellAt(c, r);
      // (the Forty's mark cut in the flag: a ring and a bar across it, not a pale square)
      this.add(new THREE.RingGeometry(0.34, 0.47, 24).rotateX(-Math.PI / 2), PALE, p.x, p.y + 0.03, p.z);
      this.add(new THREE.PlaneGeometry(0.66, 0.1).rotateX(-Math.PI / 2), PALE, p.x, p.y + 0.031, p.z);
    }
    for (const [c, r] of B.floor.shut) {
      const p = B.cellAt(c, r);
      this.add(new THREE.BoxGeometry(1.3, 0.2, 1.3), DARK, p.x, p.y + 0.1, p.z);
    }
    // the grille across the chasm stair at the hall's east end, down until the ossuary's stones are set
    this.grille = new THREE.Mesh(grilleGeometry(), this.material);
    this.grille.position.set(GRILLE.x, GRILLE.y, GRILLE.z);
    this.grilleUp = B.solved ? 1 : 0;
    this.group.add(this.grille);
    B.stones.forEach(() => {
      const m = new THREE.Mesh(pushStoneGeometry(), this.material);
      this.group.add(m);
      this.stones.push(m);
    });
  }

  private draw(): void {
    const A = this.all;
    if (this.grille) {
      // (it grinds up in jerks, as a thing hauled on a chain does, and is gone into the roof at the top)
      const u = this.grilleUp, jerk = u > 0.01 && u < 0.99 ? Math.sin(u * 60) * 0.012 : 0;
      this.grille.position.y = GRILLE.y + u * (GRILLE.h + 0.2) + jerk;
      this.grille.visible = u < 0.995;
    }
    const hour = this.game.hour();
    const s = sunAt(hour);
    A.circle.watchers.forEach((w, i) => {
      this.turners[0][i].rotation.y = (w.turn * Math.PI) / 4;
      const t = A.circle.shadowTip(i, hour);
      const sh = this.shadows[i];
      sh.visible = !!t && s.y < 0.6;
      if (t) {
        const a = (w.turn * Math.PI) / 4;
        const bx = w.x + Math.sin(a) * PUZZLE.hand.out;
        const bz = w.z + Math.cos(a) * PUZZLE.hand.out;
        const len = Math.hypot(t.x - bx, t.z - bz);
        sh.position.set((bx + t.x) / 2, w.y + 0.04, (bz + t.z) / 2);
        sh.rotation.y = Math.atan2(t.x - bx, t.z - bz);
        sh.scale.set(1, 1, Math.max(0.01, len));
      }
    });
    A.crags.stones.forEach((st, i) => {
      // the ring's hole looks along the stone's line
      this.turners[1][i].rotation.y = (st.turn * Math.PI) / 4;
    });
    if (this.basin) {
      this.basin.position.y = A.veil.at.spout.y - 0.05 + A.veil.level * 0.55;
      this.basin.visible = A.veil.level > 0.01;
    }
    A.barrow.stones.forEach(([c, r], i) => {
      const p = A.barrow.cellAt(c, r);
      this.stones[i].position.set(p.x, p.y + 0.5, p.z);
    });
  }
}
