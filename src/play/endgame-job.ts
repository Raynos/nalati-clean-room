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
import type { HorseCoat } from '../actors/horse-body.ts';
import type { Cast, HorseMember, PersonMember } from './cast.ts';
import { type Companion, Gold, GOLD_TUNE } from './gold.ts';
import { MEADOW_AT, MEADOW_TUNE, Meadow } from './meadow.ts';
import { ARCADE } from '../game/pressure.ts';
import { MeadowView } from './meadow-view.ts';
import { saddleBags } from './pack-loads.ts';
import { RidgeLights } from './ridge-lights.ts';
import { Sunrise } from './sunrise.ts';
import { Forty, fortyRiders, moundOf } from './forty.ts';
import { FortyView, type FortyWorld } from './forty-view.ts';
import { Snow } from './snow.ts';
import type { AudioEngine } from '../audio/audio.ts';
import { ActSound } from './act-sound.ts';
import { SnowView } from './snow-view.ts';

export interface EndgameHost {
  logic: Logic;
  bus: Emitter<GameEvents>;
  hud: { banner(kind: string, text: string, sub?: string, big?: boolean): void; say(who: string, text: string): void };
  audio: Pick<AudioEngine, 'play' | 'stinger'>;
  sky: { hour: number; phase: string };
  engine: Engine;
  ground(x: number, z: number): number;
  enc: { actors: readonly Actor[]; damage(a: Actor, amount: number, weaponClass: WeaponClass, fromX: number, fromZ: number, force: number): unknown };
  /** the cast, when the game has made it */
  cast(): Cast;
  /** the particles and the grass, for what is seen at a mound when its gold goes back (order 8.5) */
  land?: Pick<FortyWorld, 'fx' | 'push' | 'press'>;
  /** set the rider on his feet (arcade: at the gold's door, where the fight is on foot, the game gets him down) */
  getDown?(): void;
}

export interface EndgameRider { x: number; z: number; speed: number; mounted: boolean }

/** What each of the chapter's events says on the screen: [kind, text]. */
const GOLD_SAID: Record<string, [string, string]> = {
  ride: ['What Was Taken', 'Sarybai rides with you to the red camp'],
  parley: ['The red camp', 'Speak with Karabas at his tent'],
  carry: ['The gold', 'Across the Field of Kings to the small mound. The dead are riding'],
  mount: ['The gold', 'The gold is on your saddle: mount and ride'],
  getdown: ['The barrow door', 'Down at the door, and put your back to his'],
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
  /** his own cloth of his body's file, and his horse's coat (the body's and the cast's own when none) */
  private readonly cloth: string | undefined;
  private readonly coat: HorseCoat | undefined;
  /** the gold's saddle-bags on his horse, shown while it is carried */
  private bags: { visible: boolean } | null = null;
  constructor(cast: () => Cast, name: string, cloth?: string, coat?: HorseCoat) {
    this.cast = cast;
    this.name = name;
    this.cloth = cloth;
    this.coat = coat;
  }

  show(c: Companion, carrying = false): void {
    if (c.shown && !this.asked) {
      this.asked = true;
      void (async () => {
        try {
          this.horse = await this.cast().horse({ x: c.x, z: c.z, yaw: c.yaw }, this.coat);
          this.bags = saddleBags(this.horse.body);
          this.bags.visible = false;
          this.person = await this.cast().person(this.name, { x: c.x, z: c.z, yaw: c.yaw }, { on: this.horse });
          if (this.cloth) await this.person.body.wear(this.cloth).catch(() => false);
        } catch (e) {
          console.warn('no body for ' + this.name, e);
        }
      })();
    }
    const h = this.horse, p = this.person;
    if (!h || !p) return;
    h.visible = p.visible = c.shown;
    if (this.bags) this.bags.visible = carrying;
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

/** Chapter 16's end on the screen. */
const SUNRISE_SAID: Record<string, [string, string]> = {
  horn: ['The horn', 'The riders you helped are coming. He leaves his ride for the South Road, by the ford'],
  ford: ['The ford', 'Put the herd across his path at the ford'],
  miss: ['The ford', 'Nothing across his path: he wheels back onto the Field. He will come for the ford again'],
  turned: ['The ford', 'The herd is across his path. He is turned'],
  unload: ['The Sleeper in Gold', 'The sun clears the snow range. The camp unloads: nobody leaves'],
};

export class EndgameJob {
  readonly gold: Gold;
  readonly meadow: Meadow;
  private readonly meadowView: MeadowView;
  readonly sunrise: Sunrise;
  readonly forty: Forty;
  private readonly fortyView: FortyView | null = null;
  private mounted = false;
  readonly snow: Snow;
  /** the jobs' events, heard */
  readonly sound: ActSound;
  private readonly snowView: SnowView;
  private lastAt = { x: 0, z: 0 };
  private readonly sunriseView: MeadowView;
  private readonly host: EndgameHost;
  private act = false;
  private readonly sarybai: Body;
  private readonly karabas: Body;
  private readonly ridge: RidgeLights;

  constructor(host: EndgameHost) {
    this.host = host;
    this.gold = new Gold(host.logic);
    this.sarybai = new Body(() => host.cast(), 'elder');
    // (Karabas is in his riders' red, on a black horse: order 8.1)
    this.karabas = new Body(() => host.cast(), 'raider', 'raider_red', { coat: 0x1c1a1b, points: 0x0a0909, white: 0.25 });
    this.ridge = new RidgeLights((x, z) => host.ground(x, z));
    host.engine.scene.add(this.ridge.points);
    // every event of the gold's jobs is heard (act-sound.ts JOB_SOUND; tests/gold-sound.test.ts)
    this.sound = new ActSound(host.audio, (x, z) => host.ground(x, z));
    this.gold.onEvent = (e) => {
      this.sound.job('gold', e);
      const s = GOLD_SAID[e];
      if (s) host.hud.banner(s[0], '', s[1], e === 'ride' || e === 'done:lights');
      // (arcade: the door's fight is on foot, so the game gets him down there itself)
      if (e === 'getdown' && ARCADE.on) host.getDown?.();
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
      this.sound.job('meadow', e);
      const at = e.startsWith('place:') ? Number(e.slice(6)) : -1;
      // (the words are the rule in force: with the assist a mare or foal he comes near is turned, MEADOW_TUNE.turnR)
      const how = ARCADE.on ? 'Ride in among the mares and foals: each one you come near turns' : 'Ride in at a mare\'s shoulder and push her out to the riders on the flanks';
      if (at >= 0) host.hud.banner('The drive', MEADOW_AT.places[at], `${how}. Here they can take ${MEADOW_TUNE.perPlace}`, false);
      else if (e.startsWith('turned:')) host.hud.banner('The drive', '', `${this.meadow.counts().turned} of ${this.meadow.counts().all} turned`, false);
      const s = MEADOW_SAID[e];
      if (s) host.hud.banner(s[0], '', s[1], e === 'done:horn' || e === 'done:stays');
      if (e === 'done:horn') host.audio.stinger('boss_intro');
      if (e === 'done:stays') host.audio.stinger('quest_done');
    };
    this.meadowView = new MeadowView(host.engine, (x, z) => host.ground(x, z));
    host.engine.scene.add(this.meadowView.group);
    // chapter 16's end: the horn, the herd at the ford, the camp unloading
    this.sunrise = new Sunrise(host.logic, { cover: () => 0, scent: () => 1, light: () => 1 });
    this.sunrise.onEvent = (e) => {
      this.sound.job('sunrise', e);
      const s = SUNRISE_SAID[e];
      if (s) host.hud.banner(s[0], '', e === 'horn' ? `${s[1]} (${this.sunrise.riders.length} riders)` : s[1], e === 'horn' || e === 'unload');
      if (e === 'horn') host.audio.stinger('boss_intro');
      if (e === 'unload') host.audio.stinger('victory');
    };
    // the Forty (order 8.5): the hoards' gold put back in its mounds
    this.forty = new Forty(host.logic);
    this.forty.onEvent = (e) => {
      this.sound.job('forty', e);
      // the gold goes into the earth before him, and one of the Forty is seen on the mound, and goes (forty-view.ts)
      this.fortyView?.begin(moundOf(e.slice(e.indexOf(':') + 1)), { ...this.lastAt, mounted: this.mounted });
      const n = fortyRiders(host.logic);
      host.hud.banner('The Forty', 'The gold is back in its mound', n ? `${n} of the Forty still ride with him` : 'None of the Forty will ride with him', false);
    };
    if (host.land) {
      this.fortyView = new FortyView(host.engine, { ground: (x, z) => host.ground(x, z), ...host.land });
      host.engine.scene.add(this.fortyView.group);
    }
    // The Leopard and the Snow (order 8.6): the crown of the Snow Crag, its view and its flower
    this.snow = new Snow(host.logic);
    this.snow.onEvent = (e) => {
      this.sound.job('snow', e);
      if (e === 'top') host.hud.banner('The Snow Crag', 'The highest place in the valley', 'The snow at your feet; below, the lake, the camp\'s smoke, the river and the Field of Kings', true);
      else host.hud.banner('The Leopard and the Snow', 'The snow lotus', 'Bring it down to Apa Gulzhan', false);
      host.audio.stinger(e === 'top' ? 'dawn' : 'quest_done');
    };
    this.snowView = new SnowView((x, z) => host.ground(x, z));
    host.engine.scene.add(this.snowView.group);
    this.sunriseView = new MeadowView(host.engine, (x, z) => host.ground(x, z));
    host.engine.scene.add(this.sunriseView.group);
  }

  private khan(): Actor | null {
    return this.host.enc.actors.find((a) => a.def.id === 'altyn_khan' && a.alive) ?? null;
  }

  /** What pressing to act would do here, or null (the game asks this before its own uses of the button). */
  actHere(r: EndgameRider): string | null {
    this.lastAt = { x: r.x, z: r.z };
    if (this.sunrise.canHorn(r)) return 'Blow the Host\'s horn';
    const f = this.forty.actHere(r);
    if (f) return f;
    const s = this.snow.actHere(r);
    if (s) return s;
    return this.gold.actHere(r);
  }

  /** The rider pressed to act and actHere said yes. */
  press(): void {
    if (this.sunrise.beat === 'chase') this.sunrise.horn(this.khan());
    else if (!this.forty.press(this.lastAt) && !this.snow.press(this.lastAt)) this.act = true;
  }

  update(dt: number, r: EndgameRider): void {
    const act = this.act;
    this.act = false;
    this.gold.update(dt, r, { act });
    this.meadow.update(dt, r, { night: this.host.sky.phase === 'night' });
    this.meadowView.update(dt, this.meadow);
    this.sunrise.update(dt, r, this.khan());
    this.forty.update(this.khan());
    this.mounted = r.mounted;
    this.fortyView?.update(dt);
    this.snow.update(r);
    this.snowView.update(this.snow.growing);
    const on = this.sunrise.beat === 'ford' || this.sunrise.beat === 'again' || this.sunrise.beat === 'bay';
    this.sunriseView.show(dt, on, this.sunrise.herd, [], this.sunrise.riders);
    // the dead at the door press the attack on you (riders.ts PRESS): they come for you, wherever you stand
    const waves = this.host.enc.actors.filter((a) => a.alive && a.group.startsWith('gold_wave'));
    for (const a of waves) {
      a.mem.press = 1;
      a.mem.provoked = 1;
    }
    // Karabas fights beside you at the door
    const foe = this.gold.karabasStrike(dt, waves);
    if (foe) this.host.enc.damage(foe, foe.maxHp * GOLD_TUNE.strikeShare, 'sabre', this.gold.karabas.x, this.gold.karabas.z, 4);
    this.sarybai.show(this.gold.sarybai, this.gold.beat === 'carry');
    this.karabas.show(this.gold.karabas, this.gold.beat === 'carry');
    this.ridge.update(dt, this.gold.beat);
  }
}
