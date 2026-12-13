// Procedural audio engine for Nalati Grasslands. Zero asset files: every sound
// is synthesised (see synth/) in a Worker into AudioBuffers, then played
// through a small, iOS-friendly Web Audio graph:
//
//   voices → sfx / sfxFar / amb buses ─┐
//   music sections → duck → vol ───────┼→ mix → enclosure LP → master → limiter → soft clip → out
//   stingers → vol ────────────────────┤
//   sends → open-air / barrow convolvers ┘

import { keyRate, renderKey, sfxDef, loopDef } from './synth/render.ts';
import type { Rendered } from './synth/render.ts';
import type { SfxDef } from './synth/sfx.ts';
import { SFX } from './synth/sfx.ts';
import type { LoopDef } from './synth/loops.ts';
import { LOOPS } from './synth/loops.ts';
import { MusicDirector, MUSIC_STATES, MUSIC_STATE_IDS, STINGER_IDS, type ScoreTheme } from './music.ts';

export type SfxId =
  | 'step_grass' | 'step_dirt' | 'step_stone' | 'step_water' | 'step_snow' | 'step_wood'
  | 'hoof_grass' | 'hoof_dirt' | 'hoof_stone' | 'hoof_water' | 'hoof_wood' | 'hoof_gravel'
  | 'jump' | 'land' | 'land_heavy' | 'dodge' | 'cloth'
  | 'neigh' | 'snort' | 'whinny_far' | 'horse_rear' | 'horse_gallop_breath' | 'tack_jingle' | 'whistle'
  | 'swing_light' | 'swing_heavy' | 'swing_spear' | 'swing_axe'
  | 'hit_flesh' | 'hit_flesh_heavy' | 'hit_stone' | 'hit_armor' | 'hit_bone' | 'hit_ghost' | 'hit_wood' | 'parry'
  | 'crit' | 'kill' | 'lance_impact'
  | 'bow_draw' | 'bow_full' | 'bow_release' | 'arrow_flyby' | 'arrow_hit_flesh' | 'arrow_hit_wood' | 'arrow_hit_stone'
  | 'arrow_hit_ground' | 'javelin_throw' | 'javelin_hit' | 'headshot'
  | 'wolf_growl' | 'wolf_howl' | 'wolf_bite' | 'wolf_yelp' | 'leopard_snarl' | 'leopard_roar' | 'boar_squeal'
  | 'boar_grunt' | 'man_grunt' | 'man_hurt' | 'man_fall' | 'man_call' | 'man_greet' | 'crow_flock' | 'sheep_bleat' | 'deer_bark' | 'marmot_whistle' | 'eagle_cry' | 'eagle_swoop' | 'eagle_strike'
  | 'stone_wake' | 'stone_step' | 'stone_slam' | 'stone_crumble' | 'wight_moan' | 'wight_rattle' | 'ghost_wail'
  | 'ghost_gallop_far' | 'giant_step' | 'giant_roar' | 'giant_slam' | 'khan_laugh' | 'khan_roar' | 'gold_shatter'
  | 'mound_burst' | 'spirit_release'
  | 'thunder_near' | 'thunder_far' | 'lightning_crack'
  | 'pickup' | 'pickup_rare' | 'chest_open' | 'door_stone' | 'lever' | 'ribbon_tie' | 'campfire_pop' | 'splash'
  | 'splash_big' | 'coin' | 'flask_drink' | 'eat'
  | 'ui_tap' | 'ui_open' | 'ui_close' | 'ui_tab' | 'ui_equip' | 'ui_error' | 'ui_buy' | 'ui_confirm' | 'quest_tick'
  | 'xp_tick' | 'heartbeat' | 'low_stamina'
  | 'horn_start' | 'checkpoint' | 'finish' | 'countdown' | 'kokpar_grab' | 'kokpar_score' | 'crowd_cheer'
  // the second act (order 6.9a): the leopard's cry, the camel and the loads of the camp on the move
  | 'leopard_yowl' | 'camel_groan' | 'load_creak'
  // the third act (order 7.9a): the aimed bolt's warning, and Saule's sung verse
  | 'bolt_warn' | 'saule_verse';

export type LoopId =
  | 'wind' | 'wind_high' | 'grass_rustle' | 'river' | 'stream' | 'waterfall' | 'rain' | 'storm_rumble' | 'fire'
  | 'cave_drone' | 'crickets_night' | 'birds_day' | 'camp_life' | 'marsh' | 'meadow_insects' | 'stampede' | 'gallop_wind' | 'bow_tension' | 'heartbeat_low'
  // the herd at a run (order 7.9a: sixty horses), its own bed beside the call sign's stampede
  | 'herd_run';

export type MusicState =
  | 'none' | 'title' | 'camp' | 'explore_day' | 'explore_dusk' | 'explore_night' | 'gallop' | 'combat' | 'boss'
  | 'storm' | 'dungeon' | 'victory';

export type StingerId =
  | 'quest_start' | 'quest_done' | 'level_up' | 'discover' | 'boss_intro' | 'death' | 'victory' | 'medal' | 'dusk' | 'dawn';

export interface PlayOpts {
  x?: number;
  y?: number;
  z?: number;
  vol?: number;
  pitch?: number;
  /** random pitch spread, default per-sound */
  spread?: number;
  delay?: number;
  /**
   * The warning this sound carries, by name ('wolf', 'mare', 'ewe'). A warning always plays (it is never the voice
   * stolen), and the call that plays it is the one that puts its seen twin on screen (src/ui/twins.ts, P8).
   */
  warn?: string;
}

/**
 * The calls of people and beasts: the settings' voices (order 4.7a), the rest of the one-shots the sound. A voice's
 * level is set as it starts.
 */
export const VOICE_IDS: ReadonlySet<string> = new Set<SfxId>([
  'neigh', 'snort', 'whinny_far', 'horse_rear', 'horse_gallop_breath', 'wolf_growl', 'wolf_howl', 'wolf_yelp',
  'leopard_snarl', 'leopard_roar', 'boar_squeal', 'boar_grunt', 'man_grunt', 'man_hurt', 'man_fall', 'man_call', 'man_greet', 'crow_flock', 'sheep_bleat', 'deer_bark', 'marmot_whistle',
  'eagle_cry', 'wight_moan', 'ghost_wail', 'giant_roar', 'khan_laugh', 'khan_roar', 'crowd_cheer', 'leopard_yowl', 'camel_groan',
]);

export interface AudioEngine {
  /** call inside every user gesture; idempotent */
  unlock(): void;
  readonly ready: boolean;
  setListener(x: number, y: number, z: number, forwardX: number, forwardZ: number): void;
  /** positional when x/z given, else 2D */
  play(id: SfxId, opts?: PlayOpts): void;
  /** continuous layers: call every frame or on change; smooths; vol 0 fades out and releases */
  loop(id: LoopId, vol: number, pitch?: number): void;
  /** cross-fades; intensity 0..1 adds layers/drive; `theme` the act whose score plays (music.ts THEMES) */
  setMusic(state: MusicState, intensity?: number, theme?: ScoreTheme): void;
  /** the ridden horse's strides a second, from his footfalls (0: no horse): the gallop tune takes its beat from it */
  setStride(rate: number): void;
  /**
   * A beat of the ridden horse's feet, from the gait model's footfall: gait 1 walk .. 4 gallop, and the beat's count
   * in the stride (0 at the stride's first foot). The dombra takes its part from these (MusicDirector.hoofbeat).
   */
  hoofbeat(gait: number, beat: number): void;
  /** short musical phrases, ducks music */
  stinger(id: StingerId): void;
  /** The settings' four (order 4.7a): music, sound (sfx), voices (the calls of people and beasts) and the world (ambience). */
  setVolumes(v: { master?: number; music?: number; sfx?: number; voice?: number; ambience?: number }): void;
  setMuted(m: boolean): void;
  /** Global tone shaping: 0 = open air, 1 = inside the barrow (reverb up, highs down). */
  setEnclosure(amount: number): void;
  update(dt: number): void;
}

export const SFX_IDS = Object.keys(SFX) as SfxId[];
export const LOOP_IDS = Object.keys(LOOPS) as LoopId[];
export { MUSIC_STATES, MUSIC_STATE_IDS, STINGER_IDS };

/**
 * A one-shot's level at a distance, 0 to 1, before its own dB (SfxDef.db): full within its `ref`, then falling with the
 * distance, and faded out over the last two fifths to nothing at its `max`. The engine plays by this; tests read it to
 * say how far a sound carries (a call's sign, heard from three hundred metres: valley-sound.ts).
 */
export function falloff(def: Pick<SfxDef, 'ref' | 'max'>, d: number): number {
  const ref = def.ref ?? 5;
  const max = def.max ?? 120;
  if (d >= max) return 0;
  let gain = d <= ref ? 1 : ref / (ref + (d - ref) * 0.9);
  if (d > max * 0.6) gain *= (max - d) / (max * 0.4);
  return gain;
}

// ---------------------------------------------------------------- tuning

const MAX_VOICES = 28;
const MASTER_TRIM = 0.5;
const MUSIC_TRIM = 0.42;
const AMB_TRIM = 0.75;
const MEMORY_BUDGET = 64e6;
const SPEED_OF_SOUND = 343;

const dbg = (db: number) => Math.pow(10, db / 20);
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

// ---------------------------------------------------------------- assets

interface Entry {
  buf: AudioBuffer;
  used: number;
  bytes: number;
}

class Assets {
  ctx: BaseAudioContext;
  map = new Map<string, Entry>();
  inflight = new Map<string, number>();
  batch: { key: string; sr: number; prio: number }[] = [];
  worker: Worker | null = null;
  fallback: { key: string; sr: number; prio: number }[] = [];
  pinned = new Set<string>();
  /** never evicted: core families and variant 0 of every sound */
  keep = new Set<string>();
  bytes = 0;
  onReady: (key: string) => void = () => {};
  rendered = 0;
  errors = 0;
  /** offline (a ride's log rendered after it): every asset is rendered on the spot, on this thread */
  sync = false;
  constructor(ctx: BaseAudioContext, sync = false) {
    this.ctx = ctx;
    this.sync = sync;
    if (sync) return;
    try {
      this.worker = new Worker(new URL('./render-worker.ts', import.meta.url), { type: 'module' });
      this.worker.onmessage = (e: MessageEvent) => this.receive(e.data as Rendered & { error?: string });
      this.worker.onerror = () => this.toFallback();
    } catch {
      this.worker = null;
    }
  }
  private toFallback(): void {
    if (!this.worker) return;
    try {
      this.worker.terminate();
    } catch {
      /* noop */
    }
    this.worker = null;
    for (const [key, prio] of this.inflight) this.fallback.push({ key, sr: keyRate(key, this.ctx.sampleRate), prio });
  }
  get(key: string): AudioBuffer | null {
    const e = this.map.get(key);
    if (!e) return null;
    e.used = this.ctx.currentTime;
    return e.buf;
  }
  has(key: string): boolean {
    return this.map.has(key);
  }
  want(key: string, prio: number): void {
    if (this.map.has(key)) return;
    const p = this.inflight.get(key);
    if (p !== undefined && p >= prio) return;
    this.inflight.set(key, prio);
    const job = { key, sr: keyRate(key, this.ctx.sampleRate), prio };
    if (this.sync) {
      try {
        this.receive(renderKey(job.key, job.sr));
      } catch {
        this.errors++;
        this.inflight.delete(key);
      }
      return;
    }
    if (this.worker) {
      this.batch.push(job);
      if (this.batch.length === 1) queueMicrotask(() => this.flush());
    } else {
      const f = this.fallback.find((j) => j.key === key);
      if (f) f.prio = Math.max(f.prio, prio);
      else this.fallback.push(job);
    }
  }
  flush(): void {
    if (!this.batch.length || !this.worker) return;
    this.worker.postMessage({ jobs: this.batch });
    this.batch = [];
  }
  /** Main-thread fallback: render whole jobs while within the time budget. */
  pump(budgetMs: number): void {
    if (this.worker || !this.fallback.length) return;
    const t0 = performance.now();
    while (this.fallback.length && performance.now() - t0 < budgetMs) {
      let bi = 0;
      for (let i = 1; i < this.fallback.length; i++) if (this.fallback[i].prio > this.fallback[bi].prio) bi = i;
      const j = this.fallback.splice(bi, 1)[0];
      try {
        this.receive(renderKey(j.key, j.sr));
      } catch {
        this.errors++;
        this.inflight.delete(j.key);
      }
    }
  }
  private receive(r: Rendered & { error?: string }): void {
    this.inflight.delete(r.key);
    if (r.error || !r.ch) {
      this.errors++;
      return;
    }
    const len = r.ch[0].length;
    const buf = this.ctx.createBuffer(r.ch.length, len, r.sr);
    for (let c = 0; c < r.ch.length; c++) buf.getChannelData(c).set(r.ch[c]);
    const bytes = len * r.ch.length * 4;
    const old = this.map.get(r.key);
    if (old) this.bytes -= old.bytes;
    this.map.set(r.key, { buf, used: this.ctx.currentTime, bytes });
    this.bytes += bytes;
    this.rendered++;
    if (this.bytes > MEMORY_BUDGET) this.evict();
    this.onReady(r.key);
  }
  private evict(): void {
    const now = this.ctx.currentTime;
    const list = [...this.map.entries()]
      .filter(([k, e]) => !this.pinned.has(k) && !this.keep.has(k) && !k.startsWith('ir:') && now - e.used > 20)
      .sort((a, b) => a[1].used - b[1].used);
    for (const [k, e] of list) {
      if (this.bytes < MEMORY_BUDGET * 0.85) break;
      this.map.delete(k);
      this.bytes -= e.bytes;
    }
  }
  get pending(): number {
    return this.inflight.size;
  }
}

// ---------------------------------------------------------------- voices

interface Voice {
  id: string;
  src: AudioBufferSourceNode;
  g: GainNode;
  lp: BiquadFilterNode | null;
  pan: StereoPannerNode | null;
  start: number;
  end: number;
  prio: number;
  level: number;
  base: number;
  def: SfxDef;
  pos: [number, number, number] | null;
  dead: boolean;
}

interface LoopVoice {
  id: LoopId;
  def: LoopDef;
  target: number;
  pitch: number;
  cur: number;
  src: AudioBufferSourceNode | null;
  f: BiquadFilterNode | null;
  g: GainNode | null;
  m: number;
  mt: number;
  mNext: number;
}

interface Spatial {
  gain: number;
  pan: number;
  lp: number;
  delay: number;
  far: boolean;
}

class Engine implements AudioEngine {
  ctx: AudioContext;
  assets: Assets;
  music: MusicDirector;
  mix: GainNode;
  enclosureLP: BiquadFilterNode;
  master: GainNode;
  limiter: DynamicsCompressorNode;
  out: AudioNode;
  sfxBus: GainNode;
  sfxFar: GainNode;
  ambBus: GainNode;
  musicDuck: GainNode;
  musicWetDuck: GainNode;
  musicVol: GainNode;
  musicWetVol: GainNode;
  stingerVol: GainNode;
  sendBus: GainNode;
  revOpenIn: GainNode;
  revBarrowIn: GainNode;
  convOpen: ConvolverNode;
  convBarrow: ConvolverNode;
  analyser: AnalyserNode | null = null;
  voiceTap: ((id: string, node: AudioNode) => void) | null = null;
  voices: Voice[] = [];
  loops = new Map<LoopId, LoopVoice>();
  lastVariant = new Map<string, number>();
  lastStart = new Map<string, number>();
  pending: { id: SfxId; o: PlayOpts; t: number }[] = [];
  L = { x: 0, y: 0, z: 0, fx: 0, fz: -1 };
  unlocked = false;
  muted = false;
  hiddenSuspended = false;
  vols = { master: 1, music: 1, sfx: 1, voice: 1, ambience: 1 };
  enclosure = 0;
  duckDepth = 0;
  duckUntil = 0;
  stats = { played: 0, stolen: 0, dropped: 0, peakVoices: 0 };
  /** rendering a logged ride on an OfflineAudioContext (createOfflineAudio): its clock is always running */
  readonly offline: boolean;
  constructor(ctx: AudioContext, offline = false) {
    this.ctx = ctx;
    this.offline = offline;
    this.assets = new Assets(ctx, offline);
    const g = (v = 1) => {
      const n = ctx.createGain();
      n.gain.value = v;
      return n;
    };
    this.mix = g();
    this.enclosureLP = ctx.createBiquadFilter();
    this.enclosureLP.type = 'lowpass';
    this.enclosureLP.frequency.value = 20000;
    this.enclosureLP.Q.value = 0.5;
    this.master = g(MASTER_TRIM);
    this.limiter = ctx.createDynamicsCompressor();
    this.limiter.threshold.value = -5;
    this.limiter.knee.value = 3;
    this.limiter.ratio.value = 14;
    this.limiter.attack.value = 0.002;
    this.limiter.release.value = 0.16;
    // brick-wall safety: soft clip whose curve tops out below 0 dBFS
    const pre = g(0.5);
    const clip = ctx.createWaveShaper();
    const N = 4096;
    const curve = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const x = ((i / (N - 1)) * 2 - 1) * 2;
      const a = Math.abs(x);
      const y = a < 0.7 ? a : 0.7 + 0.28 * Math.tanh((a - 0.7) / 0.28);
      curve[i] = Math.sign(x) * y;
    }
    clip.curve = curve;
    this.mix.connect(this.enclosureLP);
    this.enclosureLP.connect(this.master);
    this.master.connect(this.limiter);
    this.limiter.connect(pre);
    pre.connect(clip);
    clip.connect(ctx.destination);
    this.out = clip;

    this.sfxBus = g();
    this.sfxFar = g();
    this.ambBus = g(AMB_TRIM);
    this.musicDuck = g();
    this.musicWetDuck = g();
    this.musicVol = g(MUSIC_TRIM);
    this.musicWetVol = g(MUSIC_TRIM);
    this.stingerVol = g(MUSIC_TRIM * 1.15);
    this.sendBus = g();
    this.revOpenIn = g(1);
    this.revBarrowIn = g(0);
    this.convOpen = ctx.createConvolver();
    this.convBarrow = ctx.createConvolver();
    const revReturn = g(0.9);

    this.sfxBus.connect(this.mix);
    this.sfxFar.connect(this.mix);
    this.ambBus.connect(this.mix);
    this.musicDuck.connect(this.musicVol);
    this.musicVol.connect(this.mix);
    this.musicWetDuck.connect(this.musicWetVol);
    this.musicWetVol.connect(this.sendBus);
    this.stingerVol.connect(this.mix);
    const send = (from: AudioNode, amt: number) => {
      const s = g(amt);
      from.connect(s);
      s.connect(this.sendBus);
    };
    send(this.sfxBus, 0.1);
    send(this.sfxFar, 0.45);
    send(this.ambBus, 0.12);
    send(this.stingerVol, 0.25);
    this.sendBus.connect(this.revOpenIn);
    this.sendBus.connect(this.revBarrowIn);
    this.revOpenIn.connect(this.convOpen);
    this.revBarrowIn.connect(this.convBarrow);
    this.convOpen.connect(revReturn);
    this.convBarrow.connect(revReturn);
    revReturn.connect(this.mix);

    this.music = new MusicDirector(
      { ctx, get: (k) => this.assets.get(k), want: (k, p) => this.assets.want(k, p) },
      this.musicDuck,
      this.musicWetDuck,
      this.stingerVol,
    );
    this.music.onDuck = (db, hold) => this.duck(db, hold);
    this.assets.onReady = (key) => this.onAsset(key);
    if (offline) {
      // rendered on first use, synchronously: only the reverbs are needed before the first sound
      this.assets.want('ir:open', 10);
      this.assets.want('ir:barrow', 3);
      return;
    }
    this.prewarm();
    this.installLifecycle();
  }

  /** The context's clock is running (offline it always is, between the suspends that feed it). */
  private get running(): boolean {
    return this.offline || this.ctx.state === 'running';
  }

  // ------------------------------------------------------------ lifecycle

  get ready(): boolean {
    return this.running;
  }

  unlock(): void {
    try {
      const ctx = this.ctx;
      if (ctx.state !== 'running' && !(this.hiddenSuspended && document.hidden)) {
        this.hiddenSuspended = false;
        void ctx.resume().catch(() => {});
      }
      if (!this.unlocked) {
        this.unlocked = true;
        const b = ctx.createBuffer(1, 1, 22050);
        const s = ctx.createBufferSource();
        s.buffer = b;
        s.connect(ctx.destination);
        s.start(0);
        try {
          const nav = navigator as Navigator & { audioSession?: { type: string } };
          if (nav.audioSession) nav.audioSession.type = 'playback';
        } catch {
          /* not supported */
        }
      }
    } catch {
      /* never throw from a gesture handler */
    }
  }

  private installLifecycle(): void {
    if (typeof document === 'undefined') return;
    const gesture = () => {
      if (this.ctx.state !== 'running') this.unlock();
    };
    for (const ev of ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click']) {
      document.addEventListener(ev, gesture, { capture: true, passive: true });
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (this.ctx.state === 'running') {
          this.hiddenSuspended = true;
          void this.ctx.suspend().catch(() => {});
        }
      } else if (this.hiddenSuspended && this.unlocked) {
        this.hiddenSuspended = false;
        void this.ctx.resume().catch(() => {});
      }
    });
    this.ctx.addEventListener('statechange', () => {
      // iOS 'interrupted' (calls, Siri, lock): nothing to do until the next gesture/visible
      if (this.ctx.state === 'running') this.pending.length = 0;
    });
  }

  private prewarm(): void {
    const a = this.assets;
    a.want('ir:open', 10);
    a.want('ir:barrow', 3);
    // core families: every variant, early. Everything else: one variant now,
    // the rest on first use (keeps memory ~half of the full set).
    const groups: [RegExp, number][] = [
      [/^ui_|^xp_tick|^quest_tick/, 9],
      [/^step_|^hoof_|^jump|^land|^dodge|^cloth/, 8],
      [/^swing_|^hit_|^kill|^crit|^parry|^bow_|^arrow_|^headshot/, 7],
      [/^whistle|^neigh|^snort|^tack_|^horse_/, 6],
    ];
    for (const id of SFX_IDS) {
      const def = SFX[id] as SfxDef;
      const g = groups.find(([re]) => re.test(id));
      if (g) {
        for (let v = 0; v < def.v; v++) {
          a.want(`s:${id}:${v}`, v === 0 ? g[1] : g[1] - 1);
          a.keep.add(`s:${id}:${v}`);
        }
      } else {
        a.want(`s:${id}:0`, 2);
        a.keep.add(`s:${id}:0`);
      }
    }
    for (const id of ['wind', 'grass_rustle', 'birds_day', 'gallop_wind'] as LoopId[]) a.want(`l:${id}`, 5);
    this.music.prewarm('title', 5);
    this.music.prewarm('explore_day', 4);
    for (const s of ['camp', 'gallop', 'combat'] as MusicState[]) this.music.prewarm(s, 2);
    this.music.prewarmStingers(2);
  }

  /** Music state hints which set pieces are coming: warm their sounds. */
  private prewarmFor(state: MusicState): void {
    const fam: Partial<Record<MusicState, RegExp>> = {
      boss: /^khan_|^gold_|^mound_|^spirit_|^giant_/,
      storm: /^thunder_|^lightning_|^giant_/,
      dungeon: /^wight_|^stone_|^door_|^lever|^chest_|^ghost_/,
      explore_dusk: /^stone_|^wolf_|^wight_/,
      explore_night: /^ghost_|^wight_|^wolf_/,
      gallop: /^kokpar_|^lance_|^javelin_|^horn_|^checkpoint|^finish|^countdown/,
      camp: /^sheep_|^campfire_|^ribbon_|^crowd_|^kokpar_/,
    };
    const re = fam[state];
    if (!re) return;
    for (const id of SFX_IDS) {
      if (!re.test(id)) continue;
      const def = SFX[id] as SfxDef;
      for (let v = 0; v < def.v; v++) this.assets.want(`s:${id}:${v}`, 4);
    }
  }

  private onAsset(key: string): void {
    if (key === 'ir:open') this.convOpen.buffer = this.assets.get(key);
    else if (key === 'ir:barrow') this.convBarrow.buffer = this.assets.get(key);
    else if (key.startsWith('s:') && this.pending.length) this.flushPending();
  }

  // ------------------------------------------------------------ spatial

  setListener(x: number, y: number, z: number, forwardX: number, forwardZ: number): void {
    const L = this.L;
    L.x = x;
    L.y = y;
    L.z = z;
    const n = Math.hypot(forwardX, forwardZ);
    if (n > 1e-6) {
      L.fx = forwardX / n;
      L.fz = forwardZ / n;
    }
  }

  private spatial(def: SfxDef, x: number, y: number, z: number): Spatial {
    const L = this.L;
    const dx = x - L.x;
    const dy = y - L.y;
    const dz = z - L.z;
    const d = Math.hypot(dx, dy, dz);
    const max = def.max ?? 120;
    if (d >= max) return { gain: 0, pan: 0, lp: 20000, delay: 0, far: true };
    const gain = falloff(def, d);
    const h = Math.hypot(dx, dz);
    let pan = 0;
    let front = 1;
    if (h > 1e-3) {
      pan = ((dx * -L.fz + dz * L.fx) / h) * Math.min(1, h / 2.5);
      front = (dx * L.fx + dz * L.fz) / h;
    }
    let lp = 20000 * Math.exp(-d / (max * 0.28));
    lp *= 0.62 + 0.38 * (front + 1) * 0.5;
    lp = clamp(lp, 600, 20000);
    const delay = d > 60 ? (d - 60) / SPEED_OF_SOUND : 0;
    return { gain, pan: clamp(pan, -1, 1) * 0.92, lp, delay, far: d > 28 };
  }

  // ------------------------------------------------------------ one-shots

  play(id: SfxId, opts?: PlayOpts): void {
    try {
      this.playInner(id, opts ?? {}, 0);
    } catch {
      /* never throw into game code */
    }
  }

  private playInner(id: SfxId, o: PlayOpts, late: number): boolean {
    const def = sfxDef(id);
    if (!def) return true;
    if (this.muted || this.vols.master <= 0 || this.vols.sfx <= 0) return true;
    if (!this.running) {
      // keep the asset warm, but don't queue sounds for a burst on resume
      this.assets.want(`s:${id}:0`, 8);
      return true;
    }
    const positional = o.x !== undefined || o.z !== undefined;
    const sp = positional ? this.spatial(def, o.x ?? this.L.x, o.y ?? this.L.y, o.z ?? this.L.z) : null;
    if (sp && sp.gain < 0.003) return true;
    // per-id retrigger guard (two identical sounds within 12 ms just add level)
    const now = this.ctx.currentTime;
    const ls = this.lastStart.get(id) ?? -1;
    if (!late && now - ls < 0.012 && !positional && !o.warn) return true;
    const buf = this.pickBuffer(id, def);
    if (!buf) {
      if (late === 0) this.pending.push({ id, o, t: now });
      return false;
    }
    this.start(id, def, buf, o, sp, late);
    return true;
  }

  private pickBuffer(id: string, def: SfxDef): AudioBuffer | null {
    const last = this.lastVariant.get(id) ?? -1;
    let v = Math.floor(Math.random() * def.v);
    if (def.v > 1 && v === last) v = (v + 1 + Math.floor(Math.random() * (def.v - 1))) % def.v;
    let buf = this.assets.get(`s:${id}:${v}`);
    if (!buf) {
      for (let k = 0; k < def.v && !buf; k++) {
        buf = this.assets.get(`s:${id}:${k}`);
        if (buf) v = k;
      }
    }
    for (let k = 0; k < def.v; k++) this.assets.want(`s:${id}:${k}`, k === v ? 10 : 8);
    // rendered on the spot (offline): it is there now
    if (!buf && this.assets.sync) buf = this.assets.get(`s:${id}:${v}`);
    if (buf) this.lastVariant.set(id, v);
    return buf;
  }

  private flushPending(): void {
    const now = this.ctx.currentTime;
    const keep: typeof this.pending = [];
    for (const p of this.pending) {
      const age = now - p.t;
      if (age > 0.3) {
        this.stats.dropped++;
        continue;
      }
      const o = { ...p.o, delay: Math.max(0, (p.o.delay ?? 0) - age) };
      if (!this.playInner(p.id, o, age)) keep.push(p);
    }
    this.pending = keep;
  }

  private kill(v: Voice, fast = 0.015): void {
    if (v.dead) return;
    v.dead = true;
    const now = this.ctx.currentTime;
    v.g.gain.cancelScheduledValues(now);
    v.g.gain.setTargetAtTime(0, now, fast);
    try {
      v.src.stop(now + fast * 6);
    } catch {
      /* already stopped */
    }
    this.stats.stolen++;
  }

  private start(id: SfxId, def: SfxDef, buf: AudioBuffer, o: PlayOpts, sp: Spatial | null, late: number): void {
    const ctx = this.ctx;
    const now = ctx.currentTime;
    // a warning must play: it outranks every voice, and is never the one stolen
    const prio = o.warn ? 4 : (def.prio ?? 1);
    // instance cap per id
    const same = this.voices.filter((v) => v.id === id && !v.dead);
    if (same.length >= (def.cap ?? 4)) this.kill(same[0], 0.02);
    // global cap with stealing: lowest priority, then oldest
    const live = this.voices.filter((v) => !v.dead);
    if (live.length >= MAX_VOICES) {
      let victim: Voice | null = null;
      for (const v of live) {
        if (!victim || v.prio < victim.prio || (v.prio === victim.prio && v.start < victim.start)) victim = v;
      }
      if (victim && victim.prio > prio) {
        this.stats.dropped++;
        return;
      }
      if (victim) this.kill(victim);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const spread = o.spread ?? def.sp;
    const rate = clamp((o.pitch ?? 1) * (1 + spread * (Math.random() * 2 - 1)), 0.25, 4);
    src.playbackRate.value = rate;
    const g = ctx.createGain();
    const base = dbg(def.db) * (o.vol ?? 1) * (1 + 0.08 * (Math.random() * 2 - 1));
    const level = base * (sp ? sp.gain : 1) * (VOICE_IDS.has(id) ? this.vols.voice : 1);
    g.gain.value = level;
    src.connect(g);
    let tail: AudioNode = g;
    let lpN: BiquadFilterNode | null = null;
    let panN: StereoPannerNode | null = null;
    if (sp) {
      if (sp.lp < 19000) {
        lpN = ctx.createBiquadFilter();
        lpN.type = 'lowpass';
        lpN.frequency.value = sp.lp;
        lpN.Q.value = 0.5;
        tail.connect(lpN);
        tail = lpN;
      }
      if (ctx.createStereoPanner) {
        panN = ctx.createStereoPanner();
        panN.pan.value = sp.pan;
        tail.connect(panN);
        tail = panN;
      }
    }
    tail.connect(sp?.far ? this.sfxFar : this.sfxBus);
    this.voiceTap?.(id, tail);
    const when = now + Math.max(0, (o.delay ?? 0) + (sp ? sp.delay : 0));
    // a late start (asset arrived after the request) still plays from the transient
    const offset = 0;
    void late;
    src.start(when, offset);
    const v: Voice = {
      id, src, g, lp: lpN, pan: panN, start: when, end: when + (buf.duration - offset) / rate, prio, level, base, def,
      pos: o.x !== undefined || o.z !== undefined ? [o.x ?? this.L.x, o.y ?? this.L.y, o.z ?? this.L.z] : null,
      dead: false,
    };
    src.onended = () => {
      v.dead = true;
      src.disconnect();
      g.disconnect();
      lpN?.disconnect();
      panN?.disconnect();
      const i = this.voices.indexOf(v);
      if (i >= 0) this.voices.splice(i, 1);
    };
    this.voices.push(v);
    this.lastStart.set(id, now);
    this.stats.played++;
    this.stats.peakVoices = Math.max(this.stats.peakVoices, this.voices.filter((x) => !x.dead).length);
    if (def.duck) this.duck(def.duck * clamp(level * 1.6, 0.3, 1), 0.2 + Math.min(1.5, buf.duration * 0.35));
  }

  duck(db: number, hold: number): void {
    const now = this.ctx.currentTime;
    if (db < this.duckDepth - 0.5 && now < this.duckUntil) {
      this.duckUntil = Math.max(this.duckUntil, now + hold * 0.5);
      return;
    }
    this.duckDepth = Math.max(db, now < this.duckUntil ? this.duckDepth : 0);
    this.duckUntil = Math.max(this.duckUntil, now + hold);
    const target = dbg(-this.duckDepth);
    for (const n of [this.musicDuck, this.musicWetDuck]) {
      n.gain.cancelScheduledValues(now);
      n.gain.setTargetAtTime(target, now, 0.03);
    }
  }

  // ------------------------------------------------------------ loops

  loop(id: LoopId, vol: number, pitch = 1): void {
    try {
      const def = loopDef(id);
      if (!def) return;
      const v = Number.isFinite(vol) ? clamp(vol, 0, 1.5) : 0;
      let lv = this.loops.get(id);
      if (!lv) {
        if (v <= 0.0005) return;
        lv = { id, def, target: v, pitch, cur: 0, src: null, f: null, g: null, m: 0.5, mt: 0.5, mNext: 0 };
        this.loops.set(id, lv);
        this.assets.want(`l:${id}`, 7);
        this.assets.pinned.add(`l:${id}`);
      }
      lv.target = v;
      lv.pitch = Number.isFinite(pitch) ? pitch : 1;
    } catch {
      /* noop */
    }
  }

  private updateLoops(dt: number): void {
    const ctx = this.ctx;
    const now = ctx.currentTime;
    for (const lv of this.loops.values()) {
      const key = `l:${lv.id}`;
      if (!lv.src) {
        const buf = this.assets.get(key);
        if (!buf || !this.running) {
          if (lv.target <= 0) {
            this.loops.delete(lv.id);
            this.assets.pinned.delete(key);
          }
          continue;
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const f = ctx.createBiquadFilter();
        f.type = lv.def.filter;
        f.Q.value = lv.def.q;
        f.frequency.value = lv.def.f(0, lv.pitch);
        const g = ctx.createGain();
        g.gain.value = 0;
        src.connect(f);
        f.connect(g);
        g.connect(lv.def.bus === 'amb' ? this.ambBus : this.sfxBus);
        src.playbackRate.value = lv.def.rate(lv.pitch);
        src.start(now, Math.random() * buf.duration * 0.9);
        lv.src = src;
        lv.f = f;
        lv.g = g;
      }
      const up = lv.target > lv.cur;
      lv.cur += (lv.target - lv.cur) * (1 - Math.exp(-dt / (up ? 0.3 : 0.45)));
      if (lv.target <= 0 && lv.cur < 0.003) lv.cur = 0;
      // modulation
      let gm = 1;
      let fm = 1;
      const mod = lv.def.mod;
      if (mod) {
        if (now >= lv.mNext) {
          lv.mt = Math.random();
          const speed = mod === 'flicker' ? 0.15 : mod === 'surge' ? 2.5 : 1.2 + 2.5 / (0.4 + lv.pitch);
          lv.mNext = now + speed * (0.5 + Math.random());
        }
        const tau = mod === 'flicker' ? 0.08 : mod === 'surge' ? 1.2 : 0.7;
        lv.m += (lv.mt - lv.m) * (1 - Math.exp(-dt / tau));
        if (mod === 'gust') {
          const depth = 0.3 + 0.45 * clamp(lv.pitch, 0, 1);
          gm = 1 - depth + depth * 1.4 * lv.m;
          fm = 0.6 + 0.9 * lv.m;
        } else if (mod === 'flicker') gm = 0.85 + 0.2 * lv.m;
        else gm = 0.8 + 0.3 * lv.m;
      }
      const level = dbg(lv.def.db) * lv.cur * gm;
      lv.g!.gain.setTargetAtTime(level, now, 0.05);
      lv.f!.frequency.setTargetAtTime(clamp(lv.def.f(lv.cur, lv.pitch) * fm, 40, 18000), now, 0.08);
      lv.src.playbackRate.setTargetAtTime(lv.def.rate(lv.pitch), now, 0.1);
      if (lv.target <= 0 && lv.cur === 0) {
        try {
          lv.src.stop(now + 0.15);
        } catch {
          /* noop */
        }
        const { src, f, g } = lv;
        src.onended = () => {
          src.disconnect();
          f?.disconnect();
          g?.disconnect();
        };
        this.loops.delete(lv.id);
        this.assets.pinned.delete(key);
      }
    }
  }

  // ------------------------------------------------------------ music & mix

  setMusic(state: MusicState, intensity?: number, theme?: ScoreTheme): void {
    try {
      if (theme) this.music.setTheme(theme);
      if (state !== this.music.state) this.prewarmFor(state);
      this.music.setState(state, intensity);
    } catch {
      /* noop */
    }
  }

  setStride(rate: number): void {
    this.music.setStride(rate);
  }

  hoofbeat(gait: number, beat: number): void {
    try {
      if (!this.running || this.muted) return;
      this.music.hoofbeat(gait, beat);
    } catch {
      /* noop */
    }
  }

  stinger(id: StingerId): void {
    try {
      if (!this.running || this.muted) return;
      this.music.stinger(id);
    } catch {
      /* noop */
    }
  }

  setVolumes(v: { master?: number; music?: number; sfx?: number; voice?: number; ambience?: number }): void {
    const f = (x: number | undefined, d: number) => (x === undefined || !Number.isFinite(x) ? d : clamp(x, 0, 2));
    this.vols.voice = f(v.voice, this.vols.voice);
    this.vols.master = f(v.master, this.vols.master);
    this.vols.music = f(v.music, this.vols.music);
    this.vols.sfx = f(v.sfx, this.vols.sfx);
    this.vols.ambience = f(v.ambience, this.vols.ambience);
    this.applyVolumes();
  }

  private applyVolumes(): void {
    const now = this.ctx.currentTime;
    const set = (p: AudioParam, v: number) => p.setTargetAtTime(v, now, 0.05);
    set(this.master.gain, this.muted ? 0 : this.vols.master * MASTER_TRIM);
    set(this.sfxBus.gain, this.vols.sfx);
    set(this.sfxFar.gain, this.vols.sfx);
    set(this.ambBus.gain, this.vols.ambience * AMB_TRIM);
    set(this.musicVol.gain, this.vols.music * MUSIC_TRIM);
    set(this.musicWetVol.gain, this.vols.music * MUSIC_TRIM);
    set(this.stingerVol.gain, this.vols.music * MUSIC_TRIM * 1.15);
  }

  setMuted(m: boolean): void {
    this.muted = !!m;
    this.applyVolumes();
  }

  setEnclosure(amount: number): void {
    const a = clamp(Number.isFinite(amount) ? amount : 0, 0, 1);
    this.enclosure = a;
    const now = this.ctx.currentTime;
    this.enclosureLP.frequency.setTargetAtTime(20000 * Math.pow(3000 / 20000, a), now, 0.25);
    this.revOpenIn.gain.setTargetAtTime(1 - a, now, 0.25);
    this.revBarrowIn.gain.setTargetAtTime(a * 2.6, now, 0.25);
  }

  update(dt: number): void {
    try {
      const d = Number.isFinite(dt) ? clamp(dt, 0, 0.25) : 0.016;
      const now = this.ctx.currentTime;
      if (this.running) this.music.update(d);
      this.updateLoops(d);
      if (this.pending.length) this.flushPending();
      // positional voices follow the moving listener
      for (const v of this.voices) {
        if (!v.pos || v.dead || v.end - now < 0.25) continue;
        const sp = this.spatial(v.def, v.pos[0], v.pos[1], v.pos[2]);
        v.g.gain.setTargetAtTime(v.base * sp.gain, now, 0.05);
        v.pan?.pan.setTargetAtTime(sp.pan, now, 0.05);
        v.lp?.frequency.setTargetAtTime(sp.lp, now, 0.05);
      }
      if (this.duckDepth > 0 && now > this.duckUntil) {
        this.duckDepth = 0;
        for (const n of [this.musicDuck, this.musicWetDuck]) n.gain.setTargetAtTime(1, now, 0.35);
      }
      this.assets.flush();
      this.assets.pump(3);
    } catch {
      /* noop */
    }
  }

  // ------------------------------------------------------------ debug

  tap(): AnalyserNode {
    if (!this.analyser) {
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 4096;
      this.out.connect(this.analyser);
    }
    return this.analyser;
  }

  /** Analyser on an internal node (debug only). */
  tapNode(n: AudioNode): AnalyserNode {
    const a = this.ctx.createAnalyser();
    a.fftSize = 4096;
    n.connect(a);
    return a;
  }
}

class NoopEngine implements AudioEngine {
  readonly ready = false;
  unlock(): void {}
  setListener(): void {}
  play(): void {}
  loop(): void {}
  setMusic(): void {}
  setStride(): void {}
  hoofbeat(): void {}
  stinger(): void {}
  setVolumes(): void {}
  setMuted(): void {}
  setEnclosure(): void {}
  update(): void {}
}

/** Safe to call before any gesture; never throws (no-op engine without Web Audio). */
export function createAudio(): AudioEngine {
  try {
    const w = globalThis as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
    const AC = w.AudioContext ?? w.webkitAudioContext;
    if (!AC) return new NoopEngine();
    let ctx: AudioContext;
    try {
      ctx = new AC({ latencyHint: 'interactive' });
    } catch {
      ctx = new AC();
    }
    return new Engine(ctx);
  } catch {
    return new NoopEngine();
  }
}

/**
 * The game's engine on an OfflineAudioContext, to render a ride that was logged frame by frame (a clip with sound:
 * tools/sound). Every asset is rendered on first use on this thread, so nothing waits for a worker; the caller
 * suspends the context at each frame's time, makes that frame's calls and update(dt), and resumes it.
 */
export function createOfflineAudio(ctx: OfflineAudioContext): AudioEngine {
  return new Engine(ctx as unknown as AudioContext, true);
}

/** Dev/test hooks (demo page, self-test). Null for the no-op engine. */
export function audioDebug(e: AudioEngine): {
  ctx: AudioContext;
  tap(): AnalyserNode;
  /** stereo analysers [L, R] on the final output */
  tapStereo(): [AnalyserNode, AnalyserNode];
  /** analyser before the limiter */
  tapPre(): AnalyserNode;
  /** analyser on the music bus (after volume/duck) */
  tapMusic(): AnalyserNode;
  limiterReduction(): number;
  /** called with every new sfx voice's output node */
  onVoice(fn: ((id: string, node: AudioNode) => void) | null): void;
  stats: { played: number; stolen: number; dropped: number; peakVoices: number };
  voices(): number;
  loops(): number;
  musicVoices(): number;
  assets(): { ready: number; pending: number; bytes: number; errors: number; worker: boolean };
  /** every rendered buffer held now and the page memory it takes, bytes (32-bit float a sample a channel) */
  sizes(): Array<[string, number]>;
  has(key: string): boolean;
  want(key: string, prio: number): void;
  /** a running loop's own output (its gain), null until it has started (listening page) */
  loopNode(id: LoopId): AudioNode | null;
  /** the current music state's own section bus, null at 'none' (listening page) */
  musicNode(): { state: MusicState; node: AudioNode } | null;
  /** the stingers' bus (listening page) */
  stingerNode(): AudioNode;
} | null {
  if (!(e instanceof Engine)) return null;
  return {
    ctx: e.ctx,
    tap: () => e.tap(),
    tapStereo: () => {
      const sp = e.ctx.createChannelSplitter(2);
      e.out.connect(sp);
      const l = e.ctx.createAnalyser();
      const r = e.ctx.createAnalyser();
      l.fftSize = r.fftSize = 4096;
      sp.connect(l, 0);
      sp.connect(r, 1);
      return [l, r];
    },
    tapPre: () => e.tapNode(e.master),
    tapMusic: () => e.tapNode(e.musicVol),
    limiterReduction: () => e.limiter.reduction,
    onVoice: (fn) => {
      e.voiceTap = fn;
    },
    stats: e.stats,
    voices: () => e.voices.filter((v) => !v.dead).length,
    loops: () => e.loops.size,
    musicVoices: () => e.music.voices.length,
    assets: () => ({ ready: e.assets.map.size, pending: e.assets.pending, bytes: e.assets.bytes, errors: e.assets.errors, worker: !!e.assets.worker }),
    sizes: () => [...e.assets.map].map(([k, v]) => [k, v.bytes] as [string, number]),
    has: (k) => e.assets.has(k),
    want: (k, p) => e.assets.want(k, p),
    loopNode: (id) => e.loops.get(id)?.g ?? null,
    musicNode: () => (e.music.cur ? { state: e.music.cur.state, node: e.music.cur.bus } : null),
    stingerNode: () => e.stingerVol,
  };
}
