// Chapter 9, Feast of Four Roads (order 7.1; V2-BUILD 10, chapter 9). Its beats on V2's systems: the high camp of the
// move up, the ten riders of order 5.1 as the guests, V1's kokpar under truce, and the Host through the live match.
// No three.js and no page: the game hands in what it knows (FeastHost) and the rider; the tests play it under node.
//
//   0 the knots    Sarybai's knots go out by the four roads and the camps come in: FEAST.comeIn s of play after the
//                  step begins, each road's riders said as they arrive.
//   1 the feast    talk to Marat: the household whose flock you brought up says how it came (the save's move up).
//   2 the bout     in the ring on the Table, on foot, against Qaisar of the Naiman (spawn group feast_champion): at
//                  FEAST.yields of his strength he yields. In the saddle the ring is not entered (said once).
//   3 the council  talk to Sarybai: three elders argue and the camps vote to leave the valley at the summer's end.
//   4 down         ride down with the camps to the kokpar field (in the saddle).
//   5 the match    kokpar at dusk for Aq Bulaq, against Karabas's riders, under truce: the match is begun and the
//                  hour is put to dusk; FEAST.live s into it night falls and the Host rides off the ridge and through
//                  the game. The match is broken off, neither won nor lost, and every horse bolts, yours with you.
//   6 the bolt     ride it out and bring him round: he runs away from the Host; turned well off that line against
//                  his pull and held there FEAST.round s, or run out after FEAST.spent s, he comes back to you.
//   7 Sarybai      "Someone has to."
//
// Each beat is a step of ch9_feast (data/quests-chapters.ts), finished by its flag (feast:<beat>) or its talk. The beat
// is read from the quest's step, so a save resumes the beat from its start.

import type { DialogueLine } from '../game/contract.ts';
import { FEAST_QUEST } from '../game/data/quests-chapters.ts';
import { RIDERS } from '../game/data/riders.ts';
import type { Logic } from '../game/logic.ts';
import { UP } from '../game/move-up.ts';
import { moveUpArrived } from './move-up-job.ts';

export const FEAST = {
  /** the camps are in this long after the knots go out, s */
  comeIn: 40,
  /** Qaisar yields at this share of his strength */
  yields: 0.35,
  /**
   * the ring on the flat of the Table above the high camp, facing the camp's fire, and its radius, m: its rope 19 m
   * and more from any prop, fire or yurt (the stones of the Sky Circuit the nearest), 54 m from the camp's fire (it
   * stood on the high pasture fire and its lean-to, at the high camp + (16, 18), until the feast board showed it)
   */
  ring: { x: 184, z: -193, r: 9 },
  /** while the feast is on, the Running Ground's herd grazes here, its nearest horse 40 m and more off the rope */
  pasture: { x: 205, z: -100 },
  /** the kokpar field (layout.ts poi kokpar_field) */
  field: { x: -74, z: 108 },
  /** the match is put to this hour as it begins (dusk), and night falls this long into it, s */
  dusk: 20.4,
  live: 35,
  night: 21.1,
  /** the Host comes off the Ridge of Riders, and his horse runs from it */
  ridge: { x: -150, z: -62 },
  /**
   * turned more than this off the line he bolts on, rad, and held so this long, he is brought round; or he runs out
   * after `spent` s (arcade, Jake's play 2026-12-15: held 2.5 s, run out at 30 s)
   */
  roundCone: 2.0,
  round: 1.5,
  spent: 20,
  /** how fast he pulls back to his own line while he bolts, rad/s (a rein turning him faster wins; it was 0.7), and his pace, m/s */
  pull: 0.5,
  pace: 12,
};

export type FeastBeat = 'idle' | 'knots' | 'feast' | 'bout' | 'council' | 'down' | 'match' | 'bolt' | 'sarybai' | 'done';
const BEATS: FeastBeat[] = ['knots', 'feast', 'bout', 'council', 'down', 'match', 'bolt', 'sarybai'];

/** The guests by name: the ten riders (5.1) come in by their roads, and the three elders who argue at the council. */
export const ELDERS = [
  { id: 'tursyn', name: 'Aqsaqal Tursyn', camp: 'of the Kerey' },
  { id: 'zhaksylyk', name: 'Zhaksylyk', camp: 'of the Naiman' },
  { id: 'esim', name: 'Old Esim', camp: 'of the Argyn' },
];
export const CHAMPION = { id: 'champion', name: 'Qaisar', camp: 'of the Naiman' };
/** How many more guests sit in the far level of detail. */
export const FAR_GUESTS = 40;

/** What the game tells the chapter each frame. */
export interface FeastHost {
  /** the sky's hour, and a story's jump of it (only forward: 7.9) */
  hour(): number;
  setHour(h: number): void;
  /** kokpar: begin it, whether it is live, and break it off with no result */
  startMatch(): boolean;
  matchLive(): boolean;
  breakMatch(): void;
  /** Qaisar's strength, 0..1, or null while he is not up; and he leaves the ring */
  champion(): number | null;
  yieldChampion(): void;
  say(lines: DialogueLine[]): void;
  banner(title: string, line: string, big: boolean): void;
}

export interface FeastRider { x: number; z: number; yaw: number; mounted: boolean }

const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/** Where the Running Ground's herd grazes now: away from the ring while the feast is on, else at home (null). */
export function herdPasture(L: Pick<Logic, 'questState'>): { x: number; z: number } | null {
  return L.questState(FEAST_QUEST) === 'active' ? FEAST.pasture : null;
}

/** Marat's lines: how the flock came up, from the save's move up (move-up-job.ts). */
export function householdLines(L: Pick<Logic, 'kept'>): DialogueLine[] {
  const came = moveUpArrived(L as Logic).length;
  const all = UP.sheep;
  const lost = all - came;
  const how =
    lost === 0
      ? `Every one of them. ${all} ewes went up the Dragon road behind you and ${all} came over the lip. My wife counted twice.`
      : came === 0
        ? 'None of them. Not one ewe of ours came over the lip. We eat with our neighbours tonight, and I do not know how to look at them.'
        : `${came} of ${all}. ${lost === 1 ? 'One' : lost} we left on the road${lost > 3 ? ', and I will not say where' : ''}. Still, ${came} is a flock.`;
  return [
    { who: 'shepherd', text: 'Sit, sit. This is our fire too tonight. They asked me how the flock came up, so ask me.' },
    { who: 'shepherd', text: how },
    { who: 'shepherd', text: came >= all - 2 ? 'Up the crossroads and over the brink with the rider on point. That is how they will sing it.' : 'The road is the road. Next summer we go up slower.' },
  ];
}

/** Who rode in, by road, for the arrival's lines. */
export function arrivals(): Array<{ road: string; names: string[] }> {
  const roads = ['south', 'north', 'east', 'west'] as const;
  return roads.map((r) => ({ road: r, names: RIDERS.filter((d) => d.road === r).map((d) => d.name) }));
}

export class Feast {
  beat: FeastBeat = 'idle';
  /** time in the beat, s (begun again on load) */
  t = 0;
  /** the bolt: the line he runs on, and how long he has been held round */
  boltYaw = 0;
  heldT = 0;
  /** the beat's own events, for the screen and the sound */
  onEvent: ((e: string) => void) | null = null;
  private readonly logic: Logic;
  private readonly host: FeastHost;
  private step = -1;
  private said = new Set<string>();
  private told = false;

  constructor(logic: Logic, host: FeastHost) {
    this.logic = logic;
    this.host = host;
  }

  /** He is bolting now: the game holds him to `boltYaw` at FEAST.pace, against the rein, by FEAST.pull. */
  get bolting(): boolean {
    return this.beat === 'bolt';
  }

  private flag(f: string): void {
    this.logic.setFlag('feast:' + f);
  }

  private event(e: string): void {
    this.onEvent?.(e);
  }

  update(dt: number, r: FeastRider): void {
    const p = this.logic.progress(FEAST_QUEST);
    const beat: FeastBeat = !p ? 'idle' : p.done ? 'done' : BEATS[p.step] ?? 'done';
    if (!p || p.step !== this.step || beat !== this.beat) {
      this.step = p ? p.step : -1;
      this.beat = beat;
      this.t = 0;
      this.enter(beat, r);
    }
    this.t += dt;
    const H = this.host;
    switch (this.beat) {
      case 'knots':
        // the four roads come in one after another
        for (const [i, a] of arrivals().entries()) {
          if (this.t >= ((i + 1) * FEAST.comeIn) / 5 && !this.said.has('road:' + a.road)) {
            this.said.add('road:' + a.road);
            H.banner('The ' + a.road + ' road', a.names.join(', ') + ' and their camps ride in', false);
          }
        }
        if (this.t >= FEAST.comeIn) this.flag('in');
        break;
      case 'bout': {
        const s = H.champion();
        if (r.mounted && Math.hypot(r.x - FEAST.ring.x, r.z - FEAST.ring.z) < FEAST.ring.r + 6 && !this.said.has('ring')) {
          this.said.add('ring');
          H.banner('The bout', 'Nobody rides into the ring. Get down', false);
        }
        if (s !== null && s <= FEAST.yields) {
          H.yieldChampion();
          this.event('yield');
          this.flag('bout');
        }
        break;
      }
      case 'match':
        if (!H.matchLive() && this.t < 1) {
          // the truce match at dusk
          // (the clock only goes forward, 7.9: by day it is put on to dusk; at dusk or after it stands)
          if (H.hour() >= 5 && H.hour() < FEAST.dusk) H.setHour(FEAST.dusk);
          if (H.startMatch()) this.event('match');
        }
        if (this.t >= FEAST.live) {
          // night falls and the Host comes through the game
          if (H.hour() >= 5 && H.hour() < FEAST.night) H.setHour(FEAST.night);
          H.breakMatch();
          this.event('host');
          this.flag('host');
        }
        break;
      case 'bolt': {
        // brought round: turned off his own line, more than roundCone from it, and held there
        const off = Math.abs(wrap(r.yaw - this.boltYaw));
        this.heldT = r.mounted && this.t > 3 && off > FEAST.roundCone ? this.heldT + dt : 0;
        if (this.heldT >= FEAST.round || this.t >= FEAST.spent || !r.mounted) {
          this.event(this.heldT >= FEAST.round ? 'round' : 'spent');
          this.flag('round');
        }
        break;
      }
    }
  }

  /** What a beat does as it begins. */
  private enter(beat: FeastBeat, r: FeastRider): void {
    if (beat === 'knots') this.event('knots');
    if (beat === 'bout' && !this.told) {
      // the feast's talk has been had: the household says how the flock came up
      this.told = true;
      this.host.say(householdLines(this.logic));
    }
    if (beat === 'bolt') {
      // he runs from the ridge the Host came down
      this.boltYaw = Math.atan2(r.x - FEAST.ridge.x, r.z - FEAST.ridge.z);
      this.heldT = 0;
      this.event('bolt');
    }
  }
}
