// Order 0.5, the ground and the map. From the game's own terrain and water code (no browser) it samples
// height, slope and water under every place in the builder's book section 6, the sightlines, the three
// routes and their brinks, gives each household its place at every camp site, shifts any new site that
// fails, and writes docs/look/sites.md and docs/look/map.svg.
//
// Usage: node tools/sites/sites.ts
//
// Ground is what a foot stands on: the baked terrain, or the bridge deck where there is one (as
// tests/world-fixture.ts builds it). Water is the zone's own waterDepthAt, and none on the deck.

import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type Quality, QUALITIES, type Engine } from '../../src/core/engine.ts';
import { getZone, getRoad, getPoi, ROADS, HALF, WATER_Y, newSurface, DROVE, FORD as FORD_CUT } from '../../src/world/layout.ts';
import { Props } from '../../src/world/props.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_MD = join(ROOT, 'docs/look/sites.md');
const OUT_MAP = join(ROOT, 'docs/look/map.svg');

// ------------------------------------------------------------------ the rules (book 0.5, 6, 7.7)

const DRY = 0.05; // dry means water under 5 cm
const EYE = 1.7; // in view: a straight line from eye height clears the ground at every metre
const PAD_FALL = 8; // a camp's pad levels with less than eight metres of fall
const SHIFT_MAX = 15; // a new place may still shift up to fifteen metres (section 6)
const SHORE = 2; // the far-bank rider stands within two metres of water
const BRINK_FALL = 3; // a brink: ground falling more than 3 m...
const BRINK_REACH = 6; // ...within 6 m of the route
const PAD_R = { high: 30, road: 14, red: 12 }; // red camp: chosen here (see sites.md, choices)
const PEN_R = 5; // the fold's pen: chosen here, a pen for one flock
const PEN_FALL = 1.5; // "flat": chosen here
const TARGET_FORD = 0.5; // the sightline lands on a sheep's back in the ford, not the water film
const STEEP = 25; // per cent: a stretch of route steeper than one in four is listed
const TARGET_RIDER = 1.7; // a man's head, standing at his horse's shoulder

// ------------------------------------------------------------------ the world

const zone = getZone();
const engine = { quality: QUALITIES['high' as Quality['name']], castShadow() {}, scene: { add() {} } } as unknown as Engine;
const props = new Props(zone, engine);
const deckAt = (x: number, z: number): number | undefined => props.deckAt(x, z);
const ground = (x: number, z: number): number => {
  const h = zone.heightAt(x, z);
  const d = deckAt(x, z);
  return d !== undefined && d > h ? d : h;
};
const water = (x: number, z: number): number => (deckAt(x, z) !== undefined ? 0 : zone.waterDepthAt(x, z));
/** The surface the eye lands on: ground, or the water's top where it is wet. */
const surface = (x: number, z: number): number => ground(x, z) + water(x, z);
const slopeDeg = (x: number, z: number): number => {
  const e = 1.5;
  const dx = (ground(x + e, z) - ground(x - e, z)) / (2 * e);
  const dz = (ground(x, z + e) - ground(x, z - e)) / (2 * e);
  return (Math.atan(Math.hypot(dx, dz)) * 180) / Math.PI;
};

interface XZ {
  x: number;
  z: number;
}
const f1 = (v: number): string => v.toFixed(1);
const f2 = (v: number): string => v.toFixed(2);
const xz = (p: XZ): string => `${f1(p.x)}, ${f1(p.z)}`;
const dist = (a: XZ, b: XZ): number => Math.hypot(a.x - b.x, a.z - b.z);

/** Nearest point on a road's centreline. */
function nearestOnRoad(id: string, p: XZ): XZ {
  const pts = getRoad(id).pts;
  let best = Infinity;
  let out = pts[0];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const abx = b.x - a.x;
    const abz = b.z - a.z;
    const l2 = abx * abx + abz * abz;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.z - a.z) * abz) / l2)) : 0;
    const q = { x: a.x + abx * t, z: a.z + abz * t };
    const d = dist(p, q);
    if (d < best) {
      best = d;
      out = q;
    }
  }
  return out;
}

/** Nearest wet point within `reach` metres, searched on a 0.25 m lattice. */
function nearestWater(p: XZ, reach = 25): { at: XZ; d: number } | null {
  let best: { at: XZ; d: number } | null = null;
  const s = 0.25;
  for (let dz = -reach; dz <= reach; dz += s)
    for (let dx = -reach; dx <= reach; dx += s) {
      const d = Math.hypot(dx, dz);
      if (d > reach || (best && d >= best.d)) continue;
      if (water(p.x + dx, p.z + dz) >= DRY) best = { at: { x: p.x + dx, z: p.z + dz }, d };
    }
  return best;
}

interface Sight {
  clear: boolean;
  /** Least clearance of the line over the ground, metres, and where. */
  min: number;
  at: XZ;
  len: number;
}
/** Line of sight from an eye `eyeH` above the ground at a to a point `tgtH` above the surface at b. */
function sight(a: XZ, b: XZ, eyeH: number, tgtH: number): Sight {
  const ya = ground(a.x, a.z) + eyeH;
  const yb = surface(b.x, b.z) + tgtH;
  const len = dist(a, b);
  const n = Math.ceil(len);
  let min = Infinity;
  let at = a;
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const x = a.x + (b.x - a.x) * t;
    const z = a.z + (b.z - a.z) * t;
    const c = ya + (yb - ya) * t - ground(x, z);
    if (c < min) {
      min = c;
      at = { x, z };
    }
  }
  return { clear: min > 0, min, at, len };
}

interface PadSample {
  fall: number;
  lo: number;
  hi: number;
  wet: number;
  wetAt: XZ | null;
  steep: number;
}
/** A disc of ground sampled at every metre: its fall (highest less lowest) and its deepest water. */
function pad(c: XZ, r: number): PadSample {
  let lo = Infinity;
  let hi = -Infinity;
  let wet = 0;
  let wetAt: XZ | null = null;
  let steep = 0;
  for (let dz = -r; dz <= r; dz++)
    for (let dx = -r; dx <= r; dx++) {
      if (dx * dx + dz * dz > r * r) continue;
      const x = c.x + dx;
      const z = c.z + dz;
      const h = ground(x, z);
      lo = Math.min(lo, h);
      hi = Math.max(hi, h);
      const w = water(x, z);
      if (w > wet) {
        wet = w;
        wetAt = { x, z };
      }
      steep = Math.max(steep, slopeDeg(x, z));
    }
  return { fall: hi - lo, lo, hi, wet, wetAt, steep };
}

// ------------------------------------------------------------------ places

type Need = 'dry' | 'wet' | 'deck' | 'shore' | 'camp' | 'pen' | 'grass';
interface Place {
  id: string;
  name: string;
  at: XZ;
  /** Where the book put it. */
  from: XZ;
  isNew: boolean;
  need: Need;
  /** The road a failing site shifts toward (or 'water' for the shore). */
  road?: string;
  r?: number;
  note: string;
  ok?: boolean;
  why?: string;
  shift?: number;
}

const corral = getPoi('corral');
// the corral's gate, as props.ts rings its fence: fenceRing(cx, cz, 11, 9.5, gateA -1.9)
const CORRAL_GATE = { x: corral.x + Math.sin(-1.9) * 11, z: corral.z + Math.cos(-1.9) * 9.5 };

const PLACES: Place[] = [
  { id: 'start', name: 'The start', from: { x: 1.5, z: 226 }, isNew: false, need: 'dry', note: 'V1 "Ford"' },
  { id: 'ford', name: 'The ford (new)', from: { x: -18, z: 182 }, isNew: true, need: 'wet', note: 'wet between dry banks' },
  { id: 'bridge', name: 'The bridge', from: { x: 0, z: 176 }, isNew: false, need: 'deck', note: 'on the deck' },
  { id: 'bend', name: 'The bend', from: { x: -5, z: 142 }, isNew: false, need: 'dry', note: "fold's gate" },
  { id: 'pen', name: "The fold's pen", from: { x: 7, z: 140 }, isNew: true, need: 'pen', road: 'south', r: PEN_R, note: 'flat, dry' },
  { id: 'wolf', name: "The corner's wolf", from: { x: -34, z: 150 }, isNew: true, need: 'grass', note: 'tall grass' },
  { id: 'rider', name: 'The far-bank rider', from: { x: 16, z: 170 }, isNew: true, need: 'shore', road: 'water', note: 'at the water' },
  { id: 'river_camp', name: 'River camp', from: { x: 36, z: 96 }, isNew: false, need: 'dry', note: "V1's Aq Bulaq" },
  { id: 'corral', name: 'The corral (gate)', from: { x: CORRAL_GATE.x, z: CORRAL_GATE.z }, isNew: false, need: 'dry', note: 'V1 gate' },
  { id: 'crossroads', name: 'The crossroads', from: { x: 0, z: 0 }, isNew: false, need: 'dry', note: 'V1' },
  { id: 'high_camp', name: 'High camp (new)', from: { x: 152, z: -146 }, isNew: true, need: 'camp', road: 'plateau', r: PAD_R.high, note: 'pad r 30' },
  { id: 'road_camp', name: 'Road camp (new)', from: { x: 26, z: 232 }, isNew: true, need: 'camp', road: 'south', r: PAD_R.road, note: 'pad r 14' },
  { id: 'red_camp', name: 'Red camp (new)', from: { x: 180, z: -12 }, isNew: true, need: 'camp', road: 'east', r: PAD_R.red, note: 'pad r 12' },
  { id: 'mound', name: 'The small mound', from: { x: 112, z: 64 }, isNew: false, need: 'dry', note: 'barrow door' },
  { id: 'kokpar', name: 'Kokpar field', from: { x: -74, z: 108 }, isNew: false, need: 'dry', note: 'V1' },
].map((p) => ({ ...p, at: { ...p.from } }) as Place);
const place = (id: string): Place => PLACES.find((p) => p.id === id)!;
const START = place('start').at;
const FORD = place('ford').at;

/** The ford's transect: along x = c.x, north across the channels, every 0.5 m. */
interface Run {
  wet: boolean;
  z0: number;
  z1: number;
  deep: number;
}
function transect(c: XZ, zs = c.z + 30, zn = c.z - 32): Run[] {
  const runs: Run[] = [];
  for (let z = zs; z >= zn; z -= 0.5) {
    const w = water(c.x, z);
    const wet = w >= DRY;
    const last = runs[runs.length - 1];
    if (last && last.wet === wet) {
      last.z1 = z;
      last.deep = Math.max(last.deep, w);
    } else runs.push({ wet, z0: z, z1: z, deep: w });
  }
  return runs;
}
const fordOk = (c: XZ): { ok: boolean; why: string; runs: Run[][] } => {
  // the cut is ten metres wide: every transect across it must start dry, end dry and be wet between
  const all: Run[][] = [];
  let ok = water(c.x, c.z) >= DRY;
  let why = ok ? '' : 'dry at the site';
  for (let dx = -5; dx <= 5; dx++) {
    const runs = transect({ x: c.x + dx, z: c.z });
    all.push(runs);
    const good = runs.length >= 3 && !runs[0].wet && !runs[runs.length - 1].wet && runs.some((r) => r.wet);
    if (!good) {
      ok = false;
      why = `transect x ${c.x + dx} lacks a dry bank`;
    }
  }
  return { ok, why, runs: all };
};

function check(p: Place): { ok: boolean; why: string } {
  const { x, z } = p.at;
  const w = water(x, z);
  switch (p.need) {
    case 'dry':
    case 'grass':
      return w < DRY ? { ok: true, why: 'dry' } : { ok: false, why: `wet ${f2(w)} m` };
    case 'deck':
      return deckAt(x, z) !== undefined ? { ok: true, why: 'on the deck' } : { ok: false, why: 'off the deck' };
    case 'wet': {
      const f = fordOk(p.at);
      return { ok: f.ok, why: f.ok ? 'wet between dry banks' : f.why };
    }
    case 'pen': {
      const s = pad(p.at, p.r!);
      if (s.wet >= DRY) return { ok: false, why: `wet ${f2(s.wet)} m in the pen` };
      if (s.fall >= PEN_FALL) return { ok: false, why: `fall ${f1(s.fall)} m` };
      return { ok: true, why: `dry, fall ${f1(s.fall)} m` };
    }
    case 'shore': {
      if (w >= DRY) return { ok: false, why: `stands in ${f2(w)} m of water` };
      const nw = nearestWater(p.at);
      if (!nw || nw.d > SHORE) return { ok: false, why: `water ${nw ? f1(nw.d) : '>25'} m off` };
      const s = sight(START, p.at, EYE, TARGET_RIDER);
      if (!s.clear) return { ok: false, why: `hidden from the start (${f2(s.min)} m)` };
      return { ok: true, why: `water ${f1(nw.d)} m off; in view` };
    }
    case 'camp': {
      const s = pad(p.at, p.r!);
      if (s.wet >= DRY) return { ok: false, why: `wet ${f2(s.wet)} m on the pad` };
      if (s.fall >= PAD_FALL) return { ok: false, why: `fall ${f1(s.fall)} m` };
      if (p.id === 'road_camp') {
        const v = sight(northEdge(p), FORD, EYE, TARGET_FORD);
        if (!v.clear) return { ok: false, why: `ford hidden (${f2(v.min)} m)` };
      }
      return { ok: true, why: `dry, fall ${f1(s.fall)} m` };
    }
  }
}
const northEdge = (p: Place): XZ => ({ x: p.at.x, z: p.at.z - p.r! });

/** Check each place; a new site that fails moves a metre at a time toward the nearest point of its road. */
function settle(p: Place): void {
  let c = check(p);
  p.shift = 0;
  if (c.ok || !p.isNew || !p.road) {
    p.ok = c.ok;
    p.why = c.why;
    return;
  }
  const goal = p.road === 'water' ? nearestWater(p.from)!.at : nearestOnRoad(p.road, p.from);
  const L = dist(p.from, goal);
  for (let step = 1; step <= Math.min(SHIFT_MAX, Math.floor(L)); step++) {
    p.at = { x: p.from.x + ((goal.x - p.from.x) * step) / L, z: p.from.z + ((goal.z - p.from.z) * step) / L };
    p.shift = step;
    c = check(p);
    if (c.ok) break;
  }
  p.ok = c.ok;
  p.why = c.ok ? c.why : `${c.why}; no fit within ${p.shift} m`;
}
for (const p of PLACES) settle(p);

// ------------------------------------------------------------------ households

interface Household {
  id: string;
  name: string;
  what: string;
  /** Where its yurt (or its roped load) stands, per site. */
  at: Record<'river' | 'high' | 'road', XZ>;
  /** Where its flock beds, per site (Marat's only). */
  flock?: Record<'river' | 'high' | 'road', XZ>;
}
const off = (c: XZ, dx: number, dz: number): XZ => ({ x: c.x + dx, z: c.z + dz });
const HC = place('high_camp').at;
const RC = place('road_camp').at;
// River camp: V1's own structures. The healer's yurt and the smith's stall stand where props.ts puts them
// ("behind" their meeting spots, away from the camp centre); Marat's and Temirkhan's yurts are two of V1's
// five plain yurts.
const behind = (id: string, r: number): XZ => {
  const p = getPoi(id);
  const d = Math.hypot(p.x - 36, p.z - 96) || 1;
  return { x: p.x + ((p.x - 36) / d) * (r + 1.8), z: p.z + ((p.z - 96) / d) * (r + 1.8) };
};
const HOUSEHOLDS: Household[] = [
  {
    id: 'marat',
    name: 'Marat',
    what: 'the flock',
    at: { river: { x: 61, z: 92 }, high: off(HC, 16, -2), road: off(RC, 8, -4) },
    flock: { river: { x: 64, z: 80 }, high: off(HC, -8, -22), road: off(RC, 20, 6) },
  },
  {
    id: 'temirkhan',
    name: 'Temirkhan',
    what: 'the forge',
    at: { river: { x: 11, z: 103 }, high: off(HC, -14, 8), road: off(RC, -8, 4) },
  },
  {
    id: 'gulzhan',
    name: 'Apa Gulzhan',
    what: 'the healer',
    at: { river: behind('healer_yurt', 2.7), high: off(HC, -4, 14), road: off(RC, 6, 6) },
  },
];
const SMITH_STALL = behind('smith', 1.6);
const SITE_PAD: Record<'river' | 'high' | 'road', { c: XZ; r: number }> = {
  river: { c: { x: 36, z: 96 }, r: 30 },
  high: { c: HC, r: PAD_R.high },
  road: { c: RC, r: PAD_R.road },
};
interface Spot {
  at: XZ;
  h: number;
  slope: number;
  wet: number;
  inPad: boolean;
  ok: boolean;
}
const spot = (p: XZ, site: 'river' | 'high' | 'road', outside = false): Spot => {
  const h = ground(p.x, p.z);
  const slope = slopeDeg(p.x, p.z);
  const wet = water(p.x, p.z);
  const inPad = dist(p, SITE_PAD[site].c) <= SITE_PAD[site].r;
  // a yurt or a roped string of camels stands inside its pad; a flock beds outside it; neither in water or on a bank
  return { at: p, h, slope, wet, inPad, ok: wet < DRY && slope < 12 && (outside ? true : inPad) };
};

// ------------------------------------------------------------------ routes

/** A run of a road's centreline between the points nearest a and b, in travel order. */
function along(id: string, a: XZ, b: XZ): XZ[] {
  const pts = getRoad(id).pts;
  const near = (p: XZ): number => {
    let bi = 0;
    let bd = Infinity;
    pts.forEach((q, i) => {
      const d = dist(p, q);
      if (d < bd) {
        bd = d;
        bi = i;
      }
    });
    return bi;
  };
  const i = near(a);
  const j = near(b);
  const out = i <= j ? pts.slice(i, j + 1) : pts.slice(j, i + 1).reverse();
  return out.map((p) => ({ x: p.x, z: p.z }));
}
/** Resample a polyline at every metre. */
function metres(line: XZ[]): XZ[] {
  const out: XZ[] = [line[0]];
  let carry = 0;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1];
    const b = line[i];
    const L = dist(a, b);
    let t = 1 - carry;
    while (t <= L) {
      out.push({ x: a.x + ((b.x - a.x) * t) / L, z: a.z + ((b.z - a.z) * t) / L });
      t += 1;
    }
    carry = L - (t - 1);
  }
  const last = line[line.length - 1];
  if (dist(out[out.length - 1], last) > 0.05) out.push(last);
  return out;
}

const CROSS = place('crossroads').at;
const RIVER_CAMP = place('river_camp').at;
const BEND = place('bend').at;
const BRIDGE = place('bridge').at;
const CAMP_WEST = { x: -8, z: 100 }; // where the Camp Path leaves the River Road
const SKY_FOOT = { x: 21, z: -140 }; // the Coiling Dragon Climb leaves the Panlong Road
const SKY_TOP = { x: 138, z: -120 }; // and comes out on the plateau
const highEntry = nearestOnRoad('plateau', HC);
const roadEntry = nearestOnRoad('south', RC);
const moveUpToCross = [...along('camp', RIVER_CAMP, CAMP_WEST), ...along('south', CAMP_WEST, CROSS)];
const crossToHigh = [...along('north', CROSS, SKY_FOOT), ...along('sky', SKY_FOOT, SKY_TOP), ...along('plateau', SKY_TOP, highEntry), HC];
const highToCross = [...crossToHigh].reverse();

interface Route {
  id: string;
  name: string;
  legs: string;
  line: XZ[];
  color: string;
}
const ROUTES: Route[] = [
  {
    id: 'opening',
    name: 'The opening',
    legs: 'start, down the south ramp, ford, up the north ramp, fold (the bend), corral gate',
    line: metres([START, ...DROVE.slice(0, 3), BEND, ...along('south', BEND, CAMP_WEST), ...along('camp', CAMP_WEST, CORRAL_GATE), CORRAL_GATE]),
    color: '#ffd23f',
  },
  {
    id: 'up',
    name: 'The move up',
    legs: 'river camp, crossroads, Coiling Dragon, high camp',
    line: metres([...moveUpToCross, ...crossToHigh]),
    color: '#ff7b2e',
  },
  {
    id: 'down_bridge',
    name: 'The move down, by the bridge',
    legs: 'high camp, crossroads, bridge, road camp',
    line: metres([...highToCross, ...along('south', CROSS, roadEntry), RC]),
    color: '#e040fb',
  },
  {
    id: 'down_ford',
    name: 'The move down, by the ford',
    legs: 'high camp, crossroads, bend, down the north ramp, ford, up the south ramp, start, road camp',
    line: metres([...highToCross, ...along('south', CROSS, BEND), ...DROVE.slice(0, 3).reverse(), START, RC]),
    color: '#00e5ff',
  },
];

interface Stretch {
  from: XZ;
  to: XZ;
  len: number;
  peak: number;
  side?: string;
  deck?: boolean;
}
interface RouteReport {
  len: number;
  climb: number;
  drop: number;
  grade: { pct: number; at: XZ };
  wet: Stretch[];
  brinks: Stretch[];
  deck: number;
  steep: Stretch[];
}
const compass = (dx: number, dz: number): string => {
  const a = (Math.atan2(dx, -dz) * 180) / Math.PI; // 0 north, 90 east
  return ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(((a + 360) % 360) / 45) % 8];
};
/** Group flagged samples into stretches, closing gaps of up to `gap` metres. */
function stretches(pts: XZ[], flag: Array<{ v: number; side?: string; deck?: boolean } | null>, gap = 3): Stretch[] {
  const out: Stretch[] = [];
  let cur: (Stretch & { last: number; sides: Map<string, number>; decks: number; n: number }) | null = null;
  for (let i = 0; i < pts.length; i++) {
    const f = flag[i];
    if (f) {
      if (cur && i - cur.last <= gap) {
        cur.to = pts[i];
        cur.len = i - (cur.last - cur.len);
        cur.last = i;
        cur.peak = Math.max(cur.peak, f.v);
      } else {
        if (cur) out.push(cur);
        cur = { from: pts[i], to: pts[i], len: 0, peak: f.v, last: i, sides: new Map(), decks: 0, n: 0 };
      }
      cur.n++;
      if (f.side) cur.sides.set(f.side, (cur.sides.get(f.side) ?? 0) + 1);
      if (f.deck) cur.decks++;
    }
  }
  if (cur) out.push(cur);
  return out.map((s) => {
    const c = s as Stretch & { sides: Map<string, number>; decks: number; n: number };
    const side = [...c.sides.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k).slice(0, 2).join('/');
    return { from: c.from, to: c.to, len: Math.max(1, c.len), peak: c.peak, side: side || undefined, deck: c.decks > c.n / 2 };
  });
}
function study(r: Route): RouteReport {
  const p = r.line;
  const hs = p.map((q) => ground(q.x, q.z));
  let climb = 0;
  let drop = 0;
  for (let i = 1; i < hs.length; i++) {
    const d = hs[i] - hs[i - 1];
    if (d > 0) climb += d;
    else drop -= d;
  }
  let grade = { pct: 0, at: p[0] };
  for (let i = 4; i < p.length; i++) {
    const g = (Math.abs(hs[i] - hs[i - 4]) / 4) * 100;
    if (g > grade.pct) grade = { pct: g, at: p[i - 2] };
  }
  // steeper than one in four (the book's limit for the ford's ramps), over 4 m
  const steepFlags = p.map((_, i) => {
    const a = Math.max(0, i - 2);
    const b = Math.min(p.length - 1, i + 2);
    const g = (Math.abs(hs[b] - hs[a]) / Math.max(1, b - a)) * 100;
    return g > STEEP ? { v: g } : null;
  });
  const wetFlags = p.map((q) => {
    const w = water(q.x, q.z);
    return w >= DRY ? { v: w } : null;
  });
  let deck = 0;
  const brinkFlags = p.map((q, i) => {
    const a = p[Math.max(0, i - 2)];
    const b = p[Math.min(p.length - 1, i + 2)];
    const L = dist(a, b) || 1;
    const nx = -(b.z - a.z) / L;
    const nz = (b.x - a.x) / L;
    const onDeck = deckAt(q.x, q.z) !== undefined;
    if (onDeck) deck++;
    let worst = 0;
    let side = '';
    // square to the route on both sides: the route's own grade is not a brink
    for (const [ux, uz] of [[nx, nz], [-nx, -nz]])
      for (let d = 0.5; d <= BRINK_REACH; d += 0.5) {
        const x = q.x + ux * d;
        const z = q.z + uz * d;
        const fall = hs[i] - ground(x, z);
        if (fall > worst) {
          worst = fall;
          side = compass(ux, uz);
        }
      }
    return worst > BRINK_FALL ? { v: worst, side, deck: onDeck } : null;
  });
  return { len: p.length - 1, climb, drop, grade, wet: stretches(p, wetFlags), brinks: stretches(p, brinkFlags), deck, steep: stretches(p, steepFlags) };
}
const REPORTS = new Map(ROUTES.map((r) => [r.id, study(r)]));

// ------------------------------------------------------------------ sightlines

const rp = place('road_camp');
const SIGHT_ROAD = sight(northEdge(rp), FORD, EYE, TARGET_FORD);
const SIGHT_ROAD_WATER = sight(northEdge(rp), FORD, EYE, 0);
const SIGHT_RIDER = sight(START, place('rider').at, EYE, TARGET_RIDER);
const SIGHT_MOUND = sight(place('red_camp').at, { x: 176, z: 22 }, EYE, 0);
const FORD_T = fordOk(FORD);
const RIDER_W = nearestWater(place('rider').at)!;

// ------------------------------------------------------------------ the map

const PX = 2; // pixels a metre in the SVG
const IMG = 500; // the shaded relief: one pixel a metre
function relief(): string {
  const img = new Uint8Array(IMG * IMG * 3);
  const s = newSurface();
  for (let j = 0; j < IMG; j++)
    for (let i = 0; i < IMG; i++) {
      const x = -HALF + i + 0.5;
      const z = -HALF + j + 0.5;
      const h = zone.heightAt(x, z);
      const e = 1;
      const dx = zone.heightAt(x + e, z) - zone.heightAt(x - e, z);
      const dz = zone.heightAt(x, z + e) - zone.heightAt(x, z - e);
      const inv = 1 / Math.hypot(dx, 2 * e, dz);
      // light from the north-west, as maps are read
      const light = Math.max(0, (dx * 0.55 + dz * 0.55) * inv * -1 + 2 * e * inv * 0.65) * 1.15 + 0.12;
      // height ramp: valley green, terrace olive, plateau tan, high rock grey
      const t = Math.max(0, Math.min(1, (h + 8) / 120));
      const ramp: Array<[number, number, number, number]> = [
        [0, 96, 140, 84],
        [0.1, 128, 160, 92],
        [0.25, 168, 170, 110],
        [0.5, 176, 150, 118],
        [0.75, 160, 150, 150],
        [1, 236, 236, 240],
      ];
      let k = 1;
      while (k < ramp.length - 1 && ramp[k][0] < t) k++;
      const [ta, ra, ga, ba] = ramp[k - 1];
      const [tb, rb, gb, bb] = ramp[k];
      const u = Math.max(0, Math.min(1, (t - ta) / (tb - ta)));
      let r = ra + (rb - ra) * u;
      let g = ga + (gb - ga) * u;
      let b = ba + (bb - ba) * u;
      zone.surfaceAt(x, z, s);
      r += (205 - r) * s.road * 0.7;
      g += (180 - g) * s.road * 0.7;
      b += (130 - b) * s.road * 0.7;
      // contour every 5 m, heavier every 25 m
      const c5 = Math.floor(h / 5) !== Math.floor(zone.heightAt(x + 1, z) / 5) || Math.floor(h / 5) !== Math.floor(zone.heightAt(x, z + 1) / 5);
      const c25 = Math.floor(h / 25) !== Math.floor(zone.heightAt(x + 1, z) / 25) || Math.floor(h / 25) !== Math.floor(zone.heightAt(x, z + 1) / 25);
      const kk = c25 ? 0.55 : c5 ? 0.82 : 1;
      const w = zone.waterDepthAt(x, z);
      const o = (j * IMG + i) * 3;
      if (w >= DRY) {
        const d = Math.min(1, w / 1.4);
        img[o] = 70 - 40 * d;
        img[o + 1] = 150 - 50 * d;
        img[o + 2] = 205 - 30 * d;
      } else {
        img[o] = Math.min(255, r * light * kk);
        img[o + 1] = Math.min(255, g * light * kk);
        img[o + 2] = Math.min(255, b * light * kk);
      }
    }
  return Buffer.from(png(img, IMG, IMG)).toString('base64');
}
function png(img: Uint8Array, w: number, h: number): Uint8Array {
  const crc32 = (buf: Uint8Array): number => {
    let crc = ~0;
    for (let n = 0; n < buf.length; n++) {
      let c = (crc ^ buf[n]) & 0xff;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      crc = (crc >>> 8) ^ c;
    }
    return ~crc >>> 0;
  };
  const chunk = (type: string, data: Uint8Array): Uint8Array => {
    const out = new Uint8Array(12 + data.length);
    const dv = new DataView(out.buffer);
    dv.setUint32(0, data.length);
    out.set([...type].map((c) => c.charCodeAt(0)), 4);
    out.set(data, 8);
    dv.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
    return out;
  };
  const rows = new Uint8Array(h * (w * 3 + 1));
  for (let j = 0; j < h; j++) rows.set(img.subarray(j * w * 3, (j + 1) * w * 3), j * (w * 3 + 1) + 1);
  const ihdr = new Uint8Array(13);
  const dv = new DataView(ihdr.buffer);
  dv.setUint32(0, w);
  dv.setUint32(4, h);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(rows, { level: 9 })), chunk('IEND', new Uint8Array(0))]);
}
const sx = (x: number): string => ((x + HALF) * PX).toFixed(1);
const sz = (z: number): string => ((z + HALF) * PX).toFixed(1);
const poly = (pts: XZ[]): string => pts.map((p) => `${sx(p.x)},${sz(p.z)}`).join(' ');
const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/'/g, '&#39;');
function svg(): string {
  const S = IMG * PX;
  const o: string[] = [];
  o.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S + 120}" viewBox="0 0 ${S} ${S + 120}" font-family="Helvetica, Arial, sans-serif">`);
  o.push(`<rect width="${S}" height="${S + 120}" fill="#14161a"/>`);
  o.push(`<image href="data:image/png;base64,${relief()}" x="0" y="0" width="${S}" height="${S}" style="image-rendering:pixelated"/>`);
  // roads
  for (const r of ROADS) o.push(`<polyline points="${poly(r.pts)}" fill="none" stroke="${r.kind === 'road' ? '#f3e2b8' : '#e8d6a8'}" stroke-width="${r.kind === 'road' ? 2.2 : 1.4}" stroke-dasharray="${r.kind === 'road' ? '' : '5 3'}" opacity="0.85"/>`);
  // camp pads and the fold's pen
  for (const id of ['high_camp', 'road_camp', 'red_camp', 'pen']) {
    const p = place(id);
    o.push(`<circle cx="${sx(p.at.x)}" cy="${sz(p.at.z)}" r="${(p.r! * PX).toFixed(1)}" fill="#ffffff22" stroke="#ffffff" stroke-width="1.2" stroke-dasharray="4 3"/>`);
  }
  o.push(`<circle cx="${sx(36)}" cy="${sz(96)}" r="${30 * PX}" fill="#ffffff18" stroke="#ffffffaa" stroke-width="1" stroke-dasharray="4 3"/>`);
  // routes, nested where they share a road: the widest first, so each shows as a band round the next
  const WIDTH: Record<string, number> = { up: 10, down_bridge: 7, down_ford: 4.2, opening: 1.8 };
  for (const r of [...ROUTES].sort((a, b) => WIDTH[b.id] - WIDTH[a.id])) {
    const pts = r.line.filter((_, i) => i % 2 === 0 || i === r.line.length - 1);
    o.push(`<polyline points="${poly(pts)}" fill="none" stroke="${r.color}" stroke-width="${WIDTH[r.id]}" stroke-linejoin="round" stroke-linecap="round"/>`);
  }
  // brinks
  for (const r of ROUTES) {
    const rep = REPORTS.get(r.id)!;
    for (const b of rep.brinks) {
      const i0 = r.line.findIndex((q) => q === b.from);
      const i1 = r.line.findIndex((q) => q === b.to);
      o.push(`<polyline points="${poly(r.line.slice(i0, i1 + 1))}" fill="none" stroke="${b.deck ? '#ff9e9e' : '#ff1744'}" stroke-width="16" opacity="0.5" stroke-linecap="round"/>`);
    }
  }
  // sightlines
  const line = (a: XZ, b: XZ, c: string): string => `<line x1="${sx(a.x)}" y1="${sz(a.z)}" x2="${sx(b.x)}" y2="${sz(b.z)}" stroke="${c}" stroke-width="1.6" stroke-dasharray="6 4"/>`;
  o.push(line(northEdge(rp), FORD, SIGHT_ROAD.clear ? '#ffffff' : '#ff1744'));
  o.push(line(START, place('rider').at, SIGHT_RIDER.clear ? '#b9f6ca' : '#ff1744'));
  // places
  for (const p of PLACES) {
    const moved = (p.shift ?? 0) > 0;
    if (moved) o.push(`<line x1="${sx(p.from.x)}" y1="${sz(p.from.z)}" x2="${sx(p.at.x)}" y2="${sz(p.at.z)}" stroke="#fff" stroke-width="1"/><circle cx="${sx(p.from.x)}" cy="${sz(p.from.z)}" r="2.5" fill="none" stroke="#fff"/>`);
    o.push(`<circle cx="${sx(p.at.x)}" cy="${sz(p.at.z)}" r="4" fill="${p.ok ? '#111' : '#ff1744'}" stroke="#fff" stroke-width="1.5"/>`);
  }
  // households
  const HC_COL: Record<string, string> = { marat: '#7cb342', temirkhan: '#ff6e40', gulzhan: '#40c4ff' };
  for (const h of HOUSEHOLDS) {
    for (const site of ['river', 'high', 'road'] as const) {
      const p = h.at[site];
      o.push(`<rect x="${(+sx(p.x) - 3.5).toFixed(1)}" y="${(+sz(p.z) - 3.5).toFixed(1)}" width="7" height="7" fill="${HC_COL[h.id]}" stroke="#000" stroke-width="1"/>`);
      if (h.flock) {
        const f = h.flock[site];
        o.push(`<circle cx="${sx(f.x)}" cy="${sz(f.z)}" r="4" fill="none" stroke="${HC_COL[h.id]}" stroke-width="2"/>`);
      }
    }
  }
  // labels, with a dark halo
  const label = (p: XZ, text: string, dx = 7, dy = 4, anchor = 'start'): string =>
    `<text x="${(+sx(p.x) + dx).toFixed(1)}" y="${(+sz(p.z) + dy).toFixed(1)}" font-size="12" text-anchor="${anchor}" fill="#fff" stroke="#000" stroke-width="3" paint-order="stroke">${esc(text)}</text>`;
  const LBL: Record<string, [number, number, string]> = {
    start: [7, 4, 'start'],
    ford: [-7, -4, 'end'],
    bridge: [8, 14, 'start'],
    bend: [-7, 4, 'end'],
    pen: [7, 4, 'start'],
    wolf: [-7, 4, 'end'],
    rider: [8, -7, 'start'],
    river_camp: [7, -8, 'start'],
    corral: [8, 17, 'start'],
    crossroads: [7, 4, 'start'],
    high_camp: [-7, -8, 'end'],
    road_camp: [0, 34, 'middle'],
    red_camp: [7, 4, 'start'],
    mound: [7, 4, 'start'],
    kokpar: [7, 4, 'start'],
  };
  for (const p of PLACES) {
    const [dx, dy, a] = LBL[p.id];
    o.push(label(p.at, p.name.replace(' (new)', ''), dx, dy, a));
  }
  // the legend
  const y0 = S + 18;
  o.push(`<text x="12" y="${y0}" font-size="14" fill="#fff">Nalati: the ground and the map (order 0.5). North up; 500 m square; 1 px = 0.5 m. Contours 5 m, heavy 25 m.</text>`);
  let lx = 12;
  const key = (c: string, t: string, dash = ''): void => {
    o.push(`<line x1="${lx}" y1="${y0 + 22}" x2="${lx + 26}" y2="${y0 + 22}" stroke="${c}" stroke-width="3" stroke-dasharray="${dash}"/>`);
    o.push(`<text x="${lx + 32}" y="${y0 + 26}" font-size="12" fill="#ddd">${esc(t)}</text>`);
    lx += 40 + t.length * 6.4;
  };
  for (const r of ROUTES) key(r.color, r.name);
  lx = 12;
  o.push(`<g transform="translate(0,26)">`);
  key('#ff1744', 'brink (>3 m fall within 6 m)');
  key('#ff9e9e', 'brink on the railed bridge');
  key('#ffffff', 'road camp to ford sightline', '6 4');
  key('#b9f6ca', 'start to far-bank rider', '6 4');
  o.push(`</g>`);
  o.push(`<g transform="translate(0,52)">`);
  lx = 12;
  for (const [id, t] of [['marat', "Marat's (ring: flock)"], ['temirkhan', "Temirkhan's forge"], ['gulzhan', "Apa Gulzhan's yurt"]] as const) {
    o.push(`<rect x="${lx}" y="${y0 + 17}" width="9" height="9" fill="${HC_COL[id]}" stroke="#000"/>`);
    o.push(`<text x="${lx + 16}" y="${y0 + 26}" font-size="12" fill="#ddd">${esc(t)}</text>`);
    lx += 40 + t.length * 6.4;
  }
  o.push(`<circle cx="${lx + 4}" cy="${y0 + 22}" r="4" fill="none" stroke="#fff" stroke-dasharray="3 2"/><text x="${lx + 16}" y="${y0 + 26}" font-size="12" fill="#ddd">pads (dashed)</text>`);
  o.push(`</g>`);
  o.push(`</svg>`);
  return o.join('\n');
}

// ------------------------------------------------------------------ sites.md

/** A markdown table whose every line fits in 80 columns (the script refuses to write a wider one). */
function table(head: string[], rows: string[][]): string {
  const w = head.map((h, i) => Math.max(h.length, ...rows.map((r) => r[i].length)));
  const line = (r: string[]): string => `| ${r.map((c, i) => c.padEnd(w[i])).join(' | ')} |`;
  const out = [line(head), `|${w.map((n) => '-'.repeat(n + 2)).join('|')}|`, ...rows.map(line)];
  for (const l of out) if (l.length > 80) throw new Error(`table line over 80 columns: ${l}`);
  return out.join('\n');
}
const placeRows = PLACES.map((p) => [
  p.name,
  xz(p.at),
  f1(ground(p.at.x, p.at.z)),
  f1(slopeDeg(p.at.x, p.at.z)),
  f2(water(p.at.x, p.at.z)),
  p.ok ? (p.shift ? `moved ${p.shift} m` : 'stays') : 'FAILS',
]);
const shiftNotes = PLACES.filter((p) => p.shift).map((p) => `- ${p.name}: from (${xz(p.from)}) toward ${p.road === 'water' ? 'the water' : `the ${getRoad(p.road!).name}`}, ${p.shift} m, to (${xz(p.at)}).`);
const why = PLACES.map((p) => `- **${p.name}** (${p.note}): ${p.why}.`);
const padRows = (['high_camp', 'road_camp', 'red_camp', 'pen'] as const).map((id) => {
  const p = place(id);
  const s = pad(p.at, p.r!);
  return [p.name.replace(' (new)', ''), String(p.r), `${f1(s.lo)} to ${f1(s.hi)}`, f1(s.fall), f2(s.wet), f1(s.steep), p.ok ? 'passes' : 'FAILS'];
});
const fordLines = (): string[] => {
  const mid = FORD_T.runs[5];
  const l = mid.map((r) => `${r.wet ? `wet to ${f2(r.deep)} m` : 'dry'} z ${f1(r.z0)} to ${f1(r.z1)}`);
  const widths = FORD_T.runs.map((runs, i) => {
    const wet = runs.filter((r) => r.wet);
    const deep = Math.max(...wet.map((r) => r.deep));
    return `x ${FORD.x - 5 + i}: ${wet.length} channel${wet.length === 1 ? '' : 's'}, deepest ${f2(deep)} m`;
  });
  const deepest = Math.max(...FORD_T.runs.flatMap((runs) => runs.filter((r) => r.wet).map((r) => r.deep)));
  return [
    `- Site (${xz(FORD)}): water ${f2(water(FORD.x, FORD.z))} m, ground ${f1(ground(FORD.x, FORD.z))}.`,
    `- Transect along x = ${f1(FORD.x)}, south to north: ${l.join('; ')}.`,
    `- Across the ten-metre cut (x ${FORD.x - 5} to ${FORD.x + 5}), every transect starts dry on the south bank and ends dry on the north: ${FORD_T.ok ? 'yes' : 'NO'}.`,
    ...widths.filter((_, i) => i % 5 === 0).map((s) => `  - ${s}.`),
    deepest <= FORD_CUT.deepest
      ? `- Order 2.2 has cut it: over these eleven transects the water is no deeper than ${f2(deepest)} m (the limit is ${FORD_CUT.deepest} m; tests/corner-ground.test.ts sounds all of the ten metres).`
      : `- NOT CUT: the water is ${f2(deepest)} m deep, over the ${FORD_CUT.deepest} m order 2.2 cuts it to.`,
  ];
};
const routeBlock = (r: Route): string[] => {
  const rep = REPORTS.get(r.id)!;
  const lines = [
    `### ${r.name}`,
    '',
    `${r.legs}. ${rep.len} m; climbs ${f1(rep.climb)} m and drops ${f1(rep.drop)} m; steepest ${f1(rep.grade.pct)}% over 4 m at (${xz(rep.grade.at)})${rep.deck ? `; ${rep.deck} m on the bridge deck` : ''}.`,
    '',
  ];
  lines.push(rep.wet.length ? `- Wet: ${rep.wet.map((w) => `${w.len} m from (${xz(w.from)}) to (${xz(w.to)}), deepest ${f2(w.peak)} m`).join('; ')}.` : '- Wet: none; dry from end to end.');
  lines.push(
    rep.steep.length
      ? `- Steeper than 1 in 4: ${rep.steep.map((w) => `${w.len} m at (${xz(w.from)}) to (${xz(w.to)}), up to ${w.peak.toFixed(0)}%`).join('; ')}.`
      : '- Steeper than 1 in 4: nowhere.',
  );
  lines.push(
    rep.brinks.length
      ? `- Brinks: ${rep.brinks.map((b) => `${b.len} m from (${xz(b.from)}) to (${xz(b.to)}), falling ${f1(b.peak)} m to the ${b.side}${b.deck ? ' (the bridge deck, railed)' : ''}`).join('; ')}.`
      : '- Brinks: none.',
  );
  return lines;
};
// every brink, once (the two moves down share their road from the high camp to the crossroads)
interface BrinkRow {
  routes: string[];
  b: Stretch;
}
const allBrinks: BrinkRow[] = [];
for (const r of ROUTES)
  for (const b of REPORTS.get(r.id)!.brinks) {
    const same = allBrinks.find((x) => dist(x.b.from, b.from) + dist(x.b.to, b.to) < 6 || dist(x.b.from, b.to) + dist(x.b.to, b.from) < 6);
    if (same) same.routes.push(r.id);
    else allBrinks.push({ routes: [r.id], b });
  }
const KNOWN = { from: { x: 79, z: -125 }, to: { x: 84, z: -151 } };
const isKnown = (b: Stretch): boolean => Math.min(dist(b.from, KNOWN.from), dist(b.to, KNOWN.from), dist(b.from, KNOWN.to), dist(b.to, KNOWN.to)) < 15;
const xz0 = (p: XZ): string => `${Math.round(p.x)},${Math.round(p.z)}`;
const brinkRows = allBrinks.map(({ routes, b }) => [
  `${xz0(b.from)} to ${xz0(b.to)}`,
  String(b.len),
  f1(b.peak),
  b.side ?? '',
  routes.map((id) => ({ opening: 'open', up: 'up', down_bridge: 'dn-b', down_ford: 'dn-f' })[id]).join(' '),
  b.deck ? 'railed deck' : isKnown(b) ? 'known' : 'new',
]);
const hhRows: string[][] = [];
const hhBad: string[] = [];
for (const h of HOUSEHOLDS) {
  const cells = (['river', 'high', 'road'] as const).map((site) => {
    const s = spot(h.at[site], site);
    if (!s.ok) hhBad.push(`${h.name} at ${site}: slope ${f1(s.slope)}, water ${f2(s.wet)}, in pad ${s.inPad}`);
    return xz(h.at[site]);
  });
  hhRows.push([`${h.name} (${h.what})`, ...cells]);
  if (h.flock) {
    const fc = (['river', 'high', 'road'] as const).map((site) => {
      const s = spot(h.flock![site], site, true);
      if (!s.ok) hhBad.push(`${h.name} flock at ${site}: slope ${f1(s.slope)}, water ${f2(s.wet)}`);
      return xz(h.flock![site]);
    });
    hhRows.push(["  its flock's bed", ...fc]);
  }
}
const hhDetail = HOUSEHOLDS.flatMap((h) =>
  (['river', 'high', 'road'] as const).flatMap((site) => {
    const out = [spot(h.at[site], site)];
    if (h.flock) out.push(spot(h.flock[site], site, true));
    return out.map((s, k) => `- ${h.name}${k ? ' flock' : ''}, ${site}: ground ${f1(s.h)}, slope ${f1(s.slope)}°, water ${f2(s.wet)} m, ${dist(s.at, SITE_PAD[site].c).toFixed(0)} m from the centre.`);
  }),
);

const allOk = PLACES.every((p) => p.ok) && SIGHT_ROAD.clear && SIGHT_RIDER.clear && FORD_T.ok && hhBad.length === 0;
const md = [
  '# The ground and the map',
  '',
  'Order 0.5. Written by `node tools/sites/sites.ts` from the game\'s own',
  'terrain and water code (`src/world/layout.ts`, and the bridge deck from',
  '`src/world/props.ts`), with no browser. Do not edit by hand: change the',
  'script and run it again.',
  '',
  `The map: [docs/look/map.svg](map.svg).`,
  '',
  '## The rules used',
  '',
  '- Coordinates are x, z in metres; north is toward negative z.',
  '- Ground is the terrain, or the bridge deck where there is one. Height',
  '  is metres above road level (y = 0); the river\'s surface is at',
  `  ${WATER_Y} m.`,
  '- Slope is the ground\'s steepest angle over 3 m, in degrees.',
  `- Dry means water under ${DRY * 100} cm.`,
  `- In view means a straight line from an eye ${EYE} m above the ground`,
  '  clears the ground at every metre between the two ends.',
  '- A new site that fails moves one metre at a time toward the nearest',
  `  point of its road, at most ${SHIFT_MAX} m (section 6's limit). V1's places`,
  '  are measured and not moved.',
  `- A camp's pad passes when it is dry and its fall (highest ground less`,
  `  lowest, sampled every metre over the disc) is under ${PAD_FALL} m.`,
  `- A brink is ground falling more than ${BRINK_FALL} m within ${BRINK_REACH} m of a route,`,
  '  sampled every metre along it and every half metre out to each side.',
  '',
  '## Places',
  '',
  'Where each landed. h is ground height (m), sl the slope (degrees),',
  'wet the water depth (m).',
  '',
  table(['Place', 'x, z', 'h', 'sl', 'wet', 'Landed'], placeRows),
  '',
  ...why,
  '',
  ...(shiftNotes.length ? ['Shifts:', '', ...shiftNotes, ''] : ['No site needed to shift.', '']),
  '## Camp pads and the pen',
  '',
  'Ground range across the pad (m), its fall, its deepest water and its',
  'steepest slope inside the disc.',
  '',
  table(['Pad', 'r', 'Ground', 'Fall', 'Wet', 'Steep', 'Result'], padRows),
  '',
  `The red camp's radius, ${PAD_R.red} m, is chosen here: room for a few tents and`,
  'the tied mares, by the road. The fold\'s pen is taken as a',
  `${PEN_R} m radius that must be dry with under ${PEN_FALL} m of fall.`,
  '',
  '## The ford',
  '',
  ...fordLines(),
  '',
  '## The far-bank rider',
  '',
  `- Stands at (${xz(place('rider').at)}), ground ${f1(ground(place('rider').at.x, place('rider').at.z))}, dry.`,
  `- Nearest water ${f1(RIDER_W.d)} m off, at (${xz(RIDER_W.at)}): within ${SHORE} m ${RIDER_W.d <= SHORE ? 'yes' : 'NO'}.`,
  `- From the start (${xz(START)}), eye ${EYE} m, to his head ${TARGET_RIDER} m up: ${SIGHT_RIDER.clear ? 'in view' : 'HIDDEN'}; ${SIGHT_RIDER.len.toFixed(0)} m, least clearance ${f2(SIGHT_RIDER.min)} m at (${xz(SIGHT_RIDER.at)}).`,
  '',
  '## Sightlines',
  '',
  `- Road camp's north edge (${xz(northEdge(rp))}) to the ford (${xz(FORD)}), eye ${EYE} m, to a sheep's back ${TARGET_FORD} m above the water: ${SIGHT_ROAD.clear ? 'clear' : 'BLOCKED'}; ${SIGHT_ROAD.len.toFixed(0)} m, least clearance ${f2(SIGHT_ROAD.min)} m at (${xz(SIGHT_ROAD.at)}).`,
  `- The same line to the water's own surface: ${SIGHT_ROAD_WATER.clear ? 'clear' : 'blocked'}, least clearance ${f2(SIGHT_ROAD_WATER.min)} m at (${xz(SIGHT_ROAD_WATER.at)}).`,
  `- Start to the far-bank rider: above.`,
  `- Red camp (${xz(place('red_camp').at)}) to the lesser mound's crown (176, 22), for order 6.5: ${SIGHT_MOUND.clear ? 'in view' : 'hidden'}, least clearance ${f2(SIGHT_MOUND.min)} m.`,
  '',
  '## Routes',
  '',
  'Each route follows the roads\' own centrelines where it is on a road,',
  'and runs straight where it leaves one (start to ford to bend, ford to',
  'start, and the last metres into each camp and the corral gate).',
  '',
  ...ROUTES.flatMap((r) => [...routeBlock(r), '']),
  '## Brinks',
  '',
  'Every brink on the three routes, once. Routes: open = the opening, up',
  '= the move up, dn-b and dn-f = the move down by the bridge and by the',
  'ford.',
  '',
  table(['From, to (x,z)', 'Len', 'Fall', 'Side', 'Routes', 'Kind'], brinkRows),
  '',
  '## Households',
  '',
  'Where each household\'s yurt stands at every camp site; at the road',
  'camp only the elder\'s yurt and the player\'s are pitched, so these are',
  'where each household\'s roped camels stand. Marat\'s flock beds outside',
  'the yurts at each site.',
  '',
  table(['Household', 'River camp', 'High camp', 'Road camp'], hhRows),
  '',
  `At the river camp the healer's yurt is V1's own, and Temirkhan's forge`,
  `stall stays where V1 has it, (${xz(SMITH_STALL)}); his yurt is the`,
  'plain yurt nearest the camp\'s west way out to the road, so the',
  'heaviest load has the shortest haul. Marat\'s yurt is the one nearest',
  'the corral. At the high camp the forge stands west, nearest where the',
  'Herd Track comes in; at the road camp it stands west, nearest the road.',
  '',
  ...hhDetail,
  '',
  ...(hhBad.length ? ['Households that fail:', '', ...hhBad.map((s) => `- ${s}`), ''] : []),
  '## Verdict',
  '',
  allOk
    ? 'Every place has its line; each new camp is dry with under eight metres of fall for its pad; the ford is wet between dry banks; the far-bank rider stands within two metres of water and in view from the start; the road camp\'s sightline to the ford is clear; the map is filed.'
    : 'NOT DONE: see the lines marked FAILS, BLOCKED, HIDDEN or NO above.',
  '',
];
// prose lines are long; wrap them at 72 so the file reads in a terminal (tables are already checked)
function wrap(text: string): string {
  return text
    .split('\n')
    .flatMap((l) => {
      if (l.length <= 76 || l.startsWith('|') || l.startsWith('#')) return [l];
      const indent = l.match(/^(\s*)(- )?/)![0].replace('- ', '  ');
      const words = l.split(' ');
      const out: string[] = [];
      let cur = '';
      for (const w of words) {
        if (cur && (cur + ' ' + w).length > 72) {
          out.push(cur);
          cur = indent + w;
        } else cur = cur ? `${cur} ${w}` : w;
      }
      if (cur) out.push(cur);
      return out;
    })
    .join('\n');
}

mkdirSync(dirname(OUT_MD), { recursive: true });
writeFileSync(OUT_MAP, svg());
writeFileSync(OUT_MD, wrap(md.join('\n')));

// ------------------------------------------------------------------ the console

for (const p of PLACES) console.log(`${p.name.padEnd(20)} ${xz(p.at).padEnd(14)} h ${f1(ground(p.at.x, p.at.z)).padStart(6)}  sl ${f1(slopeDeg(p.at.x, p.at.z)).padStart(4)}  wet ${f2(water(p.at.x, p.at.z))}  ${p.ok ? 'ok' : 'FAIL'} ${p.shift ? `(moved ${p.shift} m) ` : ''}${p.why}`);
for (const r of ROUTES) {
  const rep = REPORTS.get(r.id)!;
  console.log(`${r.name}: ${rep.len} m, wet ${rep.wet.map((w) => `${w.len} m`).join('+') || 'none'}, brinks ${rep.brinks.map((b) => `${b.len} m at (${xz(b.from)})-(${xz(b.to)}) ${f1(b.peak)} m ${b.side}${b.deck ? ' deck' : ''}`).join('; ') || 'none'}`);
}
console.log(`ford: ${FORD_T.ok ? 'wet between dry banks' : 'FAIL ' + FORD_T.why}`);
console.log(`rider: water ${f1(RIDER_W.d)} m off, ${SIGHT_RIDER.clear ? 'in view' : 'HIDDEN'} from the start (${f2(SIGHT_RIDER.min)} m)`);
console.log(`road camp north edge to ford: ${SIGHT_ROAD.clear ? 'clear' : 'BLOCKED'} (${f2(SIGHT_ROAD.min)} m)`);
if (hhBad.length) console.log(`households failing: ${hhBad.join('; ')}`);
console.log(`wrote ${OUT_MD.replace(ROOT + '/', '')} and ${OUT_MAP.replace(ROOT + '/', '')}`);
console.log(allOk ? 'sites: all checks pass' : 'sites: NOT DONE');
process.exit(allOk ? 0 : 1);
