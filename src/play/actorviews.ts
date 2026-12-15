// What enemies look like: one view per simulated Actor. Beasts are instances
// of GPU-animated quadrupeds; people are skinned figures; riders are a person
// seated on a horse instance.

import * as THREE from 'three';
import type { Engine } from '../core/engine.ts';
import { clamp, damp } from '../core/math.ts';
import type { Actor } from '../game/ai/types.ts';
import type { Archetype } from '../game/contract.ts';
import { Gait } from '../actors/gait.ts';
import { BEAST_COATS, BOAR, HORSE_COATS, LEOPARD, QuadMesh, WOLF, gaitForSpeed, newAnim, strideLength, type QuadAnim, type QuadSpec } from '../actors/quadruped.ts';
import { horseRig } from '../actors/horse-body.ts';
import { HorseHerd } from '../actors/horse-herd.ts';
import { Human, LOOKS, type HumanGear } from '../actors/humanoid.ts';
import type { DeadHead } from '../actors/gear.ts';
import type { Figure, Stone } from '../actors/figure.ts';
import { BOAR_COATS, LEOPARD_COATS, WOLF_COATS, loadBeastFiles, makeBeast, type BeastBody, type BeastFiles } from '../actors/beast-body.ts';
import type { PeltCoat } from '../actors/pelt-material.ts';
import { HumanAnimator, hasClip, type Stance } from '../actors/animator.ts';
import { FIGHT_BODY, actorReaction, react } from '../game/fight-body.ts';
import type { HitMaterial } from '../gfx/fx.ts';

interface BeastKind {
  spec: QuadSpec;
  /** m/s at walk, trot, canter, gallop for scale 1. */
  pace: [number, number, number, number];
  cap: number;
}
const BEASTS: Partial<Record<Archetype, BeastKind>> = {
  wolf: { spec: WOLF, pace: [1.4, 3.2, 5.6, 8.2], cap: 20 },
  leopard: { spec: LEOPARD, pace: [1.3, 3.0, 5.6, 8.6], cap: 8 },
  boar: { spec: BOAR, pace: [1.2, 2.8, 4.8, 7.2], cap: 10 },
};

/**
 * The beasts that have a body of their own, built in Blender (tools/beasts/room): the file it is read from
 * (public/bodies/<file>.glb), the coat it wears, and how big it is drawn. A beast with none, or one whose body has
 * not come or fails to load, is drawn as V1 drew it (QuadMesh).
 */
function bodyFor(a: Actor): { file: string; coat: PeltCoat; scale: number } | null {
  if (a.def.archetype === 'boar') return { file: 'boar', coat: BOAR_COATS[a.def.look] ?? BOAR_COATS.brown, scale: a.def.scale };
  if (a.def.archetype === 'leopard') return { file: 'leopard', coat: LEOPARD_COATS[a.def.look] ?? LEOPARD_COATS.snow, scale: a.def.scale };
  if (a.def.archetype !== 'wolf') return null;
  // the yearling is its own body, smaller and lankier as it is built: it is not the grown wolf scaled down
  if (a.def.id === 'wolf_yearling') return { file: 'wolf-yearling', coat: WOLF_COATS.yearling, scale: 1 };
  return { file: 'wolf', coat: WOLF_COATS[a.def.look] ?? WOLF_COATS.grey, scale: a.def.scale };
}
const BODY_FILES = ['wolf', 'wolf-yearling', 'boar', 'leopard'];
/** What a beast's body is shown doing, each 0..1 (rear -1..1), eased toward its pose. */
interface BeastShow { alert: number; crouch: number; lie: number; rear: number; act: number; snarl: number; howl: number; dead: number; stare: number }

/** Extra size on top of def.scale so the silhouettes match their collision bodies. */
const BUILD: Partial<Record<Archetype, number>> = { stone: 1.24, giant: 4.7, guardian: 1.72, khan: 1.14 };

const MATERIAL: Record<Archetype, HitMaterial> = {
  wolf: 'flesh', leopard: 'flesh', boar: 'flesh', raider: 'flesh', stone: 'stone', wight: 'bone', wightArcher: 'bone',
  ghostRider: 'ghost', giant: 'ghost', guardian: 'armor', khan: 'gold',
};

function lookFor(a: Actor): string {
  const d = a.def;
  const k = d.archetype;
  const key = k === 'stone' ? `stone_${d.look}` : k === 'wight' || k === 'wightArcher' ? `wight_${d.look}` : k === 'raider' ? `raider_${d.look}` : k === 'ghostRider' ? `ghost_${d.look}` : k === 'giant' ? 'giant_storm' : k === 'guardian' ? 'guardian_gilded' : 'khan_gold';
  if (LOOKS[key]) return key;
  return k === 'stone' ? 'stone_grey' : k === 'raider' ? 'raider_brown' : k === 'ghostRider' ? 'ghost_pale' : 'wight_bone';
}

/**
 * The bodies of the people the zone fights, built in Blender by script (docs/look/people/README.md): the file of
 * public/bodies/ each of V1's looks wears, and the cloth of that file it wears (its own when none is named). Each
 * is V1's figure until his body is read, and then that body follows the figure joint for joint. The stone warriors
 * wear a warrior's body carved in stone (STONES); the Storm Walker is not a person: he stays V1's.
 */
/** The phone's edge for a built body, m (ActorViews.builtNear). */
const BUILT_NEAR_PHONE = 25;
const BUILT_BODY: Record<string, [file: string, cloth?: string]> = {
  raider_brown: ['raider'], raider_red: ['raider', 'raider_red'], raider_wolfskin: ['raider', 'raider_wolfskin'],
  raider_black: ['raider-hood'], raider_dust: ['raider-hood', 'raider_dust'], raider_scar: ['raider-helm'],
  wight_bone: ['wight'], wight_gold: ['wight', 'wight_gold'], wight_crowned: ['wight', 'wight_crowned'],
  // (the host and the Guardian are the wight's body in their own cloth: one set of maps for the dead. docs/FEEL.md, the load budget)
  ghost_pale: ['wight', 'ghost_pale'], ghost_frost: ['wight', 'ghost_frost'], ghost_void: ['wight', 'ghost_void'], ghost_black: ['wight', 'ghost_black'],
  guardian_gilded: ['wight', 'guardian_gilded'], khan_gold: ['khan'],
  // (the balbals: a helmed warrior as he was carved, in stone, STONES)
  stone_grey: ['raider-helm'], stone_lichen: ['raider-helm'], stone_moss: ['raider-helm'], stone_ember: ['raider-helm'],
};

/** (Gate 4, item 3) the stone warriors are balbals woken, each kind its own stone: weathered granite with a little
 * grey lichen; the spearman's crusted with the yellow lichen real balbals carry; Moss-Beard green on all that faces
 * up; the Captain dark basalt with a fire in his carved trim and through his cracks. Their eyes burn lower than
 * V1's (Codex B9: too bright under trees). */
const STONES: Record<string, Stone> = {
  stone_grey: { stone: 0x8e8b83, growth: 0xa2a48e, cover: 0.12 },
  stone_lichen: { stone: 0x8a877c, growth: 0xa89850, cover: 0.24 },
  stone_moss: { stone: 0x7c7d74, growth: 0x46602a, cover: 0.42, up: 0.9 },
  stone_ember: { stone: 0x5e5854, growth: 0x3a3532, cover: 0, trim: 1.4, cracks: 1.2, fire: 0xff5a1c },
};
const STONE_GLOW = 0.5;

/** (Gate 4, B5) the dead's kinds told apart by their outline: the barrow's common dead hooded, the gilded under a
 * horsetail, the crowned of the Forty crowned */
const DEAD_HEAD: Record<string, DeadHead> = { bone: 'hood', gold: 'plume', crowned: 'crown' };

function gearFor(a: Actor): HumanGear {
  const id = a.def.id;
  switch (a.def.archetype) {
    case 'wight':
      return { melee: { cls: 'sabre', look: a.def.look === 'bone' ? 'sabre_bronze' : 'sabre_dawn' }, shield: a.def.look !== 'bone', head: DEAD_HEAD[a.def.look] };
    case 'wightArcher':
      return { ranged: { cls: 'bow', look: 'bow_sinew' }, head: DEAD_HEAD[a.def.look] };
    case 'stone':
      return id.includes('spear') ? { melee: { cls: 'spear', look: 'spear_iron' } } : { melee: { cls: 'axe', look: 'axe_stone' } };
    case 'raider':
      return id.includes('bek') || id.includes('robber') ? { melee: { cls: 'sabre', look: 'sabre_iron' }, ranged: { cls: 'bow', look: 'bow_horn' } } : { melee: { cls: 'spear', look: 'spear_red' }, ranged: { cls: 'bow', look: 'bow_horn' }, lance: true };
    case 'ghostRider':
      // (a lancer flies a pennon on his lance, gear.ts; the rest of the Host trail long cloaks)
      return id.includes('lancer') ? { melee: { cls: 'spear', look: 'spear_ghost' }, lance: true } : { melee: { cls: 'sabre', look: 'sabre_silver' }, cloak: true };
    case 'guardian':
      return { melee: { cls: 'axe', look: 'axe_gold' }, shield: true };
    case 'khan':
      return { melee: { cls: 'sabre', look: 'sabre_dawn' }, ranged: { cls: 'bow', look: 'bow_forty' } };
    default:
      return {};
  }
}

const RANGED_ATTACKS = new Set(['arrow', 'volley', 'parthian', 'spirit']);
/** a horse's hooves about his ground point, m at scale 1: fore and aft, either side */
const HOOF_F = [-0.75, 0.75];
const HOOF_S = [-0.3, 0.3];
/** What a blow looks like (4.9a), s: a thrown rider's horse runs on this long, he is this long falling, and a beast cut
 * down in its spring is this long coming down. */
const RUN_OFF_SECS = 3.4;
const FALL_SECS = 0.34;
/** A rider of the Host laid as he is thrown (7.2), s: he is this long coming apart in the air, his horse this long
 * thinning out of the world on its run. */
const LAID_SECS = 0.7;
const LAID_HORSE_SECS = 2;
const CUT_SECS = 0.32;

interface Pool {
  quad: QuadMesh;
  views: View[];
}
/** The foes' horses: instances of the horse's own body (horse-herd.ts). */
interface HorsePool {
  quad: HorseHerd;
  views: View[];
}

interface View {
  a: Actor;
  // beast
  pool: Pool | null;
  kind: BeastKind | null;
  /** its own body, once its file has come */
  body: BeastBody | null;
  show: BeastShow;
  anim: QuadAnim;
  // person
  human: Human | null;
  /** a fighter's built body, once read: it is drawn in his figure's place and follows it */
  figure: Figure | null;
  ha: HumanAnimator | null;
  stance: Stance;
  hasRanged: boolean;
  hasMelee: boolean;
  // mount
  horsePool: HorsePool | null;
  horseAnim: QuadAnim;
  /** The horse's stride (the gait model), while he has one. */
  horseGait: Gait | null;
  /** His horse running off after he was thrown (where it is, how long it has run), and his own fall's clock, s. */
  runaway?: { x: number; z: number; yaw: number; t: number; speed: number };
  fallT?: number;
  /** A rider of the Host laid as he was thrown (7.2): the clock of his coming apart in the air, s. */
  laidT?: number;
  /** A beast cut down in its spring: the pose it is in and was in, its height off the ground, the fall's clock. */
  poseNow?: string;
  posePrev?: string;
  airY?: number;
  cutT?: number;
  cutY?: number;
  horseCoat: number;
  // shared
  scale: number;
  px: number;
  pz: number;
  pyaw: number;
  speed: number;
  /** Ground covered this step, m, and the turn rate, rad/s. */
  moved: number;
  yawRate: number;
  /** how far a mounted man's horse stands down into a steep bank so his downhill hooves reach it, m (eased) */
  bank: number;
  flash: number;
  flinch: number;
  deadT: number;
  buried: number;
  fade: number;
  seed: number;
}

const _p = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _hq = new THREE.Quaternion();
const _e = new THREE.Euler(0, 0, 0, 'YXZ');

export class ActorViews {
  private engine: Engine;
  private heightAt: (x: number, z: number) => number;
  private views = new Map<number, View>();
  private pools = new Map<string, Pool>();
  private horsePools = new Map<string, HorsePool>();
  /** the beasts' bodies' files, as they come: null for one that failed (its beasts stay as V1 drew them) */
  private bodies = new Map<string, BeastFiles | null>();
  private asked = new Set<string>();
  private time = 0;
  readonly group = new THREE.Group();
  /** A hoof or a giant's foot came down (for sound, dust and shake). */
  onStep: ((a: Actor, x: number, y: number, z: number, weight: number) => void) | null = null;
  /** A rider of the Host came apart over his saddle, there (for the mist he leaves). */
  onLaid: ((a: Actor, x: number, y: number, z: number) => void) | null = null;
  /** Where on the rider a wolf's stare is (combat.ts sets it each frame). */
  readonly prey = { x: 0, y: 0, z: 0 };

  /** On the phone a fighter wears his built body only inside BUILT_NEAR_PHONE of the lens; farther off he is V1's
   * figure (its own draw, not his body's four and their shadows: the load lane's draw budget, 2026-12-13). */
  private readonly builtNear: number;
  private readonly farOff = new WeakSet<View>();

  constructor(engine: Engine, heightAt: (x: number, z: number) => number) {
    this.engine = engine;
    this.heightAt = heightAt;
    this.builtNear = engine.quality?.tier === 'phone' ? BUILT_NEAR_PHONE : Infinity;
    engine.scene.add(this.group);
  }

  /**
   * Fetch a beast's body (public/bodies/<file>.glb, its levels and maps), once. It is asked for when the first beast
   * of its kind is drawn, so the page's load and the title wait for none of them and a kind never met is never
   * fetched (the load budget, docs/FEEL.md). Until it comes, and if it fails, the beast is drawn as V1 drew it.
   */
  fetchBody(file: string): void {
    if (this.bodies.has(file) || this.asked.has(file)) return;
    this.asked.add(file);
    let got: Promise<BeastFiles>;
    try {
      got = loadBeastFiles(file);
    } catch {
      // (no page to fetch from)
      this.bodies.set(file, null);
      return;
    }
    got.then((f) => {
      this.bodies.set(file, f);
      // the beasts of this kind already in the world change to their bodies
      for (const v of this.views.values()) if (v.pool && bodyFor(v.a)?.file === file) this.embody(v, f);
    }, () => this.bodies.set(file, null));
  }
  /** Fetch every beast's body now (the boards and the tests, which do not wait to meet one). */
  fetchBodies(): void {
    for (const file of BODY_FILES) this.fetchBody(file);
  }

  /** Give a beast its own body in place of V1's. */
  private embody(v: View, files: BeastFiles): void {
    const of = bodyFor(v.a);
    if (!of || v.body) return;
    if (v.pool) {
      const pool = v.pool;
      this.freeFrom(pool, v, (o) => pool.quad.setCoat(pool.views.indexOf(o), BEAST_COATS[`${o.a.def.archetype}_${o.a.def.look}`] ?? Object.values(BEAST_COATS)[0], o.seed));
      v.pool = null;
    }
    v.body = makeBeast(files, this.engine, of.coat, v.seed);
    v.scale = of.scale;
    this.group.add(v.body.root);
  }

  private pool(key: string, make: () => QuadMesh): Pool {
    let p = this.pools.get(key);
    if (!p) {
      p = { quad: make(), views: [] };
      this.group.add(p.quad.mesh);
      this.pools.set(key, p);
    }
    return p;
  }

  material(a: Actor): HitMaterial {
    return MATERIAL[a.def.archetype];
  }

  /** Height of the top of the head above the actor's feet (for name plates). */
  top(a: Actor): number {
    const v = this.views.get(a.id);
    if (!v) return 2;
    if (v.kind) return v.kind.spec.head[0].y * v.scale + 0.45;
    return (a.mounted ? 2.75 : 1.95) * v.scale;
  }

  add(a: Actor): void {
    if (this.views.has(a.id)) return;
    const arch = a.def.archetype;
    const kind = BEASTS[arch] ?? null;
    const seed = ((a.id * 0.6180339) % 1) + 0.01;
    const v: View = {
      a, pool: null, kind, body: null, show: { alert: 0, crouch: 0, lie: 0, rear: 0, act: 0, snarl: 0, howl: 0, dead: 0, stare: 0 }, anim: newAnim(), human: null, figure: null, ha: null, stance: 'none', hasRanged: false, hasMelee: false,
      horsePool: null, horseAnim: newAnim(), horseGait: null, horseCoat: Math.floor(seed * 97) % HORSE_COATS.length,
      scale: a.def.scale * (BUILD[arch] ?? 1), px: a.x, pz: a.z, pyaw: a.yaw, speed: 0, moved: 0, yawRate: 0, bank: 0, flash: 0, flinch: 0, deadT: 0, buried: 0, fade: a.hidden ? 0 : 1, seed,
    };
    const own = kind ? bodyFor(a)?.file : undefined;
    if (own) this.fetchBody(own);
    const files = own ? this.bodies.get(own) : null;
    if (kind && files) {
      this.embody(v, files);
    } else if (kind) {
      const pool = this.pool(arch, () => new QuadMesh(kind.spec, kind.cap, this.engine));
      if (pool.views.length >= kind.cap) return;
      v.pool = pool;
      pool.views.push(v);
      const coat = BEAST_COATS[`${arch}_${a.def.look}`] ?? BEAST_COATS[`${arch}_grey`] ?? Object.values(BEAST_COATS)[0];
      pool.quad.setCoat(pool.views.length - 1, coat, seed);
      v.anim.phase = seed * 8;
    } else {
      const h = new Human(lookFor(a), this.engine);
      const gear = gearFor(a);
      h.setGear(gear);
      v.hasMelee = !!gear.melee;
      v.hasRanged = !!gear.ranged;
      v.stance = (gear.melee?.cls ?? gear.ranged?.cls ?? 'none') as Stance;
      h.hold(gear.melee ? 'melee' : gear.ranged ? 'ranged' : 'none', true);
      v.human = h;
      v.ha = new HumanAnimator(h, seed);
      v.scale *= h.scale;
      this.group.add(h.root);
      const built = BUILT_BODY[lookFor(a)];
      if (built) void this.dress(v, h, built[0], built[1]);
      if (a.def.archetype === 'wight' || a.def.archetype === 'wightArcher') v.buried = a.pose === 'sleep' ? 1 : 0;
    }
    this.views.set(a.id, v);
  }

  /** Fetch a fighter's built body and put it on his figure (he may be gone by the time it is read). The fire in the eyes of the dead is his look's. */
  private async dress(v: View, h: Human, file: string, cloth?: string): Promise<void> {
    const { dress } = await import('../actors/figure.ts');
    const stone = STONES[lookFor(v.a)];
    const glow = h.look.eyes === undefined ? undefined : stone ? new THREE.Color(h.look.eyes).multiplyScalar(STONE_GLOW).getHex() : h.look.eyes;
    v.figure = await dress(h, file, this.engine, this.group, { seed: v.seed, look: cloth, glow, spirit: h.look.ghost ? h.look.skin : undefined, stone, alive: () => this.views.get(v.a.id) === v });
  }

  private freeFrom(pool: { views: View[] }, v: View, coatOf: (o: View) => void): void {
    const i = pool.views.indexOf(v);
    if (i < 0) return;
    const last = pool.views.pop() as View;
    if (last !== v) {
      pool.views[i] = last;
      coatOf(last);
    }
  }

  remove(a: Actor): void {
    const v = this.views.get(a.id);
    if (!v) return;
    this.views.delete(a.id);
    if (v.pool) {
      const pool = v.pool;
      this.freeFrom(pool, v, (o) => pool.quad.setCoat(pool.views.indexOf(o), BEAST_COATS[`${o.a.def.archetype}_${o.a.def.look}`] ?? Object.values(BEAST_COATS)[0], o.seed));
    }
    v.body?.dispose();
    v.body = null;
    this.dismount(v);
    v.figure?.dispose();
    v.figure = null;
    v.human?.dispose();
  }

  private mount(v: View): void {
    const ghost = v.a.def.archetype === 'ghostRider';
    const khan = v.a.def.archetype === 'khan';
    const key = ghost ? 'horse_ghost' : 'horse';
    let pool = this.horsePools.get(key);
    if (!pool) {
      pool = { quad: new HorseHerd(ghost ? 10 : 14, this.engine, { tack: true, spirit: ghost ? new THREE.Vector4(0.45, 0.8, 1.25, 0.72) : undefined }), views: [] };
      this.group.add(pool.quad.mesh);
      this.horsePools.set(key, pool);
    }
    if (pool.views.length >= pool.quad.capacity) return;
    v.horsePool = pool;
    pool.views.push(v);
    if (khan) pool.quad.setCoat(pool.views.length - 1, { coat: 0xd8a848, points: 0xf6e6b0, white: 0.2 }, v.seed);
    else pool.quad.setCoat(pool.views.length - 1, HORSE_COATS[v.horseCoat], v.seed);
    v.horseGait = new Gait(horseRig(), { phase: v.seed * 5 });
  }

  /** A thrown rider's horse: on along the way it was going, veering off, about 30 m, then small and gone. View only. */
  private runOff(v: View, dt: number): void {
    const r = v.runaway, horse = v.horsePool, stride = v.horseGait;
    if (!r || !horse || !stride) {
      v.runaway = undefined;
      return;
    }
    r.t += dt;
    r.speed = damp(r.speed, 9.5, 2.5, dt);
    const veer = 0.4 * (v.seed > 0.5 ? 1 : -1);
    r.yaw += veer * dt;
    const step = r.speed * dt;
    const fx = Math.sin(r.yaw), fz = Math.cos(r.yaw);
    r.x += fx * step;
    r.z += fz * step;
    const y = this.heightAt(r.x, r.z);
    const pitch = clamp(Math.atan2(this.heightAt(r.x + fx, r.z + fz) - this.heightAt(r.x - fx, r.z - fz), 2), -0.45, 0.45);
    const an = v.horseAnim;
    an.turn = damp(an.turn, veer * 0.5, 6, dt);
    // (he throws his head up as the weight leaves his back, then runs with it level)
    an.head = damp(an.head, r.t < 0.5 ? 0.8 : 0.3, 5, dt);
    an.rear = damp(an.rear, 0, 7, dt);
    an.flash = 0;
    const hs = v.a.def.scale;
    stride.step({
      dt, x: r.x, y, z: r.z, yaw: r.yaw, speed: r.speed, dist: step, turn: veer, ground: this.heightAt, pitch, scale: hs,
      lean: an.turn, rear: an.rear, dead: 0, time: this.time,
    });
    an.gait = stride.number;
    an.phase = stride.ridePhase;
    const i = horse.views.indexOf(v);
    // (the Host's horse, its rider laid: it thins out of the world over LAID_HORSE_SECS and is not there to shrink)
    const gone = v.laidT !== undefined;
    const left = gone ? 1 : clamp((RUN_OFF_SECS - r.t) / 0.6, 0, 1);
    if (gone) horse.quad.setShare(i, clamp(1 - r.t / LAID_HORSE_SECS, 0, 1) ** 1.5);
    horse.quad.place(i, r.x, y, r.z, r.yaw, hs * (0.02 + 0.98 * left * (gone ? 1 : v.fade)), pitch, 0);
    horse.quad.setStride(i, stride, an, r.speed);
    for (const e of stride.events) if (e.down && e.foot < 2 && e.gait >= 2) this.onStep?.(v.a, e.x, e.y, e.z, stride.number / 4);
    if (r.t >= (gone ? LAID_HORSE_SECS : RUN_OFF_SECS)) {
      v.runaway = undefined;
      if (gone) horse.quad.setShare(i, 1);
      this.dismount(v);
    }
  }

  private dismount(v: View): void {
    if (!v.horsePool) return;
    const pool = v.horsePool;
    this.freeFrom(pool, v, (o) => pool.quad.setCoat(pool.views.indexOf(o), o.a.def.archetype === 'khan' ? { coat: 0xd8a848, points: 0xf6e6b0, white: 0.2 } : HORSE_COATS[o.horseCoat], o.seed));
    v.horsePool = null;
    v.horseGait = null;
  }

  /** A blow landed: flash white, flinch (the same flinch as the player's: src/game/fight-body.ts). */
  hit(a: Actor, _strength: number): void {
    const v = this.views.get(a.id);
    if (!v) return;
    v.flash = 1;
    v.flinch = 1;
  }

  /** World point of the chest (sparks, numbers, arrows aim here). */
  chest(a: Actor, out: THREE.Vector3): THREE.Vector3 {
    const v = this.views.get(a.id);
    const h = v ? this.top(a) * 0.62 : 1;
    return out.set(a.x, a.y + h, a.z);
  }

  update(dt: number): void {
    const inv = dt > 1e-5 ? 1 / dt : 0;
    this.time += dt;
    for (const v of this.views.values()) {
      const a = v.a;
      v.moved = Math.hypot(a.x - v.px, a.z - v.pz);
      const sp = v.moved * inv;
      v.speed = damp(v.speed, sp, 14, dt);
      let dyaw = a.yaw - v.pyaw;
      dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw));
      v.yawRate = dyaw * inv;
      const turn = clamp(dyaw * inv * 0.25, -1, 1);
      v.px = a.x;
      v.pz = a.z;
      v.pyaw = a.yaw;
      v.flash = Math.max(0, v.flash - dt * 7);
      v.flinch = Math.max(0, v.flinch - dt / FIGHT_BODY.flinchSecs);
      if (!a.alive) v.deadT += dt;
      v.fade = damp(v.fade, a.hidden ? 0 : 1, 6, dt);
      if (a.mounted && !v.horsePool && v.human) this.mount(v);
      else if (!a.mounted && v.horsePool) {
        // a man thrown from the saddle (4.9a): his horse does not vanish under him, it runs on out of the fight and is
        // gone, and he comes down from the saddle's height (person(), below)
        // (a rider of the Host is laid by the blow that throws him, 7.2: he goes over backward off the pale horse
        // and comes apart in the air, and the horse thins out of the world on its run)
        const laid = !a.alive && a.def.archetype === 'ghostRider' && v.deadT < 0.25;
        if ((a.alive || laid) && !v.runaway && v.horseGait) {
          v.runaway = { x: a.x, z: a.z, yaw: a.yaw, t: 0, speed: Math.max(v.speed, 6) };
          v.fallT = 0;
          if (laid) {
            v.laidT = 0;
            this.onLaid?.(a, a.x, a.y + 1.5 * v.scale, a.z);
          }
        }
        if (!v.runaway) this.dismount(v);
      }
      if (v.runaway) this.runOff(v, dt);
      if (v.kind) this.beast(v, dt, turn);
      else this.person(v, dt, turn);
    }
    for (const p of this.pools.values()) {
      p.quad.count = p.views.length;
      if (p.views.length) p.quad.commit();
    }
    for (const p of this.horsePools.values()) {
      p.quad.count = p.views.length;
      p.quad.commit();
    }
  }

  private sink(v: View): number {
    // the dead settle into the grass before they go
    return v.deadT > 3.4 ? (v.deadT - 3.4) * 0.6 * v.scale : 0;
  }

  /**
   * The Host's horses glow onto the ground they stand on (Gate 4, B9: a pale horse hung over a dark bank with nothing
   * at its feet): each ghost's horse within 30 m of the lens takes a firelight slot the flames have left empty, as a
   * cold light under his belly (a negative strength, src/gfx/globals.ts fireLight), so a pale pool lies round his
   * hooves and the grass and rock there catch it.
   */
  spiritLights(slots: THREE.Vector4[], cx: number, cz: number): void {
    const pool = this.horsePools.get('horse_ghost');
    if (!pool) return;
    for (const v of pool.views) {
      const a = v.a;
      if (!a.mounted || a.hidden || v.fade < 0.3 || (a.x - cx) ** 2 + (a.z - cz) ** 2 > 900) continue;
      let k = 0;
      while (k < slots.length && slots[k].w !== 0) k++;
      if (k === slots.length) return;
      slots[k].set(a.x, a.y + 0.8, a.z, -0.9 * v.fade * (a.alive ? 1 : Math.max(0, 1 - v.deadT)));
    }
  }

  /** A beast that has its own body: what its pose shows, eased, and the body put where it stands. */
  private bodied(v: View, body: BeastBody, dt: number): void {
    const a = v.a, s = v.show, pose = a.pose;
    let alert = 0, crouch = 0, lie = 0, rear = 0, act = 0, snarl = 0, howl = 0, stare = 0;
    // a wolf's windup is its stare (Gate 4, B6, pass 3: the crouch of passes 1 and 2 was the crouch it circles in, and
    // sank it under the grass tops; a reviewer saw no windup in about 25 bites): it stops, its head comes up and level
    // over the grass on him, ears up, the body low behind the head, and it holds so till the spring
    const stares = pose === 'windup' && a.def.archetype === 'wolf';
    switch (pose) {
      case 'alert': alert = 1; break;
      case 'stalk': crouch = 1; break;
      case 'howl': howl = 1; break;
      // gathering to spring (Gate 4, B6: neither reviewer could tell a windup from a wolf standing, the badge and the
      // ground arc taken away): down in a crouch at once, the head low under the shoulders, ears flat, the weight
      // drawn back onto the haunches, and held so till the spring (a leopard, a boar: a wolf stares)
      case 'windup': if (stares) stare = 1; else { rear = -1; snarl = 1; crouch = 1; } break;
      case 'strike': act = 1; snarl = 1; break;
      case 'charge': crouch = 0.4; snarl = 0.6; break;
      case 'leap': rear = 0.42; act = 0.6; snarl = 1; break;
      case 'stagger': rear = -0.6; break;
      case 'sleep': lie = 1; break;
      default: break;
    }
    rear -= v.flinch * 0.5;
    const dead = !a.alive || pose === 'dead' ? 1 : pose === 'down' ? 0.85 : 0;
    s.alert = damp(s.alert, alert, 8, dt);
    // (into a windup in a tenth of a second, so all but that tenth of it is a hold the eye can take: 0.28 to 0.5 s)
    const gath = pose === 'windup' ? 24 : 0;
    s.crouch = damp(s.crouch, crouch, gath || 7, dt);
    s.lie = damp(s.lie, lie, 4, dt);
    s.rear = damp(s.rear, rear, gath || 12, dt);
    s.act = damp(s.act, act, act > s.act ? 34 : 9, dt);
    s.snarl = damp(s.snarl, snarl, 12, dt);
    s.howl = damp(s.howl, howl, 5, dt);
    s.dead = damp(s.dead, dead, !a.alive ? 7 : 5, dt);
    // (the stare comes up in a tenth of a second and goes as it springs)
    s.stare = damp(s.stare, stare, 24, dt);
    const air = a.y - this.heightAt(a.x, a.z) > 0.15 * v.scale;
    body.root.visible = v.fade > 0.01;
    body.pose({
      dt, x: a.x, y: a.y, z: a.z, yaw: a.yaw, ground: this.heightAt, scale: v.scale,
      alert: s.alert, crouch: s.crouch, lie: s.lie, rear: s.rear, act: s.act, snarl: s.snarl, howl: s.howl, dead: s.dead, air,
      // (a wolf's eyes are on him from its stare through its spring to its bite: Gate 4, B6, second rerun)
      stare: s.stare, look: stares || (a.def.archetype === 'wolf' && (pose === 'leap' || pose === 'strike')) ? this.prey : null,
    });
    // cut down in its spring (a heavy cut in 'leap' or 'strike' puts it 'down', 4.9a): it does not pop into the grass,
    // it comes down out of the air over a third of a second and its spring carries it on a little as it falls
    if (pose !== v.poseNow) {
      v.posePrev = v.poseNow;
      v.poseNow = pose;
      if (pose === 'down' && (v.posePrev === 'leap' || v.posePrev === 'strike')) {
        v.cutT = 0;
        v.cutY = Math.max(0.45 * v.scale, v.airY ?? 0);
      }
    }
    if (pose !== 'down') v.airY = a.y - this.heightAt(a.x, a.z);
    if (v.cutT !== undefined) {
      v.cutT += dt;
      const k = clamp(v.cutT / CUT_SECS, 0, 1);
      body.root.position.y += (v.cutY ?? 0) * (1 - k * k);
      body.root.position.x += Math.sin(a.yaw) * 0.5 * v.scale * (1 - k) * (1 - k);
      body.root.position.z += Math.cos(a.yaw) * 0.5 * v.scale * (1 - k) * (1 - k);
      if (k >= 1) v.cutT = undefined;
    }
    // the dead settle into the grass and go, as a rider's foes do
    body.root.position.y -= this.sink(v);
    body.show(v.flash, v.fade * (v.deadT > 3.4 ? clamp(1 - (v.deadT - 3.4) / 1.4, 0, 1) : 1));
  }

  private beast(v: View, dt: number, turn: number): void {
    if (v.body) return this.bodied(v, v.body, dt);
    if (!v.pool) return;
    const a = v.a;
    const k = v.kind as BeastKind;
    const pool = v.pool as Pool;
    const an = v.anim;
    const pose = a.pose;
    const s = v.speed / v.scale;
    const lying = pose === 'sleep' || pose === 'dead' || pose === 'down' || !a.alive;
    const g = lying ? 0 : gaitForSpeed(s, k.pace[0], k.pace[1], k.pace[2], k.pace[3]);
    an.gait = damp(an.gait, g, 9, dt);
    if (an.gait > 0.05) an.phase += (dt * s) / strideLength(k.spec, Math.max(1, an.gait));
    an.turn = damp(an.turn, turn, 8, dt);
    let head = 0;
    let rear = 0;
    let act = 0;
    switch (pose) {
      case 'alert': head = 0.7; break;
      case 'stalk': head = -0.55; break;
      case 'howl': head = 1; rear = 0.2; break;
      // gathering to spring the head comes up and the haunches sink (it went down, into the grass: Appendix A2)
      case 'windup': head = 0.6; rear = -0.2 * clamp(a.poseT / Math.max(0.05, a.poseDur), 0, 1); break;
      case 'strike': head = 0.25; act = 1; break;
      case 'recover': head = 0; break;
      case 'charge': head = -0.6; break;
      case 'leap': head = 0.3; rear = 0.42; act = 0.6; break;
      case 'stagger': head = 0.45; rear = -0.2; break;
      case 'run': head = 0.12; break;
      case 'sleep': head = -1; break;
      default: break;
    }
    rear -= v.flinch * 0.22;
    an.head = damp(an.head, head, 9, dt);
    an.rear = damp(an.rear, rear, 12, dt);
    an.act = damp(an.act, act, act > an.act ? 34 : 9, dt);
    an.dead = damp(an.dead, !a.alive || pose === 'dead' ? 1 : pose === 'sleep' ? 0.92 : pose === 'down' ? 0.8 : 0, !a.alive ? 7 : 5, dt);
    an.flash = v.flash;
    const i = pool.views.indexOf(v);
    const fx = Math.sin(a.yaw);
    const fz = Math.cos(a.yaw);
    const len = 0.5 * v.scale;
    const hf = this.heightAt(a.x + fx * len, a.z + fz * len);
    const hb = this.heightAt(a.x - fx * len, a.z - fz * len);
    const lift = a.y - this.heightAt(a.x, a.z);
    const pitch = lift > 0.3 ? 0 : clamp(Math.atan2(hf - hb, len * 2), -0.5, 0.5);
    const sc = v.scale * (0.02 + 0.98 * v.fade);
    pool.quad.place(i, a.x, a.y - this.sink(v), a.z, a.yaw, sc, pitch, 0);
    pool.quad.setAnim(i, an);
  }

  private person(v: View, dt: number, turn: number): void {
    const a = v.a;
    const h = v.human as Human;
    const ha = v.ha as HumanAnimator;
    const s = ha.s;
    const pose = a.pose;
    const f = a.poseDur > 0.01 ? clamp(a.poseT / a.poseDur, 0, 1) : 0;
    const undead = a.def.archetype === 'wight' || a.def.archetype === 'wightArcher';
    const ranged = RANGED_ATTACKS.has(a.attack) && v.hasRanged;

    s.speed = v.speed / v.scale;
    s.moveYaw = 0;
    s.grounded = pose !== 'leap';
    s.stance = pose === 'sleep' ? 'none' : v.stance;
    s.crouch = damp(s.crouch, pose === 'stalk' ? 0.6 : 0, 8, dt);
    // guard, flinch, stagger and fall: the player's own (7.10)
    react(s, actorReaction(pose, f, v.flinch, a.alive), dt);
    s.loop = a.def.archetype === 'stone' && pose === 'sleep' ? 'statue' : pose === 'alert' || a.aggro ? 'guard' : 'idle';
    s.lean = damp(s.lean, turn, 6, dt);
    let act = '';
    let actT = 0;
    let draw = 0;
    const clipOf = (name: string, fallback: string): string => (hasClip(name) ? name : fallback);
    const aiming = pose === 'aim';
    if (aiming || (ranged && pose === 'windup')) {
      draw = aiming && a.poseDur <= 0.01 ? 1 : 0.15 + 0.85 * f;
    } else if (pose === 'windup') {
      act = clipOf(a.attack, 'slash1');
      actT = 0.44 * (1 - (1 - f) * (1 - f));
    } else if (pose === 'strike' && !ranged) {
      act = clipOf(a.attack, 'slash1');
      actT = 0.44 + 0.2 * f;
    } else if (pose === 'recover' && !ranged) {
      act = clipOf(a.attack, 'slash1');
      actT = 0.64 + 0.36 * f;
    } else if (pose === 'howl' || pose === 'special') {
      act = clipOf(a.attack, pose === 'howl' ? 'howl' : 'slash3');
      actT = a.poseDur > 0.01 ? f : (a.poseT * 0.7) % 1;
    } else if (pose === 'charge' && v.hasMelee && !a.mounted) {
      act = 'dash';
      actT = 0.5;
    }
    s.act = act;
    s.actT = actT;
    s.draw = damp(s.draw, draw, draw > s.draw ? 12 : 30, dt);
    const wantRanged = v.hasRanged && (pose === 'aim' || ranged || !v.hasMelee);
    h.hold(wantRanged ? 'ranged' : v.hasMelee ? 'melee' : 'none');

    // the dead in the ground: under the turf until they claw their way out
    if (undead) {
      const rising = pose === 'special' && a.attack === 'rise';
      v.buried = pose === 'sleep' ? 1 : rising ? 1 - f : damp(v.buried, 0, 10, dt);
    }

    h.flash(v.flash);
    const ghost = !!h.look.ghost;
    const apart = v.laidT !== undefined ? clamp(1 - v.laidT / LAID_SECS, 0, 1) ** 1.6 : 1;
    const op = (ghost ? 0.62 : 1) * v.fade * apart * (v.deadT > 3.4 ? clamp(1 - (v.deadT - 3.4) / 1.4, 0, 1) : 1);
    if (ghost || v.fade < 0.99 || v.deadT > 3.4) h.setOpacity(op);
    h.root.visible = op > 0.02;
    h.root.scale.setScalar(v.scale);

    const horse = v.horsePool;
    const stride = v.horseGait;
    if (horse && stride && a.mounted) {
      // the horse carries the pace; the rider sits it
      const an = v.horseAnim;
      an.turn = damp(an.turn, turn, 6, dt);
      an.head = damp(an.head, pose === 'howl' ? 0.8 : 0.15, 5, dt);
      an.rear = damp(an.rear, pose === 'howl' || (pose === 'special' && a.attack !== 'kneel') ? 0.75 : -v.flinch * 0.3, 7, dt);
      an.dead = damp(an.dead, !a.alive ? 1 : 0, 6, dt);
      an.flash = v.flash * 0.6;
      const hs = a.def.scale * (a.def.archetype === 'khan' ? 1.12 : 1);
      const fx = Math.sin(a.yaw);
      const fz = Math.cos(a.yaw);
      const hf = this.heightAt(a.x + fx, a.z + fz);
      const hb = this.heightAt(a.x - fx, a.z - fz);
      const pitch = clamp(Math.atan2(hf - hb, 2), -0.45, 0.45);
      // (Gate 4, B9: across a steep bank his downhill hooves ran out of leg and hung over the slope.) He stands down
      // into the bank by as much as the lowest hoof's ground lies under the plane his body is pitched to, a little
      // short of all of it and never past a third of a metre, so the downhill legs reach and the uphill ones fold
      let gap = 0;
      for (const f of HOOF_F) for (const s of HOOF_S) {
        const g = this.heightAt(a.x + fx * f * hs + fz * s * hs, a.z + fz * f * hs - fx * s * hs);
        gap = Math.max(gap, a.y + Math.sin(pitch) * f * hs - g);
      }
      v.bank = damp(v.bank, clamp(gap - 0.08, 0, 0.34 * hs), 8, dt);
      const y = a.y - this.sink(v) - v.bank;
      // his stride is the gait model's: it goes by the ground he covered
      stride.step({
        dt, x: a.x, y, z: a.z, yaw: a.yaw, speed: a.alive ? v.speed : 0, dist: a.alive ? v.moved : 0, turn: v.yawRate,
        ground: this.heightAt, pitch, scale: hs, lean: an.turn, rear: an.rear, dead: an.dead, time: this.time,
      });
      an.gait = stride.number;
      an.phase = stride.ridePhase;
      const i = horse.views.indexOf(v);
      horse.quad.place(i, a.x, y, a.z, a.yaw, hs * (0.02 + 0.98 * v.fade), pitch, 0);
      horse.quad.setStride(i, stride, an, v.speed);
      // hoof beats: a fore foot coming down at the trot or faster, where it came down
      for (const e of stride.events) if (e.down && e.foot < 2 && e.gait >= 2) this.onStep?.(a, e.x, e.y, e.z, stride.number / 4);
      // he sits where his horse's back is
      horse.quad.seat(i, h.root.position, h.root.quaternion);
      s.ride = damp(s.ride, a.alive ? 1 : 0, 8, dt);
      s.rideGait = an.gait;
      s.ridePhase = an.phase;
      s.speed = 0;
    } else {
      s.ride = damp(s.ride, 0, 8, dt);
      h.root.position.set(a.x, a.y - v.buried * 1.95 * v.scale - this.sink(v), a.z);
      h.root.rotation.set(0, a.yaw, 0);
      if (v.laidT !== undefined) {
        // laid as he is thrown (7.2): he goes over backward off the horse, slower than a living man falls, and is
        // gone before he is half way down; nothing lands
        v.laidT += dt;
        const k = clamp(v.laidT / LAID_SECS, 0, 1);
        h.root.position.y += 1.25 * v.scale * (1 - 0.45 * k * k);
        h.root.position.x -= Math.sin(a.yaw) * 0.5 * k;
        h.root.position.z -= Math.cos(a.yaw) * 0.5 * k;
        h.root.rotation.set(-0.25 - 1.15 * k, a.yaw, 0, 'YXZ');
        v.fallT = undefined;
      } else if (v.fallT !== undefined) {
        // thrown from the saddle: he comes down from its height in a third of a second, going over backward as he
        // falls, and lands with a thud (the step's sound and dust, where he lands)
        const k0 = v.fallT / FALL_SECS;
        v.fallT += dt;
        const k = clamp(v.fallT / FALL_SECS, 0, 1);
        h.root.position.y += 1.25 * v.scale * (1 - k * k);
        h.root.rotation.set(-0.9 * (1 - k), a.yaw, 0, 'YXZ');
        if (k >= 1) {
          if (k0 < 1) this.onStep?.(a, a.x, a.y, a.z, 1.9);
          v.fallT = undefined;
        }
      }
    }
    ha.update(dt);
    if (v.figure) {
      // far off on the phone he is V1's figure (his built body let go of him, its gear back in his hands)
      const cam = this.engine.camera.position;
      const far = Math.hypot(a.x - cam.x, a.z - cam.z) > this.builtNear * (this.farOff.has(v) ? 0.92 : 1);
      if (far !== this.farOff.has(v)) {
        if (far) {
          this.farOff.add(v);
          v.figure.follow(null);
          v.figure.root.visible = false;
        } else {
          this.farOff.delete(v);
          v.figure.follow(h);
        }
      }
      if (!far) {
        // his built body goes where his figure went, at his size (V1's, and the height his own file names)
        v.figure.pose({ dt });
        v.figure.root.scale.setScalar(v.scale * v.figure.scale);
      }
    }
    if (ha.step && v.scale > 2.5 && s.speed > 0.2) this.onStep?.(a, a.x, a.y, a.z, 2);
  }
}
