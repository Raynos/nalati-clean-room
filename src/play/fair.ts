// Fair first (V2-PLAN 5, order 4.9): the field gives an attacker away.
//
//   - Grass parts where a beast moves: a wolf, a leopard or a boar running
//     through the grass near the rider leaves it pressed behind it (the trail
//     of src/world/press.ts), and the one coming at him, or else the nearest
//     on the move or standing by him in the fight, pushes the grass aside
//     round itself (the grass's pushers, six of the eight: the rider and his
//     horse keep theirs).
//   - A blow from behind is heard first: an enemy that begins an attack on him
//     from off the picture is heard, and its seen twin put up (src/ui/twins.ts),
//     the moment it begins, before the blow can land.
//   - A beast winds up where the picture shows it: one it does not (off the
//     picture, behind the rider's body, under the right thumb's buttons) is
//     marked, and its brain circles it round to the open side first (B6).
//
// What to do is worked out here from the actors, the rider and the lens; what
// is pressed, pushed and played is done by the caller (src/play/combat.ts).
// No three.js.

import { wrapAngle } from '../core/math.ts';
import type { Actor } from '../game/ai/types.ts';

export const FAIR = {
  /** a beast this near the rider, m, and moving at least `moving` m/s, parts the grass */
  near: 40,
  moving: 0.6,
  /** it presses a print every `stride` m of its way, `print` m wide (times its size), this hard */
  stride: 0.7,
  print: 0.42,
  firm: 0.75,
  /**
   * pushers: how many of the grass's eight the beasts may have, and how wide one is (times its size), m. (Two until
   * Gate 4, B5: of a pack of three in the Wolf Meadows' grass the third was only a name. Four of six until B6's
   * second rerun: chapter 2's pack is six, and four name plates stood over two wolves)
   */
  pushers: 6,
  push: 1.25,
  /**
   * and one in the fight with him that stands and waits its turn this near, m, parts the grass as one on the move
   * does (B6's second rerun: a wolf standing 3 to 8 m off in the tall grass was a name plate with no wolf under it,
   * not an ear over the tips; only the ones moving or coming had the grass down round them)
   */
  stand: 16,
  /** the one coming at him pushes wider: the grass lies down round a wolf as it gathers to spring */
  pushAttack: 1.9,
  /** and wider still in its windup: it crouches in a pan of flattened grass some two metres across (Gate 4, B6) */
  pushWindup: 3.0,
  /** an attack begun this near, m, and this far off the middle of the picture past its edge, rad, is heard first */
  hear: 24,
  /**
   * a boss's attack is heard from further: the Storm Walker strikes the ground under him from 20 m and more, and his
   * 40-odd blows came with the striker off the picture and no mark toward him (Gate 4, B23)
   */
  hearBoss: 90,
  offEdge: 0.17,
  /**
   * Where a beast winds up (Gate 4, B6: its windup came behind the rider's body, under the right thumb's buttons, or
   * off the picture, and was never seen). A beast the picture does not show is marked for its brain (mem.lensOff:
   * 1 its head out of the picture or within `edge` of its side, 2 behind the rider's body, 3 under the right thumb's
   * buttons on an upright picture, `thumb` as u0, v0, u1, v1 of it), with the way round him to where it would be
   * seen (mem.lensAng, a bearing from him): `open` rad off the lens's line to his left or his right, as far off as it
   * is, whichever the picture shows (the nearer if both do; his left if neither). (`open` is about where the fight's
   * camera keeps the foe, src/core/camera.ts FIGHT.keep.) src/game/ai/beasts.ts (WOLF_LENS) circles a wolf there
   * before it winds up.
   */
  edge: 0.03,
  thumb: [0.68, 0.62, 1, 0.9],
  open: 0.3,
} as const;

/** The picture, for where a beast winds up (Gate 4, B6). */
export interface Lens {
  /** a world point's place in the picture, u 0..1 left to right and v 0..1 top to bottom, and how far it is from the lens, m; null behind it */
  at(x: number, y: number, z: number): [number, number, number] | null;
  /** the rider's body in the picture: u0, v0, u1, v1; and how far it is from the lens, m */
  rider: [number, number, number, number];
  riderD: number;
  /** an upright picture (a phone held so): the right thumb's buttons are over its lower right */
  upright: boolean;
}

/** Whether the picture shows a beast's head, there: 0 it does, else why not (FAIR.edge, the rider, FAIR.thumb). */
export function lensOff(lens: Lens, x: number, y: number, z: number): number {
  const s = lens.at(x, y, z);
  if (!s || s[0] < FAIR.edge || s[0] > 1 - FAIR.edge || s[1] < FAIR.edge || s[1] > 1 - FAIR.edge) return 1;
  const [u, v, d] = s;
  // (and clear of his outline by FAIR.edge: a head just over his own reads as his)
  const r = lens.rider, m = FAIR.edge;
  if (u > r[0] - m && u < r[2] + m && v > r[1] - m && v < r[3] && d > lens.riderD) return 2;
  const t = FAIR.thumb;
  if (lens.upright && u > t[0] && u < t[2] && v > t[1] && v < t[3]) return 3;
  return 0;
}

/** The beasts that move through the grass (the archetypes of src/play/actorviews.ts's quadrupeds that hunt). */
export const PARTS_GRASS = new Set(['wolf', 'leopard', 'boar']);

export interface Rider {
  x: number;
  z: number;
  room: string;
}

/** What the grass is told this frame. */
export interface Parting {
  /** prints: x, z, width, way x, way z, how hard */
  prints: Array<[number, number, number, number, number, number]>;
  /** pushers: x, y, z, width */
  pushes: Array<[number, number, number, number]>;
}

/** An attack begun out of the picture, to be heard first. */
export interface Heard {
  a: Actor;
  /** wolf for a wolf, blow for any other */
  kind: 'wolf' | 'blow';
}

interface Track {
  x: number;
  z: number;
  /** where it last pressed */
  px: number;
  pz: number;
  speed: number;
  attack: string;
}

export class FairFirst {
  private tracks = new Map<number, Track>();
  readonly parting: Parting = { prints: [], pushes: [] };
  readonly heard: Heard[] = [];

  /**
   * One frame: `yaw` is the lens's (src/core/camera.ts: it looks along -sin, -cos), `halfW` half the picture's
   * width as an angle, rad. `lens`, the picture, marks each beast it does not show (FAIR.edge; none in a test that
   * gives none).
   */
  update(dt: number, actors: readonly Actor[], rider: Rider, yaw: number, halfW: number, lens?: Lens): void {
    const P = this.parting;
    P.prints.length = 0;
    P.pushes.length = 0;
    this.heard.length = 0;
    const seen = new Set<number>();
    const pushOrder: Array<[number, Actor, number]> = [];
    for (const a of actors) {
      if (!a.alive || a.hidden || a.room !== rider.room) continue;
      const dx = a.x - rider.x;
      const dz = a.z - rider.z;
      const d = Math.hypot(dx, dz);
      const hear = a.def.tier === 'boss' ? FAIR.hearBoss : FAIR.hear;
      // where it would wind up: whether the picture shows it, and the way round him to where it would
      if (lens && PARTS_GRASS.has(a.def.archetype)) {
        const head = a.y + 0.7 * (a.def.scale ?? 1);
        const off = d > FAIR.near ? 0 : lensOff(lens, a.x, head, a.z);
        a.mem.lensOff = off;
        if (off) {
          const fwd = yaw + Math.PI;
          const rel = wrapAngle(Math.atan2(dx, dz) - fwd);
          const shown = (side: number): boolean =>
            !lensOff(lens, rider.x + Math.sin(fwd + side * FAIR.open) * d, head, rider.z + Math.cos(fwd + side * FAIR.open) * d);
          const left = shown(1), right = shown(-1);
          const side = left && right ? (rel < 0 ? -1 : 1) : right ? -1 : 1;
          a.mem.lensAng = wrapAngle(fwd + side * FAIR.open);
        }
      }
      if (d > Math.max(FAIR.near, hear)) continue;
      seen.add(a.id);
      let t = this.tracks.get(a.id);
      const fresh = !t;
      if (!t) {
        t = { x: a.x, z: a.z, px: a.x, pz: a.z, speed: 0, attack: a.attack };
        this.tracks.set(a.id, t);
      }
      const mx = a.x - t.x;
      const mz = a.z - t.z;
      t.speed = dt > 0 ? Math.hypot(mx, mz) / dt : 0;
      t.x = a.x;
      t.z = a.z;

      // heard first: an attack on him begun out of the picture
      const began = !fresh && a.aggro && a.attack !== '' && t.attack === '' && a.pose !== 'recover';
      t.attack = a.attack;
      if (began && d < hear) {
        const off = Math.abs(wrapAngle(Math.atan2(-dx, -dz) - yaw));
        if (off > halfW + FAIR.offEdge) this.heard.push({ a, kind: a.def.archetype === 'wolf' ? 'wolf' : 'blow' });
      }

      // the grass parts
      if (!PARTS_GRASS.has(a.def.archetype) || d > FAIR.near) continue;
      const size = a.def.scale ?? 1;
      const moving = t.speed > FAIR.moving;
      if (moving) {
        const gone = Math.hypot(a.x - t.px, a.z - t.pz);
        if (gone >= FAIR.stride) {
          P.prints.push([a.x, a.z, FAIR.print * size, a.x - t.px, a.z - t.pz, FAIR.firm]);
          t.px = a.x;
          t.pz = a.z;
        }
      } else {
        t.px = a.x;
        t.pz = a.z;
      }
      const coming = a.aggro && a.attack !== '' && a.pose !== 'recover';
      const waits = a.aggro && d < FAIR.stand;
      if (coming || moving || waits) pushOrder.push([coming ? d - 1000 : d, a, coming ? (a.pose === 'windup' ? FAIR.pushWindup : FAIR.pushAttack) * size : FAIR.push * size]);
    }
    for (const id of this.tracks.keys()) if (!seen.has(id)) this.tracks.delete(id);
    pushOrder.sort((p, q) => p[0] - q[0]);
    for (let i = 0; i < pushOrder.length && i < FAIR.pushers; i++) {
      const [, a, w] = pushOrder[i];
      P.pushes.push([a.x, a.y, a.z, w]);
    }
  }
}
