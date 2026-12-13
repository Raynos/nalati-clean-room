// The move up in the game (order 6.6): when chapter 8 ends at the Captain's fall, the camp goes up to the high camp
// (src/game/move-up.ts). This keeps it in the save as it goes (its own blob, so a save made half-way resumes there),
// and at its end keeps what arrived and stands the camp at the high camp (site.ts). The view is a placeholder
// (src/play/move-up-view.ts) until the flock, the camels and the loads are drawn.

import type { Logic } from '../game/logic.ts';
import { MoveUp, type UpSave } from '../game/move-up.ts';
import type { NoticeWorld } from '../game/notice.ts';
import { setSite } from '../game/site.ts';

/** The move's blob in the save, while it is under way. */
export const MOVE_UP_BLOB = 'moveUp';
/** The chapter whose end begins it: the Captain's fall. */
export const MOVE_UP_AFTER = 'mq_stones';
const FOR_GOOD = 1e6;

/** The move is due: chapter 8 is done and the camp has not gone up. */
export function moveUpDue(L: Logic): boolean {
  return L.completions(MOVE_UP_AFTER) > 0 && !L.hasFlag('move:up');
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
  L.setFlag('move:up');
}

/** Which of the flock came up (read at the high camp, and by the feast). */
export function moveUpArrived(L: Logic): string[] {
  const s = L.kept('moveUp:arrived');
  return s ? s.split(',').filter(Boolean) : [];
}
