// The stuck scan's world (order 1.2): the game's own solid world, rider and horse, built under plain
// node from a source tree (this repo's src/, or the control's at .control/src/src), and the one trial
// the scan runs on a spot: hold the stick one way for four seconds and see whether the rider gets two
// metres. Nothing here is the game's; everything it moves is. It reads the game and changes nothing.
//
// The rider is the game's own Player, updated each frame by Player.update with a held stick, as the
// game does it: the same KinematicCharacterController, capsules, speeds, gravity, steps and slopes,
// and mounted, the same Steed.drive, brink sense, look ahead, slide and wedge-and-thread through trees.
// The horse's body is the rider's capsule enlarged, as V1 has it, with the chest and croup order 2.1e
// gave it (src/core/physics.ts, src/actors/player.ts). Where the tree's steed wears the body of
// public/horse/ (order 2.7), its files are read from that tree's disk, as the game fetches them.

import { existsSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';

export const TRIAL = {
  /** Seconds a try lasts. */
  seconds: 4,
  /** Metres from the spot that count as leaving it. */
  gain: 2,
  /** The game's fixed step under ?media (tools/media/init.js). */
  dt: 1 / 60,
  /** Grid spacing of the scan, metres. */
  cell: 2,
};

/** The eight ways out, as world (x, z) unit vectors, starting north. */
export const DIRS = Array.from({ length: 8 }, (_, i) => {
  const a = (i / 8) * Math.PI * 2;
  return { name: ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'][i], x: Math.sin(a), z: -Math.cos(a) };
});

/** A stub of the engine: three objects are made but never drawn. */
function stubEngine(Q, tier) {
  return { quality: Q[tier], castShadow() {}, scene: { add() {} } };
}

/**
 * A tree whose steed wears the finished body (order 2.7 on) will not make a Steed until the body's
 * three files are read. The game fetches them from its page; here they are read from the same tree's
 * public/horse/ and handed over as the game's loader hands them. A tree from before that body (the
 * control) has no such module, and nothing is read.
 */
async function horseFromDisk(src) {
  if (!existsSync(join(src, 'actors/horse-body.ts'))) return;
  const mod = (p) => import(pathToFileURL(join(src, p)).href);
  const [{ HORSE_FILES, useHorseFiles }, { parseHorseGlb }] = await Promise.all([mod('actors/horse-body.ts'), mod('actors/horse-glb.ts')]);
  useHorseFiles(HORSE_FILES.map((name) => {
    const bytes = readFileSync(join(src, '..', 'public', 'horse', name));
    return parseHorseGlb(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  }));
}

/**
 * Build the game's world from `src` (the folder holding core/, world/, play/, actors/) the way
 * game.ts and tests/world-fixture.ts do. Every prop collider is tagged with the Props method (and
 * line) that made it, so a trap can say what it is next to.
 */
export async function buildWorld(src, tier = 'high') {
  const mod = (p) => import(pathToFileURL(join(src, p)).href);
  const [{ Physics, GROUP }, { QUALITIES }, { Flora }, layout, { Props }, { addSolids }, sg, { Player }, { Steed }, placements] =
    await Promise.all([
      mod('core/physics.ts'), mod('core/engine.ts'), mod('world/flora.ts'), mod('world/layout.ts'),
      mod('world/props.ts'), mod('play/solids.ts'), mod('play/safe-ground.ts'), mod('actors/player.ts'),
      mod('actors/steed.ts'), mod('play/placements.ts'),
    ]);
  const zone = layout.getZone();
  const engine = stubEngine(QUALITIES, tier);
  const flora = new Flora(zone, engine);
  await horseFromDisk(src);

  // name each prop collider by the Props method that pushed it (read from the call stack)
  const proto = Props.prototype;
  const orig = { cylCol: proto.cylCol, boxCol: proto.boxCol };
  const made = [];
  const tagged = (fn) => function (...a) {
    const n = this.colliders.length;
    fn.apply(this, a);
    const line = new Error().stack.split('\n')[2] ?? '';
    const m = /at (?:Props\.)?([\w$]+) .*props\.ts:(\d+)/.exec(line);
    for (let i = n; i < this.colliders.length; i++) made.push([this.colliders[i], m ? `${m[1]} (props.ts:${m[2]})` : 'prop']);
  };
  if (orig.cylCol) proto.cylCol = tagged(orig.cylCol);
  if (orig.boxCol) proto.boxCol = tagged(orig.boxCol);
  let props;
  try {
    props = new Props(zone, engine);
  } finally {
    if (orig.cylCol) proto.cylCol = orig.cylCol;
    if (orig.boxCol) proto.boxCol = orig.boxCol;
  }
  const names = new Map(made);

  const physics = await Physics.create();
  const ground = (x, z) => {
    const h = zone.heightAt(x, z);
    const d = props.deckAt(x, z);
    return d !== undefined && d > h ? d : h;
  };
  const water = (x, z) => (props.deckAt(x, z) !== undefined ? 0 : zone.waterDepthAt(x, z));
  addSolids(physics, { zone, placed: flora.placed, props: props.colliders, ground });
  const surface = sg.surfaceGround(physics, ground, water);

  // what is near: every solid the scan can name, as a 2D shape
  const near = [];
  for (const c of props.colliders) {
    const what = c.kind === 'mesh' ? 'bridge (props.ts mesh)' : names.get(c) ?? 'prop';
    if (c.kind === 'cyl') near.push({ what, kind: 'cyl', x: c.x, z: c.z, r: c.r });
    else if (c.kind === 'box') near.push({ what, kind: 'box', x: c.x, z: c.z, hx: c.hx, hz: c.hz, yaw: c.yaw });
    else if (c.verts) for (let i = 0; i < c.verts.length; i += 3 * 8) near.push({ what, kind: 'cyl', x: c.verts[i], z: c.verts[i + 2], r: 0 });
  }
  for (const p of flora.placed) near.push({ what: p.kind === 'rock' ? 'boulder' : `tree (${p.kind})`, kind: 'cyl', x: p.x, z: p.z, r: p.r });
  for (const b of placements.BUTTS ?? []) near.push({ what: 'archery butt', kind: 'box', x: b.x, z: b.z, hx: 0.62, hz: 0.16, yaw: b.yaw });

  return { src, zone, flora, props, physics, GROUP, ground, water, surface, sg, Player, Steed, engine, near, HALF: layout.HALF, getPoi: layout.getPoi };
}

/** The nearest named solid to (x, z) and how far its edge is, or the land itself. */
export function nearestThing(w, x, z, within = 8) {
  let best = null;
  let bd = within;
  for (const s of w.near) {
    let d;
    if (s.kind === 'cyl') d = Math.hypot(s.x - x, s.z - z) - s.r;
    else {
      // into the box's frame (yaw about +y, as Object3D.rotation.y)
      const dx = x - s.x;
      const dz = z - s.z;
      const c = Math.cos(s.yaw);
      const n = Math.sin(s.yaw);
      const lx = c * dx - n * dz;
      const lz = n * dx + c * dz;
      d = Math.hypot(Math.max(0, Math.abs(lx) - s.hx), Math.max(0, Math.abs(lz) - s.hz));
    }
    if (d < bd) {
      bd = d;
      best = s.what;
    }
  }
  if (Math.abs(x) > w.HALF - 4 || Math.abs(z) > w.HALF - 4) {
    const de = w.HALF + 1.5 - Math.max(Math.abs(x), Math.abs(z));
    if (de < bd) return { what: 'edge wall', dist: Math.max(0, de) };
  }
  return best ? { what: best, dist: Math.max(0, bd) } : { what: 'the land (no solid within 8 m)', dist: null };
}

/** A held stick: what Player.update reads from Input. */
class Stick {
  moveX = 0;
  moveY = 0;
  jump = false;
  pressed = new Set();
  held() { return false; }
  hit(b) { return b === 'jump' && this.jump; }
}

/** The camera as Player.update reads it: looking north, third person. */
function stubRig() {
  return { yaw: 0, pitch: -0.1, fp: 0, bodyYaw: 0, view: 0, wantFirst: false, wantAim: false, aimDir(v) { return v.set(0, 0, -1); } };
}

/** The game's rider and horse in world `w`, ready for trials. */
export function makeRider(w) {
  const player = new w.Player(w.engine, w.physics, 'coat_blue', { tall: () => 0, water: (x, z) => w.water(x, z) });
  const steed = new w.Steed(w.engine, (x, z) => w.ground(x, z));
  player.steed = steed;
  // the game wires the horse's brink sense to the terrain (game.ts wireAudio)
  player.groundAt = (x, z) => w.zone.heightAt(x, z);
  return { w, player, steed, stick: new Stick(), rig: stubRig(), mode: 'foot' };
}

function setMode(r, mode) {
  if (r.mode === mode) return;
  const { player, steed } = r;
  if (mode === 'mounted') {
    steed.x = player.pos.x;
    steed.y = player.pos.y;
    steed.z = player.pos.z;
    player.mount();
  } else {
    player.dismount();
  }
  r.mode = mode;
}

/**
 * One try: put the rider (mode 'foot' or 'mounted') on the spot at rest, facing `dir`, hold the stick
 * that way (and press jump every frame if `jump`) for TRIAL.seconds. Returns the seconds it took to get
 * TRIAL.gain metres from the spot, or -1 if it never did.
 */
export function trial(r, mode, x, z, dir, jump = false) {
  const { w, player, steed, stick, rig } = r;
  setMode(r, mode);
  const y = w.ground(x, z);
  const yaw = Math.atan2(dir.x, dir.z);
  // a fresh start: nothing carried over from the last try
  player.teleport(x, y + (mode === 'mounted' ? 0.05 : 0.1), z, yaw);
  player.setUnderground(false);
  for (const k of ['wedgeT', 'threadT', 'balkT', 'balkCd', 'brinkCd', 'coyote', 'dashT']) if (k in player) player[k] = 0;
  player.knock?.set?.(0, 0, 0);
  player.stamina = player.maxStamina;
  player.alive = true;
  player.frozen = false;
  if (mode === 'mounted') {
    Object.assign(steed, { x, y, z, yaw, speed: 0, yawRate: 0, air: 0, vy: 0, rearT: 0, stamina: steed.maxStamina, winded: false });
  }
  stick.moveX = dir.x;
  stick.moveY = -dir.z;
  stick.jump = jump;
  const frames = Math.round(TRIAL.seconds / TRIAL.dt);
  const g2 = TRIAL.gain * TRIAL.gain;
  for (let f = 1; f <= frames; f++) {
    player.update(TRIAL.dt, stick, rig);
    // the horse's own frame, as game.ts runs it after the rider's: his jump's arc (steed.ts update) lives there.
    // Without it a jump rose at 6.4 m/s for good: unseen while a horse shut in a pen stood dead at its wall, but
    // once he kept his pace along it (V2-FINISH 6, ALONG) he reached a trot, jumped, and rose out over 3.5 m walls
    if (mode === 'mounted') steed.update(TRIAL.dt, false);
    const dx = player.pos.x - x;
    const dz = player.pos.z - z;
    if (!Number.isFinite(dx) || !Number.isFinite(dz)) return -1;
    if (dx * dx + dz * dz >= g2) return f * TRIAL.dt;
  }
  return -1;
}

/**
 * The verdict on a spot for a mode: free (with the way and seconds) or a trap. The eight ways are
 * tried walking (or riding) first; only if none gets out are they tried again jumping.
 */
export function judge(r, mode, x, z) {
  for (const jump of [false, true]) {
    for (const d of DIRS) {
      const t = trial(r, mode, x, z, d, jump);
      if (t >= 0) return { trap: false, way: d.name, jump, t };
    }
  }
  return { trap: true };
}
