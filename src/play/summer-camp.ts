// The camp moves with the grass in the summer after the Khan (order 8.7; V2-PLAN 6, "The summer goes on"): a day at
// the road camp by the bridge, a day at the high camp on the Sky Meadow, and so on. summer.ts says when it goes and
// how (campWant); this stages it through the move's own machinery (move-job.ts, a summer's Trip):
//  - with the rider on point (he told the elder so), the camp sets out from where it stands once he is at it, and he
//    rides the move as he rode the move down: ropes the loads, then brings the herd on behind the string;
//  - without him, the camp is staged in at the other camp, pitched, while he is out of sight of both, and the site
//    moves there.
// Each staged move puts away the one before it, so the camp's beasts stand once, where the camp is. No three.js.

import type { Logic } from '../game/logic.ts';
import { summerTrip, type MoveSave, type Trip, type Via } from '../game/move.ts';
import { type SiteId, currentSite, setSite } from '../game/site.ts';
import { POINT_FLAG, SUMMER_CAMP, SUMMER_FLAG, campDue, campMoved, campSetsOut, campWant, otherCamp } from '../game/summer.ts';
import type { StagedMove } from './move-job.ts';

export interface SummerCampHost {
  logic: Logic;
  /** the move staged now (chapter 12's, done at the road camp, or a summer's), or null */
  staged(): StagedMove | null;
  /** stage this move in place of the one staged now (move-job.ts startMoveJob) */
  stage(o: { trip: Trip; via: Via; seed: number; arrive: boolean }): Promise<StagedMove>;
  /** stand the camp's fire, board, pole and people at a site (director.setSite) */
  site(site: SiteId): void;
  banner(kind: string, text: string, sub: string, big: boolean): void;
}

const NAME: Record<'high' | 'road', string> = { high: 'up to the high pasture', road: 'down to the road camp by the bridge' };

export class SummerCamp {
  /** a move being staged (the cast loads its bodies) */
  private asking = false;
  /** the day the screen last said the camp moves */
  private told = -1;
  /** the last move set going here: where, and whether he rode point (the bot reads it) */
  last: { go: 'high' | 'road'; point: boolean; day: number } | null = null;
  private readonly host: SummerCampHost;

  constructor(host: SummerCampHost) {
    this.host = host;
  }

  /** A summer's move is under way (staged and not yet in). */
  get moving(): boolean {
    const st = this.host.staged();
    return !!st && st.job.trip.kind === 'summer' && st.job.phase !== 'done';
  }

  update(hour: number, rider: { x: number; z: number }): void {
    const L = this.host.logic;
    if (this.asking || !L.hasFlag(SUMMER_FLAG)) return;
    const moving = this.moving;
    // at dawn of a day it moves, the screen says so, once
    if (!moving && this.told !== L.day && campDue(L, hour) && hour < SUMMER_CAMP.waitTill) {
      this.told = L.day;
      const go = otherCamp(currentSite(L));
      this.host.banner('The camp moves today', `${NAME[go][0].toUpperCase()}${NAME[go].slice(1)}`,
        L.hasFlag(POINT_FLAG) ? 'Sarybai waits for you at the camp to ride point' : 'It goes without you: tell Sarybai if you would ride point', false);
    }
    const want = campWant(L, hour, rider, moving);
    if (!want) return;
    campMoved(L);
    const trip = summerTrip(want.go, campSetsOut(L.getBlob<MoveSave>('move')));
    this.asking = true;
    this.last = { go: want.go, point: want.point, day: L.day };
    if (want.point) this.host.banner('The camp moves', `${NAME[want.go][0].toUpperCase()}${NAME[want.go].slice(1)}`, 'You ride point: rope the loads, then bring the herd on behind the string', true);
    void this.host.stage({ trip, via: 'bridge', seed: 1 + (L.day % 97), arrive: !want.point }).then(() => {
      if (want.point) return;
      // it went on its own: it is in at the other camp, pitched
      setSite(L, want.go);
      this.host.site(want.go);
    }).finally(() => {
      this.asking = false;
    });
  }
}
