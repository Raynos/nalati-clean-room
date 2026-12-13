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
import { paintMaterial } from '../gfx/materials.ts';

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
    // the Watchers: a stone on a turning disc with a hand held out; the hand's shadow; its mark stone
    A.circle.watchers.forEach((w) => {
      this.add(new THREE.CylinderGeometry(1.2, 1.3, 0.25, 16), STONE, w.x, w.y + 0.12, w.z);
      const turn = new THREE.Group();
      turn.position.set(w.x, w.y, w.z);
      const body = new THREE.Mesh(paint(new THREE.BoxGeometry(0.8, 2.4, 0.5), STONE), this.material);
      body.position.y = 1.45;
      const arm = new THREE.Mesh(paint(new THREE.BoxGeometry(0.16, 0.16, PUZZLE.hand.out), STONE), this.material);
      arm.position.set(0, PUZZLE.hand.h, PUZZLE.hand.out / 2);
      const post = new THREE.Mesh(paint(new THREE.BoxGeometry(0.14, PUZZLE.hand.h, 0.14), STONE), this.material);
      post.position.set(0, PUZZLE.hand.h / 2, PUZZLE.hand.out);
      turn.add(body, arm, post);
      this.group.add(turn);
      this.turners[0].push(turn);
      this.add(new THREE.CylinderGeometry(0.45, 0.55, 0.3, 10), PALE, w.mark.x, w.y + 0.15, w.mark.z);
      const sh = this.add(new THREE.PlaneGeometry(0.22, 1).rotateX(-Math.PI / 2), DARK, w.x, w.y + 0.04, w.z);
      this.shadows.push(sh);
    });
    // the crag's holed stones: a ring on a plinth, turned to its hole's line
    A.crags.stones.forEach((s) => {
      this.add(new THREE.CylinderGeometry(0.5, 0.7, 0.6, 8), STONE, s.x, s.y + 0.3, s.z);
      const ring = this.add(new THREE.TorusGeometry(0.55, 0.22, 6, 10), STONE, s.x, s.y + 1.2, s.z);
      this.turners[1].push(ring);
    });
    // the basin: its water a disc at its level; the spout, the channel stone, the plug as stones
    const V = A.veil;
    this.add(new THREE.CylinderGeometry(1.3, 1.1, 0.12, 16), STONE, (V.at.spout.x + V.at.plug.x) / 2, V.at.spout.y - 0.05, (V.at.spout.z + V.at.plug.z) / 2);
    this.basin = this.add(new THREE.CylinderGeometry(1.2, 1.2, 0.05, 16), WATER, (V.at.spout.x + V.at.plug.x) / 2, V.at.spout.y, (V.at.spout.z + V.at.plug.z) / 2);
    for (const p of V.parts()) this.add(new THREE.BoxGeometry(0.4, 0.5, 0.4), STONE, p.x, p.y + 0.25, p.z);
    // the ossuary: marks on the floor, and the two stones
    const B = A.barrow;
    for (const [c, r] of B.floor.marks) {
      const p = B.cellAt(c, r);
      this.add(new THREE.PlaneGeometry(1.2, 1.2).rotateX(-Math.PI / 2), PALE, p.x, p.y + 0.03, p.z);
    }
    for (const [c, r] of B.floor.shut) {
      const p = B.cellAt(c, r);
      this.add(new THREE.BoxGeometry(1.3, 0.2, 1.3), DARK, p.x, p.y + 0.1, p.z);
    }
    B.stones.forEach(() => this.stones.push(this.add(new THREE.BoxGeometry(1.1, 1.0, 1.1), STONE, 0, 0, 0)));
  }

  private draw(): void {
    const A = this.all;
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
