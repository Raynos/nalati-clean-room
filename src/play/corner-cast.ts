// The corner's cast (order 2.9), as bodies: the rider on Marat's lent mare,
// Marat at his fold, a dozen sheep, one wolf in the tall grass and one rider
// on the far bank. It is put into the game only when asked for (`?cast=corner`,
// or Cast.corner from a tool), and it is here to be looked at: each member's
// mind is the least that shows what its body can do. Its places are on the
// ground order 2.2 cut (world/layout.ts: the ford, the fold, the wolf's
// grass). The corner's job and the noticing service are orders 2.3 and 7.6,
// and take these bodies over.
//
//  - The rider is the player: the new body follows the game's own figure
//    joint for joint, and in the saddle is placed on the mare's own saddle,
//    boots in her irons and her reins in his fists.
//  - The mare heeds the wolf before he shows: her ears go to him, then her head.
//  - The wolf lies in the grass, shows himself when the rider is near, stands
//    and looks, and runs when pressed or when he has looked long enough.
//  - The sheep graze as a flock, give way to a horse, and break from the wolf.
//  - Marat stands at his fold with his staff and watches the rider come.
//  - The far-bank rider sits his horse and stands in the stirrups to see.

import type * as THREE from 'three';
import type { Human } from '../actors/humanoid.ts';
import type { Steed } from '../actors/steed.ts';
import { FOLD, WOLF_GRASS } from '../world/layout.ts';
import type { BeastMember, Cast, HorseMember, PersonMember, Place } from './cast.ts';

/** What the staging needs of the game. */
export interface CornerGame {
  player: { pos: THREE.Vector3; mounted: boolean; human: Human };
  steed: Steed;
  world: { ground(x: number, z: number): number };
}

export interface CornerOpts {
  /** the wolf's lying place and where he faces */
  wolf?: { x: number; z: number; yaw?: number };
  /** how near the rider comes before the mare heeds the wolf, and before he shows, m */
  heedAt?: number;
  showAt?: number;
  /** leave out the flock, Marat or the far-bank rider (a clip of the wolf alone) */
  only?: 'wolf';
  /** false: no Marat of the cast's own (chapter 1, order 4.2: he is the camp's own, people.ts) */
  marat?: boolean;
}

export interface Corner {
  mare: HorseMember;
  rider: PersonMember;
  wolf: BeastMember;
  /** lie, show, run, gone */
  wolfState: 'lie' | 'show' | 'run' | 'gone';
  /** seconds since he showed */
  shown: number;
  sheep: BeastMember[];
  marat: PersonMember | null;
  far: PersonMember | null;
  farHorse: HorseMember | null;
  heedAt: number;
  showAt: number;
}

/**
 * The corner's places (docs/V2-BUILD.md section 6, "Places"), on the ground order 2.2 cut:
 *  - the wolf lies in his tall grass at the foot of the north bank;
 *  - the far-bank rider waters his horse on the north shore's shingle, within two metres of the water;
 *  - the fold is its gate, on the road at the bend, and Marat stands by its east post, between the gate and the pen;
 *  - the flock starts scattered on the turf of the south bank, above the ramp down to the ford.
 */
export const SITES = {
  wolf: { x: WOLF_GRASS.x, z: WOLF_GRASS.z },
  far: { x: 18, z: 169.6 },
  fold: { x: FOLD.gate.x, z: FOLD.gate.z },
  marat: { x: FOLD.posts[1].x - FOLD.gate.fz * 1.3 + FOLD.gate.fx * 0.9, z: FOLD.posts[1].z + FOLD.gate.fx * 1.3 + FOLD.gate.fz * 0.9 },
  flock: { x: -14, z: 219 },
};
/** Where each of the flock's dozen starts, round the flock's place. */
export const flockSpot = (i: number): { x: number; z: number } => {
  const a = i * 2.4, r = 2.5 + (i % 4) * 1.9;
  return { x: SITES.flock.x + Math.cos(a) * r, z: SITES.flock.z + Math.sin(a) * r };
};

/**
 * A sheep's body as the solid world meets it (her drawn body is beast-body.ts SHEEP: 0.8 m to the back, 1.3 m
 * long): her capsule, the step she takes without a jump, the steepest ground she climbs (V1's, skylife.ts
 * MAX_SLOPE.sheep) and the deepest water she wades. Order 2.2 cut the ground so that this body walks from the
 * flock's start to the fold's gate (tests/corner-ground.test.ts).
 */
export const SHEEP_BODY = { r: 0.3, h: 0.8, step: 0.25, slope: 0.45, wade: 0.35 } as const;

const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
const ease = (v: number, to: number, rate: number, dt: number): number => v + (to - v) * Math.min(1, rate * dt);
const turnTo = (yaw: number, to: number, rate: number, dt: number): number => yaw + clamp(wrap(to - yaw), -rate * dt, rate * dt);

export async function stageCorner(game: CornerGame, cast: Cast, o: CornerOpts = {}): Promise<Corner> {
  const { player, steed, world } = game;
  const eye = (): Place => ({ x: player.pos.x, y: player.pos.y + (player.mounted ? 2.3 : 1.6), z: player.pos.z });

  // ---- the mare and her rider
  const mare = cast.join(steed);
  const rider = await cast.person('rider', { x: player.pos.x, z: player.pos.z }, { follow: player.human });
  rider.mind = (m) => {
    const on = player.mounted ? mare : null;
    if (m.on !== on) {
      m.on = on;
      mare.rider = on ? m : null;
    }
  };

  // ---- the wolf
  const wp: { x: number; z: number; yaw?: number } = o.wolf ?? SITES.wolf;
  const wolf = await cast.beast('wolf', { x: wp.x, z: wp.z, yaw: wp.yaw ?? 0 });
  wolf.lie = 1;
  const C: Corner = { mare, rider, wolf, wolfState: 'lie', shown: 0, sheep: [], marat: null, far: null, farHorse: null, heedAt: o.heedAt ?? 30, showAt: o.showAt ?? 15 };
  let speed = 0;
  wolf.mind = (m, dt) => {
    const dx = player.pos.x - m.x, dz = player.pos.z - m.z;
    const d = Math.hypot(dx, dz);
    const toRider = Math.atan2(dx, dz);
    if (C.wolfState === 'lie') {
      m.lie = ease(m.lie, 1, 2, dt);
      m.alert = 0;
      m.look = d < C.heedAt ? eye() : null;
      if (d < C.showAt) {
        C.wolfState = 'show';
        C.shown = 0;
      }
    } else if (C.wolfState === 'show') {
      // up out of the grass, square to the rider, head high, eyes on him
      C.shown += dt;
      m.lie = Math.max(0, m.lie - dt / 0.8);
      m.alert = ease(m.alert, 1, 4, dt);
      m.look = eye();
      if (m.lie < 0.3) m.yaw = turnTo(m.yaw, toRider + 0.9, 1.2, dt);
      if (C.shown > 3 || d < Math.min(8, C.showAt * 0.55)) C.wolfState = 'run';
    } else if (C.wolfState === 'run') {
      // away from the rider, low and fast, looking back once
      C.shown += dt;
      m.lie = 0;
      m.alert = ease(m.alert, 0.2, 3, dt);
      m.look = C.shown < 4.2 ? eye() : null;
      m.yaw = turnTo(m.yaw, toRider + Math.PI, 3.2, dt);
      speed = ease(speed, 8.5, 1.6, dt);
      m.x += Math.sin(m.yaw) * speed * dt;
      m.z += Math.cos(m.yaw) * speed * dt;
      if (d > 70) {
        C.wolfState = 'gone';
        speed = 0;
      }
    } else {
      m.lie = ease(m.lie, 1, 1.5, dt);
      m.look = null;
      m.alert = 0;
      if (d > 90) C.wolfState = 'lie';
    }
  };
  // the mare heeds him before he shows
  mare.mind = (h) => {
    const d = Math.hypot(steed.x - wolf.x, steed.z - wolf.z);
    h.attend = C.wolfState !== 'gone' && d < C.heedAt ? { x: wolf.x, y: world.ground(wolf.x, wolf.z) + 0.5, z: wolf.z } : null;
  };
  if (o.only === 'wolf') return C;

  // ---- the flock: a dozen, grazing; they give way to a horse and break from the wolf
  for (let i = 0; i < 12; i++) {
    const s = await cast.beast('sheep', { ...flockSpot(i), yaw: i * 2.4 * 1.7 }, undefined, i * 0.31);
    s.graze = 1;
    let v = 0, wait = 1 + (i % 5) * 0.9, goal = s.yaw, mood = 0;
    s.mind = (m, dt) => {
      // the flock's middle, the rider, the wolf
      let cx = 0, cz = 0;
      for (const q of C.sheep) { cx += q.x; cz += q.z; }
      cx /= C.sheep.length;
      cz /= C.sheep.length;
      const rx = m.x - player.pos.x, rz = m.z - player.pos.z, rd = Math.hypot(rx, rz);
      const wx = m.x - wolf.x, wz = m.z - wolf.z, wd = Math.hypot(wx, wz);
      const wolfUp = C.wolfState === 'show' || C.wolfState === 'run';
      let want = 0;
      if (wolfUp && wd < 26) {
        // break: each her own way from him, a little apart
        goal = Math.atan2(wx, wz) + ((i % 5) - 2) * 0.22;
        want = 5.4;
        mood = 1;
      } else if (rd < 7) {
        // give way, toward the others
        goal = Math.atan2(rx + (cx - m.x) * 0.5, rz + (cz - m.z) * 0.5);
        want = rd < 4 ? 2.6 : 1.1;
        mood = 0.6;
      } else {
        mood = Math.max(0, mood - dt * 0.4);
        wait -= dt;
        const home = Math.hypot(cx - m.x, cz - m.z);
        if (wait < 0) {
          // a few steps to fresh grass, back toward the flock when she has strayed
          wait = 2.5 + ((i * 7 + Math.floor(m.x * 3)) % 5);
          goal = home > 7 ? Math.atan2(cx - m.x, cz - m.z) : m.yaw + ((i % 3) - 1) * 0.9;
          v = 0.45;
        }
        want = wait > 1.6 && wait < 3.2 ? 0.45 : 0;
        if (home > 9) want = 1;
      }
      v = ease(v, want, 2.5, dt);
      if (v > 0.05) m.yaw = turnTo(m.yaw, goal, 2.4, dt);
      m.x += Math.sin(m.yaw) * v * dt;
      m.z += Math.cos(m.yaw) * v * dt;
      m.graze = ease(m.graze, mood > 0.2 || v > 0.3 ? 0 : 1, 3, dt);
      m.alert = ease(m.alert, mood, 4, dt);
      m.look = mood > 0.5 ? (wolfUp && wd < 26 ? null : eye()) : null;
    };
    C.sheep.push(s);
  }

  // ---- Marat at his fold
  if (o.marat !== false) {
    const marat = await cast.person('marat', { ...SITES.marat, yaw: 0.4 });
    marat.mind = (m, dt) => {
      const dx = player.pos.x - m.x, dz = player.pos.z - m.z, d = Math.hypot(dx, dz);
      m.look = d < 40 ? eye() : null;
      if (d < 25) m.yaw = turnTo(m.yaw, Math.atan2(dx, dz), 1.2, dt);
      m.talk = ease(m.talk, d < 5 ? 1 : 0, 3, dt);
    };
    C.marat = marat;
  }

  // ---- the rider on the far bank
  const fp = SITES.far;
  const farHorse = await cast.horse({ x: fp.x, z: fp.z, yaw: Math.atan2(player.pos.x - fp.x, player.pos.z - fp.z) + 0.7 }, { coat: 0x2b231e, points: 0x0d0b0a });
  const far = await cast.person('far-rider', fp, { on: farHorse });
  farHorse.mind = (h) => {
    h.attend = Math.hypot(player.pos.x - h.x, player.pos.z - h.z) < 60 ? eye() : null;
  };
  far.mind = (m, dt) => {
    const d = Math.hypot(player.pos.x - m.x, player.pos.z - m.z);
    m.look = eye();
    // he stands in the stirrups to see the rider over the bank, and sits when he has him
    m.stand = ease(m.stand, d > 28 && d < 80 ? 1 : 0, 2, dt);
  };
  C.far = far;
  C.farHorse = farHorse;
  return C;
}
