// The sound of the valley (docs/V2-BUILD.md order 5.13b): the air of each place by the hour. The river and the
// stream are heard by their own distance (game.ts); this is the rest of the valley's air, each place's beds by the
// part of the day:
//
//   marsh    Heron Marsh: frogs that wake at dusk, the reeds always
//   meadow   the open grass below the ridges: grasshoppers in the sun, crickets at night, larks by day
//   ridge    high ground: the wind up there, no insects, fewer birds
//   camp     among the yurts (opening-sound.ts campAir): it takes the place of the meadow there
//
// tests/valley-sound.test.ts walks each place at each hour and fails on a silent one.

import type { LoopId } from '../audio/audio.ts';
import type { TimePhase } from '../game/contract.ts';
import { POIS } from '../world/layout.ts';
import { campAir, campNear } from './opening-sound.ts';

/** The beds this file sets. game.ts sets each once a frame, from here only. */
export const VALLEY_BEDS = ['marsh', 'meadow_insects', 'birds_day', 'crickets_night', 'wind_high', 'camp_life'] as const satisfies readonly LoopId[];
export type ValleyBed = (typeof VALLEY_BEDS)[number];
export type ValleyAir = Record<ValleyBed, number>;

export type Place = 'marsh' | 'meadow' | 'ridge' | 'camp';

/** Each place's beds at each part of the day, 0 to 1, where it is all that place. */
export const PLACE_AIR: Record<Exclude<Place, 'camp'>, Record<TimePhase, Partial<ValleyAir>>> = {
  marsh: {
    dawn: { marsh: 0.5, birds_day: 0.45 },
    day: { marsh: 0.2, birds_day: 0.35, meadow_insects: 0.2 },
    dusk: { marsh: 0.9, crickets_night: 0.3 },
    night: { marsh: 1, crickets_night: 0.35 },
  },
  meadow: {
    dawn: { birds_day: 0.5 },
    day: { birds_day: 0.4, meadow_insects: 0.55 },
    dusk: { crickets_night: 0.45, meadow_insects: 0.15 },
    night: { crickets_night: 0.5 },
  },
  ridge: {
    dawn: { wind_high: 0.5, birds_day: 0.2 },
    day: { wind_high: 0.45, birds_day: 0.15 },
    dusk: { wind_high: 0.55 },
    night: { wind_high: 0.6, crickets_night: 0.1 },
  },
};

const MARSH = POIS.find((p) => p.id === 'reed_marsh')!;

/** How much of a place is the marsh: 1 in its reeds, 0 from 50 m past them. */
export function marshNear(x: number, z: number): number {
  const d = Math.hypot(x - MARSH.x, z - MARSH.z) - MARSH.r;
  return Math.min(1, Math.max(0, 1 - d / 50));
}

/**
 * How much of a place is the ridge, by the ground's height (m; the valley floor is 0 to 6): none under 20 m, all of it
 * from 60 m. The Rim is a fifth ridge, the Running Ground two thirds, the crags all of it.
 */
export function ridgeNear(height: number): number {
  return Math.min(1, Math.max(0, (height - 20) / 40));
}

/**
 * The valley's air at a place and a part of the day.
 * `height`: the ground's height there. The camp, the marsh and the ridge each take their share; the meadow has the rest.
 */
export function valleyAir(phase: TimePhase, x: number, z: number, height: number): ValleyAir {
  const camp = campNear(x, z);
  const marsh = marshNear(x, z) * (1 - camp);
  const ridge = ridgeNear(height) * (1 - camp) * (1 - marsh);
  const meadow = Math.max(0, 1 - camp - marsh - ridge);
  const air: ValleyAir = { marsh: 0, meadow_insects: 0, birds_day: 0, crickets_night: 0, wind_high: 0, camp_life: 0 };
  const add = (beds: Partial<ValleyAir>, w: number): void => {
    for (const k of VALLEY_BEDS) air[k] += (beds[k] ?? 0) * w;
  };
  add(PLACE_AIR.marsh[phase], marsh);
  add(PLACE_AIR.ridge[phase], ridge);
  add(PLACE_AIR.meadow[phase], meadow);
  // the camp brings its own (and its birds and crickets hold over the steppe's)
  const c = campAir(phase, camp);
  air.camp_life = c.camp_life;
  air.birds_day = Math.max(air.birds_day, c.birds_day * camp);
  air.crickets_night = Math.max(air.crickets_night, c.crickets_night * camp);
  return air;
}
