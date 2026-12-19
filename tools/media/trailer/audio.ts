/**
 * The trailer soundtrack, rendered offline from the game's own audio code: its
 * score (MusicDirector), its effect recipes (renderKey) and its reverb, on an
 * OfflineAudioContext. Nothing recorded, nothing from outside the game.
 *
 * Served by a Vite dev server as /tools/media/trailer/audio.html;
 * trailer/render.mjs calls `renderEdit('trailer-30', postUrl)` and the page posts a
 * 48 kHz 16-bit stereo WAV to serve.mjs. The edit (tempo, score states and
 * effect cues by beat) is trailer/cuts.json.
 *
 * Wall-clock code in the game's audio (setTimeout, performance.now) does not
 * run offline: schedule everything on the context's clock.
 */
import type { MusicState } from '../../../src/audio/audio.ts';
import { MusicDirector } from '../../../src/audio/music.ts';
import { renderKey, keyRate, sfxDef } from '../../../src/audio/synth/render.ts';

const SR = 48000;
/** a score state takes this long to start after it is set: switch this much early */
const LEAD = 0.06;

interface Cue { at: number; sfx: string; gain?: number; pm?: number }
/** a score state from beat `at`; `i` its intensity (default 0.85), `stride` the horse's strides a second (the gallop's
 * tempo is 60 x stride), `theme` the act whose score plays (music.ts THEMES) */
interface Music { at: number; state: string; i?: number; stride?: number; theme?: string }
interface Edit { beats: number; bpm?: number; music: Music[]; cues: Cue[] }

/** what the game's audio code must offer the renderer */
interface Sound {
  /** play effect `name` at `when` seconds on the context clock; false when it does not exist */
  cue(name: string, when: number, opts: { gain: number; pm: number }): boolean;
  /** switch the score to `state` now, and render it ahead until `until` seconds */
  music(m: Music, until: number): void;
}

/**
 * The game's mix at trailer levels: score and stingers through a bus, effects
 * through theirs, both sending to the open-air reverb, into a limiter. Every
 * buffer is rendered on demand with the game's own synth (renderKey), so the
 * score never waits for a worker. The music director schedules a little ahead
 * of ctx.currentTime; offline that clock stands still between suspends, so it
 * is handed a clock of its own that music() winds forward to `until`.
 */
function buildSound(ctx: OfflineAudioContext): Sound {
  const sr = ctx.sampleRate;
  const cache = new Map<string, AudioBuffer | null>();
  const get = (key: string): AudioBuffer | null => {
    if (cache.has(key)) return cache.get(key) ?? null;
    let buf: AudioBuffer | null = null;
    try {
      const r = renderKey(key, keyRate(key, sr));
      if (r.ch) {
        buf = ctx.createBuffer(r.ch.length, r.ch[0].length, r.sr);
        r.ch.forEach((c, i) => buf!.getChannelData(i).set(c));
      }
    } catch {
      buf = null;
    }
    cache.set(key, buf);
    return buf;
  };
  const gain = (v: number, to: AudioNode): GainNode => {
    const g = ctx.createGain();
    g.gain.value = v;
    g.connect(to);
    return g;
  };
  const lim = ctx.createDynamicsCompressor();
  lim.threshold.value = -6;
  lim.knee.value = 4;
  lim.ratio.value = 12;
  lim.attack.value = 0.003;
  lim.release.value = 0.2;
  lim.connect(ctx.destination);
  const master = gain(0.9, lim);
  const verb = ctx.createConvolver();
  verb.buffer = get('ir:open');
  verb.connect(gain(0.6, master));
  const send = gain(0.35, verb);
  const musicBus = gain(0.75, master);
  const stingers = gain(0.8, master);
  const sfx = gain(0.9, master);
  sfx.connect(gain(0.25, verb));

  // the director's clock: real while rendering live, wound by hand below
  let t = 0;
  const clock = new Proxy(ctx, {
    get(target, k) {
      if (k === 'currentTime') return t;
      const v = Reflect.get(target, k, target);
      return typeof v === 'function' ? v.bind(target) : v;
    },
  }) as BaseAudioContext;
  const dir = new MusicDirector({ ctx: clock, get, want: () => {} }, musicBus, send, stingers);

  return {
    cue(name, when, o) {
      const def = sfxDef(name);
      const buf = def ? get(`s:${name}:0`) : null;
      if (!def || !buf) return false;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = o.pm;
      const g = gain(Math.pow(10, def.db / 20) * o.gain, sfx);
      src.connect(g);
      src.start(when);
      return true;
    },
    music(m, until) {
      t = ctx.currentTime;
      if (m.theme) dir.setTheme(m.theme as Parameters<typeof dir.setTheme>[0]);
      dir.setStride(m.stride ?? 0);
      dir.setState(m.state as MusicState, m.i ?? 0.85);
      const step = 0.05;
      for (; t < until; t += step) dir.update(step);
    },
  };
}

async function renderEdit(id: string, post: string): Promise<string> {
  const cuts = await (await fetch('./cuts.json')).json();
  const e: Edit = cuts.edits[id], beat = 60 / (e.bpm ?? cuts.bpm), len = e.beats * beat;
  const ctx = new OfflineAudioContext(2, Math.ceil(SR * len), SR);
  const snd = buildSound(ctx);
  const missing: string[] = [];
  for (const c of e.cues) if (!snd.cue(c.sfx, Math.max(0, c.at * beat), { gain: c.gain ?? 1, pm: c.pm ?? 1 })) missing.push(c.sfx);
  // the score: each state from its beat to the next, switched on the audio clock
  const music = [...e.music].sort((a, b) => a.at - b.at);
  for (let i = 0; i < music.length; i++) {
    const m = music[i], at = Math.max(0, m.at * beat - LEAD), until = i + 1 < music.length ? music[i + 1].at * beat - LEAD : len;
    const go = (): void => snd.music(m, Math.max(until, at + 0.01));
    if (at <= 0) go();
    else void ctx.suspend((Math.round((at * SR) / 128) * 128) / SR).then(() => { go(); void ctx.resume(); });
  }
  const buf = await ctx.startRendering();
  // 16-bit PCM WAV
  const n = buf.length, L = buf.getChannelData(0), R = buf.getChannelData(1);
  const out = new DataView(new ArrayBuffer(44 + n * 4));
  const str = (o: number, s: string): void => { for (let i = 0; i < s.length; i++) out.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); out.setUint32(4, 36 + n * 4, true); str(8, 'WAVE'); str(12, 'fmt ');
  out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 2, true); out.setUint32(24, SR, true);
  out.setUint32(28, SR * 4, true); out.setUint16(32, 4, true); out.setUint16(34, 16, true); str(36, 'data'); out.setUint32(40, n * 4, true);
  let peak = 0;
  for (let i = 0; i < n; i++) {
    const l = Math.max(-1, Math.min(1, L[i])), r = Math.max(-1, Math.min(1, R[i]));
    peak = Math.max(peak, Math.abs(l), Math.abs(r));
    out.setInt16(44 + i * 4, l * 32767, true); out.setInt16(46 + i * 4, r * 32767, true);
  }
  await fetch(post, { method: 'POST', body: new Blob([out.buffer]) });
  return JSON.stringify({ seconds: len, peakDb: Math.round(200 * Math.log10(peak + 1e-9)) / 10, missing });
}

(window as unknown as { renderEdit: typeof renderEdit }).renderEdit = renderEdit;
