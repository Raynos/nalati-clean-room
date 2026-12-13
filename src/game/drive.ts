// The drive (V2-BUILD 7.14): a new kind of step. A named set of animals, a
// gate, and a count that passes. It obeys rule 6 of section 4: one success,
// one failure and one retry. No three.js: the game and the tests use it.
//
//  - Success: the count of the set that is through the gate reaches `pass`.
//    The step is paid then, once, whatever comes through or goes back after.
//    The gate goes on counting, so the tally (how many, calm or panicked) is
//    the whole drive's.
//  - Failure: the count can no longer pass, because too many of the set are
//    lost (out of the drive's bounds), or the time is up.
//  - Retry: the world is put back as it was at the beat's start, by the host
//    that kept it. Nothing is paid twice and no animal is doubled.

import type { Field, Gate } from './pressure.ts';

export interface DriveDef {
  id: string;
  /** the named set: the animals' ids */
  animals: number[];
  /** how many of them through the gate passes the step */
  pass: number;
  /** seconds the drive may take */
  limit: number;
  /** an animal farther than r from (x, z) is lost */
  bounds: { x: number; z: number; r: number };
  /** of the set, the ones that must all be through as well (a mare and her foal): the count passes only with them */
  must?: number[];
}

/** What the drive asks of the world it is in. */
export interface DriveHost {
  /** the world as it is, to be put back by load(): the field, and whatever else the beat moved */
  save(): unknown;
  load(snap: unknown): void;
  /** the step's pay; the drive calls it once in its life */
  pay(): void;
}

export interface Tally {
  through: number;
  calm: number;
  panicked: number;
  lost: number;
  out: number;
}

export class Drive {
  readonly def: DriveDef;
  readonly field: Field;
  readonly gate: Gate;
  private host: DriveHost;
  private start: unknown = null;
  state: 'idle' | 'run' | 'passed' | 'failed' = 'idle';
  /** why it failed: too many lost, the time up, or (said by the host) a wolf got one */
  why: '' | 'lost' | 'time' | 'wolf' = '';
  /** seconds since the beat began */
  t = 0;
  /** when the count passed, s into the beat (-1: not yet) */
  passedAt = -1;
  /** how many times the step has been paid: 0 or 1 */
  paid = 0;
  /** how many times the beat has been begun again */
  retries = 0;
  private lost = new Set<number>();

  constructor(def: DriveDef, field: Field, gate: Gate, host: DriveHost) {
    this.def = def;
    this.field = field;
    this.gate = gate;
    this.host = host;
  }

  /** The beat begins: the world as it is now is what a retry puts back. */
  begin(): void {
    this.start = this.host.save();
    this.state = 'run';
    this.why = '';
    this.t = 0;
    this.passedAt = -1;
    this.lost.clear();
  }

  tally(): Tally {
    let through = 0, calm = 0, panicked = 0;
    for (const id of this.def.animals) {
      const s = this.gate.through.get(id);
      if (!s) continue;
      through++;
      if (s === 'calm') calm++;
      else panicked++;
    }
    return { through, calm, panicked, lost: this.lost.size, out: this.def.animals.length - through - this.lost.size };
  }

  /** After the field's step. */
  update(dt: number): void {
    if (this.state !== 'run' && this.state !== 'passed') return;
    this.t += dt;
    const b = this.def.bounds;
    for (const a of this.field.animals) {
      if (a.out || this.lost.has(a.id) || !this.def.animals.includes(a.id) || this.gate.through.has(a.id)) continue;
      if (Math.hypot(a.x - b.x, a.z - b.z) > b.r) {
        this.lost.add(a.id);
        a.out = true;
      }
    }
    if (this.state !== 'run') return;
    const n = this.tally();
    const must = this.def.must ?? [];
    if (n.through >= this.def.pass && must.every((id) => this.gate.through.has(id))) {
      this.state = 'passed';
      this.passedAt = this.t;
      if (this.paid === 0) {
        this.paid = 1;
        this.host.pay();
      }
    } else if (this.def.animals.length - n.lost < this.def.pass || must.some((id) => this.lost.has(id))) this.fail('lost');
    else if (this.t >= this.def.limit) this.fail('time');
  }

  /** The beat fails (the host says why when it is not the count or the clock). */
  fail(why: 'lost' | 'time' | 'wolf'): void {
    if (this.state !== 'run') return;
    this.state = 'failed';
    this.why = why;
  }

  /** The one retry: back to the start of the beat, with the world as it was then. */
  retry(): void {
    if (this.start === null) return;
    this.host.load(this.start);
    this.retries++;
    this.state = 'run';
    this.why = '';
    this.t = 0;
    this.passedAt = -1;
    this.lost.clear();
  }
}
