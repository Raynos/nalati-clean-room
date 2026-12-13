// The valley's four gates (order 8.9b, the gameplay half; V2-BUILD 8.9b). At each, where the road goes on out of
// Nalati into the painted country, a rider of the valley keeps the way, and turns the player back with a line of his
// own; V1 only said "Turn back" at the map's edge. The place itself (its board, the painted country beyond) is the
// graphics lane's (scratchpad notes-for-fable). Pure: the game hands in the rider, and draws each gate's man with a
// person of the cast on a horse of the cast until the graphics lane makes him (GateRiders below).
//
//   - Each gate's man stands his horse on the road at the gate (layout.ts POIs gate_*), facing in.
//   - Riding out toward the gate (within GATES.watch m of it along the road, and GATES.side m of the road), he rides
//     out to meet you and faces you; within GATES.near m of the gate he says his line, once, until you have been
//     GATES.rearm m back into the valley. Read along the road, not as a circle: the game begins at the ford (layout.ts
//     'start', 18 m inside the South Road's gate), and a rider there has not ridden out.
//   - Past him at the edge itself, the edge's word (game.ts, every 25 s) is his, not V1's.

import { getPoi } from '../world/layout.ts';
import type { Cast, HorseMember, PersonMember } from './cast.ts';

export interface GateMan {
  gate: 'gate_south' | 'gate_north' | 'gate_east' | 'gate_west';
  name: string;
  /** what he is, under his name */
  who: string;
  /** what he says as he turns you back */
  line: string;
}

export const GATE_MEN: readonly GateMan[] = [
  {
    gate: 'gate_south', name: 'Rakhimzhan', who: 'keeps the South Road',
    line: 'South is the bazaars and the tax-men, and none of them is waiting for you. Go home, rider. What you are looking for is behind you.',
  },
  {
    gate: 'gate_north', name: 'Old Tursyn', who: 'at the Pass of Winds',
    line: 'Over the pass is ice, and then the next valley and its quarrels. You have quarrels enough down there. Your fire is that way.',
  },
  {
    gate: 'gate_east', name: 'Zhaksylyk', who: 'on the Kings Road',
    line: 'Every king who rode up this road went back down it on a cart. Turn your horse round and keep your head on.',
  },
  {
    gate: 'gate_west', name: 'Bekzat', who: 'of the Wolf Road',
    line: 'West is the wolves\' country, and they do not know your name. Ride back while the valley still does.',
  },
];

export const GATES = {
  /** his post, this far inside the gate along the road in, m */
  inside: 0,
  /** riding out within this of the gate (along the road) and this of the road, he rides out to you, m */
  watch: 16,
  side: 30,
  /** and within this of the gate, he says his line, m */
  near: 8,
  /** he rides out this far toward the player to meet him, m, at this pace, m/s */
  meet: 6,
  pace: 3,
  /** his horse's head is never nearer yours than this, m */
  apart: 4,
  /** said again only once the player has been this far back into the valley from the gate, m */
  rearm: 40,
  /** his body is fetched within this of the gate, m, and let go past `drop` */
  show: 140,
  drop: 200,
} as const;

/** A gate's man where he stands now. */
export interface GateRider { man: GateMan; post: { x: number; z: number; yaw: number }; x: number; z: number; yaw: number; speed: number; said: boolean }

/** His post: on the road inside the gate, facing in to the valley. */
function postOf(man: GateMan): { x: number; z: number; yaw: number } {
  const g = getPoi(man.gate);
  const d = Math.hypot(g.x, g.z) || 1;
  const ix = -g.x / d, iz = -g.z / d;
  return { x: g.x + ix * GATES.inside, z: g.z + iz * GATES.inside, yaw: Math.atan2(ix, iz) };
}

export class Gates {
  readonly riders: GateRider[] = GATE_MEN.map((man) => {
    const post = postOf(man);
    return { man, post, x: post.x, z: post.z, yaw: post.yaw, speed: 0, said: false };
  });
  /** Moves the gate men; returns the one who has just met the player, to say his line (one a frame at most). */
  update(dt: number, rider: { x: number; z: number }): GateRider | null {
    let met: GateRider | null = null;
    for (const r of this.riders) {
      const g = getPoi(r.man.gate);
      // how far short of the gate along the road out, and how far off the road
      const gd = Math.hypot(g.x, g.z) || 1, ux = g.x / gd, uz = g.z / gd;
      const short = gd - (rider.x * ux + rider.z * uz), off = Math.abs(rider.x * uz - rider.z * ux - (g.x * uz - g.z * ux));
      if (short > GATES.rearm) r.said = false;
      // he rides out onto the road ahead of you and faces you; at the gate he says it
      const meeting = short < GATES.watch && off < GATES.side;
      if (meeting && short < GATES.near && !r.said) {
        r.said = true;
        met = r;
      }
      // his mark: his post, or met, up to GATES.meet m out from it toward you, and never nearer you than GATES.apart
      const dd = Math.hypot(rider.x - r.post.x, rider.z - r.post.z);
      const k = meeting ? Math.max(0, Math.min(GATES.meet, dd - GATES.apart)) / Math.max(1, dd) : 0;
      const tx = r.post.x + (rider.x - r.post.x) * k, tz = r.post.z + (rider.z - r.post.z) * k;
      const dx = tx - r.x, dz = tz - r.z, m = Math.hypot(dx, dz);
      const step = Math.min(m, GATES.pace * dt);
      if (m > 0.05) {
        r.x += (dx / m) * step;
        r.z += (dz / m) * step;
      }
      r.speed = dt > 0 && m > 0.05 ? step / dt : 0;
      const face = meeting ? Math.atan2(rider.x - r.x, rider.z - r.z) : r.speed > 0.2 ? Math.atan2(dx, dz) : r.post.yaw;
      r.yaw += Math.atan2(Math.sin(face - r.yaw), Math.cos(face - r.yaw)) * Math.min(1, dt * 3);
    }
    return met;
  }

  /** The gate's man nearest a place within `within` m of his gate, if any (the edge's word is his). */
  nearest(x: number, z: number, within = 60): GateRider | null {
    let best: GateRider | null = null, bd = within;
    for (const r of this.riders) {
      const g = getPoi(r.man.gate);
      const d = Math.hypot(x - g.x, z - g.z);
      if (d < bd) {
        bd = d;
        best = r;
      }
    }
    return best;
  }
}

/** The gate men drawn: a person of the cast on a horse of the cast each, fetched near his gate (a placeholder). */
export class GateRiders {
  private readonly bodies = new Map<GateRider, { horse: HorseMember; person: PersonMember } | 'asked'>();
  private readonly cast: () => Cast;

  constructor(cast: () => Cast) {
    this.cast = cast;
  }

  update(gates: Gates, camX: number, camZ: number): void {
    for (const r of gates.riders) {
      const d = Math.hypot(r.x - camX, r.z - camZ);
      const b = this.bodies.get(r);
      if (!b && d < GATES.show) {
        this.bodies.set(r, 'asked');
        void (async () => {
          try {
            const horse = await this.cast().horse({ x: r.x, z: r.z, yaw: r.yaw });
            const person = await this.cast().person('far-rider', { x: r.x, z: r.z, yaw: r.yaw }, { on: horse });
            this.bodies.set(r, { horse, person });
          } catch (e) {
            console.warn('no body for the gate man ' + r.man.name, e);
          }
        })();
        continue;
      }
      if (!b || b === 'asked') continue;
      const show = d < GATES.drop;
      b.horse.visible = b.person.visible = show;
      if (show) Object.assign(b.horse, { x: r.x, z: r.z, yaw: r.yaw, speed: r.speed });
    }
  }
}
