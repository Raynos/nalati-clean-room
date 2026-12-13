// The sound and score of the later acts (docs/V2-BUILD.md orders 6.9a, 7.9a, 8.9a), as the opening's (4.9b,
// opening-sound.ts) and the valley's (5.13b, valley-sound.ts): no event of an act's chapters without a sound, each
// warning with its twin on screen, and the act's own score while one of its chapters is under way.
//
//   the signs   chapters 5 to 8: the leopards; the stones waking; the men in red, mounted and thrown; the lance and
//               the axe; the camp on the move, its camels, loads and riders' calls; the second act's score
//
// What a chapter's job tells the game (its onEvent: mares.ts, move-up.ts, ...) is heard through JOB_SOUND; an
// enemy's cue (ai/*.ts w.cue) through cueSound, which combat.ts plays; a body's voice through opening-sound.ts VOICE.
// A chapter whose job is not in yet has no row: tests/signs-sound.test.ts reads each job's events from its source
// and fails on one without a sound, and names the jobs it did not find.

import type { Archetype } from '../game/contract.ts';
import type { QuestStatus } from '../game/logic.ts';
import type { AudioEngine, SfxId, StingerId } from '../audio/audio.ts';
import type { ScoreTheme } from '../audio/music.ts';
import type { UpEvent } from '../game/move-up.ts';

// ---------------------------------------------------------------- the acts and their scores

/** Each later act's chapters (V2-PLAN 7's table), by their quest ids. */
export const ACTS: Partial<Record<ScoreTheme, readonly string[]>> = {
  // 5 The Lotus Ride, 6 Wings Over the Field, 7 Riders in Red, 8 When the Stones Wake
  signs: ['mq_courier', 'mq_eagle', 'ch7_mares', 'mq_stones'],
};

/**
 * The act whose score plays: a later act's while one of its chapters is under way (started, not done), else `open`
 * (valley-sound.ts scoreTheme: the first act's until it is done, then the open valley's between chapters).
 */
export function actTheme(questState: (id: string) => QuestStatus, open: ScoreTheme): ScoreTheme {
  for (const [theme, ids] of Object.entries(ACTS) as Array<[ScoreTheme, readonly string[]]>) {
    if (ids.some((id) => questState(id) === 'active')) return theme;
  }
  return open;
}

// ---------------------------------------------------------------- the enemies' cues

/**
 * What an enemy's cue sounds like (ai/*.ts w.cue and engage), by its body. Each has its twin on screen where
 * combat.ts plays it (its dust, shock, flash or particles), or is a voice under a telegraph already up.
 */
export const CUE_SFX: Record<string, SfxId> = {
  howl: 'wolf_howl', wake: 'stone_wake', petrify: 'stone_crumble', slam: 'stone_slam', stomp: 'giant_step', rise: 'wight_moan',
  warcry: 'khan_roar', wail: 'ghost_wail', horn: 'horn_start', fade: 'spirit_release', appear: 'ghost_wail', dissolve: 'spirit_release',
  roar: 'giant_roar', kneel: 'giant_slam', phase2: 'khan_roar', phase3: 'khan_laugh', gale: 'thunder_far', lightning: 'lightning_crack',
  pillar: 'stone_slam', awaken: 'gold_shatter', summon: 'wight_rattle', gold_wave: 'gold_shatter',
  // a man in red thrown from his horse (order 6.4b): he hits the ground
  thrown: 'man_fall',
  // the Guardian's gore that missed (order 8.3): carried on into the vault, he stands blowing
  winded: 'snort',
};

/** The cue's sound for this body: a leopard's roar is its own, a raider's war cry is the horn, a stone stamps. */
export function cueSound(name: string, arch: Archetype): SfxId | undefined {
  if (name === 'roar' && arch === 'leopard') return 'leopard_roar';
  if (name === 'roar' && arch === 'khan') return 'khan_roar';
  if (name === 'warcry' && arch === 'raider') return 'horn_start';
  if (name === 'warcry' && arch === 'ghostRider') return 'ghost_wail';
  if (name === 'stomp' && arch === 'stone') return 'stone_step';
  return CUE_SFX[name];
}

// ---------------------------------------------------------------- what the chapters' jobs tell the game

/** A sound for a job's event: a one-shot where the rider is (or at `at`), a stinger, or both. */
export interface ActSoundDef {
  sfx?: SfxId;
  vol?: number;
  stinger?: StingerId;
}

/**
 * Each chapter job's events (the name before any ':'), and their sound. Jobs and the chapter they belong to:
 *   mares   chapter 7, the stolen mares (mares.ts)
 *   moveUp  the camp on the move (order 6.6, move-up.ts UpEvent)
 */
export const JOB_SOUND: Record<string, Record<string, ActSoundDef>> = {
  mares: {
    // the horn at the camp at night; the game plays the dusk stinger with it
    horn: { sfx: 'horn_start', vol: 1 },
    caught: { sfx: 'whinny_far', vol: 1 },
    cut: { sfx: 'neigh', vol: 0.8 },
    turned: { sfx: 'man_call', vol: 0.7 },
    kept: { sfx: 'man_call', vol: 0.8 },
    again: { sfx: 'man_call', vol: 1 },
    camp: { sfx: 'wolf_growl', vol: 0.9 },
    loose: { sfx: 'whinny_far', vol: 1 },
    karabas: { sfx: 'whistle', vol: 1 },
    // the plaque taken from his tent
    plaque: { sfx: 'pickup_rare', vol: 0.9 },
    home: { stinger: 'quest_done' },
  },
  moveUp: {
    // the riders' calls: at the crossroads and above the brink the camp's men call the warning down the line
    cross: { sfx: 'man_call', vol: 1 },
    brink: { sfx: 'man_call', vol: 0.9 },
    behind: { sfx: 'sheep_bleat', vol: 1 },
    lost: { sfx: 'sheep_bleat', vol: 0.6 },
    arrived: { sfx: 'sheep_bleat', vol: 0.5 },
    done: { stinger: 'discover' },
  },
};

/** The event's name in JOB_SOUND: a string's part before ':', a move's type. */
export const eventName = (e: string | UpEvent): string => (typeof e === 'string' ? e.split(':')[0] : e.type);

type Sink = Pick<AudioEngine, 'play' | 'stinger'>;

/**
 * The camp on the move, heard (order 6.9a): the string of loads groans and creaks as it walks, a camel now and then,
 * from the nearest load; the riders call to one another along it.
 */
export const COLUMN = {
  /** seconds between a load's creak, a camel's groan and a rider's call, at the nearest */
  creak: 1.6,
  camel: 7,
  call: 11,
  /** how many loads the string has, and how near (m) a load is heard from */
  loads: 6,
  near: 120,
};

/** The move as ColumnSound reads it (move-up.ts MoveUp). */
export interface Column {
  done: boolean;
  loadAt(k: number): { x: number; z: number };
}

/** Plays the chapters' jobs' events and the moving camp. game.ts hands each job's onEvent and the move to it. */
export class ActSound {
  private readonly audio: Sink;
  private readonly ground: (x: number, z: number) => number;
  private t = { creak: 0, camel: 3, call: 5 };
  /** what was played, for the tests: [job, event, sfx or stinger] */
  readonly log: Array<[string, string, string]> = [];

  constructor(audio: Sink, ground: (x: number, z: number) => number) {
    this.audio = audio;
    this.ground = ground;
  }

  /** A job's event: its sound, where the rider is (or at `at`). */
  job(job: string, e: string | UpEvent, at?: { x: number; z: number }): void {
    const name = eventName(e);
    const s = JOB_SOUND[job]?.[name];
    if (!s) return;
    if (s.sfx) {
      const o = at ? { x: at.x, y: this.ground(at.x, at.z) + 1.6, z: at.z, vol: s.vol ?? 1 } : { vol: s.vol ?? 1 };
      this.audio.play(s.sfx, o);
    }
    if (s.stinger) this.audio.stinger(s.stinger);
    this.log.push([job, name, s.stinger ?? s.sfx ?? '']);
  }

  /** The moving camp, each frame (null when no move is on): its loads, its camels, its riders, at the nearest load. */
  column(dt: number, move: Column | null, lx: number, lz: number): void {
    if (!move || move.done) return;
    let best = { x: 0, z: 0 };
    let bd = Infinity;
    for (let k = 0; k < COLUMN.loads; k++) {
      const p = move.loadAt(k);
      const d = Math.hypot(p.x - lx, p.z - lz);
      if (d < bd) {
        bd = d;
        best = p;
      }
    }
    if (bd > COLUMN.near) return;
    const y = this.ground(best.x, best.z);
    const at = (sfx: SfxId, lift: number, vol: number): void => {
      this.audio.play(sfx, { x: best.x, y: y + lift, z: best.z, vol });
      this.log.push(['column', sfx, sfx]);
    };
    if ((this.t.creak -= dt) <= 0) {
      this.t.creak += COLUMN.creak;
      at('load_creak', 1.4, 0.9);
    }
    if ((this.t.camel -= dt) <= 0) {
      this.t.camel += COLUMN.camel;
      at('camel_groan', 2.2, 1);
    }
    if ((this.t.call -= dt) <= 0) {
      this.t.call += COLUMN.call;
      at('man_call', 2.2, 0.6);
    }
  }
}
