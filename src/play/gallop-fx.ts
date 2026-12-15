// What a horse at speed throws up and leaves behind him (V2-FINISH 8; bars B1, B3, B19): at each footfall the gait
// model reports (actors/gait.ts, the same events the hoof sound and the pressed grass take), dust and pebbles off a
// road or scree, clods and cut grass off turf, powder off snow and spray out of water; and at the top of a burst,
// thin lines of the wind going by the lens. All of it is the one effects pool's particles (gfx/particles.ts): no new
// draw, no texture, a hundred or so alive at a gallop out of the pool's 1,536.
import type { FootEvent } from '../actors/gait.ts';
import { G } from '../gfx/globals.ts';
import { P } from '../gfx/particles.ts';
import type { Fx } from '../gfx/fx.ts';
import type { SurfaceSample } from '../world/layout.ts';

export interface GallopGround {
  surface(x: number, z: number): SurfaceSample;
  /** m of water over the bed at (x, z) */
  water(x: number, z: number): number;
}

/** The figures, in one place. Speeds m/s, sizes m, lives s. */
export const GALLOP_FX = {
  /** below this pace a hoof raises nothing; from `full` up it raises all it can */
  from: 3.2,
  full: 13,
  /** dry ground: the share of road, gravel and rock under the hoof from which it is dust and not turf */
  dry: 0.4,
  /** (`carry`: the share of his own pace the dust leaves the hoof with, forward: it rolls on behind his heels and is
   *  spent before the lens, 5 m behind him, rides through it; left standing, it met the lens as a pale blot) */
  dust: { n: 3, life: [0.5, 0.85], size: [0.16, 1.0], rgb: [0.66, 0.57, 0.44], carry: 0.55 },
  turf: { clods: 3, blades: 2, haze: 1, clod: [0.2, 0.14, 0.085], hazeRgb: [0.6, 0.56, 0.42] },
  snow: [0.92, 0.94, 0.98],
  /** the wind's lines at a burst: how many a second at its top, how far ahead and aside of the lens they start */
  lines: { rate: 26, ahead: [5, 24], aside: [1.6, 8], up: [-0.4, 3.6], back: 34, life: 0.32, size: 0.07 },
} as const;

// its own dice: the game's Math.random is seeded under ?media and in replays, and what a hoof throws must not move it
let seed = 0x2f6e2b1;
const r01 = (): number => {
  seed ^= seed << 13;
  seed ^= seed >>> 17;
  seed ^= seed << 5;
  return (seed >>> 0) / 4294967296;
};
const rnd = (k: number): number => (r01() - 0.5) * 2 * k;

/**
 * What a puff off a hoof keeps of each channel under a low sun. The pool lights every puff with the sun and the sky
 * (particles.ts: 0.42 of the one, 0.75 of the other) and knows no shade; at dusk the ground he rides is in the hills'
 * long shade and the dust stood over it as a pink cloud lit like noon. From a sun 26 degrees up down to one 7 degrees
 * up, the dust gives up the sun's share but a fifth, and is lit by the sky as the ground under it is.
 */
const low = [1, 1, 1];
function lowSun(): number[] {
  const s = G.uSunColor.value, a = G.uAmbSky.value;
  const up = Math.min(1, Math.max(0, (G.uSunDir.value.y - 0.12) / (0.44 - 0.12)));
  const keep = 0.2 + 0.8 * up * up * (3 - 2 * up);
  low[0] = (0.42 * s.r * keep + 0.75 * a.r) / Math.max(1e-4, 0.42 * s.r + 0.75 * a.r);
  low[1] = (0.42 * s.g * keep + 0.75 * a.g) / Math.max(1e-4, 0.42 * s.g + 0.75 * a.g);
  low[2] = (0.42 * s.b * keep + 0.75 * a.b) / Math.max(1e-4, 0.42 * s.b + 0.75 * a.b);
  return low;
}

export class GallopFx {
  private owed = 0;
  private readonly fx: Fx;
  private readonly ground: GallopGround;
  private readonly lite: boolean;

  /**
   * @param lite the phone's tier: half of everything
   */
  constructor(fx: Fx, ground: GallopGround, lite = false) {
    this.fx = fx;
    this.ground = ground;
    this.lite = lite;
  }

  /**
   * One hoof came down (or a jump's landing). `yaw` is the horse's heading and `speed` his pace: what is thrown goes
   * back and up from the hoof, and since he is gone from it at once it hangs behind him as his trail.
   */
  footfall(e: FootEvent, yaw: number, speed: number): void {
    if (!e.down) return;
    const F = GALLOP_FX;
    const sp = Math.abs(speed);
    let k = Math.min(1, Math.max(0, (sp - F.from) / (F.full - F.from)));
    if (e.landing) k = Math.max(k, 0.9);
    if (k <= 0) return;
    const p = this.fx.particles;
    const half = this.lite ? 0.5 : 1;
    const lo = lowSun();
    const bx = -Math.sin(yaw), bz = -Math.cos(yaw);
    const deep = this.ground.water(e.x, e.z);
    if (deep > 0.04) {
      // spray: thrown up and back, with a ring left on the water
      const y = e.y + deep;
      const n = Math.round((3 + 6 * k) * half);
      for (let i = 0; i < n; i++) {
        p.emit(P.streak, e.x + rnd(0.2), y, e.z + rnd(0.2), bx * sp * 0.22 + rnd(1.8), 2.2 + r01() * 3.4 * (0.5 + k), bz * sp * 0.22 + rnd(1.8), 0.45 + r01() * 0.3, 0.05, 0.02, 0.78, 0.9, 1.0, 13, 0.6);
      }
      p.emit(P.puff, e.x, y + 0.1, e.z, bx * 1.2, 0.9, bz * 1.2, 0.6, 0.2, 0.7 + k * 0.5, 0.82 * lo[0], 0.9 * lo[1], 0.96 * lo[2], 1.5, 1.2);
      p.emit(P.ring, e.x, y + 0.03, e.z, 0, 0, 0, 0.8, 0.15, 0.7 + k * 0.7, 0.8, 0.95, 1.0);
      return;
    }
    const s = this.ground.surface(e.x, e.z);
    const w = this.fx.windHere(e.x, e.z, 0.5);
    const y = e.y + 0.06;
    if (s.snow > 0.5) {
      const n = Math.max(1, Math.round((1 + 2 * k) * half));
      for (let i = 0; i < n; i++) {
        p.emit(P.puff, e.x + rnd(0.2), y, e.z + rnd(0.2), w.x + bx * 1.4 + rnd(0.8), 0.7 + r01() * 1.1, w.z + bz * 1.4 + rnd(0.8), 0.7 + r01() * 0.5, 0.14, 0.6 + k * 0.5, F.snow[0] * lo[0], F.snow[1] * lo[1], F.snow[2] * lo[2], 0.4, 1.8);
      }
      return;
    }
    // (a wet bed or bank raises none)
    const dry = (s.road + s.gravel + s.rock) * (1 - Math.min(1, s.wet * 1.5));
    if (dry > F.dry) {
      // dust: it swells and thins as it drifts off downwind, the last of it a length or two behind him
      const D = F.dust;
      const n = Math.max(1, Math.round(D.n * k * half));
      const grey = s.rock > 0.5 ? 0.9 : 1;
      for (let i = 0; i < n; i++) {
        const life = D.life[0] + r01() * (D.life[1] - D.life[0]) * k;
        const go = sp * D.carry * (0.8 + r01() * 0.4);
        p.emit(P.puff, e.x + rnd(0.22), y + r01() * 0.12, e.z + rnd(0.22), w.x - bx * go + rnd(0.7), 0.5 + r01() * 1.0 * k, w.z - bz * go + rnd(0.7), life, D.size[0], D.size[1] * (0.55 + 0.45 * k) * (0.8 + r01() * 0.4), D.rgb[0] * grey * lo[0], D.rgb[1] * grey * lo[1], D.rgb[2] * lo[2], -0.15, 2.2);
      }
      // and the grit off the hoof's toe
      const grit = Math.round(2 * k * half);
      for (let i = 0; i < grit; i++) {
        p.emit(P.dot, e.x + rnd(0.1), y, e.z + rnd(0.1), bx * (1.5 + r01() * 3) + rnd(1.2), 1.4 + r01() * 2.6, bz * (1.5 + r01() * 3) + rnd(1.2), 0.5 + r01() * 0.3, 0.03 + r01() * 0.025, 0.02, 0.36 * lo[0], 0.31 * lo[1], 0.25 * lo[2], 14, 0.8);
      }
      return;
    }
    // turf: clods of dark earth and a few blades thrown back, and the thinnest haze where the sod broke
    const T = F.turf;
    const clods = Math.round(T.clods * k * half);
    for (let i = 0; i < clods; i++) {
      const c = 0.8 + r01() * 0.4;
      p.emit(P.shard, e.x + rnd(0.12), y, e.z + rnd(0.12), bx * (1.6 + r01() * 3.4) * k + rnd(1.1), 1.8 + r01() * 3.2 * k, bz * (1.6 + r01() * 3.4) * k + rnd(1.1), 0.55 + r01() * 0.4, 0.045 + r01() * 0.05, 0.03, T.clod[0] * c * lo[0], T.clod[1] * c * lo[1], T.clod[2] * c * lo[2], 13, 0.7);
    }
    const blades = Math.round(T.blades * k * half * (0.5 + Math.min(1, s.tall + 0.5) * 0.5));
    for (let i = 0; i < blades; i++) {
      const c = 0.75 + r01() * 0.5;
      p.emit(P.shard, e.x + rnd(0.3), y + 0.1 + r01() * 0.3, e.z + rnd(0.3), bx * (0.8 + r01() * 2.4) + rnd(1.6), 1.4 + r01() * 2.6, bz * (0.8 + r01() * 2.4) + rnd(1.6), 0.7 + r01() * 0.5, 0.035 + r01() * 0.03, 0.03, 0.3 * c * lo[0], 0.5 * c * lo[1], 0.12 * c * lo[2], 8, 1.4);
    }
    if (k > 0.55 && !this.lite) {
      for (let i = 0; i < T.haze; i++) {
        p.emit(P.puff, e.x + rnd(0.2), y + 0.1, e.z + rnd(0.2), w.x + bx * 1.2 + rnd(0.5), 0.4 + r01() * 0.5, w.z + bz * 1.2 + rnd(0.5), 0.45 + r01() * 0.3, 0.1, 0.3 + r01() * 0.14, T.hazeRgb[0] * lo[0], T.hazeRgb[1] * lo[1], T.hazeRgb[2] * lo[2], -0.1, 1.6);
      }
    }
  }

  /**
   * The wind's lines at the top of a burst: thin pale streaks that start ahead of the lens, out to its sides, and go
   * back past it. `k` 0..1 is how far into the burst he is; (fx, fz) his heading; the lens at (cx, cy, cz).
   */
  lines(dt: number, k: number, fx: number, fz: number, cx: number, cy: number, cz: number, groundY: number): void {
    if (k <= 0.02 || this.lite) {
      this.owed = 0;
      return;
    }
    const L = GALLOP_FX.lines;
    this.owed += dt * L.rate * k;
    const p = this.fx.particles;
    while (this.owed >= 1) {
      this.owed -= 1;
      const side = (r01() < 0.5 ? -1 : 1) * (L.aside[0] + r01() * (L.aside[1] - L.aside[0]));
      const ahead = L.ahead[0] + r01() * (L.ahead[1] - L.ahead[0]);
      const x = cx + fx * ahead + fz * side, z = cz + fz * ahead - fx * side;
      const y = Math.max(groundY + 0.25, cy + L.up[0] + r01() * (L.up[1] - L.up[0]));
      const c = 0.16 + r01() * 0.14;
      p.emit(P.streak, x, y, z, -fx * L.back, rnd(0.4), -fz * L.back, L.life * (0.7 + r01() * 0.6), L.size, L.size * 0.5, c, c, c * 0.92, 0, 0);
    }
  }
}
