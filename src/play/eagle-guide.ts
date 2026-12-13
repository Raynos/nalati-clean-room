// The eagle as the guide (order 6.3; V2-PLAN 4, "The eagle"): Aqqanat in place of the arrow on the screen. Once she
// is yours (unlock:eagle), the minimap's way-marker is gone. Cast from the fist, she climbs and circles over what you
// are looking for (the tracked quest's goal), and when she is over it, for a few seconds you see the valley from her
// height, with what she has found picked out below. She stoops on what you mark, as before (skylife.ts Eagle.strike).
// Pure: the game hands in the goal and her flight and gets back where the lens stands and what is picked out.

import type { Logic } from '../game/logic.ts';

export const GUIDE = {
  /**
   * She is circling for it once she has been scouting this long, s, this high over the ground under her, m (her circle
   * stands 28 m up). Her circle is over it, or, past EAGLE.aimMax from the rider, on the way to it: from her height it
   * is picked out ahead and below.
   */
  settle: 2,
  up: 18,
  /** the view from her height holds this long, s, at this field of view */
  secs: 4.5,
  fov: 50,
  /** the lens stands this far ahead of her toward what is sought, m, so her own body is behind it */
  back: 4,
};

/** She is yours: the arrow is gone and she guides. */
export const guides = (L: Logic): boolean => L.hasFlag('unlock:eagle');

/** Whether the screen shows the way-marker: only until she is yours. */
export const showsArrow = (L: Logic): boolean => !guides(L);

export interface GuideFlight { x: number; y: number; z: number; state: string }
export interface P3 { x: number; y: number; z: number }
export interface GuideView {
  t: number;
  /** where the lens stands (at her height) and where it looks (what is sought, on the ground) */
  pos: P3;
  look: P3;
  fov: number;
  /** what is sought, picked out below */
  sought: { x: number; z: number };
}

export class EagleGuide {
  /** what she was sent up for (null: nothing is sought; she circles over the rider) */
  sought: { x: number; z: number } | null = null;
  view: GuideView | null = null;
  /** the view has been shown for this cast */
  shown = false;
  private scoutT = 0;

  /** Cast her: what she goes up for, the goal if there is one. Returns the place to send her, or null. */
  cast(goal: { x: number; z: number } | null): { x: number; z: number } | null {
    this.sought = goal ? { x: goal.x, z: goal.z } : null;
    this.shown = false;
    this.view = null;
    this.scoutT = 0;
    return this.sought;
  }

  /** Each frame: the view from her height once she is circling over what is sought, held GUIDE.secs. */
  update(dt: number, e: GuideFlight, ground: (x: number, z: number) => number): GuideView | null {
    const s = this.sought;
    const aloft = e.state === 'scout' || e.state === 'soar';
    this.scoutT = e.state === 'scout' ? this.scoutT + dt : 0;
    if (this.view) {
      this.view.t += dt;
      if (this.view.t > GUIDE.secs || !aloft) this.view = null;
    } else if (s && !this.shown && this.scoutT >= GUIDE.settle && e.y - ground(e.x, e.z) > GUIDE.up) {
      this.shown = true;
      this.view = { t: 0, pos: { x: 0, y: 0, z: 0 }, look: { x: s.x, y: ground(s.x, s.z), z: s.z }, fov: GUIDE.fov, sought: { ...s } };
    }
    const v = this.view;
    if (v) {
      // the lens rides with her, a little ahead of her toward what is sought, looking down on it
      const dx = e.x - v.sought.x, dz = e.z - v.sought.z, d = Math.hypot(dx, dz) || 1;
      v.pos.x = e.x - (dx / d) * GUIDE.back;
      v.pos.z = e.z - (dz / d) * GUIDE.back;
      v.pos.y = e.y + 1;
    }
    return v;
  }
}
