// The move up in the game (order 6.6): when chapter 8 ends at the Captain's fall, the camp goes up to the high camp
// (src/game/move-up.ts). This keeps it in the save as it goes (its own blob, so a save made half-way resumes there),
// and at its end keeps what arrived and stands the camp at the high camp (site.ts). The view is a placeholder
// (src/play/move-up-view.ts) until the flock, the camels and the loads are drawn.

import type { Logic } from '../game/logic.ts';
import { MoveUp, type UpSave } from '../game/move-up.ts';
import type { NoticeWorld } from '../game/notice.ts';
import { SITE, setSite } from '../game/site.ts';
import { strikeYurt, yurt } from '../game/home.ts';

/** The move's blob in the save, while it is under way. */
export const MOVE_UP_BLOB = 'moveUp';
/** The chapter whose end begins it: the Captain's fall. */
export const MOVE_UP_AFTER = 'mq_stones';
const FOR_GOOD = 1e6;

/** Chapter 8's step that is the move (order 6.7: the chapter ends in it), and the one after, your yurt pitched. */
export const MOVE_UP_STEP = 5;
export const YURT_STEP = 6;

/** The move is due: chapter 8 has come to it (or a save finished the chapter before the move was in it), and the camp has not gone up. */
export function moveUpDue(L: Logic): boolean {
  const p = L.progress(MOVE_UP_AFTER);
  const at = !!p && !p.done && p.step === MOVE_UP_STEP;
  return (at || L.completions(MOVE_UP_AFTER) > 0) && !L.hasFlag('move:up');
}

/**
 * Your yurt at the high camp (chapter 8's last step): it came up struck, on the camels, and is pitched by the bag's
 * button as anywhere. Pitched within the high camp's ground, the step is done. A yurt never raised has nothing to pitch.
 */
export function yurtUpHigh(L: Logic): boolean {
  const p = L.progress(MOVE_UP_AFTER);
  if (!p || p.done || p.step !== YURT_STEP || L.hasFlag('yurt:high')) return false;
  const y = yurt(L);
  const at = y.at;
  if (y.raised && !(at && Math.hypot(at.x - SITE.high.x, at.z - SITE.high.z) < SITE.high.r * 2.5)) return false;
  L.setFlag('yurt:high');
  return true;
}

/**
 * Your yurt is to be pitched here, now: chapter 8's last step, the yurt struck and carried, and (x, z) on the high
 * camp's ground, where yurtUpHigh takes it. The game offers it as a prompt there (Gate 4, Codex move-up: the only way
 * to pitch it was the bag's button, found after minutes of looking round the camp for one).
 */
export function yurtToPitch(L: Logic, x: number, z: number): boolean {
  const p = L.progress(MOVE_UP_AFTER);
  if (!p || p.done || p.step !== YURT_STEP || L.hasFlag('yurt:high')) return false;
  const y = yurt(L);
  return y.raised && !y.at && Math.hypot(x - SITE.high.x, z - SITE.high.z) < SITE.high.r;
}

/** The move as the save holds it (a new one at the river camp, or the one under way). */
export function resumeMoveUp(L: Logic, world: NoticeWorld): MoveUp {
  const m = new MoveUp(world);
  const snap = L.getBlob<UpSave>(MOVE_UP_BLOB);
  if (snap && snap.v === 1) m.load(snap);
  return m;
}

/** Keep the move's state in the save (called as it goes, before each autosave). */
export function keepMoveUp(L: Logic, m: MoveUp): void {
  L.setBlob(MOVE_UP_BLOB, m.save());
}

/** The move is done: keep which animals arrived and which were lost, and stand the camp at the high camp. */
export function finishMoveUp(L: Logic, m: MoveUp): void {
  L.keep('moveUp:arrived', m.arrived().join(','), FOR_GOOD);
  L.keep('moveUp:lost', m.lost().join(','), FOR_GOOD);
  L.setBlob(MOVE_UP_BLOB, null);
  setSite(L, 'high');
  // your yurt came up on the camels, struck: it is yours to pitch (chapter 8's last step)
  // (a save that finished the chapter before the move was in it keeps its yurt where it stood)
  const p = L.progress(MOVE_UP_AFTER);
  if (p && !p.done) strikeYurt(L);
  L.setFlag('move:up');
}

/** Which of the flock came up (read at the high camp, and by the feast). */
export function moveUpArrived(L: Logic): string[] {
  const s = L.kept('moveUp:arrived');
  return s ? s.split(',').filter(Boolean) : [];
}
