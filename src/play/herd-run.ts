// The run (order 7.4; V2-BUILD 7.8 and section 6, "The size of the run"). The wild herd at its size, 160 horses
// (3.1's first figure, kept by 7.4's), in the game and not only under the load test's probe: chapter 3's "Run with
// the wild herd" and the Stampede call both run it. The call's front (src/play/calls.ts) was a point with a dust
// sign; now the herd itself runs on it, at a gallop to just ahead of the front, so a rider who turns the front
// turns the herd, and one who does not sees it go for the brink. 7.8's three things: the camera pulls wide to the
// herd's shape while it runs near the rider (the riding camera's herd hook, as a job's flock opens it); one dust
// system for the whole herd (`dust`: each running horse within reach kicks up the one effects pool; a stand-in until
// the graphics lane's herd dust). The hoof thunder, a bed that grows with the count at a run, is the sound's own
// (act-sound.ts sets the `herd_run` loop from the herd, order 7.9a). No three.js and no page.

import type { Herd } from '../game/ai/herd.ts';

export const RUN = {
  /** the wild herd's size (3.1, kept by 7.4): horses, every one drawn */
  size: 160,
  /** a horse at this gait or more is running (the herd's gaits: 2 trot, 3 canter, 4 gallop) */
  gait: 2.5,
  /** the camera opens on the herd when this many run within `near` m of the rider */
  frameMin: 12,
  near: 150,
  /** the herd's dust: each running horse within `near` kicks up a puff this often, s */
  dustEvery: 1 / 3,
  /** the Stampede call: the herd gallops to this far ahead of the front, m, and is there within `arrive` */
  lead: 22,
  arrive: 10,
};

/** The front of a Stampede call (src/play/calls.ts CallState.front). */
export interface RunFront {
  x: number;
  z: number;
  heading: number;
}

export class HerdRun {
  private readonly herd: Herd;
  /** running near the rider at the last update, and their middle */
  running = 0;
  private cx = 0;
  private cz = 0;
  private spread = 0;
  /** a Stampede call has the herd */
  onFront = false;
  private dustT = 0;

  constructor(herd: Herd) {
    this.herd = herd;
  }

  /**
   * One step: the call's front (or null), where the rider is, and the dust's puff (null when the dust is cut).
   * Called each frame before the herd's own update.
   */
  update(dt: number, rider: { x: number; z: number }, front: RunFront | null, puff: ((x: number, z: number) => void) | null): void {
    const h = this.herd;
    if (front) {
      // the herd runs on the front: at a gallop to just ahead of it, so it goes where the front goes
      h.driveTo(front.x + Math.cos(front.heading) * RUN.lead, front.z + Math.sin(front.heading) * RUN.lead, RUN.arrive);
      this.onFront = true;
    } else if (this.onFront) {
      // the call is over (turned, or over the brink): it settles by its own rules
      h.clearDrive();
      this.onFront = false;
    }
    let n = 0, sx = 0, sz = 0;
    for (let i = 1; i < h.n; i++) {
      if (!h.active[i] || h.gait[i] < RUN.gait) continue;
      const x = h.x[i], z = h.z[i];
      if (Math.abs(x - rider.x) > RUN.near || Math.abs(z - rider.z) > RUN.near) continue;
      n++;
      sx += x;
      sz += z;
    }
    this.running = n;
    if (n) {
      this.cx = sx / n;
      this.cz = sz / n;
      let r = 0;
      for (let i = 1; i < h.n; i++) {
        if (!h.active[i] || h.gait[i] < RUN.gait) continue;
        const d = Math.hypot(h.x[i] - this.cx, h.z[i] - this.cz);
        if (d < RUN.near) r = Math.max(r, d);
      }
      this.spread = r;
    }
    if (!puff || !n) return;
    this.dustT += dt;
    if (this.dustT < RUN.dustEvery) return;
    this.dustT = 0;
    for (let i = 1; i < h.n; i++) {
      if (!h.active[i] || h.gait[i] < RUN.gait) continue;
      const x = h.x[i], z = h.z[i];
      if (Math.abs(x - rider.x) > RUN.near || Math.abs(z - rider.z) > RUN.near) continue;
      puff(x, z);
    }
  }

  /** The camera's herd: the running horses' middle and reach, or false while too few run near the rider. */
  frame(out: { x: number; z: number; r: number }): boolean {
    if (this.running < RUN.frameMin) return false;
    out.x = this.cx;
    out.z = this.cz;
    out.r = this.spread + 1;
    return true;
  }
}
