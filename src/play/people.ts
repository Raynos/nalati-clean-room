// The people of the zone: every NPC the director knows about gets a body at
// their spot, an idle habit, a head that follows you, and a name tag with a
// quest mark. Bodies far from the camera are not animated.
//
// Each has a body of their own, built in Blender by script (public/bodies/,
// docs/look/people/README.md): it is fetched when you come within 36 m, wears
// the V1 figure joint for joint (so the habits, the turn to you and the talk
// are the game's own), and is let go again past 70 m. Until it is read, and
// if it cannot be, V1's figure is drawn.

import * as THREE from 'three';
import type { Engine } from '../core/engine.ts';
import type { Logic } from '../game/logic.ts';
import { Human } from '../actors/humanoid.ts';
import { HumanAnimator, type LoopPose } from '../actors/animator.ts';
import type { Figure } from '../actors/figure.ts';
import type { Director } from './director.ts';
import type { TagInfo } from '../ui/floaters.ts';
import { damp, wrapAngle } from '../core/math.ts';

interface Person {
  id: string;
  name: string;
  title: string;
  human: Human;
  anim: HumanAnimator;
  x: number;
  y: number;
  z: number;
  home: number;
  yaw: number;
  mark: string;
  top: number;
  habit: LoopPose;
  shown: boolean;
  /** the body built for them, once read; `asked`: it is being fetched, or could not be */
  body: Figure | null;
  asked: boolean;
}

/** Whose built body each wears (public/bodies/<name>.glb), by the id in src/game/data/npcs.ts. */
export const BODY_OF: Record<string, string> = {
  elder: 'elder', smith: 'smith', healer: 'healer', hunter: 'hunter', bard: 'bard', trader: 'trader', shepherd: 'marat',
  child_aruzhan: 'aruzhan', child_timur: 'timur', kokpar_master: 'kokpar', race_steward: 'steward', horsemaster: 'horsemaster',
  eagle_hunter: 'berkutchi',
};
const FETCH_WITHIN = 36;
const LET_GO_PAST = 70;
// (a body's maps are about 26 MB on the card: at most this many are held at once, fewer on a phone. docs/FEEL.md,
// the load budget)
const MOST_HELD = 5, MOST_HELD_PHONE = 3;
const _look = { x: 0, y: 0, z: 0 };

const HABITS: Record<string, LoopPose> = { smith: 'hammer', bard: 'sit', healer: 'stir', child: 'idle', elder: 'idle', steward: 'guard', kokpar: 'guard' };

export class People {
  readonly group = new THREE.Group();
  readonly list: Person[] = [];
  /** Filled each update for the floaters. */
  readonly tags: TagInfo[] = [];
  private logic: Logic;
  private director: Director;
  private markT = 0;
  private tagPool: TagInfo[] = [];
  private engine: Engine;
  /** one body is fetched at a time, so a village come upon does not arrive in one frame */
  private fetching = false;

  constructor(engine: Engine, logic: Logic, director: Director) {
    this.engine = engine;
    this.logic = logic;
    this.director = director;
    for (const it of director.interactables) {
      if (it.kind !== 'npc') continue;
      const def = logic.data.npcs[it.ref];
      if (!def) continue;
      const human = new Human(def.look, engine);
      const anim = new HumanAnimator(human);
      human.root.position.set(it.x, it.y, it.z);
      human.root.rotation.y = it.yaw;
      this.group.add(human.root);
      const habit = HABITS[def.look] ?? 'idle';
      anim.s.loop = habit;
      this.list.push({ id: def.id, name: def.name, title: def.title, human, anim, x: it.x, y: it.y, z: it.z, home: it.yaw, yaw: it.yaw, mark: '', top: 1.95 * (human.look.height ?? 1), habit, shown: true, body: null, asked: false });
    }
  }

  /** '!' has a quest for you, '?' is waiting for you, '' nothing. */
  private refreshMarks(): void {
    const L = this.logic;
    const quests = L.data.quests;
    for (const p of this.list) p.mark = '';
    for (const pr of L.active()) {
      const q = quests[pr.id];
      const step = q?.steps[pr.step];
      if (!step) continue;
      step.objectives.forEach((o, i) => {
        if (o.type !== 'talk' || (pr.counts[i] ?? 0) > 0) return;
        const p = this.list.find((v) => v.id === o.npc);
        if (p) p.mark = '?';
      });
    }
    for (const id in quests) {
      const q = quests[id];
      if (!q.giver || q.kind === 'main' || q.kind === 'happening' || q.kind === 'bounty') continue;
      if (L.questState(id) !== 'available') continue;
      const p = this.list.find((v) => v.id === q.giver);
      if (p && !p.mark) p.mark = '!';
    }
  }

  get(id: string): Person | undefined {
    return this.list.find((p) => p.id === id);
  }

  /** Fetch a person's built body and put it on their figure. */
  private async dress(p: Person, name: string): Promise<void> {
    p.asked = true;
    this.fetching = true;
    try {
      const { loadFigure } = await import('../actors/figure.ts');
      const body = await loadFigure(name, this.engine, undefined, (this.list.indexOf(p) * 0.213) % 1);
      this.group.add(body.root);
      body.follow(p.human);
      body.pose({ dt: 0 });
      p.body = body;
    } catch (e) {
      console.warn(`the body of ${p.id} could not be read: the game's own figure stays`, e);
    }
    this.fetching = false;
  }

  /** Let a far person's built body go: V1's figure is theirs again (it is not drawn at that range either). */
  private async undress(p: Person, name: string): Promise<void> {
    const body = p.body;
    if (!body) return;
    p.body = null;
    p.asked = false;
    body.dispose();
    const { releaseBodyFile } = await import('../actors/skin-body.ts');
    releaseBodyFile(name);
  }

  update(dt: number, px: number, py: number, pz: number, cam: THREE.Vector3): void {
    this.markT -= dt;
    if (this.markT <= 0) {
      this.markT = 0.7;
      this.refreshMarks();
    }
    const talking = this.director.dialogue?.npc ?? null;
    for (const t of this.tags) this.tagPool.push(t);
    this.tags.length = 0;
    let held = 0;
    for (const p of this.list) if (p.body || p.asked) held++;
    const most = this.engine.quality.tier === 'phone' ? MOST_HELD_PHONE : MOST_HELD;
    for (const p of this.list) {
      const dc = Math.hypot(p.x - cam.x, p.z - cam.z);
      const show = dc < 150;
      if (show !== p.shown) {
        p.shown = show;
        p.human.root.visible = show;
        if (p.body) p.body.root.visible = show;
      }
      const wears = BODY_OF[p.id];
      if (wears) {
        if (!p.asked && !this.fetching && held < most && dc < FETCH_WITHIN) void this.dress(p, wears);
        else if (p.body && dc > LET_GO_PAST) void this.undress(p, wears);
      }
      if (!show) continue;
      const dx = px - p.x;
      const dz = pz - p.z;
      const d = Math.hypot(dx, dz);
      const mine = talking === p.id;
      const s = p.anim.s;
      // face whoever is speaking to you; otherwise only the head follows
      const want = mine ? Math.atan2(dx, dz) : p.home;
      p.yaw += wrapAngle(want - p.yaw) * Math.min(1, dt * 5);
      p.human.root.rotation.y = p.yaw;
      const rel = wrapAngle(Math.atan2(dx, dz) - p.yaw);
      const look = d < 7 && Math.abs(py - p.y) < 3 && Math.abs(rel) < 1.5 ? rel : 0;
      s.lookYaw = damp(s.lookYaw, look * 0.8, 5, dt);
      s.loop = mine ? 'talk' : d < 3.2 && p.habit !== 'sit' ? 'idle' : p.habit;
      if (dc < 60) p.anim.update(dt);
      if (p.body && dc < 60) {
        // their eyes go to you when you are near; they speak while the talk is theirs
        _look.x = px;
        _look.y = py + 1.55;
        _look.z = pz;
        p.body.pose({ dt, look: d < 7 ? _look : null, talk: mine ? 1 : 0, mood: mine ? 'warm' : 'calm' });
      }
      if (dc < 42) {
        const t = this.tagPool.pop() ?? { key: '', name: '', title: '', mark: '', x: 0, y: 0, z: 0, near: false };
        t.key = p.id;
        t.name = p.name;
        t.title = p.title;
        t.mark = mine ? '' : p.mark;
        t.x = p.x;
        t.y = p.y + (s.loop === 'sit' ? p.top * 0.72 : p.top) + 0.18;
        t.z = p.z;
        t.near = d < 14 && !mine;
        if (t.near || t.mark) this.tags.push(t);
        else this.tagPool.push(t);
      }
    }
  }
}
