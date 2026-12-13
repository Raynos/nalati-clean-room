// Water (docs/V2-BUILD.md 7.17, order 2.2a): how deep is too deep for each
// body, how fast it goes there, and the horse's paddle.
//
// To the knee, wading slows you. To the chest it slows you more, and you
// cannot fight. Deeper, rider and horse swim: the body floats with the water
// at its chest, so nobody stands on the bed where the water is over the
// chest, and nobody drowns. He swims with you on his back at a walk's pace;
// on foot you swim at half a walk.
//
// The horse's swimming motion is the gait model's own: his stride clock runs
// on the ground he covers, his feet are let go as in a jump (gait.ts, `air`),
// and each foot's sole is put where SWIM_STROKE has it before his body is
// posed. SWIM_STROKE is data, in the shape of a gait source's swing (a sole's
// path through the stroke, in his own frame): the walk chosen in order 2.8
// may replace it, or the table, without touching what reads it.
//
// No imports but types: this file runs under plain node.

import type { Gait } from './gait.ts';

/** A body's water: the depth (m) that is to its knee and to its chest. */
export interface WaterBody {
  knee: number;
  chest: number;
}

/** The rider on foot (1.76 m: his knee bone at 0.5 m, his chest at 1.27 m). */
export const FOOT_WATER: WaterBody = { knee: 0.5, chest: 1.3 };
/** The horse with a rider up: his knee, and the water at the point of his shoulder when he floats. */
export const RIDE_WATER: WaterBody = { knee: 0.5, chest: 1.3 };

/**
 * The speeds. Wading is V1's (player.ts before 7.17): the top speed falls straight from all of it on dry ground to
 * `wade.foot` of it at `wade.footAt` m on foot, and to `wade.ride` at `wade.rideAt` m mounted, so water at the knee
 * slows him and water at the chest slows him more. Swimming, it is `foot` m/s on foot (half the rider's walk,
 * 2.5 m/s) and `ride` m/s mounted (the horse's walk). A body that swims stops swimming only once the water is `out`
 * m under its chest (so it does not flicker between the two at the edge).
 */
export const SWIM = {
  wade: { foot: 0.5, footAt: 0.8, ride: 0.62, rideAt: 0.9 },
  foot: 1.25,
  ride: 1.9,
  out: 0.08,
  /** how fast (1/s) a floating body comes to its line, and the most it rises or sinks (m/s) */
  float: 3,
  rise: 2.5,
  /** the horse swims nose up (rad), his head high (V1's head: 1 alert) */
  pitch: 0.1,
  head: 0.95,
};

export type Band = 'dry' | 'knee' | 'chest' | 'swim';

/** The band of water a body is in, given whether it is swimming already. */
export function bandOf(depth: number, w: WaterBody, swimming: boolean): Band {
  if (depth > w.chest || (swimming && depth > w.chest - SWIM.out)) return 'swim';
  if (depth > w.knee) return 'chest';
  if (depth > 0.05) return 'knee';
  return 'dry';
}

/** The share of its top speed a wading body keeps (1 dry; swimming has its own speed): V1's own line. */
export function wadeShare(depth: number, mounted: boolean): number {
  const W = SWIM.wade;
  const t = Math.min(1, Math.max(0, depth / (mounted ? W.rideAt : W.footAt)));
  return 1 + ((mounted ? W.ride : W.foot) - 1) * t;
}

/** Can a body in this band fight (swing, shoot, block, dodge)? Not with the water at its chest. */
export const canFightIn = (b: Band): boolean => b === 'dry' || b === 'knee';

// ---------------------------------------------------------------- the horse's paddle

/** A curve sampled at even steps round a stroke. */
type Loop = readonly number[];

/** One foot's sole through a stroke, from the place it hangs at rest: forward (m), up (m) and the hoof's turn (rad, toe forward). */
export interface SoleLoop {
  dz: Loop;
  dy: Loop;
  th: Loop;
}

export interface SwimStroke {
  /** the share of a stroke each foot is behind the stroke's start, LF RF LH RH: a trot's diagonal pairs */
  offset: readonly [number, number, number, number];
  /** fore and hind soles */
  fore: SoleLoop;
  hind: SoleLoop;
  /** the trunk round the stroke: bounce (m), pitch (rad, nose up, over SWIM.pitch) and flex (rad) */
  bounce: Loop;
  pitch: Loop;
  flex: Loop;
  /** strokes a second he keeps paddling at with no way on him, on top of the stride clock's own (strides covered) */
  idle: number;
}

/**
 * The paddle: a fore foot folds up under the chest, reaches forward and sweeps down and back; a hind foot tucks under
 * the belly and kicks back. A first table, made by hand from film of swimming horses: order 2.8's chosen walk may
 * replace it.
 */
export const SWIM_STROKE: SwimStroke = {
  offset: [0, 0.5, 0.5, 0],
  fore: {
    dz: [-0.35, -0.2, 0.15, 0.45, 0.55, 0.35, 0.0, -0.3],
    dy: [0.05, 0.35, 0.6, 0.5, 0.3, 0.1, 0.0, 0.0],
    th: [0.0, -1.4, -1.7, -0.9, -0.2, 0.1, 0.15, 0.1],
  },
  hind: {
    dz: [-0.45, -0.3, 0.0, 0.25, 0.3, 0.1, -0.2, -0.4],
    dy: [0.15, 0.35, 0.5, 0.45, 0.3, 0.1, 0.05, 0.1],
    th: [0.3, -0.2, -0.6, -0.5, -0.2, 0.1, 0.3, 0.35],
  },
  bounce: [0, 0.02, 0, -0.02, 0, 0.02, 0, -0.02],
  pitch: [0, 0.02, 0.03, 0.02, 0, -0.02, -0.03, -0.02],
  flex: [0, 0.03, 0, -0.03, 0, 0.03, 0, -0.03],
  idle: 0.35,
};

/** A loop's value at t strokes (wrapped). */
export function loopAt(c: Loop, t: number): number {
  const n = c.length;
  const x = (t - Math.floor(t)) * n;
  const i = Math.floor(x) % n;
  return c[i] + (c[(i + 1) % n] - c[i]) * (x - Math.floor(x));
}

/** Where his stroke is: the stride clock's strides, and `idle` strokes a second besides. */
export function strokeAt(g: Gait, time: number, S: SwimStroke = SWIM_STROKE): number {
  return g.phase + time * S.idle;
}

/**
 * Lay the paddle over the step the gait model has just taken (with `air` on, so his feet are free), by `w` (0..1):
 * the trunk's bounce, pitch and flex, and each foot's sole, its hoof's turn and its lift, where the stroke has them.
 * (x, y, z, yaw, pitch) is where he is drawn, as the step was given it. Call before his body is posed.
 */
export function paddle(g: Gait, stroke: number, w: number, x: number, y: number, z: number, yaw: number, pitch: number, S: SwimStroke = SWIM_STROKE): void {
  if (w <= 0) return;
  const R = g.rig, T = g.trunk;
  const bounce = loopAt(S.bounce, stroke), tp = loopAt(S.pitch, stroke), flex = loopAt(S.flex, stroke);
  T.bounce += (bounce - T.bounce) * w;
  T.pitch += (tp - T.pitch) * w;
  T.flex += (flex - T.flex) * w;
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const ct = Math.cos(T.pitch), st = Math.sin(T.pitch);
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  for (let f = 0; f < 4; f++) {
    const L = R.legs[f], F = g.feet[f], C = L.hind ? S.hind : S.fore;
    const u = stroke - S.offset[f];
    const dy = loopAt(C.dy, u);
    // his own frame: the sole where it hangs at rest, moved along the stroke, then turned with the trunk about its middle
    const by = L.soleY + dy - R.bodyY, bz = L.soleZ + loopAt(C.dz, u);
    const ty = R.bodyY + T.bounce + by * ct + bz * st, tz = -by * st + bz * ct;
    // and into the world, as the model carries a point of his body (tilted to `pitch`, turned to `yaw`)
    const wy = ty * cp + tz * sp, wz = -ty * sp + tz * cp;
    const px = x + L.x * cy + wz * sy, py = y + wy, pz = z - L.x * sy + wz * cy;
    F.ax += (px - F.ax) * w;
    F.ay += (py - F.ay) * w;
    F.az += (pz - F.az) * w;
    F.th += (loopAt(C.th, u) - F.th) * w;
    F.h += (Math.max(0, dy) - F.h) * w;
  }
}
