// The move down in the game (order 7.5): MoveDown (src/game/move.ts) staged with bodies of the cast, the storm
// held over it, its signs said on the screen, and its state kept in the save as its own blob ('move').
//
//  - The herd are horses of the cast's own, bare, stepped by the gait model at the field's speed; a foal is the
//    horse's body made small (as the flock's foal, flock-job.ts).
//  - The loads ride on horses of the cast in their tack, one load to a horse: the stand-in until the camel is
//    made (order 5.13a). What a load looks like on its beast is the Fable lane's (notes-for-fable.md).
//  - The camp's two riders are the far-bank rider's body on horses of the cast.
//  - The storm is over the move from its first frame to the camp's arrival: the weather reads the move's blob
//    (skylife.ts, Weather.moveStorm; order 7.6). Each stroke of thunder is a flash and a crack where it falls (the
//    weather's own flashAt: the sky lights and what is near is scared).
//  - The blob is written each second and at every change of phase. Read back mid-move, the move resumes where it
//    was, the player on foot beside the lead beast with his horse beside him (7.7; docs/SAVES.md). Read back
//    once it is done, the road camp stands as it was left: the loads that came, roped at their households'
//    places, and the mares that came grazing at the bed; what was lost is not there.
//
// Until chapter 12 is built (order 7.7) the move is begun only by a door fixture (tools/fixtures: move-down) through
// Game.startJob('move').

import { type SiteId, currentSite, setSite } from '../game/site.ts';
import { MoveDown, MOVE, MARES, roadCamp, type MoveSave, type MoveWorld, type Via } from '../game/move.ts';
import type { HorseMember, PersonMember } from './cast.ts';

const FOAL = 0.62;
const ease = (v: number, to: number, rate: number, dt: number): number => v + (to - v) * Math.min(1, rate * dt);

/** What the move needs of the game to be played in it. */
export interface MoveGame {
  physics: MoveWorld['physics'];
  player: {
    pos: { x: number; y: number; z: number };
    vel: { x: number; z: number };
    mounted: boolean;
    yaw: number;
    teleport(x: number, y: number, z: number, yaw?: number): void;
    mount(): void;
    dismount(thrown?: boolean): void;
  };
  steed: { x: number; y: number; z: number; yaw: number; speed: number; visible: boolean };
  world: {
    ground(x: number, z: number): number;
    wade(x: number, z: number): number;
    props: { deckAt(x: number, z: number): number | undefined };
    surface(x: number, z: number): { tall: number };
    sky: { phase: string };
  };
  weather: {
    field: { scentFactor(fx: number, fz: number, tx: number, tz: number): number };
    flashAt(x: number, z: number, riderX: number, riderZ: number): void;
  };
  cast: {
    horse(at: { x: number; z: number; yaw?: number }, coat?: undefined, tacked?: boolean): Promise<HorseMember>;
    person(name: string, at: { x: number; z: number; yaw?: number }, o?: { on?: HorseMember | null }): Promise<PersonMember>;
  };
  logic: { getBlob<T>(key: string): T | undefined; setBlob(key: string, value: unknown): void; keep(key: string, value: string, days: number): void; kept(key: string): string | undefined; hasFlag(flag: string): boolean };
  director: { setSite(site: SiteId): void };
  hud: { banner(kind: string, text: string, sub?: string, big?: boolean): void };
  audio: { play(id: 'thunder_near' | 'thunder_far', o?: { x?: number; y?: number; z?: number; vol?: number }): void };
  rig: { yaw: number; pitch: number };
}

export interface StagedMove {
  job: MoveDown;
  update(dt: number): void;
  /** the player on foot beside the lead beast, his horse beside him (a resume), or at the high camp (a start) */
  place(): void;
  /** the camp stays (camp:stays): its loads are off and it is pitched at the road camp */
  readonly stays: boolean;
  dispose(): void;
}

/** The words of a sign, by its cause. */
const SIGN: Record<'brink' | 'behind' | 'storm', (names: string) => [string, string]> = {
  brink: (n) => ['The drop', `Easy by the edge: ${n} is near it`],
  behind: (n) => ['Left behind', `${n} is falling back`],
  storm: (n) => ['The river is up', n ? `Gather ${n} before the camp reaches it` : 'Bring them all to the water together'],
};

/** Begin the move (a fresh one by a crossing, or the one the save keeps) and stage it. */
export async function startMoveJob(game: MoveGame, o: { seed?: number; via?: Via; kept?: MoveSave | null } = {}): Promise<StagedMove> {
  const { player, steed, world, cast, logic } = game;
  const kept = o.kept ?? null;
  const via: Via = kept?.via ?? o.via ?? 'bridge';
  const job = new MoveDown({
    physics: game.physics,
    ground: (x, z) => world.ground(x, z),
    water: (x, z) => (world.props.deckAt(x, z) !== undefined ? 0 : world.wade(x, z)),
    deck: (x, z) => world.props.deckAt(x, z) !== undefined,
    tall: (x, z) => world.surface(x, z).tall,
    scent: (fx, fz, tx, tz) => game.weather.field.scentFactor(fx, fz, tx, tz),
    light: () => (world.sky.phase === 'night' ? 0.7 : 1),
  }, via, kept?.seed ?? o.seed ?? 1);
  if (kept) job.load(kept);
  const names = new Map(MARES.map((m) => [m.name, m]));

  // the herd: horses of the cast's own, bare
  for (const h of job.herd) {
    const a = h.animal;
    const m = await cast.horse({ x: a.x, z: a.z, yaw: a.yaw }, undefined, false);
    if (h.dam) m.body.root.scale.setScalar(FOAL);
    m.mind = (b) => {
      b.x = a.x;
      b.z = a.z;
      b.yaw = a.yaw;
      b.speed = a.speed;
      b.visible = h.state !== 'lost';
      b.attend = a.panic > 0 ? { x: job.thunder.x, y: world.ground(job.thunder.x, job.thunder.z) + 1, z: job.thunder.z } : null;
    };
  }
  // the loads, each on a horse in its tack (the camel's stand-in)
  const packs: HorseMember[] = [];
  for (const l of job.loads) {
    const m = await cast.horse({ x: l.x, z: l.z, yaw: l.yaw }, undefined, true);
    packs.push(m);
    let px = l.x, pz = l.z;
    m.mind = (b, dt) => {
      const sp = dt > 0 ? Math.hypot(l.x - px, l.z - pz) / dt : 0;
      px = l.x;
      pz = l.z;
      b.x = l.x;
      b.z = l.z;
      b.yaw = l.yaw;
      b.speed = ease(b.speed, Math.min(4, sp), 6, dt);
      // a load lies at its place until it is roped; lost, its beast is not in the string
      b.visible = l.state !== 'lost';
    };
  }
  // the camp's two riders
  for (const q of job.riders) {
    const s = q.source;
    const horse = await cast.horse({ x: s.x, z: s.z, yaw: q.yaw }, undefined, true);
    horse.mind = (b) => {
      b.x = s.x;
      b.z = s.z;
      b.yaw = q.yaw;
      b.speed = q.speed;
    };
    await cast.person('far-rider', { x: s.x, z: s.z, yaw: q.yaw }, { on: horse });
  }

  const place = (): void => {
    if (player.mounted) player.dismount();
    let x: number, z: number, yaw: number;
    if (job.phase === 'load') {
      const e = { x: MOVE.ropeReach + 2, z: 0 };
      x = job.loads[0].x + e.x;
      z = job.loads[0].z + e.z;
      yaw = Math.PI;
    } else {
      // beside the lead beast, on foot; his horse beside him
      const lead = job.loads.find((l) => l.slot === 0 && l.state !== 'lost') ?? job.loads[0];
      const at = job.route.at(Math.max(0, lead.s));
      x = lead.x - at.dz * 3;
      z = lead.z + at.dx * 3;
      yaw = Math.atan2(at.dx, at.dz);
    }
    const y = world.ground(x, z);
    player.teleport(x, y + 0.1, z, yaw);
    steed.x = x - Math.sin(yaw) * 2.6;
    steed.z = z - Math.cos(yaw) * 2.6;
    steed.y = world.ground(steed.x, steed.z);
    steed.yaw = yaw;
    steed.speed = 0;
    steed.visible = true;
    if (job.phase === 'load') player.mount();
    player.yaw = yaw;
    game.rig.yaw = yaw + Math.PI;
    game.rig.pitch = -0.12;
  };

  const keep = (): void => logic.setBlob('move', job.save());
  // the blob at once: the storm comes in with the move (the weather reads it)
  keep();
  let keepT = 0, seen = job.events.length, phase = job.phase, unloaded = false;
  const rin = { x: 0, z: 0, vx: 0, vz: 0, mounted: false };
  const nameOf = (id: string): string => job.herd.find((h) => h.id === id)?.name ?? id;

  return {
    job,
    place,
    get stays() {
      return unloaded;
    },
    update(dt) {
      rin.x = player.pos.x;
      rin.z = player.pos.z;
      rin.mounted = player.mounted;
      rin.vx = player.mounted ? Math.sin(steed.yaw) * steed.speed : player.vel.x;
      rin.vz = player.mounted ? Math.cos(steed.yaw) * steed.speed : player.vel.z;
      job.step(dt, rin);
      // what happened, said
      for (; seen < job.events.length; seen++) {
        const e = job.events[seen];
        if (e.type === 'thunder') {
          game.weather.flashAt(e.x, e.z, player.pos.x, player.pos.z);
          game.audio.play(Math.hypot(e.x - player.pos.x, e.z - player.pos.z) < 60 ? 'thunder_near' : 'thunder_far', { x: e.x, y: world.ground(e.x, e.z) + 2, z: e.z });
        } else if (e.type === 'sign') {
          const [kind, text] = SIGN[e.why](e.ids.map(nameOf).join(', '));
          game.hud.banner(kind, text, '', false);
        } else if (e.type === 'lost') game.hud.banner('Lost', `${nameOf(e.id)} is gone`, e.why === 'brink' ? 'over the edge' : e.why === 'behind' ? 'left behind' : 'into the storm', false);
        else if (e.type === 'leave') game.hud.banner('The camp moves', e.lost.length ? `${e.lost.length} loads left behind` : 'Everything is roped', '', false);
        else if (e.type === 'done') {
          const s = job.save();
          // the camp stands at the road camp from now on (order 6.4's one site, kept in the save)
          setSite(game.logic, 'road');
          game.director.setSite('road');
          game.hud.banner('The road camp', `${s.mares.length} mares brought down`, s.mares.filter((n) => names.has(n)).join(', '), true);
        }
      }
      // the camp stays (order 8.4: the flag camp:stays, set when the Khan falls): the loads come off their beasts and
      // the camp is pitched where it stands, at the road camp. A placeholder: the pack beasts stand bare where they
      // were roped (the loads off and the yurts going up are the Fable lane's, notes-for-fable.md)
      if (!unloaded && job.phase === 'done' && logic.hasFlag('camp:stays')) {
        unloaded = true;
        for (const m of packs) m.body.setTack(false);
        if (currentSite(logic) !== 'road') {
          setSite(logic, 'road');
          game.director.setSite('road');
        }
      }
      keepT += dt;
      if (keepT >= 1 || job.phase !== phase) {
        keepT = 0;
        phase = job.phase;
        keep();
      }
    },
    dispose() {
      job.dispose();
    },
  };
}

/** The road camp a finished move left, as the save reads it (null while no move is done). */
export const roadCampOf = (logic: { getBlob<T>(key: string): T | undefined }): ReturnType<typeof roadCamp> => roadCamp(logic.getBlob<MoveSave>('move'));
