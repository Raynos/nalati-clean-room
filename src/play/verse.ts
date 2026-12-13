// Chapter 11, The Verse No One Sings (order 7.3; V2-BUILD 10, chapter 11; V2-PLAN 7). Saule knows the song of Altyn
// Khan has a last verse that nobody sings, and that it is cut in the rock behind the Veil of the Snow Maiden. You
// bring her across the valley by night with the Host's outriders after her, and climb where she cannot. The words
// say what no one remembered: the seal, the horn and the storm hold only while his forty lie with their gold.
// No three.js and no page: the game hands in the rider, the outriders it can see and the gust at the fall; the
// tests play it under node.
//
//   0 night    wait for nightfall with Saule at the fire (a phase step)
//   1 escort   bring her across the valley to the Veil. She waits by the fire until you come for her, then rides at
//              your side (VERSE.behind m back, at most VERSE.pace m/s). A third of the way over, the Host's three
//              outriders come out of the dark (the game spawns them: VERSE.outriders). One that rides within
//              VERSE.reach m of her for VERSE.grab s throws her: the beat starts again, from the fire. With her
//              within VERSE.arrive m of the fall, the beat is done (verse:across).
//   2 climb    on foot, alone: behind the fall in three reaches (src/game/data/climbs.ts, the Veil); the first hold of
//              each reach is under the water and is only taken while a gust parts it (climb.ts WATER, gust at the
//              fall over VERSE.gust). Standing at the top pays it (climb:veil).
//   3 read     read the verse cut in the rock at the top: on foot at the stone for VERSE.read.secs (verse:read). The
//              journal gains it (song.ts: CUT_VERSE in chapter 11).
//   4 sing     back down to Saule at the foot of the fall: she sings it (verse:sung). V1's line that sends you to
//              Tengri's Table is hers now, at this chapter's end.
//
// The beat is read from the quest's step, so a save resumes the beat from its start.

import { VERSE_QUEST } from '../game/data/quests-chapters.ts';
import type { Logic } from '../game/logic.ts';
import { currentSite, sitePoi } from '../game/site.ts';

export { VERSE_QUEST };

/** The verse cut in the rock (read at the top; the journal gains it). */
export const CUT_VERSE: readonly string[] = [
  'Forty rode down with him into the dark, and their gold lay down with them.',
  'Stone stood watch at the circle, a horn was blown over the Host, and Tengri set a storm on the Table.',
  'While the forty lie with their gold, the three hold fast.',
  'Take the gold, and they fail, one after another.',
];

export const VERSE = {
  /** the Veil of the Snow Maiden (layout.ts poi waterfall): she is across when this near it, m */
  veil: { x: -138, z: -150 },
  arrive: 16,
  /** where she stands while you climb, by the pool below the cave */
  foot: { x: -136.5, z: -146.5 },
  /** at your side: this far back, m; her top pace, m/s; she sets off when you come this near her, m */
  behind: 5,
  pace: 11,
  fetch: 10,
  /** the outriders come out this far along the way (share of it), three of them, this far ahead of her, m */
  outriders: { at: 0.33, n: 3, ahead: 45, enemy: 'ghost', group: 'verse_outriders' },
  /** an outrider this near her this long throws her, m and s */
  reach: 3.5,
  grab: 1.0,
  /** the water behind the fall parts while the gust there is over this (0..1): in the valley's wind about every
   * 14 s for 3.7 s, and never more than about 30 s shut (tests/chapter11.test.ts) */
  gust: 0.3,
  /** the verse stone at the top of the climb, how near and how long it is read, m and s */
  read: { x: -140, z: -160.2, r: 2.6, y: 67, secs: 2 },
  /** she sings it when you come back to her this near, m */
  sing: 9,
  /** the way down from the shelf on foot (no steeper than 42 degrees): east along it, and down the slope beyond */
  down: [{ x: -132, z: -163 }, { x: -124, z: -167 }, { x: -117, z: -159 }, { x: -119, z: -154 }, { x: -127, z: -154 }, { x: -135, z: -147 }],
};

export type VerseBeat = 'idle' | 'night' | 'escort' | 'climb' | 'read' | 'sing' | 'done';
const BEATS: VerseBeat[] = ['night', 'escort', 'climb', 'read', 'sing'];

export interface VerseRider { x: number; y: number; z: number; mounted: boolean }
/** What the game sees each frame: the outriders (alive, in the saddle, not faded) and the gust at the fall. */
export interface VerseSeen { outriders: ReadonlyArray<{ x: number; z: number }>; gust: number }

/** Saule as the chapter moves her: where, which way, how fast, in the saddle, and whether she is out with you. */
export interface Saule { x: number; z: number; yaw: number; speed: number; mounted: boolean; shown: boolean }

export class Verse {
  beat: VerseBeat = 'idle';
  /** time in the beat, s (begun again on load) */
  t = 0;
  readonly saule: Saule = { x: 0, z: 0, yaw: 0, speed: 0, mounted: true, shown: false };
  /** the escort: she waits by the fire for you; how far she has come (0..1); the outriders are out */
  waiting = true;
  progress = 0;
  outridersOut = false;
  /** the water behind the fall is parted now (climb.ts WATER reads it) */
  parted = false;
  /** the beat's own events, for the screen ('setoff', 'outriders', 'thrown', 'parted', ...) */
  onEvent: ((e: string) => void) | null = null;
  private readonly logic: Logic;
  private step = -1;
  private grabT = 0;
  private readT = 0;
  private start = { x: 0, z: 0 };
  private way = 1;

  constructor(logic: Logic) {
    this.logic = logic;
  }

  private event(e: string): void {
    this.onEvent?.(e);
  }

  /** Where she waits to set off: by the camp's fire, wherever the camp stands. */
  private home(): { x: number; z: number } {
    const f = sitePoi(currentSite(this.logic), 'campfire');
    return { x: f.x + 3, z: f.z + 2 };
  }

  /** Back to the fire: the escort from its start. */
  private restart(): void {
    const h = this.home();
    this.start = h;
    this.way = Math.max(1, Math.hypot(VERSE.veil.x - h.x, VERSE.veil.z - h.z));
    Object.assign(this.saule, { x: h.x, z: h.z, speed: 0, mounted: true, shown: true });
    this.waiting = true;
    this.progress = 0;
    this.outridersOut = false;
    this.grabT = 0;
  }

  update(dt: number, r: VerseRider, seen: VerseSeen): void {
    const p = this.logic.progress(VERSE_QUEST);
    const beat: VerseBeat = !p ? 'idle' : p.done ? 'done' : BEATS[p.step] ?? 'done';
    if (!p || p.step !== this.step || beat !== this.beat) {
      this.step = p ? p.step : -1;
      this.beat = beat;
      this.t = 0;
      this.enter(beat);
    }
    this.t += dt;
    const was = this.parted;
    this.parted = seen.gust >= VERSE.gust;
    if (this.parted && !was && (this.beat === 'climb' || this.beat === 'escort')) this.event('parted');
    const S = this.saule;
    switch (this.beat) {
      case 'escort': {
        if (this.waiting) {
          if (Math.hypot(r.x - S.x, r.z - S.z) < VERSE.fetch) {
            this.waiting = false;
            this.event('setoff');
          }
          break;
        }
        // at your side, a little back, as fast as she can
        const dx = r.x - S.x;
        const dz = r.z - S.z;
        const d = Math.hypot(dx, dz);
        const go = Math.max(0, d - VERSE.behind);
        const v = Math.min(VERSE.pace, go * 1.5);
        if (d > 0.01) {
          S.x += (dx / d) * Math.min(go, v * dt);
          S.z += (dz / d) * Math.min(go, v * dt);
          if (v > 0.3) S.yaw = Math.atan2(dx, dz);
        }
        S.speed = v;
        const left = Math.hypot(VERSE.veil.x - S.x, VERSE.veil.z - S.z);
        this.progress = Math.max(this.progress, 1 - left / this.way);
        if (!this.outridersOut && this.progress >= VERSE.outriders.at) {
          this.outridersOut = true;
          this.event('outriders');
        }
        // an outrider at her side: she is thrown, and it starts again from the fire
        const near = seen.outriders.some((o) => Math.hypot(o.x - S.x, o.z - S.z) < VERSE.reach);
        this.grabT = near ? this.grabT + dt : 0;
        if (this.grabT >= VERSE.grab) {
          this.event('thrown');
          this.restart();
          break;
        }
        if (left < VERSE.arrive) {
          this.event('across');
          this.logic.setFlag('verse:across');
        }
        break;
      }
      case 'read': {
        const atStone = !r.mounted && r.y > VERSE.read.y && Math.hypot(r.x - VERSE.read.x, r.z - VERSE.read.z) < VERSE.read.r;
        this.readT = atStone ? this.readT + dt : 0;
        if (this.readT >= VERSE.read.secs) {
          this.event('read');
          this.logic.setFlag('verse:read');
        }
        break;
      }
      case 'sing':
        if (Math.hypot(r.x - S.x, r.z - S.z) < VERSE.sing) {
          this.event('sung');
          this.logic.setFlag('verse:sung');
        }
        break;
    }
  }

  /** The outriders' place as they come out: ahead of her on the way to the fall, spread across it. */
  outriderSpots(): Array<{ x: number; z: number }> {
    const S = this.saule;
    const dx = VERSE.veil.x - S.x;
    const dz = VERSE.veil.z - S.z;
    const d = Math.hypot(dx, dz) || 1;
    const ux = dx / d;
    const uz = dz / d;
    const ahead = Math.min(VERSE.outriders.ahead, d * 0.8);
    return Array.from({ length: VERSE.outriders.n }, (_, i) => {
      const side = (i - (VERSE.outriders.n - 1) / 2) * 9;
      return { x: S.x + ux * ahead - uz * side, z: S.z + uz * ahead + ux * side };
    });
  }

  private enter(beat: VerseBeat): void {
    const S = this.saule;
    this.readT = 0;
    if (beat === 'night') {
      const h = this.home();
      Object.assign(S, { x: h.x, z: h.z, speed: 0, mounted: true, shown: false });
    } else if (beat === 'escort') {
      this.restart();
      this.event('escort');
    } else if (beat === 'climb' || beat === 'read' || beat === 'sing') {
      // she waits by the pool below the fall, on her feet
      Object.assign(S, { x: VERSE.foot.x, z: VERSE.foot.z, yaw: Math.atan2(VERSE.veil.x - VERSE.foot.x, VERSE.veil.z - VERSE.foot.z) + Math.PI, speed: 0, mounted: false, shown: true });
      if (beat === 'climb') this.event('climb');
    } else {
      S.shown = false;
    }
  }
}
