// The people of the zone: every NPC the director knows about gets a body at
// their spot, an idle habit, a head that follows you, and a name tag with a
// quest mark. Bodies far from the camera are not animated.

import * as THREE from 'three';
import type { Engine } from '../core/engine.ts';
import type { Logic } from '../game/logic.ts';
import { Human } from '../actors/humanoid.ts';
import { HumanAnimator, type LoopPose } from '../actors/animator.ts';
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
}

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

  constructor(engine: Engine, logic: Logic, director: Director) {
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
      this.list.push({ id: def.id, name: def.name, title: def.title, human, anim, x: it.x, y: it.y, z: it.z, home: it.yaw, yaw: it.yaw, mark: '', top: 1.95 * (human.look.height ?? 1), habit, shown: true });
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

  update(dt: number, px: number, py: number, pz: number, cam: THREE.Vector3): void {
    this.markT -= dt;
    if (this.markT <= 0) {
      this.markT = 0.7;
      this.refreshMarks();
    }
    const talking = this.director.dialogue?.npc ?? null;
    for (const t of this.tags) this.tagPool.push(t);
    this.tags.length = 0;
    for (const p of this.list) {
      const dc = Math.hypot(p.x - cam.x, p.z - cam.z);
      const show = dc < 150;
      if (show !== p.shown) {
        p.shown = show;
        p.human.root.visible = show;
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
