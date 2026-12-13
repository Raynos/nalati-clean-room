// Noticing (V2-BUILD 7.6): one service answers how far any creature has
// noticed any other, from 0 to 1, from distance, cover, wind, noise and
// light. At 1 it has noticed. No three.js: the game and the tests use it.
//
// A creature is noticed by the farthest-reaching of three signs:
//   - sight: its kind's distance in the open by day, less for a low body,
//     a tenth when the grass where it is stands taller than it does, and
//     0.7 of that at night;
//   - scent: its kind's still-air distance times what the one wind gives
//     (1.6 when the wind blows from it to the nose, 0.6 the other way);
//   - noise: what its gait makes, by its speed over the ground.
// Each is scaled by the sense of the one that notices. Inside that reach the
// level climbs to 1 in under half a second; out to half as far again it
// hangs below 1 (ears go there, nothing is sure); once at 1 it holds until
// the other is a quarter beyond the reach, then fades over some seconds.
//
// Readers: the pressure field (only a noticed source presses, 7.4), the
// mare's ears and head, the wolf's showing, the flock's alarm.

export type SignKind = 'man' | 'rider' | 'wolf' | 'sheep' | 'horse' | 'storm';

/** What a kind gives away: starting values (docs/FEEL.md, "The pressure field and noticing"). */
export interface Sign {
  /** seen this far standing in the open by day, m */
  sight: number;
  /** its standing height, m: lower than this it is seen less far, to 0.4 of the distance */
  tall: number;
  /** smelt this far in still air, m */
  scent: number;
  /** heard this far standing still, m, and this much farther for each m/s it moves */
  hush: number;
  noise: number;
}

export const SIGNS: Record<SignKind, Sign> = {
  man: { sight: 60, tall: 1.7, scent: 25, hush: 0, noise: 4 },
  rider: { sight: 90, tall: 2.4, scent: 30, hush: 4, noise: 3.5 },
  wolf: { sight: 45, tall: 1.05, scent: 10, hush: 0, noise: 1.6 },
  sheep: { sight: 60, tall: 0.8, scent: 30, hush: 2, noise: 2 },
  horse: { sight: 90, tall: 1.6, scent: 30, hush: 2, noise: 3.5 },
  storm: { sight: 1e9, tall: 1, scent: 0, hush: 1e9, noise: 0 },
};

/** How sharp the one that notices is: a factor on each sign's distance. */
export interface Senses {
  sight: number;
  scent: number;
  hearing: number;
}

export const SENSES = {
  sheep: { sight: 1, scent: 1, hearing: 1 },
  horse: { sight: 1, scent: 1, hearing: 1.3 },
  wolf: { sight: 1, scent: 1.5, hearing: 1.2 },
} as const satisfies Record<string, Senses>;

/** A body that may be noticed, as it is now. */
export interface Seen {
  kind: SignKind;
  x: number;
  z: number;
  /** ground speed, m/s */
  speed: number;
  /** how high it stands now, m: a lying wolf, a crouched man, a man in the saddle */
  height: number;
}

/** What the service reads of the world. */
export interface NoticeWorld {
  /** how tall the grass stands at a place, m (0 in the open) */
  cover(x: number, z: number): number;
  /** the one wind's factor on a scent's still-air distance, from a place to a nose (core/wind.ts scentFactor) */
  scent(fx: number, fz: number, tx: number, tz: number): number;
  /** 1 by day, 0.7 at night */
  light(): number;
}

/** A hidden body is seen at this share of its open distance. */
export const HIDDEN = 0.1;
/** Sight at night is this share of the day's. */
export const NIGHT = 0.7;
/** The level climbs this fast inside the reach, and falls this fast beyond it, a second. */
const RISE = 2.5;
const FALL = 0.25;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

/** How far off the one at (ox, oz) with these senses notices this body, m. */
export function noticeReach(senses: Senses, ox: number, oz: number, s: Seen, w: NoticeWorld): number {
  const sign = SIGNS[s.kind];
  const hidden = w.cover(s.x, s.z) >= s.height;
  const profile = Math.max(0.4, Math.min(1, s.height / sign.tall));
  const sight = sign.sight * profile * (hidden ? HIDDEN : 1) * w.light() * senses.sight;
  const scent = sign.scent * w.scent(s.x, s.z, ox, oz) * senses.scent;
  const noise = (sign.hush + sign.noise * s.speed) * senses.hearing;
  return Math.max(sight, scent, noise);
}

export class Notice {
  readonly world: NoticeWorld;
  private levels = new Map<number, number>();

  constructor(world: NoticeWorld) {
    this.world = world;
  }

  private key(a: number, b: number): number {
    return a * 65536 + b;
  }

  /** How far `a` has noticed `b`, 0 to 1. */
  level(a: number, b: number): number {
    return this.levels.get(this.key(a, b)) ?? 0;
  }

  /** One step of `a`, at (ox, oz), sensing `b`: the level after it. */
  observe(a: number, senses: Senses, ox: number, oz: number, b: number, s: Seen, dt: number): number {
    const k = this.key(a, b);
    const was = this.levels.get(k) ?? 0;
    const reach = noticeReach(senses, ox, oz, s, this.world);
    const d = Math.hypot(s.x - ox, s.z - oz);
    let to: number;
    if (d <= reach || (was >= 1 && d <= reach * 1.25)) to = 1;
    else to = 0.6 * clamp01((reach * 1.5 - d) / (reach * 0.5));
    const now = to > was ? Math.min(to, was + RISE * dt) : Math.max(to, was - FALL * dt);
    if (now <= 0) this.levels.delete(k);
    else this.levels.set(k, now);
    return now;
  }

  /** `a` is told of `b` by one that has noticed it (the flock's alarm): it has noticed. */
  tell(a: number, b: number): void {
    this.levels.set(this.key(a, b), 1);
  }

  /** Nothing has noticed `b` any more (it is gone). */
  forget(b: number): void {
    for (const k of this.levels.keys()) if (k % 65536 === b) this.levels.delete(k);
  }

  save(): Array<[number, number]> {
    return [...this.levels];
  }

  load(s: Array<[number, number]>): void {
    this.levels = new Map(s);
  }
}
