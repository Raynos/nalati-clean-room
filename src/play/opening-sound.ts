// The sound of the opening (docs/V2-BUILD.md order 4.9b): what each event of the first fifteen minutes sounds like,
// in one place. The game plays from these tables (combat.ts for the blows and the voices, game.ts for the feet and
// the swings), and tests/opening-sound.test.ts walks every event of the opening through them and fails on any that
// is silent, or that names a sound the engine cannot make.
//
//   the blows   each strike, guard and hit of the sabre and the bow, on each kind of body the opening has: the wolf
//               in its kinds, the boar in its kinds, and the man in red
//   the voices  each body's warning before its blow (heard first, with its twin on screen: combat.ts, order 4.9), its
//               cry when hurt, and its last
//   the feet    a step on each ground, on foot and on the horse
//   the camp    what is heard there by the hour
//   the screens each screen's open, close, tab and choice
//
// Every sound here is made in code (src/audio/synth): nothing is recorded or generated, so nothing needs a credit.

import type { MusicState, SfxId, StingerId } from '../audio/audio.ts';
import type { Archetype, GameEvents, TimePhase, WeaponClass } from '../game/contract.ts';
import type { Emitter } from '../core/events.ts';
import type { HitMaterial } from '../gfx/fx.ts';
import { HOOF_SOUND, type Ground } from './corner-sound.ts';
import { POIS } from '../world/layout.ts';

// ---------------------------------------------------------------- the bodies

/** The kinds of body the opening has (order 4.6a): the wolf and the boar in their kinds, and the man in red. */
export type OpeningBody = 'wolf' | 'boar' | 'man';

export const OPENING_BODY: Partial<Record<Archetype, OpeningBody>> = { wolf: 'wolf', boar: 'boar', raider: 'man' };

/** What a kind of body says with its throat: its warning before a blow, its cry when hurt, and its last. */
export interface Voice {
  /** An attack begun out of the picture is heard first (order 4.9), with its twin on screen. */
  heard: SfxId;
  /** A blow that lands and does not kill. */
  hurt?: SfxId;
  /** The killing blow. */
  death?: SfxId;
}

export const VOICE: Partial<Record<Archetype, Voice>> = {
  wolf: { heard: 'wolf_growl', hurt: 'wolf_yelp', death: 'wolf_yelp' },
  boar: { heard: 'boar_grunt', hurt: 'boar_squeal', death: 'boar_squeal' },
  // the man in red: a grunt as he gathers for the blow, a cry when cut, a groan as he falls. No words (V2-BUILD,
  // "Generated voice": people keep text)
  raider: { heard: 'man_grunt', hurt: 'man_hurt', death: 'man_fall' },
  // the second act's (order 6.9a): the leopard's yowl when cut and as it dies; a stone has no throat, it breaks
  leopard: { heard: 'leopard_snarl', hurt: 'leopard_yowl', death: 'leopard_yowl' },
  stone: { heard: 'stone_step', death: 'stone_crumble' },
  // the third act's (order 7.9a): the Storm Walker goes down with the ground's blow; a rider of the Host comes apart
  giant: { heard: 'giant_step', death: 'giant_slam' },
  // the last act's (order 8.9a): the dead of the barrow rattle as they come and when cut, and moan as they go down;
  // the Guardian heaves his breath before the gore and lets the dead's last go; the Khan roars before a blow and as
  // he falls (the game adds his gold shattering and the victory's stinger there: game.ts 'enemy:killed'). Their
  // blows ring on bone and gilt (hitSound: hit_bone, hit_armor)
  wight: { heard: 'wight_rattle', hurt: 'wight_rattle', death: 'wight_moan' },
  wightArcher: { heard: 'wight_rattle', hurt: 'wight_rattle', death: 'wight_moan' },
  guardian: { heard: 'snort', death: 'spirit_release' },
  khan: { heard: 'khan_roar', death: 'khan_roar' },
  ghostRider: { heard: 'ghost_wail', death: 'spirit_release' },
};

/** The sound of a blow on a body. `cls` the weapon; `strength` the blow's weight (combat.ts, 0.5 to 1.6). */
export function hitSound(mat: HitMaterial, arch: Archetype, cls: WeaponClass | 'eagle' | 'trample', strength: number, blocked = false): SfxId {
  // the man's guard caught it: steel on steel, whatever the weapon
  if (blocked) return cls === 'bow' || cls === 'javelin' ? 'hit_wood' : 'parry';
  if (cls === 'bow' || cls === 'javelin') return mat === 'stone' ? 'arrow_hit_stone' : cls === 'javelin' ? 'javelin_hit' : 'arrow_hit_flesh';
  if (mat === 'stone') return 'hit_stone';
  if (mat === 'bone') return 'hit_bone';
  if (mat === 'ghost') return 'hit_ghost';
  if (mat === 'armor' || mat === 'gold') return 'hit_armor';
  // a boar's hide is thick: every cut that lands on it is the heavy one
  if (arch === 'boar') return 'hit_flesh_heavy';
  return strength > 1.05 ? 'hit_flesh_heavy' : 'hit_flesh';
}

/** What is laid under a blow on a body as well: a man's coat takes the cut first. */
export function hitLayer(arch: Archetype, cls: WeaponClass | 'eagle' | 'trample'): SfxId | null {
  return arch === 'raider' && cls !== 'bow' && cls !== 'javelin' ? 'cloth' : null;
}

/** An enemy's own blow, by its kind (ai/*.ts strike) and body. */
export function strikeSound(kind: string, arch: Archetype): SfxId | null {
  switch (kind) {
    case 'bite': return 'wolf_bite';
    case 'claw': return 'leopard_snarl';
    case 'thrust': return 'swing_spear';
    case 'slash': return 'swing_heavy';
    case 'slam': case 'shockwave': return arch === 'giant' ? 'giant_slam' : 'stone_slam';
    case 'charge': case 'trample': return arch === 'boar' ? 'boar_grunt' : 'hoof_dirt';
    case 'kick': return 'swing_light';
    default: return null;
  }
}

/** The player's own strike: the swing of a blade or a haft, or the loosing of a shot. */
export function swingSound(cls: WeaponClass, heavy: boolean): SfxId {
  if (cls === 'bow') return 'bow_release';
  if (cls === 'javelin') return 'javelin_throw';
  if (cls === 'spear') return 'swing_spear';
  if (cls === 'axe') return 'swing_axe';
  return heavy ? 'swing_heavy' : 'swing_light';
}

/** The player's guard: a parry on the beat, a blow taken on the guard. Both are steel on steel. */
export const GUARD_SOUND: Record<'parry' | 'blocked', SfxId> = { parry: 'parry', blocked: 'parry' };

// ---------------------------------------------------------------- the feet

/** The grounds the opening has under a foot: the corner's six (corner-sound.ts) and the snow of the high pass. */
export type FootGround = Ground | 'snow';

export const STEP_SOUND: Record<FootGround, SfxId> = {
  grass: 'step_grass',
  gravel: 'step_stone',
  stone: 'step_stone',
  road: 'step_dirt',
  water: 'step_water',
  wood: 'step_wood',
  snow: 'step_snow',
};

/** On the horse, snow is heard as the grass under it (there is no hoof in snow yet). */
export const HOOF_ON: Record<FootGround, SfxId> = { ...HOOF_SOUND, snow: 'hoof_grass' };

/** A foot on a ground: on foot or on the horse. */
export function footSound(g: FootGround, mounted: boolean): SfxId {
  return mounted ? HOOF_ON[g] : STEP_SOUND[g];
}

/** The ground under a place, as a foot hears it (corner-sound.ts groundOf, with the snow line). */
export function footGround(s: { deck: boolean; wade: number; snow: number; gravel: number; rock: number; road: number }): FootGround {
  if (s.deck) return 'wood';
  if (s.wade > 0.05) return 'water';
  if (s.snow > 0.5) return 'snow';
  if (s.gravel > 0.5) return 'gravel';
  if (s.rock > 0.5) return 'stone';
  if (s.road > 0.5) return 'road';
  return 'grass';
}

// ---------------------------------------------------------------- the camp by the hour

/**
 * The camp's air at each part of the day: each bed's level, 0 to 1, among the yurts (campNear scales it by the
 * distance). The steppe's own birds and crickets are 0.4 and 0.45 everywhere by day and by night (game.ts); the camp
 * holds its own over them. Its fire is the fire's, heard by its distance (game.ts).
 */
export const CAMP_BY_HOUR: Record<TimePhase, Record<'camp_life' | 'birds_day' | 'crickets_night', number>> = {
  // the herd let out and the birds up
  dawn: { camp_life: 0.35, birds_day: 0.55, crickets_night: 0 },
  // the camp at its work: voices, a churn, an axe
  day: { camp_life: 0.7, birds_day: 0.4, crickets_night: 0 },
  // supper at the fire
  dusk: { camp_life: 0.55, birds_day: 0, crickets_night: 0.45 },
  // late at the fire: a few voices low, the crickets
  night: { camp_life: 0.3, birds_day: 0, crickets_night: 0.6 },
};

const CAMP = POIS.find((p) => p.id === 'camp')!;

/** How far into the camp a place is: 1 among its yurts, 0 from 40 m past its edge. */
export function campNear(x: number, z: number): number {
  const d = Math.hypot(x - CAMP.x, z - CAMP.z) - CAMP.r;
  return Math.min(1, Math.max(0, 1 - d / 40));
}

/** The level of each of the camp's beds at a place and a part of the day, with the steppe's own under it. */
export function campAir(phase: TimePhase, near: number): Record<'camp_life' | 'birds_day' | 'crickets_night', number> {
  const c = CAMP_BY_HOUR[phase];
  const day = phase === 'day' || phase === 'dawn';
  return {
    camp_life: c.camp_life * near,
    birds_day: Math.max(day ? 0.4 : 0, c.birds_day * near),
    crickets_night: Math.max(day ? 0 : 0.45, c.crickets_night * near),
  };
}

/** The music in the camp: its own state, by day and by night. */
export const CAMP_MUSIC: MusicState = 'camp';

// ---------------------------------------------------------------- the screens

/** What a screen's actions sound like (the shop, the bag, the map, the journal, the pause; game.ts). */
export const SCREEN_SOUND: Record<'open' | 'close' | 'tab' | 'buy' | 'equip' | 'confirm' | 'error' | 'tap', SfxId> = {
  open: 'ui_open',
  close: 'ui_close',
  tab: 'ui_tab',
  buy: 'ui_buy',
  equip: 'ui_equip',
  confirm: 'ui_confirm',
  error: 'ui_error',
  tap: 'ui_tap',
};

// ---------------------------------------------------------------- what the story says

type StoryEvent = 'quest:started' | 'quest:step' | 'quest:progress' | 'quest:done' | 'item:gain' | 'tenge:change' | 'level:up' | 'gear:change' | 'discover' | 'player:died';

/**
 * What each thing the story tells the player sounds like (contract.ts GameEvents, logic to presentation), and who
 * plays it: `story` is StorySound below; the rest are played where they happen, by the file named.
 */
export const STORY_SOUND: Record<StoryEvent, { sfx?: SfxId; stinger?: StingerId; by: 'story' | 'combat.ts' | 'game.ts' }> = {
  'quest:started': { stinger: 'quest_start', by: 'story' },
  'quest:step': { sfx: 'quest_tick', by: 'story' },
  'quest:progress': { sfx: 'quest_tick', by: 'story' },
  'quest:done': { stinger: 'quest_done', by: 'story' },
  'item:gain': { sfx: 'pickup', by: 'story' },
  'tenge:change': { sfx: 'coin', by: 'story' },
  'level:up': { stinger: 'level_up', by: 'combat.ts' },
  'gear:change': { sfx: 'ui_equip', by: 'game.ts' },
  discover: { stinger: 'discover', by: 'game.ts' },
  'player:died': { stinger: 'death', by: 'game.ts' },
};

/** The part of the engine StorySound uses. */
interface StoryAudio {
  play(id: SfxId, o?: { vol?: number }): void;
  stinger(id: StingerId): void;
}

/**
 * Plays what the story tells the player. One thing heard at a time: a stinger holds the next 1.2 s (a quest done
 * pays its reward in the same step, and the reward is not heard over it), and a small sound holds 0.25 s.
 */
export class StorySound {
  private quiet = 0;
  private now = 0;
  private offs: Array<() => void> = [];
  private readonly audio: StoryAudio;

  constructor(bus: Emitter<GameEvents>, audio: StoryAudio) {
    this.audio = audio;
    for (const [ev, s] of Object.entries(STORY_SOUND) as Array<[StoryEvent, (typeof STORY_SOUND)[StoryEvent]]>) {
      if (s.by !== 'story') continue;
      this.offs.push(bus.on(ev, (e: unknown) => {
        // money spent is not a reward
        if (ev === 'tenge:change' && (e as { amount: number }).amount <= 0) return;
        this.sound(s.sfx, s.stinger);
      }));
    }
  }

  /** The clock, seconds (game.ts calls it each frame). */
  update(dt: number): void {
    this.now += dt;
  }

  private sound(sfx: SfxId | undefined, stinger: StingerId | undefined): void {
    if (stinger) {
      // two stingers in one step (a quest done, the next begun): the first is heard
      if (this.now < this.quiet - 1) return;
      this.audio.stinger(stinger);
      this.quiet = this.now + 1.2;
    } else if (sfx && this.now >= this.quiet) {
      this.audio.play(sfx, { vol: 0.7 });
      this.quiet = this.now + 0.25;
    }
  }

  dispose(): void {
    for (const off of this.offs) off();
    this.offs = [];
  }
}
