// Seamless loop beds. Live modulation (gusts, intensity) is done by the engine
// with filter/gain automation; these buffers are the raw material.
import type { LoopId } from '../audio.ts';
import { am, bp, bq, brown, buf, dust, env, harm, hp, lin, loopify, lp, mix, mul, osc, pink, reverb, wander, white, xp, echo, ad } from './dsp.ts';
import type { R } from './dsp.ts';
import { bubbles, creak, debris, rumble, thump, burst, voice, vowel, WOOD_RES, type Vowel } from './kit.ts';

export interface LoopDef {
  len: number;
  bus: 'amb' | 'sfx';
  /** live filter on the loop */
  filter: 'lowpass' | 'bandpass' | 'highpass';
  /** filter frequency from (vol, pitch) */
  f: (vol: number, pitch: number) => number;
  q: number;
  /** playbackRate from pitch */
  rate: (pitch: number) => number;
  /** gain curve on vol */
  db: number;
  /** live modulation flavour */
  mod?: 'gust' | 'flicker' | 'surge';
  r: (r: R) => Float32Array;
}

const XF = 0.5;

function windBed(r: R, len: number): Float32Array {
  const sr = r.sr;
  const x = pink(r, len + XF);
  lp(x, sr, 1600);
  hp(x, sr, 60);
  const w = wander(r, len + XF, 0.6);
  mul(x, sr, (t) => 0.55 + 0.45 * w[Math.min(w.length - 1, Math.floor(t * sr))]);
  // whistly resonance that drifts
  const s = white(r, len + XF);
  const fw = wander(r, len + XF, 0.4);
  bq(s, sr, 'bp', (t) => 500 + 600 * fw[Math.min(fw.length - 1, Math.floor(t * sr))], 6);
  mix(x, s, sr, 0, 0.35);
  return loopify(x, sr, XF);
}

function hooves(r: R, len: number, rate: number): Float32Array {
  const sr = r.sr;
  const g = r.rng;
  const out = buf(r, len + XF);
  const step = 1 / rate;
  for (let t = 0; t < len + XF - 0.2; t += step * g.r(0.3, 1.7)) {
    const th = thump(r, g.r(80, 130), g.r(38, 55), g.r(0.1, 0.18), 2, 0.02);
    mix(out, th, sr, t, g.r(0.3, 1));
    if (g.chance(0.5)) {
      const k = burst(r, 0.05, 'bp', g.r(180, 400), 2, 0.001);
      mix(out, k, sr, t, g.r(0.5, 1.2));
    }
    if (g.chance(0.25)) {
      const c = burst(r, 0.03, 'hp', 1500, 0.7, 0.0005);
      mix(out, c, sr, t, g.r(0.05, 0.2));
    }
  }
  const ru = rumble(r, len + XF, 110, 5);
  mix(out, ru, sr, 0, 1.2);
  const dustN = pink(r, len + XF);
  bp(dustN, sr, 900, 0.5);
  mix(out, dustN, sr, 0, 0.15);
  return loopify(out, sr, XF);
}

function birdPhrase(r: R): Float32Array {
  const sr = r.sr;
  const g = r.rng;
  const notes = g.int(4, 12);
  const out = buf(r, notes * 0.11 + 0.2);
  const base = g.r(2600, 4600);
  let t = 0;
  for (let k = 0; k < notes; k++) {
    const d = g.r(0.03, 0.09);
    const f0 = base * g.r(0.8, 1.3);
    const f1 = f0 * g.r(0.7, 1.4);
    const x = harm(r, d, xp(0, f0, d, f1), [1, 0.08], 0);
    env(x, sr, 0, 0, d * 0.2, 1, d, 0);
    mix(out, x, sr, t, g.r(0.5, 1));
    t += d + g.r(0.01, 0.05);
  }
  return out;
}

export const LOOPS = {
  wind: {
    len: 9, bus: 'amb', filter: 'lowpass', q: 0.5, db: -7, mod: 'gust',
    f: (v, p) => 500 + 1600 * Math.min(1, v) + 900 * p,
    rate: () => 1,
    r: (r) => windBed(r, 9),
  },
  wind_high: {
    len: 8, bus: 'amb', filter: 'bandpass', q: 0.7, db: -7, mod: 'gust',
    f: (v, p) => 1100 + 700 * p,
    rate: (p) => 0.9 + 0.2 * p,
    r: (r) => {
      const sr = r.sr;
      const L = 8 + XF;
      const x = white(r, L);
      const out = buf(r, L);
      for (const base of [880, 1320, 1980, 2700]) {
        const c = x.slice();
        const fw = wander(r, L, 0.5);
        bq(c, sr, 'bp', (t) => base * (0.85 + 0.3 * fw[Math.min(fw.length - 1, Math.floor(t * sr))]), 30);
        const aw = wander(r, L, 0.35);
        mul(c, sr, (t) => aw[Math.min(aw.length - 1, Math.floor(t * sr))] ** 2);
        mix(out, c, sr, 0, 4);
      }
      const air = pink(r, L);
      hp(air, sr, 800);
      mix(out, air, sr, 0, 0.25);
      return loopify(out, sr, XF);
    },
  },
  grass_rustle: {
    len: 5, bus: 'sfx', filter: 'highpass', q: 0.5, db: -12,
    f: (v) => 900 - 500 * Math.min(1, v),
    rate: (p) => 0.85 + 0.3 * p,
    r: (r) => {
      const sr = r.sr;
      const L = 5 + XF;
      const c = dust(r, L, 900, 1);
      bp(c, sr, 3800, 0.6);
      const s = pink(r, L);
      bp(s, sr, 2200, 0.7);
      const w = wander(r, L, 7, 1);
      mul(s, sr, (t) => 0.3 + 0.7 * w[Math.min(w.length - 1, Math.floor(t * sr))]);
      mix(c, s, sr, 0, 0.8);
      return loopify(c, sr, XF);
    },
  },
  river: {
    len: 9, bus: 'amb', filter: 'lowpass', q: 0.5, db: -3,
    f: (v) => 2500 + 4000 * Math.min(1, v),
    rate: () => 1,
    r: (r) => {
      const sr = r.sr;
      const L = 9 + XF;
      const out = bubbles(r, L, 160, 250, 1400, 0.5).subarray(0, Math.ceil(L * sr));
      const body = pink(r, L);
      lp(body, sr, 900);
      mix(out, body, sr, 0, 0.6);
      const hiss = white(r, L);
      bp(hiss, sr, 3000, 0.5);
      const w = wander(r, L, 2);
      mul(hiss, sr, (t) => 0.5 + 0.5 * w[Math.min(w.length - 1, Math.floor(t * sr))]);
      mix(out, hiss, sr, 0, 0.12);
      const rr = rumble(r, L, 120, 0);
      mix(out, rr, sr, 0, 0.5);
      return loopify(Float32Array.from(out), sr, XF);
    },
  },
  stream: {
    len: 8, bus: 'amb', filter: 'lowpass', q: 0.5, db: -13,
    f: (v) => 3500 + 4000 * Math.min(1, v),
    rate: () => 1,
    r: (r) => {
      const sr = r.sr;
      const L = 8 + XF;
      const out = bubbles(r, L, 70, 600, 2600, 0.6).subarray(0, Math.ceil(L * sr));
      const hiss = white(r, L);
      bp(hiss, sr, 2500, 0.7);
      mix(out, hiss, sr, 0, 0.06);
      return loopify(Float32Array.from(out), sr, XF);
    },
  },
  waterfall: {
    len: 7, bus: 'amb', filter: 'lowpass', q: 0.5, db: -10,
    f: (v) => 2000 + 6000 * Math.min(1, v),
    rate: () => 1,
    r: (r) => {
      const sr = r.sr;
      const L = 7 + XF;
      const out = pink(r, L);
      lp(out, sr, 4000);
      const lo = rumble(r, L, 160, 3);
      mix(out, lo, sr, 0, 1.2);
      const w = white(r, L);
      hp(w, sr, 2500);
      mix(out, w, sr, 0, 0.12);
      return loopify(out, sr, XF);
    },
  },
  rain: {
    len: 8, bus: 'amb', filter: 'lowpass', q: 0.5, db: -11,
    f: (v) => 3000 + 6000 * Math.min(1, v),
    rate: () => 1,
    r: (r) => {
      const sr = r.sr;
      const L = 8 + XF;
      const drops = dust(r, L, 700, 1);
      hp(drops, sr, 1800);
      lp(drops, sr, 7000);
      const bed = pink(r, L);
      hp(bed, sr, 600);
      lp(bed, sr, 6000);
      mix(drops, bed, sr, 0, 0.6);
      const big = debris(r, L, 25, 1200, 3000, [0.01, 0.03]);
      mix(drops, big, sr, 0, 0.5);
      return loopify(drops, sr, XF);
    },
  },
  storm_rumble: {
    len: 11, bus: 'amb', filter: 'lowpass', q: 0.6, db: -11,
    f: (v) => 150 + 350 * Math.min(1, v),
    rate: () => 1,
    mod: 'surge',
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const L = 11 + XF;
      const out = rumble(r, L, 160, 2);
      for (let k = 0; k < 3; k++) {
        const len = g.r(2, 3.5);
        const ru = rumble(r, len, xp(0, 300, len, 90), 6);
        env(ru, sr, 0, 0, 0.6, 1, len, 0);
        mix(out, ru, sr, g.r(0.5, L - len - 0.5), 1.2);
      }
      return loopify(out, sr, XF);
    },
  },
  fire: {
    len: 6, bus: 'amb', filter: 'lowpass', q: 0.5, db: -12, mod: 'flicker',
    f: (v) => 3000 + 5000 * Math.min(1, v),
    rate: () => 1,
    r: (r) => {
      const sr = r.sr;
      const L = 6 + XF;
      const roar = brown(r, L);
      lp(roar, sr, 350);
      const w = wander(r, L, 6, 1);
      mul(roar, sr, (t) => 0.5 + 0.5 * w[Math.min(w.length - 1, Math.floor(t * sr))]);
      const small = dust(r, L, 120, 1);
      hp(small, sr, 2500);
      const pops = dust(r, L, 6, 1, { width: 3 });
      bp(pops, sr, 1200, 0.8);
      mix(roar, small, sr, 0, 0.35);
      mix(roar, pops, sr, 0, 1.4);
      const hiss = white(r, L);
      bp(hiss, sr, 5000, 0.6);
      mix(roar, hiss, sr, 0, 0.02);
      return loopify(roar, sr, XF);
    },
  },
  cave_drone: {
    len: 12, bus: 'amb', filter: 'lowpass', q: 0.5, db: -12,
    f: (v) => 800 + 1500 * Math.min(1, v),
    rate: () => 1,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const L = 12 + XF;
      const out = harm(r, L, 55, [1, 0.3, 0.15], 0);
      const b2 = harm(r, L, 55.25, [0.8, 0, 0.2], 0);
      mix(out, b2, sr, 0, 1);
      const b3 = osc(r, L, 'sin', 82.6);
      mix(out, b3, sr, 0, 0.3);
      const air = brown(r, L);
      lp(air, sr, 400);
      mix(out, air, sr, 0, 0.6);
      const w = wander(r, L, 0.3);
      mul(out, sr, (t) => 0.6 + 0.4 * w[Math.min(w.length - 1, Math.floor(t * sr))]);
      gain2(out, 0.4);
      for (let k = 0; k < 8; k++) {
        const f = g.r(900, 2200);
        const d = osc(r, 0.06, 'sin', xp(0, f, 0.06, f * 1.6));
        ad(d, sr, 0.001, 0.05);
        const e = echo(d, sr, g.r(0.18, 0.3), 0.45, 2000, 1.2, 0.6);
        mix(out, e, sr, g.r(0, L - 1.5), g.r(0.15, 0.35));
      }
      return loopify(out, sr, XF);
    },
  },
  crickets_night: {
    len: 12, bus: 'amb', filter: 'lowpass', q: 0.5, db: -10,
    f: () => 9000,
    rate: () => 1,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const L = 12 + XF;
      const out = buf(r, L);
      for (let c = 0; c < 5; c++) {
        const f = g.r(3800, 5200);
        const chirpRate = g.r(1.4, 2.6);
        const pulses = g.int(2, 4);
        const a = g.r(0.2, 1) * (c < 2 ? 1 : 0.4);
        const gap = g.chance(0.5);
        for (let t = g.r(0, 1); t < L - 0.2; t += 1 / chirpRate) {
          if (gap && Math.sin(t * 0.7 + c) > 0.6) continue;
          for (let p = 0; p < pulses; p++) {
            const x = osc(r, 0.018, 'sin', f);
            env(x, sr, 0, 0, 0.004, 1, 0.014, 0.6, 0.018, 0);
            mix(out, x, sr, t + p * 0.03, a);
          }
        }
      }
      const air = pink(r, L);
      lp(air, sr, 500);
      mix(out, air, sr, 0, 0.1);
      return loopify(out, sr, XF);
    },
  },
  // Heron Marsh (order 5.13b): a chorus of frogs, each a croak of a few pulses at its own pitch and pace, over the
  // hiss of the reeds. game.ts brings it up at dusk and night and keeps a little of it by day (valley-sound.ts)
  marsh: {
    len: 14, bus: 'amb', filter: 'lowpass', q: 0.5, db: -10,
    f: (v) => 2500 + 3500 * Math.min(1, v),
    rate: () => 1,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const L = 14 + XF;
      const out = buf(r, L);
      for (let frog = 0; frog < 7; frog++) {
        const f = g.r(380, 900);
        const pulses = g.int(3, 7);
        const pace = g.r(0.9, 2.6);
        const a = g.r(0.25, 1) * (frog < 3 ? 1 : 0.45);
        for (let t = g.r(0, 2); t < L - 1; t += pace * g.r(0.8, 1.3)) {
          for (let p = 0; p < pulses; p++) {
            const d = 0.035;
            const x = harm(r, d, xp(0, f * 1.08, d, f * 0.92), [1, 0.5, 0.3, 0.15], 0.01);
            env(x, sr, 0, 0, 0.004, 1, d * 0.6, 0.5, d, 0);
            mix(out, x, sr, t + p * 0.05, a);
          }
        }
      }
      // the reeds in the air that moves over them
      const reed = pink(r, L);
      bp(reed, sr, 2600, 0.5);
      const w = wander(r, L, 0.3);
      mul(reed, sr, (t) => 0.4 + 0.6 * w[Math.min(w.length - 1, Math.floor(t * sr))] ** 2);
      mix(out, reed, sr, 0, 0.35);
      return loopify(out, sr, XF);
    },
  },
  // the meadow at noon (order 5.13b): grasshoppers in the warm grass, each a dry rasp in bursts, far and near
  meadow_insects: {
    len: 12, bus: 'amb', filter: 'lowpass', q: 0.5, db: -12,
    f: () => 11000,
    rate: () => 1,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const L = 12 + XF;
      const out = buf(r, L);
      for (let k = 0; k < 9; k++) {
        const f = g.r(6000, 9500);
        const a = g.r(0.15, 1) * (k < 3 ? 1 : 0.35);
        for (let t = g.r(0, 3); t < L - 2; t += g.r(1.5, 4)) {
          const d = g.r(0.4, 1.5);
          const x = white(r, d);
          bp(x, sr, f, 3);
          am(x, sr, g.r(28, 60), 0.9);
          env(x, sr, 0, 0, 0.05, 1, d * 0.8, 0.8, d, 0);
          mix(out, x, sr, t, a);
        }
      }
      return loopify(out, sr, XF);
    },
  },
  birds_day: {
    len: 14, bus: 'amb', filter: 'lowpass', q: 0.5, db: 0,
    f: () => 9000,
    rate: () => 1,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const L = 14 + XF;
      const out = buf(r, L);
      // skylark: long high warble far above
      for (let t = 0.2; t < L - 1.5; t += g.r(0.8, 2.2)) {
        const p = birdPhrase(r);
        mix(out, p, sr, t, g.r(0.15, 0.5));
      }
      // occasional nearer chirps
      for (let k = 0; k < 6; k++) {
        const f = g.r(3000, 5000);
        for (let j = 0; j < g.int(2, 4); j++) {
          const x = harm(r, 0.06, xp(0, f, 0.06, f * 0.7), [1, 0.1], 0);
          env(x, sr, 0, 0, 0.005, 1, 0.06, 0);
          mix(out, x, sr, g.r(0, L - 1) + j * 0.1, 0.6);
        }
      }
      lp(out, sr, 8000);
      return loopify(out, sr, XF);
    },
  },
  // the camp at its work (order 4.9b), heard from among the yurts: voices across the camp too far to make out, a
  // churn's plunge, an axe on wood, a ewe. game.ts sets its level by the hour (opening-sound.ts CAMP_BY_HOUR)
  camp_life: {
    len: 16, bus: 'amb', filter: 'lowpass', q: 0.5, db: -9,
    f: (v) => 1800 + 2400 * Math.min(1, v),
    rate: () => 1,
    r: (r) => {
      const sr = r.sr;
      const g = r.rng;
      const L = 16 + XF;
      const out = buf(r, L);
      const vs: Vowel[] = ['a', 'e', 'o', 'u', 'i'];
      // talk: phrases of three to nine syllables from four people, with the pauses of people working
      for (let who = 0; who < 4; who++) {
        const f = who < 2 ? g.r(105, 140) : g.r(190, 240);
        let t = g.r(0, 3);
        while (t < L - 2) {
          const n = g.int(3, 9);
          for (let k = 0; k < n && t < L - 1; k++) {
            const d = g.r(0.08, 0.2);
            const lift = k === n - 1 ? 0.85 : g.r(0.95, 1.12);
            const y = voice(r, d, xp(0, f * lift, d, f * lift * g.r(0.9, 1.05)), vowel(g.pick(vs), g.r(0.95, 1.1)), {
              jitter: 0.02, shimmer: 0.12, rough: 0.15, breath: 0.3, breathF: 1200, tilt: 1500,
            });
            env(y, sr, 0, 0, d * 0.25, 1, d * 0.7, 0.6, d, 0);
            mix(out, y, sr, t, g.r(0.25, 0.5));
            t += d + g.r(0.02, 0.09);
          }
          t += g.r(1.2, 4.5);
        }
      }
      // the churn's plunger, a slow beat for a while
      const c0 = g.r(1, 6);
      for (let k = 0; k < 10; k++) mix(out, thump(r, g.r(180, 220), 90, 0.08, 1.4, 0.01), sr, c0 + k * 0.62, 0.35);
      // an axe on a log, now and then
      for (let k = 0; k < 3; k++) {
        const t = g.r(0.5, L - 1);
        mix(out, creak(r, 0.12, 2, WOOD_RES, 0.4), sr, t, 0.5);
        mix(out, thump(r, 140, 70, 0.06, 2, 0.006), sr, t, 0.6);
      }
      // it is all across the camp, not at the ear
      lp(out, sr, 3200);
      return loopify(reverb(out, sr, { size: 0.7, wet: 0.3, tail: 1.2 }).slice(0, out.length), sr, XF);
    },
  },
  stampede: {
    len: 6, bus: 'sfx', filter: 'lowpass', q: 0.6, db: -5,
    f: (v) => 350 + 6000 * Math.pow(Math.min(1, v), 1.5),
    rate: (p) => 0.9 + 0.2 * p,
    mod: 'surge',
    r: (r) => hooves(r, 6, 90),
  },
  // the wild herd at a run (order 7.9a), by how many run and how near: the same thunder of hooves, fewer of them
  herd_run: {
    len: 6, bus: 'sfx', filter: 'lowpass', q: 0.6, db: -6,
    f: (v) => 300 + 5000 * Math.pow(Math.min(1, v), 1.5),
    rate: (p) => 0.9 + 0.2 * p,
    mod: 'surge',
    r: (r) => hooves(r, 6, 60),
  },
  gallop_wind: {
    len: 5, bus: 'sfx', filter: 'bandpass', q: 0.5, db: -12,
    f: (v, p) => 500 + 1500 * Math.min(1, v) + 600 * p,
    rate: () => 1,
    mod: 'gust',
    r: (r) => {
      const sr = r.sr;
      const L = 5 + XF;
      const x = pink(r, L);
      hp(x, sr, 200);
      const w = wander(r, L, 8, 1);
      mul(x, sr, (t) => 0.6 + 0.4 * w[Math.min(w.length - 1, Math.floor(t * sr))]);
      am(x, sr, 11, 0.15);
      return loopify(x, sr, XF);
    },
  },
  bow_tension: {
    len: 3, bus: 'sfx', filter: 'bandpass', q: 0.6, db: -16,
    f: (_v, p) => 900 + 1200 * p,
    rate: (p) => 0.85 + 0.35 * p,
    r: (r) => {
      const sr = r.sr;
      const L = 3 + 0.3;
      const c = creak(r, L, 9, WOOD_RES, 1);
      const hum = harm(r, L, 880, [1, 0.3], 0.003);
      mix(c, hum, sr, 0, 0.03);
      return loopify(c, sr, 0.3);
    },
  },
  heartbeat_low: {
    len: 2, bus: 'sfx', filter: 'lowpass', q: 0.5, db: -13,
    f: () => 300,
    rate: (p) => p || 1,
    r: (r) => {
      const sr = r.sr;
      const out = buf(r, 2);
      for (const t of [0, 1]) {
        mix(out, thump(r, 72, 42, 0.2, 1.5, 0.03), sr, t, 1);
        mix(out, thump(r, 60, 38, 0.17, 1.5, 0.03), sr, t + 0.26, 0.65);
      }
      lp(out, sr, 250);
      return out;
    },
  },
} satisfies Record<LoopId, LoopDef>;

function gain2(x: Float32Array, k: number): void {
  for (let i = 0; i < x.length; i++) x[i] *= k;
}

void lin;
