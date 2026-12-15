// The title's picture (V2-FINISH 9; Jake, 2026-12-15: "main menu looks cutoff", "dont see horse legs"): a low lens
// behind the rider and his horse, the two of them standing whole and large on the right of a wide screen (the words
// are a column on its left, src/ui/screen/title.ts) or in the middle band of an upright one (the words above them,
// the way in below), the valley and the snow range over their heads. The lens stands low, so the ground they stand on
// is a narrow band at the picture's foot and not a third of it.
import type * as THREE from 'three';

export interface TitleShot {
  pos: THREE.Vector3;
  look: THREE.Vector3;
  fov: number;
}

/**
 * The figures, in one place. `back` m: the least the lens stands behind the pair; `up` m: its height over their feet;
 * `foot`: how far up the picture their feet stand (0 its foot, 1 its top); `right`: how far right of the middle the
 * pair stands, as a share of the half-width; `fit`: the share of the half-width the pair may fill; `swing` rad: the
 * angle the lens stands round from due south of them (so the horse stands beyond the rider, not abreast) and how far
 * it drifts either way.
 */
export const TITLE_SHOT = {
  wide: { fov: 40, back: 8.2, up: 1.15, foot: 0.13, right: 0.4, fit: 0.36 },
  /** a phone on its side: the name is on the left and the way in on the right, so they stand in the middle */
  short: { fov: 40, back: 10.5, up: 1.3, foot: 0.2, right: 0.06, fit: 0.24 },
  tall: { fov: 52, back: 11, up: 1.6, foot: 0.255, right: 0, fit: 0.8 },
  swing: -0.32,
  drift: 0.13,
  /** m: a horse further from him than this is not in the picture's reckoning */
  pair: 9,
} as const;

/**
 * Set the title's lens. `t` s since the title came up; `aspect` the picture's; `short` a wide picture under 520 px
 * high; (px, py, pz) his feet; `horse` where his horse stands, or null; `ground` the land's height.
 */
export function titleShot(out: TitleShot, t: number, aspect: number, short: boolean, px: number, py: number, pz: number, horse: { x: number; z: number } | null, ground: (x: number, z: number) => number): void {
  const S = aspect < 1 ? TITLE_SHOT.tall : short ? TITLE_SHOT.short : TITLE_SHOT.wide;
  const a = TITLE_SHOT.swing + Math.sin(t * 0.08) * TITLE_SHOT.drift;
  // the lens looks along f; r is its right
  const fx = -Math.sin(a), fz = -Math.cos(a);
  const rx = Math.cos(a), rz = -Math.sin(a);
  let mx = px, mz = pz, half = 0.5;
  if (horse && Math.hypot(horse.x - px, horse.z - pz) < TITLE_SHOT.pair) {
    mx = (px + horse.x) / 2;
    mz = (pz + horse.z) / 2;
    // half of what they span across the picture, and a horse's own width
    half = Math.abs((horse.x - px) * rx + (horse.z - pz) * rz) / 2 + 0.7;
  }
  const tan = Math.tan((S.fov * Math.PI) / 360);
  const wide = tan * Math.min(aspect, 2.4);
  // far enough back that the pair fills no more than its share of the width
  const back = Math.max(S.back, half / (S.fit * wide));
  const cx = mx - fx * back, cz = mz - fz * back;
  const feet = Math.max(py, ground(mx, mz));
  const cy = Math.max(ground(cx, cz) + 0.9, feet + S.up * (back / S.back) + Math.sin(t * 0.11) * 0.12);
  out.pos.set(cx, cy, cz);
  // the pitch that stands their feet `foot` of the way up the picture
  const pitch = -Math.atan((cy - feet) / back) - Math.atan((2 * S.foot - 1) * tan);
  const side = S.right * wide * back;
  out.look.set(mx - rx * side, cy + Math.tan(pitch) * back, mz - rz * side);
  out.fov = S.fov;
}
