// The listening page (order 1.10): every sound in the game, by name, grouped
// by kind, each played by the game's own engine. The lists come from the audio
// code (SFX, LOOPS, the composers, STINGERS), so a new sound shows up here by
// itself. "Check every sound" plays each entry in turn and listens at that
// entry's own node; tools/gate/listen.mjs presses it and reads the report.
import { createAudio, audioDebug, SFX_IDS, LOOP_IDS, MUSIC_STATE_IDS, STINGER_IDS } from './audio.ts';
import type { SfxId, LoopId, MusicState, StingerId } from './audio.ts';
import { GAIT_TABLE, footfall } from '../actors/gait.ts';
import { GAIT_HOOF, HOOF_SOUND, type Ground } from '../play/corner-sound.ts';
import { renderRide, soundCost } from './ride.ts';

type Kind = 'sfx' | 'gait' | 'loop' | 'music' | 'stinger';

/** Each gait on each ground the corner has (order 2.11): two strides of that gait's footfalls, as the game plays them. */
const GAITS = ['walk', 'trot', 'canter', 'gallop'] as const;
const GROUNDS: Ground[] = ['grass', 'gravel', 'road', 'water', 'wood'];
const GAIT_IDS = GAITS.flatMap((g) => GROUNDS.map((ground) => `${g} on ${ground}`));

interface Entry {
  kind: Kind;
  id: string;
  el: HTMLButtonElement;
  note: HTMLElement;
}

export interface ListenResult {
  kind: Kind;
  id: string;
  heard: boolean;
  /** highest sample at the entry's own node, dBFS, up to when it was first
   *  heard (the check stops listening there, so this is not its loudness) */
  peakDb: number;
  /** loudest 1024-sample RMS at the entry's own node over the same span, dBFS */
  rmsDb: number;
  /** from the start of the entry until it was first heard */
  ms: number;
  why?: string;
}

export interface ListenReport {
  ok: boolean;
  floorDb: number;
  counts: Record<Kind, { entries: number; heard: number }>;
  silent: string[];
  /** highest sample at the game's output during the check */
  outputPeakDb: number;
  ms: number;
  results: ListenResult[];
}

const KINDS: { kind: Kind; title: string; how: string; ids: readonly string[] }[] = [
  { kind: 'sfx', title: 'Sound effects', how: 'tap to play', ids: SFX_IDS },
  { kind: 'gait', title: 'Hooves: each gait on each ground', how: 'tap to hear two strides', ids: GAIT_IDS },
  { kind: 'loop', title: 'Ambient loops', how: 'tap to start, tap again to stop', ids: LOOP_IDS },
  { kind: 'music', title: 'Music states', how: 'tap to start, tap again to stop', ids: MUSIC_STATE_IDS },
  { kind: 'stinger', title: 'Stingers', how: 'tap to play', ids: STINGER_IDS },
];

/** Not silent: a peak above -60 dBFS at the entry's own node. */
const FLOOR = 0.001;

const audio = createAudio();
const dbg = audioDebug(audio);
const $ = (id: string) => document.getElementById(id) as HTMLElement;
const status = (s: string) => {
  $('status').textContent = s;
};
const db = (x: number) => (x > 0 ? Math.round(20 * Math.log10(x) * 10) / 10 : -200);
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

const loopsOn = new Set<LoopId>();
let music: MusicState = 'none';
let checking = false;
const entries: Entry[] = [];
const entryOf = (kind: Kind, id: string) => entries.find((e) => e.kind === kind && e.id === id)!;

// ------------------------------------------------------------ the page

/**
 * Two strides of a gait on a ground: each foot at its phase in the stride (7.1's table, the right lead), at the
 * stride rate, each hoof shaped by the gait as the game shapes it (src/play/corner-sound.ts Hoofbeats).
 */
function stride(id: string): SfxId {
  const [gait, , ground] = id.split(' ');
  const g = GAITS.indexOf(gait as (typeof GAITS)[number]) + 1;
  const row = GAIT_TABLE[g - 1];
  const sound = HOOF_SOUND[ground as Ground];
  const shape = GAIT_HOOF[g];
  for (let k = 0; k < 2; k++) {
    for (let f = 0; f < 4; f++) {
      const at = (footfall(g, 1, 1, f) + k) / row.rate;
      audio.play(sound, { delay: at, vol: shape.vol * (f >= 2 ? shape.hind : 1), pitch: shape.pitch });
    }
  }
  return sound;
}

function play(kind: Kind, id: string): void {
  audio.unlock();
  if (kind === 'sfx') audio.play(id as SfxId);
  else if (kind === 'gait') stride(id);
  else if (kind === 'stinger') audio.stinger(id as StingerId);
  else if (kind === 'loop') setLoop(id as LoopId, !loopsOn.has(id as LoopId));
  else setMusic(music === id ? 'none' : (id as MusicState));
}

function setLoop(id: LoopId, on: boolean): void {
  if (on) loopsOn.add(id);
  else loopsOn.delete(id);
  entryOf('loop', id).el.classList.toggle('on', on);
}

function setMusic(s: MusicState): void {
  music = s;
  audio.setMusic(s, 0.5);
  for (const e of entries) if (e.kind === 'music') e.el.classList.toggle('on', e.id === s);
}

function stopAll(): void {
  for (const id of [...loopsOn]) setLoop(id, false);
  setMusic('none');
}

for (const k of KINDS) {
  const h = document.createElement('h2');
  h.textContent = `${k.title} (${k.ids.length})`;
  const how = document.createElement('small');
  how.textContent = k.how;
  h.appendChild(how);
  const grid = document.createElement('div');
  grid.className = 'grid';
  grid.dataset.kind = k.kind;
  for (const id of k.ids) {
    const el = document.createElement('button');
    el.className = 'entry';
    el.dataset.kind = k.kind;
    el.dataset.id = id;
    const name = document.createElement('span');
    name.textContent = id;
    const note = document.createElement('em');
    el.append(name, note);
    el.addEventListener('click', () => {
      if (!checking) play(k.kind, id);
    });
    grid.appendChild(el);
    entries.push({ kind: k.kind, id, el, note });
  }
  $('kinds').append(h, grid);
}

$('stop').addEventListener('click', () => {
  audio.unlock();
  stopAll();
});
$('check').addEventListener('click', () => {
  audio.unlock();
  if (checking) return;
  report = checkAll().catch((e) => {
    status('check failed: ' + String(e));
    throw e;
  });
});

// the engine is driven every frame, as the game drives it
const out = dbg?.tap();
const obuf = new Float32Array(out?.fftSize ?? 0);
let last = performance.now();
let lastTick = 0;
function tick(): void {
  const now = performance.now();
  const dt = (now - last) / 1000;
  last = now;
  lastTick = now;
  for (const id of LOOP_IDS) audio.loop(id, loopsOn.has(id) ? 1 : 0);
  audio.update(dt);
  if (out) {
    out.getFloatTimeDomainData(obuf);
    let p = 0;
    for (const v of obuf) p = Math.max(p, Math.abs(v));
    ($('meter').firstElementChild as HTMLElement).style.width = `${Math.min(100, p * 100)}%`;
  }
}
function raf(): void {
  tick();
  requestAnimationFrame(raf);
}
requestAnimationFrame(raf);
setInterval(() => {
  if (performance.now() - lastTick > 80) tick();
}, 40);

// ------------------------------------------------------------ the check

/** An analyser on one node: its last 32768 samples, read without gaps when polled often. */
function listenAt(node: AudioNode): { read(): { peak: number; rms: number }; done(): void } {
  const ctx = dbg!.ctx;
  const a = ctx.createAnalyser();
  a.fftSize = 32768;
  node.connect(a);
  const buf = new Float32Array(a.fftSize);
  return {
    read() {
      a.getFloatTimeDomainData(buf);
      let peak = 0;
      let rms = 0;
      for (let i = 0; i < buf.length; i += 1024) {
        let s = 0;
        for (let j = i; j < i + 1024; j++) {
          const v = buf[j];
          s += v * v;
          if (v > peak) peak = v;
          else if (-v > peak) peak = -v;
        }
        rms = Math.max(rms, Math.sqrt(s / 1024));
      }
      return { peak, rms };
    },
    done() {
      try {
        node.disconnect(a);
      } catch {
        /* gone */
      }
    },
  };
}

async function until(fn: () => boolean, ms: number): Promise<boolean> {
  const t0 = performance.now();
  while (!fn()) {
    if (performance.now() - t0 > ms) return false;
    await sleep(25);
  }
  return true;
}

/** Listen at node until it is above the floor, or capMs. */
async function hear(kind: Kind, id: string, node: AudioNode | null, t0: number, capMs: number, why = 'no output node'): Promise<ListenResult> {
  if (!node) return { kind, id, heard: false, peakDb: -200, rmsDb: -200, ms: Math.round(performance.now() - t0), why };
  const m = listenAt(node);
  let r = { peak: 0, rms: 0 };
  const tEnd = performance.now() + capMs;
  while (performance.now() < tEnd) {
    await sleep(25);
    r = m.read();
    if (r.peak > FLOOR) break;
  }
  m.done();
  const heard = r.peak > FLOOR;
  return {
    kind, id, heard, peakDb: db(r.peak), rmsDb: db(r.rms), ms: Math.round(performance.now() - t0),
    ...(heard ? {} : { why: `below -60 dBFS for ${Math.round(capMs / 1000)} s` }),
  };
}

function mark(r: ListenResult): void {
  const e = entryOf(r.kind, r.id);
  e.el.classList.toggle('heard', r.heard);
  e.el.classList.toggle('silent', !r.heard);
  e.note.textContent = r.heard ? `heard after ${r.ms} ms` : `SILENT: ${r.why}`;
}

async function checkAll(): Promise<ListenReport> {
  if (!dbg) throw new Error('no Web Audio here');
  checking = true;
  const T0 = performance.now();
  try {
    if (!(await until(() => audio.ready, 5000))) throw new Error('the audio context would not start');
    stopAll();
    for (const e of entries) {
      e.el.classList.remove('heard', 'silent');
      e.note.textContent = '';
    }
    const results: ListenResult[] = [];
    const done = (r: ListenResult) => {
      results.push(r);
      mark(r);
    };
    // the output, for the whole check
    const outM = listenAt(dbg.tap());
    let outPeak = 0;
    const outPoll = setInterval(() => {
      outPeak = Math.max(outPeak, outM.read().peak);
    }, 200);

    // render first, so a slow render is not taken for silence
    status('rendering every sound…');
    for (const id of SFX_IDS) dbg.want(`s:${id}:0`, 10);
    for (const id of LOOP_IDS) dbg.want(`l:${id}`, 9);
    await until(() => SFX_IDS.every((id) => dbg.has(`s:${id}:0`)) && LOOP_IDS.every((id) => dbg.has(`l:${id}`)), 90000);

    // sound effects: each new voice's own output
    let want = '';
    let voice: AudioNode | null = null;
    dbg.onVoice((id, node) => {
      if (id === want && !voice) voice = node;
    });
    for (const id of SFX_IDS) {
      status(`sound effect ${id}`);
      await until(() => dbg.voices() < 16, 10000);
      want = id;
      voice = null;
      const t0 = performance.now();
      audio.play(id as SfxId);
      await until(() => voice !== null, 3000);
      done(await hear('sfx', id, voice, t0, 9000, 'no voice started'));
    }

    // each gait on each ground: the first hoof's own voice
    for (const id of GAIT_IDS) {
      status(`hooves ${id}`);
      await until(() => dbg.voices() < 12, 10000);
      const [, , ground] = id.split(' ');
      want = HOOF_SOUND[ground as Ground];
      voice = null;
      const t0 = performance.now();
      stride(id);
      await until(() => voice !== null, 3000);
      done(await hear('gait', id, voice, t0, 9000, 'no voice started'));
      await sleep(400);
    }
    dbg.onVoice(null);

    // ambient loops: the loop's own gain, once the engine has started it
    for (const id of LOOP_IDS) {
      status(`ambient loop ${id}`);
      const t0 = performance.now();
      setLoop(id as LoopId, true);
      await until(() => dbg.loopNode(id as LoopId) !== null, 5000);
      done(await hear('loop', id, dbg.loopNode(id as LoopId), t0, 5000, 'the loop never started'));
      setLoop(id as LoopId, false);
    }

    // music states: the state's own section
    for (const id of MUSIC_STATE_IDS) {
      status(`music state ${id}`);
      const t0 = performance.now();
      setMusic(id);
      const cur = dbg.musicNode();
      done(await hear('music', id, cur && cur.state === id ? cur.node : null, t0, 15000, 'no section started'));
    }
    setMusic('none');

    // stingers: the stinger bus, quiet before each
    const st = dbg.stingerNode();
    const stQuiet = listenAt(st);
    for (const id of STINGER_IDS) {
      status(`stinger ${id}`);
      await until(() => stQuiet.read().peak < FLOOR, 6000);
      const t0 = performance.now();
      audio.stinger(id as StingerId);
      done(await hear('stinger', id, st, t0, 5000));
    }
    stQuiet.done();

    clearInterval(outPoll);
    outPeak = Math.max(outPeak, outM.read().peak);
    outM.done();
    const counts = {} as ListenReport['counts'];
    for (const k of KINDS) {
      const rs = results.filter((r) => r.kind === k.kind);
      counts[k.kind] = { entries: rs.length, heard: rs.filter((r) => r.heard).length };
    }
    const silent = results.filter((r) => !r.heard).map((r) => `${r.kind}:${r.id}`);
    const rep: ListenReport = {
      ok: silent.length === 0 && outPeak > FLOOR,
      floorDb: db(FLOOR),
      counts,
      silent,
      outputPeakDb: db(outPeak),
      ms: Math.round(performance.now() - T0),
      results,
    };
    const n = results.length;
    status(`checked ${n} sounds in ${(rep.ms / 1000).toFixed(0)} s: ${n - silent.length} heard, ${silent.length} silent` +
      (silent.length ? ` (${silent.join(', ')})` : ''));
    return rep;
  } finally {
    checking = false;
  }
}

let report: Promise<ListenReport> | null = null;

/** For the gate's listening check (tools/gate/listen.mjs). */
(window as unknown as { __listen: unknown }).__listen = {
  entries: () => entries.map((e) => ({ kind: e.kind, id: e.id })),
  report: () => report,
};
/** A logged ride's sound, rendered offline by the same engine (tools/sound/sound.mjs, order 2.11). */
(window as unknown as { __renderRide: typeof renderRide }).__renderRide = renderRide;
(window as unknown as { __soundCost: typeof soundCost }).__soundCost = soundCost;
