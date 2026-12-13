// One-shot recipes. Each renders a mono Float32Array for one variant; the
// variant index plus seeded Rng gives different timbre/timing per variant.
import type { SfxId } from '../audio.ts';
import {
  ad, am, bp, brown, buf, drive, dust, echo, env, fadeIn, formants, gain, harm, hp, lin, lp, mix, modal, mul, osc,
  peak, pink, pluck, reverb, white, xp, bq, midiHz, hp1,
} from './dsp.ts';
import type { R } from './dsp.ts';
import {
  bell, bubbles, burst, clang, click, crackle, creak, debris, goldRain, huff, jingle, rumble, splash, STONE_RES,
  swish, thump, voice, vowel, WOOD_RES,
} from './kit.ts';

export interface SfxDef {
  /** variants rendered */
  v: number;
  /** render at reduced sample rate (content mostly < 10 kHz) */
  lo?: boolean;
  /** playback level dB (buffers are loudness-normalised) */
  db: number;
  /** default random pitch spread as a fraction of rate */
  sp: number;
  /** distance model: full level within ref metres, inaudible past max */
  ref?: number;
  max?: number;
  /** 0 = ambient detail .. 3 = must play */
  prio?: number;
  /** max simultaneous instances of this id */
  cap?: number;
  /** music duck in dB when played */
  duck?: number;
  r: (r: R, v: number) => Float32Array;
}

// ------------------------------------------------------------------ feet

function footBase(r: R, f0: number, f1: number, t60: number, g0: number): Float32Array {
  const out = buf(r, 0.3);
  mix(out, thump(r, f0, f1, t60, 1.3, 0.02), r.sr, 0, g0);
  return out;
}

function step(r: R, surface: string): Float32Array {
  const sr = r.sr;
  const g = r.rng;
  const out = footBase(r, g.r(110, 150), g.r(60, 80), g.r(0.05, 0.08), 0.5);
  const heel = g.r(0.012, 0.03); // heel→toe roll
  switch (surface) {
    case 'grass': {
      for (let k = 0; k < 3; k++) {
        const s = burst(r, g.r(0.03, 0.07), 'bp', g.r(2500, 5200), 0.9, 0.003);
        mix(out, s, sr, k * heel * 0.7 + g.r(0, 0.01), g.r(0.4, 0.8));
      }
      mix(out, crackle(r, 0.08, lin(0, 1800, 0.08, 0), 4200, 0.7), sr, 0.004, 0.5);
      break;
    }
    case 'dirt': {
      mix(out, burst(r, 0.06, 'bp', g.r(700, 1100), 1.1, 0.002), sr, 0, 0.9);
      mix(out, crackle(r, 0.1, lin(0, 2500, 0.1, 0), 2200, 0.6), sr, heel, 0.6);
      mix(out, burst(r, 0.05, 'bp', g.r(1500, 2500), 1, 0.003), sr, heel, 0.3);
      break;
    }
    case 'stone': {
      mix(out, click(r, 2500, 0.01), sr, 0, 0.5);
      const f = g.r(1500, 2300);
      mix(out, modal(r, 0.08, [[f, 1, 0.04], [f * 1.73, 0.6, 0.03], [f * 2.9, 0.3, 0.02]]), sr, 0, 0.35);
      mix(out, burst(r, 0.07, 'hp', 2500, 0.7, 0.008), sr, heel, 0.3);
      mix(out, crackle(r, 0.06, lin(0, 1500, 0.06, 0), 5000, 0.8), sr, heel, 0.3);
      break;
    }
    case 'water': {
      mix(out, splash(r, 0.45), sr, 0, 0.9);
      break;
    }
    case 'snow': {
      const c = dust(r, 0.16, lin(0, 6000, 0.05, 4000, 0.16, 0), 1);
      lp(c, sr, 3500);
      hp(c, sr, 400);
      ad(c, sr, 0.01, 0.14);
      mix(out, c, sr, 0, 1.3);
      mix(out, burst(r, 0.1, 'bp', 900, 1.5, 0.01), sr, 0, 0.3);
      break;
    }
    case 'wood': {
      const f = g.r(170, 230);
      mix(out, modal(r, 0.2, [[f, 1, 0.12], [f * 2.4, 0.6, 0.08], [f * 4.3, 0.4, 0.05], [f * 6.8, 0.2, 0.03]]), sr, 0, 0.6);
      mix(out, click(r, 2000, 0.01), sr, 0, 0.3);
      if (g.chance(0.4)) mix(out, creak(r, 0.12, 60, WOOD_RES, lin(0, 1, 0.12, 0)), sr, heel, 0.15);
      break;
    }
  }
  return out;
}

function hoof(r: R, surface: string, v: number): Float32Array {
  const sr = r.sr;
  const g = r.rng;
  const out = buf(r, 0.45);
  // deep thud: the weight of the horse
  mix(out, thump(r, g.r(90, 120), g.r(40, 52), g.r(0.14, 0.2), 2.2, 0.022), sr, 0, 1.0);
  // body knock
  mix(out, burst(r, 0.07, 'bp', g.r(180, 260), 2.5, 0.001), sr, 0, 1.4);
  switch (surface) {
    case 'grass':
      mix(out, burst(r, 0.09, 'bp', g.r(2500, 4000), 0.8, 0.004), sr, 0.002, 0.3);
      mix(out, crackle(r, 0.1, lin(0, 1500, 0.1, 0), 3500, 0.7), sr, 0.004, 0.35);
      mix(out, click(r, 1800, 0.01), sr, 0, 0.12);
      break;
    case 'dirt':
      mix(out, crackle(r, 0.14, lin(0, 3000, 0.14, 0), 1800, 0.6), sr, 0.002, 0.6);
      mix(out, click(r, 1500, 0.012), sr, 0, 0.3);
      mix(out, debris(r, 0.2, lin(0, 120, 0.2, 0), 1200, 3500, [0.01, 0.03], 0.5), sr, 0.02, 0.4);
      break;
    case 'stone': {
      const f = g.r(1000, 1400);
      mix(out, modal(r, 0.12, [[f, 1, 0.07], [f * 2.1, 0.7, 0.05], [f * 3.4, 0.4, 0.04], [f * 4.9, 0.2, 0.025]]), sr, 0, 0.55);
      mix(out, click(r, 3000, 0.008), sr, 0, 0.6);
      break;
    }
    case 'water':
      mix(out, splash(r, 0.8), sr, 0, 1.0);
      gain(out, 0.85);
      break;
    case 'gravel': {
      // river gravel: the stones under the hoof shift and knock, a crunch with a short tail of pebbles settling
      mix(out, debris(r, 0.16, lin(0, 1400, 0.05, 500, 0.16, 0), 1800, 6500, [0.008, 0.03], 0.55), sr, 0.002, 0.75);
      mix(out, crackle(r, 0.12, lin(0, 2600, 0.12, 0), 3800, 0.9), sr, 0.001, 0.45);
      mix(out, burst(r, 0.05, 'bp', g.r(1300, 1900), 1.2, 0.002), sr, 0, 0.35);
      mix(out, click(r, 2600, 0.008), sr, 0, 0.3);
      break;
    }
    case 'wood': {
      const f = g.r(150, 190);
      mix(out, modal(r, 0.3, [[f, 1, 0.2], [f * 2.3, 0.7, 0.14], [f * 4.1, 0.4, 0.09], [f * 6.6, 0.25, 0.05]]), sr, 0, 0.8);
      mix(out, click(r, 1800, 0.01), sr, 0, 0.35);
      break;
    }
  }
  // tack jingle on some variants (occasionally, so a gallop gets an organic rattle)
  if (v % 3 === 1) mix(out, jingle(r, g.int(2, 4), 0.06), sr, g.r(0.01, 0.04), 0.12);
  return out;
}

// ------------------------------------------------------------------ melee

function blade(r: R, dur: number, fA: number, fB: number, fC: number, peakT: number, q: number, ring: boolean): Float32Array {
  const sr = r.sr;
  const g = r.rng;
  const out = buf(r, dur + 0.3);
  const f = xp(0, fA, peakT, fB, dur, fC);
  mix(out, swish(r, dur, f, q, peakT), sr, 0, 1);
  mix(out, swish(r, dur, (t) => f(t) * 2.3, q * 1.4, peakT * 1.05), sr, 0, 0.35);
  mix(out, swish(r, dur, (t) => f(t) * 0.45, 0.8, peakT, 'pink'), sr, 0, 0.5);
  if (ring) {
    const rf = g.r(2800, 3600);
    const rg = modal(r, 0.45, [[rf, 1, 0.4], [rf * 1.41, 0.5, 0.3], [rf * 2.13, 0.3, 0.2]]);
    fadeIn(rg, sr, peakT);
    mix(out, rg, sr, 0, 0.05);
  }
  return out;
}

function fleshHit(r: R, heavy: boolean): Float32Array {
  const sr = r.sr;
  const g = r.rng;
  const k = heavy ? 1.6 : 1;
  const out = buf(r, 0.5 * k);
  mix(out, thump(r, g.r(110, 140), g.r(45, 60), 0.12 * k, 2.2, 0.025), sr, 0, 1);
  mix(out, burst(r, 0.07, 'bp', g.r(1100, 1700), 1.2, 0.0006), sr, 0, 0.9);
  const sq = white(r, 0.2 * k);
  lp(sq, sr, xp(0, 2500, 0.15 * k, 350));
  am(sq, sr, g.r(30, 50), 0.6);
  ad(sq, sr, 0.004, 0.16 * k);
  mix(out, sq, sr, 0.004, 0.6);
  mix(out, burst(r, 0.03, 'hp', 4000, 0.7, 0.0003), sr, 0, 0.35);
  mix(out, crackle(r, 0.05, lin(0, 3000, 0.05, 0), 2400, 0.8), sr, 0.002, 0.3);
  if (heavy) {
    mix(out, thump(r, 80, 35, 0.35, 2.5, 0.05), sr, 0, 0.8);
    // bone crack
    mix(out, modal(r, 0.06, [[g.r(700, 900), 1, 0.04], [g.r(1700, 2100), 0.7, 0.03]]), sr, 0.006, 0.4);
    mix(out, crackle(r, 0.08, lin(0, 6000, 0.08, 0), 3000, 0.9), sr, 0.006, 0.4);
  }
  return out;
}

// ------------------------------------------------------------------ voices

function neigh(r: R, dur: number, hi: number, rough: number): Float32Array {
  const sr = r.sr;
  const g = r.rng;
  const trem = g.r(10, 13);
  const base = xp(0, hi * 0.6, 0.12, hi, dur * 0.35, hi * 0.85, dur * 0.8, hi * 0.55, dur, hi * 0.4);
  const f0 = (t: number) => base(t) * (1 + 0.07 * Math.sin(2 * Math.PI * trem * t) * Math.min(1, t * 3));
  const fm: [number, number, number][] = [
    [hi * 1.1, 5, 1],
    [hi * 2.2, 6, 0.6],
    [2700, 7, 0.35],
    [3800, 8, 0.2],
  ];
  const x = voice(r, dur, f0, fm, { rough, jitter: 0.03, shimmer: 0.2, breath: 0.25, breathF: 1500, tilt: 2500 });
  am(x, sr, trem, 0.7);
  env(x, sr, 0, 0, 0.06, 1, dur * 0.6, 0.8, dur, 0);
  return drive(x, 1.6);
}

function wolfHowl(r: R, far: boolean): Float32Array {
  const sr = r.sr;
  const g = r.rng;
  const dur = g.r(2.6, 3.4);
  const top = g.r(520, 620);
  const base = xp(0, top * 0.6, 0.45, top, dur * 0.65, top * 1.03, dur, top * 0.62);
  const f0 = (t: number) => base(t) * (1 + 0.012 * Math.sin(2 * Math.PI * 5 * t));
  const x = voice(r, dur, f0, vowel('u', 1.1, 'o', 0.3, dur), { pure: true, breath: 0.04, breathF: 1200, jitter: 0.003 });
  env(x, sr, 0, 0, 0.25, 1, dur * 0.75, 0.9, dur, 0);
  const y = reverb(x, sr, { size: 0.92, damp: 0.5, wet: far ? 0.9 : 0.45, tail: 2.5, pre: 0.04 });
  if (far) lp(y, sr, 2200);
  return y;
}

function growl(r: R, dur: number, f: number, rough: number, shift = 1): Float32Array {
  const sr = r.sr;
  const g = r.rng;
  const f0 = xp(0, f, dur * 0.4, f * 1.15, dur, f * 0.9);
  const x = voice(r, dur, f0, vowel('o', shift, 'a', 0, dur), { rough, jitter: 0.06, shimmer: 0.35, breath: 0.35, breathF: 900, tilt: 1200 });
  am(x, sr, () => g.r(18, 30), 0.55);
  env(x, sr, 0, 0, dur * 0.2, 1, dur * 0.8, 0.8, dur, 0);
  return drive(x, 2);
}

function roarVoice(r: R, dur: number, f0: (t: number) => number, shift: number, rough: number): Float32Array {
  const sr = r.sr;
  const x = voice(r, dur, f0, vowel('a', shift, 'o', dur * 0.3, dur), { rough, jitter: 0.07, shimmer: 0.4, breath: 0.5, breathF: 400, tilt: 800 });
  const n = white(r, dur);
  const nf = formants(n, sr, vowel('a', shift * 1.1));
  am(nf, sr, 30, 0.6);
  mix(x, nf, sr, 0, 0.6);
  env(x, sr, 0, 0, 0.15, 1, dur * 0.7, 0.85, dur, 0);
  return drive(x, 2.5);
}

function ghostVoice(r: R, dur: number, f0: (t: number) => number, a: 'u' | 'o', b: 'i' | 'u' | 'o'): Float32Array {
  const sr = r.sr;
  const out = buf(r, dur);
  for (const det of [1, 1.007, 0.994]) {
    const v = voice(r, dur, (t) => f0(t) * det, vowel(a, 1.05, b, dur * 0.2, dur * 0.8), { pure: true, breath: 0.08, breathF: 1500 });
    mix(out, v, sr, 0, 0.5);
  }
  return out;
}

// ------------------------------------------------------------------ helpers for big events

function rocks(r: R, dur: number, density: (t: number) => number): Float32Array {
  const sr = r.sr;
  const out = debris(r, dur, density, 500, 3200, [0.02, 0.09]);
  mix(out, debris(r, dur, (t) => density(t) * 0.25, 150, 600, [0.06, 0.15]), sr, 0, 1.4);
  return out;
}

function grind(r: R, dur: number, amp: (t: number) => number): Float32Array {
  const sr = r.sr;
  const g = r.rng;
  const c = creak(r, dur, (t) => 28 + 30 * Math.sin(t * 2.1 + g.next()) ** 2, STONE_RES, amp);
  const n = brown(r, dur);
  lp(n, sr, 700);
  mul(n, sr, amp);
  mix(c, n, sr, 0, 0.8);
  return c;
}

function crack(r: R, size: number): Float32Array {
  const sr = r.sr;
  const out = buf(r, 0.3 * size + 0.1);
  mix(out, burst(r, 0.05 * size, 'hp', 900, 0.7, 0.0003), sr, 0, 1);
  mix(out, crackle(r, 0.12 * size, lin(0, 12000, 0.12 * size, 0), 2500, 0.6), sr, 0, 0.9);
  return out;
}

function thunder(r: R, near: boolean): Float32Array {
  const sr = r.sr;
  const g = r.rng;
  const dur = near ? 6 : 7;
  const out = buf(r, dur);
  if (near) {
    mix(out, crack(r, 2), sr, 0, 1.2);
    mix(out, thump(r, 70, 28, 1.8, 2.2, 0.15), sr, 0, 1);
  }
  const rolls = near ? 5 : 4;
  for (let k = 0; k < rolls; k++) {
    const at = (near ? 0.05 : 0.2) + k * g.r(0.4, 1.0);
    const len = g.r(1.5, 3.5);
    const ru = rumble(r, len, near ? xp(0, 600, len, 120) : xp(0, 260, len, 90), g.r(4, 9));
    env(ru, sr, 0, 0, near ? 0.03 : 0.4, 1, len, 0);
    mix(out, ru, sr, at, g.r(0.5, 1) * (k === 0 ? 1.2 : 0.8));
  }
  const bed = rumble(r, dur, near ? 180 : 110, 3);
  env(bed, sr, 0, 0, 0.3, 1, dur, 0);
  mix(out, bed, sr, 0, 0.8);
  return reverb(out, sr, { size: 0.9, wet: near ? 0.25 : 0.45, damp: 0.6, tail: 1.5 });
}

function chime(r: R, notes: number[], gap: number, t60 = 0.9): Float32Array {
  const sr = r.sr;
  const out = buf(r, gap * notes.length + t60 + 0.2);
  notes.forEach((m, k) => {
    const f = midiHz(m);
    mix(out, bell(r, f, t60, 0.8), sr, k * gap, 0.6);
    mix(out, pluck(r, f, t60, { t60: t60 * 0.6, bright: 0.7 }), sr, k * gap, 0.4);
  });
  return out;
}

function horn(r: R, dur: number): Float32Array {
  const sr = r.sr;
  const g = r.rng;
  const f = (t: number) => 146.8 * (1 - 0.06 * Math.exp(-t * 14)) * (1 + 0.004 * Math.sin(t * 31));
  const out = buf(r, dur);
  for (const det of [1, 1.004, 0.997]) mix(out, osc(r, dur, 'saw', (t) => f(t) * det, g.next()), sr, 0, 0.4);
  mix(out, osc(r, dur, 'saw', (t) => f(t) * 0.5), sr, 0, 0.3);
  const y = formants(out, sr, vowel('o', 0.95));
  mix(y, out, sr, 0, 0.12);
  lp(y, sr, xp(0, 400, 0.15, 2400, dur * 0.8, 1800, dur, 500));
  env(y, sr, 0, 0, 0.08, 1, dur * 0.8, 0.85, dur, 0);
  drive(y, 1.6);
  const e = echo(y, sr, 0.42, 0.35, 1800, 1.4, 0.4);
  return reverb(e, sr, { size: 0.8, wet: 0.2, tail: 1 });
}

function crowd(r: R, dur: number, voices: number): Float32Array {
  const sr = r.sr;
  const g = r.rng;
  const out = buf(r, dur);
  const vs: ('a' | 'e' | 'o')[] = ['a', 'e', 'o'];
  for (let k = 0; k < voices; k++) {
    const on = g.r(0, 0.35);
    const len = g.r(1.2, dur - on);
    const f = g.r(150, 360);
    const v = voice(r, len, xp(0, f * 0.9, 0.2, f * 1.15, len, f * 0.8), vowel(g.pick(vs), g.r(0.9, 1.2)), {
      jitter: 0.02, shimmer: 0.1, rough: 0.2, breath: 0.25, breathF: 1200,
    });
    env(v, sr, 0, 0, 0.08, 1, len * 0.5, 0.6, len, 0);
    mix(out, v, sr, on, g.r(0.3, 1) / Math.sqrt(voices));
  }
  const bed = pink(r, dur);
  bp(bed, sr, 1100, 0.6);
  env(bed, sr, 0, 0, 0.2, 1, dur, 0);
  mix(out, bed, sr, 0, 0.25);
  const claps = crackle(r, dur, lin(0, 60, dur, 10), 1800, 0.7, 1);
  mix(out, claps, sr, 0.2, 0.25);
  return out;
}

// ------------------------------------------------------------------ the book

const FOOT = { db: -15, sp: 0.07, v: 6, ref: 2, max: 35, prio: 0, cap: 3 } as const;
const HOOF = { db: -10, sp: 0.06, v: 6, ref: 4, max: 70, prio: 1, cap: 6 } as const;
const HIT = { db: -4, sp: 0.07, v: 4, ref: 5, max: 90, prio: 2, cap: 4 } as const;
const SWING = { db: -7, sp: 0.08, v: 4, ref: 4, max: 50, prio: 1, cap: 3 } as const;
const CREATURE = { db: -5, sp: 0.06, v: 3, ref: 8, max: 220, prio: 1, cap: 3, lo: true } as const;
const UI = { db: -12, sp: 0.02, v: 3, prio: 3, cap: 3 } as const;
const BIG = { db: -2, sp: 0.04, v: 2, ref: 30, max: 900, prio: 3, cap: 2, lo: true } as const;

export const SFX = {
  // ---- feet
  step_grass: { ...FOOT, r: (r) => step(r, 'grass') },
  step_dirt: { ...FOOT, r: (r) => step(r, 'dirt') },
  step_stone: { ...FOOT, db: -12, r: (r) => step(r, 'stone') },
  step_water: { ...FOOT, db: -13, r: (r) => step(r, 'water') },
  step_snow: { ...FOOT, db: -13, r: (r) => step(r, 'snow') },
  step_wood: { ...FOOT, db: -12, r: (r) => step(r, 'wood') },
  hoof_grass: { ...HOOF, r: (r, v) => hoof(r, 'grass', v) },
  hoof_dirt: { ...HOOF, r: (r, v) => hoof(r, 'dirt', v) },
  hoof_stone: { ...HOOF, r: (r, v) => hoof(r, 'stone', v) },
  hoof_water: { ...HOOF, r: (r, v) => hoof(r, 'water', v) },
  hoof_wood: { ...HOOF, r: (r, v) => hoof(r, 'wood', v) },
  // the corner's gravel (order 2.11): four variants at the low rate, so the new ground costs 0.08 MB on a phone
  hoof_gravel: { ...HOOF, v: 4, lo: true, r: (r, v) => hoof(r, 'gravel', v) },
  jump: {
    db: -11, sp: 0.06, v: 4, ref: 3, max: 40, prio: 1, cap: 2,
    r: (r) => {
      const out = buf(r, 0.35);
      mix(out, swish(r, 0.28, xp(0, 600, 0.12, 2200, 0.28, 1200), 1.1, 0.1), r.sr, 0, 0.8);
      mix(out, burst(r, 0.06, 'bp', 900, 1, 0.002), r.sr, 0, 0.5);
      mix(out, crackle(r, 0.08, lin(0, 1500, 0.08, 0), 2500), r.sr, 0, 0.3);
      mix(out, am(burst(r, 0.18, 'bp', 1500, 1.2, 0.02), r.sr, 25, 0.6), r.sr, 0.04, 0.35);
      return out;
    },
  },
  land: {
    db: -9, sp: 0.06, v: 4, ref: 3, max: 40, prio: 1, cap: 2,
    r: (r) => {
      const g = r.rng;
      const out = buf(r, 0.4);
      mix(out, thump(r, 120, 55, 0.18, 2, 0.02), r.sr, 0, 1);
      mix(out, burst(r, 0.1, 'bp', 700, 1, 0.002), r.sr, 0, 0.8);
      mix(out, crackle(r, 0.15, lin(0, 3000, 0.15, 0), 2500, 0.6), r.sr, 0.005, 0.5);
      mix(out, am(burst(r, 0.15, 'bp', 1800, 1.2, 0.005), r.sr, 30, 0.6), r.sr, 0.01, 0.3);
      mix(out, step(r, 'dirt'), r.sr, g.r(0.05, 0.09), 0.4);
      return out;
    },
  },
  land_heavy: {
    db: -5, sp: 0.05, v: 3, ref: 4, max: 60, prio: 2, cap: 2,
    r: (r) => {
      const out = buf(r, 0.8);
      mix(out, thump(r, 110, 38, 0.45, 2.6, 0.04), r.sr, 0, 1);
      mix(out, burst(r, 0.12, 'bp', 450, 1, 0.002, 'pink'), r.sr, 0, 1);
      mix(out, debris(r, 0.5, lin(0, 200, 0.5, 0), 800, 3000), r.sr, 0.01, 0.6);
      mix(out, jingle(r, 4, 0.1, 2600), r.sr, 0.01, 0.15);
      mix(out, am(burst(r, 0.25, 'bp', 1500, 1, 0.01), r.sr, 25, 0.6), r.sr, 0.01, 0.3);
      return out;
    },
  },
  dodge: {
    db: -9, sp: 0.07, v: 4, ref: 3, max: 40, prio: 1, cap: 2,
    r: (r) => {
      const out = buf(r, 0.45);
      mix(out, swish(r, 0.3, xp(0, 500, 0.1, 1600, 0.3, 700), 0.9, 0.09, 'pink'), r.sr, 0, 1);
      mix(out, am(burst(r, 0.2, 'bp', 1300, 1.1, 0.01), r.sr, 32, 0.7), r.sr, 0, 0.45);
      const slide = white(r, 0.25);
      bp(slide, r.sr, 2200, 0.8);
      env(slide, r.sr, 0, 0, 0.03, 1, 0.25, 0);
      mix(out, slide, r.sr, 0.12, 0.35);
      mix(out, crackle(r, 0.2, lin(0, 1500, 0.2, 0), 2200), r.sr, 0.12, 0.35);
      return out;
    },
  },
  cloth: {
    db: -14, sp: 0.08, v: 5, ref: 2, max: 25, prio: 0, cap: 2,
    r: (r) => {
      const g = r.rng;
      const d = g.r(0.18, 0.3);
      const x = burst(r, d, 'bp', g.r(1100, 1900), 0.9, d * 0.3);
      return am(x, r.sr, g.r(20, 40), 0.7);
    },
  },

  // ---- horse
  neigh: {
    ...CREATURE, db: -3, v: 3,
    r: (r) => {
      const g = r.rng;
      const out = buf(r, 2.2);
      const n1 = neigh(r, g.r(1.2, 1.5), g.r(820, 980), 0.3);
      mix(out, n1, r.sr, 0, 1);
      // low nicker tail
      const nk = voice(r, 0.4, xp(0, 160, 0.4, 110), vowel('n', 1.2), { rough: 0.6, jitter: 0.05, breath: 0.3, breathF: 700 });
      am(nk, r.sr, 14, 0.85);
      env(nk, r.sr, 0, 0, 0.05, 1, 0.4, 0);
      mix(out, nk, r.sr, n1.length / r.sr - 0.05, 0.6);
      mix(out, huff(r, 0.4, 700), r.sr, n1.length / r.sr + 0.3, 0.4);
      return reverb(out, r.sr, { size: 0.7, wet: 0.12, tail: 0.6 });
    },
  },
  snort: {
    ...CREATURE, db: -6, v: 4,
    r: (r) => {
      const g = r.rng;
      const out = buf(r, 0.8);
      for (let k = 0; k < g.int(1, 2); k++) {
        const d = g.r(0.25, 0.4);
        const x = white(r, d);
        const y = formants(x, r.sr, [[g.r(450, 600), 3, 1], [1200, 4, 0.6], [2500, 5, 0.3]]);
        am(y, r.sr, g.r(28, 40), 0.8);
        env(y, r.sr, 0, 0, 0.02, 1, d * 0.4, 0.5, d, 0);
        mix(out, y, r.sr, k * 0.32, k ? 0.6 : 1);
      }
      return out;
    },
  },
  whinny_far: {
    ...CREATURE, db: -9, v: 2, ref: 40, max: 600,
    r: (r) => {
      const g = r.rng;
      const x = neigh(r, g.r(1.5, 1.9), g.r(900, 1100), 0.2);
      lp(x, r.sr, 2400);
      const y = reverb(x, r.sr, { size: 0.95, wet: 0.8, dry: 0.6, tail: 2.2, pre: 0.06 });
      return echo(y, r.sr, 0.55, 0.3, 1200, 1.2, 0.3);
    },
  },
  horse_rear: {
    ...CREATURE, db: -1, v: 2, prio: 2,
    r: (r) => {
      const out = buf(r, 2.4);
      mix(out, neigh(r, 1.3, 1050, 0.5), r.sr, 0, 1);
      mix(out, jingle(r, 6, 0.3, 3200), r.sr, 0.05, 0.2);
      mix(out, hoof(r, 'dirt', 0), r.sr, 1.35, 0.9);
      mix(out, hoof(r, 'dirt', 2), r.sr, 1.5, 0.8);
      mix(out, huff(r, 0.4, 600), r.sr, 1.6, 0.4);
      return reverb(out, r.sr, { size: 0.7, wet: 0.12, tail: 0.6 });
    },
  },
  horse_gallop_breath: {
    ...CREATURE, db: -12, v: 4, sp: 0.08,
    r: (r) => {
      const g = r.rng;
      const out = buf(r, 0.6);
      const h = huff(r, g.r(0.14, 0.2), g.r(500, 800), 1.4);
      am(h, r.sr, g.r(25, 40), 0.5);
      mix(out, h, r.sr, 0, 1);
      mix(out, huff(r, 0.12, 1000, 1.5), r.sr, g.r(0.22, 0.28), 0.45);
      return out;
    },
  },
  tack_jingle: {
    db: -13, sp: 0.06, v: 5, ref: 3, max: 40, prio: 0, cap: 2,
    r: (r) => {
      const g = r.rng;
      const out = jingle(r, g.int(4, 8), 0.2, g.r(2800, 4200));
      mix(out, creak(r, 0.15, 45, WOOD_RES, lin(0, 0.6, 0.15, 0)), r.sr, 0.02, 0.15);
      return out;
    },
  },
  whistle: {
    db: -2, sp: 0.015, v: 3, prio: 3, cap: 1,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const top = g.r(2700, 3000);
      const f = xp(0, 1500, 0.07, top * 0.88, 0.24, top, 0.3, top * 0.86, 0.36, top * 0.86, 0.46, top * 1.04, 0.8, top, 0.92, top * 0.8);
      const fv = (t: number) => f(t) * (1 + (t > 0.45 ? 0.006 * Math.sin(2 * Math.PI * 6 * t) : 0));
      const dur = 0.95;
      const x = harm(r, dur, fv, [1, 0.06, 0.02], 0.002);
      const br = white(r, dur);
      bq(br, sr, 'bp', fv, 7);
      mix(x, br, sr, 0, 1.2);
      const air = white(r, dur);
      hp(air, sr, 3500);
      mix(x, air, sr, 0, 0.05);
      env(x, sr, 0, 0, 0.03, 1, 0.3, 1, 0.33, 0.35, 0.37, 0.35, 0.42, 1, 0.82, 0.9, dur, 0);
      const e = echo(x, sr, 0.38, 0.42, 2600, 1.8, 0.45);
      return reverb(e, sr, { size: 0.85, wet: 0.18, damp: 0.5, tail: 1.2 });
    },
  },

  // ---- melee
  swing_light: { ...SWING, r: (r) => { const g = r.rng; return blade(r, g.r(0.22, 0.28), 700, g.r(2200, 2800), 900, g.r(0.08, 0.11), 1.5, true); } },
  swing_heavy: {
    ...SWING, db: -5,
    r: (r) => {
      const g = r.rng;
      const out = blade(r, g.r(0.45, 0.55), 280, g.r(1000, 1300), 350, g.r(0.2, 0.26), 1.1, true);
      const lo = swish(r, 0.5, 160, 0.7, 0.22, 'pink');
      mix(out, lo, r.sr, 0, 0.8);
      return out;
    },
  },
  swing_spear: {
    ...SWING,
    r: (r) => {
      const g = r.rng;
      const out = blade(r, g.r(0.2, 0.26), 500, g.r(1700, 2100), 700, g.r(0.06, 0.08), 1.8, false);
      mix(out, creak(r, 0.08, 120, WOOD_RES, lin(0, 1, 0.08, 0)), r.sr, 0.01, 0.12);
      mix(out, click(r, 1200, 0.02), r.sr, 0, 0.15);
      return out;
    },
  },
  swing_axe: {
    ...SWING, db: -5,
    r: (r) => {
      const g = r.rng;
      const out = blade(r, g.r(0.42, 0.5), 220, g.r(800, 1000), 280, g.r(0.22, 0.28), 0.9, false);
      mix(out, swish(r, 0.45, 120, 0.7, 0.25, 'pink'), r.sr, 0, 0.9);
      return out;
    },
  },
  hit_flesh: { ...HIT, r: (r) => fleshHit(r, false) },
  hit_flesh_heavy: { ...HIT, db: -1, duck: 2, r: (r) => fleshHit(r, true) },
  hit_stone: {
    ...HIT,
    r: (r) => {
      const g = r.rng;
      const out = buf(r, 0.7);
      mix(out, thump(r, 110, 60, 0.12, 2, 0.02), r.sr, 0, 0.8);
      const f = g.r(900, 1300);
      mix(out, modal(r, 0.2, [[f, 1, 0.1], [f * 1.87, 0.8, 0.08], [f * 2.91, 0.5, 0.06], [f * 4.3, 0.3, 0.04]]), r.sr, 0, 0.7);
      mix(out, click(r, 2500, 0.015), r.sr, 0, 0.6);
      mix(out, debris(r, 0.5, lin(0, 250, 0.5, 0), 1800, 6000, [0.01, 0.04]), r.sr, 0.01, 0.6);
      return out;
    },
  },
  hit_armor: {
    ...HIT, db: 0,
    r: (r) => {
      const g = r.rng;
      const out = buf(r, 1.0);
      mix(out, clang(r, g.r(380, 560), 0.7, 7, 0.9), r.sr, 0, 0.6);
      mix(out, click(r, 3000, 0.01), r.sr, 0, 0.6);
      mix(out, thump(r, 140, 70, 0.1, 2), r.sr, 0, 0.7);
      mix(out, burst(r, 0.06, 'bp', 1800, 1, 0.0005), r.sr, 0, 0.4);
      return out;
    },
  },
  hit_bone: {
    ...HIT,
    r: (r) => {
      const g = r.rng;
      const out = buf(r, 0.4);
      mix(out, click(r, 3000, 0.012), r.sr, 0, 0.8);
      const f = g.r(500, 750);
      mix(out, modal(r, 0.12, [[f, 1, 0.07], [f * 2.7, 0.6, 0.05], [f * 5.1, 0.3, 0.03]]), r.sr, 0, 0.8);
      mix(out, crackle(r, 0.08, lin(0, 8000, 0.08, 0), 3000, 0.8), r.sr, 0.002, 0.5);
      mix(out, thump(r, 130, 70, 0.08, 2), r.sr, 0, 0.5);
      return out;
    },
  },
  hit_ghost: {
    ...HIT, lo: true,
    r: (r) => {
      const g = r.rng;
      const sr = r.sr;
      const out = buf(r, 1.4);
      const sw = white(r, 0.15);
      bp(sw, sr, 1400, 1.2);
      env(sw, sr, 0, 0, 0.14, 1, 0.15, 0);
      mix(out, sw, sr, 0, 0.5);
      mix(out, thump(r, 320, 70, 0.4, 1.5, 0.08), sr, 0.15, 0.8);
      const f = g.r(700, 900);
      const sh = modal(r, 1.2, [[f, 1, 1], [f * 1.5 * 1.004, 0.6, 0.8], [f * 2.24, 0.4, 0.6], [f * 3.01, 0.3, 0.4]]);
      am(sh, sr, 7, 0.5);
      mix(out, sh, sr, 0.15, 0.4);
      return reverb(out, sr, { size: 0.9, wet: 0.5, tail: 1.2 });
    },
  },
  hit_wood: {
    ...HIT, db: -1,
    r: (r) => {
      const g = r.rng;
      const out = buf(r, 0.5);
      const f = g.r(220, 300);
      mix(out, modal(r, 0.25, [[f, 1, 0.14], [f * 2.3, 0.6, 0.09], [f * 4.1, 0.4, 0.06], [f * 6.7, 0.2, 0.03]]), r.sr, 0, 0.9);
      mix(out, click(r, 2000, 0.012), r.sr, 0, 0.5);
      mix(out, crackle(r, 0.15, lin(0, 5000, 0.15, 0), 3200, 0.8), r.sr, 0.003, 0.5);
      mix(out, thump(r, 140, 70, 0.08, 1.8), r.sr, 0, 0.5);
      return out;
    },
  },
  parry: {
    ...HIT, db: -2, v: 4,
    r: (r) => {
      const g = r.rng;
      const sr = r.sr;
      const out = buf(r, 1.2);
      mix(out, clang(r, g.r(1000, 1350), 0.9, 8, 1.1), sr, 0, 0.55);
      const sc = white(r, 0.25);
      hp(sc, sr, xp(0, 2500, 0.25, 7000));
      ad(sc, sr, 0.001, 0.2);
      mix(out, sc, sr, 0, 0.35);
      mix(out, crackle(r, 0.2, lin(0, 4000, 0.2, 0), 6000, 0.7), sr, 0, 0.4);
      mix(out, thump(r, 200, 100, 0.08, 1.5), sr, 0, 0.5);
      mix(out, click(r, 4000, 0.006), sr, 0, 0.7);
      return out;
    },
  },
  crit: {
    ...HIT, db: -6, v: 3,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const out = buf(r, 1.0);
      const notes = g.pick([[86, 93, 98], [86, 90, 93], [81, 86, 93]]);
      notes.forEach((m, k) => mix(out, bell(r, midiHz(m), 0.6), sr, k * 0.035, 0.4));
      mix(out, swish(r, 0.25, xp(0, 2000, 0.2, 9000), 1.5, 0.15), sr, 0, 0.4);
      mix(out, crackle(r, 0.4, lin(0, 300, 0.4, 0), 8000, 1), sr, 0.02, 0.4);
      mix(out, thump(r, 160, 60, 0.12, 2), sr, 0, 0.35);
      return out;
    },
  },
  kill: {
    ...HIT, db: 0, v: 3, prio: 3, duck: 4,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const out = buf(r, 1.1);
      const sub = osc(r, 1, 'sin', xp(0, 150, 0.45, 34));
      ad(sub, sr, 0.002, 0.9);
      drive(sub, 1.8);
      mix(out, sub, sr, 0, 1);
      mix(out, burst(r, 0.25, 'lp', 300, 0.8, 0.002, 'brown'), sr, 0, 0.9);
      mix(out, crackle(r, 0.1, lin(0, 6000, 0.1, 0), 2200, 0.7), sr, 0, 0.45);
      mix(out, burst(r, 0.02, 'hp', 1500, 0.7, 0.0004), sr, 0, 0.5);
      mix(out, fleshHit(r, false), sr, 0, 0.5);
      const tail = white(r, 0.6);
      lp(tail, sr, xp(0, 2000, 0.5, 200));
      ad(tail, sr, 0.01, 0.5);
      mix(out, tail, sr, 0.01, 0.2 * g.r(0.8, 1.2));
      return reverb(out, sr, { size: 0.6, wet: 0.12, tail: 0.6 });
    },
  },
  lance_impact: {
    ...HIT, db: 1, v: 2, prio: 3, duck: 5, lo: false,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const out = buf(r, 2.2);
      mix(out, crack(r, 1.5), sr, 0, 1);
      mix(out, debris(r, 0.6, lin(0, 400, 0.6, 0), 1500, 5000, [0.01, 0.04]), sr, 0.01, 0.6);
      mix(out, thump(r, 100, 30, 1.0, 2.6, 0.06), sr, 0, 1.1);
      mix(out, clang(r, g.r(380, 440), 1.8, 8, 0.8), sr, 0.003, 0.4);
      mix(out, fleshHit(r, true), sr, 0, 0.6);
      return reverb(out, sr, { size: 0.8, wet: 0.2, tail: 1.2 });
    },
  },

  // ---- ranged
  bow_draw: {
    db: -9, sp: 0.03, v: 3, ref: 3, max: 40, prio: 1, cap: 1,
    r: (r) => {
      const sr = r.sr;
      const out = buf(r, 0.7);
      mix(out, creak(r, 0.65, xp(0, 22, 0.6, 85), WOOD_RES, lin(0, 0.3, 0.55, 1, 0.65, 0)), sr, 0, 0.9);
      const sq = osc(r, 0.65, 'sin', xp(0, 700, 0.6, 1400));
      const sn = white(r, 0.65);
      bq(sn, sr, 'bp', xp(0, 700, 0.6, 1400), 20);
      mix(sq, sn, sr, 0, 3);
      env(sq, sr, 0, 0, 0.2, 0.3, 0.6, 1, 0.65, 0);
      mix(out, sq, sr, 0, 0.05);
      const leather = burst(r, 0.5, 'bp', 1600, 0.8, 0.2);
      am(leather, sr, 17, 0.6);
      mix(out, leather, sr, 0, 0.15);
      return out;
    },
  },
  bow_full: {
    db: -14, sp: 0.03, v: 3, prio: 1, cap: 1,
    r: (r) => {
      const out = buf(r, 0.15);
      mix(out, modal(r, 0.06, [[2400, 1, 0.03], [3900, 0.5, 0.02]]), r.sr, 0, 0.6);
      mix(out, creak(r, 0.05, 90, WOOD_RES, 1), r.sr, 0.004, 0.4);
      return out;
    },
  },
  bow_release: {
    db: -4, sp: 0.05, v: 4, ref: 4, max: 60, prio: 2, cap: 2,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const out = buf(r, 0.6);
      mix(out, pluck(r, g.r(95, 125), 0.45, { t60: 0.28, bright: 0.9, pick: 0.5 }), sr, 0, 0.9);
      mix(out, thump(r, 200, 90, 0.12, 1.8, 0.02), sr, 0, 0.6);
      mix(out, burst(r, 0.04, 'bp', 900, 1.2, 0.0004), sr, 0, 0.5);
      mix(out, swish(r, 0.22, xp(0, 3500, 0.2, 1400), 1.6, 0.025), sr, 0.005, 0.6);
      return out;
    },
  },
  arrow_flyby: {
    db: -8, sp: 0.06, v: 4, ref: 3, max: 40, prio: 1, cap: 3,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const d = g.r(0.45, 0.6);
      const pk = d * 0.55;
      const f = xp(0, 3000, pk, 2100, d, 1100);
      const out = swish(r, d, f, 3, pk);
      am(out, sr, g.r(55, 80), 0.45);
      const wh = osc(r, d, 'sin', (t) => f(t) * 0.6);
      env(wh, sr, 0, 0, pk, 1, d, 0);
      mix(out, wh, sr, 0, 0.04);
      return out;
    },
  },
  arrow_hit_flesh: {
    ...HIT, db: -4,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const out = buf(r, 0.5);
      mix(out, thump(r, 150, 60, 0.1, 2.2), sr, 0, 0.9);
      mix(out, burst(r, 0.05, 'bp', g.r(1500, 2200), 1.2, 0.0004), sr, 0, 0.9);
      mix(out, click(r, 3000, 0.006), sr, 0, 0.4);
      const buzz = osc(r, 0.35, 'tri', g.r(80, 110));
      am(buzz, sr, g.r(20, 28), 0.9);
      ad(buzz, sr, 0.002, 0.3);
      mix(out, buzz, sr, 0.005, 0.2);
      return out;
    },
  },
  arrow_hit_wood: {
    ...HIT, db: -1,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const out = buf(r, 0.8);
      const f = g.r(260, 340);
      mix(out, modal(r, 0.2, [[f, 1, 0.12], [f * 2.4, 0.6, 0.08], [f * 4.3, 0.3, 0.04]]), sr, 0, 0.9);
      mix(out, click(r, 2500, 0.008), sr, 0, 0.6);
      const vib = osc(r, 0.7, 'tri', g.r(150, 210));
      am(vib, sr, g.r(18, 26), 0.95);
      ad(vib, sr, 0.002, 0.6);
      mix(out, vib, sr, 0.004, 0.3);
      return out;
    },
  },
  arrow_hit_stone: {
    ...HIT, db: -1,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const out = buf(r, 0.5);
      const f = g.r(1500, 2200);
      mix(out, modal(r, 0.1, [[f, 1, 0.05], [f * 1.9, 0.7, 0.04], [f * 3.1, 0.4, 0.03]]), sr, 0, 0.8);
      mix(out, click(r, 3500, 0.008), sr, 0, 0.8);
      const ping = osc(r, 0.25, 'sin', xp(0, g.r(3000, 3600), 0.2, 2200));
      ad(ping, sr, 0.001, 0.18);
      mix(out, ping, sr, 0.01, 0.25);
      mix(out, debris(r, 0.25, lin(0, 200, 0.25, 0), 2500, 6000, [0.008, 0.03]), sr, 0, 0.4);
      return out;
    },
  },
  arrow_hit_ground: {
    ...HIT, db: -8,
    r: (r) => {
      const sr = r.sr;
      const out = buf(r, 0.4);
      mix(out, thump(r, 130, 70, 0.08, 1.8), sr, 0, 0.8);
      mix(out, burst(r, 0.06, 'bp', 800, 1, 0.001), sr, 0, 0.7);
      mix(out, crackle(r, 0.25, lin(0, 2500, 0.25, 0), 2000, 0.6), sr, 0.003, 0.5);
      return out;
    },
  },
  javelin_throw: {
    ...SWING, db: -5,
    r: (r) => {
      const g = r.rng;
      const out = blade(r, g.r(0.4, 0.5), 300, g.r(1100, 1400), 400, 0.16, 1.2, false);
      mix(out, am(burst(r, 0.2, 'bp', 1300, 1, 0.01), r.sr, 30, 0.6), r.sr, 0, 0.3);
      return out;
    },
  },
  javelin_hit: {
    ...HIT, db: -2,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const out = buf(r, 1.0);
      mix(out, thump(r, 110, 42, 0.25, 2.4), sr, 0, 1);
      mix(out, crack(r, 0.6), sr, 0, 0.5);
      const f = g.r(200, 260);
      mix(out, modal(r, 0.25, [[f, 1, 0.14], [f * 2.3, 0.6, 0.09]]), sr, 0, 0.6);
      const vib = osc(r, 0.8, 'tri', g.r(110, 140));
      am(vib, sr, g.r(12, 16), 0.95);
      ad(vib, sr, 0.002, 0.7);
      mix(out, vib, sr, 0.005, 0.35);
      mix(out, crackle(r, 0.2, lin(0, 2000, 0.2, 0), 2000), sr, 0, 0.4);
      return out;
    },
  },
  headshot: {
    ...HIT, db: -4, v: 3, prio: 3,
    r: (r) => {
      const sr = r.sr;
      const out = buf(r, 0.9);
      mix(out, modal(r, 0.8, [[2349, 1, 0.6], [3520, 0.6, 0.45], [4699, 0.4, 0.3], [7040, 0.15, 0.15]]), sr, 0, 0.6);
      mix(out, click(r, 4000, 0.006), sr, 0, 0.6);
      mix(out, thump(r, 300, 120, 0.06, 1.5), sr, 0, 0.4);
      return out;
    },
  },

  // ---- creatures
  wolf_growl: { ...CREATURE, r: (r) => growl(r, r.rng.r(1.1, 1.5), r.rng.r(75, 95), 0.6, 1.0) },
  wolf_howl: { ...CREATURE, v: 3, db: -4, ref: 30, max: 700, r: (r, v) => wolfHowl(r, v === 2) },
  wolf_bite: {
    ...CREATURE, db: -3, lo: false, v: 4, prio: 2,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const out = buf(r, 0.5);
      mix(out, modal(r, 0.05, [[g.r(2500, 3200), 1, 0.03], [g.r(4000, 4800), 0.6, 0.02]]), sr, 0, 0.8);
      mix(out, click(r, 3000, 0.008), sr, 0, 0.8);
      mix(out, growl(r, 0.3, 120, 0.7, 1.2), sr, 0, 0.5);
      mix(out, fleshHit(r, false), sr, 0.01, 0.6);
      return out;
    },
  },
  wolf_yelp: {
    ...CREATURE, v: 4,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const out = buf(r, 0.7);
      for (let k = 0; k < g.int(1, 3); k++) {
        const hi = g.r(950, 1200) * (1 - k * 0.08);
        const d = g.r(0.13, 0.2);
        const y = voice(r, d, xp(0, hi, d, hi * 0.55), vowel('i', 1.3), { rough: 0.2, jitter: 0.02, breath: 0.15, breathF: 2000, tilt: 2500 });
        env(y, sr, 0, 0, 0.01, 1, d, 0);
        mix(out, y, sr, k * g.r(0.18, 0.24), 1 - k * 0.25);
      }
      return out;
    },
  },
  leopard_snarl: {
    ...CREATURE,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const d = g.r(0.8, 1.1);
      const out = buf(r, d);
      const n = white(r, d);
      const nf = formants(n, sr, vowel('a', 0.95));
      am(nf, sr, () => g.r(25, 40), 0.6);
      env(nf, sr, 0, 0, 0.04, 1, d * 0.7, 0.7, d, 0);
      mix(out, nf, sr, 0, 0.8);
      mix(out, growl(r, d, g.r(120, 150), 0.8, 1.1), sr, 0, 0.7);
      const hiss = burst(r, 0.2, 'hp', 3500, 0.7, 0.01);
      mix(out, hiss, sr, 0, 0.4);
      return drive(out, 1.5);
    },
  },
  leopard_roar: {
    ...CREATURE, db: -3,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const saws = g.int(4, 6);
      const out = buf(r, saws * 0.42 + 0.6);
      for (let k = 0; k < saws; k++) {
        const t = k * g.r(0.36, 0.44);
        const d = g.r(0.22, 0.3);
        const f = g.r(95, 130) * (1 - k * 0.03);
        const y = roarVoice(r, d, xp(0, f * 0.9, d * 0.3, f, d, f * 0.8), 0.85, 0.8);
        mix(out, y, sr, t, 1 - k * 0.08);
        const inh = burst(r, 0.12, 'bp', 1800, 1, 0.05);
        mix(out, inh, sr, t + d + 0.02, 0.2);
      }
      return out;
    },
  },
  // the man in red (order 4.9b): a grunt as he gathers for a blow, a cry when cut, a groan as he falls. Throat and
  // breath only, no words: a man's pitch (100 to 150 Hz), the vowel shaped as the mouth opens
  man_grunt: {
    ...CREATURE, v: 4,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const d = g.r(0.16, 0.24);
      const f = g.r(105, 135);
      const y = voice(r, d, xp(0, f * 1.1, d * 0.3, f * 1.2, d, f * 0.85), vowel('n', 1.05, 'a', 0, d * 0.6), {
        rough: 0.55, jitter: 0.04, shimmer: 0.25, breath: 0.45, breathF: 1100, tilt: 1600,
      });
      env(y, sr, 0, 0, 0.012, 1, d * 0.55, 0.7, d, 0);
      const out = buf(r, d + 0.15);
      // the breath forced out through the teeth before the voice
      mix(out, burst(r, 0.06, 'bp', 1400, 0.8, 0.02), sr, 0, 0.35);
      mix(out, y, sr, 0.03, 1);
      return drive(out, 1.8);
    },
  },
  man_hurt: {
    ...CREATURE, v: 4,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const d = g.r(0.32, 0.45);
      const f = g.r(150, 190);
      const y = voice(r, d, xp(0, f * 1.35, d * 0.15, f * 1.5, d, f * 0.9), vowel('a', 1.1, 'o', d * 0.4, d), {
        rough: 0.45, jitter: 0.05, shimmer: 0.3, breath: 0.4, breathF: 1500, tilt: 2200,
      });
      env(y, sr, 0, 0, 0.01, 1, d * 0.4, 0.75, d, 0);
      const out = buf(r, d + 0.2);
      mix(out, y, sr, 0, 1);
      // the catch of breath after it
      mix(out, burst(r, 0.1, 'bp', 1900, 0.9, 0.04), sr, d + 0.02, 0.25);
      return drive(out, 2);
    },
  },
  man_fall: {
    ...CREATURE, v: 3,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const d = g.r(0.8, 1.1);
      const f = g.r(120, 145);
      const y = voice(r, d, xp(0, f * 1.25, d * 0.2, f * 1.1, d, f * 0.62), vowel('a', 1.0, 'u', d * 0.25, d), {
        rough: 0.6, jitter: 0.06, shimmer: 0.35, breath: 0.5, breathF: 900, tilt: 1300,
      });
      env(y, sr, 0, 0, 0.03, 1, d * 0.5, 0.6, d, 0);
      const out = buf(r, d + 0.3);
      mix(out, y, sr, 0, 1);
      mix(out, burst(r, 0.25, 'lp', 700, 0.7, 0.08), sr, d, 0.3);
      return drive(out, 1.6);
    },
  },
  // a man's shout across the steppe (order 5.13b), the caravan's call for help: "hey-yaa", a short rising first
  // syllable and a long open second that falls away, raised to a shout's pitch (200 to 260 Hz), with the land's echo.
  // No words. It carries as far as the horn
  man_call: {
    ...CREATURE, db: -4, v: 3, ref: 30, max: 650, prio: 2,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const f = g.r(200, 250);
      const a = g.r(0.18, 0.24);
      const b = g.r(0.85, 1.1);
      const out = buf(r, a + b + 1.6);
      const one = voice(r, a, xp(0, f * 0.85, a, f * 1.08), vowel('e', 1.1, 'a', 0, a), {
        rough: 0.3, jitter: 0.025, shimmer: 0.15, breath: 0.3, breathF: 1400, tilt: 2600,
      });
      env(one, sr, 0, 0, 0.02, 1, a * 0.8, 0.8, a, 0.3);
      const two = voice(r, b, xp(0, f * 1.12, b * 0.25, f * 1.18, b, f * 0.78), vowel('a', 1.12, 'o', b * 0.6, b), {
        rough: 0.25, jitter: 0.03, shimmer: 0.2, breath: 0.3, breathF: 1400, tilt: 2600,
      });
      env(two, sr, 0, 0, 0.03, 1, b * 0.65, 0.75, b, 0);
      mix(out, one, sr, 0, 0.8);
      mix(out, two, sr, a * 0.92, 1);
      drive(out, 1.5);
      return reverb(echo(out, sr, 0.55, 0.3, 1500, 1.2, 0.35), sr, { size: 0.9, wet: 0.22, tail: 1 });
    },
  },
  // the birds over the dead (order 5.13b): a flock of crows that rose as the host passed, a dozen harsh caws over two
  // and a half seconds and the clatter of their wings
  crow_flock: {
    ...CREATURE, db: -5, v: 3, ref: 30, max: 650, prio: 2,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const dur = 2.8;
      const out = buf(r, dur + 0.6);
      const n = 10 + Math.floor(g.r(0, 5));
      for (let k = 0; k < n; k++) {
        const at = g.r(0, dur - 0.4);
        const d = g.r(0.16, 0.28);
        const f = g.r(330, 470);
        const c = voice(r, d, xp(0, f * 1.12, d, f * 0.82), vowel('a', g.r(1.4, 1.7)), {
          rough: 0.9, jitter: 0.06, shimmer: 0.45, breath: 0.6, breathF: 1800, tilt: 3200,
        });
        env(c, sr, 0, 0, 0.012, 1, d * 0.6, 0.6, d, 0);
        drive(c, 2.4);
        // the far ones darker and softer
        const far = g.r(0, 1);
        if (far > 0.5) lp(c, sr, 2200);
        mix(out, c, sr, at, g.r(0.35, 1) * (far > 0.5 ? 0.55 : 1));
        // a caw comes in twos and threes
        if (g.chance(0.5)) mix(out, c, sr, at + d + g.r(0.05, 0.12), g.r(0.3, 0.7));
      }
      // their wings, beating as they lift
      for (let t = 0; t < 1.6; t += g.r(0.07, 0.11)) {
        mix(out, burst(r, 0.05, 'bp', g.r(500, 900), 0.8, 0.008, 'pink'), sr, t, g.r(0.1, 0.25) * (1 - t / 1.6));
      }
      return reverb(out, sr, { size: 0.8, wet: 0.2, tail: 0.6 });
    },
  },
  // a rider's answer to a gesture (order 5.13b): a voice, not a word (people keep text, V2-BUILD "Generated voice").
  // A warm "hey-o" (0), a short "hey" (1), a closed-mouth "mm-hm" (2): a man's speaking pitch, 110 to 150 Hz
  man_greet: {
    ...CREATURE, db: -7, v: 3, ref: 6, max: 120, prio: 2,
    r: (r, v) => {
      const sr = r.sr;
      const g = r.rng;
      const f = g.r(112, 148);
      const out = buf(r, 1);
      const o = { rough: 0.2, jitter: 0.02, shimmer: 0.12, breath: 0.3, breathF: 1200, tilt: 2000 };
      if (v === 2) {
        const a = voice(r, 0.18, xp(0, f, 0.18, f * 0.95), vowel('n'), o);
        env(a, sr, 0, 0, 0.03, 1, 0.14, 0.8, 0.18, 0);
        const b = voice(r, 0.3, xp(0, f * 1.18, 0.3, f * 0.92), vowel('n', 1, 'u', 0.1, 0.3), o);
        env(b, sr, 0, 0, 0.03, 1, 0.2, 0.7, 0.3, 0);
        mix(out, a, sr, 0, 0.9);
        mix(out, b, sr, 0.24, 1);
      } else {
        const d = v === 0 ? g.r(0.45, 0.55) : g.r(0.22, 0.28);
        const y = voice(r, d, xp(0, f * 1.05, d * 0.3, f * 1.25, d, f * 0.95), v === 0 ? vowel('e', 1.05, 'o', d * 0.45, d) : vowel('e', 1.05, 'i', d * 0.5, d), o);
        env(y, sr, 0, 0, 0.02, 1, d * 0.6, 0.75, d, 0);
        mix(out, y, sr, 0, 1);
      }
      return reverb(out, sr, { size: 0.4, wet: 0.12, tail: 0.3 });
    },
  },
  boar_squeal: {
    ...CREATURE,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const d = g.r(0.5, 0.75);
      const f = g.r(900, 1100);
      const y = voice(r, d, xp(0, f, d * 0.2, f * 1.5, d * 0.7, f * 1.3, d, f * 0.8), vowel('e', 1.4), {
        rough: 0.4, jitter: 0.05, breath: 0.3, breathF: 2000, tilt: 3000,
      });
      env(y, sr, 0, 0, 0.03, 1, d * 0.8, 0.8, d, 0);
      drive(y, 3);
      return lp(y, sr, 6000);
    },
  },
  boar_grunt: {
    ...CREATURE, v: 4,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const out = buf(r, 0.8);
      for (let k = 0; k < g.int(2, 3); k++) {
        const d = g.r(0.12, 0.18);
        const y = voice(r, d, g.r(85, 110), vowel('n', 1.3), { rough: 0.7, jitter: 0.06, breath: 0.3, breathF: 600 });
        am(y, sr, 30, 0.6);
        env(y, sr, 0, 0, 0.015, 1, d, 0);
        mix(out, y, sr, k * g.r(0.2, 0.26), 1);
      }
      return drive(out, 2);
    },
  },
  sheep_bleat: {
    ...CREATURE, db: -8, ref: 10,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const d = g.r(0.7, 1.0);
      const f = g.r(280, 360);
      const vib = g.r(5, 7);
      const y = voice(r, d, (t) => f * (1 + 0.08 * t) * (1 + 0.035 * Math.sin(2 * Math.PI * vib * t)), vowel('e', 1.15, 'a', 0.05, 0.3), {
        rough: 0.3, jitter: 0.03, breath: 0.2, breathF: 1500,
      });
      am(y, sr, vib, 0.6);
      env(y, sr, 0, 0, 0.04, 1, d * 0.7, 0.8, d, 0);
      return y;
    },
  },
  deer_bark: {
    ...CREATURE,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const d = g.r(0.25, 0.35);
      const f = g.r(800, 950);
      const y = voice(r, d, xp(0, f, 0.08, f * 0.85, d, f * 0.55), vowel('a', 1.3), { rough: 0.5, jitter: 0.05, breath: 0.6, breathF: 1000 });
      ad(y, sr, 0.006, d);
      drive(y, 2);
      return reverb(y, sr, { size: 0.85, wet: 0.35, tail: 1.2 });
    },
  },
  marmot_whistle: {
    ...CREATURE, db: -8,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const out = buf(r, 0.8);
      for (let k = 0; k < g.int(1, 2); k++) {
        const f = g.r(2500, 2900);
        const x = harm(r, 0.24, xp(0, f, 0.04, f * 1.22, 0.22, f * 1.08), [1, 0.08], 0.002);
        ad(x, sr, 0.004, 0.22);
        mix(out, x, sr, k * 0.32, 1);
      }
      return reverb(out, sr, { size: 0.8, wet: 0.25, tail: 0.6 });
    },
  },
  eagle_cry: {
    ...CREATURE, db: -5, ref: 25, max: 600,
    r: (r, v) => {
      const sr = r.sr;
      const g = r.rng;
      const out = buf(r, 1.6);
      if (v < 2) {
        const d = g.r(1.0, 1.3);
        const f = xp(0, 1700, 0.08, g.r(2700, 3000), d, 1650);
        const x = harm(r, d, f, [1, 0.5, 0.3, 0.1], 0.01);
        const rasp = white(r, d);
        bq(rasp, sr, 'bp', (t) => f(t) * 1.5, 3);
        am(rasp, sr, 70, 0.8);
        mix(x, rasp, sr, 0, 0.5);
        env(x, sr, 0, 0, 0.04, 1, d * 0.6, 0.7, d, 0);
        drive(x, 1.8);
        mix(out, x, sr, 0, 1);
      } else {
        for (let k = 0; k < 4; k++) {
          const d = 0.2;
          const f = g.r(2300, 2600) * (1 - k * 0.05);
          const x = harm(r, d, xp(0, f, d, f * 0.8), [1, 0.4, 0.2], 0.01);
          env(x, sr, 0, 0, 0.02, 1, d, 0);
          mix(out, x, sr, k * 0.26, 1);
        }
      }
      hp(out, sr, 700);
      return reverb(echo(out, sr, 0.45, 0.25, 2000, 1.0, 0.3), sr, { size: 0.9, wet: 0.25, tail: 1 });
    },
  },
  eagle_swoop: {
    ...CREATURE, db: -5, lo: true,
    r: (r) => {
      const sr = r.sr;
      const out = swish(r, 1.8, xp(0, 350, 1.1, 1700, 1.8, 450), 1, 1.1);
      const fl = swish(r, 1.8, 900, 0.7, 1.15, 'pink');
      am(fl, sr, 18, 0.6);
      mix(out, fl, sr, 0, 0.5);
      return out;
    },
  },
  eagle_strike: {
    ...CREATURE, db: -2, lo: false, prio: 2,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const out = buf(r, 1.0);
      for (let k = 0; k < 3; k++) mix(out, burst(r, 0.07, 'bp', 350, 0.8, 0.01, 'pink'), sr, k * 0.09, 0.8);
      mix(out, thump(r, 160, 60, 0.15, 2.2), sr, 0.27, 1);
      mix(out, burst(r, 0.06, 'bp', 1600, 1.2, 0.0005), sr, 0.27, 0.8);
      const sc = harm(r, 0.3, xp(0, 2800, 0.3, 2000), [1, 0.5, 0.2], 0.01);
      env(sc, sr, 0, 0, 0.02, 1, 0.3, 0);
      mix(out, sc, sr, 0.3, 0.3 * g.r(0.8, 1));
      return out;
    },
  },

  // ---- uncanny
  stone_wake: {
    ...BIG, db: -1, duck: 4,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const d = 3.4;
      const out = buf(r, d);
      mix(out, rumble(r, d, xp(0, 90, 2.5, 260), 5), sr, 0, 0.2);
      mul(out, sr, lin(0, 0, 1.2, 1, 2.8, 1, d, 0));
      mix(out, grind(r, 2.8, lin(0, 0, 0.6, 0.6, 1.6, 1, 2.6, 0.4, 2.8, 0)), sr, 0.2, 0.9);
      for (let k = 0; k < 7; k++) mix(out, crack(r, g.r(0.5, 1.3)), sr, g.r(0.4, 2.4), g.r(0.3, 0.8));
      mix(out, rocks(r, 3.0, lin(0, 10, 1.5, 120, 3.0, 5)), sr, 0.3, 0.6);
      const sub = osc(r, d, 'sin', xp(0, 30, d, 42));
      env(sub, sr, 0, 0, 1.5, 1, 2.6, 1, d, 0);
      mix(out, sub, sr, 0, 0.5);
      return reverb(drive(out, 1.3), sr, { size: 0.8, wet: 0.2, tail: 1.2 });
    },
  },
  stone_step: {
    ...BIG, db: -5, v: 4, ref: 10, max: 250, prio: 2, cap: 4,
    r: (r) => {
      const sr = r.sr;
      const out = buf(r, 0.9);
      mix(out, thump(r, 75, 36, 0.6, 2.4, 0.05), sr, 0, 1);
      mix(out, grind(r, 0.25, lin(0, 1, 0.25, 0)), sr, 0, 0.4);
      mix(out, rocks(r, 0.5, lin(0, 80, 0.5, 0)), sr, 0.01, 0.4);
      mix(out, burst(r, 0.08, 'bp', 400, 1, 0.002, 'pink'), sr, 0, 0.6);
      return out;
    },
  },
  stone_slam: {
    ...BIG, db: 0, duck: 4,
    r: (r) => {
      const sr = r.sr;
      const out = buf(r, 2.0);
      mix(out, thump(r, 95, 28, 1.3, 2.8, 0.06), sr, 0, 1);
      mix(out, crack(r, 1.6), sr, 0, 0.9);
      mix(out, rocks(r, 1.4, lin(0, 300, 1.4, 0)), sr, 0.01, 0.6);
      const ru = rumble(r, 1.6, 220, 6);
      ad(ru, sr, 0.005, 1.4);
      mix(out, ru, sr, 0, 0.6);
      return reverb(out, sr, { size: 0.85, wet: 0.2, tail: 1.2 });
    },
  },
  stone_crumble: {
    ...BIG, db: -2,
    r: (r) => {
      const sr = r.sr;
      const out = buf(r, 2.4);
      mix(out, rocks(r, 2.2, xp(0, 200, 2.2, 6)), sr, 0, 0.9);
      const ru = rumble(r, 2.0, 180, 5);
      env(ru, sr, 0, 0, 0.05, 1, 2, 0);
      mix(out, ru, sr, 0, 0.5);
      const dustH = white(r, 2.2);
      lp(dustH, sr, 2000);
      env(dustH, sr, 0, 0, 0.1, 1, 2.2, 0);
      mix(out, dustH, sr, 0, 0.08);
      mix(out, thump(r, 80, 40, 0.4, 2), sr, 0, 0.6);
      return reverb(out, sr, { size: 0.8, wet: 0.18, tail: 1 });
    },
  },
  wight_moan: {
    ...CREATURE, db: -5, ref: 10, v: 2,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const d = g.r(2.4, 3.0);
      const out = buf(r, d);
      for (const det of [1, 1.013]) {
        const v = voice(r, d, xp(0, 92 * det, d * 0.5, 112 * det, d, 80 * det), vowel('o', 0.95, 'u', 0.3, d), {
          jitter: 0.02, shimmer: 0.15, rough: 0.3, breath: 0.6, breathF: 500,
        });
        mix(out, v, sr, det === 1 ? 0 : 0.03, 0.6);
      }
      am(out, sr, 3.5, 0.4);
      env(out, sr, 0, 0, 0.5, 1, d * 0.7, 0.8, d, 0);
      return reverb(out, sr, { size: 0.92, wet: 0.55, tail: 2 });
    },
  },
  wight_rattle: {
    ...CREATURE, db: -6, lo: false,
    r: (r) => {
      const sr = r.sr;
      const out = debris(r, 1.0, lin(0, 20, 0.15, 90, 0.7, 60, 1, 0), 700, 2200, [0.02, 0.05]);
      const br = white(r, 1);
      hp(br, sr, 2000);
      env(br, sr, 0, 0, 0.4, 1, 1, 0);
      mix(out, br, sr, 0, 0.06);
      return reverb(out, sr, { size: 0.7, wet: 0.25, tail: 0.6 });
    },
  },
  ghost_wail: {
    ...CREATURE, db: -4, ref: 20, max: 500, v: 2,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const d = g.r(2.8, 3.4);
      const hi = g.r(800, 950);
      const f = xp(0, hi * 0.5, d * 0.2, hi, d * 0.5, hi * 0.85, d * 0.8, hi * 0.6, d, hi * 0.45);
      const x = ghostVoice(r, d, (t) => f(t) * (1 + 0.025 * Math.sin(2 * Math.PI * 5.5 * t)), 'u', 'i');
      const pre = white(r, 0.5);
      bp(pre, sr, 1500, 1);
      env(pre, sr, 0, 0, 0.5, 1);
      const out = buf(r, d + 0.5);
      mix(out, pre, sr, 0, 0.15);
      mix(out, x, sr, 0.4, 1);
      env(out, sr, 0, 0, 0.6, 1, d * 0.7, 0.8, d + 0.5, 0);
      return reverb(out, sr, { size: 0.95, wet: 0.6, damp: 0.3, tail: 3 });
    },
  },
  ghost_gallop_far: {
    ...CREATURE, db: -6, v: 2, ref: 40, max: 700,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const d = 3.6;
      const out = buf(r, d);
      for (let s = 0; s < d - 0.4; s += 0.44) {
        for (const o of [0, 0.08, 0.16, 0.25]) mix(out, thump(r, 90, 45, 0.15, 1.8), sr, s + o + g.r(0, 0.01), g.r(0.5, 1));
      }
      lp(out, sr, 900);
      const wh = ghostVoice(r, d, xp(0, 500, d * 0.5, 650, d, 480), 'o', 'u');
      mix(out, wh, sr, 0, 0.25);
      env(out, sr, 0, 0, 1.2, 1, 2.4, 1, d, 0);
      return reverb(out, sr, { size: 0.95, wet: 0.7, tail: 2.5 });
    },
  },
  giant_step: {
    ...BIG, db: -6, v: 2, cap: 3, duck: 3,
    r: (r) => {
      const sr = r.sr;
      const out = buf(r, 3.5);
      mix(out, thump(r, 60, 22, 2.8, 2.6, 0.12), sr, 0, 1);
      const ru = rumble(r, 3.0, 140, 4);
      ad(ru, sr, 0.01, 2.8);
      mix(out, ru, sr, 0, 0.8);
      mix(out, rocks(r, 2.0, lin(0, 0, 0.2, 60, 2.0, 0)), sr, 0.1, 0.4);
      mix(out, burst(r, 0.15, 'lp', 500, 0.8, 0.003, 'pink'), sr, 0, 0.6);
      return reverb(out, sr, { size: 0.95, wet: 0.3, damp: 0.6, tail: 2.2 });
    },
  },
  giant_roar: {
    ...BIG, db: -4, duck: 6,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const d = 3.2;
      const out = roarVoice(r, d, xp(0, 40, 0.4, g.r(56, 62), 2.2, 52, d, 34), 0.5, 0.85);
      const sub = osc(r, d, 'sin', xp(0, 40, 0.4, 58, 2.2, 52, d, 34));
      env(sub, sr, 0, 0, 0.3, 1, d * 0.8, 0.8, d, 0);
      mix(out, sub, sr, 0, 0.5);
      return reverb(out, sr, { size: 0.95, wet: 0.35, tail: 2.2 });
    },
  },
  giant_slam: {
    ...BIG, db: -2, duck: 7,
    r: (r) => {
      const sr = r.sr;
      const out = buf(r, 3.5);
      mix(out, thump(r, 85, 20, 3.0, 3, 0.1), sr, 0, 1);
      mix(out, crack(r, 2.5), sr, 0, 1);
      mix(out, rocks(r, 2.6, lin(0, 300, 0.6, 150, 2.6, 0)), sr, 0.02, 0.6);
      const ru = rumble(r, 3.2, 200, 5);
      ad(ru, sr, 0.005, 3);
      mix(out, ru, sr, 0, 0.9);
      return reverb(out, sr, { size: 0.95, wet: 0.3, tail: 2.2 });
    },
  },
  khan_laugh: {
    ...BIG, db: -2, duck: 6,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const times = [0, 0.27, 0.5, 0.72, 0.93, 1.16];
      const out = buf(r, 2.6);
      times.forEach((t, k) => {
        const last = k === times.length - 1;
        const d = last ? 0.7 : 0.17;
        const f = 128 - k * 6;
        const asp = burst(r, 0.05, 'bp', 1200, 1.2, 0.005);
        mix(out, asp, sr, t, 0.4);
        const v = voice(r, d, xp(0, f, d, f * (last ? 0.7 : 0.88)), vowel('a', 0.8), { rough: 0.45, jitter: 0.03, shimmer: 0.15, breath: 0.35, breathF: 900 });
        env(v, sr, 0, 0, 0.02, 1, d * 0.6, 0.7, d, 0);
        mix(out, v, sr, t + 0.025, 1);
        const sub = osc(r, d, 'sin', f / 2);
        env(sub, sr, 0, 0, 0.02, 1, d, 0);
        mix(out, sub, sr, t + 0.025, 0.3 * g.r(0.8, 1));
      });
      drive(out, 1.5);
      return reverb(out, sr, { size: 0.9, wet: 0.4, tail: 2 });
    },
  },
  khan_roar: {
    ...BIG, db: -3, duck: 6,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const d = 2.6;
      const f = xp(0, 85, 0.3, g.r(115, 130), 1.8, 105, d, 70);
      const out = roarVoice(r, d, f, 0.8, 0.9);
      const sub = osc(r, d, 'sin', (t) => f(t) / 2);
      env(sub, sr, 0, 0, 0.2, 1, d * 0.8, 0.7, d, 0);
      mix(out, sub, sr, 0, 0.4);
      return reverb(out, sr, { size: 0.9, wet: 0.35, tail: 2 });
    },
  },
  gold_shatter: {
    ...BIG, db: -1, lo: false, duck: 4,
    r: (r) => {
      const sr = r.sr;
      const out = buf(r, 2.6);
      mix(out, burst(r, 0.04, 'hp', 2000, 0.7, 0.0003), sr, 0, 0.8);
      mix(out, thump(r, 130, 50, 0.3, 2), sr, 0, 0.7);
      mix(out, goldRain(r, 2.0, xp(0, 400, 2.0, 8)), sr, 0, 0.7);
      mix(out, modal(r, 1.4, [[3100, 1, 1.2], [4520, 0.6, 0.9], [6050, 0.4, 0.7], [7810, 0.2, 0.5]]), sr, 0, 0.12);
      return reverb(out, sr, { size: 0.8, wet: 0.22, tail: 1 });
    },
  },
  mound_burst: {
    ...BIG, db: 0, v: 2, prio: 3, duck: 10,
    r: (r) => {
      const sr = r.sr;
      const d = 6;
      const out = buf(r, d);
      mix(out, thump(r, 70, 18, 4.5, 3, 0.25), sr, 0, 1.1);
      const blast = brown(r, 3.5);
      mix(blast, white(r, 3.5), sr, 0, 0.4);
      lp(blast, sr, xp(0, 6000, 0.4, 600, 3.5, 120), 0.7);
      ad(blast, sr, 0.003, 3.2);
      mix(out, blast, sr, 0, 1);
      mix(out, crack(r, 3), sr, 0, 1);
      const ru = rumble(r, d, 120, 3);
      env(ru, sr, 0, 0, 0.2, 1, 3.5, 0.6, d, 0);
      mix(out, ru, sr, 0, 0.8);
      mix(out, rocks(r, 4, (t) => (t < 0.3 ? 400 : 260 * Math.exp(-(t - 0.3) * 0.9))), sr, 0.15, 0.55);
      mix(out, goldRain(r, 4.5, (t) => 140 * Math.exp(-((t - 1.2) ** 2) / 2)), sr, 0.4, 0.6);
      return reverb(drive(out, 1.4), sr, { size: 0.95, wet: 0.3, tail: 2.5 });
    },
  },
  spirit_release: {
    ...BIG, db: -4, ref: 15, max: 300, duck: 3,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const d = 3.2;
      const out = buf(r, d);
      [74, 81, 86, 90, 93, 98].forEach((m, k) => {
        const f = midiHz(m);
        const x = harm(r, d - k * 0.15, xp(0, f * 0.94, 2.5, f * 1.03), [1, 0.15], 0.002);
        am(x, sr, g.r(4, 7), 0.5, g.next());
        env(x, sr, 0, 0, 0.6, 1, d * 0.6, 0.6, d - k * 0.15, 0);
        mix(out, x, sr, k * 0.15, 0.25);
      });
      mix(out, swish(r, d, xp(0, 400, d, 6000), 1.2, d * 0.5), sr, 0, 0.5);
      mix(out, bell(r, midiHz(86), 2), sr, 0, 0.3);
      return reverb(out, sr, { size: 0.95, wet: 0.55, tail: 2.5 });
    },
  },

  // ---- weather
  thunder_near: { ...BIG, db: 1, v: 3, ref: 200, max: 4000, duck: 6, r: (r) => thunder(r, true) },
  thunder_far: { ...BIG, db: -4, ref: 400, max: 6000, r: (r) => thunder(r, false) },
  lightning_crack: {
    ...BIG, db: 0, lo: false, ref: 150, max: 3000, duck: 4,
    r: (r) => {
      const sr = r.sr;
      const out = buf(r, 1.5);
      const tear = dust(r, 0.15, lin(0, 20000, 0.15, 3000), 1);
      hp(tear, sr, 1200);
      mix(out, tear, sr, 0, 0.9);
      mix(out, burst(r, 0.05, 'hp', 3000, 0.7, 0.0003), sr, 0, 0.9);
      mix(out, thump(r, 120, 40, 0.5, 2.5), sr, 0, 0.7);
      const sz = white(r, 0.5);
      hp(sz, sr, 4000);
      am(sz, sr, 120, 0.8);
      ad(sz, sr, 0.01, 0.45);
      mix(out, sz, sr, 0.05, 0.2);
      return reverb(out, sr, { size: 0.9, wet: 0.3, tail: 1.2 });
    },
  },

  // ---- world
  pickup: {
    ...UI, db: -5, ref: 3, max: 30,
    r: (r) => {
      const sr = r.sr;
      const out = buf(r, 0.5);
      mix(out, pluck(r, midiHz(86), 0.4, { t60: 0.3, bright: 0.7 }), sr, 0, 0.6);
      mix(out, pluck(r, midiHz(93), 0.4, { t60: 0.35, bright: 0.7 }), sr, 0.06, 0.6);
      mix(out, bell(r, midiHz(98), 0.3, 0.5), sr, 0.06, 0.15);
      mix(out, burst(r, 0.06, 'hp', 3000, 0.7, 0.002), sr, 0, 0.2);
      return out;
    },
  },
  pickup_rare: {
    ...UI, db: -6, v: 2, duck: 3,
    r: (r) => {
      const sr = r.sr;
      const out = chime(r, [86, 90, 93, 98, 102], 0.07, 1.0);
      mix(out, crackle(r, 1.0, lin(0, 0, 0.2, 200, 1.0, 0), 7000, 1), sr, 0, 0.3);
      mix(out, thump(r, 200, 70, 0.3, 1.5), sr, 0, 0.3);
      return reverb(out, sr, { size: 0.8, wet: 0.3, tail: 1 });
    },
  },
  chest_open: {
    db: -6, sp: 0.04, v: 3, ref: 4, max: 40, prio: 2, cap: 1,
    r: (r) => {
      const sr = r.sr;
      const out = buf(r, 1.3);
      mix(out, modal(r, 0.1, [[2200, 1, 0.06], [3300, 0.6, 0.05]]), sr, 0, 0.5);
      mix(out, click(r, 2000, 0.01), sr, 0, 0.5);
      mix(out, creak(r, 0.6, xp(0, 40, 0.6, 14), WOOD_RES, lin(0, 0.6, 0.3, 1, 0.6, 0.2)), sr, 0.1, 0.9);
      const f = 160;
      mix(out, modal(r, 0.3, [[f, 1, 0.2], [f * 2.3, 0.6, 0.12], [f * 4.2, 0.3, 0.06]]), sr, 0.75, 0.8);
      mix(out, thump(r, 120, 60, 0.15, 1.8), sr, 0.75, 0.7);
      return out;
    },
  },
  door_stone: {
    ...BIG, db: -6, ref: 8, max: 120,
    r: (r) => {
      const sr = r.sr;
      const out = buf(r, 2.8);
      mix(out, grind(r, 2.2, lin(0, 0, 0.3, 1, 1.9, 0.8, 2.2, 0)), sr, 0, 0.9);
      mix(out, rocks(r, 2.2, lin(0, 0, 0.5, 30, 2.2, 10)), sr, 0, 0.3);
      mix(out, thump(r, 80, 36, 0.5, 2.4), sr, 2.2, 1);
      mix(out, burst(r, 0.15, 'lp', 600, 0.8, 0.003, 'pink'), sr, 2.2, 0.5);
      return reverb(out, sr, { size: 0.85, wet: 0.25, tail: 1 });
    },
  },
  lever: {
    db: -8, sp: 0.04, v: 3, ref: 4, max: 40, prio: 2, cap: 1,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const out = buf(r, 0.7);
      for (let k = 0; k < 4; k++) {
        const f = g.r(1500, 1900);
        mix(out, modal(r, 0.05, [[f, 1, 0.03], [f * 2.2, 0.5, 0.02]]), sr, k * 0.045, 0.5);
      }
      mix(out, thump(r, 140, 60, 0.2, 2), sr, 0.3, 0.9);
      mix(out, clang(r, 600, 0.3, 5, 0.6), sr, 0.3, 0.25);
      return out;
    },
  },
  ribbon_tie: {
    db: -8, sp: 0.03, v: 3, prio: 2, cap: 1,
    r: (r) => {
      const sr = r.sr;
      const out = buf(r, 1.6);
      const fl = burst(r, 0.5, 'bp', 1500, 0.9, 0.1);
      am(fl, sr, 18, 0.7);
      mix(out, fl, sr, 0, 0.6);
      mix(out, burst(r, 0.03, 'bp', 2500, 1.2, 0.0005), sr, 0.45, 0.6);
      mix(out, bell(r, midiHz(86), 0.9, 0.6), sr, 0.5, 0.25);
      mix(out, bell(r, midiHz(93), 0.9, 0.6), sr, 0.62, 0.2);
      return reverb(out, sr, { size: 0.8, wet: 0.2, tail: 0.8 });
    },
  },
  campfire_pop: {
    db: -11, sp: 0.1, v: 5, ref: 3, max: 30, prio: 0, cap: 2,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const out = buf(r, 0.5);
      mix(out, burst(r, 0.02, 'bp', g.r(900, 1500), 1, 0.0003), sr, 0, 1);
      mix(out, thump(r, 400, 200, 0.03, 1.5, 0.005), sr, 0, 0.4);
      mix(out, crackle(r, 0.4, lin(0, 200, 0.4, 0), 5000, 1), sr, 0.01, 0.4);
      return out;
    },
  },
  splash: { db: -6, sp: 0.07, v: 4, ref: 5, max: 70, prio: 2, cap: 2, r: (r) => splash(r, 1.1) },
  splash_big: {
    db: -2, sp: 0.05, v: 2, ref: 10, max: 150, prio: 2, cap: 2, lo: true,
    r: (r) => {
      const out = splash(r, 2.2);
      mix(out, thump(r, 90, 35, 0.4, 2), r.sr, 0, 0.7);
      return out;
    },
  },
  coin: {
    ...UI, db: -10, v: 5, ref: 3, max: 30, sp: 0.05,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const out = buf(r, 0.6);
      for (let k = 0; k < 2; k++) {
        const f = g.r(3600, 4400);
        mix(out, modal(r, 0.5, [[f, 1, 0.45], [f + g.r(4, 10), 0.8, 0.45], [f * 2.71, 0.4, 0.25], [f * 0.53, 0.3, 0.2]]), sr, k * g.r(0.05, 0.09), k ? 0.4 : 0.6);
      }
      mix(out, click(r, 5000, 0.004), sr, 0, 0.4);
      return out;
    },
  },
  flask_drink: {
    db: -8, sp: 0.05, v: 3, prio: 2, cap: 1,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const out = buf(r, 1.4);
      for (let k = 0; k < 3; k++) {
        const t = k * g.r(0.34, 0.42);
        const gl = white(r, 0.18);
        bq(gl, sr, 'bp', xp(0, g.r(280, 340), 0.15, g.r(600, 750)), 8);
        ad(gl, sr, 0.01, 0.14);
        mix(out, gl, sr, t, 1.5);
        mix(out, thump(r, 110, 70, 0.07, 1.5), sr, t, 0.3);
        mix(out, bubbles(r, 0.15, 60, 400, 900, 0.3), sr, t + 0.03, 0.5);
      }
      return out;
    },
  },
  eat: {
    db: -9, sp: 0.06, v: 3, prio: 2, cap: 1,
    r: (r) => {
      const sr = r.sr;
      const out = buf(r, 1.1);
      for (const t of [0, 0.45]) {
        const c = dust(r, 0.1, 5000, 1);
        bp(c, sr, 2500, 0.7);
        ad(c, sr, 0.002, 0.09);
        mix(out, c, sr, t, 1);
        mix(out, thump(r, 160, 90, 0.05, 1.5), sr, t, 0.3);
      }
      const ch = white(r, 0.6);
      lp(ch, sr, 700);
      am(ch, sr, 4.5, 0.9);
      env(ch, sr, 0, 0, 0.1, 1, 0.6, 0);
      mix(out, ch, sr, 0.15, 0.4);
      return out;
    },
  },

  // ---- ui
  ui_tap: {
    ...UI, v: 4, cap: 4,
    r: (r) => {
      const g = r.rng;
      const f = g.r(1300, 1500);
      const out = modal(r, 0.08, [[f, 1, 0.04], [f * 2.3, 0.3, 0.02]]);
      mix(out, click(r, 3000, 0.003), r.sr, 0, 0.3);
      return out;
    },
  },
  ui_open: {
    ...UI, db: -9,
    r: (r) => {
      const sr = r.sr;
      const out = buf(r, 0.5);
      mix(out, pluck(r, midiHz(74), 0.45, { t60: 0.4, bright: 0.45 }), sr, 0, 0.6);
      mix(out, pluck(r, midiHz(81), 0.45, { t60: 0.4, bright: 0.45 }), sr, 0.06, 0.6);
      mix(out, swish(r, 0.2, xp(0, 800, 0.2, 3000), 1, 0.12), sr, 0, 0.3);
      return out;
    },
  },
  ui_close: {
    ...UI,
    r: (r) => {
      const sr = r.sr;
      const out = buf(r, 0.5);
      mix(out, pluck(r, midiHz(81), 0.45, { t60: 0.35, bright: 0.45 }), sr, 0, 0.6);
      mix(out, pluck(r, midiHz(74), 0.45, { t60: 0.35, bright: 0.45 }), sr, 0.06, 0.6);
      mix(out, swish(r, 0.18, xp(0, 2800, 0.18, 700), 1, 0.05), sr, 0, 0.3);
      return out;
    },
  },
  ui_tab: {
    ...UI, v: 4, cap: 4, db: -14,
    r: (r) => {
      const f = r.rng.r(2000, 2200);
      const out = modal(r, 0.06, [[f, 1, 0.03], [f * 1.5, 0.3, 0.02]]);
      mix(out, click(r, 4000, 0.003), r.sr, 0, 0.4);
      return out;
    },
  },
  ui_equip: {
    ...UI, db: -9,
    r: (r) => {
      const sr = r.sr;
      const out = buf(r, 0.5);
      mix(out, thump(r, 180, 90, 0.1, 1.6), sr, 0, 0.6);
      mix(out, burst(r, 0.08, 'bp', 600, 1, 0.003), sr, 0, 0.6);
      mix(out, clang(r, 1800, 0.25, 4, 0.7), sr, 0.03, 0.25);
      mix(out, jingle(r, 2, 0.04, 3500), sr, 0.03, 0.15);
      return out;
    },
  },
  ui_error: {
    ...UI, db: -11,
    r: (r) => {
      const sr = r.sr;
      const out = buf(r, 0.4);
      for (const [t, f] of [[0, 196], [0.12, 165]] as const) {
        const x = osc(r, 0.15, 'tri', f);
        lp(x, sr, 900);
        ad(x, sr, 0.005, 0.12);
        mix(out, x, sr, t, 1);
        mix(out, burst(r, 0.04, 'bp', 400, 1, 0.002), sr, t, 0.2);
      }
      return out;
    },
  },
  ui_buy: {
    ...UI, db: -9,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const out = buf(r, 0.9);
      for (let k = 0; k < 3; k++) {
        const f = g.r(3500, 4500);
        mix(out, modal(r, 0.4, [[f, 1, 0.35], [f + 6, 0.7, 0.35], [f * 2.7, 0.3, 0.2]]), sr, k * 0.05 + g.r(0, 0.02), 0.4);
      }
      mix(out, chime(r, [86, 93], 0.08, 0.6), sr, 0.12, 0.6);
      return out;
    },
  },
  ui_confirm: {
    ...UI, db: -8,
    r: (r) => {
      const sr = r.sr;
      const out = buf(r, 0.6);
      mix(out, pluck(r, midiHz(74), 0.5, { t60: 0.45, bright: 0.6 }), sr, 0, 0.6);
      mix(out, pluck(r, midiHz(81), 0.5, { t60: 0.45, bright: 0.6 }), sr, 0.05, 0.6);
      mix(out, bell(r, midiHz(86), 0.4, 0.4), sr, 0.05, 0.12);
      return out;
    },
  },
  quest_tick: {
    ...UI, db: -9,
    r: (r) => {
      const sr = r.sr;
      const out = buf(r, 0.8);
      mix(out, bell(r, midiHz(86), 0.7, 0.6), sr, 0, 0.5);
      mix(out, pluck(r, midiHz(86), 0.5, { t60: 0.4, bright: 0.6 }), sr, 0, 0.5);
      return out;
    },
  },
  xp_tick: {
    ...UI, db: -15, v: 3, cap: 4, sp: 0.03,
    r: (r) => {
      const out = modal(r, 0.12, [[1760, 1, 0.08], [3520, 0.3, 0.05], [5280, 0.1, 0.03]]);
      mix(out, click(r, 5000, 0.002), r.sr, 0, 0.2);
      return out;
    },
  },
  heartbeat: {
    ...UI, db: -11, sp: 0.01,
    r: (r) => {
      const sr = r.sr;
      const out = buf(r, 0.7);
      const lub = thump(r, 75, 45, 0.18, 1.6, 0.03);
      lp(lub, sr, 200);
      mix(out, lub, sr, 0, 1);
      const dub = thump(r, 62, 40, 0.15, 1.6, 0.03);
      lp(dub, sr, 200);
      mix(out, dub, sr, 0.24, 0.7);
      return out;
    },
  },
  low_stamina: {
    ...UI, db: -9,
    r: (r) => {
      const sr = r.sr;
      const out = buf(r, 1.2);
      mix(out, huff(r, 0.3, 1100, 1.5), sr, 0, 0.6);
      mix(out, huff(r, 0.25, 900, 1.5), sr, 0.4, 0.5);
      const t = osc(r, 1.1, 'sin', 110);
      am(t, sr, 2.5, 0.8);
      env(t, sr, 0, 0, 0.2, 1, 1.1, 0);
      mix(out, t, sr, 0, 0.3);
      return out;
    },
  },

  // ---- activities
  horn_start: { ...BIG, db: -2, v: 2, ref: 20, max: 500, duck: 6, r: (r) => horn(r, 2.0) },
  checkpoint: {
    ...UI, db: -6,
    r: (r) => {
      const out = chime(r, [86, 93], 0.08, 0.8);
      mix(out, swish(r, 0.3, xp(0, 600, 0.3, 3000), 1, 0.2), r.sr, 0, 0.3);
      return out;
    },
  },
  finish: {
    ...UI, db: -4, duck: 6,
    r: (r) => {
      const sr = r.sr;
      const out = buf(r, 2.4);
      mix(out, thump(r, 110, 55, 0.5, 2), sr, 0, 0.6);
      mix(out, chime(r, [74, 78, 81, 86, 90, 93], 0.09, 1.2), sr, 0, 0.8);
      return reverb(out, sr, { size: 0.8, wet: 0.25, tail: 1 });
    },
  },
  countdown: {
    ...UI, db: -8, sp: 0,
    r: (r) => {
      const out = modal(r, 0.4, [[880, 1, 0.3], [1760, 0.3, 0.2], [2640, 0.12, 0.15]]);
      mix(out, click(r, 3000, 0.004), r.sr, 0, 0.2);
      return out;
    },
  },
  kokpar_grab: {
    ...HIT, db: -5, lo: false,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const out = buf(r, 0.7);
      const tug = burst(r, 0.2, 'bp', 1000, 1, 0.005);
      am(tug, sr, 30, 0.6);
      mix(out, tug, sr, 0, 0.6);
      mix(out, thump(r, 130, 60, 0.15, 2), sr, 0, 0.8);
      const gr = voice(r, 0.2, xp(0, g.r(130, 160), 0.2, 110), vowel('a', 1), { rough: 0.4, jitter: 0.03, breath: 0.4, breathF: 800 });
      env(gr, sr, 0, 0, 0.02, 1, 0.2, 0);
      mix(out, gr, sr, 0.02, 0.35);
      return out;
    },
  },
  kokpar_score: {
    ...BIG, db: -1, v: 2, duck: 6,
    r: (r) => {
      const sr = r.sr;
      const out = buf(r, 3);
      mix(out, thump(r, 95, 38, 0.6, 2.4), sr, 0, 1);
      mix(out, crackle(r, 0.3, lin(0, 3000, 0.3, 0), 1800), sr, 0, 0.5);
      mix(out, crowd(r, 2.6, 18), sr, 0.12, 0.8);
      return out;
    },
  },
  crowd_cheer: { ...BIG, db: 0, v: 2, ref: 15, max: 300, duck: 0, r: (r) => crowd(r, 3.2, 30) },
  // the second act (order 6.9a). The leopard cut: a high torn yowl that breaks into a hiss, a cat's and not a dog's
  leopard_yowl: {
    ...CREATURE, db: -4,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const d = g.r(0.45, 0.6);
      const out = buf(r, d + 0.35);
      const hi = g.r(620, 760);
      const y = voice(r, d, xp(0, hi * 0.8, d * 0.25, hi * 1.15, d, hi * 0.6), vowel('a', 1.15, 'o', d * 0.4, d), {
        rough: 0.55, jitter: 0.04, shimmer: 0.25, breath: 0.35, breathF: 2600, tilt: 3000,
      });
      env(y, sr, 0, 0, 0.015, 1, d * 0.7, 0.7, d, 0);
      mix(out, y, sr, 0, 0.9);
      mix(out, growl(r, d * 0.8, g.r(140, 170), 0.6, 1.1), sr, 0.02, 0.45);
      mix(out, burst(r, 0.3, 'hp', 3200, 0.6, 0.02), sr, d * 0.85, 0.35);
      return drive(out, 1.4);
    },
  },
  // a camel of the string: a long, wet, bubbling groan low in the throat, falling, with the lip's flutter on it
  camel_groan: {
    ...CREATURE, db: -5, ref: 12, max: 320,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const d = g.r(1.1, 1.5);
      const out = buf(r, d + 0.3);
      const f = g.r(85, 105);
      const y = voice(r, d, xp(0, f * 1.25, d * 0.3, f * 1.1, d, f * 0.8), vowel('o', 0.9, 'u', d * 0.5, d), {
        rough: 0.7, jitter: 0.05, shimmer: 0.3, breath: 0.25, breathF: 900, tilt: 1400,
      });
      am(y, sr, () => g.r(9, 14), 0.45);
      env(y, sr, 0, 0, 0.08, 1, d * 0.75, 0.8, d, 0);
      mix(out, y, sr, 0, 1);
      mix(out, growl(r, d * 0.9, f * 0.9, 0.7, 1.2), sr, 0.05, 0.4);
      return drive(out, 1.3);
    },
  },
  // a load on the string as the beast walks: its ropes and frame creaking, the bells and the pots knocking
  load_creak: {
    db: -9, sp: 0.06, v: 4, ref: 6, max: 120, prio: 0, cap: 3,
    r: (r) => {
      const g = r.rng;
      const out = creak(r, 0.5, (t) => 30 + 25 * Math.sin(t * 9 + g.next() * 3) ** 2, WOOD_RES, lin(0, 0.9, 0.5, 0.2));
      mix(out, jingle(r, g.int(3, 6), 0.25, g.r(1600, 2400)), r.sr, g.r(0.05, 0.2), 0.35);
      return out;
    },
  },
  // the third act (order 7.9a). The aimed bolt's warning: the air about to break, a dry crackle thickening over a
  // rising hum, for the second its ring fills on the ground
  bolt_warn: {
    db: -6, sp: 0.04, v: 3, ref: 10, max: 160, prio: 2, cap: 2,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const d = 1.2;
      const out = buf(r, d + 0.1);
      mix(out, crackle(r, d, lin(0, 40, d, 900), g.r(2600, 3400), 0.7, lin(0, 0.2, d, 1)), sr, 0, 0.7);
      const hum = harm(r, d, xp(0, 70, d, 150), [1, 0.5, 0.3, 0.15], 0.01);
      env(hum, sr, 0, 0, d * 0.8, 1, d, 0.6, d + 0.05, 0);
      mix(out, hum, sr, 0, 0.35);
      return out;
    },
  },
  // Saule sings a verse (chapter 11, "The Verse No One Sings"): a woman's line of six notes, low and level, the
  // last held and let go, with the room of the fire round it. No words: the verse is read in the journal
  saule_verse: {
    db: -4, sp: 0.02, v: 3, ref: 8, max: 120, prio: 3, cap: 1,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const root = g.r(290, 320);
      const steps = [0, 3, 5, 3, 7, 5].map((s, i) => (i === 5 ? s - g.int(0, 1) * 2 : s));
      const lens = [0.45, 0.35, 0.6, 0.4, 0.7, 1.5];
      const dur = lens.reduce((a, b) => a + b, 0);
      const pts: number[] = [];
      let t = 0;
      steps.forEach((s, i) => {
        const f = root * 2 ** ((s * 2) / 12 / 1.2);
        pts.push(t + 0.04, f, t + lens[i] - 0.04, f);
        t += lens[i];
      });
      const pitch = xp(...pts);
      const vib = (u: number): number => pitch(u) * (1 + 0.012 * Math.sin(u * 2 * Math.PI * 5.2) * Math.min(1, u / 0.6));
      const y = voice(r, dur, vib, vowel('a', 1.25, 'o', dur * 0.6, dur), { pure: true, breath: 0.12, breathF: 3000, jitter: 0.004 });
      env(y, sr, 0, 0, 0.08, 1, dur - 0.6, 0.8, dur, 0);
      const out = buf(r, dur + 1.2);
      mix(out, y, sr, 0, 0.9);
      return reverb(out, sr, { size: 0.6, wet: 0.25, tail: 1 });
    },
  },
} satisfies Record<SfxId, SfxDef>;

// unused-import guards for tree-shake friendly linting
void peak;
void hp1;
void fadeIn;
void gain;
