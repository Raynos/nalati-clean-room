// The chat (docs/V2-BUILD.md order 5.2; V2-PLAN 6, "Other riders"): the riders of the valley talk, in a short local
// chat, about what is true right now: where the herd is, that a storm is building, that a call is up, what a call
// left behind, that somebody just beat your time, the hour. On a phone that is one line that fades; on a desktop a
// panel (the HUD's, order 4.7). A line is said only if it is true as it is said: each has its condition, asked of the
// valley as it is in the frame it is said, and its words are made from that same valley.
//
// The riders' answers to a gesture (data/riders.ts `says`) are held to the same rule: an answer that claims something
// of the hour, the road or the place is given only while that is so, and a plain one in its place otherwise.
//
// No three.js and no page: the game hands the valley in (ChatWorld) and says what comes back (Chat.onSay).
// tests/chat.test.ts asks every line's condition both ways.

import type { TimePhase } from '../game/contract.ts';
import type { GestureKind } from '../game/data/riders.ts';
import { POIS } from '../world/layout.ts';
import { Calls, SIGN_RANGE } from './calls.ts';
import { DAY, type RiderNow } from './valley-riders.ts';

/** A race the player rode to the line today: what it was, his time and place, and the best who beat him. */
export interface RaceDone {
  id: string;
  name: string;
  /** the clock's day it was ridden */
  day: number;
  /** his time, s */
  yours: number;
  place: number;
  /** the fastest rival over the line ahead of him (null: none was) */
  beat: { name: string; time: number } | null;
}

/** A race as it ended for him: who of the rivals was over the line ahead of him, and the fastest of those. */
export function raceDone(id: string, name: string, day: number, yours: number, place: number, rivals: ReadonlyArray<{ name: string; done: boolean; time?: number }>): RaceDone {
  let beat: RaceDone['beat'] = null;
  for (const r of rivals) {
    if (!r.done || r.time === undefined || !(r.time < yours)) continue;
    if (!beat || r.time < beat.time) beat = { name: r.name, time: r.time };
  }
  return { id, name, day, yours, place, beat };
}

/** The valley as it is this frame, as far as anybody can talk about it. */
export interface ChatWorld {
  hour: number;
  /** the clock's day (logic.day) */
  day: number;
  phase: TimePhase;
  player: { x: number; z: number };
  /** the centre of the wild herd's grazing (null: no herd) */
  herd: { x: number; z: number } | null;
  /** the one storm cell (skylife Weather.cell): its drift vx, vz (m/s; none or 0 for a cell that sits still) */
  storm: { active: boolean; x: number; z: number; r: number; strength: number; vx?: number; vz?: number };
  /** the call that is up (Calls.sign; null: none), by its quest id, where it is */
  call: { id: string; x: number; z: number } | null;
  /** what the valley keeps for a day (logic.kept) */
  kept(key: string): string | undefined;
  /** the last race he rode to the line (null: none) */
  race: RaceDone | null;
  /** water by this place (the river, the stream, the watering) */
  nearWater(x: number, z: number): boolean;
  /** Marat's lost lambs still out in the grass (5.4a; the director's lamb finds shown: none unless his quest wants them) */
  lambs?(): ReadonlyArray<{ x: number; z: number }>;
}

export interface ChatLine {
  id: string;
  /** said before others that are true at the same time (the first in this list goes first) */
  urgent?: boolean;
  /**
   * The fact it tells (default: its id), so the same fact is not told again within CHAT_AGAIN by anybody, whatever
   * its words are now (Gate 4, B17: "the wild herd is near" the Cairn, then the Grasslands, from every rider in turn).
   */
  fact?(w: ChatWorld, who: RiderNow): string;
  /** is it true now, said by this rider? */
  when(w: ChatWorld, who: RiderNow): boolean;
  /** the words, made from the same valley */
  say(w: ChatWorld, who: RiderNow): string;
}

// ---------------------------------------------------------------- the facts the lines are made from

const COMPASS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
/** The way from one place to another, as a rider says it (x east, z south). */
export function compass(fx: number, fz: number, tx: number, tz: number): string {
  const a = Math.atan2(tx - fx, -(tz - fz));
  return COMPASS[((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8];
}

/** How far the herd may be from a named place and still be "near" it, m. */
export const HERD_NEAR = 120;
/** The kinds of place a rider names: not a secret, a door under the mounds, or a person's own yurt. */
const TALKED_OF = new Set(['landmark', 'arena', 'den', 'vista', 'camp', 'activity', 'entrance']);
/** The named place nearest a point (its edge), if one is within `within` m of it. */
export function placeNear(x: number, z: number, within = HERD_NEAR): { id: string; name: string } | null {
  let best: { id: string; name: string } | null = null;
  let bd = within;
  for (const p of POIS) {
    if (!TALKED_OF.has(p.kind)) continue;
    const d = Math.hypot(p.x - x, p.z - z) - p.r;
    if (d < bd) {
      bd = d;
      best = { id: p.id, name: p.name };
    }
  }
  return best;
}

const dist = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
/** A storm whose edge is this far off or less is "building" over there (beyond it, nobody can tell). */
export const STORM_SEEN = 900;
const stormHere = (w: ChatWorld, who: RiderNow): boolean => w.storm.active && w.storm.strength > 0.15 && dist(w.storm, who) <= w.storm.r;
/** A storm drifting at least this fast toward a rider is coming on him, m/s. */
export const STORM_CLOSING = 0.5;
/**
 * A storm is building over there while it is outside him, within sight, and drifting his way: a cell that sits still
 * (a quest's over its ground, the move's over the high pass) is weather over a place, not weather coming (Gate 4, B17:
 * "A storm is building to the north-east" was said at midnight on the ridge, with no storm coming).
 */
const stormComing = (w: ChatWorld, who: RiderNow): boolean => {
  const s = w.storm, d = dist(s, who);
  if (!s.active || s.strength <= 0.15 || d <= s.r || d - s.r >= STORM_SEEN) return false;
  const closing = ((s.vx ?? 0) * (who.x - s.x) + (s.vz ?? 0) * (who.z - s.z)) / Math.max(d, 1e-6);
  return closing >= STORM_CLOSING;
};
const raceToday = (w: ChatWorld): RaceDone | null => (w.race && w.race.day === w.day ? w.race : null);
const s1 = (t: number): string => t.toFixed(1);
const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

/** What each call is, heard as it goes up, by its kind (calls.ts). */
export const CALL_UP: Record<NonNullable<ReturnType<typeof Calls.kind>>, string> = {
  wolves: 'Wolves at the flock! Hear the horn?',
  stampede: 'The wild herd is running for the edge!',
  caravan: 'Smoke on the Kings Road. The caravan is in trouble.',
  storm: 'The foals are out and the weather is coming!',
  procession: 'The crows are up over the dead. Keep your distance.',
  walker: 'The Storm Walker is on the Table again! Ride with us!',
};

/** What a call left behind (logic.kept `call:<id>`), by its kind and its result's head. */
export const CALL_KEPT: Record<NonNullable<ReturnType<typeof Calls.kind>>, Record<string, (n: number) => string>> = {
  wolves: { whole: () => 'The flock came through the wolves whole.', short: (n) => `The wolves took ${plural(n, 'lamb', 'lambs')} from the flock.` },
  stampede: { turned: () => 'The wild herd was turned from the edge.', over: () => 'Horses went over the escarpment.' },
  caravan: { through: () => 'The caravan got through on the Kings Road.', robbed: () => 'The caravan was robbed on the Kings Road.' },
  storm: { in: () => 'Every foal was in before the storm.', out: (n) => `${plural(n, 'foal was', 'foals were')} out in the storm.` },
  procession: {
    followed: () => 'Somebody followed the dead to the end, unseen.',
    seen: () => 'The dead saw somebody following them.',
    lost: () => 'Nobody followed the dead to the end.',
  },
  walker: { felled: () => 'We brought the Storm Walker down on the Table, all of us together.', walked: () => 'The Storm Walker walked off into his weather.' },
};
/** The calls, by quest id, in the order their kept results are talked of. */
export const CALL_IDS = ['hap_wolf_raid', 'hap_stampede', 'hap_caravan', 'hap_storm_front', 'hap_ghost_procession', 'hap_storm_walker'];

/** The first kept call result there are words for, and not of the call that is up now. */
function keptCall(w: ChatWorld): { id: string; text: string } | null {
  for (const id of CALL_IDS) {
    if (w.call && w.call.id === id) continue;
    const k = w.kept(`call:${id}`);
    const kind = Calls.kind(id);
    if (!k || !kind) continue;
    const [head, n] = k.split(':');
    const f = CALL_KEPT[kind][head];
    if (f) return { id, text: f(Number(n) || 0) };
  }
  return null;
}

/** The lost lamb nearest a rider, and the named place it bleats near (5.4a), or null. */
function lambOut(w: ChatWorld, who: RiderNow): { place: string } | null {
  let best: { x: number; z: number } | null = null;
  let bd = Infinity;
  for (const l of w.lambs?.() ?? []) {
    const d = dist(l, who);
    if (d < bd) {
      bd = d;
      best = l;
    }
  }
  const at = best && placeNear(best.x, best.z);
  return at ? { place: at.name } : null;
}

/** What a kept side quest left behind (logic.kept `side:<id>`, quests-side.ts SIDE_FATES), in the riders' words. */
export const SIDE_KEPT: Record<string, Record<string, string>> = {
  sq_lambs: { home: 'Marat has all his lambs in, and not a tooth mark on them.' },
  sq_grey_mother: { dead: 'The Grey Mother is dead. Her pack is squabbling in the west and lets the flock be.' },
};
function keptSide(w: ChatWorld): string | null {
  for (const [id, words] of Object.entries(SIDE_KEPT)) {
    const k = w.kept(`side:${id}`);
    if (k && words[k]) return words[k];
  }
  return null;
}

const raceHour = (who: RiderNow): number | null => (who.def.race === null ? null : DAY.race[who.def.race]);
const HOUR_WORD: Record<number, string> = { 11: 'eleven', 15: 'three' };

// ---------------------------------------------------------------- the lines

export const CHAT_LINES: ChatLine[] = [
  {
    // (told once a call: Chat keeps it spent while that call is up)
    id: 'call-up', urgent: true,
    when: (w, who) => !!w.call && !!Calls.kind(w.call.id) && dist(w.call, who) <= SIGN_RANGE,
    say: (w) => CALL_UP[Calls.kind(w.call!.id)!],
    fact: (w) => 'call-up:' + w.call!.id,
  },
  {
    id: 'storm-here', urgent: true,
    when: stormHere,
    say: () => 'The storm is on us. Keep the horses close.',
  },
  {
    id: 'storm-coming',
    when: stormComing,
    fact: () => 'storm',
    say: (w, who) => `A storm is building to the ${compass(who.x, who.z, w.storm.x, w.storm.z)}.`,
  },
  {
    id: 'race-beaten',
    when: (w) => !!raceToday(w)?.beat,
    say: (w, who) => {
      const r = raceToday(w)!;
      return r.beat!.name === who.def.name
        ? `I beat your time on the ${r.name}: ${s1(r.beat!.time)} seconds.`
        : `${r.beat!.name} beat your time on the ${r.name}: ${s1(r.beat!.time)} seconds.`;
    },
  },
  {
    id: 'race-won',
    when: (w) => {
      const r = raceToday(w);
      return !!r && !r.beat && r.place === 1;
    },
    say: (w) => `You won the ${raceToday(w)!.name} in ${s1(raceToday(w)!.yours)} seconds, they say.`,
  },
  {
    id: 'call-kept',
    when: (w) => !!keptCall(w),
    say: (w) => keptCall(w)!.text,
    fact: (w) => 'call-kept:' + keptCall(w)!.id,
  },
  {
    id: 'lamb-out',
    when: (w, who) => !!lambOut(w, who),
    say: (w, who) => `One of Marat's lambs is bleating out near ${lambOut(w, who)!.place}.`,
  },
  {
    id: 'side-kept',
    when: (w) => !!keptSide(w),
    say: (w) => keptSide(w)!,
  },
  {
    id: 'herd',
    when: (w) => !!w.herd && !!placeNear(w.herd.x, w.herd.z),
    say: (w) => `The wild herd is near ${placeNear(w.herd!.x, w.herd!.z)!.name}.`,
  },
  {
    id: 'my-race',
    when: (w, who) => {
      const h = raceHour(who);
      return h !== null && w.hour >= 6 && w.hour < h && (who.doing === 'board' || who.doing === 'work' || who.doing === 'to-work' || who.doing === 'water');
    },
    say: (w, who) => `I ride the sprint at ${HOUR_WORD[raceHour(who)!]}.`,
    // (each rider's own race is his own fact)
    fact: (_w, who) => 'my-race:' + who.def.id,
  },
  {
    id: 'dawn',
    when: (w) => w.phase === 'dawn',
    say: () => 'Early yet. The dew is still on the grass.',
  },
  {
    id: 'dusk',
    when: (w, who) => w.phase === 'dusk' && who.doing !== 'fire',
    say: () => 'The light is going. I am for the fire.',
  },
  {
    id: 'fire',
    when: (_w, who) => who.doing === 'fire',
    say: () => 'Sit. The fire is warm.',
  },
];

/** The fact a line tells, said by this rider now (ChatLine.fact). */
export function factOf(l: ChatLine, w: ChatWorld, who: RiderNow): string {
  return l.fact ? l.fact(w, who) : l.id;
}

/** The first true line for this rider now, among those whose fact (or words) are not `spent`. */
export function lineFor(w: ChatWorld, who: RiderNow, spent: (key: string) => boolean = () => false): { id: string; text: string; fact: string } | null {
  for (const l of CHAT_LINES) {
    if (!l.when(w, who)) continue;
    const text = l.say(w, who);
    const fact = factOf(l, w, who);
    if (spent(fact) || spent(text)) continue;
    return { id: l.id, text, fact };
  }
  return null;
}

// ---------------------------------------------------------------- the riders' answers

/**
 * The answers (data/riders.ts `says`) that claim something, by `<rider>.<gesture>`: given only while it is true.
 * The rest claim nothing a moment could make false ("Ride well.", "Mm.").
 */
export const ANSWER_CLAIM: Record<string, (w: ChatWorld, who: RiderNow) => boolean> = {
  // "Peace to you. The water is good here."
  'erzhan.greet': (w, who) => w.nearWater(who.x, who.z),
  // "Ha! After noon, at the sprint." (his race is the afternoon's)
  'erzhan.whip': (w, who) => raceHour(who) === 15 && w.hour >= 4 && w.hour < 15,
  // "Salem! You ride early."
  'baurzhan.greet': (w) => w.hour >= 4 && w.hour < 9,
  // "Aqboz has heard you. Tomorrow." (his race, the morning's, is run)
  'baurzhan.whip': (w, who) => raceHour(who) !== null && w.hour >= raceHour(who)!,
  // "Salem. The road was quiet."
  'serik.greet': (w) => !(w.call && w.call.id === 'hap_caravan') && w.kept('call:hap_caravan') !== 'robbed',
  // "Peace. The mounds are quiet today."
  'talgat.greet': (w) => !(w.call && w.call.id === 'hap_ghost_procession') && !w.kept('call:hap_ghost_procession'),
  // "At my age? Ask me again before noon." (it is not noon yet)
  'talgat.whip': (w) => w.hour >= 4 && w.hour < 12,
  // "The sprint. Do not be late." (his race is still to come today)
  'mukhtar.whip': (w, who) => raceHour(who) !== null && w.hour >= 4 && w.hour < raceHour(who)!,
};

/** What a rider says in place of an answer that would not be true now. */
export const PLAIN_ANSWER: Record<GestureKind, string> = {
  greet: 'Salem.',
  thanks: 'Rakhmet.',
  point: 'I see it.',
  whip: 'Ha! Another day.',
};

/** A rider's answer to a gesture, true as it is said. */
export function answerLine(w: ChatWorld, who: RiderNow, kind: GestureKind): string {
  const claim = ANSWER_CLAIM[`${who.def.id}.${kind}`];
  return !claim || claim(w, who) ? who.def.says[kind] : PLAIN_ANSWER[kind];
}

// ---------------------------------------------------------------- the chat

/** How near a rider must be to be heard talking, m. */
export const CHAT_REACH = 45;
/** Seconds between lines; an urgent one (a call, the storm on us) may come sooner. */
export const CHAT_GAP = 24;
export const CHAT_GAP_URGENT = 6;
/** The same fact (or the same words) is not told again within this by anybody, s. */
export const CHAT_AGAIN = 300;

/**
 * Who says what, and when: the nearest rider in reach says the first true line whose fact nobody has told lately.
 * A call going up is told once while it is up. Nothing is said while the rider fights or rides a bout (`busy`).
 */
export class Chat {
  onSay: ((who: string, text: string) => void) | null = null;
  /** seconds since the last line */
  private quiet = CHAT_GAP;
  private t = 0;
  /** the facts and the words told, and when */
  private said = new Map<string, number>();
  /** the call told of while it is up ('' none) */
  private called = '';

  /** The line said, if one was (for tests and tools). */
  update(dt: number, w: ChatWorld, riders: readonly RiderNow[], busy = false): { who: string; id: string; text: string } | null {
    this.t += dt;
    this.quiet += dt;
    if (!w.call) this.called = '';
    if (busy || this.quiet < CHAT_GAP_URGENT) return null;
    let who: RiderNow | null = null;
    let bd = CHAT_REACH;
    for (const n of riders) {
      if (!n.present || n.doing === 'race' || n.doing === 'start' || n.doing === 'away') continue;
      const d = dist(n, w.player);
      if (d < bd) {
        bd = d;
        who = n;
      }
    }
    if (!who) return null;
    const spent = (key: string): boolean => {
      if (w.call && key === 'call-up:' + w.call.id) return this.called === w.call.id;
      const at = this.said.get(key);
      return at !== undefined && this.t - at < CHAT_AGAIN;
    };
    const line = lineFor(w, who, spent);
    if (!line) return null;
    const urgent = CHAT_LINES.find((l) => l.id === line.id)!.urgent;
    if (!urgent && this.quiet < CHAT_GAP) return null;
    this.quiet = 0;
    this.said.set(line.fact, this.t);
    this.said.set(line.text, this.t);
    if (line.id === 'call-up' && w.call) this.called = w.call.id;
    this.onSay?.(who.def.name, line.text);
    return { who: who.def.name, id: line.id, text: line.text };
  }
}
