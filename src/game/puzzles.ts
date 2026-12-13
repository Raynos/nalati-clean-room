// The puzzles (V2-BUILD 6.1a; V2-PLAN 5, "Climbing and puzzles"): four kinds, each made of what the valley has,
// each with something at its end worth the trouble. No three.js: the game (src/play/puzzles.ts) and the tests use it.
//
//  - Shadows (the Circle of the Watchers): three Watchers stand on turning stones, each with a carved hand held out
//    from its side. The low sun throws the hand's shadow long across the circle; turned right, at the hour the sun is
//    low, the three shadows fall together on the mound stone in the middle, and the circle opens. The hour is the
//    sky's one clock (7.9): at noon the shadows are short and nothing can be done.
//  - Wind (the Leopard Crags): three holed stones on the crags. A stone sings when a gust blows through its hole.
//    The crag turns the wind at each stone its own way, so each hole is turned to the wind where it stands (the
//    grass and the snow show it). When the three sing in one gust, the cache in the rock opens.
//  - Water (the cave behind the Veil): the fall's water fills a basin over the cache. A spout, a channel stone and a
//    plug: the basin drains only with the fall turned into the side channel, that channel turned out under the Veil
//    and the plug drawn. Water takes time: the basin is a level that rises and falls.
//  - Stones (the barrow's ossuary): two stones on a floor of flags between the sarcophagi, two flags with the
//    Forty's mark. Push each stone onto a mark (a stone moves one flag, away from you, if the next is free).
//
// Each is a small state with act(part) (the game's interact, on the part he stands at), update(dt, world) and
// solved. The prize is paid once (logic's flag `puzzle:<id>` and the item), by the game.

import { clamp, wrapAngle } from '../core/math.ts';

export interface PuzzlePart {
  /** where he stands to work it (within `reach`), and what the prompt says */
  x: number;
  y: number;
  z: number;
  word: string;
}

export const PUZZLE = {
  /** he works a part from this close, m */
  reach: 1.9,
  /** shadows: the hand's height over the ground and its reach from the stone's middle, m; how near its mark a shadow must fall */
  hand: { h: 0.8, out: 2.2, ring: 0.8 },
  /** wind: a stone sings with the wind within this of its hole's line, rad, and the gust over this; the three within `together` s */
  wind: { line: 0.45, gust: 0.45, together: 1.6 },
  /** water: the fall's flow and the plug's (a share of the basin a second), and the level the cache shows at */
  water: { fall: 0.06, plug: 0.05, spill: 0.04, shows: 0.08 },
};

/** The direction toward the sun at an hour: the sky's own (src/world/sky.ts Sky.sunAt), unnormalised parts as there. */
export function sunAt(hour: number): { x: number; y: number; z: number } {
  let x: number;
  let y: number;
  let z: number;
  if (hour < 6 || hour > 20) {
    const n = hour < 6 ? (hour + 4) / 10 : (hour - 20) / 10;
    x = -Math.cos(n * Math.PI);
    y = -Math.sin(n * Math.PI) * 0.9 - 0.02;
    z = 0.3;
  } else {
    const a = ((hour - 6) / 14) * Math.PI;
    x = Math.cos(a);
    y = Math.sin(a) * 1.05;
    z = 0.62 * Math.max(0, Math.sin(a)) + 0.32;
  }
  const l = Math.hypot(x, y, z);
  return { x: x / l, y: y / l, z: z / l };
}

// ------------------------------------------------------------------ shadows

export interface Watcher {
  x: number;
  y: number;
  z: number;
  /** its turn, 0..7, in eighths of a turn (the hand points at yaw = turn * 45 deg) */
  turn: number;
  /** the mark stone its hand's shadow is to fall on */
  mark: { x: number; z: number };
}

export class ShadowPuzzle {
  readonly id = 'circle';
  readonly watchers: Watcher[];
  /** the mound stone in the middle */
  readonly mid: { x: number; y: number; z: number };
  solved = false;

  constructor(mid: { x: number; y: number; z: number }, watchers: Watcher[]) {
    this.mid = mid;
    this.watchers = watchers;
  }

  parts(): PuzzlePart[] {
    return this.watchers.map((w) => ({ x: w.x, y: w.y, z: w.z, word: 'Turn the Watcher' }));
  }

  act(i: number): void {
    if (this.solved) return;
    const w = this.watchers[i];
    w.turn = (w.turn + 1) % 8;
  }

  /** Where the shadow of a Watcher's hand falls at an hour, or null when the sun is down or too high to throw it far. */
  shadowTip(i: number, hour: number): { x: number; z: number } | null {
    const w = this.watchers[i];
    const s = sunAt(hour);
    if (s.y <= 0.02) return null;
    const a = (w.turn * Math.PI) / 4;
    const bx = w.x + Math.sin(a) * PUZZLE.hand.out;
    const bz = w.z + Math.cos(a) * PUZZLE.hand.out;
    // the hand's shadow on the ground (taken as level with the mound stone's foot)
    const k = (PUZZLE.hand.h + (w.y - this.mid.y)) / s.y;
    return { x: bx - s.x * k, z: bz - s.z * k };
  }

  /** Whether Watcher i's shadow falls on its mark at this hour. */
  onMark(i: number, hour: number): boolean {
    const t = this.shadowTip(i, hour);
    const m = this.watchers[i].mark;
    return !!t && Math.hypot(t.x - m.x, t.z - m.z) <= PUZZLE.hand.ring;
  }

  /** How many of the three shadows fall on their marks, at this hour. */
  onMound(hour: number): number {
    let n = 0;
    for (let i = 0; i < this.watchers.length; i++) if (this.onMark(i, hour)) n++;
    return n;
  }

  update(hour: number): boolean {
    if (!this.solved && this.onMound(hour) === this.watchers.length) this.solved = true;
    return this.solved;
  }

  save(): number[] {
    return this.watchers.map((w) => w.turn);
  }
  load(turns: number[]): void {
    turns.forEach((t, i) => { if (this.watchers[i]) this.watchers[i].turn = t; });
  }
}

/**
 * Lay the circle's three Watchers on its ring, on the sun's side at the dusk hour `at`, and each one's mark stone
 * where its hand's shadow falls then with the hand turned one way (TURNS); they start turned wrong (STARTS). At any
 * other hour the shadows of the right turns miss their marks together: the three meet only as the sun goes down.
 */
export function layCircle(mid: { x: number; y: number; z: number }, ground: (x: number, z: number) => number, at = SHADOW_HOUR, r = 10): ShadowPuzzle {
  const s = sunAt(at);
  const sunYaw = Math.atan2(s.x, s.z);
  const ws: Watcher[] = [];
  const TURNS = [1, 3, 6];
  const STARTS = [5, 6, 2];
  [-0.85, 0, 0.85].forEach((da, i) => {
    const x = mid.x + Math.sin(sunYaw + da) * r;
    const z = mid.z + Math.cos(sunYaw + da) * r;
    const w: Watcher = { x, y: ground(x, z), z, turn: TURNS[i], mark: { x: 0, z: 0 } };
    ws.push(w);
  });
  const p = new ShadowPuzzle({ ...mid }, ws);
  ws.forEach((w, i) => {
    const t = p.shadowTip(i, at)!;
    w.mark = { x: t.x, z: t.z };
    w.turn = STARTS[i];
  });
  return p;
}

/** The hour the circle's shadows are laid for: dusk (sky.ts phase 'dusk' is 19 to 21), the sun on the rim. */
export const SHADOW_HOUR = 19.3;

// ------------------------------------------------------------------ wind

export interface WindStone {
  x: number;
  y: number;
  z: number;
  /** how the crag turns the wind here, rad */
  bend: number;
  /** its hole's line, 0..7 in eighths of a turn (a line: n and n + 4 are the same) */
  turn: number;
}

/** The wind as the stones read it: the way it blows (rad, 0 = +z) and the gust over a place, 0..1. */
export interface WindRead {
  angle: number;
  gust(x: number, z: number): number;
}

export class WindPuzzle {
  readonly id = 'crags';
  readonly stones: WindStone[];
  /** seconds since each last sang (Infinity: not yet) */
  readonly sang: number[];
  solved = false;

  constructor(stones: WindStone[]) {
    this.stones = stones;
    this.sang = stones.map(() => Infinity);
  }

  parts(): PuzzlePart[] {
    return this.stones.map((s) => ({ x: s.x, y: s.y, z: s.z, word: 'Turn the stone' }));
  }

  /** a stone has been turned (the crag does not answer the stones as they were left) */
  turned = false;

  act(i: number): void {
    if (this.solved) return;
    this.stones[i].turn = (this.stones[i].turn + 1) % 8;
    this.turned = true;
  }

  /** The wind's line at a stone (its way, turned by the crag). */
  windAt(i: number, w: WindRead): number {
    return w.angle + this.stones[i].bend;
  }

  /** Its hole is on the wind's line (a hole takes the wind from either side). */
  lined(i: number, w: WindRead): boolean {
    const hole = (this.stones[i].turn * Math.PI) / 4;
    const d = Math.abs(wrapAngle(2 * (hole - this.windAt(i, w)))) / 2;
    return d <= PUZZLE.wind.line;
  }

  /** It sings now: lined, in a gust. */
  sings(i: number, w: WindRead): boolean {
    const s = this.stones[i];
    return this.lined(i, w) && w.gust(s.x, s.z) >= PUZZLE.wind.gust;
  }

  update(dt: number, w: WindRead): boolean {
    for (let i = 0; i < this.stones.length; i++) this.sang[i] = this.sings(i, w) ? 0 : this.sang[i] + dt;
    if (!this.solved && this.turned && this.sang.every((t) => t <= PUZZLE.wind.together)) this.solved = true;
    return this.solved;
  }

  save(): number[] {
    return this.stones.map((s) => s.turn);
  }
  load(turns: number[]): void {
    turns.forEach((t, i) => { if (this.stones[i]) this.stones[i].turn = t; });
  }
}

// ------------------------------------------------------------------ water

/**
 * The basin under the Veil. spout: 0 the fall pours into the basin, 1 into the side channel. channel: 0 the side
 * channel spills into the basin, 1 it is turned out under the Veil. plug: 0 in, 1 drawn. The level is 0..1.
 */
export class WaterPuzzle {
  readonly id = 'veil';
  readonly at: { spout: PuzzlePart; channel: PuzzlePart; plug: PuzzlePart };
  spout = 0;
  channel = 0;
  plug = 0;
  level = 1;
  solved = false;

  constructor(at: { spout: PuzzlePart; channel: PuzzlePart; plug: PuzzlePart }) {
    this.at = at;
  }

  parts(): PuzzlePart[] {
    return [this.at.spout, this.at.channel, this.at.plug];
  }

  act(i: number): void {
    if (this.solved) return;
    if (i === 0) this.spout ^= 1;
    else if (i === 1) this.channel ^= 1;
    else this.plug ^= 1;
  }

  /** What flows into the basin, and out of it, a second (shares of the basin). */
  flows(): { into: number; out: number } {
    const W = PUZZLE.water;
    const into = (this.spout === 0 ? W.fall : this.channel === 0 ? W.fall * 0.8 : 0) + (this.channel === 0 ? W.spill : 0);
    const out = this.plug === 1 ? W.plug * Math.sqrt(Math.max(0, this.level)) + (this.level > 0 ? 0.004 : 0) : 0;
    return { into, out };
  }

  update(dt: number): boolean {
    const f = this.flows();
    this.level = clamp(this.level + (f.into - f.out) * dt, 0, 1);
    if (!this.solved && this.level <= PUZZLE.water.shows) this.solved = true;
    return this.solved;
  }

  save(): number[] {
    return [this.spout, this.channel, this.plug, this.level];
  }
  load(v: number[]): void {
    [this.spout, this.channel, this.plug, this.level] = [v[0] ?? 0, v[1] ?? 0, v[2] ?? 0, v[3] ?? 1];
  }
}

// ------------------------------------------------------------------ stones

/** The ossuary's flags: cols x rows from (x0, z0), `cell` apart; stones and marks as [col, row]. */
export interface Floor {
  x0: number;
  z0: number;
  y: number;
  cell: number;
  cols: number;
  rows: number;
  /** flags a stone cannot go onto (a broken flag, a sarcophagus's foot) */
  shut: Array<[number, number]>;
  marks: Array<[number, number]>;
}

export class StonePuzzle {
  readonly id = 'barrow';
  readonly floor: Floor;
  stones: Array<[number, number]>;
  readonly start: Array<[number, number]>;
  solved = false;

  constructor(floor: Floor, stones: Array<[number, number]>) {
    this.floor = floor;
    this.stones = stones.map((s) => [s[0], s[1]]);
    this.start = stones.map((s) => [s[0], s[1]]);
  }

  cellAt(c: number, r: number): { x: number; y: number; z: number } {
    const F = this.floor;
    return { x: F.x0 + c * F.cell, y: F.y, z: F.z0 + r * F.cell };
  }

  parts(): PuzzlePart[] {
    return this.stones.map(([c, r]) => ({ ...this.cellAt(c, r), word: 'Push the stone' }));
  }

  free(c: number, r: number): boolean {
    const F = this.floor;
    if (c < 0 || r < 0 || c >= F.cols || r >= F.rows) return false;
    if (F.shut.some(([a, b]) => a === c && b === r)) return false;
    return !this.stones.some(([a, b]) => a === c && b === r);
  }

  /** Push stone i one flag along (dc, dr) (the way from him to it). False when it will not go. */
  push(i: number, dc: number, dr: number): boolean {
    if (this.solved) return false;
    const [c, r] = this.stones[i];
    if (!this.free(c + dc, r + dr)) return false;
    this.stones[i] = [c + dc, r + dr];
    this.check();
    return true;
  }

  /** The game's interact: he stands at (px, pz); the stone goes away from him along the floor's nearer axis. */
  act(i: number, px = Number.NaN, pz = Number.NaN): void {
    const p = this.cellAt(this.stones[i][0], this.stones[i][1]);
    const dx = p.x - px;
    const dz = p.z - pz;
    if (!Number.isFinite(dx) || !Number.isFinite(dz)) return;
    if (Math.abs(dx) >= Math.abs(dz)) this.push(i, Math.sign(dx), 0);
    else this.push(i, 0, Math.sign(dz));
  }

  /** Begin again (a stone pushed into a corner): the stones go back to their flags. */
  reset(): void {
    if (this.solved) return;
    this.stones = this.start.map((s) => [s[0], s[1]]);
  }

  private check(): void {
    const M = this.floor.marks;
    if (M.every(([a, b]) => this.stones.some(([c, r]) => c === a && r === b))) this.solved = true;
  }

  save(): number[] {
    return this.stones.flat();
  }
  load(v: number[]): void {
    if (v.length >= this.stones.length * 2) this.stones = this.stones.map((_, i) => [v[2 * i], v[2 * i + 1]]);
  }
}

/** The shortest pushes that put the stones on the marks (the bot's, and the test's: the puzzle has an answer). */
export function solveStones(p: StonePuzzle, limit = 200000): Array<{ i: number; dc: number; dr: number }> | null {
  const F = p.floor;
  const key = (st: Array<[number, number]>): string => st.map((s) => s.join(',')).sort().join(';');
  const done = (st: Array<[number, number]>): boolean => F.marks.every(([a, b]) => st.some(([c, r]) => c === a && r === b));
  const dirs: Array<[number, number]> = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const q: Array<{ st: Array<[number, number]>; path: Array<{ i: number; dc: number; dr: number }> }> = [{ st: p.stones.map((s) => [s[0], s[1]]), path: [] }];
  const seen = new Set([key(q[0].st)]);
  for (let h = 0; h < q.length && h < limit; h++) {
    const { st, path } = q[h];
    if (done(st)) return path;
    for (let i = 0; i < st.length; i++) {
      for (const [dc, dr] of dirs) {
        const [c, r] = st[i];
        // he must stand on the flag behind it (on the floor), and the flag ahead must be free
        const bc = c - dc;
        const br = r - dr;
        const behindOk = bc >= 0 && br >= 0 && bc < F.cols && br < F.rows && !F.shut.some(([a, b]) => a === bc && b === br) && !st.some(([a, b]) => a === bc && b === br);
        const nc = c + dc;
        const nr = r + dr;
        const free = nc >= 0 && nr >= 0 && nc < F.cols && nr < F.rows && !F.shut.some(([a, b]) => a === nc && b === nr) && !st.some(([a, b]) => a === nc && b === nr);
        if (!behindOk || !free) continue;
        const next = st.map((s, k) => (k === i ? [nc, nr] : [s[0], s[1]])) as Array<[number, number]>;
        const k = key(next);
        if (seen.has(k)) continue;
        seen.add(k);
        q.push({ st: next, path: [...path, { i, dc, dr }] });
      }
    }
  }
  return null;
}
