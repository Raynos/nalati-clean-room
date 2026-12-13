// The sound of the corner (order 2.11; V2-PLAN 8, "The sound"). Three parts,
// none of which keeps a clock of its own:
//
//  - Hoofbeats: each hoof is heard on the step the gait model puts it down
//    (Steed.onFootfall, src/actors/gait.ts), at that foot, on the ground under
//    that foot: grass, gravel, the road, the ford's water, the bridge's
//    boards. The gait shapes it as it is played (a walk sets a foot down, a
//    gallop strikes), so every gait on every ground costs one recipe a
//    ground. The same footfall gives the score its beat (AudioEngine.hoofbeat):
//    the dombra's part is played by riding.
//  - warn(): a warning is one play call that names its warning, and the same
//    call puts its seen twin on screen (src/ui/twins.ts), so the two are in
//    the same frame whether the phone is muted or not.
//  - CornerSound: the job's own sounds. The flock bleats, more as it is
//    pressed, and splashes as it wades the ford. Three warnings: the lent
//    mare blows at the wolf a second after her ears have gone to him (7.6: her
//    ears come first, then any mark); the wolf growls as he stands up out of
//    his grass; a ewe that breaks away cries as she goes.
//
// Wind and water need nothing here: the one wind's loop and the river's are
// mixed by the game where the rider stands (game.ts), and the corner is in
// their reach.

import type { AudioEngine, PlayOpts, SfxId } from '../audio/audio.ts';
import { LH, RH, footfall, type FootEvent } from '../actors/gait.ts';
import type { TwinKind } from '../ui/twins.ts';

/**
 * The corner's sound draws its chances from its own stream: the game's seeded stream (?media, the replays, the
 * swarm) keeps exactly the draws it had, whatever is heard.
 */
function stream(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The grounds a hoof is heard on. The corner has five: grass, gravel, road, water (the ford), wood (the bridge). */
export type Ground = 'grass' | 'gravel' | 'stone' | 'road' | 'water' | 'wood';

export const HOOF_SOUND: Record<Ground, SfxId> = {
  grass: 'hoof_grass',
  gravel: 'hoof_gravel',
  stone: 'hoof_stone',
  road: 'hoof_dirt',
  water: 'hoof_water',
  wood: 'hoof_wood',
};

/** What a place's ground is made of, as the world says it (World.surface, wade, props.deckAt). */
export interface GroundSample {
  /** a deck stands here (the bridge) */
  deck: boolean;
  /** water to wade through here, m (none on a deck) */
  wade: number;
  gravel: number;
  rock: number;
  road: number;
}

/** The ground a hoof comes down on: a deck's boards, then water over the hoof, then gravel or rock, then road. */
export function groundOf(s: GroundSample): Ground {
  if (s.deck) return 'wood';
  if (s.wade > 0.03) return 'water';
  if (s.gravel > 0.5) return 'gravel';
  if (s.rock > 0.5) return 'stone';
  if (s.road > 0.5) return 'road';
  return 'grass';
}

/**
 * A hoof at each gait, as it is played: its level, its pitch, and how much a hind foot is lighter than a fore. A walk
 * sets the foot down, a gallop strikes with the horse's weight behind it. Index 0 is a stand (a foot shifted).
 * Starting values (order 2.11); the tuned ones go in docs/FEEL.md.
 */
export const GAIT_HOOF: ReadonlyArray<{ vol: number; pitch: number; hind: number }> = [
  { vol: 0.32, pitch: 1.04, hind: 1 },
  { vol: 0.46, pitch: 1.03, hind: 0.9 },
  { vol: 0.64, pitch: 1.0, hind: 0.9 },
  { vol: 0.82, pitch: 0.97, hind: 0.92 },
  { vol: 1.0, pitch: 0.94, hind: 0.95 },
];
/** a landing from a jump, on top of the gallop's weight */
export const LANDING_VOL = 1.2;

/**
 * The beat a foot's fall is in its stride: 0 at the stride's first foot, counting the feet that come down together
 * (the trot's diagonal pair, the canter's middle pair) as one beat. Walk 4 beats, trot 2, canter 3, gallop 4.
 */
export function beatOf(gait: number, lead: number, foot: number): number {
  if (gait < 1 || gait > 4) return 0;
  const phases: number[] = [];
  for (let f = 0; f < 4; f++) phases.push(footfall(gait, lead, 1, f));
  const mine = phases[foot];
  const distinct = [...new Set(phases.map((p) => Math.round(p * 100)))].sort((a, b) => a - b);
  return distinct.indexOf(Math.round(mine * 100));
}

/** A foot down farther than this from its beat, a share of the stride, was set down again (no beat of its own). */
const REPLANT = 0.05;

/** The beats a stride has at each gait. */
export const BEATS = [0, 4, 2, 3, 4];

/** One hoof heard: what the hoofbeats played for a footfall (kept for tests and tools). */
export interface HoofHeard {
  foot: number;
  gait: number;
  beat: number;
  ground: Ground;
  id: SfxId;
  x: number;
  y: number;
  z: number;
  vol: number;
  /** set down again off its beat */
  again: boolean;
}

export class Hoofbeats {
  private audio: AudioEngine;
  private ground: (x: number, z: number) => Ground;
  /** the last beat handed to the score, and when (a pair down together is one beat) */
  private lastBeat = -1;
  private lastBeatT = -9;
  private t = 0;
  /** every hoof heard, in order (the last 64) */
  readonly heard: HoofHeard[] = [];
  count = 0;
  /** feet set down again off their beat */
  again = 0;
  /** the ridden horse plays the score's dombra; a horse no one rides does not */
  ridden = false;
  private rnd = stream(0x40f);

  constructor(audio: AudioEngine, ground: (x: number, z: number) => Ground) {
    this.audio = audio;
    this.ground = ground;
  }

  /** The time, s: call once a frame before the steed's step (a pair's two feet in one frame are one beat). */
  tick(dt: number): void {
    this.t += dt;
  }

  /**
   * A footfall of the gait model, as it happens: a foot down is heard now, where it came down. A foot that had to be
   * set down again off its beat (the ground fell away under it: a bank, the bridge's end) is heard, lighter, and
   * gives the score no beat.
   */
  footfall(e: FootEvent, lead: number, dir = 1): void {
    if (!e.down) return;
    const ground = this.ground(e.x, e.z);
    const id = HOOF_SOUND[ground];
    const g = GAIT_HOOF[Math.max(0, Math.min(4, e.gait))];
    const hind = e.foot === LH || e.foot === RH;
    const due = e.gait >= 1 && e.gait <= 4 ? footfall(e.gait, lead, dir, e.foot) : 0;
    const off = Math.abs(e.phase - due - Math.round(e.phase - due));
    const again = e.gait >= 1 && !e.landing && off > REPLANT;
    const vol = (e.landing ? LANDING_VOL : g.vol) * (hind ? g.hind : 1) * (again ? 0.55 : 1);
    const o: PlayOpts = { x: e.x, y: e.y, z: e.z, vol, pitch: g.pitch * (0.97 + this.rnd() * 0.06) };
    this.audio.play(id, o);
    const beat = beatOf(e.gait, lead, e.foot);
    this.count++;
    this.heard.push({ foot: e.foot, gait: e.gait, beat, ground, id, x: e.x, y: e.y, z: e.z, vol, again });
    if (this.heard.length > 64) this.heard.shift();
    if (again) this.again++;
    if (!this.ridden || e.gait < 1 || again) return;
    // the score's beat: once a beat, not once a foot
    if (beat === this.lastBeat && this.t - this.lastBeatT < 0.12) return;
    this.lastBeat = beat;
    this.lastBeatT = this.t;
    this.audio.hoofbeat(e.gait, beat);
  }
}

// ---------------------------------------------------------------- warnings

/** Where a warning's twin is put up (src/ui/twins.ts Twins). */
export interface TwinSink {
  show(kind: TwinKind, x: number, y: number, z: number): void;
  follow(kind: TwinKind, x: number, y: number, z: number): void;
}

/** Play a warning and put its twin on screen, in one call: the sound and the mark are always in the same frame. */
export function warn(audio: AudioEngine, twins: TwinSink, kind: TwinKind, id: SfxId, x: number, y: number, z: number, o: PlayOpts = {}): void {
  audio.play(id, { ...o, x, y, z, warn: kind });
  twins.show(kind, x, y, z);
}

// ---------------------------------------------------------------- the corner

/** What the corner's sound reads of the job (src/play/corner-job.ts CornerJob). */
export interface JobView {
  sheep: ReadonlyArray<{ id: number; x: number; z: number; speed: number; alert: number; panic: number; out: boolean }>;
  wolf: { x: number; z: number; active: boolean };
  wolfState: 'lie' | 'show' | 'run' | 'gone';
  broke: ReadonlyArray<{ id: number }>;
  mareAttends(r: { x: number; z: number }): boolean;
}

/** What the corner's sound reads of the world and the mare. */
export interface CornerWorld {
  ground(x: number, z: number): number;
  wade(x: number, z: number): number;
  /** the mare (the game's steed), and where her head is */
  mare: { x: number; z: number };
  mareHead(): { x: number; y: number; z: number };
}

/** The corner's own sounds. Starting values (order 2.11). */
export const CORNER_SOUND = {
  /** a ewe's bleats a second: grazing, alert (head up), and in a scatter */
  bleat: { graze: 1 / 30, alert: 1 / 9, panic: 1 / 2.5 },
  /** the flock is heard as a few: no more than this many bleats in this long, s */
  bleatGap: 0.45,
  /** a wading ewe's splashes: one a step, every this long at a walk, s, and faster as she goes faster */
  wade: { depth: 0.05, step: 0.5, min: 0.18 },
  /** the mare blows this long after her ears go to him, s; and not again for this long, s */
  mareAfter: 1.0,
  mareAgain: 20,
};

export class CornerSound {
  private audio: AudioEngine;
  private twins: TwinSink;
  private w: CornerWorld;
  private job: JobView;
  private seenBroke = 0;
  private wolfWas: JobView['wolfState'];
  private heedT = 0;
  private mareT = -999;
  private t = 0;
  private bleatT = 0;
  private wadeT = new Map<number, number>();
  /** each ewe's voice: her own pitch */
  private voice = new Map<number, number>();
  private rnd = stream(0x5ee9);
  /** the warnings sounded, in order: [kind, time s] */
  readonly warned: Array<[TwinKind, number]> = [];

  constructor(audio: AudioEngine, twins: TwinSink, w: CornerWorld, job: JobView) {
    this.audio = audio;
    this.twins = twins;
    this.w = w;
    this.job = job;
    this.wolfWas = job.wolfState;
    this.seenBroke = job.broke.length;
  }

  private warn(kind: TwinKind, id: SfxId, x: number, y: number, z: number, o: PlayOpts = {}): void {
    warn(this.audio, this.twins, kind, id, x, y, z, o);
    this.warned.push([kind, this.t]);
  }

  /** Once a frame, after the job's step. */
  update(dt: number): void {
    if (dt <= 0) return;
    this.t += dt;
    const J = this.job;
    const W = this.w;
    const C = CORNER_SOUND;
    const at = (x: number, z: number, up: number): [number, number, number] => [x, W.ground(x, z) + up, z];

    // ---- the wolf stands up out of his grass: he growls (the job's own warning)
    if (J.wolfState !== this.wolfWas) {
      if (this.wolfWas === 'lie' && J.wolfState === 'show') this.warn('wolf', 'wolf_growl', ...at(J.wolf.x, J.wolf.z, 0.6), { vol: 1 });
      this.wolfWas = J.wolfState;
    }
    if (J.wolf.active) this.twins.follow('wolf', ...at(J.wolf.x, J.wolf.z, 0.6));

    // ---- the mare's ears go to him first; a second later she blows at him
    if (J.mareAttends(W.mare)) this.heedT += dt;
    else this.heedT = 0;
    if (this.heedT >= C.mareAfter && this.t - this.mareT > C.mareAgain) {
      this.mareT = this.t;
      const h = W.mareHead();
      this.warn('mare', 'snort', h.x, h.y, h.z, { vol: 1 });
    }

    // ---- a ewe breaks away: she cries as she goes (a retry puts the list back as it was)
    if (J.broke.length < this.seenBroke) this.seenBroke = J.broke.length;
    while (this.seenBroke < J.broke.length) {
      const b = J.broke[this.seenBroke++];
      const a = J.sheep.find((q) => q.id === b.id);
      if (a) this.warn('ewe', 'sheep_bleat', ...at(a.x, a.z, 0.6), { vol: 1.2, pitch: 1.22 });
    }
    for (let i = 0; i < J.broke.length; i++) {
      const a = J.sheep.find((q) => q.id === J.broke[i].id);
      if (a && i === J.broke.length - 1) this.twins.follow('ewe', ...at(a.x, a.z, 0.6));
    }

    // ---- the flock: a bleat now and then, more as they are pressed; and splashes in the ford
    this.bleatT -= dt;
    for (const a of J.sheep) {
      if (a.out) continue;
      const rate = a.panic > 0 ? C.bleat.panic : a.alert > 0.5 ? C.bleat.alert : C.bleat.graze;
      if (this.bleatT <= 0 && this.rnd() < rate * dt) {
        this.bleatT = C.bleatGap;
        let p = this.voice.get(a.id);
        if (p === undefined) this.voice.set(a.id, (p = 0.88 + ((a.id * 0.618) % 1) * 0.3));
        this.audio.play('sheep_bleat', { x: a.x, y: W.ground(a.x, a.z) + 0.6, z: a.z, vol: a.alert > 0.5 ? 0.9 : 0.65, pitch: p });
      }
      if (W.wade(a.x, a.z) > C.wade.depth && a.speed > 0.25) {
        const left = (this.wadeT.get(a.id) ?? this.rnd() * C.wade.step) - dt;
        if (left <= 0) {
          this.audio.play('step_water', { x: a.x, y: W.ground(a.x, a.z), z: a.z, vol: Math.min(1, 0.45 + a.speed * 0.15), pitch: 1.25 + this.rnd() * 0.15 });
          this.wadeT.set(a.id, Math.max(C.wade.min, C.wade.step / Math.max(1, a.speed / 0.9)));
        } else this.wadeT.set(a.id, left);
      } else this.wadeT.delete(a.id);
    }
  }
}
