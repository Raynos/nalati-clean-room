// Chapter 8, When the Stones Wake (order 6.7; V2-BUILD 10, chapter 8; V2-PLAN 4, "The pass": stone is a wall to ride
// outside of). Two rules the chapter needs, pure, for the game and the tests:
//
//  - A balbal awake is a wall that walks. A horse is not ridden through it: one square ahead of him, close, is
//    refused as a brink is (he checks and holds, and at a canter or more he rears), so the pass at a stone goes
//    by its side, close and slow, the axe's pass (pass.ts PASS.axe). A stone is never trampled.
//  - The Captain is fought on foot inside the Circle of the Watchers: while that is the step, the horse will not go
//    in among the Watchers. From outside, the ground inside the ring is refused; one already inside may ride out.
//
// The axe's own motion is V1's swing until the graphics lane makes it new (notes-for-fable.md, "the axe").

import type { Logic } from '../game/logic.ts';

/** The Circle of the Watchers (layout.ts poi stone_ring; props.ts stands its fourteen stones at 13.5 m). */
export const CIRCLE = { x: 190, z: 138, r: 13.5 };
/** Chapter 8 and its step with the Captain (data/quests-main.ts mq_stones). */
export const STONES_QUEST = 'mq_stones';
export const CAPTAIN_STEP = 3;

/** A stone is a wall to a horse within this ahead of his chest (m, plus a share of his speed), this far off his line. */
export const WALL = { ahead: 2.2, lead: 0.12, side: 1.15, rear: 7 };

/** The step is the Captain's: the circle is for a man on foot. */
export function captainOnFoot(L: Logic): boolean {
  const p = L.progress(STONES_QUEST);
  return !!p && !p.done && p.step === CAPTAIN_STEP;
}

const inCircle = (x: number, z: number, pad = 0): boolean => Math.hypot(x - CIRCLE.x, z - CIRCLE.z) < CIRCLE.r + pad;

/** Whether the horse, at (fromX, fromZ), refuses ground at (x, z): inside the circle, from outside it, in the Captain's step. */
export function circleShut(L: Logic, x: number, z: number, fromX: number, fromZ: number): boolean {
  return inCircle(x, z, 0.8) && !inCircle(fromX, fromZ, 0.8) && captainOnFoot(L);
}

/**
 * Whether a stone at (dx, dz) from the horse, heading `yaw` at `speed` m/s, stands square in his way: ahead of his
 * chest within WALL.ahead (more at speed) and within WALL.side of his line. Yaw is the world's (ahead is sin, cos).
 */
export function stoneAhead(yaw: number, speed: number, dx: number, dz: number): boolean {
  const sx = Math.sin(yaw), sz = Math.cos(yaw);
  const fwd = dx * sx + dz * sz;
  const side = Math.abs(dx * sz - dz * sx);
  return fwd > 0 && fwd < WALL.ahead + Math.abs(speed) * WALL.lead && side < WALL.side;
}
