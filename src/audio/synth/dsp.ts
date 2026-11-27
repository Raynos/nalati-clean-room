// Pure DSP toolkit: renders sound into Float32Arrays with plain JS loops.
// No Web Audio dependency, so it runs in a Worker, on the main thread, or in
// Node for headless checks. Everything is deterministic given the Rng seed.

export type P = number | ((t: number) => number);

export class Rng {
  s: number;
  constructor(seed: number) {
    this.s = seed >>> 0 || 0x9e3779b9;
  }
  next(): number {
    let t = (this.s = (this.s + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  r(a: number, b: number): number {
    return a + (b - a) * this.next();
  }
  bi(): number {
    return this.next() * 2 - 1;
  }
  int(a: number, b: number): number {
    return Math.floor(this.r(a, b + 1));
  }
  pick<T>(a: readonly T[]): T {
    return a[Math.floor(this.next() * a.length) % a.length];
  }
  chance(p: number): boolean {
    return this.next() < p;
  }
  /** multiplicative jitter: 1 +- amt */
  j(amt: number): number {
    return 1 + amt * this.bi();
  }
}

export function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Render context. */
export interface R {
  sr: number;
  rng: Rng;
}

const TAU = Math.PI * 2;

export function pv(p: P, t: number): number {
  return typeof p === 'number' ? p : p(t);
}

export function n(r: R, sec: number): number {
  return Math.max(1, Math.ceil(sec * r.sr));
}

export function buf(r: R, sec: number): Float32Array {
  return new Float32Array(n(r, sec));
}

/** Linear breakpoints [t0,v0,t1,v1,...] → function of time. */
export function lin(...pts: number[]): (t: number) => number {
  const m = pts.length >> 1;
  return (t: number) => {
    if (t <= pts[0]) return pts[1];
    for (let i = 1; i < m; i++) {
      const t1 = pts[i * 2];
      if (t < t1) {
        const t0 = pts[i * 2 - 2];
        const v0 = pts[i * 2 - 1];
        const v1 = pts[i * 2 + 1];
        return v0 + ((v1 - v0) * (t - t0)) / (t1 - t0);
      }
    }
    return pts[m * 2 - 1];
  };
}

/** Exponential (geometric) breakpoints, for frequencies. Values must be > 0. */
export function xp(...pts: number[]): (t: number) => number {
  const m = pts.length >> 1;
  return (t: number) => {
    if (t <= pts[0]) return pts[1];
    for (let i = 1; i < m; i++) {
      const t1 = pts[i * 2];
      if (t < t1) {
        const t0 = pts[i * 2 - 2];
        const v0 = pts[i * 2 - 1];
        const v1 = pts[i * 2 + 1];
        return v0 * Math.pow(v1 / v0, (t - t0) / (t1 - t0));
      }
    }
    return pts[m * 2 - 1];
  };
}

// ---------------------------------------------------------------- noise

export function white(r: R, sec: number, amp = 1): Float32Array {
  const x = buf(r, sec);
  const g = r.rng;
  for (let i = 0; i < x.length; i++) x[i] = (g.next() * 2 - 1) * amp;
  return x;
}

export function pink(r: R, sec: number, amp = 1): Float32Array {
  const x = buf(r, sec);
  const g = r.rng;
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < x.length; i++) {
    const w = g.next() * 2 - 1;
    b0 = 0.99886 * b0 + w * 0.0555179;
    b1 = 0.99332 * b1 + w * 0.0750759;
    b2 = 0.969 * b2 + w * 0.153852;
    b3 = 0.8665 * b3 + w * 0.3104856;
    b4 = 0.55 * b4 + w * 0.5329522;
    b5 = -0.7616 * b5 - w * 0.016898;
    x[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11 * amp;
    b6 = w * 0.115926;
  }
  return x;
}

export function brown(r: R, sec: number, amp = 1): Float32Array {
  const x = buf(r, sec);
  const g = r.rng;
  let v = 0;
  for (let i = 0; i < x.length; i++) {
    v = (v + 0.02 * (g.next() * 2 - 1)) * 0.998;
    x[i] = v * 3.5 * amp;
  }
  return x;
}

/** Sparse random impulses (crackle). rate = events/sec (may vary over t). */
export function dust(r: R, sec: number, rate: P, amp: P = 1, opts?: { bipolar?: boolean; width?: number }): Float32Array {
  const x = buf(r, sec);
  const g = r.rng;
  const sr = r.sr;
  const w = opts?.width ?? 1;
  for (let i = 0; i < x.length; i++) {
    const t = i / sr;
    if (g.next() < pv(rate, t) / sr) {
      const a = pv(amp, t) * (0.3 + 0.7 * g.next()) * (opts?.bipolar === false ? 1 : g.next() < 0.5 ? -1 : 1);
      for (let k = 0; k < w && i + k < x.length; k++) x[i + k] += a * (1 - k / w);
    }
  }
  return x;
}

// ---------------------------------------------------------------- oscillators

export type Shape = 'sin' | 'tri' | 'saw' | 'sqr';

function blep(t: number, dt: number): number {
  if (t < dt) {
    t /= dt;
    return t + t - t * t - 1;
  }
  if (t > 1 - dt) {
    t = (t - 1) / dt;
    return t * t + t + t + 1;
  }
  return 0;
}

export function osc(r: R, sec: number, shape: Shape, freq: P, phase = 0): Float32Array {
  const x = buf(r, sec);
  const sr = r.sr;
  let ph = phase;
  let tri = 0;
  for (let i = 0; i < x.length; i++) {
    const f = pv(freq, i / sr);
    const dt = Math.min(0.49, Math.abs(f) / sr);
    let v: number;
    if (shape === 'sin') v = Math.sin(ph * TAU);
    else if (shape === 'saw') v = 2 * ph - 1 - blep(ph, dt);
    else {
      let sq = ph < 0.5 ? 1 : -1;
      sq += blep(ph, dt);
      sq -= blep((ph + 0.5) % 1, dt);
      if (shape === 'sqr') v = sq;
      else {
        tri = tri + 4 * dt * sq;
        tri *= 0.999;
        v = tri;
      }
    }
    x[i] = v;
    ph += f / sr;
    ph -= Math.floor(ph);
  }
  return x;
}

/** Sum of harmonics with amplitudes amps[k] for harmonic k+1. */
export function harm(r: R, sec: number, freq: P, amps: readonly number[], jitter = 0): Float32Array {
  const x = buf(r, sec);
  const sr = r.sr;
  let ph = r.rng.next();
  let jv = 0;
  const g = r.rng;
  for (let i = 0; i < x.length; i++) {
    let v = 0;
    for (let k = 0; k < amps.length; k++) v += amps[k] * Math.sin(ph * TAU * (k + 1));
    x[i] = v;
    if (jitter > 0) jv = jv * 0.995 + 0.005 * g.bi();
    ph += (pv(freq, i / sr) * (1 + jitter * jv * 8)) / sr;
    ph -= Math.floor(ph);
  }
  return x;
}

/**
 * Glottal-ish pulse source for voices: band-limited saw with jitter/shimmer,
 * optional period-doubling roughness (growl) and amplitude modulation.
 */
export function glottal(
  r: R,
  sec: number,
  f0: P,
  o: { jitter?: number; shimmer?: number; rough?: number; tilt?: number } = {},
): Float32Array {
  const x = buf(r, sec);
  const sr = r.sr;
  const g = r.rng;
  const jit = o.jitter ?? 0.01;
  const shim = o.shimmer ?? 0.05;
  const rough = o.rough ?? 0;
  let ph = 0;
  let amp = 1;
  let period = 0;
  let fj = 1;
  for (let i = 0; i < x.length; i++) {
    const f = pv(f0, i / sr) * fj;
    const dt = Math.min(0.49, f / sr);
    let v = 2 * ph - 1 - blep(ph, dt);
    v = -v; // falling ramp like glottal closure
    x[i] = v * amp;
    ph += dt;
    if (ph >= 1) {
      ph -= 1;
      period++;
      fj = 1 + jit * g.bi();
      amp = 1 + shim * g.bi();
      if (rough > 0 && period % 2 === 1) amp *= 1 - rough * (0.5 + 0.5 * g.next());
    }
  }
  // spectral tilt: glottal source falls ~12dB/oct; saw is 6; add one pole
  lp1(x, sr, o.tilt ?? 900);
  return x;
}

// ---------------------------------------------------------------- envelopes

/** Multiply by breakpoint envelope (linear) [t0,v0,...]. */
export function env(x: Float32Array, sr: number, ...pts: number[]): Float32Array {
  const f = lin(...pts);
  const end = pts[pts.length - 2];
  const endV = pts[pts.length - 1];
  for (let i = 0; i < x.length; i++) {
    const t = i / sr;
    x[i] *= t >= end ? endV : f(t);
  }
  return x;
}

/** Attack (linear, seconds) then exponential decay reaching -60 dB at t60. */
export function ad(x: Float32Array, sr: number, attack: number, t60: number, delay = 0): Float32Array {
  const k = Math.log(1000) / Math.max(1e-4, t60);
  const a = Math.max(1e-5, attack);
  for (let i = 0; i < x.length; i++) {
    const t = i / sr - delay;
    if (t < 0) x[i] = 0;
    else x[i] *= t < a ? t / a : Math.exp(-k * (t - a));
  }
  return x;
}

/** Multiply by arbitrary function of time. */
export function mul(x: Float32Array, sr: number, f: (t: number) => number): Float32Array {
  for (let i = 0; i < x.length; i++) x[i] *= f(i / sr);
  return x;
}

/** Amplitude modulation: 1 - depth + depth * (0.5+0.5 sin) */
export function am(x: Float32Array, sr: number, rate: P, depth: number, phase = 0): Float32Array {
  let ph = phase;
  for (let i = 0; i < x.length; i++) {
    x[i] *= 1 - depth + depth * (0.5 + 0.5 * Math.sin(ph * TAU));
    ph += pv(rate, i / sr) / sr;
  }
  return x;
}

export function fadeOut(x: Float32Array, sr: number, sec: number): Float32Array {
  const m = Math.min(x.length, Math.floor(sec * sr));
  for (let i = 0; i < m; i++) x[x.length - 1 - i] *= i / m;
  return x;
}

export function fadeIn(x: Float32Array, sr: number, sec: number): Float32Array {
  const m = Math.min(x.length, Math.floor(sec * sr));
  for (let i = 0; i < m; i++) x[i] *= i / m;
  return x;
}

// ---------------------------------------------------------------- filters

export function lp1(x: Float32Array, sr: number, f: number): Float32Array {
  const a = 1 - Math.exp((-TAU * f) / sr);
  let y = 0;
  for (let i = 0; i < x.length; i++) {
    y += a * (x[i] - y);
    x[i] = y;
  }
  return x;
}

export function hp1(x: Float32Array, sr: number, f: number): Float32Array {
  const a = Math.exp((-TAU * f) / sr);
  let px = 0, y = 0;
  for (let i = 0; i < x.length; i++) {
    y = a * (y + x[i] - px);
    px = x[i];
    x[i] = y;
  }
  return x;
}

export type BqType = 'lp' | 'hp' | 'bp' | 'notch' | 'peak' | 'ls' | 'hs';

/** RBJ biquad, time-varying freq/q recomputed every 16 samples. bp = 0 dB peak gain. */
export function bq(x: Float32Array, sr: number, type: BqType, freq: P, q: P = 0.707, gainDb = 0): Float32Array {
  let b0 = 0, b1 = 0, b2 = 0, a1 = 0, a2 = 0;
  let z1 = 0, z2 = 0;
  const A = Math.pow(10, gainDb / 40);
  const constant = typeof freq === 'number' && typeof q === 'number';
  const nyq = sr * 0.49;
  const calc = (t: number) => {
    const f = Math.min(nyq, Math.max(10, pv(freq, t)));
    const Q = Math.max(0.05, pv(q, t));
    const w = (TAU * f) / sr;
    const cw = Math.cos(w);
    const sw = Math.sin(w);
    const al = sw / (2 * Q);
    let B0: number, B1: number, B2: number, A0: number, A1: number, A2: number;
    switch (type) {
      case 'lp':
        B1 = 1 - cw; B0 = B1 / 2; B2 = B0; A0 = 1 + al; A1 = -2 * cw; A2 = 1 - al; break;
      case 'hp':
        B0 = (1 + cw) / 2; B1 = -(1 + cw); B2 = B0; A0 = 1 + al; A1 = -2 * cw; A2 = 1 - al; break;
      case 'bp':
        B0 = al; B1 = 0; B2 = -al; A0 = 1 + al; A1 = -2 * cw; A2 = 1 - al; break;
      case 'notch':
        B0 = 1; B1 = -2 * cw; B2 = 1; A0 = 1 + al; A1 = -2 * cw; A2 = 1 - al; break;
      case 'peak':
        B0 = 1 + al * A; B1 = -2 * cw; B2 = 1 - al * A; A0 = 1 + al / A; A1 = -2 * cw; A2 = 1 - al / A; break;
      case 'ls': {
        const s = 2 * Math.sqrt(A) * al;
        B0 = A * (A + 1 - (A - 1) * cw + s); B1 = 2 * A * (A - 1 - (A + 1) * cw); B2 = A * (A + 1 - (A - 1) * cw - s);
        A0 = A + 1 + (A - 1) * cw + s; A1 = -2 * (A - 1 + (A + 1) * cw); A2 = A + 1 + (A - 1) * cw - s; break;
      }
      default: {
        const s = 2 * Math.sqrt(A) * al;
        B0 = A * (A + 1 + (A - 1) * cw + s); B1 = -2 * A * (A - 1 + (A + 1) * cw); B2 = A * (A + 1 + (A - 1) * cw - s);
        A0 = A + 1 - (A - 1) * cw + s; A1 = 2 * (A - 1 - (A + 1) * cw); A2 = A + 1 - (A - 1) * cw - s;
      }
    }
    b0 = B0 / A0; b1 = B1 / A0; b2 = B2 / A0; a1 = A1 / A0; a2 = A2 / A0;
  };
  calc(0);
  for (let i = 0; i < x.length; i++) {
    if (!constant && (i & 15) === 0) calc(i / sr);
    const v = x[i];
    const y = b0 * v + z1;
    z1 = b1 * v - a1 * y + z2;
    z2 = b2 * v - a2 * y;
    x[i] = y;
  }
  return x;
}

export const lp = (x: Float32Array, sr: number, f: P, q: P = 0.707) => bq(x, sr, 'lp', f, q);
export const hp = (x: Float32Array, sr: number, f: P, q: P = 0.707) => bq(x, sr, 'hp', f, q);
export const bp = (x: Float32Array, sr: number, f: P, q: P = 1) => bq(x, sr, 'bp', f, q);
export const peak = (x: Float32Array, sr: number, f: P, q: P, db: number) => bq(x, sr, 'peak', f, q, db);

/** Parallel formant bank: sum of band-passes. formants: [freq, q, gain][] */
export function formants(x: Float32Array, sr: number, fs: ReadonlyArray<readonly [P, number, number]>): Float32Array {
  const out = new Float32Array(x.length);
  for (const [f, q, g] of fs) {
    const c = x.slice();
    bq(c, sr, 'bp', f, q);
    for (let i = 0; i < c.length; i++) out[i] += c[i] * g;
  }
  return out;
}

// ---------------------------------------------------------------- shaping & mixing

/** Soft saturation relative to the signal's own peak (level independent). */
export function drive(x: Float32Array, amt: number): Float32Array {
  const p = peakOf(x);
  if (p < 1e-9) return x;
  const k = Math.tanh(amt);
  const s = amt / p;
  const o = p / k;
  for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * s) * o;
  return x;
}

export function gain(x: Float32Array, g: number): Float32Array {
  for (let i = 0; i < x.length; i++) x[i] *= g;
  return x;
}

/** Add src into dst at time `at` (sec) scaled by g. */
export function mix(dst: Float32Array, src: Float32Array, sr: number, at = 0, g = 1): Float32Array {
  const o = Math.floor(at * sr);
  const m = Math.min(src.length, dst.length - o);
  for (let i = Math.max(0, -o); i < m; i++) dst[o + i] += src[i] * g;
  return dst;
}

export function peakOf(x: Float32Array): number {
  let p = 0;
  for (let i = 0; i < x.length; i++) {
    const a = Math.abs(x[i]);
    if (a > p) p = a;
  }
  return p;
}

export function normalize(x: Float32Array, target = 1): Float32Array {
  const p = peakOf(x);
  if (p > 1e-9) gain(x, target / p);
  return x;
}

export function reverse(x: Float32Array): Float32Array {
  return x.reverse();
}

/** Remove DC with a gentle high-pass and trim trailing silence. */
export function finish(x: Float32Array, sr: number, fadeSec = 0.01): Float32Array {
  hp1(x, sr, 18);
  let end = x.length;
  while (end > 1 && Math.abs(x[end - 1]) < 1e-4) end--;
  const y = end < x.length ? x.slice(0, Math.min(x.length, end + 64)) : x;
  fadeOut(y, sr, Math.min(fadeSec, y.length / sr / 4));
  return y;
}

// ---------------------------------------------------------------- physical / modal

/** Sum of exponentially decaying sines. modes: [freq, amp, t60][] */
export function modal(r: R, sec: number, modes: ReadonlyArray<readonly [number, number, number]>, bend = 0): Float32Array {
  const x = buf(r, sec);
  const sr = r.sr;
  for (const [f, a, t60] of modes) {
    if (f >= sr * 0.48) continue;
    const k = Math.exp(-Math.log(1000) / (Math.max(1e-3, t60) * sr));
    let ph = r.rng.next() * TAU;
    let amp = a;
    const end = Math.min(x.length, Math.ceil(t60 * 1.2 * sr));
    for (let i = 0; i < end; i++) {
      const fb = bend ? f * (1 + bend * Math.exp((-i / sr) * 30)) : f;
      x[i] += Math.sin(ph) * amp;
      ph += (TAU * fb) / sr;
      amp *= k;
    }
  }
  return x;
}

/** Generic inharmonic metal partial set around base frequency. */
export function metalModes(rng: Rng, base: number, count: number, t60: number, bright = 1): [number, number, number][] {
  const ratios = [1, 2.32, 4.25, 6.63, 9.38, 1.47, 3.1, 5.4, 7.9, 11.2];
  const out: [number, number, number][] = [];
  for (let i = 0; i < count; i++) {
    const rr = ratios[i % ratios.length] * (1 + 0.02 * rng.bi());
    out.push([base * rr, (1 / (1 + i * 0.6)) * (i > 3 ? bright : 1) * rng.r(0.6, 1), t60 * rng.r(0.5, 1.1) / (1 + i * 0.25)]);
  }
  return out;
}

/**
 * Karplus-Strong plucked string with fractional-delay tuning, pick position,
 * brightness, and t60 decay.
 */
export function pluck(
  r: R,
  freq: number,
  sec: number,
  o: { t60?: number; bright?: number; pick?: number; excite?: Float32Array; drift?: number } = {},
): Float32Array {
  const sr = r.sr;
  const x = buf(r, sec);
  const t60 = o.t60 ?? 2;
  const bright = o.bright ?? 0.5;
  const g = r.rng;
  // loss filter y = s0*x[n] + s1*x[n-1]; delay 0.5 sample at dc
  const s0 = 0.5 + 0.36 * bright;
  const s1 = 1 - s0;
  const lossDelay = s1; // approx phase delay of the 2-tap filter at low f
  const total = sr / freq - lossDelay;
  const N = Math.max(2, Math.floor(total - 0.5));
  const frac = total - N; // 0.5..1.5
  const ac = (1 - frac) / (1 + frac); // allpass coefficient
  const decay = Math.pow(10, -3 / (t60 * freq));
  // loop period = (size-1) line + s1 loss + frac allpass = sr/freq
  const size = N + 1;
  const line = new Float32Array(size);
  // excitation
  const pickPos = o.pick ?? 0.13;
  const ex = new Float32Array(size);
  if (o.excite) {
    for (let i = 0; i < size; i++) ex[i] = o.excite[i % o.excite.length];
  } else {
    let lpv = 0;
    const a = 0.15 + 0.85 * bright;
    for (let i = 0; i < size; i++) {
      lpv += a * (g.bi() - lpv);
      ex[i] = lpv;
    }
  }
  const pd = Math.max(1, Math.floor(pickPos * N));
  for (let i = 0; i < size; i++) line[i] = ex[i] - (i >= pd ? ex[i - pd] * 0.9 : 0);
  let mean = 0;
  for (let i = 0; i < size; i++) mean += line[i];
  mean /= size;
  for (let i = 0; i < size; i++) line[i] -= mean;
  let w = 0;
  let prev = 0;
  let apx = 0, apy = 0;
  for (let i = 0; i < x.length; i++) {
    const rd = (w + 1) % size;
    const v = line[rd];
    const lf = (s0 * v + s1 * prev) * decay;
    prev = v;
    // fractional allpass
    const y = ac * lf + apx - ac * apy;
    apx = lf;
    apy = y;
    line[w] = y;
    w = rd;
    x[i] = v;
  }
  return x;
}

// ---------------------------------------------------------------- space

/** Feedback echo with low-pass in the loop. Returns longer buffer. */
export function echo(x: Float32Array, sr: number, delay: number, fb: number, lpHz: number, tail: number, wet = 0.5): Float32Array {
  const out = new Float32Array(x.length + Math.floor(tail * sr));
  const d = Math.max(1, Math.floor(delay * sr));
  const line = new Float32Array(d);
  const a = 1 - Math.exp((-TAU * lpHz) / sr);
  let lpv = 0;
  let w = 0;
  for (let i = 0; i < out.length; i++) {
    const inp = i < x.length ? x[i] : 0;
    const dl = line[w];
    lpv += a * (dl - lpv);
    line[w] = inp + lpv * fb;
    w = (w + 1) % d;
    out[i] = inp + lpv * wet;
  }
  return out;
}

const COMB = [1116, 1188, 1277, 1356, 1422, 1491];
const AP = [556, 441, 341];

/** Compact Freeverb-style reverb. size 0..1, damp 0..1. Returns longer buffer. */
export function reverb(x: Float32Array, sr: number, o: { size?: number; damp?: number; wet?: number; dry?: number; tail?: number; pre?: number } = {}): Float32Array {
  const scale = sr / 44100;
  const tail = o.tail ?? 1.5;
  const out = new Float32Array(x.length + Math.floor(tail * sr));
  const fb = 0.7 + 0.28 * (o.size ?? 0.6);
  const damp = (o.damp ?? 0.4) * 0.8;
  const wet = o.wet ?? 0.3;
  const dry = o.dry ?? 1;
  const pre = Math.floor((o.pre ?? 0.01) * sr);
  const combs = COMB.map((c) => ({ b: new Float32Array(Math.floor(c * scale)), i: 0, s: 0 }));
  const aps = AP.map((c) => ({ b: new Float32Array(Math.floor(c * scale)), i: 0 }));
  for (let i = 0; i < out.length; i++) {
    const src = i - pre;
    const inp = src >= 0 && src < x.length ? x[src] * 0.12 : 0;
    let acc = 0;
    for (const c of combs) {
      const v = c.b[c.i];
      c.s = v * (1 - damp) + c.s * damp;
      c.b[c.i] = inp + c.s * fb;
      c.i = (c.i + 1) % c.b.length;
      acc += v;
    }
    for (const a of aps) {
      const v = a.b[a.i];
      a.b[a.i] = acc + v * 0.5;
      a.i = (a.i + 1) % a.b.length;
      acc = v - acc;
    }
    out[i] = (i < x.length ? x[i] * dry : 0) + acc * wet;
  }
  return out;
}

/** Make a seamless loop: render len+xf, crossfade the tail into the head. */
export function loopify(x: Float32Array, sr: number, xfSec: number): Float32Array {
  const xf = Math.floor(xfSec * sr);
  const L = x.length - xf;
  const out = x.slice(0, L);
  for (let i = 0; i < xf; i++) {
    const a = i / xf;
    // equal power
    out[i] = x[i] * Math.sin(a * Math.PI * 0.5) + x[L + i] * Math.cos(a * Math.PI * 0.5);
  }
  return out;
}

/** Smooth random walk 0..1 control signal, `rate` changes per second. */
export function wander(r: R, sec: number, rate: number, smooth = 0.5): Float32Array {
  const x = buf(r, sec);
  const g = r.rng;
  const step = Math.max(1, Math.floor(r.sr / Math.max(0.01, rate)));
  let a = g.next(), b = g.next();
  for (let i = 0; i < x.length; i++) {
    const k = i % step;
    if (k === 0 && i > 0) {
      a = b;
      b = g.next();
    }
    const u = k / step;
    const s = smooth > 0 ? u * u * (3 - 2 * u) : u;
    x[i] = a + (b - a) * s;
  }
  return x;
}

export function midiHz(m: number): number {
  return 440 * Math.pow(2, (m - 69) / 12);
}
