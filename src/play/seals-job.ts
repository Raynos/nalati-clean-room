// The seals' chapters in the game (stage 7, chapters 10 to 12): each chapter's beats are a pure class (host-ridge.ts
// for chapter 10, ...); this stages them. It says each beat on the screen, tells the Host when to keep its line, and
// turns it onto the rider when the beat says so. The game makes one and hands in the rider each frame.

import type { Logic } from '../game/logic.ts';
import type { Actor } from '../game/ai/types.ts';
import { MODE } from '../game/ai/common.ts';
import { HOST } from '../game/ai/riders.ts';
import { BESIDE, HostRidge } from './host-ridge.ts';
import type { AudioEngine } from '../audio/audio.ts';
import { ActSound } from './act-sound.ts';

export interface SealsHost {
  logic: Logic;
  hud: { banner(kind: string, text: string, sub?: string, big?: boolean): void };
  audio: Pick<AudioEngine, 'play' | 'stinger'>;
  sky: { phase: string };
  enc: { actors: readonly Actor[] };
}

export interface SealsRider { x: number; z: number; mounted: boolean }

/** Chapter 10's events on the screen: [kind, text]. */
const RIDGE_SAID: Record<string, [string, string]> = {
  beside: ['The Host on the Ridge', 'The Host rides past along the ridge. Hold him beside it, and do not strike'],
  near: ['The Host', 'The dead are going by. Hold him'],
  turn: ['The Host turns', 'Meet it in passes at a gallop: the lance head on, the javelin thrown ahead'],
  fight: ['The Host', 'Meet it in passes at a gallop: the lance head on, the javelin thrown ahead'],
};

export class SealsJob {
  readonly ridge: HostRidge;
  private readonly host: SealsHost;
  private readonly seen: Array<{ x: number; z: number; onLine: boolean }> = [];
  private turnAt: { x: number; z: number } | null = null;
  /** the chapters' events and the Host's riding, heard (act-sound.ts; tests/seals-sound.test.ts) */
  readonly sound: ActSound;
  private readonly riding: Actor[] = [];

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
  }

  update(dt: number, r: SealsRider): void {
    const night = this.host.sky.phase === 'night';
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
  }
}
