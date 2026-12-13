// The four puzzles' places and prizes (V2-BUILD 6.1a; src/game/puzzles.ts has how each works).

import { type Floor, ShadowPuzzle, StonePuzzle, WaterPuzzle, WindPuzzle, layCircle } from '../puzzles.ts';

/** What each puzzle gives at its end, and the flag it sets (paid once: a save that holds the flag is not paid again). */
export const PRIZES: Record<string, { flag: string; item: string; title: string; line: string }> = {
  circle: { flag: 'puzzle:circle', item: 'watcher_eye', title: 'The circle opens', line: 'Three shadows on three stones. The Watchers step back.' },
  crags: { flag: 'puzzle:crags', item: 'boots_ibex', title: 'The crag sings', line: 'Three stones in one gust. The rock gives up a hunter\'s cache.' },
  veil: { flag: 'puzzle:veil', item: 'charm_kamshy', title: 'The basin is dry', line: 'Under the water, a cache wrapped in oiled felt.' },
  barrow: { flag: 'puzzle:barrow', item: 'charm_sun', title: 'The marks are covered', line: 'Two stones on the Forty\'s marks. A niche opens in the wall.' },
};

/** The Circle of the Watchers' middle (layout.ts poi stone_ring). */
export const CIRCLE = { x: 190, z: 138 };
/** The three holed stones on the Leopard Crags, round the eyrie shelf, and how the crag turns the wind at each. */
export const CRAG_STONES: Array<{ x: number; z: number; bend: number }> = [
  { x: -133, z: -186, bend: 0.75 },
  { x: -117, z: -204, bend: -0.55 },
  { x: -110, z: -184, bend: 0.1 },
];
/** The alcove behind the Veil (layout.ts poi veil_cave): the spout at the back, the channel stone, the plug. */
export const VEIL = { x: -139.9, z: -151.9, y: 45.3 };
/** The ossuary's floor of flags between the four sarcophagi (dungeon-plan.ts ROOMS 'ossuary'). */
export const OSSUARY: Floor = { x0: 130, z0: 23.75, y: -7, cell: 1.5, cols: 5, rows: 4, shut: [[2, 1]], marks: [[0, 3], [4, 0]] };
export const OSSUARY_STONES: Array<[number, number]> = [[1, 2], [3, 1]];

export interface Puzzles {
  circle: ShadowPuzzle;
  crags: WindPuzzle;
  veil: WaterPuzzle;
  barrow: StonePuzzle;
}

/** The four, laid on the ground as it is (heightAt: the zone's). */
export function makePuzzles(heightAt: (x: number, z: number) => number): Puzzles {
  const mid = { x: CIRCLE.x, y: heightAt(CIRCLE.x, CIRCLE.z), z: CIRCLE.z };
  const part = (dx: number, dz: number, word: string) => ({ x: VEIL.x + dx, y: VEIL.y, z: VEIL.z + dz, word });
  return {
    circle: layCircle(mid, heightAt),
    crags: new WindPuzzle(CRAG_STONES.map((s, i) => ({ x: s.x, y: heightAt(s.x, s.z), z: s.z, bend: s.bend, turn: (i * 3) % 8 }))),
    veil: new WaterPuzzle({ spout: part(0, -1.2, 'Turn the spout'), channel: part(-1.5, -0.2, 'Move the channel stone'), plug: part(1.4, 0.4, 'Draw the plug') }),
    barrow: new StonePuzzle(OSSUARY, OSSUARY_STONES),
  };
}
