// The stolen mares, rough (order 3.6; V2-BUILD 10, chapter 7 "Riders in Red"; "Twelve mares"). Its beats on V1's
// ground with V1's bodies, from the horn to the mares' return. No three.js and no page: the game hands in the rider
// and what he does (cut, search), and Karabas's strength, and draws `mares` and `raiders` with V1's horse; the tests
// play it under node.
//
//   1 the horn      at night, once chapter 6 is done: twelve named mares are gone east, Marat's old mare among them.
//                   Nine are driven by three raiders; three are led ahead and tied at the red camp.
//   2 the chase     east along the valley floor: up with the drive (within MARES_TUNE.catchR of it).
//   3 the drive     the nine are in the pressure field (game/pressure.ts) with the raiders as riders behind them. A
//                   mare who breaks back past the raiders, or out of their reach, is turned: the camp's riders take
//                   her home. Six or more turned before the drive reaches the Kings Road (MARES_AT.road) passes; the
//                   raiders keep the rest, who are tied with the three. Fewer, and the drive starts again (rule 6).
//   4 the red camp  follow the raiders: within MARES_AT.campR of their camp. The tied stand on the picket line.
//   5 the picket    on foot: the wolves that trailed the drive (spawn group mares_wolves) and every tied mare cut
//                   loose (cut, on foot, within MARES_TUNE.cutR of her).
//   6 Karabas       mounted (spawn group mares_karabas; a raider is a rider, and riders against riders is the act's
//                   theme): he rides at you from his camp, met in the saddle. At half his strength he wheels his
//                   horse away and is gone.
//   7 his tent      searched on foot: gold that came out of a grave.
//   8 home          the loose mares follow a rider in the saddle; all of them in at the corral, all twelve are home.
//
// Each beat is a step of the quest ch7_mares (data/quests-chapters.ts) and is finished by its flag (`mares:<beat>`).
// The beat is read from the quest's step, so a save resumes the beat from its start.

import { MARES_QUEST } from '../game/data/quests-chapters.ts';
import type { Logic } from '../game/logic.ts';
import type { NoticeWorld } from '../game/notice.ts';
import { ANIMALS, ARCADE, type Animal, Field, type Source } from '../game/pressure.ts';

/** The twelve, by name. `tied`: led ahead to the red camp, not driven. Ak Bie is Marat's old mare. */
export const MARES: ReadonlyArray<{ id: string; name: string; tied: boolean }> = [
  { id: 'ak_bie', name: 'Ak Bie', tied: true },
  { id: 'kara_kiik', name: 'Kara Kiik', tied: true },
  { id: 'sur_tobel', name: 'Sur Tobel', tied: true },
  { id: 'zhiren', name: 'Zhiren', tied: false },
  { id: 'kula', name: 'Kula', tied: false },
  { id: 'boz_zhal', name: 'Boz Zhal', tied: false },
  { id: 'ala_bas', name: 'Ala Bas', tied: false },
  { id: 'kong_ir', name: 'Kongir', tied: false },
  { id: 'tory', name: 'Tory', tied: false },
  { id: 'shabdar', name: 'Shabdar', tied: false },
  { id: 'kok_ala', name: 'Kok Ala', tied: false },
  { id: 'saur', name: 'Saur', tied: false },
];

/** Where it happens: the camp's corral, the drive's way east along the floor, the Kings Road, the red camp. */
export const MARES_AT = {
  corral: { x: 70, z: 108 },
  /** the drive is here when the horn goes, and the raiders take it along these points */
  start: { x: 112, z: 56 },
  way: [{ x: 112, z: 56 }, { x: 132, z: 24 }, { x: 156, z: 4 }, { x: 184, z: -4 }],
  /** the Kings Road: a drive whose middle is past this x is gone to the red camp */
  road: 168,
  camp: { x: 180, z: -12 },
  campR: 22,
  /** the picket line, among the tents and rock, where a horse cannot go */
  picket: { x: 190, z: -20, gap: 1.8 },
  tent: { x: 176, z: -6 },
  homeR: 16,
};

export const MARES_TUNE = {
  raiders: 3,
  /** the raiders' trot, m/s, and how far behind the drive's middle they ride, and how far apart */
  pace: 2.6,
  behind: 10,
  spread: 8,
  /** the rider is up with the drive within this of its middle, m */
  catchR: 45,
  /** a driven mare this far behind the raiders' line, or this far from every raider, is turned */
  clearOf: 14,
  loose: 34,
  pass: 6,
  /**
   * on foot, a mare is cut loose and the tent is searched within these, m. A mare is 2.4 m long, her head at the rope
   * 1.4 m from her middle: a rider a step back from the rope reaches her (Gate 4, Codex act2-foot: at 2.2 a rider by
   * the rope found no Cut)
   */
  cutR: 2.8,
  tentR: 2.6,
  /** a loose mare follows a rider in the saddle within this, keeping this gap, up to this pace (m/s) */
  followR: 16,
  followGap: 3,
  followMax: 8,
  /** loose mares keep this far apart, m (a horse's length): following one rider they would close on one spot */
  apart: 2.4,
  /** Karabas goes at this share of his strength */
  half: 0.5,
  /**
   * The assist (ARCADE.on; Jake's play, 2026-12-15: the riding quests are to be arcade): a driven mare this near the
   * player's rider, at any pace and from any side, is turned at once and stays turned, and however fast he comes a mare
   * feels him only at her own distance and never scatters from him; the raiders drive at `arcadePace` from
   * `arcadeBehind` m back, so the drive goes at a walk; six turned passes at once, whatever is still driven; and at
   * the Kings Road with too few turned the raiders sit their horses while he is up with them (within `catchR`): only a
   * drive he has left goes on to start again. A turned mare canters home to the corral at `homePace`.
   */
  turnR: 8,
  arcadePace: 1.9,
  arcadeBehind: 12.5,
  homePace: 6,
};

export type MareState = 'driven' | 'turned' | 'kept' | 'tied' | 'loose' | 'home';
export interface MareNow { id: string; name: string; x: number; z: number; yaw: number; speed: number; state: MareState }
export interface RaiderNow { x: number; z: number; yaw: number; speed: number }
export type MaresBeat = 'idle' | 'night' | 'chase' | 'drive' | 'follow' | 'picket' | 'karabas' | 'tent' | 'home' | 'done';
/** The beat of each step of the chapter: the first waits for the dark (order 6.5: it begins as chapter 6 ends). */
const BEATS: MaresBeat[] = ['night', 'chase', 'drive', 'follow', 'picket', 'karabas', 'tent', 'home'];

export interface MaresRider { x: number; z: number; speed: number; mounted: boolean }
export interface MaresInput {
  /** the rider pressed to act (interact): cut a mare loose, search the tent */
  act?: boolean;
  /** Karabas's strength, 0..1 (null: not up) */
  karabas?: number | null;
}

const dist = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);

export class Mares {
  readonly mares: MareNow[] = MARES.map((m) => ({ id: m.id, name: m.name, x: 0, z: 0, yaw: 0, speed: 0, state: m.tied ? 'tied' : 'driven' }));
  readonly raiders: RaiderNow[] = [];
  beat: MaresBeat = 'idle';
  /** the drive: tries begun, and mares turned in this one */
  tries = 0;
  turned = 0;
  /** how many of the nine the raiders kept, to be tied with the three */
  kept = 0;
  /** Karabas has whistled up his horse and is gone */
  karabasGone = false;
  /** the beat's own events, for the screen and the sound: 'horn', 'caught', 'turned:<id>', 'again', 'kept', ... */
  onEvent: ((e: string) => void) | null = null;
  field: Field;
  private readonly logic: Logic;
  private readonly world: NoticeWorld;
  private readonly seed: number;
  private animals = new Map<string, Animal>();
  private sources: Source[] = [];
  private step = -1;
  /** the raiders sit their horses at the Kings Road while the rider is up with them and too few are turned (MARES_TUNE.turnR) */
  private held = false;

  constructor(logic: Logic, world: NoticeWorld, seed = 7) {
    this.logic = logic;
    this.world = world;
    this.seed = seed;
    this.field = new Field(world, seed);
  }

  /** The horn: at night, once chapter 6 is done and the chapter is not, the mares are gone. True if it sounded. */
  horn(night: boolean): boolean {
    this.sync();
    if (!night) return false;
    // the chapter is taken up as chapter 6 ends (it is a link of the chain), and waits on its first step for the dark
    if (this.logic.questState(MARES_QUEST) === 'available' && !this.logic.accept(MARES_QUEST)) return false;
    const p = this.logic.progress(MARES_QUEST);
    if (!p || p.done || p.step !== 0) return false;
    this.logic.setFlag('mares:horn');
    this.onEvent?.('horn');
    this.sync();
    return true;
  }

  /** Step the chapter. */
  update(dt: number, r: MaresRider, input: MaresInput = {}): void {
    this.sync();
    if (this.beat === 'idle' || this.beat === 'night' || this.beat === 'done' || !(dt > 0)) return;
    switch (this.beat) {
      case 'chase':
        this.drive(dt);
        if (dist(r, this.middle()) < MARES_TUNE.catchR) this.done('caught');
        break;
      case 'drive':
        this.drive(dt, r);
        break;
      case 'follow':
        if (dist(r, MARES_AT.camp) < MARES_AT.campR) this.done('camp');
        break;
      case 'picket':
        if (input.act && !r.mounted) {
          const m = this.nearestTied(r, MARES_TUNE.cutR);
          if (m) {
            m.state = 'loose';
            this.onEvent?.('cut:' + m.id);
          }
        }
        if (this.mares.every((q) => q.state !== 'tied')) this.done('loose');
        break;
      case 'karabas':
        if (input.karabas !== null && input.karabas !== undefined && input.karabas <= MARES_TUNE.half) {
          this.karabasGone = true;
          this.done('karabas');
        }
        break;
      case 'tent':
        if (input.act && !r.mounted && dist(r, MARES_AT.tent) < MARES_TUNE.tentR) this.done('plaque');
        break;
      case 'home':
        this.follow(dt, r);
        if (this.mares.every((m) => m.state !== 'loose' || dist(m, MARES_AT.corral) < MARES_AT.homeR)) {
          for (const m of this.mares) m.state = 'home';
          this.done('home');
        }
        break;
    }
  }

  /** What acting here would do now, or null: on foot, cut a tied mare loose, or search the tent. */
  actHere(r: MaresRider): string | null {
    if (r.mounted) return null;
    if (this.beat === 'picket' && this.nearestTied(r, MARES_TUNE.cutR)) return 'Cut her loose';
    if (this.beat === 'tent' && dist(r, MARES_AT.tent) < MARES_TUNE.tentR) return 'Search the tent';
    return null;
  }

  /** The tied mare nearest the rider within `reach` m, or null. */
  private nearestTied(r: { x: number; z: number }, reach = Infinity): MareNow | null {
    let best: MareNow | null = null;
    let bd = reach;
    for (const q of this.mares) {
      if (q.state !== 'tied') continue;
      const d = dist(q, r);
      if (d < bd) {
        bd = d;
        best = q;
      }
    }
    return best;
  }

  /**
   * The picket's tracker (Gate 4, Codex act2-foot: the wolves down, "Every mare cut loose" stayed open, the mark on
   * the wolves' ground, and nothing said where to stand): at the picket with its wolves down, the line counts the
   * mares cut loose and says where to cut, and the mark is on the nearest still tied. Null in any other beat.
   */
  picketGuide(at: { x: number; z: number }, wolvesDown: boolean): { line: { text: string; have: number; need: number; done: boolean }; goal: { x: number; z: number } } | null {
    if (this.beat !== 'picket' || !wolvesDown) return null;
    const m = this.nearestTied(at);
    if (!m) return null;
    const tied = this.mares.filter((q) => q.state === 'tied' || q.state === 'loose');
    const have = tied.filter((q) => q.state === 'loose').length;
    return { line: { text: 'Cut every mare loose: on foot at her head by the rope', have, need: tied.length, done: false }, goal: { x: m.x, z: m.z } };
  }

  /** The drive's middle: the driven mares' (or, with none left, where the drive was going). */
  middle(): { x: number; z: number } {
    let x = 0, z = 0, n = 0;
    for (const m of this.mares) if (m.state === 'driven') {
      x += m.x;
      z += m.z;
      n++;
    }
    return n ? { x: x / n, z: z / n } : MARES_AT.way[MARES_AT.way.length - 1];
  }

  // ---------------------------------------------------------------- the beats

  /** The beat from the quest's step; a new step sets its world up from the start. */
  private sync(): void {
    const p = this.logic.progress(MARES_QUEST);
    const step = p && !p.done ? p.step : this.logic.questState(MARES_QUEST) === 'done' ? 99 : -1;
    if (step === this.step) return;
    this.step = step;
    this.beat = step === 99 ? 'done' : step < 0 ? 'idle' : BEATS[step];
    if (this.beat === 'chase') this.setDrive();
    else if (this.beat === 'drive' && !this.animals.size) this.setDrive();
    else if (this.beat === 'follow' || this.beat === 'picket') this.tie();
    else if (this.beat === 'karabas' || this.beat === 'tent' || this.beat === 'home') this.tie(true);
    else if (this.beat === 'done') for (const m of this.mares) m.state = 'home';
  }

  private done(what: string): void {
    this.logic.setFlag('mares:' + what);
    this.onEvent?.(what);
    this.sync();
  }

  /** The nine in the field where the drive starts, the raiders behind them; the three gone ahead to be tied. */
  private setDrive(): void {
    this.field = new Field(this.world, this.seed + this.tries);
    this.animals.clear();
    this.sources = [];
    this.raiders.length = 0;
    this.turned = 0;
    this.held = false;
    this.tries++;
    const S = MARES_AT.start, east = Math.atan2(MARES_AT.way[1].x - S.x, MARES_AT.way[1].z - S.z);
    let k = 0;
    for (const m of this.mares) {
      const def = MARES.find((d) => d.id === m.id)!;
      if (def.tied) {
        m.state = 'tied';
        continue;
      }
      m.state = 'driven';
      const a = this.field.add(ANIMALS.mare, S.x + ((k % 3) - 1) * 3.2 + this.field.rand(), S.z + (Math.floor(k / 3) - 1) * 3.2 + this.field.rand(), east, k === 4);
      this.animals.set(m.id, a);
      Object.assign(m, { x: a.x, z: a.z, yaw: a.yaw, speed: 0 });
      k++;
    }
    for (let i = 0; i < MARES_TUNE.raiders; i++) {
      const s = this.field.source('rider', 'rider', S.x, S.z, 2.4);
      this.sources.push(s);
      this.raiders.push({ x: S.x, z: S.z, yaw: east, speed: 0 });
    }
    this.placeRaiders(0);
  }

  /** The way the drive is going from where its middle is: toward the next point of the way. */
  private heading(mid: { x: number; z: number }): number {
    const W = MARES_AT.way;
    let i = 1;
    while (i < W.length - 1 && mid.x > W[i].x - 4) i++;
    return Math.atan2(W[i].x - mid.x, W[i].z - mid.z);
  }

  /** The raiders ride behind the drive's middle, spread across its way, at their trot. */
  private placeRaiders(dt: number): void {
    const mid = this.middle(), h = this.heading(mid);
    const fx = Math.sin(h), fz = Math.cos(h);
    this.sources.forEach((s, i) => {
      const side = (i - (this.sources.length - 1) / 2) * MARES_TUNE.spread;
      const behind = ARCADE.on ? MARES_TUNE.arcadeBehind : MARES_TUNE.behind;
      const tx = mid.x - fx * behind + fz * side, tz = mid.z - fz * behind - fx * side;
      const r = this.raiders[i];
      if (!(dt > 0)) {
        s.x = r.x = tx;
        s.z = r.z = tz;
        return;
      }
      const d = Math.hypot(tx - s.x, tz - s.z);
      const pace = ARCADE.on ? MARES_TUNE.arcadePace : MARES_TUNE.pace;
      const sp = this.held ? 0 : Math.min(d / dt, pace * (d > 6 ? 2.2 : 1));
      s.vx = d > 1e-6 ? ((tx - s.x) / d) * sp : 0;
      s.vz = d > 1e-6 ? ((tz - s.z) / d) * sp : 0;
      s.x += s.vx * dt;
      s.z += s.vz * dt;
      s.speed = sp;
      Object.assign(r, { x: s.x, z: s.z, yaw: Math.atan2(s.vx, s.vz), speed: sp });
    });
  }

  /** The drive: the field steps the nine; the raiders keep behind them; the turned go home, the rest are kept. */
  private drive(dt: number, r?: MaresRider): void {
    let you = this.field.sources.find((s) => s.id === -1);
    if (r && !you) {
      you = this.field.source('rider', 'rider', r.x, r.z, r.mounted ? 2.4 : 1.7);
      you.id = -1;
    }
    if (r && you) {
      // (the assist: however fast he comes, a mare feels him only at her own distance and never scatters from him, so
      // that he can come up to her and turn her; to the field he is a rider standing where he is)
      const still = ARCADE.on;
      you.vx = still ? 0 : (r.x - you.x) / dt;
      you.vz = still ? 0 : (r.z - you.z) / dt;
      you.x = r.x;
      you.z = r.z;
      you.speed = r.speed;
      you.height = r.mounted ? 2.4 : 1.7;
    }
    this.placeRaiders(dt);
    this.field.step(dt);
    const mid = this.middle(), h = this.heading(mid), fx = Math.sin(h), fz = Math.cos(h);
    const line = this.sources.reduce((s, q) => s + (q.x * fx + q.z * fz), 0) / this.sources.length;
    const C = MARES_AT.corral;
    for (const m of this.mares) {
      const a = this.animals.get(m.id);
      if (a && m.state === 'turned' && ARCADE.on) {
        // (the assist: a turned mare canters home to the corral, where the camp's riders take her in)
        const d = dist(m, C), step = Math.min(Math.max(0, d - MARES_AT.homeR), MARES_TUNE.homePace * dt);
        if (step > 0) {
          m.x += ((C.x - m.x) / d) * step;
          m.z += ((C.z - m.z) / d) * step;
          m.yaw = Math.atan2(C.x - m.x, C.z - m.z);
        }
        m.speed = step / dt;
      }
      if (!a || m.state !== 'driven') continue;
      Object.assign(m, { x: a.x, z: a.z, yaw: a.yaw, speed: a.speed });
      if (this.beat !== 'drive') continue;
      const back = line - (a.x * fx + a.z * fz);
      const near = Math.min(...this.sources.map((s) => dist(s, a)));
      // (the assist: one the rider comes near is turned, at any pace and from any side)
      const cut = ARCADE.on && !!r && dist(r, a) < MARES_TUNE.turnR;
      if (back > MARES_TUNE.clearOf || near > MARES_TUNE.loose || cut) {
        // the camp's riders take her home
        m.state = 'turned';
        a.out = true;
        this.turned++;
        this.onEvent?.('turned:' + m.id);
      }
    }
    if (this.beat !== 'drive') return;
    const left = this.mares.filter((m) => m.state === 'driven');
    const atRoad = mid.x >= MARES_AT.road;
    // (the assist: enough turned passes at once, and the raiders keep what is still driven)
    if (this.turned >= MARES_TUNE.pass && (ARCADE.on || left.length === 0 || atRoad)) {
      for (const m of left) m.state = 'kept';
      this.kept = left.length;
      if (left.length) this.onEvent?.('kept');
      this.done('turned');
    } else if (atRoad && left.length && ARCADE.on && !!r && dist(r, mid) < MARES_TUNE.catchR) {
      // (the assist: at the Kings Road with too few turned, the raiders sit their horses while he is up with them)
      this.held = true;
    } else if (atRoad || left.length === 0) {
      // not enough turned before the Kings Road: the drive starts again (and the turned are driven again with it)
      this.onEvent?.('again');
      this.setDrive();
    } else this.held = false;
  }

  /**
   * After the drive: the turned are home at the corral; every other mare stands on the picket line, tied (`loose`:
   * cut loose already, for the beats after the picket; one loose already keeps where she is).
   */
  private tie(loose = false): void {
    const P = MARES_AT.picket, C = MARES_AT.corral;
    let k = 0, h = 0;
    for (const m of this.mares) {
      if (m.state === 'turned' || m.state === 'home') {
        Object.assign(m, { x: C.x - 6 + (h % 4) * 2.5, z: C.z + 6 + Math.floor(h / 4) * 2.5, yaw: 0, speed: 0 });
        h++;
        continue;
      }
      if (!(loose && m.state === 'loose')) Object.assign(m, { x: P.x + (k - 2) * P.gap, z: P.z, yaw: 0, speed: 0 });
      m.state = loose ? 'loose' : 'tied';
      k++;
    }
    this.raiders.length = 0;
  }

  /** Home: a loose mare follows a rider in the saddle who comes near, as the storm call's foals do. */
  private follow(dt: number, r: MaresRider): void {
    const T = MARES_TUNE;
    for (const m of this.mares) {
      if (m.state !== 'loose') continue;
      const d = dist(m, r);
      if (r.mounted && d < T.followR && d > T.followGap) {
        const step = Math.min(d - T.followGap, Math.min(T.followMax, Math.max(2, r.speed + 1)) * dt);
        m.x += ((r.x - m.x) / d) * step;
        m.z += ((r.z - m.z) / d) * step;
        m.yaw = Math.atan2(r.x - m.x, r.z - m.z);
        m.speed = step / dt;
      } else m.speed = 0;
    }
    // a horse's length apart, each pair pushed off evenly
    const loose = this.mares.filter((m) => m.state === 'loose');
    for (let i = 0; i < loose.length; i++) {
      for (let j = i + 1; j < loose.length; j++) {
        const a = loose[i], b = loose[j];
        const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
        if (d >= T.apart) continue;
        const ux = d > 1e-4 ? dx / d : Math.cos(i + j * 2.4), uz = d > 1e-4 ? dz / d : Math.sin(i + j * 2.4);
        const push = (T.apart - d) / 2;
        a.x -= ux * push;
        a.z -= uz * push;
        b.x += ux * push;
        b.z += uz * push;
      }
    }
  }
}
