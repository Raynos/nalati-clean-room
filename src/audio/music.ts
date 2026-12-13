// Generative score: per-state composers driven by a look-ahead scheduler.
// Every note is a pre-rendered buffer (see synth/instruments.ts) played at a
// precise ctx time; phrases come from seeded motif tables so each state has an
// identity but never repeats verbatim.
import { Rng } from './synth/dsp.ts';
import type { MusicState, StingerId } from './audio.ts';

export interface MusicHost {
  ctx: BaseAudioContext;
  get(key: string): AudioBuffer | null;
  want(key: string, prio: number): void;
}

type Inst = 'dombra' | 'kobyz' | 'flute' | 'jaw' | 'fdrum' | 'dauyl' | 'brass' | 'bell' | 'hum';

const INST_GAIN: Record<Inst, number> = {
  dombra: 0.5, kobyz: 0.36, flute: 0.36, jaw: 0.22, fdrum: 0.55, dauyl: 0.7, brass: 0.3, bell: 0.22, hum: 0.16,
};
const INST_PAN: Record<Inst, number> = {
  dombra: -0.22, kobyz: 0.25, flute: 0.3, jaw: -0.1, fdrum: 0.08, dauyl: -0.05, brass: 0, bell: 0.15, hum: 0,
};

const S = {
  PENT: [0, 2, 5, 7, 10],
  MINP: [0, 3, 5, 7, 10],
  DOR: [0, 2, 3, 5, 7, 9, 10],
  AEO: [0, 2, 3, 5, 7, 8, 10],
  PHR: [0, 1, 3, 5, 7, 8, 10],
  MIX: [0, 2, 4, 5, 7, 9, 10],
  MAJ: [0, 2, 4, 5, 7, 9, 11],
} as const;

function deg(scale: readonly number[], root: number, d: number): number {
  const n = scale.length;
  const o = Math.floor(d / n);
  const i = ((d % n) + n) % n;
  return root + o * 12 + scale[i];
}

/** A motif: [scaleDegree, lengthInSteps][] (degree null = rest). */
type Motif = ReadonlyArray<readonly [number | null, number]>;

interface PhraseNote {
  step: number;
  d: number;
  len: number;
}

/** Build a phrase from motif table: A A' B A'' (cadence to 0 or 4). */
function phrase(rng: Rng, motifs: readonly Motif[], bars: number, stepsPerBar: number, cadence: number[]): PhraseNote[] {
  const A = rng.pick(motifs);
  let B = rng.pick(motifs);
  if (B === A && motifs.length > 1) B = motifs[(motifs.indexOf(A) + 1) % motifs.length];
  const plan: { m: Motif; tr: number; inv: boolean }[] = [
    { m: A, tr: 0, inv: false },
    { m: A, tr: rng.pick([1, -1, 2, 0]), inv: rng.chance(0.25) },
    { m: B, tr: rng.pick([0, 2, -2]), inv: false },
    { m: A, tr: 0, inv: false },
  ];
  const out: PhraseNote[] = [];
  for (let b = 0; b < bars; b++) {
    const p = plan[b % plan.length];
    let s = b * stepsPerBar;
    const first = p.m.find((x) => x[0] !== null)?.[0] ?? 0;
    p.m.forEach(([d, len], k) => {
      if (s >= (b + 1) * stepsPerBar) return;
      const L = Math.min(len, (b + 1) * stepsPerBar - s);
      if (d !== null) {
        let dd = p.inv ? first - (d - first) : d;
        dd += p.tr;
        const last = b === bars - 1 && k === p.m.length - 1;
        if (last) dd = rng.pick(cadence);
        out.push({ step: s, d: dd, len: L });
      }
      s += len;
    });
  }
  return out;
}

// ---------------------------------------------------------------- motif tables

const M_AIRY: Motif[] = [
  [[4, 2], [5, 2], [7, 4]],
  [[7, 3], [5, 1], [4, 4]],
  [[2, 2], [4, 2], [5, 2], [4, 2]],
  [[5, 4], [null, 2], [7, 2]],
  [[9, 2], [7, 2], [5, 4]],
];
const M_CAMP: Motif[] = [
  [[0, 1], [2, 1], [4, 2], [2, 1], [4, 1]],
  [[4, 2], [5, 1], [4, 1], [2, 2]],
  [[7, 1], [5, 1], [4, 1], [2, 1], [4, 2]],
  [[2, 1], [4, 1], [5, 2], [7, 2]],
];
const M_DUSK: Motif[] = [
  [[0, 6], [1, 2]],
  [[3, 4], [1, 4]],
  [[4, 3], [3, 1], [1, 4]],
  [[-1, 4], [0, 4]],
  [[5, 6], [4, 2]],
];
const M_NIGHT: Motif[] = [
  [[4, 4], [3, 2], [2, 2]],
  [[2, 6], [null, 2]],
  [[5, 2], [4, 2], [3, 4]],
  [[0, 4], [null, 4]],
];
const M_KUI: number[][] = [
  [4, 3, 4, 2, 3, 4],
  [5, 4, 3, 4, 2, 1],
  [7, 5, 4, 5, 4, 3],
  [2, 3, 4, 3, 2, 0],
  [4, 5, 7, 5, 4, 2],
  [3, 2, 1, 2, 0, 0],
];
const M_RIFF: number[][] = [
  [0, 0, 2, 0, 3, 0, 2, 0, 4, 0, 3, 2, 0, 0, 2, 3],
  [4, 4, 3, 4, 2, 4, 3, 2, 0, 0, 2, 0, 3, 2, 0, -1],
  [0, 2, 3, 4, 3, 2, 0, 2, 3, 4, 5, 4, 3, 2, 3, 2],
];
const M_CRY: Motif[] = [
  [[7, 8], [8, 8]],
  [[8, 6], [7, 2], [5, 8]],
  [[4, 8], [5, 4], [4, 4]],
];

// ---------------------------------------------------------------- the score of each act

/**
 * The score of an act (V2-PLAN 1: "every sound, with a score for each act"; orders 4.9b and 5.13b). The hour's states
 * and the moment's (a fight, the storm, the dark under the mounds) are the same in every act; an act gives the day's
 * tune its phrases and its motto, the gallop its cry, and the ridden horse's feet the tune they pick out of the
 * dombra (MusicDirector.hoofbeat), so the act is heard most when you ride.
 *
 *   rider    the first act, "The rider" (chapters 1 to 4): the dombra leads, quick and close to the ground, on a motto
 *            that rises a fourth and a fifth like a call to a horse, and the feet play that motto
 *   valley   the open valley (stage 5), once the first act is done: the flute leads, long notes and wide leaps, a
 *            phrase in three left silent so the steppe's own air is heard between, and the feet walk down the scale
 *
 *   signs    the second act, "The signs" (chapters 5 to 8; order 6.9a): played while one of its chapters is under
 *            way. The kobyz's cry is answered low: a motto that falls a fourth and holds, as a thing seen far off on
 *            the crags; the dombra and the flute share the day, a phrase in six left silent, and the feet go up the
 *            scale and fall back, the leopard's step
 *
 *   seals    the third act, "The seals" (chapters 9 to 12; order 7.9a): the feast, the Host, the verse and the storm.
 *            The kobyz leads by night and the flute by day on a motto that climbs a fifth and comes back by step, a
 *            verse's shape; long phrases, few silences, and the feet keep a slow even round, a song at the fire
 *
 *   gold     the last act, "The gold" (chapters 13 to 16; order 8.9a): the gold taken back, the empty meadow, the
 *            barrow and the Sleeper. Its tune is the one Saule plays at the fire (FIRE_TUNE, heard in camp in every
 *            act): its motto, its cry, and its feet, which pick it out four notes a stride. The last chase runs to it
 *            on the gallop's strum, in order (the game holds the gallop through the last ride, sunrise.ts)
 */
export type ScoreTheme = 'rider' | 'valley' | 'signs' | 'seals' | 'gold';

/**
 * The tune Saule plays at the fire (V2-PLAN, "The sound": the one the last chase runs to): sixteen notes, four a
 * bar, degrees of the scale, each bar long-short as a horse's stride: two quick, two held (1, 1, 2, 2 of 6).
 */
export const FIRE_TUNE: ReadonlyArray<readonly [number, number, number, number]> = [
  [0, 2, 4, 5],
  [4, 2, 0, 2],
  [4, 5, 7, 5],
  [4, 2, -1, 0],
];
const FIRE_LENS = [1, 1, 2, 2];

/** The fire tune laid out whole over four bars of `stepsPerBar` (a multiple of 6), as a phrase. */
export function fireTune(stepsPerBar: number): PhraseNote[] {
  const u = stepsPerBar / 6;
  const out: PhraseNote[] = [];
  FIRE_TUNE.forEach((row, b) => {
    let s = b * stepsPerBar;
    row.forEach((d, k) => {
      out.push({ step: s, d, len: FIRE_LENS[k] * u });
      s += FIRE_LENS[k] * u;
    });
  });
  return out;
}

/** The fire tune on the gallop's six steps a bar: each note for its length (1, 1, 2, 2). */
export const GALLOP_FIRE: number[][] = FIRE_TUNE.map((row) => row.flatMap((d, k) => Array<number>(FIRE_LENS[k]).fill(d)));

/** The fire tune as a motif (its notes and lengths, in sixths of a bar). */
const M_FIRE: Motif = FIRE_TUNE.flatMap((row) => row.map((d, k) => [d, FIRE_LENS[k]] as const));

export interface Theme {
  /** the act's motto: the day's phrases open on it, one in two */
  motto: Motif;
  /** the day's phrases (explore_day), degrees of its scale */
  day: Motif[];
  /** the share of the day's phrases the flute leads; the dombra has the rest */
  flute: number;
  /** a day's phrase left silent, the share (the music thins to the steppe's air) */
  rest: number;
  /** the day's phrase lengths, bars */
  bars: number[];
  /** the gallop's kobyz cry, over the strum */
  cry: Motif[];
  /** the tune the ridden horse's feet pick out: a degree for each beat of a stride, four strides to a phrase */
  kui: ReadonlyArray<readonly number[]>;
}

export const THEMES: Record<ScoreTheme, Theme> = {
  rider: {
    motto: [[0, 1], [2, 1], [3, 2], [5, 4]],
    day: [
      [[3, 1], [2, 1], [3, 2], [5, 2], [3, 2]],
      [[5, 2], [4, 1], [3, 1], [2, 4]],
      [[0, 1], [2, 1], [3, 1], [2, 1], [3, 4]],
      [[2, 2], [3, 2], [5, 2], [6, 2]],
      [[5, 1], [3, 1], [2, 2], [0, 4]],
    ],
    flute: 0.25,
    rest: 0,
    bars: [4, 4, 6],
    cry: [
      [[4, 6], [5, 2], [7, 8]],
      [[7, 4], [8, 4], [7, 4], [5, 4]],
      [[5, 8], [4, 4], [2, 4]],
    ],
    kui: [
      [0, 2, 3, 5],
      [5, 3, 2, 3],
      [0, 2, 3, 5],
      [3, 2, 0, -1],
    ],
  },
  valley: {
    motto: [[7, 4], [5, 2], [4, 2]],
    day: [
      ...M_AIRY,
      [[0, 4], [4, 4]],
      [[5, 6], [null, 2]],
      [[2, 2], [7, 6]],
    ],
    flute: 0.7,
    rest: 0.33,
    bars: [6, 8],
    cry: M_CRY,
    kui: [
      [4, 2, 1, 0],
      [2, 1, 0, -1],
      [0, 1, 2, 4],
      [2, 1, 0, 0],
    ],
  },
  signs: {
    motto: [[7, 2], [6, 1], [4, 1], [3, 4]],
    day: [
      [[3, 2], [4, 1], [3, 1], [1, 4]],
      [[0, 2], [3, 2], [4, 4]],
      [[4, 1], [6, 1], [7, 2], [6, 2], [4, 2]],
      [[3, 4], [null, 2], [1, 2]],
      [[1, 1], [0, 1], [1, 2], [3, 4]],
    ],
    flute: 0.45,
    rest: 0.17,
    bars: [4, 6],
    cry: [
      [[7, 2], [8, 2], [7, 2], [4, 6]],
      [[8, 6], [7, 2], [6, 4], [4, 4]],
      [[4, 4], [6, 4], [7, 8]],
    ],
    kui: [
      [0, 1, 3, 4],
      [3, 4, 3, 1],
      [0, 1, 3, 4],
      [3, 1, 0, -1],
    ],
  },
  seals: {
    motto: [[0, 2], [4, 2], [3, 1], [2, 1], [1, 2], [0, 4]],
    day: [
      [[4, 2], [5, 2], [4, 2], [2, 4]],
      [[2, 1], [3, 1], [4, 2], [7, 4]],
      [[7, 2], [5, 2], [4, 2], [3, 2], [2, 4]],
      [[0, 4], [2, 2], [4, 6]],
    ],
    flute: 0.6,
    rest: 0.08,
    bars: [6, 8],
    cry: [
      [[4, 4], [7, 4], [8, 8]],
      [[8, 4], [7, 2], [5, 2], [4, 8]],
      [[5, 6], [4, 2], [2, 8]],
    ],
    kui: [
      [0, 2, 4, 2],
      [0, 2, 4, 5],
      [4, 2, 0, 2],
      [1, 0, -1, 0],
    ],
  },
  gold: {
    // the fire tune's first two bars open the day, one phrase in two; the day's phrases are its bars
    motto: M_FIRE.slice(0, 8),
    day: FIRE_TUNE.map((row) => row.map((d, k) => [d, FIRE_LENS[k]] as const)),
    flute: 0.35,
    rest: 0.12,
    bars: [4, 8],
    // the kobyz cries the tune's bars, at half the dombra's pace (a bar of the gallop's twelve steps each)
    cry: FIRE_TUNE.map((row) => row.map((d, k) => [d, FIRE_LENS[k] * 2] as const)),
    kui: FIRE_TUNE,
  },
};

/**
 * A phrase of an act: with a motto, one in two opens on it whole. Its notes are folded by octaves into `lo` to `hi`
 * (degrees of a scale of `n` notes), the range the state has rendered, so a transposed or inverted motif is never a
 * silent note.
 */
export function themePhrase(
  rng: Rng, motifs: readonly Motif[], motto: Motif | null, bars: number, stepsPerBar: number, cadence: number[], lo: number, hi: number, n: number,
): PhraseNote[] {
  const notes = phrase(rng, motifs, bars, stepsPerBar, cadence);
  if (motto && rng.chance(0.5)) {
    let s = 0;
    const head: PhraseNote[] = [];
    for (const [d, len] of motto) {
      if (d !== null) head.push({ step: s, d, len });
      s += len;
    }
    const rest = notes.filter((x) => x.step >= s);
    notes.length = 0;
    notes.push(...head, ...rest);
  }
  for (const x of notes) {
    while (x.d < lo) x.d += n;
    while (x.d > hi) x.d -= n;
  }
  return notes;
}

// ---------------------------------------------------------------- sections

interface StateDef {
  root: number;
  scale: readonly number[];
  /** Tempo for an intensity; `stride` is the ridden horse's strides a second from his footfalls (0: none). */
  bpm: (I: number, stride: number) => number;
  stepsPerBeat: number;
  beatsPerBar: number;
  reverb: number;
  drones: [number, number][];
  fadeIn: number;
  step(s: Section, i: number, t: number, I: number): void;
  keys(): string[];
}

function rangeKeys(inst: string, root: number, scale: readonly number[], lo: number, hi: number, extra = ''): string[] {
  const out: string[] = [];
  for (let d = lo; d <= hi; d++) out.push(`m:${inst}:${deg(scale, root, d)}:${extra || 0}`);
  return out;
}

export class Section {
  state: MusicState;
  def: StateDef;
  host: MusicHost;
  dir: MusicDirector;
  bus: GainNode;
  rng: Rng;
  step = 0;
  nextT: number;
  stopT = Infinity;
  deadT = Infinity;
  droneSrc: AudioBufferSourceNode[] = [];
  dronesStarted = false;
  mem: Record<string, unknown> = {};
  phraseQ: PhraseNote[] = [];
  phraseInst: Inst = 'flute';
  phraseStart = 0;
  constructor(dir: MusicDirector, state: MusicState, def: StateDef, startT: number, seed: number) {
    this.dir = dir;
    this.host = dir.host;
    this.state = state;
    this.def = def;
    this.rng = new Rng(seed);
    this.nextT = startT;
    const ctx = this.host.ctx;
    this.bus = ctx.createGain();
    this.bus.gain.value = 0;
    this.bus.connect(dir.out);
    const send = ctx.createGain();
    send.gain.value = def.reverb;
    this.bus.connect(send);
    send.connect(dir.send);
    const now = ctx.currentTime;
    this.bus.gain.setValueAtTime(0, now);
    this.bus.gain.linearRampToValueAtTime(0.001, Math.max(now, startT - 0.15));
    this.bus.gain.linearRampToValueAtTime(1, startT + def.fadeIn);
  }
  stepDur(): number {
    return 60 / this.def.bpm(this.dir.intensity, this.dir.strideRate) / this.def.stepsPerBeat;
  }
  get stepsPerBar(): number {
    return this.def.stepsPerBeat * this.def.beatsPerBar;
  }
  nextBeat(after: number): number {
    let t = this.nextT;
    let s = this.step;
    const sd = this.stepDur();
    while (t < after || s % this.def.stepsPerBeat !== 0) {
      t += sd;
      s++;
      if (s - this.step > 64) break;
    }
    return t;
  }
  release(at: number, fade: number): void {
    const now = this.host.ctx.currentTime;
    this.stopT = at;
    const g = this.bus.gain;
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(g.value, Math.max(now, at - fade * 0.3));
    g.linearRampToValueAtTime(0, at + fade);
    this.deadT = at + fade + 0.3;
    for (const d of this.droneSrc) {
      try {
        d.stop(this.deadT);
      } catch {
        /* already stopped */
      }
    }
  }
  /** Schedule a note. While a ridden horse is playing the dombra's part (MusicDirector.hoofbeat), the state's own is held. */
  n(inst: Inst, a: number, t: number, vel = 1, o: { b?: number; dur?: number; pan?: number; rate?: number } = {}): void {
    if (inst === 'dombra' && this.dir.ridden(this.state)) return;
    this.dir.note(this.bus, inst, a, t, vel, o);
  }
  /**
   * The gallop's beat is a stride: pull the grid toward the stride's first footfall, a third of the way each stride,
   * so the strum falls on the hoof and a footfall a frame late does not make the tune lurch.
   */
  lock(now: number): void {
    const sd = this.stepDur();
    const spb = this.def.stepsPerBeat;
    const beat = sd * spb;
    let t = this.nextT;
    for (let s = this.step; s % spb !== 0; s++) t += sd;
    let err = t - now;
    if (err > beat / 2) err -= beat;
    this.nextT = Math.max(now, this.nextT - err * 0.34);
  }
  /** Degree → midi in this state's scale. */
  d(d: number, root = this.def.root): number {
    return deg(this.def.scale, root, d);
  }
  /** Run the current melodic phrase; regenerates when exhausted. */
  melody(
    i: number,
    t: number,
    sd: number,
    gen: () => { notes: PhraseNote[]; inst: Inst; bars: number; root?: number },
    vel = 0.8,
  ): void {
    const spb = this.stepsPerBar;
    const bars = this.mem.phraseBars as number | undefined;
    if (bars === undefined || i >= this.phraseStart + bars * spb) {
      if (i % spb !== 0) return;
      const p = gen();
      this.phraseQ = p.notes.slice();
      this.phraseInst = p.inst;
      this.phraseStart = i;
      this.mem.phraseBars = p.bars;
      this.mem.phraseRoot = p.root ?? this.def.root;
    }
    const rel = i - this.phraseStart;
    while (this.phraseQ.length && this.phraseQ[0].step <= rel) {
      const pn = this.phraseQ.shift()!;
      if (pn.step < rel) continue;
      const m = this.d(pn.d, this.mem.phraseRoot as number);
      const dur = pn.len * sd;
      const human = this.rng.r(0, 0.012);
      this.n(this.phraseInst, m, t + human, vel * this.rng.r(0.85, 1), { dur: this.phraseInst === 'dombra' ? undefined : dur + 0.15 });
    }
  }
}

function strum(s: Section, t: number, hi: number, lo: number, vel: number, down = true): void {
  const gap = 0.012 + 0.01 * s.rng.next();
  const v = vel > 0.6 ? 1 : 0;
  // the next stroke re-strikes (and so damps) both strings: ring ~3 steps
  const dur = Math.min(1.6, s.stepDur() * 3);
  if (down) {
    s.n('dombra', lo, t, vel * 0.8, { b: v, dur });
    s.n('dombra', hi, t + gap, vel, { b: v, dur });
  } else {
    s.n('dombra', hi, t, vel * 0.8, { b: v, dur });
    s.n('dombra', lo, t + gap * 0.7, vel * 0.6, { b: v, dur });
  }
}

const DEFS: Record<Exclude<MusicState, 'none'>, StateDef> = {
  title: {
    root: 62, scale: S.PENT, bpm: () => 60, stepsPerBeat: 2, beatsPerBar: 4, reverb: 0.4, drones: [[38, 0.5]], fadeIn: 2.5,
    keys: () => [...rangeKeys('flute', 62, S.PENT, 0, 9), ...rangeKeys('dombra', 62, S.PENT, -2, 9), 'm:dombra:50:0', 'm:dombra:57:0', 'm:drone:38:0'],
    step(s, i, t, I) {
      const spb = s.stepsPerBar;
      const bar = Math.floor(i / spb);
      if (i % spb === 0 && bar % 4 === 0) strum(s, t, 57, 50, 0.5);
      s.melody(i, t, s.stepDur(), () => {
        const flute = Math.floor(i / spb / 4) % 2 === 0;
        return { notes: phrase(s.rng, M_AIRY, 4, spb, [0, 4]), inst: flute ? 'flute' : 'dombra', bars: s.rng.chance(0.3) ? 6 : 4 };
      }, 0.7);
      if (I > 0.6 && i % spb === 0) s.n('fdrum', 0, t, 0.3);
    },
  },
  explore_day: {
    root: 62, scale: S.PENT, bpm: () => 72, stepsPerBeat: 2, beatsPerBar: 4, reverb: 0.3, drones: [[38, 0.4]], fadeIn: 2,
    keys: () => [...rangeKeys('flute', 62, S.PENT, 0, 9), ...rangeKeys('dombra', 62, S.PENT, -3, 9), ...rangeKeys('dombra', 62, S.PENT, -3, 9, '1'), 'm:drone:38:0', 'm:fdrum:0:0', 'm:fdrum:1:0'],
    step(s, i, t, I) {
      const spb = s.stepsPerBar;
      const bar = Math.floor(i / spb);
      const k = i % spb;
      if (k === 0 && bar % 2 === 0) strum(s, t, 57, 50, 0.55);
      if (k === 4 && bar % 2 === 1 && s.rng.chance(0.5)) strum(s, t, 57, 50, 0.35, false);
      // the act's day (THEMES): its phrases, its motto, its lead, and the phrases it leaves silent
      s.melody(i, t, s.stepDur(), () => {
        const th = THEMES[s.dir.theme];
        const flute = s.rng.chance(th.flute);
        const bars = s.rng.pick(th.bars);
        const notes = s.rng.chance(th.rest) ? [] : themePhrase(s.rng, th.day, th.motto, 4, spb, [0, 4, 2], 0, 9, 5);
        return { notes, inst: flute ? 'flute' : 'dombra', bars };
      }, 0.75);
      if (I > 0.5) {
        if (k === 0) s.n('fdrum', 0, t, 0.35 * I);
        if (k === 4) s.n('fdrum', 1, t, 0.2 * I);
      }
    },
  },
  camp: {
    root: 62, scale: S.MIX, bpm: () => 92, stepsPerBeat: 2, beatsPerBar: 3, reverb: 0.22, drones: [], fadeIn: 2,
    keys: () => [...rangeKeys('dombra', 62, S.MIX, -7, 9), ...rangeKeys('dombra', 62, S.MIX, -7, 9, '1'), ...rangeKeys('flute', 62, S.MIX, 0, 9), 'm:fdrum:0:0', 'm:fdrum:2:0'],
    step(s, i, t, I) {
      const spb = s.stepsPerBar;
      const k = i % spb;
      const bar = Math.floor(i / spb);
      const chord = [0, 0, 3, 4, 0, 0, 3, 0][bar % 8];
      const lo = s.d(chord - 7);
      const hi = s.d(chord - 3);
      if (k === 0) strum(s, t, hi, lo, 0.7);
      else if (k === 2 || k === 4) strum(s, t, hi, lo, 0.4, false);
      else if (s.rng.chance(0.3)) strum(s, t, hi, lo, 0.25, false);
      s.melody(i, t, s.stepDur(), () => {
        // Saule's tune at the fire (FIRE_TUNE), on her dombra, one phrase in two; the last chase runs to it
        if (s.rng.chance(0.5)) return { notes: fireTune(spb), inst: 'dombra', bars: 4 };
        const flute = bar % 16 >= 8 && s.rng.chance(0.6);
        return { notes: phrase(s.rng, M_CAMP, 4, spb, [0, 4]), inst: flute ? 'flute' : 'dombra', bars: 4 };
      }, 0.85);
      if (k === 0) s.n('fdrum', 0, t, 0.3 + 0.2 * I);
      if (k === 3 && I > 0.3) s.n('fdrum', 2, t, 0.3);
    },
  },
  explore_dusk: {
    root: 62, scale: S.PHR, bpm: () => 56, stepsPerBeat: 2, beatsPerBar: 4, reverb: 0.4, drones: [[38, 0.55]], fadeIn: 2.5,
    keys: () => [...rangeKeys('kobyz', 62, S.PHR, -3, 6), 'm:dombra:50:0', 'm:dombra:51:0', 'm:dombra:45:0', 'm:dauyl:0:0', 'm:drone:38:0'],
    step(s, i, t, I) {
      const spb = s.stepsPerBar;
      const k = i % spb;
      const bar = Math.floor(i / spb);
      s.melody(i, t, s.stepDur(), () => ({
        notes: s.rng.chance(0.25) ? [] : phrase(s.rng, M_DUSK, 4, spb, [0, -1]),
        inst: 'kobyz',
        bars: s.rng.pick([4, 6]),
      }), 0.75);
      if (k === 0 && s.rng.chance(0.5)) s.n('dombra', s.rng.pick([50, 50, 51, 45]), t, 0.45);
      if (k === 0 && bar % 4 === 3) s.n('dauyl', 0, t, 0.3 + 0.2 * I);
    },
  },
  explore_night: {
    root: 57, scale: S.MINP, bpm: () => 50, stepsPerBeat: 2, beatsPerBar: 4, reverb: 0.6, drones: [[33, 0.45]], fadeIn: 3,
    keys: () => [...rangeKeys('flute', 69, S.MINP, -2, 7), 'm:hum:45:0', 'm:bell:81:0', 'm:bell:88:0', 'm:drone:33:0'],
    step(s, i, t, I) {
      const spb = s.stepsPerBar;
      const k = i % spb;
      const bar = Math.floor(i / spb);
      s.melody(i, t, s.stepDur(), () => ({
        notes: s.rng.chance(0.4) ? [] : phrase(s.rng, M_NIGHT, 4, spb, [0, 2]),
        inst: 'flute',
        bars: 4,
        root: 69,
      }), 0.6);
      if (k === 0 && bar % 4 === 0) s.n('hum', 45, t, 0.6);
      if (k === 6 && s.rng.chance(0.12 + 0.2 * I)) s.n('bell', s.rng.pick([81, 88]), t, 0.25);
    },
  },
  gallop: {
    // a beat a stride: the three steps of a beat fall as the canter's three footfalls do. Under a horse the beat is
    // his (canter 1.75 strides a second, gallop 2.3: 105 to 138 a minute); with no horse to hear, V1's tempo
    root: 62, scale: S.DOR, bpm: (I, stride) => (stride > 0 ? 60 * Math.min(2.6, Math.max(1.6, stride)) : 112 + 44 * I), stepsPerBeat: 3, beatsPerBar: 2, reverb: 0.15, drones: [[38, 0.35]], fadeIn: 1.2,
    keys: () => [...rangeKeys('dombra', 62, S.DOR, -1, 11), ...rangeKeys('dombra', 62, S.DOR, -1, 11, '1'), 'm:dombra:50:1', 'm:dombra:57:1', 'm:dombra:50:0', 'm:dombra:57:0',
      ...rangeKeys('kobyz', 62, S.DOR, 2, 9), 'm:fdrum:0:0', 'm:fdrum:1:0', 'm:fdrum:2:0', 'm:dauyl:0:0', 'm:dauyl:1:0', 'm:drone:38:0'],
    step(s, i, t, I) {
      const k = i % 6;
      const bar = Math.floor(i / 6);
      if (bar % 8 === 0 && k === 0) {
        s.mem.kui = [s.rng.pick(M_KUI), s.rng.pick(M_KUI), s.rng.pick(M_KUI), s.rng.pick(M_KUI)];
        s.mem.tr = s.rng.pick([0, 0, 1, -1]);
      }
      // the last act's gallop is the fire tune, in order and as it is (order 8.9a: the last chase runs to it), its
      // bars' two quick notes and two held on the strum's six steps
      const fire = s.dir.theme === 'gold';
      const kui = fire ? GALLOP_FIRE : (s.mem.kui as number[][] | undefined) ?? [M_KUI[0], M_KUI[1], M_KUI[0], M_KUI[3]];
      const tr = fire ? 0 : (s.mem.tr as number) ?? 0;
      const row = kui[bar % 4];
      const fill = !fire && bar % 8 === 7 && k >= 3;
      const mel = s.d(row[k] + tr + (fill ? 1 : 0));
      const open = k < 3 ? 50 : 57;
      const accent = k === 0 || k === 3;
      strum(s, t, mel, open, accent ? 0.9 : 0.45 + 0.1 * I, accent || k % 2 === 0);
      if (fill && I > 0.4) s.n('dombra', s.d(row[k] + tr + 2), t + s.stepDur() / 2, 0.5, { b: 1 });
      if (I > 0.15) {
        if (k === 0) s.n('fdrum', 0, t, 0.6 + 0.3 * I);
        if (k === 3 && I > 0.45) s.n('fdrum', 0, t, 0.5);
        if (k === 3 && I <= 0.45) s.n('fdrum', 1, t, 0.4);
        if ((k === 2 || k === 5) && I > 0.45) s.n('fdrum', 1, t, 0.45);
        if ((k === 1 || k === 4) && I > 0.65) s.n('fdrum', 2, t, 0.35);
      }
      if (I > 0.7 && k === 0 && bar % 2 === 0) s.n('dauyl', bar % 4 === 0 ? 0 : 1, t, 0.7);
      if (I > 0.45) {
        s.melody(i, t, s.stepDur(), () => ({ notes: themePhrase(s.rng, THEMES[s.dir.theme].cry, null, 4, 12, [4, 7], 2, 9, 7), inst: 'kobyz', bars: 8 }), 0.7);
      }
    },
  },
  combat: {
    root: 57, scale: S.AEO, bpm: (I) => 128 + 14 * I, stepsPerBeat: 4, beatsPerBar: 4, reverb: 0.15, drones: [[33, 0.4]], fadeIn: 0.4,
    keys: () => [...rangeKeys('dombra', 57, S.AEO, -1, 7), ...rangeKeys('dombra', 57, S.AEO, -1, 7, '1'), 'm:dombra:45:1', 'm:dombra:52:1', ...rangeKeys('kobyz', 69, S.AEO, -2, 7),
      'm:fdrum:0:0', 'm:fdrum:1:0', 'm:fdrum:2:0', 'm:dauyl:0:0', 'm:dauyl:1:0', 'm:drone:33:0'],
    step(s, i, t, I) {
      const k = i % 16;
      const bar = Math.floor(i / 16);
      if (k === 0 && bar % 4 === 0) s.mem.riff = s.rng.pick(M_RIFF);
      const riff = (s.mem.riff as number[] | undefined) ?? M_RIFF[0];
      const accent = k === 0 || k === 3 || k === 6 || k === 8 || k === 11 || k === 14;
      if (accent || k % 2 === 0 || I > 0.6) {
        const mel = s.d(riff[k] + (bar % 4 === 3 && k >= 8 ? 2 : 0));
        strum(s, t, mel, k < 8 ? 45 : 52, accent ? 0.9 : 0.4, accent || k % 2 === 0);
      }
      if (k === 0 || k === 6 || k === 8 || (k === 14 && I > 0.4)) s.n('fdrum', 0, t, accent ? 0.85 : 0.6);
      if (k === 4 || k === 12) s.n('fdrum', 1, t, 0.75);
      if (I > 0.5 && k % 2 === 1) s.n('fdrum', 2, t, 0.25 + 0.2 * I);
      if (k === 0 && (bar % 2 === 0 || I > 0.6)) s.n('dauyl', 0, t, 0.8);
      if (k === 8 && I > 0.8) s.n('dauyl', 1, t, 0.6);
      if (I > 0.5) s.melody(i, t, s.stepDur(), () => ({ notes: phrase(s.rng, M_CRY, 4, 16, [0, 4]), inst: 'kobyz', bars: 4, root: 69 }), 0.7);
    },
  },
  boss: {
    root: 62, scale: S.PHR, bpm: (I) => 112 + 10 * I, stepsPerBeat: 4, beatsPerBar: 4, reverb: 0.22, drones: [[38, 0.5]], fadeIn: 0.4,
    keys: () => [...rangeKeys('dombra', 50, S.PHR, 0, 4, '1'), ...rangeKeys('kobyz', 62, S.PHR, 3, 9), 'm:brass:38:0', 'm:brass:34:0', 'm:brass:39:0', 'm:brass:45:0',
      'm:fdrum:0:0', 'm:fdrum:1:0', 'm:fdrum:2:0', 'm:dauyl:0:0', 'm:dauyl:1:0', 'm:drone:38:0'],
    step(s, i, t, I) {
      const k = i % 16;
      const bar = Math.floor(i / 16);
      if (k === 0 || k === 8) s.n('dauyl', k === 0 ? 0 : 1, t, 0.9);
      if ([0, 3, 6, 10, 12].includes(k)) s.n('fdrum', 0, t, 0.8);
      if (k === 4 || k === 12) s.n('fdrum', 1, t, 0.8);
      if (k % 2 === 1 && (I > 0.3 || k % 4 === 3)) s.n('fdrum', 2, t, 0.3 + 0.2 * I);
      if (k % 2 === 0) {
        const line = [0, 0, 1, 0, 2, 0, 1, 0];
        s.n('dombra', deg(S.PHR, 50, line[(k / 2) % 8] + (bar % 4 === 3 ? 1 : 0)), t, k % 4 === 0 ? 0.9 : 0.55, { b: 1 });
      }
      if (k === 0 && bar % 2 === 0) {
        const roots = [38, 34, 39, 38];
        const r = roots[(bar / 2) % 4];
        s.n('brass', r, t, 0.8);
        s.n('brass', r + 7, t + 0.02, 0.55);
      }
      s.melody(i, t, s.stepDur(), () => ({ notes: phrase(s.rng, M_CRY, 4, 16, [7, 8]), inst: 'kobyz', bars: 4 }), 0.85);
    },
  },
  storm: {
    root: 62, scale: S.PHR, bpm: () => 76, stepsPerBeat: 2, beatsPerBar: 4, reverb: 0.35, drones: [[38, 0.5], [39, 0.25]], fadeIn: 2,
    keys: () => [...rangeKeys('kobyz', 62, S.PHR, 4, 9), 'm:kobyz:68:0', 'm:fdrum:0:0', 'm:dauyl:0:0', 'm:dauyl:1:0', 'm:drone:38:0', 'm:drone:39:0'],
    step(s, i, t, I) {
      const k = i % 8;
      const bar = Math.floor(i / 8);
      if (k === 0) s.n('dauyl', 0, t, 0.85);
      if (k === 0 || k === 1) s.n('fdrum', 0, t, k === 0 ? 0.6 : 0.4);
      if (bar % 4 === 3 && k >= 4) s.n('dauyl', 1, t, 0.3 + 0.15 * (k - 4));
      if (I > 0.5 && k === 4) s.n('fdrum', 0, t, 0.45);
      if (I > 0.35 && k === 0 && bar % 2 === 0 && s.rng.chance(0.7)) {
        const m = s.rng.pick([74, 75, 68, 72]);
        s.n('kobyz', m, t, 0.6, { dur: s.stepDur() * 7 });
      }
    },
  },
  dungeon: {
    root: 57, scale: S.PHR, bpm: () => 66, stepsPerBeat: 2, beatsPerBar: 4, reverb: 0.55, drones: [[33, 0.55]], fadeIn: 2.5,
    keys: () => ['m:jaw:45:0', 'm:jaw:45:1', 'm:jaw:45:2', 'm:jaw:45:3', 'm:fdrum:0:0', 'm:dauyl:0:0', 'm:kobyz:57:0', 'm:kobyz:58:0', 'm:kobyz:52:0', 'm:drone:33:0'],
    step(s, i, t, I) {
      const k = i % 8;
      const bar = Math.floor(i / 8);
      if (k === 0 && bar % 4 === 0) s.mem.jaw = [s.rng.next(), s.rng.next(), s.rng.next(), s.rng.next(), s.rng.next(), s.rng.next(), s.rng.next(), s.rng.next()];
      const pat = (s.mem.jaw as number[] | undefined) ?? [1, 0, 0.6, 0, 1, 0.5, 0, 0.3];
      if (pat[k] > 0.45 - 0.2 * I) s.n('jaw', 45, t, k === 0 ? 0.9 : 0.55, { b: Math.floor(pat[k] * 4) });
      if (k === 0 && bar % 2 === 0) s.n('fdrum', 0, t, 0.45);
      if (k === 0 && bar % 8 === 4) s.n('dauyl', 0, t, 0.5);
      if (k === 4 && bar % 4 === 2 && I > 0.25) s.n('kobyz', s.rng.pick([57, 58, 52]), t, 0.45, { dur: s.stepDur() * 10 });
    },
  },
  victory: {
    root: 62, scale: S.MAJ, bpm: () => 96, stepsPerBeat: 2, beatsPerBar: 4, reverb: 0.3, drones: [], fadeIn: 0.5,
    keys: () => [...rangeKeys('dombra', 62, S.MAJ, -7, 9), ...rangeKeys('dombra', 62, S.MAJ, -7, 9, '1'), ...rangeKeys('flute', 62, S.MAJ, -3, 9), 'm:dauyl:0:0', 'm:dauyl:1:0', 'm:fdrum:0:0'],
    step(s, i, t, I) {
      const spb = 8;
      const k = i % spb;
      const bar = Math.floor(i / spb);
      const sd = s.stepDur();
      if (bar < 4) {
        const mel: [number, number][][] = [
          [[69, 2], [71, 2], [73, 2], [74, 2]],
          [[76, 3], [74, 1], [73, 2], [69, 2]],
          [[71, 2], [67, 2], [69, 2], [66, 2]],
          [[74, 8]],
        ];
        let st = 0;
        for (const [m, len] of mel[bar]) {
          if (st === k) s.n('flute', m, t, 0.9, { dur: len * sd + 0.2 });
          st += len;
        }
        if (k % 2 === 0) strum(s, t, bar === 2 ? 67 : 69, bar === 2 ? 55 : 50, k === 0 ? 0.9 : 0.5);
        if (k === 0) s.n('dauyl', bar === 3 ? 0 : 1, t, 0.8);
        return;
      }
      const chord = [0, 3, 4, 0][bar % 4];
      if (k % 2 === 0) strum(s, t, s.d(chord - 3), s.d(chord - 7), k === 0 ? 0.65 : 0.35, k % 4 === 0);
      s.melody(i, t, sd, () => ({ notes: phrase(s.rng, M_CAMP, 4, spb, [0, 4]), inst: s.rng.chance(0.5) ? 'flute' : 'dombra', bars: 4 }), 0.75);
      if (k === 0) s.n('fdrum', 0, t, 0.3 + 0.2 * I);
    },
  },
};

// ---------------------------------------------------------------- stingers

type StEv = [Inst, number, number, number, number?]; // inst, midi/kind, time, vel, dur
const STINGERS: Record<StingerId, () => StEv[]> = {
  quest_start: () => [['dauyl', 0, 0, 0.8], ['dombra', 50, 0, 0.8], ['dombra', 57, 0.015, 0.9], ['dombra', 62, 0.18, 0.8], ['dombra', 64, 0.27, 0.7], ['dombra', 67, 0.36, 0.8], ['dombra', 69, 0.45, 0.9], ['fdrum', 0, 0.45, 0.7], ['flute', 74, 0.6, 0.7, 1.2]],
  quest_done: () => [['dombra', 62, 0, 0.8], ['dombra', 66, 0.1, 0.8], ['dombra', 69, 0.2, 0.8], ['dombra', 74, 0.3, 0.9], ['flute', 74, 0.42, 0.8, 0.5], ['flute', 81, 0.9, 0.8, 1.4], ['bell', 86, 0.42, 0.6], ['dauyl', 1, 0.42, 0.5]],
  level_up: () => [['dauyl', 1, 0, 0.9], ['dombra', 62, 0, 0.9], ['dombra', 69, 0.012, 0.9], ['dombra', 62, 0.14, 0.7], ['dombra', 69, 0.152, 0.7], ['dombra', 66, 0.28, 0.9], ['dombra', 74, 0.292, 0.9],
    ['bell', 86, 0.42, 0.7], ['bell', 90, 0.5, 0.6], ['bell', 93, 0.58, 0.6], ['bell', 98, 0.66, 0.6], ['flute', 81, 0.42, 0.8, 1.6], ['dauyl', 0, 0.42, 0.8]],
  discover: () => [['hum', 50, 0, 0.8], ['dombra', 50, 0, 0.5], ['flute', 69, 0.1, 0.7, 0.45], ['flute', 74, 0.5, 0.75, 0.45], ['flute', 76, 0.9, 0.8, 0.4], ['flute', 81, 1.25, 0.85, 1.8], ['bell', 81, 1.25, 0.5]],
  boss_intro: () => [['dauyl', 0, 0, 1], ['brass', 38, 0, 0.9], ['brass', 45, 0.02, 0.6], ['dauyl', 0, 0.7, 0.9], ['dauyl', 0, 1.25, 0.9],
    ...[0, 1, 2, 3, 4, 5, 6].map((k): StEv => ['dauyl', 1, 1.6 + k * 0.09, 0.4 + k * 0.08]), ['kobyz', 74, 1.0, 0.9, 1.0], ['kobyz', 75, 1.9, 1, 1.4], ['dauyl', 0, 2.25, 1]],
  death: () => [['dauyl', 0, 0, 0.6], ['hum', 38, 0, 0.9], ['kobyz', 62, 0.05, 0.8, 0.8], ['kobyz', 60, 0.85, 0.75, 0.8], ['kobyz', 58, 1.65, 0.7, 0.8], ['kobyz', 57, 2.45, 0.7, 1.6]],
  victory: () => [['dauyl', 0, 0, 1], ['dombra', 50, 0, 0.9], ['dombra', 57, 0.012, 0.9], ['dombra', 62, 0.025, 0.9], ['flute', 74, 0, 0.8, 0.25], ['flute', 76, 0.25, 0.8, 0.25],
    ['flute', 78, 0.5, 0.85, 0.25], ['flute', 81, 0.75, 0.9, 0.3], ['dauyl', 1, 0.75, 0.8], ['flute', 86, 1.05, 0.95, 1.6], ['dombra', 62, 1.05, 0.9], ['dombra', 66, 1.062, 0.9], ['dombra', 69, 1.074, 0.9], ['bell', 86, 1.05, 0.6], ['bell', 93, 1.2, 0.5], ['dauyl', 0, 1.05, 1]],
  medal: () => [['bell', 86, 0, 0.7], ['bell', 93, 0.12, 0.6], ['bell', 98, 0.24, 0.6], ['dombra', 74, 0, 0.7], ['dombra', 81, 0.12, 0.7], ['dombra', 86, 0.24, 0.8], ['dauyl', 1, 0, 0.6]],
  dusk: () => [['hum', 50, 0, 0.7], ['kobyz', 69, 0.05, 0.7, 0.75], ['kobyz', 65, 0.8, 0.65, 0.75], ['kobyz', 62, 1.55, 0.65, 1.6], ['dauyl', 0, 1.55, 0.4]],
  dawn: () => [['flute', 74, 0, 0.7, 0.5], ['flute', 76, 0.45, 0.75, 0.45], ['flute', 81, 0.9, 0.8, 1.6], ['dombra', 62, 0.9, 0.5], ['dombra', 69, 1.0, 0.5], ['dombra', 74, 1.1, 0.5], ['bell', 86, 0.9, 0.4]],
};

function stingerKeys(ev: StEv[]): string[] {
  return ev.map(([inst, a]) => noteKey(inst, a, inst === 'dombra' ? 1 : 0));
}

function noteKey(inst: Inst, a: number, b: number): string {
  return `m:${inst}:${a}:${b}`;
}

// ---------------------------------------------------------------- the horse plays the dombra

/**
 * The states whose dombra the ridden horse plays from his footfalls (P8: sparse at a walk, full at a gallop). The
 * gallop's own tune already runs at his stride, and is held to his feet instead (Section.lock); a fight, a boss, the
 * storm, the dark under the mounds, the title and the win keep their own.
 */
const RIDE_STATES: ReadonlySet<MusicState> = new Set<MusicState>(['explore_day', 'explore_dusk', 'explore_night', 'camp']);
/** how long after his last footfall the dombra stays his, s (a walk's stride is 1.05 s) */
const RIDE_HOLD = 1.6;
/** the open strings, D3 and A3: every state has them warm (the title's and the day's keys) */
const OPEN_LO = 50;
const OPEN_HI = 57;
/** a beat's weight at each gait: walk, trot, canter, gallop (beat 0 is the stride's first foot) */
const RIDE_VEL: ReadonlyArray<readonly number[]> = [
  [0.42, 0, 0.26, 0],
  [0.5, 0.36],
  [0.7, 0.42, 0.5],
  [0.85, 0.48, 0.55, 0.6],
];

// ---------------------------------------------------------------- director

interface MVoice {
  src: AudioBufferSourceNode;
  g: GainNode;
  end: number;
}

export class MusicDirector {
  host: MusicHost;
  out: AudioNode;
  send: AudioNode;
  stingerOut: AudioNode;
  state: MusicState = 'none';
  cur: Section | null = null;
  old: Section[] = [];
  intensity = 0.5;
  targetIntensity = 0.5;
  /** The ridden horse's strides a second, eased; 0 when there is none (setStride). */
  strideRate = 0;
  targetStrideRate = 0;
  /** until when, on the context clock, the dombra is the ridden horse's (hoofbeat) */
  rideUntil = 0;
  /** strides counted, for the phrase his feet pick out */
  rideStride = 0;
  /** the dombra notes each footfall played: [context time, midi, gait, beat] (the last 64, for tests and tools) */
  readonly rideLog: Array<[number, number, number, number]> = [];
  /** The act whose score plays (THEMES): the game sets it from the chapters done (valley-sound.ts scoreTheme). */
  theme: ScoreTheme = 'rider';
  voices: MVoice[] = [];
  seed = (Math.random() * 1e9) | 0;
  maxVoices = 26;
  onDuck: (db: number, hold: number) => void = () => {};
  constructor(host: MusicHost, out: AudioNode, send: AudioNode, stingerOut: AudioNode) {
    this.host = host;
    this.out = out;
    this.send = send;
    this.stingerOut = stingerOut;
  }

  prewarm(state: MusicState, prio: number): void {
    if (state === 'none') return;
    for (const k of DEFS[state].keys()) this.host.want(k, prio);
  }

  prewarmStingers(prio: number): void {
    for (const id of Object.keys(STINGERS) as StingerId[]) for (const k of stingerKeys(STINGERS[id]())) this.host.want(k, prio);
  }

  /** True while the ridden horse is playing the dombra's part in this state. */
  ridden(state: MusicState): boolean {
    return RIDE_STATES.has(state) && this.host.ctx.currentTime < this.rideUntil;
  }

  /**
   * A beat of the ridden horse's feet (AudioEngine.hoofbeat): gait 1 walk .. 4 gallop, beat its count in the stride.
   * In a state the horse plays, the dombra's note is struck now, on the footfall: one a stride at the walk, then two,
   * three and four, from the open strings and the state's own scale. Only notes already rendered are played, so his
   * part costs no buffer the score did not have. At the gallop the tune's own grid is pulled to his first foot.
   */
  hoofbeat(gait: number, beat: number): void {
    const s = this.cur;
    if (!s || gait < 1 || gait > 4) return;
    const now = this.host.ctx.currentTime;
    if (s.state === 'gallop') {
      if (beat === 0) s.lock(now);
      return;
    }
    if (!RIDE_STATES.has(s.state)) return;
    this.rideUntil = now + RIDE_HOLD;
    if (beat === 0) this.rideStride++;
    const vels = RIDE_VEL[gait - 1];
    const vel = vels[beat] ?? 0;
    if (vel <= 0) return;
    const b = vel > 0.6 ? 1 : 0;
    const play = (midi: number, v: number, at: number): void => {
      const key = noteKey('dombra', midi, b);
      const alt = noteKey('dombra', midi, 1 - b);
      if (!this.host.get(key) && !this.host.get(alt)) return;
      this.note(s.bus, 'dombra', midi, at, v, { b, dur: 1.2 });
      this.rideLog.push([at, midi, gait, beat]);
      if (this.rideLog.length > 64) this.rideLog.shift();
    };
    // the tune his feet pick out is the act's (Theme.kui): four strides make a phrase. The walk plays the stride's
    // first beat only, the trot two, the canter three, the gallop four
    const kui = THEMES[this.theme].kui;
    const row = kui[this.rideStride % kui.length];
    if (beat === 0) {
      play(OPEN_LO, vel * 0.8, now);
      // from the canter up the first beat is a strum: the low string, then the tune's note over it
      if (gait >= 3) play(s.d(row[0]), vel, now + 0.014);
      else if (gait === 1 && this.rideStride % 2 === 0) play(OPEN_HI, vel * 0.7, now + 0.02);
    } else {
      play(s.d(row[beat % row.length]), vel, now);
    }
  }

  /** The ridden horse's strides a second, from his footfalls; 0 when no horse is ridden. */
  setStride(rate: number): void {
    this.targetStrideRate = Number.isFinite(rate) && rate > 0 ? rate : 0;
  }

  /** The act whose score plays: its day and its cry are heard from the next phrase, its feet from the next stride. */
  setTheme(theme: ScoreTheme): void {
    if (theme in THEMES) this.theme = theme;
  }

  setState(state: MusicState, intensity?: number): void {
    if (intensity !== undefined && Number.isFinite(intensity)) this.targetIntensity = Math.max(0, Math.min(1, intensity));
    if (state === this.state) return;
    this.state = state;
    const now = this.host.ctx.currentTime;
    let ts = now + 0.08;
    if (this.cur) {
      const nb = this.cur.nextBeat(now + 0.08);
      if (nb - now < 0.9) ts = nb;
      const fade = state === 'none' ? 2.5 : state === 'combat' || state === 'boss' ? 1.0 : 2.0;
      this.cur.release(ts, fade);
      this.old.push(this.cur);
      this.cur = null;
    }
    if (state === 'none') return;
    const def = DEFS[state];
    this.prewarm(state, 6);
    this.seed = (this.seed * 1103515245 + 12345) >>> 0;
    this.cur = new Section(this, state, def, ts, this.seed);
  }

  stinger(id: StingerId): void {
    const make = STINGERS[id];
    if (!make) return;
    const ev = make();
    const t0 = this.host.ctx.currentTime + 0.04;
    let end = 0;
    for (const [inst, a, t, vel, dur] of ev) {
      this.note(this.stingerOut, inst, a, t0 + t, vel, { b: inst === 'dombra' ? 1 : 0, dur, stinger: true });
      end = Math.max(end, t + (dur ?? 0.8));
    }
    this.onDuck(9, end + 0.3);
  }

  note(
    bus: AudioNode,
    inst: Inst,
    a: number,
    t: number,
    vel: number,
    o: { b?: number; dur?: number; pan?: number; rate?: number; stinger?: boolean } = {},
  ): void {
    const ctx = this.host.ctx;
    const b = o.b ?? 0;
    const key = noteKey(inst, a, b);
    let buf = this.host.get(key);
    if (!buf && inst === 'dombra') buf = this.host.get(noteKey(inst, a, 1 - b));
    if (!buf) {
      this.host.want(key, o.stinger ? 9 : 5);
      // offline the asset is rendered on the spot, so it may be there now
      buf = this.host.get(key);
      if (!buf) return;
    }
    if (this.voices.length >= this.maxVoices) {
      const v = this.voices.shift()!;
      const now = ctx.currentTime;
      v.g.gain.cancelScheduledValues(now);
      v.g.gain.setTargetAtTime(0, now, 0.02);
      try {
        v.src.stop(now + 0.1);
      } catch {
        /* noop */
      }
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    if (o.rate) src.playbackRate.value = o.rate;
    const g = ctx.createGain();
    const level = INST_GAIN[inst] * vel;
    g.gain.value = level;
    let end = t + buf.duration / (o.rate || 1);
    if (o.dur !== undefined && o.dur < buf.duration - 0.2) {
      const rel = Math.max(t + 0.05, t + o.dur - 0.12);
      g.gain.setValueAtTime(level, rel);
      g.gain.setTargetAtTime(0, rel, 0.09);
      end = rel + 0.6;
    }
    const p = ctx.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, (o.pan ?? INST_PAN[inst]) + (Math.random() - 0.5) * 0.1));
    src.connect(g);
    g.connect(p);
    p.connect(bus);
    src.start(Math.max(t, ctx.currentTime));
    src.stop(end + 0.05);
    const v: MVoice = { src, g, end };
    this.voices.push(v);
    src.onended = () => {
      src.disconnect();
      g.disconnect();
      p.disconnect();
      const i = this.voices.indexOf(v);
      if (i >= 0) this.voices.splice(i, 1);
    };
  }

  private startDrones(s: Section): void {
    if (s.dronesStarted || s.def.drones.length === 0) {
      s.dronesStarted = true;
      return;
    }
    const bufs = s.def.drones.map(([m]) => this.host.get(`m:drone:${m}:0`));
    if (bufs.some((b) => !b)) {
      for (const [m] of s.def.drones) this.host.want(`m:drone:${m}:0`, 6);
      return;
    }
    const ctx = this.host.ctx;
    const t = Math.max(ctx.currentTime, s.nextT - 0.05);
    s.def.drones.forEach(([, gain], k) => {
      const src = ctx.createBufferSource();
      src.buffer = bufs[k]!;
      src.loop = true;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(gain * 0.5, t + 3);
      src.connect(g);
      g.connect(s.bus);
      src.start(t, Math.random() * (bufs[k]!.duration - 1));
      src.onended = () => {
        src.disconnect();
        g.disconnect();
      };
      s.droneSrc.push(src);
    });
    s.dronesStarted = true;
  }

  update(dt: number): void {
    const ctx = this.host.ctx;
    const now = ctx.currentTime;
    this.intensity += (this.targetIntensity - this.intensity) * (1 - Math.exp(-dt / 0.8));
    // the beat follows the horse over about a stride, so a footfall a frame late does not make the tune lurch
    if (this.targetStrideRate <= 0) this.strideRate = 0;
    else if (this.strideRate <= 0) this.strideRate = this.targetStrideRate;
    else this.strideRate += (this.targetStrideRate - this.strideRate) * (1 - Math.exp(-dt / 0.5));
    const horizon = now + 0.15;
    const s = this.cur;
    if (s) {
      if (!s.dronesStarted) this.startDrones(s);
      if (s.nextT < now - 0.25) {
        // stalled (tab hidden / long frame): jump forward instead of flooding
        const sd = s.stepDur();
        const skip = Math.ceil((now - s.nextT) / sd);
        s.step += skip;
        s.nextT += skip * sd;
      }
      let guard = 0;
      while (s.nextT < horizon && guard++ < 32) {
        s.def.step(s, s.step, s.nextT, this.intensity);
        s.step++;
        s.nextT += s.stepDur();
      }
    }
    for (let i = this.old.length - 1; i >= 0; i--) {
      const o = this.old[i];
      let guard = 0;
      while (o.nextT < Math.min(horizon, o.stopT) && guard++ < 32) {
        o.def.step(o, o.step, o.nextT, this.intensity);
        o.step++;
        o.nextT += o.stepDur();
      }
      if (now > o.deadT) {
        o.bus.disconnect();
        this.old.splice(i, 1);
      }
    }
  }
}

export const MUSIC_STATES: MusicState[] = ['none', 'title', 'camp', 'explore_day', 'explore_dusk', 'explore_night', 'gallop', 'combat', 'boss', 'storm', 'dungeon', 'victory'];
/** Every playable state, from the composers themselves (the listening page lists these). */
export const MUSIC_STATE_IDS = Object.keys(DEFS) as Exclude<MusicState, 'none'>[];
export const STINGER_IDS = Object.keys(STINGERS) as StingerId[];
/** The note buffers a state renders before it plays (tests read these: an act's notes are all among them). */
export function stateKeys(state: Exclude<MusicState, 'none'>): string[] {
  return DEFS[state].keys();
}
/** A state's root and scale, for tests. */
export function stateScale(state: Exclude<MusicState, 'none'>): { root: number; scale: readonly number[] } {
  return { root: DEFS[state].root, scale: DEFS[state].scale };
}
/** A degree of a scale as midi (tests read notes as the composers do). */
export { deg as scaleDegree };
