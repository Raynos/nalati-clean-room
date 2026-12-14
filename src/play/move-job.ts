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
//
// The summer's moves (order 8.7; src/play/summer-camp.ts) are staged here too, under their own blob (summer.ts
// SUMMER_BLOB): up to the high camp and back down, calm. Each puts away the move staged before it (dispose), so the
// camp's beasts stand once, where the camp is.

import { type SiteId, currentSite, setSite } from '../game/site.ts';
import { DOWN, MoveDown, MOVE, MARES, roadCamp, tripOf, type MoveSave, type MoveWorld, type Trip, type Via } from '../game/move.ts';
import { SUMMER_BLOB } from '../game/summer.ts';
import type { HorseCoat } from '../actors/horse-body.ts';
import { HorseHerd } from '../actors/horse-herd.ts';
import { newAnim } from '../actors/quadruped.ts';
import type { Engine } from '../core/engine.ts';
import type { HorseMember, PersonMember } from './cast.ts';
import { packLoad } from './pack-loads.ts';

/**
 * On the phone a horse of the herd or the string past this from the camera is drawn in the wild herd's body
 * (instanced, striding the cheap way), not his own: the move's 24 bodies were some 400k triangles, scene and shadow,
 * on the climb (the load lane, the phone's draw check). A far pack horse is drawn bare, his load with his own body.
 */
const FAR_PHONE = 18;
/**
 * On the phone the camp's two riders past this from the camera are their horses in the far herd's body (in tack),
 * and the riders are not drawn: a figure on a horse of his own is some ten draws, and the move staged at the high
 * camp cost a lens looking north from the Forty's mound, 230 m off, 14 to 28 draws (the budget lane, the phone's
 * draw check). At that reach a rider is a few pixels across.
 */
const FAR_RIDERS_PHONE = 120;
/** The camp riders' horses' coat in the far herd: the horse body's own, which they wear near. */
const RIDER_COAT: HorseCoat = { coat: 0x7a4526, points: 0x15100d, white: 0 };

const FOAL = 0.62;
/**
 * The mares' coats, as their names say: qula dun, aq bas a white head, qara black, qasqa blazed, sary yellow, tory
 * bay, kok grey, ala piebald. A foal has her dam's. (The body has no patched coat yet: Ala is pale with black points.)
 */
const MARE_COATS: Record<string, HorseCoat> = {
  kerqula: { coat: 0x8c7458, points: 0x2a2018, white: 0.1 },
  aqbas: { coat: 0x7a4526, points: 0x15100d, white: 1 },
  qaraqasqa: { coat: 0x1c1a1b, points: 0x0a0909, white: 0.85 },
  sarytory: { coat: 0xa8743a, points: 0x1c1512, white: 0.2 },
  torybie: { coat: 0x7a4526, points: 0x15100d, white: 0 },
  kokbie: { coat: 0xb9b6b0, points: 0x4a4848, white: 0.2 },
  ala: { coat: 0xd8d2c4, points: 0x1c1a1b, white: 0.9 },
  qasqa: { coat: 0x9a5a2c, points: 0x8a5028, white: 0.9 },
};
/** The pack beasts' coats down the string. */
const PACK_COATS: HorseCoat[] = [
  { coat: 0x7a4526, points: 0x15100d, white: 0.3 }, { coat: 0xc8a46a, points: 0x1c1512, white: 0.2 }, { coat: 0x3a2a22, points: 0x0e0b0a, white: 0.35 },
  { coat: 0x9c8468, points: 0x2a2018, white: 0.3 }, { coat: 0x5c3a28, points: 0x241812, white: 0.6 },
];
const ease = (v: number, to: number, rate: number, dt: number): number => v + (to - v) * Math.min(1, rate * dt);

/** What the move needs of the game to be played in it. */
export interface MoveGame {
  physics: MoveWorld['physics'];
  /** the far horses' herd body (on the phone) is drawn with it */
  engine?: Engine;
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
    horse(at: { x: number; z: number; yaw?: number }, coat?: HorseCoat, tacked?: boolean): Promise<HorseMember>;
    person(name: string, at: { x: number; z: number; yaw?: number }, o?: { on?: HorseMember | null }): Promise<PersonMember>;
    remove(m: HorseMember | PersonMember): void;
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

/**
 * Begin the move (a fresh one by a crossing, or the one the save keeps) and stage it. `trip`: a summer's move (order
 * 8.7; the move down when none); `arrive`: the camp went without the player, and is staged in at the camp it went to.
 */
export async function startMoveJob(game: MoveGame, o: { seed?: number; via?: Via; kept?: MoveSave | null; trip?: Trip; arrive?: boolean } = {}): Promise<StagedMove> {
  const { player, steed, world, cast, logic } = game;
  const kept = o.kept ?? null;
  const via: Via = kept?.via ?? o.via ?? 'bridge';
  const trip = kept ? tripOf(kept) : o.trip ?? DOWN;
  /** its blob in the save: chapter 12's move keeps its own ('move', read by the chapter and the parley) */
  const blob = trip.kind === 'summer' ? SUMMER_BLOB : 'move';
  /** what is staged, put away when the next move is (a summer's move, order 8.7) */
  const members: Array<HorseMember | PersonMember> = [];
  const job = new MoveDown({
    physics: game.physics,
    ground: (x, z) => world.ground(x, z),
    water: (x, z) => (world.props.deckAt(x, z) !== undefined ? 0 : world.wade(x, z)),
    deck: (x, z) => world.props.deckAt(x, z) !== undefined,
    tall: (x, z) => world.surface(x, z).tall,
    scent: (fx, fz, tx, tz) => game.weather.field.scentFactor(fx, fz, tx, tz),
    light: () => (world.sky.phase === 'night' ? 0.7 : 1),
  }, via, kept?.seed ?? o.seed ?? 1, trip);
  if (kept) job.load(kept);
  else if (o.arrive) job.arrive();
  const names = new Map(MARES.map((m) => [m.name, m]));

  // on the phone the far horses are the herd's body (FAR_PHONE): one instanced herd bare, one in tack
  const engine = game.engine?.quality?.tier === 'phone' ? game.engine : null;
  const cam = engine?.camera.position ?? null;
  const far = (x: number, z: number, reach = FAR_PHONE): boolean => !!cam && Math.hypot(x - cam.x, z - cam.z) > reach;
  // (made at the first frame: the herd's body reads the horse's file, which the cast's first horse has loaded)
  let farHerds: { bare: HorseHerd; tack: HorseHerd } | null = null;
  const farOf: Array<{ m: HorseMember; herd: 'bare' | 'tack'; coat: HorseCoat; scale: number; shown: () => boolean; reach?: number }> = [];
  const farAnim = newAnim();
  /** which horse each slot of the two far herds holds (a slot given another horse is given his coat) */
  const slotOf = { bare: [] as HorseMember[], tack: [] as HorseMember[] };
  const drawFar = (): void => {
    if (!engine) return;
    if (!farHerds) {
      farHerds = { bare: new HorseHerd(job.herd.length, engine), tack: new HorseHerd(job.loads.length + job.riders.length, engine, { tack: true }) };
      engine.scene.add(farHerds.bare.mesh, farHerds.tack.mesh);
    }
    const n = { bare: 0, tack: 0 };
    for (let i = 0; i < farOf.length; i++) {
      const f = farOf[i], m = f.m;
      if (!f.shown() || !far(m.x, m.z, f.reach) || !m.gait) continue;
      const herd = farHerds[f.herd], k = n[f.herd]++;
      if (slotOf[f.herd][k] !== m) {
        slotOf[f.herd][k] = m;
        herd.setCoat(k, f.coat, (i * 0.37) % 1);
      }
      const g = m.gait;
      farAnim.phase = g.ridePhase;
      farAnim.gait = g.number;
      farAnim.head = m.speed < 0.5 ? -0.5 : 0.3;
      herd.place(k, m.x, world.ground(m.x, m.z), m.z, m.yaw, f.scale);
      herd.setStride(k, g, farAnim, m.speed);
    }
    for (const k of ['bare', 'tack'] as const) {
      farHerds[k].count = n[k];
      farHerds[k].commit();
    }
  };

  // the herd: horses of the cast's own, bare
  for (const h of job.herd) {
    const a = h.animal;
    const coat = MARE_COATS[(h.dam || h.id).split(':')[1]];
    const m = await cast.horse({ x: a.x, z: a.z, yaw: a.yaw }, coat, false);
    members.push(m);
    if (h.dam) m.body.root.scale.setScalar(FOAL);
    farOf.push({ m, herd: 'bare', coat, scale: h.dam ? FOAL : 1, shown: () => h.state !== 'lost' });
    m.mind = (b) => {
      b.x = a.x;
      b.z = a.z;
      b.yaw = a.yaw;
      b.speed = a.speed;
      b.visible = h.state !== 'lost' && !far(a.x, a.z);
      b.attend = a.panic > 0 ? { x: job.thunder.x, y: world.ground(job.thunder.x, job.thunder.z) + 1, z: job.thunder.z } : null;
    };
  }
  // the loads, each on a horse in its tack (the camel's stand-in)
  const packs: HorseMember[] = [];
  const carried: Array<{ visible: boolean }> = [];
  for (const l of job.loads) {
    const coat = PACK_COATS[packs.length % PACK_COATS.length];
    const m = await cast.horse({ x: l.x, z: l.z, yaw: l.yaw }, coat, true);
    members.push(m);
    // (his load on his back: the felts, the lattice and poles, the door and crown ring, the anvil, the chests)
    carried.push(packLoad(m.body, l.what, (packs.length * 0.37) % 1));
    farOf.push({ m, herd: 'tack', coat, scale: 1, shown: () => l.state !== 'lost' });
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
      b.visible = l.state !== 'lost' && !far(l.x, l.z);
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
      // (far on the phone: his horse in the far herd's body, and he goes with his horse's body, cast.ts)
      b.visible = !far(s.x, s.z, FAR_RIDERS_PHONE);
    };
    farOf.push({ m: horse, herd: 'tack', coat: RIDER_COAT, scale: 1, shown: () => true, reach: FAR_RIDERS_PHONE });
    members.push(horse, await cast.person('far-rider', { x: s.x, z: s.z, yaw: q.yaw }, { on: horse }));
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

  const keep = (): void => logic.setBlob(blob, job.save());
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
      drawFar();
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
          // the camp stands where it went from now on (order 6.4's one site, kept in the save)
          setSite(game.logic, trip.to);
          game.director.setSite(trip.to);
          if (trip.kind === 'summer') game.hud.banner(trip.to === 'high' ? 'The high camp' : 'The road camp', 'The camp is in', `${s.mares.length} mares ${trip.to === 'high' ? 'up on the Sky Meadow' : 'down by the bridge'}`, true);
          else game.hud.banner('The road camp', `${s.mares.length} mares brought down`, s.mares.filter((n) => names.has(n)).join(', '), true);
        }
      }
      // the camp stays (order 8.4: the flag camp:stays, set when the Khan falls): the loads come off their beasts and
      // the camp is pitched where it stands, at the road camp. A placeholder: the pack beasts stand bare where they
      // were roped (the loads off and the yurts going up are the Fable lane's, notes-for-fable.md)
      if (!unloaded && job.phase === 'done' && logic.hasFlag('camp:stays')) {
        unloaded = true;
        for (const m of packs) m.body.setTack(false);
        for (const c of carried) c.visible = false;
        // (a summer's move stands it where it went; chapter 12's, at the road camp until the summer moves it, 8.7)
        if (currentSite(logic) !== trip.to && (trip.kind === 'summer' || !logic.getBlob(SUMMER_BLOB))) {
          setSite(logic, trip.to);
          game.director.setSite(trip.to);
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
      if (farHerds) for (const h of [farHerds.bare, farHerds.tack]) h.mesh.removeFromParent();
      for (const m of members) cast.remove(m);
      members.length = 0;
    },
  };
}

/** The road camp a finished move left, as the save reads it (null while no move is done). */
export const roadCampOf = (logic: { getBlob<T>(key: string): T | undefined }): ReturnType<typeof roadCamp> => roadCamp(logic.getBlob<MoveSave>('move'));
