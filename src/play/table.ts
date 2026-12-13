// Chapter 12, Tengri's Table (order 7.7; V2-BUILD 10, chapter 12; V2-PLAN 4 and "The two moves"). V1's mq_storm with
// the move down put before it, and the Storm Walker made a giant to pass under between strokes of lightning. No
// three.js and no page: the game hands in the rider and the move's phase; the tests play it under node.
//
//   0 storm    the storm comes down off the Table onto the high camp: go to the elder (a talk). He asks the way over
//              the river.
//   1 move     tell him the bridge or the ford (logic.ts offers both: the flag move:via:<crossing>), and the game
//              begins the move down by it (src/game/move.ts, src/play/move-job.ts). When the camp is in at the road
//              camp the step is done (move:down), and its end sets his first: he no longer shies at thunder.
//   2 alone    ride back up alone to the Sky Meadow and find Kozhakhmet (a talk, V1's lines).
//   3 table    out onto Tengri's Table (V1: storm:summon).
//   4 walker   the Storm Walker from the saddle, in passes (WALKER): a blow tells on him only in a pass at a canter or
//              more, and one struck under him, between his legs, tells most. Every stroke of his is shown on the
//              ground before it falls (ai/bosses.ts telegraphs each bolt, stomp and sweep; the sky's own strokes
//              that are not shown fall at least 14 m from the rider, skylife.ts WEATHER.safeR).
//   5 heart    the Heart home to Sarybai at the road camp (V1's lines: "They were already broken.").
//
// The beat is read from the quest's step, so a save resumes the beat from its start; a save in the move resumes the
// move from its own blob (move-job.ts).

import { TABLE } from '../game/data/quests-chapters.ts';
import type { Logic } from '../game/logic.ts';
import type { Via } from '../game/move.ts';

export { TABLE };

/** The Storm Walker's passes (order 7.7). */
export const WALKER = {
  /** a blow is a pass when struck from the saddle at this share of a gallop or more (a canter: pass.ts MISS.speed) */
  pass: 0.45,
  /** a blow that is not a pass glances off the stone of him: this share of it tells */
  glance: 0.15,
  /** under him: the rider within this of his middle when the blow lands, m (his legs stand wider apart) */
  under: 3.4,
  /** a pass struck under him tells this much more (the back of the knee) */
  underMul: 1.6,
  /** what stops a horse at his legs: a post this wide at his middle, m, so a rider can ride in under him */
  legs: 0.5,
} as const;

/** What share of a blow tells on the Storm Walker: none but a pass tells much, and a pass under him most. */
export function walkerBlow(mounted: boolean, gallop: number, fromMiddle: number): number {
  if (!mounted || gallop < WALKER.pass) return WALKER.glance;
  return fromMiddle <= WALKER.under ? WALKER.underMul : 1;
}

export type TableBeat = 'idle' | 'storm' | 'move' | 'alone' | 'table' | 'walker' | 'heart' | 'done';
const BEATS: TableBeat[] = ['storm', 'move', 'alone', 'table', 'walker', 'heart'];

/** What the game should do about the move this frame: begin it by a crossing, mark it done, or nothing. */
export type MoveWant = { start: Via } | 'done' | null;

/** The crossing the elder was told, if any. */
export function crossingOf(L: Pick<Logic, 'hasFlag'>): Via | null {
  for (const c of TABLE.crossings) if (L.hasFlag(TABLE.via + c.via)) return c.via;
  return null;
}

/**
 * The move as the chapter wants it, from the step and the move the game has staged (its phase, or null). In the move's
 * step: a move done (staged, or kept done in the save) marks the step; none staged and a crossing told begins it.
 */
export function moveWant(L: Pick<Logic, 'progress' | 'hasFlag' | 'getBlob'>, staged: 'load' | 'road' | 'done' | null): MoveWant {
  const p = L.progress(TABLE.quest);
  if (!p || p.done || p.step !== TABLE.ask || L.hasFlag(TABLE.down)) return null;
  if (staged === 'done') return 'done';
  if (staged) return null;
  const kept = L.getBlob<{ move?: string; phase?: string }>('move');
  if (kept?.move === 'down') return kept.phase === 'done' ? 'done' : null; // (mid-move, the game puts it back from the save)
  const via = crossingOf(L);
  return via ? { start: via } : null;
}

/** The chapter's beats, said as each begins (the game puts them on the screen: seals-job.ts). */
export class Table {
  beat: TableBeat = 'idle';
  onEvent: ((e: TableBeat | 'crossing') => void) | null = null;
  private readonly logic: Logic;
  private step = -1;
  private told = false;

  constructor(logic: Logic) {
    this.logic = logic;
  }

  update(): void {
    const p = this.logic.progress(TABLE.quest);
    const beat: TableBeat = !p ? 'idle' : p.done ? 'done' : BEATS[p.step] ?? 'done';
    if (!p || p.step !== this.step || beat !== this.beat) {
      const first = this.step === -1 && this.beat === 'idle';
      this.step = p ? p.step : -1;
      this.beat = beat;
      this.told = crossingOf(this.logic) !== null;
      // (a save read back mid-chapter is not told its beat again)
      if (!first || beat === 'storm') this.onEvent?.(beat);
    }
    if (beat === 'move' && !this.told && crossingOf(this.logic)) {
      this.told = true;
      this.onEvent?.('crossing');
    }
  }
}
