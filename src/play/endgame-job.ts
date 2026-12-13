// The gold's chapters in the game (stage 8): each chapter's beats are a pure class (gold.ts for chapter 13, ...); this
// stages them. It says each beat on the screen, plays the lines the save writes, sets the hour a beat asks for, lets
// the companions fight, and draws the companions with the cast's bodies (Sarybai in the elder's, Karabas in the
// raider's) until the graphics lane draws the chapters (scratchpad notes-for-fable: the gold, the lights on the
// ridge). The game makes one, hands in the rider each frame, and asks it first when the rider presses to act.

import type { Emitter } from '../core/events.ts';
import type { Engine } from '../core/engine.ts';
import type { DialogueLine, GameEvents, WeaponClass } from '../game/contract.ts';
import type { Logic } from '../game/logic.ts';
import type { Actor } from '../game/ai/types.ts';
import type { Cast, HorseMember, PersonMember } from './cast.ts';
import { type Companion, Gold, GOLD_TUNE } from './gold.ts';
import { MEADOW_AT, MEADOW_TUNE, Meadow } from './meadow.ts';
import { MeadowView } from './meadow-view.ts';

export interface EndgameHost {
  logic: Logic;
  bus: Emitter<GameEvents>;
  hud: { banner(kind: string, text: string, sub?: string, big?: boolean): void; say(who: string, text: string): void };
  audio: { stinger(id: 'quest_start' | 'quest_done' | 'dusk' | 'dawn' | 'victory' | 'boss_intro'): void };
  sky: { hour: number; phase: string };
  engine: Engine;
  ground(x: number, z: number): number;
  enc: { actors: readonly Actor[]; damage(a: Actor, amount: number, weaponClass: WeaponClass, fromX: number, fromZ: number, force: number): unknown };
  /** the cast, when the game has made it */
  cast(): Cast;
}

export interface EndgameRider { x: number; z: number; speed: number; mounted: boolean }

/** What each of the chapter's events says on the screen: [kind, text]. */
const GOLD_SAID: Record<string, [string, string]> = {
  ride: ['What Was Taken', 'Sarybai rides with you to the red camp'],
  parley: ['The red camp', 'Speak with Karabas at his tent'],
  carry: ['The gold', 'Across the Field of Kings to the small mound. The dead are riding'],
  mount: ['The gold', 'The gold is on your saddle: mount and ride'],
  getdown: ['The barrow door', 'Get down, and put your back to his'],
  wave1: ['The barrow door', 'The dead come'],
  wave2: ['The barrow door', 'A third of the gold is in. They come again'],
  wave3: ['The barrow door', 'Two thirds in. They come a third time'],
  laid3: ['The barrow door', 'The last of the gold is in'],
  'done:lights': ['What Was Taken', 'The lights on the ridge go out. The riders in red ride with the valley'],
};

/** Chapter 14's events on the screen. */
const MEADOW_SAID: Record<string, [string, string]> = {
  'done:horn': ['The Empty Meadow', 'A horn from the Sky Meadow: the Host is driving the wild herd for the Golden Mound'],
  up: ['The Empty Meadow', 'Ride up to the Running Ground. Every rider in the valley is coming'],
  drive: ['The drive', `Turn the mares and foals: six in ten. The stallions will not turn`],
  again: ['The drive', 'The Host has them at the door. Again, from the Running Ground'],
  'done:turned': ['The drive', 'Enough are turned. The rest run for the mound'],
  under: ['The Golden Mound', 'The stallions go under the mound'],
  stops: ['The Golden Mound', 'He stops at the door, and looks at the herd going in'],
  'done:stays': ['The Golden Mound', 'He comes back to you'],
};

/** A companion's body: a person of the cast on a horse of the cast, fetched when he is first shown. */
class Body {
  horse: HorseMember | null = null;
  person: PersonMember | null = null;
  private asked = false;
  private readonly cast: () => Cast;
  private readonly name: string;
  constructor(cast: () => Cast, name: string) {
    this.cast = cast;
    this.name = name;
  }

  show(c: Companion): void {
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
    p.body.root.visible = c.shown;
    if (c.mounted) {
      Object.assign(h, { x: c.x, z: c.z, yaw: c.yaw, speed: c.speed });
      if (p.on !== h) {
        p.on = h;
        h.rider = p;
      }
    } else {
      // on his feet, his horse stands at his shoulder
      if (p.on) {
        p.on = null;
        h.rider = null;
        Object.assign(h, { x: c.x + Math.cos(c.yaw) * 2.2, z: c.z - Math.sin(c.yaw) * 2.2, speed: 0 });
      }
      Object.assign(p, { x: c.x, z: c.z, yaw: c.yaw });
    }
  }
}

export class EndgameJob {
  readonly gold: Gold;
  readonly meadow: Meadow;
  private readonly meadowView: MeadowView;
  private readonly host: EndgameHost;
  private act = false;
  private readonly sarybai: Body;
  private readonly karabas: Body;

  constructor(host: EndgameHost) {
    this.host = host;
    this.gold = new Gold(host.logic);
    this.sarybai = new Body(() => host.cast(), 'elder');
    this.karabas = new Body(() => host.cast(), 'raider');
    this.gold.onEvent = (e) => {
      const s = GOLD_SAID[e];
      if (s) host.hud.banner(s[0], '', s[1], e === 'ride' || e === 'done:lights');
      if (e === 'carry' && host.sky.hour > 5 && host.sky.hour < 18.5) {
        // the parley went on until the sun was low
        host.sky.hour = 19.05;
        host.audio.stinger('dusk');
      }
      if (e === 'wave1') host.audio.stinger('boss_intro');
      if (e === 'done:lights') host.audio.stinger('quest_done');
    };
    this.gold.onSay = (lines: DialogueLine[]) => host.bus.emit('dialogue', { lines });
    // chapter 14: the herd, the Host and the riders on the flanks
    this.meadow = new Meadow(host.logic, { cover: () => 0, scent: () => 1, light: () => (host.sky.phase === 'night' ? 0.7 : 1) });
    this.meadow.onEvent = (e) => {
      const at = e.startsWith('place:') ? Number(e.slice(6)) : -1;
      if (at >= 0) host.hud.banner('The drive', MEADOW_AT.places[at], `Turn them here. The riders on this stretch can take ${MEADOW_TUNE.perPlace}`, false);
      else if (e.startsWith('turned:')) host.hud.banner('The drive', '', `${this.meadow.counts().turned} of ${this.meadow.counts().all} turned`, false);
      const s = MEADOW_SAID[e];
      if (s) host.hud.banner(s[0], '', s[1], e === 'done:horn' || e === 'done:stays');
      if (e === 'done:horn') host.audio.stinger('boss_intro');
      if (e === 'done:stays') host.audio.stinger('quest_done');
    };
    this.meadowView = new MeadowView(host.engine, (x, z) => host.ground(x, z));
    host.engine.scene.add(this.meadowView.group);
  }

  /** What pressing to act would do here, or null (the game asks this before its own uses of the button). */
  actHere(r: EndgameRider): string | null {
    return this.gold.actHere(r);
  }

  /** The rider pressed to act and actHere said yes. */
  press(): void {
    this.act = true;
  }

  update(dt: number, r: EndgameRider): void {
    const act = this.act;
    this.act = false;
    this.gold.update(dt, r, { act });
    this.meadow.update(dt, r, { night: this.host.sky.phase === 'night' });
    this.meadowView.update(dt, this.meadow);
    // Karabas fights beside you at the door
    const foe = this.gold.karabasStrike(dt, this.host.enc.actors.filter((a) => a.alive && a.group.startsWith('gold_wave')));
    if (foe) this.host.enc.damage(foe, foe.maxHp * GOLD_TUNE.strikeShare, 'sabre', this.gold.karabas.x, this.gold.karabas.z, 4);
    this.sarybai.show(this.gold.sarybai);
    this.karabas.show(this.gold.karabas);
  }
}
