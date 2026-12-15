// The pressure field (V2-BUILD 7.4): one field over sheep and horses alike.
// Riders, wolves and the storm are sources. No three.js: the game and the
// tests use it.
//
//  - Only a noticed source presses (notice.ts, 7.6). An animal that has not
//    noticed a source feels nothing from it.
//  - Each kind has a distance at which a noticed rider starts to move it:
//    sheep 9 m, a mare with a foal 14 m, a wild horse 30 m. It grows by an
//    eighth for each metre a second the source is coming on at. A wolf
//    reaches two and a half times as far, the storm four times. Several
//    sources add as pushes, each away from its source.
//  - The shoulder decides the way: a source behind the shoulder sends the
//    animal forward, a source ahead of it turns the animal away.
//  - Flocking: within 6 m of neighbours, no closer than 1.2 m, leaning toward
//    their heading; the lead animal counts double. An animal with no
//    neighbour within 12 m is out of touch: she stands where she is until
//    she is brought back.
//  - Panic: a source closing faster than 7 m/s inside half the distance
//    scatters them for five seconds, each her own way. They settle three
//    seconds after the pressure falls.
//  - The first of a flock to notice a wolf inside his reach breaks from it
//    (she, and one beside her at most); her alarm tells the rest, who have
//    then noticed him without the fright.
//  - A way they know (Field.way: a drove way they are taken along every
//    evening): a pressed animal on it leans along it, beside what the
//    sources turn her. None is set in 7.4's four tests.
//  - A foal keeps at her mother's side: past two metres from her she makes
//    for her, as fast as her mother goes and faster the farther she is, and
//    in a panic she runs to her mother, not away on her own.
//  - A mare kept with a flock (Animal.herd) keeps by it the same way: past
//    a few metres from its middle she makes for it, so she goes where it is
//    driven, though a rider reaches her from farther off than a ewe. She
//    has it in sight from farther than a ewe has her neighbours, and when a
//    fright has scattered them she comes back to it of herself.
//  - A gate is a line with a width and a facing. An animal is counted once,
//    by its id, when it crosses the line the right way, and uncounted if it
//    crosses back. Each counted animal is marked calm or panicked as it
//    crossed.
//
// The tuned values are in docs/FEEL.md ("The pressure field and noticing").

import { Notice, SENSES, type NoticeWorld, type Seen, type Senses, type SignKind } from './notice.ts';

export interface AnimalKind {
  name: string;
  /** the distance at which a noticed rider starts to move it, m */
  reach: number;
  /** walk, trot, run, m/s */
  speeds: [number, number, number];
  /** how fast it turns, rad/s */
  turn: number;
  senses: Senses;
}

export const ANIMALS = {
  sheep: { name: 'sheep', reach: 9, speeds: [0.9, 2.4, 6.0], turn: 2.6, senses: SENSES.sheep },
  mare: { name: 'mare with a foal', reach: 14, speeds: [1.9, 4.4, 8.6], turn: 2.0, senses: SENSES.horse },
  wild: { name: 'wild horse', reach: 30, speeds: [1.9, 4.4, 14.8], turn: 2.0, senses: SENSES.horse },
} as const satisfies Record<string, AnimalKind>;

export type SourceKind = 'rider' | 'wolf' | 'storm';
/** How far each kind of source reaches, as a factor on the animal's distance. */
export const REACH: Record<SourceKind, number> = { rider: 1, wolf: 2.5, storm: 4 };

export const FIELD = {
  /** the distance grows by this for each m/s the source is coming on at (an eighth) */
  grow: 1 / 8,
  /** flocking: no closer than `near`, within `far`, out of touch beyond `sense`, m */
  near: 1.2,
  far: 6,
  sense: 12,
  /** panic: a source closing faster than this, m/s, inside this share of the distance, for this long, s */
  panicClosing: 7,
  panicInside: 0.5,
  panicSecs: 5,
  /** settled this long after the pressure falls, s */
  settle: 3,
  /** a source within this of dead behind her turns her not at all, rad; from there to her shoulder it turns her more */
  behind: 0.5,
  /** she goes as her neighbours go when they go faster than `flowAt`, m/s, at this share of their speed */
  flowAt: 0.7,
  flow: 0.8,
  /** how much she leans to the way a source that is coming on is going */
  lead: 0.9,
  /** she turns at her full rate for a pull of this size or more, and slower for less */
  firm: 0.3,
  /** a push under this moves nothing */
  edge: 0.05,
  /** a push of this much is a trot; of 1, most of a run */
  trotAt: 0.5,
  /** one beside the first to break goes with her if she is within this of her distance to him, m */
  pair: 0.5,
  /** her alarm is heard this far, m */
  alarm: 40,
  /** how much a pressed animal leans along a way she knows (Field.way), beside what the sources turn her */
  way: 0.8,
  /** a foal makes for her mother past this distance from her, m */
  foal: 2,
  /** a mare kept with a flock makes for its middle past this distance from it, m, and keeps it in sight this far */
  herd: 4,
  herdSense: 45,
} as const;

/**
 * The assist (Jake's play, 2026-12-15: herding "needs to feel way easier, stickier, and arcadey"). The field above
 * is stock handled as stock is: a rider must be noticed, must keep behind the shoulder, must not come on fast, and a
 * ewe out of touch stands where she is. With the assist on, as it is in the game, a rider herds by being near:
 *
 *  - he (the player's rider alone: Source.assist) reaches farther, and an animal inside his reach has noticed him;
 *  - he never scatters them, however fast he comes (a wolf and the storm still do, for a shorter time);
 *  - an animal he presses turns straight away from him, wherever her shoulder is;
 *  - she takes the way she knows far more surely, and keeps to it for some seconds after he has dropped back;
 *  - a flock holds together from farther off, and one that has strayed or bolted comes back to it of herself;
 *  - before a gate, a moved animal makes for its middle and goes through.
 *
 * The first three are the player's rider's alone (Source.assist); the last three are the flock's, in a drive that is
 * the player's to bring to a gate (Field.assist). `on` false is the field alone, whatever a job has set.
 */
export const ARCADE = {
  on: true,
  /** a rider's reach, as a factor on the animal's distance */
  reach: 1.8,
  /** she leans along the way she knows this much (FIELD.way without the assist) */
  way: 2.6,
  /** and keeps to it, at a trot that dies away, this long after she was last pressed, s */
  carry: 5,
  /** flocking: leaning to neighbours' heading within this, m; the flock is felt (and made for) from this far, m */
  far: 9,
  sense: 90,
  /** how hard she makes for the flock's middle (0.7 without the assist), and past this far from it she runs, m */
  coh: 1.4,
  runHome: 14,
  /** a fright lasts this long, s (FIELD.panicSecs without the assist) */
  panicSecs: 2,
  /** a gate's mouth: within this far before it, m, widening by `spread` m each metre out, a moved animal goes for it */
  funnel: 18,
  spread: 0.8,
};

export interface Source extends Seen {
  id: number;
  source: SourceKind;
  /** its velocity over the ground, m/s */
  vx: number;
  vz: number;
  active: boolean;
  /** the player's own rider: the assist (ARCADE) is his alone. Raiders, the Host and the camp's riders herd by the field's own rules. */
  assist?: boolean;
}

export interface Animal {
  id: number;
  kind: AnimalKind;
  x: number;
  z: number;
  yaw: number;
  /** ground speed along the heading, m/s */
  speed: number;
  /** the lead animal counts double to the others */
  lead: boolean;
  /** seconds of scatter left, and the source she scatters from */
  panic: number;
  from: number;
  /** her own way when she scatters, rad off the line away from it */
  bias: number;
  /** she has panicked and has not settled since */
  upset: boolean;
  /** seconds since she was last pressed */
  eased: number;
  /** seconds since the player's rider last pressed her (Source.assist): the assist's carry and its gate are his push's alone */
  driven: number;
  /** the push on her this step: its size and its way */
  pressed: number;
  px: number;
  pz: number;
  /** the way the sources turn her, and how hard */
  tx: number;
  tz: number;
  /** 0 head down .. 1 head up, and the source she looks at (-1: none) */
  alert: number;
  look: number;
  /** no neighbour within touch */
  alone: boolean;
  /** grazing: seconds to her next few steps, their heading, and how long they last */
  wait: number;
  goal: number;
  stepT: number;
  /** a place she makes for and will not be pressed from (the pen, once she is through the gate); within r of it she grazes */
  to: { x: number; z: number; r: number } | null;
  /** out of the field: nothing presses her, she does not move and is no one's neighbour */
  out: boolean;
  /** a foal: her mother's id. She keeps at her mother's side, and goes when and as fast as her mother goes. */
  follow?: number;
  /** a mare kept with a flock: she keeps by its middle, and goes where it goes */
  herd?: boolean;
}

export interface GateDef {
  x: number;
  z: number;
  width: number;
  /** the way through, a unit */
  fx: number;
  fz: number;
}

export interface Gate extends GateDef {
  /** who is through, by id, and how each crossed */
  through: Map<number, 'calm' | 'panicked'>;
  /** which side of the line each was on last step */
  side: Map<number, number>;
}

export interface FieldEvent {
  t: number;
  type: 'through' | 'back' | 'broke' | 'panic';
  id: number;
  /** the source (broke, panic) or the gate's index (through, back) */
  by: number;
  state?: 'calm' | 'panicked';
}

const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
const ease = (v: number, to: number, rate: number, dt: number): number => v + (to - v) * Math.min(1, rate * dt);

/** A grazing animal has her head down: she sees half as far. */
const headDown = (s: Senses): Senses => ({ sight: s.sight * 0.5, scent: s.scent, hearing: s.hearing });

export class Field {
  readonly animals: Animal[] = [];
  readonly sources: Source[] = [];
  readonly gates: Gate[] = [];
  readonly notice: Notice;
  readonly events: FieldEvent[] = [];
  time = 0;
  /**
   * Moves an animal by (dx, dz) over the ground: the game puts her body on the solid world here (her capsule, her
   * step, the water she will not enter). Without it she goes where she means to.
   */
  move: (a: Animal, dx: number, dz: number) => void = (a, dx, dz) => {
    a.x += dx;
    a.z += dz;
  };
  /**
   * A way the animals know (a drove way they are taken along every evening): the unit direction along it from where
   * she stands, or null where she is off it. A pressed animal leans along it; an unpressed one does not take it.
   */
  way: ((a: Animal) => { x: number; z: number } | null) | null = null;
  /**
   * The assist's part that is the flock's and not the rider's (ARCADE: the flock holds from farther off, a stray comes
   * back, the way is kept to, a gate is gone through, a fright is short). On in a drive the player brings to a gate;
   * off where the animals are another's to drive and the player's to turn (the stolen mares, the Host's herd).
   */
  assist = false;
  /** the sources the flock has raised the alarm for */
  private alarm = new Set<number>();
  private seed: number;
  private nextId = 1;
  private down = new Map<AnimalKind, Senses>();

  constructor(world: NoticeWorld, seed = 1) {
    this.notice = new Notice(world);
    this.seed = seed | 0;
  }

  /** The field's own dice (mulberry32): the same seed, the same field. */
  rand(): number {
    let t = (this.seed = (this.seed + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  add(kind: AnimalKind, x: number, z: number, yaw = 0, lead = false): Animal {
    const a: Animal = {
      id: this.nextId++, kind, x, z, yaw, speed: 0, lead, panic: 0, from: -1, bias: 0, upset: false, eased: 99, driven: 99, pressed: 0, px: 0, pz: 0, tx: 0, tz: 0,
      alert: 0, look: -1, alone: false, wait: 1 + this.rand() * 4, goal: yaw, stepT: 0, to: null, out: false,
    };
    this.animals.push(a);
    return a;
  }

  /** A source: a rider (a man on foot is one), a wolf, the storm. `kind` is what it is to the eye, the nose and the ear. */
  source(source: SourceKind, kind: SignKind, x: number, z: number, height: number): Source {
    const s: Source = { id: this.nextId++, source, kind, x, z, speed: 0, height, vx: 0, vz: 0, active: true };
    this.sources.push(s);
    return s;
  }

  gate(def: GateDef): Gate {
    const g: Gate = { ...def, through: new Map(), side: new Map() };
    this.gates.push(g);
    return g;
  }

  /** How far this source reaches this animal now, m. */
  reach(a: Animal, s: Source): number {
    const dx = a.x - s.x, dz = a.z - s.z, d = Math.hypot(dx, dz) || 1e-6;
    const closing = Math.max(0, (s.vx * dx + s.vz * dz) / d);
    return a.kind.reach * REACH[s.source] * (ARCADE.on && s.assist ? ARCADE.reach : 1) * (1 + closing * FIELD.grow);
  }

  private senses(a: Animal): Senses {
    if (a.alert > 0.5 || a.speed > 0.6) return a.kind.senses;
    let s = this.down.get(a.kind);
    if (!s) this.down.set(a.kind, (s = headDown(a.kind.senses)));
    return s;
  }

  step(dt: number): void {
    if (dt <= 0) return;
    this.time += dt;
    const A = this.animals, N = this.notice;
    const newly: Array<{ a: Animal; s: Source; d: number }> = [];

    // ---- who has noticed what, and the pushes
    for (const s of this.sources) {
      if (s.active) continue;
      if (this.alarm.delete(s.id)) N.forget(s.id);
    }
    for (const a of A) {
      if (a.out) continue;
      const fx = Math.sin(a.yaw), fz = Math.cos(a.yaw);
      const senses = this.senses(a);
      let px = 0, pz = 0, tx = 0, tz = 0, most = 0, mine = false;
      a.look = -1;
      for (const s of this.sources) {
        if (!s.active) continue;
        const dx = a.x - s.x, dz = a.z - s.z, d = Math.hypot(dx, dz) || 1e-6;
        const was = N.level(a.id, s.id);
        let lvl = N.observe(a.id, senses, a.x, a.z, s.id, s, dt);
        if (lvl >= 1 && was < 1) newly.push({ a, s, d });
        const ux = dx / d, uz = dz / d;
        const closing = Math.max(0, s.vx * ux + s.vz * uz);
        // (the assist: a rider reaches farther, and inside his reach he is noticed)
        const assist = ARCADE.on && !!s.assist;
        const reach = a.kind.reach * REACH[s.source] * (assist ? ARCADE.reach : 1) * (1 + closing * FIELD.grow);
        if (assist && d < reach && lvl < 1) {
          N.tell(a.id, s.id);
          lvl = 1;
        }
        // her head comes up for a wolf she half knows of, and for anything she has noticed that is near enough to matter
        const heed = s.source === 'wolf' ? (lvl >= 0.3 ? 2 + lvl : 0) : lvl >= 1 && d < reach * 1.6 ? 1 - d / (reach * 1.6) : 0;
        if (heed > most) {
          most = heed;
          a.look = s.id;
        }
        if (lvl < 1 || a.to || d >= reach) continue;
        const w = 1 - d / reach;
        if (assist) mine = true;
        if (!assist && closing > FIELD.panicClosing && d < reach * FIELD.panicInside) this.scare(a, s, (this.rand() - 0.5) * 2.2, 'panic');
        // the shoulder: a source behind it sends her forward, on the heading she has; a source ahead of it turns
        // her away. Between the two she is turned the more the nearer it is to her shoulder.
        const off = Math.acos(clamp(ux * fx + uz * fz, -1, 1));
        const turn = (assist ? 1 : clamp((off - FIELD.behind) / (Math.PI / 2 - FIELD.behind), 0, 1)) * Math.min(1, w * 4);
        px += ux * w;
        pz += uz * w;
        tx += ux * turn;
        tz += uz * turn;
        // and she drifts ahead of what comes on behind her: she leans to the way it is going
        if (closing > 0.05) {
          const lead = FIELD.lead * Math.min(1, closing / 1.5) * Math.min(1, w * 4) / (s.speed || 1);
          tx += s.vx * lead;
          tz += s.vz * lead;
        }
      }
      a.driven = mine ? 0 : a.driven + dt;
      a.tx = tx;
      a.tz = tz;
      a.px = px;
      a.pz = pz;
      a.pressed = Math.hypot(px, pz);
    }

    // ---- the first to notice a wolf inside his reach breaks; her alarm tells the rest
    if (newly.length) {
      newly.sort((p, q) => p.d - q.d);
      for (const n of newly) {
        const s = n.s;
        if (s.source !== 'wolf' || this.alarm.has(s.id)) continue;
        this.alarm.add(s.id);
        const near = newly.filter((q) => q.s === s && q.d < this.reach(q.a, s) && !q.a.to);
        const first = near[0];
        if (first) {
          this.scare(first.a, s, (this.rand() - 0.5) * 0.7, 'broke');
          const second = near[1];
          if (second && second.d - first.d < FIELD.pair) this.scare(second.a, s, (this.rand() - 0.5) * 0.7, 'broke');
        }
        for (const b of A) if (!b.out && Math.hypot(b.x - n.a.x, b.z - n.a.z) < FIELD.alarm) N.tell(b.id, s.id);
      }
    }

    // ---- the flock, and the step
    const flockAssist = ARCADE.on && this.assist;
    for (const a of A) {
      if (a.out) continue;
      const K = a.kind, walk = K.speeds[0], trot = K.speeds[1], run = K.speeds[2];
      let cx = 0, cz = 0, cw = 0, hx = 0, hz = 0, sp = 0, spw = 0, sx = 0, sz = 0;
      for (const b of A) {
        if (b === a || b.out) continue;
        const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1e-6;
        if (d > (flockAssist ? ARCADE.sense : a.herd ? FIELD.herdSense : FIELD.sense)) continue;
        const w = b.lead ? 2 : 1;
        // the ones through the gate are no pull on the ones still out
        if (!b.to || a.to) {
          cx += b.x * w;
          cz += b.z * w;
          cw += w;
        }
        if (d < (flockAssist ? ARCADE.far : FIELD.far) && (!b.to || a.to)) {
          hx += Math.sin(b.yaw) * b.speed * w;
          hz += Math.cos(b.yaw) * b.speed * w;
          sp += b.speed * w;
          spw += w;
        }
        if (d < FIELD.near) {
          const k = 1 - d / FIELD.near;
          sx -= (dx / d) * k;
          sz -= (dz / d) * k;
        }
      }
      a.alone = cw === 0;
      let coh = 0, cdx = 0, cdz = 0, dc = 0;
      if (cw > 0) {
        cdx = cx / cw - a.x;
        cdz = cz / cw - a.z;
        dc = Math.hypot(cdx, cdz) || 1e-6;
        cdx /= dc;
        cdz /= dc;
        coh = clamp((dc - 2.5) / 3.5, 0, 1);
      }
      const sep = Math.hypot(sx, sz);
      const p = a.pressed;
      if (p > FIELD.edge) a.eased = 0;
      else a.eased += dt;
      if (a.upset && a.panic <= 0 && a.eased >= FIELD.settle) a.upset = false;

      // vx, vz: the way she would turn, its length how much she means it; want: her speed
      let vx = 0, vz = 0, want = 0;
      if (a.panic > 0) {
        // scatter: each her own way from it, heedless of the flock
        a.panic -= dt;
        const s = this.sources.find((q) => q.id === a.from);
        const away = s ? Math.atan2(a.x - s.x, a.z - s.z) : a.yaw;
        vx = Math.sin(away + a.bias) + sx;
        vz = Math.cos(away + a.bias) + sz;
        want = run;
        // a foal runs to her mother
        const mum = a.follow !== undefined ? A.find((b) => b.id === a.follow && !b.out) : undefined;
        const md = mum ? Math.hypot(mum.x - a.x, mum.z - a.z) : Infinity;
        if (mum && md > FIELD.foal && md < FIELD.sense * 2) {
          vx += ((mum.x - a.x) / md) * 2.5;
          vz += ((mum.z - a.z) / md) * 2.5;
        }
      } else if (a.to) {
        // through the gate: on to the pen, whatever is behind her
        const tx = a.to.x - a.x, tz = a.to.z - a.z, td = Math.hypot(tx, tz) || 1e-6;
        if (td > a.to.r) {
          vx = tx / td + sx * 0.9;
          vz = tz / td + sz * 0.9;
          want = td > a.to.r + 3 ? trot * 0.8 : walk;
        } else if (sep > 0.2) {
          vx = sx;
          vz = sz;
          want = walk * 0.6;
        }
      } else {
        const cohK = flockAssist ? ARCADE.coh : 0.7;
        vx = a.tx + cdx * coh * cohK + sx * 0.9;
        vz = a.tz + cdz * coh * cohK + sz * 0.9;
        // moved, she takes the way she knows; with the assist she keeps to it a while after the push is gone
        const carried = flockAssist && a.driven < ARCADE.carry ? 1 - a.driven / ARCADE.carry : 0;
        const known = (p > FIELD.edge || carried > 0) && this.way ? this.way(a) : null;
        if (known) {
          // (a wolf's push or the storm's is no drive: she leans along the way for it only as the field has her)
          const k = carried > 0 ? ARCADE.way * carried : FIELD.way * Math.min(1, p * 4);
          vx += known.x * k;
          vz += known.z * k;
          if (carried > 0) want = trot * Math.min(1, carried * 2);
        }
        // the assist: before a gate she is not yet through, a moved animal makes for its middle and goes through
        if (carried > 0) {
          for (const g of this.gates) {
            if (g.through.has(a.id)) continue;
            const along = (a.x - g.x) * g.fx + (a.z - g.z) * g.fz;
            if (along > 0.5 || along < -ARCADE.funnel) continue;
            const side = (a.x - g.x) * -g.fz + (a.z - g.z) * g.fx;
            if (Math.abs(side) > g.width / 2 + 1 - along * ARCADE.spread) continue;
            const gx = g.x + g.fx * 2.5 - a.x, gz = g.z + g.fz * 2.5 - a.z, gl = Math.hypot(gx, gz) || 1e-6;
            const k = 2 + 3 * (1 + along / ARCADE.funnel);
            vx += (gx / gl) * k;
            vz += (gz / gl) * k;
            want = Math.max(want, trot);
            break;
          }
        }
        if (p > FIELD.edge) want = Math.max(want, p < FIELD.trotAt ? walk + (trot - walk) * ((p - FIELD.edge) / (FIELD.trotAt - FIELD.edge)) : trot + (run * 0.8 - trot) * Math.min(1, (p - FIELD.trotAt) / (1 - FIELD.trotAt)));
        // she goes as her neighbours go, a little slower, and leans toward their heading
        const flow = spw > 0 ? sp / spw : 0;
        if (flow > FIELD.flowAt) {
          const hl = Math.hypot(hx, hz) || 1;
          const k = 0.5 * Math.min(1, flow / walk);
          vx += (hx / hl) * k;
          vz += (hz / hl) * k;
          want = Math.max(want, flow * FIELD.flow);
        }
        // a foal keeps at her mother's side
        const mum = a.follow !== undefined ? A.find((b) => b.id === a.follow && !b.out) : undefined;
        if (mum) {
          const mx = mum.x - a.x, mz = mum.z - a.z, md = Math.hypot(mx, mz) || 1e-6;
          const k = clamp((md - FIELD.foal) / 2.5, 0, 1.5);
          vx += (mx / md) * k * 1.5;
          vz += (mz / md) * k * 1.5;
          if (md > FIELD.foal) want = Math.max(want, Math.min(run, mum.speed * 1.05 + (md - FIELD.foal) * 0.6));
        }
        // a mare kept with a flock keeps by its middle
        if (a.herd && cw > 0 && dc > FIELD.herd) {
          const k = clamp((dc - FIELD.herd) / 2.5, 0, 1.5);
          vx += cdx * k * 1.5;
          vz += cdz * k * 1.5;
          want = Math.max(want, Math.min(run, flow * 1.05 + (dc - FIELD.herd) * 0.6));
        }
        // back to the flock when she has fallen behind it, off the others when they crowd her
        if (coh > 0.1) want = Math.max(want, trot * coh);
        // the assist: one far from the flock (strayed, or bolted and over her fright) runs back to it
        if (flockAssist && cw > 0 && dc > ARCADE.runHome) want = Math.max(want, run * 0.8);
        if (sep > 0.15) want = Math.max(want, Math.min(trot, walk * (0.5 + sep)));
        if (want < 0.05 && !a.upset) {
          // grazing: a few steps to fresh grass now and then, back toward the others when she has strayed
          a.wait -= dt;
          if (a.wait < 0) {
            a.wait = 3 + this.rand() * 5;
            a.goal = cw > 0 && dc > 2.2 ? Math.atan2(cdx, cdz) : a.yaw + (this.rand() - 0.5) * 1.8;
            a.stepT = 1.2 + this.rand() * 1.2;
          }
          if (a.stepT > 0) {
            a.stepT -= dt;
            vx = Math.sin(a.goal);
            vz = Math.cos(a.goal);
            want = 0.45;
          }
        }
      }
      let face = 1;
      const mean = Math.hypot(vx, vz);
      if (want > 0.05 && mean > 0.02) {
        const off = wrap(Math.atan2(vx, vz) - a.yaw);
        const rate = K.turn * Math.min(1, mean / FIELD.firm) * dt;
        a.yaw = wrap(a.yaw + clamp(off, -rate, rate));
        // she checks to turn about
        if (mean > FIELD.firm) face = Math.max(0.3, Math.cos(off * 0.5));
      }
      a.speed = ease(a.speed, want * face, 3, dt);
      if (a.speed > 0.01) this.move(a, Math.sin(a.yaw) * a.speed * dt, Math.cos(a.yaw) * a.speed * dt);
      const up = a.panic > 0 || a.upset || p > FIELD.edge || a.look >= 0;
      a.alert = ease(a.alert, up ? 1 : 0, up ? 5 : 1.2, dt);
    }

    // ---- the gates
    for (let gi = 0; gi < this.gates.length; gi++) {
      const g = this.gates[gi];
      for (const a of A) {
        if (a.out) continue;
        const s = (a.x - g.x) * g.fx + (a.z - g.z) * g.fz;
        const was = g.side.get(a.id);
        g.side.set(a.id, s);
        if (was === undefined || Math.abs((a.x - g.x) * -g.fz + (a.z - g.z) * g.fx) >= g.width / 2) continue;
        if (was < 0 && s >= 0 && !g.through.has(a.id)) {
          const state = a.panic > 0 || a.upset ? 'panicked' : 'calm';
          g.through.set(a.id, state);
          this.events.push({ t: this.time, type: 'through', id: a.id, by: gi, state });
        } else if (was >= 0 && s < 0 && g.through.delete(a.id)) this.events.push({ t: this.time, type: 'back', id: a.id, by: gi });
      }
    }
  }

  private scare(a: Animal, s: Source, bias: number, type: 'broke' | 'panic'): void {
    if (a.panic <= 0) {
      a.bias = bias;
      this.events.push({ t: this.time, type, id: a.id, by: s.id });
    }
    a.panic = ARCADE.on && this.assist ? ARCADE.panicSecs : FIELD.panicSecs;
    a.from = s.id;
    a.upset = true;
    a.eased = 0;
  }

  /** The field as it is, to be put back by load(): the beat's start (7.14, rule 6). */
  save(): unknown {
    return {
      time: this.time, seed: this.seed, alarm: [...this.alarm], notice: this.notice.save(), events: this.events.length,
      animals: this.animals.map((a) => ({ ...a, to: a.to ? { ...a.to } : null })),
      sources: this.sources.map((s) => ({ ...s })),
      gates: this.gates.map((g) => ({ through: [...g.through], side: [...g.side] })),
    };
  }

  load(snap: unknown): void {
    const s = snap as { time: number; seed: number; alarm: number[]; notice: Array<[number, number]>; events: number; animals: Animal[]; sources: Source[]; gates: Array<{ through: Array<[number, 'calm' | 'panicked']>; side: Array<[number, number]> }> };
    this.time = s.time;
    this.seed = s.seed;
    this.alarm = new Set(s.alarm);
    this.notice.load(s.notice);
    this.events.length = s.events;
    s.animals.forEach((a, i) => Object.assign(this.animals[i], a, { to: a.to ? { ...a.to } : null }));
    s.sources.forEach((q, i) => Object.assign(this.sources[i], q));
    s.gates.forEach((g, i) => {
      this.gates[i].through = new Map(g.through);
      this.gates[i].side = new Map(g.side);
    });
  }
}

/** The animals in the largest body of the flock (each within `link` m of another of it), and those who are not. */
export function flockOf(animals: Animal[], link: number = FIELD.far): { flock: Animal[]; strays: Animal[] } {
  const live = animals.filter((a) => !a.out);
  const seen = new Set<Animal>();
  let best: Animal[] = [];
  for (const a of live) {
    if (seen.has(a)) continue;
    const body = [a];
    seen.add(a);
    for (let i = 0; i < body.length; i++) {
      for (const b of live) {
        if (seen.has(b) || Math.hypot(b.x - body[i].x, b.z - body[i].z) > link) continue;
        seen.add(b);
        body.push(b);
      }
    }
    if (body.length > best.length) best = body;
  }
  return { flock: best, strays: live.filter((a) => !best.includes(a)) };
}
