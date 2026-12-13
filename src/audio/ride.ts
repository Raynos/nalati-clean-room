// A ride's sound, rendered after the ride (order 2.11). tools/sound/page.js
// logs every call the game makes on its audio engine, frame by frame; this
// plays that log back into the game's own engine on an OfflineAudioContext,
// each frame's calls at that frame's time, so the clip's sound is the sound
// the game made, sample for sample in time with its pictures (a headless
// browser has no speakers to record). The listening page hangs it on window
// (src/audio/listen.ts), where tools/sound/sound.mjs calls it.

import { audioDebug, createOfflineAudio, type AudioEngine } from './audio.ts';

/** One call on the engine: its method's name and its arguments, as they were made. */
export type Call = [string, ...unknown[]];

export interface RideLog {
  fps: number;
  /** each frame's calls, in the order the game made them */
  frames: Call[][];
}

const METHODS = new Set(['setListener', 'play', 'loop', 'setMusic', 'setStride', 'hoofbeat', 'stinger', 'setVolumes', 'setMuted', 'setEnclosure', 'update']);

export interface Rendered {
  sr: number;
  /** the two channels, 16-bit, little-endian, base64 */
  left: string;
  right: string;
  /** the loudest sample, dBFS */
  peakDb: number;
  /** every buffer the engine had made by the end, and its bytes */
  sizes: Array<[string, number]>;
}

function b64(x: Float32Array): string {
  const i16 = new Int16Array(x.length);
  for (let i = 0; i < x.length; i++) i16[i] = Math.max(-32768, Math.min(32767, Math.round(x[i] * 32767)));
  const u8 = new Uint8Array(i16.buffer);
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000));
  return btoa(s);
}

/** Render frames [from, to) of a logged ride, from silence at `from` (give it a few seconds' run-in before a cut). */
export async function renderRide(log: RideLog, from: number, to: number, sr = 48000): Promise<Rendered> {
  const fps = log.fps;
  const len = Math.ceil(((to - from) / fps) * sr);
  const ctx = new OfflineAudioContext(2, len, sr);
  const eng = createOfflineAudio(ctx);
  const call = eng as unknown as Record<string, (...a: unknown[]) => void>;
  const apply = (calls: Call[] | undefined): void => {
    for (const [m, ...a] of calls ?? []) if (METHODS.has(m)) call[m](...a);
  };
  apply(log.frames[from]);
  for (let i = from + 1; i < to; i++) {
    const t = (i - from) / fps;
    if (t * sr >= len - 128) break;
    void ctx.suspend(t).then(() => {
      apply(log.frames[i]);
      void ctx.resume();
    });
  }
  const buf = await ctx.startRendering();
  const l = buf.getChannelData(0);
  const r = buf.getChannelData(1);
  let peak = 0;
  for (let i = 0; i < l.length; i++) peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]));
  const dbg = audioDebug(eng as AudioEngine);
  return { sr, left: b64(l), right: b64(r), peakDb: 20 * Math.log10(Math.max(1e-9, peak)), sizes: dbg ? dbg.sizes() : [] };
}

/**
 * What a set of sound effects costs in page memory, bytes a buffer, at a phone's 48 kHz: each is played once on a
 * fresh offline engine, which renders every variant it has on the spot. (The reverbs the engine makes at its start
 * are left out.)
 */
export function soundCost(ids: string[], sr = 48000): Array<[string, number]> {
  const ctx = new OfflineAudioContext(2, sr, sr);
  const eng = createOfflineAudio(ctx);
  for (const id of ids) eng.play(id as Parameters<AudioEngine['play']>[0], { vol: 0.5 });
  const dbg = audioDebug(eng);
  return (dbg ? dbg.sizes() : []).filter(([k]) => !k.startsWith('ir:'));
}
