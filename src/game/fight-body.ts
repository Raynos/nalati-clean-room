// The fighting body's one set of guards, hits and falls (V2-BUILD 7.10, order
// 3.3). The player, the riders, the men in red and the armed dead are V1's one
// human, moved by the one animator (src/actors/animator.ts); what it is handed
// for a guard, a flinch, a stagger and a fall is worked out here, the same for
// all of them, so the same blow plays the same pose for the same time on
// anyone. Pure numbers: no three.js.

import { clamp, damp } from '../core/math.ts';

export const FIGHT_BODY = {
  /** a guard comes up, and goes down, at this rate, 1/s */
  guardRate: 16,
  /** a light hit's flinch lasts this long, s */
  flinchSecs: 0.35,
  /** a stagger eases its hit pose out by this share by its end */
  staggerEase: 0.6,
  /** a blow of this force or more is heavy (V1's line, src/game/ai/common.ts react) */
  heavy: 0.7,
  /** a knock-down lies this long, s; a stagger is at most `staggerMax` */
  downSecs: 1.3,
  staggerMax: 0.5,
  /** a fall goes to the ground at this rate, 1/s; knocked down he lies at this share of a fall */
  fallRate: 6,
  downShare: 0.85,
} as const;

/**
 * The hold of the picture on a blow (order 4.9a; the graphics book 9.7: light 50 ms, heavy 90, kill 80, boss 260,
 * the world at 4% of its speed meanwhile, src/play/game.ts frame). A crit holds 30 ms more; a shot that lands far
 * off holds a breath, so a distant hit still tells.
 */
export const HIT_STOP = { light: 0.05, heavy: 0.09, kill: 0.08, boss: 0.26, crit: 0.03, shot: 0.025 } as const;

/** How long a blow holds the picture, s: by its weight, and more for a crit, a kill and a boss's last. */
export function hitStopFor(o: { heavy?: boolean; crit?: boolean; killed?: boolean; boss?: boolean; shot?: boolean }): number {
  const H = HIT_STOP;
  let s: number = o.shot && !o.heavy ? H.shot : o.heavy ? H.heavy : H.light;
  if (o.crit) s += H.crit;
  if (o.killed) s = Math.max(s, o.boss ? H.boss : H.kill);
  return s;
}

/**
 * The shortest windup any foe but a boss shows before a blow, s (order 4.9a; V2-PLAN "Each kind of enemy shows
 * what it asks for"): long enough to be seen over the grass and answered at any level. Below level 4 the fair
 * first's longer one stands (src/game/ai/common.ts FAIR_WINDUP).
 */
export const TELL_MIN = 0.35;

/** How long a stagger lasts, s, from a blow's force (0..1), and whether it came unseen. V1's own rule. */
export function staggerSecs(force: number, ambush = false): number {
  const B = FIGHT_BODY;
  return Math.min(0.25 + 0.25 * clamp(force, 0, 1) + (ambush ? 0.25 : 0), force >= B.heavy ? B.downSecs : B.staggerMax);
}

/** What the body is doing about a fight this frame. */
export interface Reaction {
  guard: boolean;
  /** what is left of a flinch, 1 just struck .. 0 over */
  flinch: number;
  /** how far through a stagger, 0..1; below 0 none */
  stagger: number;
  /** knocked down */
  down: boolean;
  dead: boolean;
}

/** The animator's guard, hit and fall weights (HumanAnimator's AnimState), stepped by dt. */
export function react(s: { block: number; hit: number; dead: number }, r: Reaction, dt: number): void {
  const B = FIGHT_BODY;
  s.block = damp(s.block, r.guard && !r.dead ? 1 : 0, B.guardRate, dt);
  s.hit = r.dead ? 0 : Math.max(clamp(r.flinch, 0, 1), r.stagger >= 0 ? 1 - clamp(r.stagger, 0, 1) * B.staggerEase : 0);
  s.dead = damp(s.dead, r.dead ? 1 : r.down ? B.downShare : 0, B.fallRate, dt);
}

const R: Reaction = { guard: false, flinch: 0, stagger: -1, down: false, dead: false };

/** The player's: his guard held, the seconds left of his flinch and of his stagger, alive or not. */
export function playerReaction(guard: boolean, flinchT: number, staggerT: number, staggerDur: number, alive: boolean): Reaction {
  R.guard = guard;
  R.flinch = flinchT / FIGHT_BODY.flinchSecs;
  R.stagger = staggerT > 0 && staggerDur > 0 ? 1 - staggerT / staggerDur : -1;
  R.down = false;
  R.dead = !alive;
  return R;
}

/** An enemy person's, from its brain's pose (src/game/ai): how far through it, its flinch left, alive or not. */
export function actorReaction(pose: string, through: number, flinch: number, alive: boolean): Reaction {
  R.guard = pose === 'block';
  R.flinch = flinch;
  R.stagger = pose === 'stagger' ? through : -1;
  R.down = pose === 'down';
  R.dead = !alive || pose === 'dead';
  return R;
}
