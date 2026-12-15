// The staging kit (order 4.1a; V2-BUILD section 4, rule 5: "a beat where people speak is staged: where each stands,
// what their hands are doing, where the camera sits, and how it comes back to the player"). One kit every talk is
// staged with:
//
//   shots         two people, over a shoulder (his, or the speaker's for his own lines), wide (stage-shots.ts); a
//                 staged beat names its shot line by line, every other talk takes the two-shot
//   who stands    the speaker turns to face him (people.ts, by `facing`); on foot he stops and turns to the speaker,
//                 in the saddle the horse is stood and the shot is set round both of them
//   a skip        the talk card's own button and key: to the answers if it has any, else to its end (director.skip)
//   a replay      every staged beat heard is in the journal, and is heard again from there (`heard`, `replay`)
//   on the move   lines that come while he rides at more than a walk, or with a fight on him, are not a card that
//                 stops him: they are said low on the screen, clear of the thumbs, one at a time, each for as long as
//                 it takes to read (`aside`, ui/ride-line.ts)
//   no talk in a fight   a talk never starts with an enemy in reach or hitting him (`threat`), and one that has
//                 started ends the moment one comes (`breakOff`), and the lens comes back to him
//
// No three.js and no page: the game hands in what it sees each frame (StageSees) and does what comes back.
// tests/staging.test.ts proves the beats' shots at their own places on the real solid world, the threat, the asides,
// the skip and the replay.

import type { DialogueLine } from '../game/contract.ts';
import type { Logic } from '../game/logic.ts';
import type { DialogueView } from './director-types.ts';
import { type Figure, type HorseAt, type Shot, type ShotAsk, type ShotKind, placeShot, sideOf } from './stage-shots.ts';

/** A pose the animator does not have yet: the beat plays without it; its spec is in the graphics lane's notes. */
export interface PosePlaceholder {
  id: string;
  /** when it would play */
  at: 'start' | 'end';
  /** where it is specified (scratchpad notes-for-fable.md, the opening) */
  spec: string;
}

/** A beat where people speak: a quest step's outro or a quest's intro, its shots line by line, its name in the journal. */
export interface StagedBeat {
  /** 'mq_arrival:0' (a step's outro) or 'mq_wolves:intro' */
  key: string;
  chapter: number;
  /** what the journal calls it */
  title: string;
  /** whom it is spoken with (the shots are set round them) */
  speaker: string;
  /** a shot a line; lines past the end take the last */
  shots: ShotKind[];
  poses?: PosePlaceholder[];
}

/**
 * Chapters 1 to 4's beats. A beat said in the saddle at speed (the horse taken on the run, the reins let lie, the
 * long lane) is not here: it is said on the move. Every other talk in the game is the two-shot.
 */
export const STAGED: StagedBeat[] = [
  {
    key: 'mq_arrival:0', chapter: 1, title: 'Marat lends his mare', speaker: 'shepherd', shots: ['wide', 'two', 'shoulder'],
    poses: [{ id: 'ewe-across-knees', at: 'start', spec: 'notes-for-fable.md: Marat with the hurt ewe across his knees' }],
  },
  {
    key: 'mq_arrival:3', chapter: 1, title: 'Sarybai\'s welcome, and the sabre', speaker: 'elder', shots: ['wide', 'reverse', 'two', 'shoulder'],
    poses: [{ id: 'sabre-hand-up', at: 'end', spec: 'notes-for-fable.md: The plain sabre handed up to a rider' }],
  },
  { key: 'mq_wolves:intro', chapter: 2, title: 'Sarybai sends you west', speaker: 'elder', shots: ['two', 'shoulder', 'two'] },
  {
    key: 'mq_wolves:3', chapter: 2, title: 'Marat takes his mare back', speaker: 'elder', shots: ['wide', 'shoulder', 'two', 'reverse', 'shoulder', 'two'],
    poses: [{ id: 'mare-led-away', at: 'end', spec: 'notes-for-fable.md: Marat takes his mare back' }],
  },
  { key: 'mq_horse:intro', chapter: 3, title: 'Erbol: you need a horse', speaker: 'hunter', shots: ['two', 'shoulder', 'two'] },
  { key: 'mq_horse:1', chapter: 3, title: 'Kozhakhmet at the Sky Meadow', speaker: 'horsemaster', shots: ['wide', 'two', 'shoulder'] },
  { key: 'mq_horse:2', chapter: 3, title: 'The stallion stops', speaker: 'horsemaster', shots: ['two'] },
  { key: 'mq_horse:3', chapter: 3, title: 'The naming', speaker: 'horsemaster', shots: ['two', 'shoulder', 'two', 'shoulder'] },
  { key: 'mq_bow:0', chapter: 4, title: 'Erbol\'s first horse bow', speaker: 'hunter', shots: ['wide', 'two', 'shoulder'] },
  { key: 'mq_bow:1', chapter: 4, title: 'Five in the butts', speaker: 'hunter', shots: ['two', 'shoulder'] },
  { key: 'mq_bow:5', chapter: 4, title: 'Three with the bow', speaker: 'hunter', shots: ['two', 'shoulder'] },
];

type Data = Pick<Logic, 'data'>['data'];

/** The lines of a beat, from the story's data. */
export function beatLines(data: Data, key: string): DialogueLine[] {
  const [quest, step] = key.split(':');
  const q = data.quests[quest];
  if (!q) return [];
  if (step === 'intro') return q.intro ?? [];
  return q.steps[Number(step)]?.outro ?? [];
}

/** The beat a line belongs to, and its place in it (lines are the story data's own objects, or the same words). */
export function beatOf(data: Data, line: DialogueLine): { beat: StagedBeat; index: number } | null {
  for (const beat of STAGED) {
    const lines = beatLines(data, beat.key);
    const i = lines.findIndex((l) => l === line || (l.who === line.who && l.text === line.text));
    if (i >= 0) return { beat, index: i };
  }
  return null;
}

/** The shot for a line: the staged beat's, else the kit's default, the two-shot. */
export function shotFor(data: Data, line: DialogueLine): ShotKind {
  const b = beatOf(data, line);
  if (!b) return 'two';
  const s = b.beat.shots;
  return s[Math.min(b.index, s.length - 1)] ?? 'two';
}

/** The beats heard so far, in the story's order: a step's outro once the step is behind him, an intro once begun. */
export function heardBeats(L: Pick<Logic, 'progress' | 'completions'>): StagedBeat[] {
  return STAGED.filter((b) => {
    const [quest, step] = b.key.split(':');
    if (L.completions(quest) > 0) return true;
    const p = L.progress(quest);
    if (!p) return false;
    return step === 'intro' ? true : p.done || p.step > Number(step);
  });
}

// ------------------------------------------------------------------------------------------------ the fight

/** m: an enemy turned on him this near is in reach (a wolf's lunge, a man's step and swing) */
export const THREAT_REACH = 11;
/** s: a blow taken this long ago is still a fight */
export const THREAT_HURT = 2.5;

export interface Foe {
  x: number;
  z: number;
  alive: boolean;
  aggro: boolean;
  room: string;
}

/** An enemy turned on him in reach, or a blow taken a moment ago. */
export function threatened(foes: Iterable<Foe>, at: { x: number; z: number; room: string }, hurtAgo: number): boolean {
  if (hurtAgo < THREAT_HURT) return true;
  for (const f of foes) {
    if (!f.alive || !f.aggro || f.room !== at.room) continue;
    if (Math.hypot(f.x - at.x, f.z - at.z) < THREAT_REACH) return true;
  }
  return false;
}

// ------------------------------------------------------------------------------------------------ on the move

/** m/s: faster than a walk, a line is said on the move, not on a card */
export const ASIDE_SPEED = 2.6;

/** s a line stays: long enough to read at a canter (a little under 150 words a minute, and the time to look down) */
export function readTime(text: string): number {
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.min(9, Math.max(2.6, 1.4 + words * 0.42));
}

export interface AsideLine {
  /** the speaker's name as the card would give it ('' for his own thoughts) */
  who: string;
  text: string;
  /** his own words */
  me: boolean;
  /** s it stays */
  secs: number;
}

// ------------------------------------------------------------------------------------------------ the frame

/** A person the shots may be set round. */
export interface StagePerson {
  id: string;
  x: number;
  y: number;
  z: number;
  /** the face's height over the feet (lower sitting) */
  face: number;
  shown: boolean;
}

/** What the kit sees each frame. */
export interface StageSees {
  dialogue: DialogueView | null;
  people: Iterable<StagePerson>;
  rider: { x: number; y: number; z: number; face: number; yaw: number; mounted: boolean; speed: number; room: string };
  /** the horse under him, or standing near */
  horse: HorseAt | null;
  foes: Iterable<Foe>;
  /** s since he last took a blow */
  hurtAgo: number;
  physics: ShotAsk['physics'];
  ground(x: number, z: number): number;
  aspect: number;
  /** where the lens is now */
  cam: { x: number; y: number; z: number };
}

/** What the game does with it. */
export interface StageDoes {
  /** the staged lens (the rig's cine), or null: the game's own lens */
  shot: Shot | null;
  /** a fight has come: end the talk (director.breakOff) */
  breakOff: boolean;
  /** who turns to face him (people.ts), or null */
  facing: string | null;
  /** on foot: turn to this heading (body yaw), or null */
  turnTo: number | null;
}

/** m: a person further off than this is not staged round (the line is said as the card has it, the lens his own) */
export const STAGE_REACH = 30;
/** m: a speaker further off than this is seen in the wide, or, within a staged talk, the shot is held on */
export const STAGE_NEAR = 8;
/** the share of the screen's height the talk card covers, tall and wide */
const CARD = { tall: 0.36, wide: 0.3 };

export class Staging {
  /** what was staged, for the probes and the tests: `<beat key or 'talk'>:<line>:<shot taken>` and 'break', 'pose:<id>' */
  readonly said: string[] = [];
  /** lines said on the move, waiting and showing (the page draws the first) */
  readonly asides: AsideLine[] = [];
  /** s the first aside has been up */
  asideT = 0;
  /** the shot that held for the last line (a probe reads it) */
  last: Shot | null = null;
  private readonly data: Data;
  private key = '';
  private side = 0;
  private with = '';
  /** a shot was taken in this talk (a far voice keeps it) */
  private held = false;
  /** the line whose one to set it round is not (yet) to be seen: looked for each frame till he is */
  private unseen = '';
  private shot: Shot = { pos: { x: 0, y: 0, z: 0 }, look: { x: 0, y: 0, z: 0 }, fov: 40, kind: 'two', ok: false };
  private beatNow: StagedBeat | null = null;
  private readonly does: StageDoes = { shot: null, breakOff: false, facing: null, turnTo: null };

  private readonly name: (who: string) => string;

  constructor(data: Data, name: (who: string) => string) {
    this.data = data;
    this.name = name;
  }

  /**
   * A scripted talk has come (a step's outro, an intro, a find's words): true when it is said on the move instead
   * of on a card. Only a talk with no answers; its ending is run by the caller at once.
   */
  aside(lines: DialogueLine[], s: { mounted: boolean; speed: number; threat: boolean }): boolean {
    if (!lines.length) return false;
    if (!s.threat && !(s.mounted && s.speed > ASIDE_SPEED)) return false;
    for (const l of lines) this.asides.push({ who: l.who === 'player' ? '' : this.name(l.who), text: l.text, me: l.who === 'player', secs: readTime(l.text) });
    return true;
  }

  /** The line said on the move now, or null; `dt` moves it on. */
  aside1(dt: number): AsideLine | null {
    const a = this.asides[0];
    if (!a) return null;
    this.asideT += dt;
    if (this.asideT >= a.secs) {
      this.asides.shift();
      this.asideT = 0;
      return this.asides[0] ?? null;
    }
    return a;
  }

  /** Once a frame, after the director. */
  update(s: StageSees): StageDoes {
    const o = this.does;
    o.breakOff = false;
    o.turnTo = null;
    const dv = s.dialogue;
    if (!dv) {
      if (this.key && this.beatNow) for (const p of this.beatNow.poses ?? []) if (p.at === 'end') this.said.push('pose:' + p.id);
      this.key = '';
      this.side = 0;
      this.with = '';
      this.held = false;
      this.beatNow = null;
      o.shot = null;
      o.facing = null;
      return o;
    }
    // a fight has come: the talk ends and the lens comes back
    if (threatened(s.foes, s.rider, s.hurtAgo)) {
      this.said.push('break');
      o.breakOff = true;
      o.shot = null;
      o.facing = null;
      return o;
    }
    // (a rider put down from the saddle mid-talk is staged afresh)
    const key = dv.who + '|' + dv.index + '|' + dv.total + '|' + dv.line + '|' + s.rider.mounted;
    if (key === this.key) return o;
    this.key = key;
    // whom the line is set round: its speaker if he is a person near; his own words, the one he speaks with
    const line: DialogueLine = { who: dv.who, text: dv.line };
    const b = beatOf(this.data, line);
    let id = dv.who === 'player' ? b?.beat.speaker || dv.npc || this.with || '' : dv.who;
    let who = this.person(s, id);
    if (!who && b) who = this.person(s, (id = b.beat.speaker));
    if (!who && dv.npc) who = this.person(s, (id = dv.npc));
    const R = s.rider;
    const far = !!who && Math.hypot(who.x - R.x, who.z - R.z) > STAGE_NEAR;
    if (far && this.held) {
      // a voice from further off within a staged talk (Erbol's words at the end of Sarybai's): the shot is held
      this.said.push(`${b ? b.beat.key : 'talk'}:${dv.index}:held`);
      return o;
    }
    if (!who) {
      o.shot = null;
      o.facing = null;
      // (looked for again next frame: one spoken to inside his yurt comes out to his door a frame after the talk
      // opens, and was never staged; the lens stayed his own, in the yurt's felt, the speaker unseen; the move-down,
      // Sarybai at 157,-157, Gate 4 B25)
      if (key !== this.unseen) this.said.push(`${b ? b.beat.key : 'talk'}:${dv.index}:none`);
      this.unseen = key;
      this.key = '';
      return o;
    }
    this.unseen = '';
    if (b && b.beat !== this.beatNow) {
      this.beatNow = b.beat;
      for (const p of b.beat.poses ?? []) if (p.at === 'start') this.said.push('pose:' + p.id);
    }
    this.with = id;
    o.facing = id;
    let kind = shotFor(this.data, line);
    if (dv.who === 'player' && !b) kind = 'two';
    // one further off than a few strides is seen with him in their place
    if (far) kind = 'wide';
    if (!R.mounted) o.turnTo = Math.atan2(who.x - R.x, who.z - R.z);
    const rider: Figure = { x: R.x, y: R.y, z: R.z, face: R.face };
    const speaker: Figure = { x: who.x, y: who.y, z: who.z, face: who.face };
    // the side of the line the beat is played from: the one the lens is on as it begins, kept to its end
    if (!this.side) this.side = sideOf(rider, speaker, s.cam);
    const others: { x: number; y: number; z: number }[] = [];
    for (const p of s.people) if (p.shown && p.id !== id && Math.hypot(p.x - R.x, p.z - R.z) < 40) others.push(p);
    const tall = s.aspect < 1;
    const ask: ShotAsk = {
      physics: s.physics, ground: s.ground, rider, speaker, horse: s.horse, others, side: this.side,
      aspect: s.aspect, card: tall ? CARD.tall : CARD.wide, from: s.cam,
    };
    placeShot(ask, kind, this.shot);
    if (!this.shot.ok) {
      // nothing clear from this side: the other, for this line and those after it
      ask.side = -this.side;
      placeShot(ask, kind, this.shot);
      if (this.shot.ok) this.side = -this.side;
    }
    this.said.push(`${b ? b.beat.key : 'talk'}:${dv.index}:${this.shot.ok ? this.shot.kind : 'none'}`);
    this.last = this.shot.ok ? this.shot : null;
    this.held = this.shot.ok;
    o.shot = this.last;
    return o;
  }

  private person(s: StageSees, id: string): StagePerson | null {
    if (!id) return null;
    for (const p of s.people) {
      if (p.id !== id || !p.shown) continue;
      return Math.hypot(p.x - s.rider.x, p.z - s.rider.z) < STAGE_REACH ? p : null;
    }
    return null;
  }
}
