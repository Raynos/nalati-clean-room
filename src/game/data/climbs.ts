// The climbs (V2-BUILD 6.1, 7.14): every marked ledge in the valley, by route. A ledge not in this list cannot
// be hung from (src/game/climb.ts findGrab reads only these), and every one here is drawn with its mark
// (src/play/climbing.ts); tests/climb.test.ts holds both to it.
//
// The eyrie (chapter 6, "the way up the Leopard Crags is a climb, the first in the game"): the splintered crag at
// the head of the glade with the eagle's nest on top (src/world/props.ts, "the eyrie on the Leopard Crags"; its
// solid is a cylinder 2.7 m round, from 4 m under the ground at its middle to 6.5 m over it). Its glade side falls
// away three metres below the middle, and the climb goes up that side and round to the south: jump to the low lip
// from the glade, edge along it until the second is in reach, leap to it, edge round the crag on it, leap to the
// third, and from it to the rim; pull up beside the nest. No hold is in reach of the next from where it is taken:
// each must be edged along. The holds are angles round the crag (0: +z, south; 90: +x, east).

import type { ClimbRoute, Ledge } from '../climb.ts';

/** The eyrie crag's middle (props.ts ex2, ez2) and its solid's top over the ground there. */
export const EYRIE = { x: -128.5, z: -198.5, r: 2.7, top: 6.5 } as const;

const deg = (d: number): number => (d * Math.PI) / 180;

/** Every climb, laid on the ground as it is (heightAt: the zone's). */
export function climbRoutes(heightAt: (x: number, z: number) => number): ClimbRoute[] {
  const E = EYRIE;
  const ey = heightAt(E.x, E.z);
  const arc = (id: string, a0: number, a1: number, dy: number, top = false): Ledge => ({ id, kind: 'arc', cx: E.x, cz: E.z, r: E.r, a0: deg(a0), a1: deg(a1), y: ey + dy, top });
  const footA = deg(52);
  const fx = E.x + Math.sin(footA) * 3.9;
  const fz = E.z + Math.cos(footA) * 3.9;
  return [
    {
      id: 'eyrie',
      name: 'The eyrie',
      flag: 'climb:eyrie',
      foot: { x: fx, y: heightAt(fx, fz), z: fz, yaw: footA + Math.PI },
      top: { x: E.x, y: ey + E.top, z: E.z, r: E.r - 0.25 },
      ledges: [
        arc('eyrie-1', 15, 75, 0.2),
        arc('eyrie-2', 95, 155, 2.3),
        arc('eyrie-3', 145, 172, 4.4),
        arc('eyrie-rim', 150, 170, E.top, true),
      ],
    },
  ];
}
