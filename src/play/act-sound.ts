// The sound and score of the later acts (docs/V2-BUILD.md orders 6.9a, 7.9a, 8.9a), as the opening's (4.9b,
// opening-sound.ts) and the valley's (5.13b, valley-sound.ts): no event of an act's chapters without a sound, each
// warning with its twin on screen, and the act's own score while one of its chapters is under way.
//
//   the signs   chapters 5 to 8: the leopards; the stones waking; the men in red, mounted and thrown; the lance and
//               the axe; the camp on the move, its camels, loads and riders' calls; the second act's score
//   the seals   chapters 9 to 12: the feast, the Host on the ridge (its far gallop, its riders' cries and their
//               last), Saule's verse, the storm's aimed bolt heard with its ring, sixty horses at a run (herd_run),
//               the Storm Walker's fall; the third act's score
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
  // 9 Feast of Four Roads, 10 The Host on the Ridge, 11 The Verse No One Sings, 12 Tengri's Table (order 7.9a)
  seals: ['ch9_feast', 'mq_riders', 'ch11_verse', 'mq_storm'],
  // 13 What Was Taken, 14 The Empty Meadow, 15 The Barrow of the Forty, 16 The Sleeper in Gold (order 8.9a)
  gold: ['ch13_gold', 'ch14_meadow', 'mq_barrow', 'mq_khan'],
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
 *   gold    chapter 13 (gold.ts); meadow  chapter 14 (meadow.ts); sunrise  chapter 16's end (sunrise.ts);
 *   forty   the Forty (forty.ts); snow  The Leopard and the Snow (snow.ts): all handed over by endgame-job.ts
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
    // the riders' calls: the camp moving off as he takes the point, and at the crossroads and above the brink the
    // camp's men call the warning down the line
    go: { sfx: 'man_call', vol: 1 },
    cross: { sfx: 'man_call', vol: 1 },
    brink: { sfx: 'man_call', vol: 0.9 },
    behind: { sfx: 'sheep_bleat', vol: 1 },
    lost: { sfx: 'sheep_bleat', vol: 0.6 },
    arrived: { sfx: 'sheep_bleat', vol: 0.5 },
    done: { stinger: 'discover' },
  },
  // ---- the seals (order 7.9a)
  feast: {
    // chapter 9, Feast of Four Roads (feast.ts): the knots tied and sent out by the four roads
    knots: { sfx: 'ribbon_tie', vol: 1 },
    yield: { sfx: 'crowd_cheer', vol: 0.9 },
    match: { sfx: 'whistle', vol: 1 },
    // the Host off the ridge and through the game (the game plays the dusk stinger with it)
    host: { sfx: 'ghost_wail', vol: 1 },
    bolt: { sfx: 'horse_rear', vol: 1 },
    round: { sfx: 'snort', vol: 1 },
    spent: { sfx: 'horse_gallop_breath', vol: 1 },
  },
  ridge: {
    // chapter 10, The Host on the Ridge (host-ridge.ts, staged by seals-job.ts): the file of the dead going by
    beside: { sfx: 'ghost_gallop_far', vol: 1 },
    near: { sfx: 'snort', vol: 0.9 },
    turn: { sfx: 'ghost_wail', vol: 1 },
    fight: { sfx: 'ghost_wail', vol: 0.8 },
  },
  verse: {
    // chapter 11, The Verse No One Sings (verse.ts): Saule at your side by night, the outriders, the gust at the
    // fall, the verse read and sung
    escort: { sfx: 'man_greet', vol: 0.8 },
    setoff: { sfx: 'whinny_far', vol: 0.8 },
    outriders: { sfx: 'ghost_wail', vol: 1 },
    thrown: { sfx: 'man_fall', vol: 1 },
    across: { sfx: 'splash', vol: 0.8 },
    climb: { sfx: 'splash_big', vol: 0.6 },
    parted: { sfx: 'splash', vol: 0.7 },
    read: { sfx: 'pickup_rare', vol: 0.9 },
    sung: { sfx: 'saule_verse', vol: 1 },
  },
  // ---- the gold (stage 8; endgame-job.ts hands each job's events over). A beat's name is said as it begins;
  // 'done:<what>' as a beat is done. The stingers endgame-job.ts already plays with a banner are not doubled here.
  gold: {
    // chapter 13, What Was Taken (gold.ts): Sarybai rides with you to the red camp
    ride: { sfx: 'whinny_far', vol: 0.7 },
    'done:camp': { sfx: 'man_call', vol: 0.9 },
    parley: { sfx: 'man_greet', vol: 0.9 },
    // the brand handed over
    'done:parley': { sfx: 'tack_jingle', vol: 1 },
    // the gold on your saddle, and the dead riding over the Field
    carry: { sfx: 'ghost_gallop_far', vol: 0.8 },
    mount: { sfx: 'neigh', vol: 0.8 },
    'done:carried': { sfx: 'coin', vol: 1 },
    door: { sfx: 'door_stone', vol: 0.8 },
    getdown: { sfx: 'man_call', vol: 1 },
    wave1: { sfx: 'wight_moan', vol: 1 },
    wave2: { sfx: 'wight_moan', vol: 1 },
    wave3: { sfx: 'wight_moan', vol: 1 },
    laid1: { sfx: 'coin', vol: 0.9 },
    laid2: { sfx: 'coin', vol: 0.9 },
    laid3: { sfx: 'spirit_release', vol: 0.9 },
    ridge: { sfx: 'ghost_wail', vol: 0.5 },
    'done:lights': { sfx: 'spirit_release', vol: 0.7 },
  },
  meadow: {
    // chapter 14, The Empty Meadow (meadow.ts): waiting for the night, then the horn from the Sky Meadow
    night: { sfx: 'whinny_far', vol: 0.5 },
    'done:horn': { sfx: 'horn_start', vol: 1 },
    up: { sfx: 'ghost_gallop_far', vol: 0.9 },
    'done:up': { sfx: 'man_call', vol: 1 },
    drive: { sfx: 'man_call', vol: 0.9 },
    place: { sfx: 'man_call', vol: 0.8 },
    turned: { sfx: 'neigh', vol: 0.7 },
    again: { sfx: 'ghost_wail', vol: 0.8 },
    'done:turned': { sfx: 'whistle', vol: 1 },
    door: { sfx: 'ghost_gallop_far', vol: 0.7 },
    under: { sfx: 'mound_burst', vol: 0.9 },
    stops: { sfx: 'snort', vol: 1 },
    'done:stays': { sfx: 'whinny_far', vol: 0.9 },
    camp: { sfx: 'campfire_pop', vol: 0.8 },
  },
  sunrise: {
    // chapter 16's end (sunrise.ts): the Host's horn, the herd at the ford, the Khan turned, the camp unloading
    horn: { sfx: 'horn_start', vol: 1 },
    ford: { sfx: 'splash_big', vol: 0.9 },
    miss: { sfx: 'khan_laugh', vol: 0.9 },
    turned: { sfx: 'horse_rear', vol: 1 },
    // the sun clears the snow range (order 8.9a: the sunrise): the dawn's stinger over the camp's cheer
    unload: { sfx: 'crowd_cheer', vol: 0.8, stinger: 'dawn' },
  },
  // the Forty (order 8.5, forty.ts): a hoard's gold back in its mound lays its riders to rest
  forty: {
    returned: { sfx: 'spirit_release', vol: 0.9 },
  },
  // The Leopard and the Snow (order 8.6, snow.ts): up on the crown, the eagle over the valley; the lotus picked
  snow: {
    top: { sfx: 'eagle_cry', vol: 0.7 },
    lotus: { sfx: 'pickup_rare', vol: 1 },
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

/**
 * The last chase (order 8.9a): from the last ride's start until the Khan is broken (sunrise.ts beats), the score is
 * the gallop's whatever else is on (the Khan is a boss), and the gold's gallop is the fire tune.
 */
export function lastChase(beat: string): boolean {
  return beat === 'chase' || beat === 'ford' || beat === 'again' || beat === 'bay';
}

/**
 * The puzzles worked and solved (order 8.9a, the barrow's air): a stone of the ossuary set down on the Forty's marks,
 * then the grille's catch drawn and the niche's slab grinding open. The four puzzles of the valley (6.1a) are heard
 * as they are solved.
 */
export function puzzleSound(id: string, what: 'work' | 'solved'): SfxId[] {
  if (id === 'barrow') return what === 'work' ? ['stone_step'] : ['lever', 'door_stone'];
  return what === 'work' ? [] : ['quest_tick'];
}

/**
 * The third act's running sounds (order 7.9a): the Host heard riding, a far gallop of the dead from the nearest of
 * its riders on their horses; and sixty horses at a run, the wild herd's hoof thunder (the `herd_run` loop), from as
 * many as gallop or canter near the rider, full at sixty (as herd-run.ts RUN counts them).
 */
export const SEALS_RUN = {
  /** seconds between the Host's far gallops, and how near (m) one of its riders is heard from */
  gallop: 6,
  near: 220,
  /** a horse of the herd at this gait or more runs; within `herdNear` m (each way) of the rider; full at `full` */
  gait: 2.5,
  herdNear: 150,
  full: 60,
};

/** The wild herd's hoof thunder at (x, z), 0..1 (the `herd_run` loop's level). Index 0 is the wild stallion. */
export function herdThunder(h: { n: number; x: ArrayLike<number>; z: ArrayLike<number>; gait: ArrayLike<number>; active: ArrayLike<number> }, x: number, z: number): number {
  let n = 0;
  for (let i = 0; i < h.n; i++) {
    if (!h.active[i] || h.gait[i] < SEALS_RUN.gait) continue;
    if (Math.abs(h.x[i] - x) > SEALS_RUN.herdNear || Math.abs(h.z[i] - z) > SEALS_RUN.herdNear) continue;
    n++;
  }
  return Math.min(1, n / SEALS_RUN.full);
}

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
    // a whole event first ('done:camp'), then its name ('turned' of 'turned:m3')
    const whole = typeof e === 'string' && JOB_SOUND[job]?.[e] ? e : '';
    const name = whole || eventName(e);
    const s = JOB_SOUND[job]?.[name];
    if (!s) return;
    if (s.sfx) {
      const o = at ? { x: at.x, y: this.ground(at.x, at.z) + 1.6, z: at.z, vol: s.vol ?? 1 } : { vol: s.vol ?? 1 };
      this.audio.play(s.sfx, o);
    }
    if (s.stinger) this.audio.stinger(s.stinger);
    this.log.push([job, name, s.stinger ?? s.sfx ?? '']);
  }

  private hostT = 1;

  /** The Host riding, each frame: its riders on their horses (x, y, z); a far gallop now and then from the nearest. */
  host(dt: number, riders: ReadonlyArray<{ x: number; y: number; z: number }>, lx: number, lz: number): void {
    let best: { x: number; y: number; z: number } | null = null;
    let bd = SEALS_RUN.near;
    for (const r of riders) {
      const d = Math.hypot(r.x - lx, r.z - lz);
      if (d < bd) {
        bd = d;
        best = r;
      }
    }
    if (!best) {
      this.hostT = Math.min(this.hostT, 1);
      return;
    }
    if ((this.hostT -= dt) > 0) return;
    this.hostT += SEALS_RUN.gallop;
    this.audio.play('ghost_gallop_far', { x: best.x, y: best.y + 1.4, z: best.z, vol: 1 });
    this.log.push(['host', 'gallop', 'ghost_gallop_far']);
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
