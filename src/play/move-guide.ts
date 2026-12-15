// What the tracker says, and where its mark points, while the camp moves or a herd is driven (Gate 4: "No move or
// drive ever started for me"). The two moves and chapter 14's drive each go on in the world, not in a quest's count,
// so the step's own line ("The camp at the road camp", "Six in ten turned") told the player nothing of what to do and
// its mark pointed at the far end of the road. Each guide here is the one line of what to do now, with its count, and
// the place it is done at: the flock waiting for the point, the next load to rope, the herd fallen behind, the mare to
// push out to a flank. Pure: the game reads it twice a second (game.ts fillHud); the tests read it under node.

import type { ObjectiveLine } from '../game/logic.ts';
import type { MoveDown } from '../game/move.ts';
import { type MoveUp, UP } from '../game/move-up.ts';
import { ARCADE } from '../game/pressure.ts';
import { MEADOW_AT, MEADOW_TUNE, type Meadow } from './meadow.ts';

export interface XZ {
  x: number;
  z: number;
}

export interface Guide {
  line: ObjectiveLine;
  /** where the tracker's mark and distance point */
  goal: XZ;
}

const line = (text: string, have = 0, need = 0): ObjectiveLine => ({ text, have, need, done: false });

/** The move up (chapter 8's last beat): the flock waiting for the point, then the point ahead of it up the road. */
export function moveUpGuide(m: MoveUp | null): Guide | null {
  if (!m || m.done) return null;
  if (!m.going) return { line: line('Ride to Marat\'s flock on the road out, in the saddle: the camp goes when you take the point'), goal: m.middle() };
  const kept = m.sheep.filter((s) => s.state !== 'lost').length;
  // the point: some way up the road ahead of the flock's middle, where the rider who leads them rides
  const i = Math.min(m.length, Math.round(m.flockAlong()) + 18);
  return { line: line('Ride point up the road ahead of the flock; a ewe falling back, ride at her and she comes on', kept, UP.sheep), goal: m.route[i] };
}

/** The move down (chapter 12): the loads roped at the high camp, then the herd brought down behind the string. */
export function moveDownGuide(m: MoveDown | null, at: XZ): Guide | null {
  if (!m || m.phase === 'done') return null;
  if (m.phase === 'load') {
    const all = m.loads.filter((l) => l.state !== 'lost');
    const left = all.filter((l) => !l.roped);
    let best = left[0];
    for (const l of left) if (Math.hypot(l.x - at.x, l.z - at.z) < Math.hypot(best.x - at.x, best.z - at.z)) best = l;
    const goal = best ? { x: best.x, z: best.z } : m.route.at(0);
    return { line: line('Rope the loads: stand at one until it is tied. The camp goes when the storm breaks', all.length - left.length, all.length), goal };
  }
  const { flock, strays } = m.gathered();
  const kept = m.herd.filter((h) => h.state !== 'lost').length;
  // one out of the main body first (the nearest), else the body itself: it is brought on behind the string
  let goal: XZ | null = null;
  let bd = Infinity;
  for (const h of strays) {
    const d = Math.hypot(h.animal.x - at.x, h.animal.z - at.z);
    if (d < bd) {
      bd = d;
      goal = { x: h.animal.x, z: h.animal.z };
    }
  }
  if (!goal && flock.length) {
    let x = 0, z = 0;
    for (const h of flock) {
      x += h.animal.x;
      z += h.animal.z;
    }
    goal = { x: x / flock.length, z: z / flock.length };
  }
  const text = strays.length ? 'One is out of the herd: ride at her from any side and she goes back' : 'Keep up with the herd: with you by it, the string makes pace to the road camp';
  return { line: line(text, kept, m.herd.length), goal: goal ?? m.route.at(m.lead) };
}

/** Chapter 14's drive: up to the herd, then each mare and foal pushed out from it to a rider on a flank. */
export function meadowGuide(md: Meadow | null, at: XZ): Guide | null {
  if (!md) return null;
  if (md.beat === 'up') return { line: line('Ride up to the herd on the Running Ground'), goal: md.middle() };
  if (md.beat === 'door') return { line: line('Ride to the Golden Mound\'s door'), goal: MEADOW_AT.door };
  if (md.beat !== 'drive') return null;
  let goal: XZ | null = null;
  let bd = Infinity;
  for (const h of md.herd) {
    if (h.state !== 'herd' || h.kind === 'stallion') continue;
    const d = Math.hypot(h.x - at.x, h.z - at.z);
    if (d < bd) {
      bd = d;
      goal = { x: h.x, z: h.z };
    }
  }
  const c = md.counts();
  // (the assist: at the Field of Kings the riders take any number)
  const full = md.turnedHere >= MEADOW_TUNE.perPlace && !(ARCADE.on && md.place === MEADOW_AT.placeEnd.length - 1);
  const text = full
    ? `The riders here have ${MEADOW_TUNE.perPlace}: ride on with the herd to the next place`
    : ARCADE.on
      ? 'Ride up to a mare or a foal: each you come near turns for home'
      : 'Ride in at a mare\'s shoulder from the herd\'s side and push her out to a rider on the flank';
  return { line: line(text, c.turned, MEADOW_TUNE.pass), goal: goal ?? md.middle() };
}
