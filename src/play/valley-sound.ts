// The sound of the valley (docs/V2-BUILD.md order 5.13b): the air of each place by the hour. The river and the
// stream are heard by their own distance (game.ts); this is the rest of the valley's air, each place's beds by the
// part of the day:
//
//   marsh    Heron Marsh: frogs that wake at dusk, the reeds always
//   meadow   the open grass below the ridges: grasshoppers in the sun, crickets at night, larks by day
//   ridge    high ground: the wind up there, no insects, fewer birds
//   camp     among the yurts (opening-sound.ts campAir): it takes the place of the meadow there
//
// Then the rest of 5.13b: each call's sign, heard from three hundred metres (SignSound); the races and kokpar
// (RideSound); the riders' answers to a gesture, voiced (GESTURE_VOICE); and which act's score plays (scoreTheme).
//
// tests/valley-sound.test.ts walks each place at each hour and fails on a silent one, and walks every sign, every
// moment of a race and a match, every gesture and both acts' scores.

import { falloff, type AudioEngine, type LoopId, type SfxId, type StingerId } from '../audio/audio.ts';
import type { ScoreTheme } from '../audio/music.ts';
import type { TimePhase } from '../game/contract.ts';
import type { GestureKind } from '../game/data/riders.ts';
import type { QuestStatus } from '../game/logic.ts';
import type { CallSign, CallState, SignKind } from './calls.ts';
import type { FinishResult, KokparCue, RidingHost } from './riding-types.ts';
import { POIS } from '../world/layout.ts';
import { campAir, campNear } from './opening-sound.ts';

/** The beds this file sets. game.ts sets each once a frame, from here only. */
export const VALLEY_BEDS = ['marsh', 'meadow_insects', 'birds_day', 'crickets_night', 'wind_high', 'camp_life'] as const satisfies readonly LoopId[];
export type ValleyBed = (typeof VALLEY_BEDS)[number];
export type ValleyAir = Record<ValleyBed, number>;

export type Place = 'marsh' | 'meadow' | 'ridge' | 'camp';

/** Each place's beds at each part of the day, 0 to 1, where it is all that place. */
export const PLACE_AIR: Record<Exclude<Place, 'camp'>, Record<TimePhase, Partial<ValleyAir>>> = {
  marsh: {
    dawn: { marsh: 0.5, birds_day: 0.45 },
    day: { marsh: 0.2, birds_day: 0.35, meadow_insects: 0.2 },
    dusk: { marsh: 0.9, crickets_night: 0.3 },
    night: { marsh: 1, crickets_night: 0.35 },
  },
  meadow: {
    dawn: { birds_day: 0.5 },
    day: { birds_day: 0.4, meadow_insects: 0.55 },
    dusk: { crickets_night: 0.45, meadow_insects: 0.15 },
    night: { crickets_night: 0.5 },
  },
  ridge: {
    dawn: { wind_high: 0.5, birds_day: 0.2 },
    day: { wind_high: 0.45, birds_day: 0.15 },
    dusk: { wind_high: 0.55 },
    night: { wind_high: 0.6, crickets_night: 0.1 },
  },
};

const MARSH = POIS.find((p) => p.id === 'reed_marsh')!;

/** How much of a place is the marsh: 1 in its reeds, 0 from 50 m past them. */
export function marshNear(x: number, z: number): number {
  const d = Math.hypot(x - MARSH.x, z - MARSH.z) - MARSH.r;
  return Math.min(1, Math.max(0, 1 - d / 50));
}

/**
 * How much of a place is the ridge, by the ground's height (m; the valley floor is 0 to 6): none under 20 m, all of it
 * from 60 m. The Rim is a fifth ridge, the Running Ground two thirds, the crags all of it.
 */
export function ridgeNear(height: number): number {
  return Math.min(1, Math.max(0, (height - 20) / 40));
}

/**
 * The valley's air at a place and a part of the day.
 * `height`: the ground's height there. The camp, the marsh and the ridge each take their share; the meadow has the rest.
 */
export function valleyAir(phase: TimePhase, x: number, z: number, height: number): ValleyAir {
  const camp = campNear(x, z);
  const marsh = marshNear(x, z) * (1 - camp);
  const ridge = ridgeNear(height) * (1 - camp) * (1 - marsh);
  const meadow = Math.max(0, 1 - camp - marsh - ridge);
  const air: ValleyAir = { marsh: 0, meadow_insects: 0, birds_day: 0, crickets_night: 0, wind_high: 0, camp_life: 0 };
  const add = (beds: Partial<ValleyAir>, w: number): void => {
    for (const k of VALLEY_BEDS) air[k] += (beds[k] ?? 0) * w;
  };
  add(PLACE_AIR.marsh[phase], marsh);
  add(PLACE_AIR.ridge[phase], ridge);
  add(PLACE_AIR.meadow[phase], meadow);
  // the camp brings its own (and its birds and crickets hold over the steppe's)
  const c = campAir(phase, camp);
  air.camp_life = c.camp_life;
  air.birds_day = Math.max(air.birds_day, c.birds_day * camp);
  air.crickets_night = Math.max(air.crickets_night, c.crickets_night * camp);
  return air;
}

// ---------------------------------------------------------------- the calls' signs, heard from three hundred metres

/**
 * Each sign's sound (order 5.4: a call's sign is seen or heard from SIGN_RANGE): what is played where the call is,
 * and how often while its sign is up. Each is heard at SIGN_RANGE at least as loud as a wolf's howl from there, the
 * far sound the valley already had (tests/valley-sound.test.ts reads the engine's own falloff at that distance).
 *
 *   horn    the wolves at the flock, the storm front: the herdsman's horn, from the corral or the Horse-Master's yurt
 *   dust    the stampede: the herd's thunder under the dust (a bed, by distance) and a far whinny out of it
 *   smoke   the ambush on the Kings Road: the caravan men's shout for help
 *   birds   the procession of the dead: the crows that rise as the host passes
 */
export interface SignSoundDef {
  sfx: SfxId;
  /** seconds between, while the sign is up (the first as it goes up) */
  every: number;
  vol: number;
  /** over the ground, m */
  lift: number;
  /** a bed under it, heard by distance (loops have no place of their own): its level falls as a one-shot's would */
  bed?: { loop: LoopId; ref: number; max: number; vol: number };
}

export const SIGN_SOUND: Record<SignKind, SignSoundDef> = {
  horn: { sfx: 'horn_start', every: 20, vol: 1.25, lift: 2 },
  dust: { sfx: 'whinny_far', every: 9, vol: 1.4, lift: 1.6, bed: { loop: 'stampede', ref: 30, max: 650, vol: 1 } },
  smoke: { sfx: 'man_call', every: 12, vol: 1.1, lift: 1.7 },
  birds: { sfx: 'crow_flock', every: 14, vol: 1.2, lift: 12 },
};

/** The beds the signs set (game.ts sets each once a frame through SignSound, from here only). */
export const SIGN_BEDS: readonly LoopId[] = [...new Set(Object.values(SIGN_SOUND).flatMap((d) => (d.bed ? [d.bed.loop] : [])))];

/** Where a call's sign is heard from now: the herd's front, the caravan, the column's head, else where it went up. */
export function signWhere(sign: CallSign, on: CallState | null): { x: number; z: number } {
  if (on && on.id === sign.id) {
    if (on.kind === 'stampede') return on.front;
    if (on.kind === 'caravan') return on.caravan;
    if (on.kind === 'procession' && on.column.length) return on.column[0];
  }
  return sign;
}

type Sink = Pick<AudioEngine, 'play' | 'loop'>;

/** Plays the sign of the call that is up (Calls.sign), each frame. */
export class SignSound {
  private id = '';
  private wait = 0;
  private readonly audio: Sink;
  private readonly ground: (x: number, z: number) => number;

  constructor(audio: Sink, ground: (x: number, z: number) => number) {
    this.audio = audio;
    this.ground = ground;
  }

  /** `lx, lz`: where the listener is (for the beds; the one-shots fall off in the engine). */
  update(dt: number, sign: CallSign | null, on: CallState | null, lx: number, lz: number): void {
    const def = sign ? SIGN_SOUND[sign.kind] : null;
    const at = sign ? signWhere(sign, on) : null;
    for (const loop of SIGN_BEDS) {
      const bed = def?.bed && def.bed.loop === loop ? def.bed : null;
      this.audio.loop(loop, bed && at ? falloff(bed, Math.hypot(at.x - lx, at.z - lz)) * bed.vol : 0);
    }
    if (!sign || !def || !at) {
      this.id = '';
      return;
    }
    if (sign.id !== this.id) {
      this.id = sign.id;
      this.wait = 0;
    }
    this.wait -= dt;
    if (this.wait > 0) return;
    this.wait += def.every;
    this.audio.play(def.sfx, { x: at.x, y: this.ground(at.x, at.z) + def.lift, z: at.z, vol: def.vol });
  }
}

// ---------------------------------------------------------------- the races and kokpar

/**
 * The races' and kokpar's sounds (5.13b): every moment Riding tells the game of (RidingHost's on* for the courses
 * and the match) has its sound here. game.ts hands each to RideSound, which plays it.
 */
export const RIDE_SOUND = {
  /** 3, 2, 1: a tick; 0: the start, the horn on a course and the whistle at kokpar */
  count: 'countdown' as SfxId,
  go: { race: 'horn_start' as SfxId, kokpar: 'whistle' as SfxId },
  checkpoint: 'checkpoint' as SfxId,
  missed: 'ui_error' as SfxId,
  /** over the line: the finish, the crowd if he medalled, and the stinger */
  finish: 'finish' as SfxId,
  crowd: 'crowd_cheer' as SfxId,
  stinger: { medal: 'medal' as StingerId, none: 'quest_done' as StingerId },
  abort: 'ui_error' as SfxId,
  /** kokpar's moments, at the goat (x, z) */
  cue: {
    whistle: { sfx: 'whistle', vol: 1 },
    grab: { sfx: 'kokpar_grab', vol: 1 },
    steal: { sfx: 'kokpar_grab', vol: 1, also: 'crowd_cheer' },
    goal: { sfx: 'kokpar_score', vol: 1, also: 'crowd_cheer' },
    lost: { sfx: 'kokpar_grab', vol: 0.7, also: 'ui_error' },
    end: { sfx: 'whistle', vol: 1, also: 'crowd_cheer' },
    edge: { sfx: 'whistle', vol: 0.8 },
  } satisfies Record<KokparCue, { sfx: SfxId; vol: number; also?: SfxId }>,
};

type RideSink = Pick<AudioEngine, 'play' | 'stinger'>;

/** The races' and kokpar's sounds, by RidingHost's own names: game.ts's host calls each from its own. */
export class RideSound implements Pick<RidingHost, 'onCountdown' | 'onCheckpoint' | 'onMissed' | 'onFinish' | 'onAbort' | 'onCue'> {
  private readonly audio: RideSink;
  private readonly ground: (x: number, z: number) => number;

  constructor(audio: RideSink, ground: (x: number, z: number) => number) {
    this.audio = audio;
    this.ground = ground;
  }

  onCountdown(activity: string, n: number): void {
    if (n > 0) this.audio.play(RIDE_SOUND.count);
    else this.audio.play(activity === 'kokpar' ? RIDE_SOUND.go.kokpar : RIDE_SOUND.go.race, { vol: 0.8 });
  }

  onCheckpoint(): void {
    this.audio.play(RIDE_SOUND.checkpoint);
  }

  onMissed(): void {
    this.audio.play(RIDE_SOUND.missed);
  }

  onFinish(r: FinishResult): void {
    this.audio.play(RIDE_SOUND.finish);
    if (r.medal !== 'none') this.audio.play(RIDE_SOUND.crowd, { vol: 0.7 });
    this.audio.stinger(r.medal === 'none' ? RIDE_SOUND.stinger.none : RIDE_SOUND.stinger.medal);
  }

  onAbort(): void {
    this.audio.play(RIDE_SOUND.abort);
  }

  onCue(name: KokparCue, x: number, z: number): void {
    const c: { sfx: SfxId; vol: number; also?: SfxId } = RIDE_SOUND.cue[name];
    if (!c) return;
    const y = this.ground(x, z) + 1.2;
    this.audio.play(c.sfx, { x, y, z, vol: c.vol });
    // the crowd at the field's edge, and his own miss heard close
    if (c.also) this.audio.play(c.also, c.also === 'crowd_cheer' ? { vol: 0.6 } : { vol: 0.5 });
  }
}

// ---------------------------------------------------------------- the greetings

/**
 * A rider's answer to the player's gesture (order 5.1), voiced: a voice and not a word (V2-BUILD, "Generated voice":
 * speech is used only if it passes section 6's measures, which are not installed here, so the words stay as text).
 * The greeting and the thanks are a warm "hey-o", the point a short "hm", the raised whip a shout.
 */
export const GESTURE_VOICE: Record<GestureKind, { sfx: SfxId; vol: number; pitch: number }> = {
  greet: { sfx: 'man_greet', vol: 1, pitch: 1 },
  thanks: { sfx: 'man_greet', vol: 0.9, pitch: 0.94 },
  point: { sfx: 'man_greet', vol: 0.85, pitch: 1.06 },
  whip: { sfx: 'man_call', vol: 0.45, pitch: 1.05 },
};

/** Voice a rider's answer, where he is. */
export function voiceAnswer(audio: Pick<AudioEngine, 'play'>, kind: GestureKind, x: number, y: number, z: number): void {
  const v = GESTURE_VOICE[kind];
  audio.play(v.sfx, { x, y: y + 2.2, z, vol: v.vol, pitch: v.pitch });
}

// ---------------------------------------------------------------- the score

/** The first act's chapters (V2-PLAN 7: "The rider", chapters 1 to 4). */
export const FIRST_ACT = ['mq_arrival', 'mq_wolves', 'mq_horse', 'mq_bow'] as const;

/** The act whose score plays (music.ts THEMES): the first act's, until its four chapters are done; then the valley's. */
export function scoreTheme(questState: (id: string) => QuestStatus): ScoreTheme {
  return FIRST_ACT.every((id) => questState(id) === 'done') ? 'valley' : 'rider';
}
