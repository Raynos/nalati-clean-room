// Chapter 10, The Host on the Ridge (order 7.2; V2-BUILD 10, chapter 10). V1's chapter with his first put before the
// fight: the Host rides past you along the ridge by night, and he learns to stand while the dead go by; then the Host
// turns, and the fight is passes at a gallop. No three.js and no page: the game hands in the rider and the Host's
// riders it can see; the tests play it under node.
//
//   0 night    wait for nightfall (a phase step)
//   1 up       ride up onto the Ridge of Riders, in the saddle. The Host rides its line along the ridge and does not
//              turn on you (riders.ts HOST.passing) unless you strike it.
//   2 beside   the Host rides past: hold him beside it. In the saddle within BESIDE.near m of a rider of the Host on
//              its line, for BESIDE.secs s in all. Green, he shies from the dead (horse-mind.ts MIND.deadAt); at the end
//              of the beat he stands, and the step's end sets his first (first:dead). Then the Host turns on you.
//   3 fight    five riders of the Host unhorsed from the saddle: a heavy pass throws a rider of the Host and the dead
//              unhorsed are laid (riders.ts ghostRider.hit, encounters.ts hurt). The lance head on at a gallop, the
//              sabre abeam at a gallop, the javelin thrown ahead (pass.ts javelinForce).
//   4 bek      Kara Bek, as V1.
//   5 Saule    as V1.
//
// The beat is read from the quest's step, so a save resumes the beat from its start.

import type { Logic } from '../game/logic.ts';

export const RIDGE_QUEST = 'mq_riders';

export const BESIDE = {
  /** a rider of the Host on its line this near the rider in the saddle counts, m (inside the 30 m he fears: MIND.deadAt) */
  near: 22,
  /** held beside them this long in all, s: about one pass of the file of six at its pace */
  secs: 12,
  /** when the Host turns, its riders this near are turned onto you, m */
  turn: 90,
};

export type RidgeBeat = 'idle' | 'night' | 'up' | 'beside' | 'fight' | 'bek' | 'saule' | 'done';
const BEATS: RidgeBeat[] = ['night', 'up', 'beside', 'fight', 'bek', 'saule'];

/** A rider of the Host as the game sees him: where, and whether he is riding his line (not fighting, not faded). */
export interface HostSeen { x: number; z: number; onLine: boolean }
export interface RidgeRider { x: number; z: number; mounted: boolean }

export class HostRidge {
  beat: RidgeBeat = 'idle';
  /** time in the beat, s (begun again on load) */
  t = 0;
  /** how long he has been held beside the Host, s */
  heldT = 0;
  /** the beat's own events, for the screen and the sound ('beside', 'near', 'turn', 'fight') */
  onEvent: ((e: string) => void) | null = null;
  private readonly logic: Logic;
  private step = -1;
  private near = false;

  constructor(logic: Logic) {
    this.logic = logic;
  }

  /** The Host keeps its line (riders.ts HOST.passing): on the ride up and while it rides past, by night. */
  passing(night: boolean): boolean {
    return night && (this.beat === 'up' || this.beat === 'beside');
  }

  update(dt: number, r: RidgeRider, host: readonly HostSeen[], night: boolean): void {
    const p = this.logic.progress(RIDGE_QUEST);
    const beat: RidgeBeat = !p ? 'idle' : p.done ? 'done' : BEATS[p.step] ?? 'done';
    if (!p || p.step !== this.step || beat !== this.beat) {
      const was = this.beat;
      this.step = p ? p.step : -1;
      this.beat = beat;
      this.t = 0;
      this.heldT = 0;
      this.near = false;
      if (beat === 'beside') this.onEvent?.('beside');
      if (beat === 'fight') this.onEvent?.(was === 'beside' ? 'turn' : 'fight');
    }
    this.t += dt;
    if (this.beat !== 'beside' || !night) return;
    let near = false;
    if (r.mounted) {
      for (const h of host) {
        if (h.onLine && Math.hypot(h.x - r.x, h.z - r.z) < BESIDE.near) {
          near = true;
          break;
        }
      }
    }
    if (near && !this.near) this.onEvent?.('near');
    this.near = near;
    if (near) this.heldT += dt;
    if (this.heldT >= BESIDE.secs) this.logic.setFlag('riders:beside');
  }
}
