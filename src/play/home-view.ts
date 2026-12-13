// What is yours, seen (orders 5.8 and 5.11): your own yurt standing where you pitched it, and your horse in the saddle,
// bridle and blanket you chose. The systems are src/game/home.ts and the equipped tack in the logic; this only draws
// them. The yurt is the camp kit's own yurt (camp-kit.ts) in colours no yurt of the ring has, with a hitching post by
// its door; struck, it is not drawn. It is built again only when it is pitched somewhere else.
import * as THREE from 'three';
import { CampBuilder, campKit, campMaterial, campPalette } from '../world/camp-kit.ts';
import { tackLook } from '../actors/tack-looks.ts';
import { yurt } from '../game/home.ts';
import type { Logic } from '../game/logic.ts';
import type { HorseBody } from '../actors/horse-body.ts';

/** Your yurt's colours: a teal band edged in gold, and a door in your coat's blue. The ring's are blue, green, ochre and red. */
const BAND = 0x1f7a86, BAND2 = 0xd8a437, DOOR = 0x2a4a8c;
/** as the ring's yurts are sized (their r 2.8 on the kit's 3 m yurt) */
const SCALE = 2.8 / 3;

export class HomeView {
  readonly group = new THREE.Group();
  private mesh: THREE.Mesh | null = null;
  private shade: THREE.Mesh | null = null;
  private mat: THREE.ShaderMaterial | null = null;
  private where = '';
  private tack = '';
  private wait = 0;

  private engine: { castShadow(o: THREE.Mesh): THREE.Mesh };
  private logic: Logic;
  private horse: HorseBody;
  private ground: (x: number, z: number) => number;

  constructor(engine: { castShadow(o: THREE.Mesh): THREE.Mesh }, logic: Logic, horse: HorseBody, ground: (x: number, z: number) => number) {
    this.engine = engine;
    this.logic = logic;
    this.horse = horse;
    this.ground = ground;
  }

  /** Each frame; the save is read a few times a second, not every frame. */
  update(dt: number): void {
    this.wait -= dt;
    if (this.wait > 0) return;
    this.wait = 0.25;
    const L = this.logic;
    const tack = `${L.equipped('saddle')?.look},${L.equipped('bridle')?.look},${L.equipped('blanket')?.look}`;
    if (tack !== this.tack) {
      this.tack = tack;
      this.horse.setTackLook(tackLook(L.equipped('saddle')?.look, L.equipped('bridle')?.look, L.equipped('blanket')?.look));
    }
    const at = yurt(L).at;
    // (the kit may not be read yet: asked again until it is)
    const where = at && campKit() ? `${at.x.toFixed(2)},${at.z.toFixed(2)},${at.yaw.toFixed(3)}` : '';
    if (where === this.where) return;
    this.where = where;
    if (this.mesh) {
      this.group.remove(this.mesh);
      this.shade?.removeFromParent();
      this.mesh.geometry.dispose();
      this.mesh = this.shade = null;
    }
    if (!at || !where) return;
    const kit = campKit()!;
    const b = new CampBuilder(kit.near?.yurt ? 'near' : 'lite');
    const up = new THREE.Vector3(0, 1, 0);
    const place = (x: number, z: number, yaw: number, s: number): THREE.Matrix4 =>
      new THREE.Matrix4().compose(new THREE.Vector3(x, this.ground(x, z) - 0.06, z), new THREE.Quaternion().setFromAxisAngle(up, yaw), new THREE.Vector3(s, s, s));
    b.add('yurt', place(at.x, at.z, at.yaw, SCALE), campPalette({ band: BAND, band2: BAND2, door: DOOR }));
    // the hitching post, to the door's right as you come out of it
    const dx = Math.sin(at.yaw), dz = Math.cos(at.yaw);
    b.add('post', place(at.x + dx * 3.6 - dz * 1.7, at.z + dz * 3.6 + dx * 1.7, at.yaw, 1), campPalette());
    if (b.empty) return;
    this.mesh = new THREE.Mesh(b.build(), (this.mat ??= campMaterial()));
    this.group.add(this.mesh);
    this.shade = this.engine.castShadow(this.mesh);
  }
}
