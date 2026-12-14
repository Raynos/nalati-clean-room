// The tracker under the mounds (Gate 4, boss-guardian and last-fifteen). Below ground the step's mark and its
// distance went straight at the barrow's door in the field (a barrow group's place is its POI), so in the hall and
// the ossuary they pointed back the way he came and never fell as he went deeper. Here the way runs through the
// rooms as they are built: from the floor he stands on, door by door (dungeon-plan.ts DOORWAYS, and the span's two
// ends and its gap), to the room the step is in, or out by the stair to a goal on the grass. The mark is the next
// door on that way at least NEXT m off, and the distance is the whole way's length.
// Pure (no three.js): the game hands in where he is and the goal and gets back the mark and the length.

import { BOXES, DOORWAYS, type DBox, EXIT_AT, SURFACE_OUT, boxFloor, getRoom } from './dungeon-plan.ts';

export interface WayGoal {
  x: number;
  z: number;
  /** The barrow room the goal is in, or '' / undefined for a goal on the grass. */
  room?: string;
}

export interface BarrowWay {
  /** Where the mark stands: the next door on the way, or the goal itself in his own floor. */
  x: number;
  z: number;
  /** The whole way's length from him, m. */
  dist: number;
  /** The way's length past the mark, m (dist less the straight run to the mark). */
  rest: number;
}

export const BARROW_WAY = {
  /** The mark is the farthest door on the way he can walk straight to with this much room either side, m. */
  margin: 0.35,
};

/**
 * Where a step whose group is in a room is done (default: the room's anchor). The hall is crossed, not stood in: its
 * step is done past its east door (director.ts barrowFlags, x > 144.5), so its mark is that door.
 */
const ROOM_GOAL: Record<string, { x: number; z: number }> = {
  hall_forty: { x: 145, z: 44 },
};

/** A room's name as said in a line ("the Ossuary", "the Hall of the Forty"); "the barrow" for none. */
export function roomName(room: string): string {
  const n = getRoom(room)?.name;
  if (!n) return 'the barrow';
  return n.startsWith('The ') ? 'the ' + n.slice(4) : 'the ' + n;
}

/** The step's place under the mounds for a group of `room`: its anchor, or where its room is crossed. */
export function roomGoal(room: string): { x: number; z: number; room: string } | null {
  const g = ROOM_GOAL[room];
  if (g) return { ...g, room };
  const r = getRoom(room);
  return r ? { x: r.anchor.x, z: r.anchor.z, room } : null;
}

interface Link {
  id: string;
  x: number;
  z: number;
  a: string;
  b: string;
}

/** The ways between floors: the doors, and the span's two ends and its gap (one room, four floors). */
const LINKS: Link[] = [
  ...DOORWAYS,
  { id: 'span_w', x: 154, z: 44, a: 'chasm_west', b: 'span_a' },
  { id: 'span_gap', x: 162.25, z: 44, a: 'span_a', b: 'span_b' },
  { id: 'span_e', x: 170, z: 44, a: 'span_b', b: 'chasm_east' },
];

const EPS = 0.05;
const inside = (b: DBox, x: number, z: number): boolean =>
  Math.abs(x - b.x) <= b.w / 2 + EPS && Math.abs(z - b.z) <= b.d / 2 + EPS;

/** The floor box he stands on: one under him near his height, else the nearest of his room's. */
export function floorUnder(x: number, y: number, z: number, room: string): DBox | null {
  let best: DBox | null = null;
  let bd = Infinity;
  for (const b of BOXES) {
    if (inside(b, x, z) && Math.abs(boxFloor(b, x, z) - y) < 3) return b;
    if (b.room !== room) continue;
    const dx = Math.max(0, Math.abs(x - b.x) - b.w / 2);
    const dz = Math.max(0, Math.abs(z - b.z) - b.d / 2);
    const d = dx * dx + dz * dz;
    if (d < bd) {
      bd = d;
      best = b;
    }
  }
  return best;
}

/** Floor at (x, z): on a box, or over the span's gap, which is jumped. */
const floorAt = (x: number, z: number): boolean => BOXES.some((b) => inside(b, x, z)) || (Math.abs(z - 44) < 0.8 && x > 160.9 && x < 163.6);

/** Floor all the way along the line from (x0, z0) to (x1, z1), with room either side: no wall, jamb or drop on it. */
function clear(x0: number, z0: number, x1: number, z1: number): boolean {
  const m = BARROW_WAY.margin;
  const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.1);
  for (let k = 1; k < n; k++) {
    const x = x0 + ((x1 - x0) * k) / n;
    const z = z0 + ((z1 - z0) * k) / n;
    if (!floorAt(x, z) || !floorAt(x + m, z) || !floorAt(x - m, z) || !floorAt(x, z + m) || !floorAt(x, z - m)) return false;
  }
  return true;
}

/** The floor box a goal in `room` lies in (the nearest of the room's when it is not on one). */
function goalBox(x: number, z: number, room: string): DBox | null {
  let best: DBox | null = null;
  let bd = Infinity;
  for (const b of BOXES) {
    if (b.room !== room) continue;
    const dx = Math.max(0, Math.abs(x - b.x) - b.w / 2);
    const dz = Math.max(0, Math.abs(z - b.z) - b.d / 2);
    const d = dx * dx + dz * dz;
    if (d < bd) {
      bd = d;
      best = b;
    }
  }
  return best;
}

/**
 * The way to `goal` for a rider in barrow room `room` at (x, y, z).
 * `shut` names doors that do not pass now (the grille); a goal behind one is led to as if it were open (its step
 * is on the far side of the puzzle that lifts it). Null when he is not on a barrow floor.
 */
export function barrowWay(
  x: number, y: number, z: number, room: string, goal: WayGoal, shut: ReadonlySet<string> = new Set(),
): BarrowWay | null {
  if (!room) return null;
  const from = floorUnder(x, y, z, room);
  if (!from) return null;
  // a goal on the grass: out by the dromos stair, then straight from the door to it
  const up = !goal.room;
  const to = up ? goalBox(EXIT_AT.x, EXIT_AT.z, 'antechamber') : goalBox(goal.x, goal.z, goal.room!);
  if (!to) return null;
  const end = up ? { x: EXIT_AT.x, z: EXIT_AT.z } : { x: goal.x, z: goal.z };
  const tail = up ? Math.hypot(goal.x - SURFACE_OUT.x, goal.z - SURFACE_OUT.z) + Math.hypot(SURFACE_OUT.x - EXIT_AT.x, SURFACE_OUT.z - EXIT_AT.z) : 0;
  const L = LINKS;
  const run = (skip: ReadonlySet<string>): BarrowWay | null => {
    // Dijkstra over the links: node i < n is link i, n is the goal
    const n = L.length;
    const dist = new Array<number>(n + 1).fill(Infinity);
    const prev = new Array<number>(n + 1).fill(-1);
    const done = new Array<boolean>(n + 1).fill(false);
    const touches = (k: Link, box: string): boolean => k.a === box || k.b === box;
    for (let i = 0; i < n; i++) if (!skip.has(L[i].id) && touches(L[i], from.id)) dist[i] = Math.hypot(L[i].x - x, L[i].z - z);
    if (from.id === to.id) dist[n] = Math.hypot(end.x - x, end.z - z);
    for (;;) {
      let u = -1;
      for (let i = 0; i <= n; i++) if (!done[i] && dist[i] < Infinity && (u < 0 || dist[i] < dist[u])) u = i;
      if (u < 0 || u === n) break;
      done[u] = true;
      const k = L[u];
      for (let v = 0; v < n; v++) {
        if (done[v] || skip.has(L[v].id)) continue;
        const o = L[v];
        if (!(touches(o, k.a) || touches(o, k.b))) continue;
        const d = dist[u] + Math.hypot(o.x - k.x, o.z - k.z);
        if (d < dist[v]) {
          dist[v] = d;
          prev[v] = u;
        }
      }
      if (touches(k, to.id)) {
        const d = dist[u] + Math.hypot(end.x - k.x, end.z - k.z);
        if (d < dist[n]) {
          dist[n] = d;
          prev[n] = u;
        }
      }
    }
    if (dist[n] === Infinity) return null;
    // the hops from him to the goal, each with the way's length from it on; the mark is the farthest he can walk
    // straight to (past a door he stands in, never off the span's edge or across a jamb)
    const hops: Array<{ x: number; z: number; on: number }> = [{ ...end, on: 0 }];
    for (let u = prev[n]; u >= 0; u = prev[u]) hops.unshift({ x: L[u].x, z: L[u].z, on: dist[n] - dist[u] });
    let i = 0;
    while (i < hops.length - 1 && clear(x, z, hops[i + 1].x, hops[i + 1].z)) i++;
    const mark = hops[i];
    const rest = mark.on + tail;
    return { x: mark.x, z: mark.z, dist: Math.hypot(mark.x - x, mark.z - z) + rest, rest };
  };
  return run(shut) ?? run(new Set());
}
