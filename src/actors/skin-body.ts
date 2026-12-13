// A skinned body of order 2.9 as the game holds it: one mesh on a skeleton
// read from a GLB (public/bodies/<name>.glb, made by tools/bodies/make.mjs,
// read by the horse's reader). Bones are places only, so a joint's axes are
// the body's own: +z its nose, +x its left, y up. What moves the bones is the
// body's own file: beast-body.ts (the sheep, the wolf), figure.ts (a person).

import * as THREE from 'three';
import { pickQuality, type Engine } from '../core/engine.ts';
import { bodyMaterial, skinnedDepth, type BodyCoat } from './body-material.ts';
import { FIGURE_KINDS, figureMaterial, type FigureKind, type FigureMaps } from './figure-material.ts';
import { glbChunks, parseHorseGlb, type HorseGlb } from './horse-glb.ts';
import { unpacked } from '../core/packed.ts';

/** What rides in a body's file besides the mesh (tools/bodies: asset.extras.body). */
export interface BodyExtras {
  name: string;
  marks?: Record<string, unknown>;
  coat?: { coat: number; points: number; white?: number };
  /**
   * A body that carries maps (figure-material.ts): public/bodies/<dir>/<kind>_{base,normal,orm}.webp for each of
   * `kinds`. Its file names a material for each part of the mesh, and has no vertex colours.
   */
  maps?: {
    dir: string;
    kinds: string[];
    /** the coat its own cloth map is (a look of items.ts), and the other coats it has a cloth map for: <dir>/cloth_base.<look>.webp */
    coat?: string;
    coats?: string[];
  };
  [key: string]: unknown;
}

export interface BodyFile {
  glb: HorseGlb;
  extras: BodyExtras;
  /** one geometry for every body made from this file */
  geometry: THREE.BufferGeometry | null;
  /** the maps of a body that carries them, by kind, once fetched (none under plain node) */
  maps?: Record<string, FigureMaps>;
  /** how many bodies made from this file are still in the game */
  users?: number;
}

export function parseBody(buf: ArrayBuffer): BodyFile {
  const glb = parseHorseGlb(buf);
  const asset = (glbChunks(buf).json as { asset?: { extras?: { body?: BodyExtras } } }).asset;
  return { glb, extras: asset?.extras?.body ?? { name: 'body' }, geometry: null };
}

const _files = new Map<string, Promise<BodyFile>>();
/** A body's file by name: public/bodies/<name>.glb, fetched once. */
export function loadBodyFile(name: string): Promise<BodyFile> {
  let f = _files.get(name);
  if (!f) {
    f = fetch(`${import.meta.env.BASE_URL}bodies/${name}.glb`).then(async (res) => {
      if (!res.ok) throw new Error(`no body ${name} (${res.status})`);
      const file = parseBody(await unpacked(res));
      const maps = file.extras.maps;
      if (maps) {
        // the maps are fetched and decoded off the frame; he is not shown until he has them all
        const dir = `${import.meta.env.BASE_URL}bodies/${maps.dir}/`;
        const one = (kind: string, map: string): Promise<THREE.Texture> => loadMap(`${dir}${kind}_${map}.webp`, map === 'base');
        file.maps = {};
        await Promise.all(maps.kinds.map(async (kind) => {
          const [base, normal, orm] = await Promise.all([one(kind, 'base'), one(kind, 'normal'), one(kind, 'orm')]);
          file.maps![kind] = { base, normal, orm };
        }));
      }
      return file;
    });
    _files.set(name, f);
    f.then((file) => _read.set(name, file), () => _files.delete(name));
  }
  return f;
}
/**
 * One map of a body, fetched and decoded off the frame. It is named by its file. On the phone a body's relief and
 * its occlusion, roughness and metal are taken at half size (a quarter of the memory; its colour stays whole), and
 * the decoded picture is let go once it is on the card (the load budget, docs/FEEL.md: a body's twelve 1024 maps
 * were about 67 MB on the card and 48 MB more in the page). Its file's bytes are kept (a few hundred KB), so a lost
 * drawing context gets the map back: see remakeMaps.
 */
async function loadMap(url: string, colour: boolean): Promise<THREE.Texture> {
  const phone = pickQuality().tier === 'phone';
  const res = await fetch(url);
  if (!res.ok) throw new Error(`no map ${url} (${res.status})`);
  const blob = await res.blob();
  const half = phone && !colour;
  const img = await decodeMap(blob, half);
  const t = new THREE.Texture(img);
  if (phone) {
    t.onUpdate = () => (t.image as ImageBitmap | null)?.close();
    _freed.set(t, { blob, half });
    t.addEventListener('dispose', () => _freed.delete(t));
  }
  t.name = url.slice(url.lastIndexOf('/bodies/') + 8);
  t.flipY = false;
  t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}
const BITMAP: ImageBitmapOptions = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
/** A map's file decoded, at half size if asked (a map under 512 stays whole). */
async function decodeMap(blob: Blob, half: boolean): Promise<ImageBitmap> {
  const img = await createImageBitmap(blob, BITMAP);
  if (!half || img.width < 512) return img;
  const small = await createImageBitmap(img, { ...BITMAP, resizeWidth: img.width >> 1, resizeHeight: img.height >> 1, resizeQuality: 'high' });
  img.close();
  return small;
}
/** The maps whose pictures were let go once on the card, and the bytes to make each again. */
const _freed = new Map<THREE.Texture, { blob: Blob; half: boolean }>();
/**
 * The drawing context is lost (a phone drops it when the tab goes to the back or memory runs short; WebGL's
 * webglcontextlost): every freed map is decoded again from its kept bytes, to be uploaded when the context is back.
 * Its picture is null meanwhile, so nothing uploads a closed one (three.js draws nothing while the context is lost).
 */
function remakeMaps(): void {
  for (const [t, m] of _freed) {
    t.image = null;
    void decodeMap(m.blob, m.half).then((img) => {
      if (!_freed.has(t)) return img.close();
      t.image = img;
      t.needsUpdate = true;
    });
  }
}
// the event is the canvas's; a listener on the window, in the capture phase, hears it before three.js does
if (typeof window !== 'undefined') window.addEventListener('webglcontextlost', remakeMaps, true);
const _read = new Map<string, BodyFile>();
/**
 * Let a body's file go once no body made from it is left (SkinBody.dispose): its geometry and its maps leave the
 * card, and it is fetched again if it is wanted again. A file still worn stays. Returns whether it went.
 */
export function releaseBodyFile(name: string): boolean {
  const file = _read.get(name);
  if (!file || (file.users ?? 0) > 0) return false;
  file.geometry?.dispose();
  file.geometry = null;
  for (const kind in file.maps) {
    const m = file.maps[kind];
    m.base?.dispose();
    m.normal?.dispose();
    m.orm?.dispose();
  }
  _read.delete(name);
  _files.delete(name);
  return true;
}

export class SkinBody {
  /** Place and turn this: the body's ground point and heading. */
  readonly root = new THREE.Group();
  readonly mesh: THREE.SkinnedMesh;
  readonly material: THREE.ShaderMaterial;
  /** every material of the mesh: the one, or one a kind for a body that carries maps */
  readonly materials: THREE.ShaderMaterial[];
  readonly bones: THREE.Bone[] = [];
  readonly rest: THREE.Vector3[] = [];
  readonly extras: BodyExtras;
  readonly triangles: number;
  protected byName = new Map<string, number>();
  protected engine: Engine | null;
  private file: BodyFile | null;
  /** The coat on him, by its look (items.ts): '' on a body whose file names none. */
  coat: string;
  private coatAsked: string;
  private coatMap: THREE.Texture | null = null;

  constructor(file: BodyFile, engine: Engine | null, coat?: BodyCoat, hole = true) {
    const glb = file.glb;
    this.extras = file.extras;
    this.engine = engine;
    this.file = file;
    file.users = (file.users ?? 0) + 1;
    this.coat = this.coatAsked = file.extras.maps?.coat ?? '';
    this.triangles = glb.index.length / 3;
    glb.bones.forEach((b, i) => {
      const bone = new THREE.Bone();
      bone.name = b.name;
      bone.rotation.order = 'YXZ';
      this.byName.set(b.name, i);
      this.rest.push(new THREE.Vector3(b.head[0], b.head[1], b.head[2]));
      this.bones.push(bone);
    });
    let top = 0;
    glb.bones.forEach((b, i) => {
      const bone = this.bones[i];
      if (b.parent >= 0) {
        bone.position.copy(this.rest[i]).sub(this.rest[b.parent]);
        this.bones[b.parent].add(bone);
      } else {
        bone.position.copy(this.rest[i]);
        top = i;
      }
    });
    // a body that carries maps is drawn a kind at a time, each run of the index by its own material
    const kinds: FigureKind[] = [];
    if (file.extras.maps && glb.uv && glb.groups) {
      for (const g of glb.groups) {
        const kind = g.name as FigureKind;
        if (!FIGURE_KINDS.includes(kind)) throw new Error(`the body ${file.extras.name} has a material "${g.name}" the game does not know`);
        if (!kinds.includes(kind)) kinds.push(kind);
      }
    }
    if (!file.geometry) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(glb.position, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(glb.normal, 3));
      if (kinds.length) {
        geo.setAttribute('uv', new THREE.BufferAttribute(glb.uv!, 2));
        for (const g of glb.groups!) geo.addGroup(g.start, g.count, kinds.indexOf(g.name as FigureKind));
      } else geo.setAttribute('aColor', new THREE.BufferAttribute(glb.color, 4));
      geo.setAttribute('skinIndex', new THREE.BufferAttribute(glb.joints, 4));
      geo.setAttribute('skinWeight', new THREE.BufferAttribute(glb.weights, 4));
      geo.setIndex(new THREE.BufferAttribute(glb.index, 1));
      file.geometry = geo;
    }
    const c = file.extras.coat;
    if (kinds.length) this.materials = kinds.map((kind) => figureMaterial(kind, file.maps?.[kind] ?? null, hole));
    else this.materials = [bodyMaterial(coat ?? (c ? { coat: c.coat, points: c.points, white: c.white } : { coat: 0x808080, points: 0x202020 }), hole)];
    this.material = this.materials[0];
    this.mesh = new THREE.SkinnedMesh(file.geometry, kinds.length ? this.materials : this.material);
    this.mesh.frustumCulled = false;
    this.mesh.add(this.bones[top]);
    // bones are places only, so a bone's inverse at rest is a slide back to the origin
    this.mesh.bind(new THREE.Skeleton(this.bones, this.rest.map((r) => new THREE.Matrix4().makeTranslation(-r.x, -r.y, -r.z))));
    this.root.add(this.mesh);
    if (engine) engine.castShadow(this.mesh, skinnedDepth());
  }

  /** The index of a bone by name. */
  at(name: string): number {
    const i = this.byName.get(name);
    if (i === undefined) throw new Error(`the body ${this.extras.name} has no bone ${name}`);
    return i;
  }
  has(name: string): boolean {
    return this.byName.has(name);
  }
  bone(name: string): THREE.Bone {
    return this.bones[this.at(name)];
  }
  /** Where a bone is, in the world (after the scene graph has updated). */
  bonePos(name: string, out: THREE.Vector3): THREE.Vector3 {
    return out.setFromMatrixPosition(this.bones[this.at(name)].matrixWorld);
  }
  /** A point given in the body's rest space, carried by a bone, in the world. */
  carried(bone: number, x: number, y: number, z: number, out: THREE.Vector3): THREE.Vector3 {
    const r = this.rest[bone];
    return out.set(x - r.x, y - r.y, z - r.z).applyMatrix4(this.bones[bone].matrixWorld);
  }
  setCoat(coat: BodyCoat): void {
    // (a body that carries maps wears what its maps say)
    if (!this.material.uniforms.uCoat) return;
    (this.material.uniforms.uCoat.value as THREE.Color).set(coat.coat);
    (this.material.uniforms.uPoints.value as THREE.Color).set(coat.points);
    if (coat.white !== undefined) (this.material.uniforms.uWhite.value as THREE.Color).set(coat.white);
  }
  /**
   * Put a coat on him by its look: the cloth's colour map becomes the one painted for that coat, if his file has
   * one (`maps.coats`, or `maps.coat`, the coat his own map is). A look it has none for leaves him as he is.
   * Answers once the coat is on (or was not put on: another was asked for meanwhile, or there is none).
   */
  async wear(look: string): Promise<boolean> {
    const maps = this.extras.maps, cloth = this.materials.find((m) => m.name === 'cloth'), own = this.file?.maps?.cloth?.base;
    if (!maps || !cloth || !own) return false;
    const his = look === maps.coat;
    if (!his && !maps.coats?.includes(look)) return false;
    if (look === this.coatAsked) return look === this.coat;
    this.coatAsked = look;
    let map: THREE.Texture | null = null;
    if (!his) {
      map = await loadMap(`${import.meta.env.BASE_URL}bodies/${maps.dir}/cloth_base.${look}.webp`, true);
      if (this.coatAsked !== look || !this.file) {
        map.dispose();
        return false;
      }
    }
    cloth.uniforms.uBase.value = map ?? own;
    this.coatMap?.dispose();
    this.coatMap = map;
    this.coat = look;
    return true;
  }
  dispose(): void {
    this.coatMap?.dispose();
    this.coatMap = null;
    this.engine?.removeShadow(this.mesh);
    this.root.removeFromParent();
    for (const m of this.materials) m.dispose();
    if (this.file) this.file.users = Math.max(0, (this.file.users ?? 1) - 1);
    this.file = null;
  }
}
