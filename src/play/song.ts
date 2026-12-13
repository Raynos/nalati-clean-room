// The song (order 5.10; V2-PLAN 6, "The song"): the journal is Saule's song about you. A chapter done adds its verse;
// a deed adds a line, sung into the verse of the chapter it was done in; and the horse's firsts are lines of the
// chapters that taught them (play/firsts.ts). It is the quest log, the record of what he has learned, and at the end
// she sings it.
//
// The deeds are kept as they happen, in the save (blob 'song'): a medal in a race or a kokpar, a call answered well,
// a rare beast brought down, the first find of each kind, each tune a herder gave, each side quest seen through, and
// each first. A chapter is found by its title among the quests, so a chapter new to V2 sings as soon as it is built.
// Pure: no three.js, no DOM.

import type { Emitter } from '../core/events.ts';
import type { GameEvents, Medal } from '../game/contract.ts';
import type { Logic } from '../game/logic.ts';
import { FIRSTS } from './firsts.ts';
import { CUT_VERSE } from './verse.ts';

/** The sixteen chapters (V2-PLAN 7), each with the verse Saule makes of it. */
export const CHAPTERS: ReadonlyArray<{ n: number; title: string; verse: readonly string[] }> = [
  { n: 1, title: 'The Summer Road', verse: ['Up the summer road the aul came, the felt on the camels,', 'and one rode in at the back of it who was not yet anyone.'] },
  { n: 2, title: 'Grass Taller Than a Saddle', verse: ['The grass stood over the saddle and the wolves lay in it;', 'you went in on foot, with the wind in your face.'] },
  { n: 3, title: 'A Horse Is the Wind', verse: ['On the Sky Meadow a stallion looked back at you.', 'You stayed on him, and you gave him a name.'] },
  { n: 4, title: 'The Still Moment', verse: ['At the gallop the world goes still for a beat.', 'You learned to loose the arrow in it.'] },
  { n: 5, title: 'The Lotus Ride', verse: ['Up the valley to the snow lotus, with raiders at your heels:', 'the water did not stop you, nor the steep path.'] },
  { n: 6, title: 'Wings Over the Field', verse: ['The eagle came down to your arm from the eyrie,', 'and the leopards watched from the crags and let you pass.'] },
  { n: 7, title: 'Riders in Red', verse: ['In the night a horn, and twelve mares gone east.', 'You rode after them in the dark and turned them home.'] },
  { n: 8, title: 'When the Stones Wake', verse: ['The balbals turned their faces to the camp.', 'You stood in their circle, and the Captain did not.'] },
  { n: 9, title: 'Feast of Four Roads', verse: ['Four roads came to one fire and the clans ate together,', 'until the Host rode in among the kokpar.'] },
  { n: 10, title: 'The Host on the Ridge', verse: ['On the Ridge of Riders the dead rode by night.', 'You rode through them, and Kara Bek\'s horn fell in the grass.'] },
  { n: 11, title: 'The Verse No One Sings', verse: ['Behind the falling water was the verse no one sings.', 'You climbed to it, and now I sing it.'] },
  { n: 12, title: 'Tengri\'s Table', verse: ['A storm stood on Tengri\'s Table with a spear of fire.', 'You rode in under it, and it came apart into rain.'] },
  { n: 13, title: 'What Was Taken', verse: ['What was taken from the mounds you carried back,', 'and stood back to back with the dead at the small mound.'] },
  { n: 14, title: 'The Empty Meadow', verse: ['The meadow was empty and the herd ran for the mound.', 'You turned it, and he stayed with you.'] },
  { n: 15, title: 'The Barrow of the Forty', verse: ['Under the small mound the Forty slept with their door sealed.', 'You opened it, and came out again.'] },
  { n: 16, title: 'The Sleeper in Gold', verse: ['In the gold chamber the khan woke.', 'At sunrise you rode him down, and the valley kept its summer.'] },
];

/** After the last chapter, what is done goes in this verse: the summer goes on. */
export const AFTER = { n: 17, title: 'The Summer Goes On', verse: ['And after, the valley kept its days,', 'and you rode in them.'] };

/** One line of the song: the chapter it was sung in, what it was for (once each), and its words. */
export interface SongLine {
  ch: number;
  key: string;
  text: string;
}

export interface Verse {
  n: number;
  title: string;
  /** the chapter's own verse: sung once the chapter is done, and not before */
  verse: readonly string[];
  done: boolean;
  lines: string[];
}

const MEDAL_WORD: Record<Exclude<Medal, 'none'>, string> = { gold: 'the gold', silver: 'the silver', bronze: 'the bronze' };

/** A call answered well, in the song's words, by what it kept (calls.ts `result`). */
export const CALL_LINES: Record<string, string> = {
  whole: 'The wolves came down on the flock in the night, and you kept it whole.',
  turned: 'The herd ran mad for the river, and you turned it.',
  through: 'Robbers lay for the caravan in the pass, and you brought it through.',
  in: 'The storm came over the meadow, and you brought every foal in.',
  followed: 'The dead went by in the dark, and you followed them and were not seen.',
  felled: 'The Storm Walker came back to the Table, and the riders of the valley brought him down with you.',
};

/** The first of each find, in the song's words (data/finds.ts FIND_KINDS). */
export const FIND_LINES: Record<string, string> = {
  cache: 'You found gold the riders in red took from a mound.',
  ribbon: 'You found a wish-ribbon the wind took from the pole.',
  petroglyph: 'You read a line of the old song cut in the rock.',
  lamb: 'You brought a lost lamb home across your saddle.',
  feather: 'You picked up an eagle\'s feather from the grass at a canter.',
  snow_lotus: 'You climbed to where the snow lotus grows.',
  wall: 'You brought home a thing to hang on the yurt\'s wall.',
};

const SAVE = 'song';

export class Song {
  private readonly L: Logic;
  private readonly offs: Array<() => void> = [];

  constructor(L: Logic, bus: Emitter<GameEvents>) {
    this.L = L;
    this.offs.push(bus.on('activity:done', (e) => {
      if (e.medal === 'none') return;
      const a = L.data.activities[e.activity];
      const name = a?.name ?? e.activity;
      const text = a?.kind === 'kokpar'
        ? `You carried the goat over the line in the ${name === 'Kokpar' ? 'camp\'s kokpar' : name}, and took ${MEDAL_WORD[e.medal]}.`
        : `You rode the ${name} and took ${MEDAL_WORD[e.medal]}.`;
      this.sing(`medal:${e.activity}:${e.medal}`, text);
    }));
    this.offs.push(bus.on('enemy:killed', (e) => {
      if (e.def.tier !== 'rare' && e.def.tier !== 'elite') return;
      this.sing(`foe:${e.def.id}`, `${e.def.name} fell to you${e.mounted ? ', from the saddle' : ''}.`);
    }));
    this.offs.push(bus.on('world:pickup', (e) => {
      if (e.kind === 'tune') this.sing(`tune:${e.id}`, 'A herder on a stone played you a tune I did not know, and now I know it.');
      else if (FIND_LINES[e.kind]) this.sing(`find:${e.kind}`, FIND_LINES[e.kind]);
    }));
    this.offs.push(bus.on('quest:done', (e) => {
      // (a chapter built ahead of its place in the chain is a side quest for a while: its verse is its song)
      if (e.quest.kind === 'side' && !CHAPTERS.some((c) => c.title === e.quest.title)) this.sing(`side:${e.quest.id}`, `You saw "${e.quest.title}" through.`);
    }));
    this.offs.push(bus.on('flag:set', (e) => {
      // the verse cut behind the Veil (order 7.3, chapter 11): read, its words are in the song
      if (e.flag === 'verse:read') CUT_VERSE.forEach((t, i) => this.sing(`verse:cut:${i}`, t, 11));
      if (!e.flag.startsWith('first:')) return;
      const f = FIRSTS.find((x) => 'first:' + x.id === e.flag);
      if (f) this.sing(e.flag, f.words, this.chapterOf(f.quest));
    }));
  }

  /** A call ended (calls.ts host.ended): sung when it was answered well. */
  call(id: string, kept: string): void {
    const line = CALL_LINES[kept];
    if (line) this.sing(`call:${id}:${kept}`, line);
  }

  /** The chapter a quest is, by its title (0 when it is not a chapter). */
  chapterOf(quest: string): number {
    const q = this.L.data.quests[quest];
    return (q && CHAPTERS.find((c) => c.title === q.title)?.n) || 0;
  }

  /** The quest of a chapter, when it is built. */
  questOf(n: number): string | undefined {
    const c = CHAPTERS.find((x) => x.n === n);
    return c && Object.values(this.L.data.quests).find((q) => q.title === c.title)?.id;
  }

  /** Whether a chapter is done. */
  done(n: number): boolean {
    const id = this.questOf(n);
    return !!id && this.L.completions(id) > 0;
  }

  /** The chapter being made now: the first built one not yet done; AFTER once every built one is. */
  now(): number {
    for (const c of CHAPTERS) if (this.questOf(c.n) && !this.done(c.n)) return c.n;
    return AFTER.n;
  }

  /** The lines, as the save holds them (read each time: a new journey or a journey read from a file is its own). */
  private get sung(): SongLine[] {
    let b = this.L.getBlob<{ lines: SongLine[] }>(SAVE);
    if (!b?.lines) {
      b = { lines: [] };
      this.L.setBlob(SAVE, b);
    }
    return b.lines;
  }

  /** Sing a line once: into chapter `ch`, or the chapter being made now. */
  sing(key: string, text: string, ch = 0): boolean {
    const sung = this.sung;
    if (sung.some((l) => l.key === key)) return false;
    sung.push({ ch: ch || this.now(), key, text });
    return true;
  }

  /** Every line sung, in the order sung. */
  get lines(): readonly SongLine[] {
    return this.sung;
  }

  /** The song as it stands: a verse for each chapter done, and the chapter being made while it has lines. */
  verses(): Verse[] {
    const out: Verse[] = [];
    for (const c of [...CHAPTERS, AFTER]) {
      const done = c.n <= 16 && this.done(c.n);
      const lines = this.sung.filter((l) => l.ch === c.n).map((l) => l.text);
      if (!done && !lines.length) continue;
      out.push({ n: c.n, title: c.title, verse: done || c === AFTER ? c.verse : [], done, lines });
    }
    return out;
  }

  dispose(): void {
    for (const off of this.offs) off();
    this.offs.length = 0;
  }
}
