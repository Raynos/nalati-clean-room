// Asset key → rendered PCM. Shared by the worker, the main-thread fallback and
// headless tests. Keys:
//   s:<sfxId>:<variant>     one-shot variant (mono)
//   l:<loopId>              seamless loop (mono)
//   m:<inst>:<a>:<b>        music note (mono)
//   ir:open | ir:barrow     reverb impulse (stereo)
import { Rng, hashStr, finish, peakOf, gain, hp, bq, lp1 } from './dsp.ts';
import type { R } from './dsp.ts';
import { SFX } from './sfx.ts';
import type { SfxDef } from './sfx.ts';
import { LOOPS } from './loops.ts';
import type { LoopDef } from './loops.ts';
import { dombra, kobyz, sybyzgy, jawHarp, frameDrum, dauylpaz, drone, brass, bell, hum } from './instruments.ts';

export interface Rendered {
  key: string;
  sr: number;
  ch: Float32Array[];
}

export function sfxDef(id: string): SfxDef | undefined {
  return (SFX as Record<string, SfxDef>)[id];
}

export function loopDef(id: string): LoopDef | undefined {
  return (LOOPS as Record<string, LoopDef>)[id];
}

/** Sample rate an asset is rendered at, given the context rate. */
export function keyRate(key: string, ctxRate: number): number {
  const lo = Math.max(22050, Math.round(ctxRate / 2));
  if (key.startsWith('s:')) {
    const d = sfxDef(key.split(':')[1]);
    return d?.lo ? lo : Math.min(ctxRate, 32000);
  }
  if (key.startsWith('l:')) return lo;
  if (key.startsWith('m:')) return Math.min(ctxRate, 32000);
  return ctxRate;
}

/** Short-term loudness (max 100 ms RMS on a crudely K-weighted copy), dB. */
export function loudness(x: Float32Array, sr: number): number {
  const w = x.slice();
  hp(w, sr, 90, 0.6);
  bq(w, sr, 'hs', 1500, 0.7, 4);
  const win = Math.max(1, Math.floor(0.1 * sr));
  const hop = Math.max(1, Math.floor(win / 4));
  let best = 0;
  let acc = 0;
  for (let i = 0; i < w.length; i++) {
    acc += w[i] * w[i];
    if (i >= win) acc -= w[i - win] * w[i - win];
    if (i % hop === 0) {
      const m = acc / Math.min(win, i + 1);
      if (m > best) best = m;
    }
  }
  if (w.length < win) best = acc / Math.max(1, w.length);
  return 10 * Math.log10(best + 1e-12);
}

/** Normalise to target short-term loudness, capped by peak. */
export function loudnorm(x: Float32Array, sr: number, target: number, ceiling = 0.98): Float32Array {
  const l = loudness(x, sr);
  let g = Math.pow(10, (target - l) / 20);
  const p = peakOf(x);
  if (p * g > ceiling) g = ceiling / Math.max(1e-9, p);
  return gain(x, g);
}

function ir(r: R, kind: string): Float32Array[] {
  const barrow = kind === 'barrow';
  const len = barrow ? 2.8 : 1.6;
  const n = Math.floor(len * r.sr);
  const out: Float32Array[] = [];
  for (let c = 0; c < 2; c++) {
    const x = new Float32Array(n);
    const g = r.rng;
    const decay = barrow ? 2.4 : 1.1;
    const k = Math.log(1000) / decay;
    for (let i = 0; i < n; i++) {
      const t = i / r.sr;
      x[i] = g.bi() * Math.exp(-k * t) * (t < 0.01 ? t / 0.01 : 1);
    }
    // darker as it decays: progressive one-pole
    let y = 0;
    for (let i = 0; i < n; i++) {
      const t = i / r.sr;
      const fc = (barrow ? 5000 : 7000) * Math.exp(-t * (barrow ? 1.6 : 2.2)) + 300;
      const a = 1 - Math.exp((-2 * Math.PI * fc) / r.sr);
      y += a * (x[i] - y);
      x[i] = y;
    }
    if (!barrow) {
      // open air: a few discrete valley reflections
      for (const [t, gg] of [[0.11, 0.35], [0.23, 0.22], [0.41, 0.15], [0.67, 0.1]] as const) {
        const at = Math.floor((t + 0.01 * c) * r.sr);
        for (let i = 0; i < 400 && at + i < n; i++) x[at + i] += gg * g.bi() * Math.exp(-i / 60);
      }
      lp1(x, r.sr, 6000);
    }
    const p = peakOf(x);
    gain(x, 0.5 / Math.max(1e-6, p));
    out.push(x);
  }
  return out;
}

export function renderKey(key: string, sr: number): Rendered {
  const parts = key.split(':');
  const r: R = { sr, rng: new Rng(hashStr(key)) };
  if (parts[0] === 's') {
    const def = sfxDef(parts[1]);
    if (!def) throw new Error('unknown sfx ' + parts[1]);
    const x = finish(def.r(r, +parts[2] || 0), sr, 0.02);
    loudnorm(x, sr, -16);
    return { key, sr, ch: [x] };
  }
  if (parts[0] === 'l') {
    const def = loopDef(parts[1]);
    if (!def) throw new Error('unknown loop ' + parts[1]);
    const x = def.r(r);
    loudnorm(x, sr, -18, 0.9);
    return { key, sr, ch: [x] };
  }
  if (parts[0] === 'm') {
    const a = +parts[2];
    const b = +parts[3] || 0;
    let x: Float32Array;
    switch (parts[1]) {
      case 'dombra': x = dombra(r, a, b); break;
      case 'kobyz': x = kobyz(r, a); break;
      case 'flute': x = sybyzgy(r, a); break;
      case 'jaw': x = jawHarp(r, a, b); break;
      case 'fdrum': x = frameDrum(r, a); break;
      case 'dauyl': x = dauylpaz(r, a); break;
      case 'drone': x = drone(r, a); break;
      case 'brass': x = brass(r, a); break;
      case 'bell': x = bell(r, a); break;
      case 'hum': x = hum(r, a); break;
      default: throw new Error('unknown inst ' + parts[1]);
    }
    if (parts[1] !== 'drone') x = finish(x, sr, 0.03);
    loudnorm(x, sr, -16, 0.95);
    return { key, sr, ch: [x] };
  }
  if (parts[0] === 'ir') return { key, sr, ch: ir(r, parts[1]) };
  throw new Error('bad key ' + key);
}
