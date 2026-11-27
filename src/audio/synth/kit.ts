// Sound-design building blocks layered by the sfx / loop recipes.
import {
  ad, bp, bq, buf, drive, dust, env, formants, glottal, harm, hp, lin, lp, mix, modal, metalModes, osc, pink,
  brown, white, xp, am, gain,
} from './dsp.ts';
import type { P, R } from './dsp.ts';

/** Sine body thump with exponential pitch drop f0 → f1 (tau seconds). */
export function thump(r: R, f0: number, f1: number, t60: number, drv = 1.6, tau = 0.03): Float32Array {
  const x = osc(r, t60 * 1.05, 'sin', (t) => f1 + (f0 - f1) * Math.exp(-t / tau));
  ad(x, r.sr, 0.0012, t60);
  return drv > 1 ? drive(x, drv) : x;
}

/** Filtered noise burst. */
export function burst(
  r: R,
  t60: number,
  type: 'lp' | 'hp' | 'bp',
  f: P,
  q: P = 0.9,
  attack = 0.0008,
  color: 'white' | 'pink' | 'brown' = 'white',
): Float32Array {
  const dur = t60 * 1.05 + attack;
  const x = color === 'white' ? white(r, dur) : color === 'pink' ? pink(r, dur) : brown(r, dur);
  bq(x, r.sr, type, f, q);
  if (type === 'bp' && typeof q === 'number' && q > 2) bq(x, r.sr, 'bp', f, q);
  return ad(x, r.sr, attack, t60);
}

/** Bright transient click. */
export function click(r: R, f = 3000, t60 = 0.012): Float32Array {
  return burst(r, t60, 'hp', f, 0.7, 0.0002);
}

/** Air whoosh: band-passed noise with a moving centre and a bell envelope peaking at peakT. */
export function swish(r: R, dur: number, f: P, q: P, peakT: number, color: 'white' | 'pink' = 'white'): Float32Array {
  const x = color === 'white' ? white(r, dur) : pink(r, dur);
  bq(x, r.sr, 'bp', f, q);
  const sr = r.sr;
  for (let i = 0; i < x.length; i++) {
    const t = i / sr;
    let e: number;
    if (t < peakT) {
      const u = t / peakT;
      e = u * u * u;
    } else {
      const u = (t - peakT) / Math.max(1e-3, dur - peakT);
      e = Math.pow(1 - Math.min(1, u), 2.2);
    }
    x[i] *= e;
  }
  return x;
}

/** Crackle: dense impulses band-passed. */
export function crackle(r: R, dur: number, rate: P, f: number, q = 0.8, amp: P = 1): Float32Array {
  const x = dust(r, dur, rate, amp);
  return bp(x, r.sr, f, q);
}

/** Many tiny resonant pieces (gravel, rubble, debris). density = events/sec over time. */
export function debris(
  r: R,
  dur: number,
  density: P,
  fLo: number,
  fHi: number,
  t60: [number, number] = [0.02, 0.07],
  amp: P = 1,
): Float32Array {
  const out = buf(r, dur);
  const g = r.rng;
  const step = 0.002;
  for (let t = 0; t < dur; t += step) {
    const d = typeof density === 'number' ? density : density(t);
    if (g.next() < d * step) {
      const f = fLo * Math.pow(fHi / fLo, g.next());
      const tt = g.r(t60[0], t60[1]);
      const m = modal(r, tt, [
        [f, 1, tt],
        [f * g.r(1.6, 2.9), 0.5, tt * 0.6],
      ]);
      const a = (typeof amp === 'number' ? amp : amp(t)) * g.r(0.25, 1);
      mix(out, m, r.sr, t, a);
    }
  }
  return out;
}

/** Small bells / buckles of horse tack. */
export function jingle(r: R, count: number, spread = 0.12, base = 3800): Float32Array {
  const out = buf(r, spread + 0.4);
  const g = r.rng;
  for (let k = 0; k < count; k++) {
    const f = base * g.r(0.75, 1.5);
    const m = modal(r, 0.35, [
      [f, 1, g.r(0.12, 0.3)],
      [f * 2.76, 0.5, 0.12],
      [f * 1.51, 0.35, 0.18],
    ]);
    mix(out, m, r.sr, g.r(0, spread), g.r(0.4, 1));
  }
  mix(out, click(r, 5000, 0.008), r.sr, 0, 0.4);
  return out;
}

/** Water bubble: short sine that rises in pitch. */
export function bubble(r: R, f: number, t60: number): Float32Array {
  const x = osc(r, t60, 'sin', (t) => f * (1 + 2.5 * t / t60));
  return ad(x, r.sr, 0.0008, t60);
}

export function bubbles(r: R, dur: number, rate: P, fLo: number, fHi: number, amp = 1): Float32Array {
  const out = buf(r, dur + 0.06);
  const g = r.rng;
  const step = 0.002;
  for (let t = 0; t < dur; t += step) {
    if (g.next() < (typeof rate === 'number' ? rate : rate(t)) * step) {
      const f = fLo * Math.pow(fHi / fLo, g.next());
      mix(out, bubble(r, f, g.r(0.012, 0.05)), r.sr, t, amp * g.r(0.2, 1));
    }
  }
  return out;
}

/** A splash; size ~0.5 (foot) .. 2 (big plunge). */
export function splash(r: R, size: number): Float32Array {
  const g = r.rng;
  const dur = 0.25 + 0.55 * size;
  const out = buf(r, dur + 0.2);
  const s = white(r, dur);
  lp(s, r.sr, xp(0, 5000, dur, 700));
  bq(s, r.sr, 'hs', 2500, 0.7, -4);
  ad(s, r.sr, 0.004 + 0.01 * size, dur * 0.8);
  mix(out, s, r.sr, 0, 0.8);
  const b = bubbles(r, dur, lin(0, 300 * size, dur, 20), 350, 1600 / Math.sqrt(size), 0.5);
  mix(out, b, r.sr, 0.01, 1);
  mix(out, thump(r, 140 / size, 70, 0.06 + 0.05 * size, 1.2), r.sr, 0, 0.35 * size);
  // droplets falling back
  if (size > 0.8) mix(out, debris(r, dur, lin(0, 0, 0.15, 60 * size, dur, 0), 1500, 4500, [0.008, 0.025], 0.4), r.sr, 0.1, 0.6);
  return out;
}

/** Stick-slip friction creak: pulse train exciting resonances. */
export function creak(r: R, dur: number, rate: P, res: ReadonlyArray<readonly [number, number, number]>, amp: P = 1): Float32Array {
  const x = buf(r, dur);
  const g = r.rng;
  const sr = r.sr;
  let ph = 0;
  for (let i = 0; i < x.length; i++) {
    const t = i / sr;
    ph += (typeof rate === 'number' ? rate : rate(t)) * (1 + 0.25 * g.bi()) / sr;
    if (ph >= 1) {
      ph -= 1;
      x[i] = (typeof amp === 'number' ? amp : amp(t)) * g.r(0.5, 1);
    }
  }
  return formants(x, sr, res);
}

export const WOOD_RES: ReadonlyArray<readonly [number, number, number]> = [
  [420, 12, 1],
  [980, 14, 0.7],
  [2150, 16, 0.4],
  [3400, 18, 0.2],
];

export const STONE_RES: ReadonlyArray<readonly [number, number, number]> = [
  [160, 4, 1],
  [380, 5, 0.8],
  [820, 6, 0.5],
  [1900, 6, 0.25],
];

// ---------------------------------------------------------------- voices

type F3 = readonly [number, number, number];
const VOWELS: Record<string, readonly F3[]> = {
  a: [[800, 7, 1], [1150, 9, 0.55], [2900, 11, 0.22], [3900, 12, 0.1]],
  o: [[450, 6, 1], [800, 8, 0.45], [2830, 11, 0.12], [3800, 12, 0.06]],
  u: [[325, 5, 1], [700, 8, 0.25], [2530, 11, 0.08], [3500, 12, 0.04]],
  e: [[400, 6, 1], [1700, 10, 0.45], [2600, 11, 0.3], [3600, 12, 0.12]],
  i: [[290, 6, 1], [1900, 11, 0.35], [2900, 12, 0.35], [3800, 12, 0.15]],
  n: [[300, 4, 1], [1100, 5, 0.25], [2300, 6, 0.2], [3300, 6, 0.1]], // nasal
};

export type Vowel = 'a' | 'o' | 'u' | 'e' | 'i' | 'n';

/** Formant set, optionally morphing a → b between t0..t1, scaled by shift. */
export function vowel(a: Vowel, shift = 1, b?: Vowel, t0 = 0, t1 = 1): [P, number, number][] {
  const A = VOWELS[a];
  const B = b ? VOWELS[b] : A;
  return A.map((fa, k) => {
    const fb = B[k];
    const f: P = b ? lin(t0, fa[0] * shift, t1, fb[0] * shift) : fa[0] * shift;
    return [f, fa[1], (fa[2] + fb[2]) / 2] as [P, number, number];
  });
}

export interface VoiceOpts {
  jitter?: number;
  shimmer?: number;
  rough?: number;
  breath?: number;
  breathF?: number;
  tilt?: number;
  pure?: boolean;
}

/** Formant voice: glottal (or near-pure harmonic) source + aspiration through formants. */
export function voice(r: R, dur: number, f0: P, fm: ReadonlyArray<readonly [P, number, number]>, o: VoiceOpts = {}): Float32Array {
  const src = o.pure
    ? harm(r, dur, f0, [1, 0.45, 0.22, 0.12, 0.06, 0.03], o.jitter ?? 0.002)
    : glottal(r, dur, f0, { jitter: o.jitter, shimmer: o.shimmer, rough: o.rough, tilt: o.tilt });
  if (o.breath) {
    const b = white(r, dur);
    hp(b, r.sr, o.breathF ?? 600);
    mix(src, b, r.sr, 0, o.breath);
  }
  const y = formants(src, r.sr, fm);
  if (o.pure) mix(y, src, r.sr, 0, 0.35);
  return y;
}

/** Inharmonic bell / chime. */
export function bell(r: R, f: number, t60 = 1.2, bright = 1): Float32Array {
  return modal(r, t60 * 1.1, [
    [f, 1, t60],
    [f * 2.0, 0.55, t60 * 0.7],
    [f * 2.76, 0.4 * bright, t60 * 0.5],
    [f * 5.4, 0.22 * bright, t60 * 0.3],
    [f * 8.93, 0.1 * bright, t60 * 0.18],
    [f * 1.003, 0.4, t60 * 0.9],
  ]);
}

/** Small gold pieces / coins tinkling. */
export function goldRain(r: R, dur: number, density: P, amp = 1): Float32Array {
  const out = buf(r, dur + 0.5);
  const g = r.rng;
  const step = 0.003;
  for (let t = 0; t < dur; t += step) {
    if (g.next() < (typeof density === 'number' ? density : density(t)) * step) {
      const f = g.r(2400, 7500);
      const tt = g.r(0.08, 0.45);
      const m = modal(r, tt * 1.1, [
        [f, 1, tt],
        [f * 1.0 + g.r(3, 9), 0.7, tt],
        [f * 2.41, 0.35, tt * 0.5],
      ]);
      mix(out, m, r.sr, t, amp * g.r(0.15, 1));
    }
  }
  return out;
}

/** Metallic clang. */
export function clang(r: R, base: number, t60: number, count = 7, bright = 1): Float32Array {
  return modal(r, t60 * 1.2, metalModes(r.rng, base, count, t60, bright));
}

/** Rumble bed: brown noise low-passed with a slowly wandering amplitude. */
export function rumble(r: R, dur: number, f: P, wobble = 6): Float32Array {
  const x = brown(r, dur);
  lp(x, r.sr, f, 0.8);
  lp(x, r.sr, f, 0.6);
  if (wobble > 0) {
    const g = r.rng;
    am(x, r.sr, () => wobble * (0.7 + 0.6 * g.next()), 0.5, g.next());
  }
  return x;
}

/** Breath huff (horse / human exhale). */
export function huff(r: R, dur: number, f = 800, q = 1.2): Float32Array {
  const x = white(r, dur);
  bp(x, r.sr, f, q);
  lp(x, r.sr, 3500);
  return env(x, r.sr, 0, 0, dur * 0.15, 1, dur * 0.45, 0.6, dur, 0);
}

export { gain, drive, mix, ad, env, white, pink, brown, osc, lp, hp, bp };
