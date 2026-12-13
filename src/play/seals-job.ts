// The seals' chapters in the game (stage 7, chapters 10 to 12): each chapter's beats are a pure class (host-ridge.ts
// for chapter 10, verse.ts for chapter 11, ...); this stages them. It says each beat on the screen, tells the Host
// when to keep its line and turns it onto the rider when the beat says so, brings out the outriders who come for
// Saule, parts the water behind the Veil in a gust, and draws Saule with the cast's bard on a cast horse until the
// graphics lane draws the chapter (scratchpad notes-for-fable). The game makes one and hands in the rider each frame.

import type { Logic } from '../game/logic.ts';
import type { Actor } from '../game/ai/types.ts';
import { MODE } from '../game/ai/common.ts';
import { HOST } from '../game/ai/riders.ts';
import { WATER } from '../game/climb.ts';
import type { Cast, HorseMember, PersonMember } from './cast.ts';
import { BESIDE, HostRidge } from './host-ridge.ts';
import type { AudioEngine } from '../audio/audio.ts';
import { ActSound } from './act-sound.ts';
import { type Saule, VERSE, Verse } from './verse.ts';
import { WARD } from '../game/ai/brains.ts';
import { Table, type TableBeat } from './table.ts';

export interface SealsHost {
  logic: Logic;
  hud: { banner(kind: string, text: string, sub?: string, big?: boolean): void };
  audio: Pick<AudioEngine, 'play' | 'stinger'>;
  sky: { phase: string };
  enc: { actors: readonly Actor[]; spawn?(enemyId: string, x: number, z: number, opts?: { group?: string }): Actor | null };
  /** the one wind's gust front at a place, 0..1 (core/wind.ts) */
  gust?(x: number, z: number): number;
  /** the cast, when the game has made it (Saule's body) */
  cast?(): Cast;
}

export interface SealsRider { x: number; y?: number; z: number; mounted: boolean }

/** Chapter 10's events on the screen: [kind, text]. */
const RIDGE_SAID: Record<string, [string, string]> = {
  beside: ['The Host on the Ridge', 'The Host rides past along the ridge. Hold him beside it, and do not strike'],
  near: ['The Host', 'The dead are going by. Hold him'],
  turn: ['The Host turns', 'Meet it in passes at a gallop: the lance head on, the javelin thrown ahead'],
  fight: ['The Host', 'Meet it in passes at a gallop: the lance head on, the javelin thrown ahead'],
};

/** Chapter 11's events on the screen. */
const VERSE_SAID: Record<string, [string, string]> = {
  escort: ['The Verse No One Sings', 'Saule waits by the fire. Ride with her to the Veil of the Snow Maiden'],
  setoff: ['The Verse No One Sings', 'She rides at your side. Keep the dead off her'],
  outriders: ['The Host\'s outriders', 'Three riders of the Host come for her out of the dark'],
  thrown: ['Saule is thrown', 'They reached her. Back to the fire, and again'],
  across: ['The Veil of the Snow Maiden', 'Saule is at the Veil'],
  climb: ['Behind the Veil', 'On foot, alone. Climb when a gust parts the water'],
  parted: ['Behind the Veil', 'A gust parts the water: climb'],
  read: ['The verse', 'The words cut in the rock. The journal has them now'],
  sung: ['The Verse No One Sings', 'Saule sings it'],
};

/** Chapter 12's beats on the screen (order 7.7). */
const TABLE_SAID: Partial<Record<TableBeat | 'crossing', [string, string]>> = {
  storm: ['Tengri\'s Table', 'The storm is coming down off the Table onto the camp. Go to the elder'],
  move: ['The move down', 'Tell the elder the way over the river: the bridge, or the ford'],
  crossing: ['The move down', 'Rope what you can reach. The camp goes when the storm breaks'],
  alone: ['Back up alone', 'Ride back up to the Sky Meadow, to Kozhakhmet'],
  walker: ['The Storm Walker', 'Ride in under him between the strokes. Each stroke shows on the ground before it falls'],
};

/** A companion's body: a person of the cast on a horse of the cast, fetched when first shown. */
class Body {
  private horse: HorseMember | null = null;
  private person: PersonMember | null = null;
  private asked = false;
  private readonly cast: () => Cast;
  private readonly name: string;
  constructor(cast: () => Cast, name: string) {
    this.cast = cast;
    this.name = name;
  }

  show(c: Saule): void {
    if (c.shown && !this.asked) {
      this.asked = true;
      void (async () => {
        try {
          this.horse = await this.cast().horse({ x: c.x, z: c.z, yaw: c.yaw });
          this.person = await this.cast().person(this.name, { x: c.x, z: c.z, yaw: c.yaw }, { on: this.horse });
        } catch (e) {
          console.warn('no body for ' + this.name, e);
        }
      })();
    }
    const h = this.horse, p = this.person;
    if (!h || !p) return;
    h.visible = p.visible = c.shown;
    if (c.mounted) {
      Object.assign(h, { x: c.x, z: c.z, yaw: c.yaw, speed: c.speed });
      if (p.on !== h) {
        p.on = h;
        h.rider = p;
      }
    } else {
      // on her feet, her horse stands at her shoulder
      if (p.on) {
        p.on = null;
        h.rider = null;
        Object.assign(h, { x: c.x + Math.cos(c.yaw) * 2.2, z: c.z - Math.sin(c.yaw) * 2.2, speed: 0 });
      }
      Object.assign(p, { x: c.x, z: c.z, yaw: c.yaw });
    }
  }
}

export class SealsJob {
  readonly ridge: HostRidge;
  readonly verse: Verse;
  /** chapter 12 (order 7.7): its beats; the move down is begun by the game (table.ts moveWant) */
  readonly table: Table;
  private readonly host: SealsHost;
  private readonly seen: Array<{ x: number; z: number; onLine: boolean }> = [];
  private readonly outriders: Array<{ x: number; z: number }> = [];
  private turnAt: { x: number; z: number } | null = null;
  /** the chapters' events and the Host's riding, heard (act-sound.ts; tests/seals-sound.test.ts) */
  readonly sound: ActSound;
  private readonly riding: Actor[] = [];
  private readonly saule: Body | null;

  constructor(host: SealsHost) {
    this.host = host;
    // (its events are heard where the rider is, and the Host's gallop where its rider is: no ground is asked)
    this.sound = new ActSound(host.audio, () => 0);
    this.ridge = new HostRidge(host.logic);
    this.ridge.onEvent = (e) => {
      const s = RIDGE_SAID[e];
      if (s) host.hud.banner(s[0], '', s[1], e === 'beside' || e === 'turn');
      if (e === 'turn') host.audio.stinger('boss_intro');
      this.sound.job('ridge', e);
    };
    this.verse = new Verse(host.logic);
    this.table = new Table(host.logic);
    this.table.onEvent = (e) => {
      const s = TABLE_SAID[e];
      if (s) host.hud.banner(s[0], '', s[1], e === 'storm' || e === 'walker');
      if (e === 'walker') host.audio.stinger('boss_intro');
    };
    this.saule = host.cast ? new Body(() => host.cast!(), 'bard') : null;
    this.verse.onEvent = (e) => {
      this.sound.job('verse', e);
      const s = VERSE_SAID[e];
      if (s) host.hud.banner(s[0], '', s[1], e === 'escort' || e === 'outriders' || e === 'sung');
      if (e === 'outriders') {
        host.audio.stinger('boss_intro');
        this.bringOutriders();
      }
      if (e === 'thrown' || e === 'across') this.sendOutridersOff();
    };
  }

  /** The Host's outriders come out of the dark ahead of her, turned on you both. */
  private bringOutriders(): void {
    const spawn = this.host.enc.spawn;
    if (!spawn) return;
    for (const p of this.verse.outriderSpots()) {
      const a = spawn.call(this.host.enc, VERSE.outriders.enemy, p.x, p.z, { group: VERSE.outriders.group });
      if (!a) continue;
      a.mem.provoked = 1;
      // they ride for her, not only for you (brains.ts WARD): struck, one turns on you a while
      a.mem.ward = 1;
    }
  }

  private sendOutridersOff(): void {
    for (const a of this.host.enc.actors) if (a.alive && a.group === VERSE.outriders.group) a.mem.despawn = 1;
  }

  update(dt: number, r: SealsRider): void {
    const night = this.host.sky.phase === 'night';
    // chapter 10: the Host on the ridge
    const host = this.seen;
    host.length = 0;
    for (const a of this.host.enc.actors) {
      if (!a.alive || a.def.archetype !== 'ghostRider' || a.def.tier === 'elite') continue;
      // on its line: riding the procession, not fighting and not faded
      host.push({ x: a.x, z: a.z, onLine: a.mounted && !a.hidden && a.mem.mode === MODE.idle });
    }
    const was = this.ridge.beat;
    this.ridge.update(dt, r, host, night);
    HOST.passing = this.ridge.passing(night);
    if (was === 'beside' && this.ridge.beat === 'fight') this.turnAt = { x: r.x, z: r.z };
    if (this.turnAt) {
      // the Host turns: every rider of it near the ridge comes for you
      for (const a of this.host.enc.actors) {
        if (a.alive && a.def.archetype === 'ghostRider' && Math.hypot(a.x - this.turnAt.x, a.z - this.turnAt.z) < BESIDE.turn) a.mem.provoked = 1;
      }
      this.turnAt = null;
    }
    // the Host heard riding (order 7.9a): a far gallop of the dead from the nearest of its riders on their horses
    const riding = this.riding;
    riding.length = 0;
    for (const a of this.host.enc.actors) if (a.alive && a.mounted && !a.hidden && a.def.archetype === 'ghostRider') riding.push(a);
    this.sound.host(dt, riding, r.x, r.z);
    // chapter 11: Saule across the valley, the climb behind the Veil, the verse
    const out = this.outriders;
    out.length = 0;
    for (const a of this.host.enc.actors) if (a.alive && a.mounted && !a.hidden && a.group === VERSE.outriders.group) out.push({ x: a.x, z: a.z });
    const gust = this.host.gust ? this.host.gust(VERSE.veil.x, VERSE.veil.z) : 1;
    const S = this.verse.saule;
    const sx = S.x, sz = S.z;
    this.verse.update(dt, { x: r.x, y: r.y ?? 0, z: r.z, mounted: r.mounted }, { outriders: out, gust });
    // the outriders' mark: Saule on the escort (brains.ts WARD), her way as she goes
    WARD.on = this.verse.beat === 'escort' && S.shown;
    WARD.x = S.x;
    WARD.z = S.z;
    // (put back at the fire she has no speed)
    const jump = Math.hypot(S.x - sx, S.z - sz) > VERSE.pace * 2 * Math.max(dt, 1 / 60);
    WARD.vx = dt > 0 && !jump ? (S.x - sx) / dt : 0;
    WARD.vz = dt > 0 && !jump ? (S.z - sz) / dt : 0;
    WARD.mounted = S.mounted;
    // chapter 12: its beats said
    this.table.update();
    // the water behind the fall parts in a gust (the climb's first hold of each reach is under it)
    WATER.parted = this.verse.parted;
    this.saule?.show(this.verse.saule);
  }
}
