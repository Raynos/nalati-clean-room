// Chapter 16, The Sleeper in Gold: its end (order 8.4, V2-PLAN "The last fifteen"). V1's chase loops on the Field
// of Kings and never nears the river. Now the horn you took from the Host is blown in the last ride: the riders you
// helped all summer answer it, as many as your name allows (home.ts hornRiders), and the wild herd freed from the
// mound is on the river flats below the road. The Khan leaves his loop for the South Road, by the ford, where the
// camp stands loaded to leave. If the herd is not across his path when he comes to the ford, he wheels back onto
// the loop and comes for it again; if it is, he is turned, and held at bay in it to be broken at the gallop. Then
// the sun clears the snow range, and the camp unloads: nobody leaves.
//
// Pure: no three.js. The beat is read from mq_khan's step and the flags; the game hands in the rider and the Khan
// each frame (src/play/endgame-job.ts stages it). The riders are placed, not steered: they keep the herd's flanks,
// so the herd holds together; it is the player who drives it onto the road. The herd is the pressure field's.
//
//   chase  the last ride is on (step 3) and the horn not yet blown: press to blow it, mounted
//   ford   he is off the loop for the ford; the herd must be across his path when he comes
//   again  missed: he is back on the loop, and comes for the ford again in `againSecs`
//   bay    turned: held at bay in the herd at the ford, to be broken
//   done   he is broken; the camp unloads (flag camp:stays)

import { KHAN_FORD, khanAtBay, khanToFord, khanWheel } from '../game/ai/bosses.ts';
import type { Actor } from '../game/ai/types.ts';
import { RIDERS } from '../game/data/riders.ts';
import { hornRiders } from '../game/home.ts';
import type { Logic } from '../game/logic.ts';
import type { NoticeWorld } from '../game/notice.ts';
import { ANIMALS, ARCADE, type Animal, Field, type Source } from '../game/pressure.ts';

export const KHAN_QUEST = 'mq_khan';
/** mq_khan's step of the last ride (break him at the gallop as the sun rises). */
export const RIDE_STEP = 3;
export const HORN_ITEM = 'horn_host';

export const SUNRISE_AT = {
  /** where the freed herd stands on the river flats when the horn is blown, west of the road */
  herd: { x: -42, z: 128 },
  /** he is at the ford within this, m: the herd is across his path or not */
  decideR: 16,
  /** a horse of the herd within this of the ford's end of his run is across his path */
  acrossR: 13,
} as const;

export const SUNRISE_TUNE = {
  mares: 10,
  stallions: 4,
  /** this many across his path turn him */
  need: 6,
  /** after a miss he comes for the ford again in this, s */
  againSecs: 16,
  /** the riders keep this far off the herd's middle, m, on its flanks */
  flank: 11,
  /** with you, they close to this far behind it, m */
  behind: 9,
  /** you are with the herd within this of its middle, m */
  withYou: 24,
} as const;

export type SunriseBeat = 'idle' | 'chase' | 'ford' | 'again' | 'bay' | 'done';

export interface SunriseRider { x: number; z: number; mounted: boolean; speed: number }

export interface Horse { id: string; kind: 'mare' | 'stallion'; x: number; z: number; yaw: number; speed: number }
export interface Answer { id: string; name: string; x: number; z: number; yaw: number; speed: number }

/** Who answers the horn: the riders you helped, as many as your name allows; the riders in red among them. */
export function answerers(L: Logic): string[] {
  const n = hornRiders(L);
  const red = L.hasFlag('red:valley') ? ['karabas', 'red_1'] : [];
  const ids = [...red, ...RIDERS.map((r) => r.id)];
  return ids.slice(0, n);
}

export class Sunrise {
  beat: SunriseBeat = 'idle';
  readonly herd: Horse[] = [];
  readonly riders: Answer[] = [];
  /** how many times he came to the ford and was not turned */
  misses = 0;
  /** across his path, now */
  across = 0;
  /** events, for the screen and the sound: 'horn', 'ford', 'miss', 'again', 'turned', 'unload' */
  onEvent: ((e: string) => void) | null = null;
  field: Field;
  private readonly logic: Logic;
  private readonly world: NoticeWorld;
  private animals = new Map<string, Animal>();
  private flankers: Source[] = [];
  private you: Source | null = null;
  private t = 0;
  /** he has been up with the herd: with the assist (ARCADE.on) it goes on to the ford with the riders after that */
  private taken = false;

  constructor(logic: Logic, world: NoticeWorld, seed = 16) {
    this.logic = logic;
    this.world = world;
    this.field = new Field(world, seed);
  }

  /** In the last ride, mounted, with the horn, and not yet blown. */
  canHorn(r: SunriseRider): boolean {
    return this.beat === 'chase' && r.mounted && this.logic.count(HORN_ITEM) > 0;
  }

  /** Blow the horn: the riders come, and he leaves the loop for the ford. */
  horn(khan: Actor | null): void {
    if (this.beat !== 'chase') return;
    this.logic.setFlag('khan:horn');
    this.setHerd();
    this.emit('horn');
    if (khan) this.toFord(khan);
  }

  update(dt: number, r: SunriseRider, khan: Actor | null): void {
    this.sync();
    if (this.beat === 'idle' || this.beat === 'chase' || this.beat === 'done' || !(dt > 0)) return;
    if (!this.herd.length) this.setHerd();
    this.t += dt;
    this.drive(dt, r);
    const F = KHAN_FORD;
    this.across = this.herd.filter((h) => Math.hypot(h.x - F.x, h.z - F.z) <= SUNRISE_AT.acrossR).length;
    if (!khan || !khan.alive) return;
    // a Khan brought back after the turn (a load, a fall) is held at bay where the save says he was turned
    // (and one brought back on his way to the ford, a fall, goes for the ford again)
    if (this.beat === 'bay' && khan.mem.south !== 2) khanAtBay(khan);
    if (this.beat === 'ford' && khan.mem.south !== 1) khanToFord(khan);
    if (this.beat === 'again' && this.t >= SUNRISE_TUNE.againSecs) this.toFord(khan);
    else if (this.beat === 'ford' && Math.hypot(khan.x - F.x, khan.z - F.z) <= SUNRISE_AT.decideR) {
      if (this.across >= SUNRISE_TUNE.need) {
        khanAtBay(khan);
        this.logic.setFlag('khan:turned');
        this.beat = 'bay';
        this.emit('turned');
      } else {
        khanWheel(khan);
        this.misses++;
        this.beat = 'again';
        this.t = 0;
        this.emit('miss');
      }
    }
  }

  counts(): { across: number; need: number; riders: number; misses: number } {
    return { across: this.across, need: SUNRISE_TUNE.need, riders: this.riders.length, misses: this.misses };
  }

  private toFord(khan: Actor): void {
    khanToFord(khan);
    this.beat = 'ford';
    this.t = 0;
    this.emit('ford');
  }

  /** The beat from the save: the ride's step and the flags. */
  private sync(): void {
    const L = this.logic;
    if (this.beat === 'done') return;
    if (L.hasFlag('khan:fallen')) {
      if (this.beat !== 'idle' || L.hasFlag('khan:horn')) {
        if (!L.hasFlag('camp:stays')) {
          L.setFlag('camp:stays');
          this.emit('unload');
        }
      }
      this.beat = 'done';
      return;
    }
    const p = L.progress(KHAN_QUEST);
    const riding = !!p && !p.done && p.step === RIDE_STEP;
    if (!riding) {
      this.beat = 'idle';
      return;
    }
    if (this.beat === 'idle') this.beat = L.hasFlag('khan:horn') ? (L.hasFlag('khan:turned') ? 'bay' : 'again') : 'chase';
  }

  private setHerd(): void {
    if (this.herd.length) return;
    const T = SUNRISE_TUNE, H = SUNRISE_AT.herd, F = this.field;
    // they know the river road: pressed, each leans toward the crossing
    F.way = (a) => {
      const dx = KHAN_FORD.x - a.x, dz = KHAN_FORD.z - a.z, d = Math.hypot(dx, dz);
      return d > 1 ? { x: dx / d, z: dz / d } : null;
    };
    for (let i = 0; i < T.mares + T.stallions; i++) {
      const kind = i < T.mares ? 'mare' : 'stallion';
      const a = F.add(ANIMALS.wild, H.x + F.rand() * 6, H.z + F.rand() * 6, 0, i === 0);
      const h: Horse = { id: kind + i, kind, x: a.x, z: a.z, yaw: a.yaw, speed: 0 };
      this.animals.set(h.id, a);
      this.herd.push(h);
    }
    const names = new Map(RIDERS.map((r) => [r.id, r.name]));
    for (const id of answerers(this.logic)) {
      this.riders.push({ id, name: names.get(id) ?? (id === 'karabas' ? 'Karabas' : 'a rider in red'), x: H.x, z: H.z - 20, yaw: 0, speed: 0 });
      this.flankers.push(F.source('rider', 'rider', H.x, H.z - 20, 2.4));
    }
  }

  private drive(dt: number, r: SunriseRider): void {
    const F = this.field;
    if (!this.you) {
      this.you = F.source('rider', 'rider', r.x, r.z, 2.4);
      this.you.id = -1;
    }
    const you = this.you;
    you.vx = (r.x - you.x) / dt;
    you.vz = (r.z - you.z) / dt;
    you.x = r.x;
    you.z = r.z;
    you.speed = r.speed;
    you.height = r.mounted ? 2.4 : 1.7;
    // the herd's middle and its way to the ford: the riders keep its flanks, either side of that way
    let mx = 0, mz = 0;
    for (const h of this.herd) {
      mx += h.x;
      mz += h.z;
    }
    mx /= this.herd.length;
    mz /= this.herd.length;
    const dx = KHAN_FORD.x - mx, dz = KHAN_FORD.z - mz, d = Math.hypot(dx, dz) || 1;
    const fx = dx / d, fz = dz / d;
    // with you (you are up with the herd) they close behind it in a crescent and drive it with you; without you they
    // only hold its flanks, and it stands. (The assist, 2026-12-15: once he has been up with it, it goes on to the ford
    // with the riders behind it, wherever he rides: a herd moved keeps going.)
    if (Math.hypot(r.x - mx, r.z - mz) <= SUNRISE_TUNE.withYou) this.taken = true;
    const withYou = Math.hypot(r.x - mx, r.z - mz) <= SUNRISE_TUNE.withYou || (ARCADE.on && this.taken);
    const n = this.flankers.length;
    this.flankers.forEach((s, i) => {
      const side = i % 2 ? 1 : -1;
      const rank = Math.floor(i / 2) + 1;
      const a0 = withYou ? (side * rank * Math.PI * 0.7) / (Math.ceil(n / 2) + 1) : side * (Math.PI / 2);
      const R = withYou ? SUNRISE_TUNE.behind : SUNRISE_TUNE.flank;
      // a0 from straight behind the herd (0) round to its side (pi / 2)
      const bx = -fx * Math.cos(a0) + fz * Math.sin(a0);
      const bz = -fz * Math.cos(a0) - fx * Math.sin(a0);
      const tx = mx + bx * R;
      const tz = mz + bz * R;
      const ex = tx - s.x, ez = tz - s.z, e = Math.hypot(ex, ez);
      const v = Math.min(e / dt, 9);
      const k = e > 0.01 ? (v * dt) / e : 0;
      s.vx = (ex * k) / dt;
      s.vz = (ez * k) / dt;
      s.x += ex * k;
      s.z += ez * k;
      s.speed = v;
      const a = this.riders[i];
      Object.assign(a, { x: s.x, z: s.z, speed: v, yaw: v > 0.2 ? Math.atan2(s.vx, s.vz) : a.yaw });
    });
    // a herd with riders all round it goes where it is taken: across the road at the ford, spread over it
    this.herd.forEach((h, i) => {
      const a = this.animals.get(h.id)!;
      if (!withYou) a.to = null;
      else if (!a.to) a.to = { x: KHAN_FORD.x + ((i % 5) - 2) * 3, z: KHAN_FORD.z + (Math.floor(i / 5) - 1) * 3, r: 2 };
    });
    F.step(dt);
    for (const h of this.herd) {
      const a = this.animals.get(h.id)!;
      h.speed = Math.hypot(a.x - h.x, a.z - h.z) / dt;
      Object.assign(h, { x: a.x, z: a.z, yaw: a.yaw });
    }
  }

  private emit(e: string): void {
    this.onEvent?.(e);
  }
}
