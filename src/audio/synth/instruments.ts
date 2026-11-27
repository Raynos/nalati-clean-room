// Kazakh instrument voices, pre-rendered per note.
import { ad, bp, bq, buf, drive, env, formants, glottal, harm, hp, lp, midiHz, mix, modal, osc, pluck, white, xp, loopify, wander, mul, am, peak } from './dsp.ts';
import type { R } from './dsp.ts';
import { bell as bellKit, burst, vowel } from './kit.ts';

/** Dombra: two gut strings, plucked/strummed, bright and a little nasal. vel 0 soft upstroke, 1 hard downstroke. */
export function dombra(r: R, midi: number, vel: number): Float32Array {
  const sr = r.sr;
  const g = r.rng;
  const f = midiHz(midi);
  const dur = 1.8;
  const t60 = Math.max(0.7, 2.2 - (midi - 50) * 0.05);
  const x = pluck(r, f, dur, { t60, bright: (midi < 57 ? 0.4 : 0.55) + 0.35 * vel, pick: g.r(0.1, 0.18) });
  // body: wooden bowl, nasal mid peak, a bit of upper bite
  peak(x, sr, 230, 1.6, 5);
  peak(x, sr, 620, 2, 3);
  peak(x, sr, 1350, 3, 3);
  peak(x, sr, 3000, 2, 1 + 1.5 * vel);
  hp(x, sr, 70);
  // finger/plectrum noise
  const nail = burst(r, 0.012, 'hp', 2500 + 1500 * vel, 0.7, 0.0003);
  mix(x, nail, sr, 0, 0.25 + 0.3 * vel);
  drive(x, 1.3);
  return x;
}

/** Kobyz: bowed horsehair fiddle, raw, vocal, rasp. */
export function kobyz(r: R, midi: number, dur = 2.6): Float32Array {
  const sr = r.sr;
  const g = r.rng;
  const f = midiHz(midi);
  const vibRate = g.r(5, 6);
  const f0 = (t: number) => {
    const scoop = 1 - 0.015 * Math.exp(-t * 12);
    const vib = 1 + 0.007 * Math.sin(2 * Math.PI * vibRate * t) * Math.min(1, Math.max(0, (t - 0.35) * 2));
    return f * scoop * vib;
  };
  const src = glottal(r, dur, f0, { jitter: 0.006, shimmer: 0.08, rough: 0.12, tilt: 7000 });
  // bow rasp: noise gated by the waveform
  const rasp = white(r, dur);
  hp(rasp, sr, 1800);
  for (let i = 0; i < rasp.length; i++) rasp[i] *= Math.max(0, src[i]) * 0.9;
  mix(src, rasp, sr, 0, 0.5);
  const body = formants(src, sr, [
    [520, 3, 1],
    [1150, 4, 0.9],
    [2300, 4, 1.8],
    [3400, 4, 1.2],
  ]);
  mix(body, src, sr, 0, 0.45);
  hp(body, sr, 120);
  const sw = wander(r, dur, 1.2);
  mul(body, sr, (t) => 0.8 + 0.2 * sw[Math.min(sw.length - 1, Math.floor(t * sr))]);
  env(body, sr, 0, 0, 0.18, 1, dur - 0.35, 0.85, dur, 0);
  return drive(body, 1.4);
}

/** Sybyzgy: end-blown breathy flute. */
export function sybyzgy(r: R, midi: number, dur = 2.2): Float32Array {
  const sr = r.sr;
  const g = r.rng;
  const f = midiHz(midi);
  const vibRate = g.r(4.5, 5.5);
  const f0 = (t: number) => f * (1 - 0.02 * Math.exp(-t * 18)) * (1 + 0.008 * Math.sin(2 * Math.PI * vibRate * t) * Math.min(1, Math.max(0, t - 0.3) * 2));
  const x = harm(r, dur, f0, [1, 0.18, 0.2, 0.05, 0.03], 0.002);
  const br = white(r, dur);
  bq(br, sr, 'bp', f0, 9);
  mix(x, br, sr, 0, 1.6);
  const air = white(r, dur);
  hp(air, sr, 1500);
  lp(air, sr, 6500);
  mix(x, air, sr, 0, 0.09);
  am(x, sr, g.r(3, 5), 0.12);
  env(x, sr, 0, 0, 0.09, 1, dur - 0.4, 0.8, dur, 0);
  const chiff = burst(r, 0.04, 'bp', f * 2.5, 1.5, 0.003);
  mix(x, chiff, sr, 0, 0.3);
  return x;
}

/** Shan-kobyz jaw harp: fixed buzz, mouth resonance sweeping across harmonics. */
export function jawHarp(r: R, midi: number, pattern: number): Float32Array {
  const sr = r.sr;
  const f = midiHz(midi);
  const dur = 0.7;
  const src = osc(r, dur, 'saw', f);
  const sq = osc(r, dur, 'sqr', f);
  mix(src, sq, sr, 0, 0.5);
  const sweeps: [number, number, number][] = [
    [3, 9, 0.35],
    [9, 4, 0.3],
    [4, 10, 0.15],
    [6, 6, 0.3],
  ];
  const [a, b, t1] = sweeps[pattern % sweeps.length];
  const fm = xp(0, f * a, t1, f * b, dur, f * ((a + b) / 2));
  const y = buf(r, dur);
  const c1 = src.slice();
  bq(c1, sr, 'bp', fm, 14);
  mix(y, c1, sr, 0, 1);
  const c2 = src.slice();
  bq(c2, sr, 'bp', f * 2, 4);
  mix(y, c2, sr, 0, 0.4);
  lp(src, sr, 600);
  mix(y, src, sr, 0, 0.25);
  ad(y, sr, 0.003, 0.65);
  const tw = burst(r, 0.01, 'hp', 2000, 0.7, 0.0002);
  mix(y, tw, sr, 0, 0.2);
  return y;
}

/** Frame drum: 0 = dum (centre), 1 = tek (rim), 2 = ghost. */
export function frameDrum(r: R, kind: number): Float32Array {
  const sr = r.sr;
  const g = r.rng;
  if (kind === 0) {
    const out = buf(r, 0.8);
    const f1 = g.r(64, 72);
    const m = osc(r, 0.8, 'sin', (t) => f1 + 45 * Math.exp(-t * 25));
    ad(m, sr, 0.001, 0.6);
    mix(out, m, sr, 0, 1);
    mix(out, modal(r, 0.4, [[f1 * 1.59, 0.4, 0.25], [f1 * 2.14, 0.25, 0.18], [f1 * 2.65, 0.15, 0.12]]), sr, 0, 1);
    mix(out, burst(r, 0.05, 'bp', 450, 1, 0.0005), sr, 0, 0.6);
    return drive(out, 1.4);
  }
  const out = buf(r, 0.3);
  mix(out, burst(r, kind === 1 ? 0.07 : 0.04, 'bp', g.r(1800, 2400), 1.4, 0.0003), sr, 0, 1);
  const f = g.r(480, 560);
  mix(out, modal(r, 0.15, [[f, 0.6, 0.12], [f * 1.7, 0.4, 0.08]]), sr, 0, 0.8);
  if (kind === 2) for (let i = 0; i < out.length; i++) out[i] *= 0.4;
  return out;
}

/** Dauylpaz: kettle drum. 0 low, 1 high. */
export function dauylpaz(r: R, kind: number): Float32Array {
  const sr = r.sr;
  const g = r.rng;
  const f = kind === 0 ? g.r(52, 58) : g.r(78, 86);
  const out = buf(r, 2.2);
  const m = osc(r, 2.0, 'sin', (t) => f * (1 + 0.25 * Math.exp(-t * 18)));
  ad(m, sr, 0.002, 1.8);
  mix(out, m, sr, 0, 1);
  mix(out, modal(r, 1.6, [[f * 1.5, 0.5, 1.3], [f * 1.99, 0.35, 1.0], [f * 2.44, 0.25, 0.8], [f * 2.89, 0.15, 0.6]]), sr, 0, 0.9);
  mix(out, burst(r, 0.08, 'lp', 900, 0.8, 0.001, 'pink'), sr, 0, 0.7);
  mix(out, burst(r, 0.02, 'bp', 1500, 1, 0.0005), sr, 0, 0.3);
  return drive(out, 1.6);
}

/** Throat-singing-like drone loop (kargyraa-ish undertone + wandering overtone whistle). */
export function drone(r: R, midi: number, len = 12): Float32Array {
  const sr = r.sr;
  const g = r.rng;
  const XF = 0.6;
  const L = len + XF;
  const f = midiHz(midi);
  const src = glottal(r, L, (t) => f * (1 + 0.002 * Math.sin(t * 0.9)), { jitter: 0.004, shimmer: 0.04, rough: 0.3, tilt: 1200 });
  const y = formants(src, sr, vowel('o', 0.95));
  const wh = src.slice();
  const ph = g.next() * 6;
  bq(wh, sr, 'bp', (t) => {
    const h = 8 + 3 * Math.sin((t / len) * Math.PI * 2 * 2 + ph) + 1.5 * Math.sin((t / len) * Math.PI * 2 * 3);
    return f * Math.round(h * 2) / 2;
  }, 28);
  mix(y, wh, sr, 0, 2.2);
  const sub = osc(r, L, 'sin', f);
  mix(y, sub, sr, 0, 0.35);
  const a = wander(r, L, 0.25);
  mul(y, sr, (t) => 0.75 + 0.25 * a[Math.min(a.length - 1, Math.floor(t * sr))]);
  hp(y, sr, 35);
  return loopify(y, sr, XF);
}

/** Low brass-like swell for the boss. */
export function brass(r: R, midi: number): Float32Array {
  const sr = r.sr;
  const g = r.rng;
  const f = midiHz(midi);
  const dur = 4;
  const out = buf(r, dur);
  for (const d of [1, 1.004, 0.996, 0.5]) mix(out, osc(r, dur, 'saw', f * d, g.next()), sr, 0, d === 0.5 ? 0.5 : 0.35);
  lp(out, sr, xp(0, 180, 2, 1500, dur, 250), 1.8);
  env(out, sr, 0, 0, 1.8, 1, 3.0, 0.7, dur, 0);
  return drive(out, 1.8);
}

/** Bell / shimmer for stingers. */
export function bell(r: R, midi: number): Float32Array {
  return bellKit(r, midiHz(midi), 1.8, 0.8);
}

/** Lazily-rendered hum used under the flute at night. */
export function hum(r: R, midi: number): Float32Array {
  const sr = r.sr;
  const dur = 3;
  const x = glottal(r, dur, midiHz(midi), { jitter: 0.004, tilt: 700 });
  const y = formants(x, sr, vowel('u', 1));
  env(y, sr, 0, 0, 0.5, 1, 2.3, 0.8, dur, 0);
  bp(y, sr, 300, 0.5);
  return y;
}

void harm;
