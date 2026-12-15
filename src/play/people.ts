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
import { ACTIVITY_HOSTS, type Logic } from '../game/logic.ts';
import { Human } from '../actors/humanoid.ts';
import { HumanAnimator, type LoopPose } from '../actors/animator.ts';
import type { Figure } from '../actors/figure.ts';
import type { Director } from './director.ts';
import type { Interactable } from './director-types.ts';
import type { TagInfo } from '../ui/floaters.ts';
import { damp, wrapAngle } from '../core/math.ts';
import { WALK, personAt, walkTo, type OpenFn, type PersonNow, type Way } from './people-days.ts';
import { CAMP_POIS, type SiteId, currentSite, onSite } from '../game/site.ts';

/** A person walks to a place their day did not take them (a storm, the story) a little faster than a walk. */
const HURRY = WALK * 1.6;
/** Further than this from where they should be (a load, a rest): they are put there. */
const SNAP = 60;
/** How far a talk reaches to a person (the director's). */
const TALK_R = 2.6;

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
  /** their post (where V1 stood them): where the story finds them */
  post: { x: number; z: number; yaw: number };
  /** the director's talk spot for them: moved with them (inside, it is at their door) */
  it: Interactable | null;
  /** where their day puts them now (people-days.ts), and the way they are walking to it off their day */
  now: PersonNow;
  way: Way | null;
  wayD: number;
  /** inside (asleep, under felt): not seen until spoken to at their door */
  inside: boolean;
  /** the story waits on them: they keep to their post, awake */
  wanted: boolean;
  /** one of the camp's own, by the camp POI they keep to ('' for none): their day is lived where the camp stands now (order 6.4) */
  camp: string;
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
const MOST_HELD = 5, MOST_HELD_PHONE = 2;
/**
 * How far a person is drawn, m. On the phone 80 (a figure there is a few pixels tall on its screen): each of the
 * thirteen costs one to three draws, and the phone tier's worst zone camera was over its 200 with them all drawn.
 */
const SHOW = 150, SHOW_PHONE = 80;
const _look = { x: 0, y: 0, z: 0 };

const HABITS: Record<string, LoopPose> = { smith: 'hammer', bard: 'sit', healer: 'stir', child: 'idle', elder: 'idle', steward: 'guard', kokpar: 'guard' };

export class People {
  readonly group = new THREE.Group();
  readonly list: Person[] = [];
  /** Filled each update for the floaters. */
  readonly tags: TagInfo[] = [];
  private logic: Logic;
  /** where the camp stands (order 6.4) */
  private site: SiteId = 'river';
  private director: Director;
  private markT = 0;
  private tagPool: TagInfo[] = [];
  /** who a talk's line is set round by the staging kit (play/staging.ts `facing`): they turn to face him */
  facing: string | null = null;
  /** people out with you in a chapter, drawn by it in their place (chapter 11's Saule): not seen or spoken to here */
  readonly away = new Set<string>();
  /**
   * Where a chapter's beat wants someone, in place of their post (opening.ts: Marat with his ewe on the south bank,
   * Sarybai at the corral): they keep to it, awake, whatever the hour, doing what it says.
   */
  readonly story = new Map<string, { x: number; z: number; yaw: number; habit?: LoopPose }>();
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
      this.list.push({
        id: def.id, name: def.name, title: def.title, human, anim, x: it.x, y: it.y, z: it.z, home: it.yaw, yaw: it.yaw, mark: '', top: 1.95 * (human.look.height ?? 1), habit, shown: true, body: null, asked: false,
        post: { x: it.x, z: it.z, yaw: it.yaw }, it, now: { x: it.x, z: it.z, yaw: it.yaw, doing: 'work', habit, speed: 0, seen: true }, way: null, wayD: 0, inside: false, wanted: false, camp: CAMP_POIS.has(def.poi) ? def.poi : '',
      });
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
        if ((pr.counts[i] ?? 0) > 0) return;
        if (o.type === 'talk') {
          const p = this.list.find((v) => v.id === o.npc);
          if (p) p.mark = '?';
        } else if (o.type === 'activity') {
          // a step that wants a ride only he starts (chapter 5: the elder sends the knot): he waits at his post for
          // you, where his day would walk him home as you climb into the saddle
          for (const p of this.list) if (ACTIVITY_HOSTS[p.id]?.includes(o.activity)) p.mark = '?';
        }
      });
    }
    for (const id in quests) {
      const q = quests[id];
      if (!q.giver || q.kind === 'main' || q.kind === 'happening' || q.kind === 'bounty') continue;
      if (L.questState(id) !== 'available') continue;
      const p = this.list.find((v) => v.id === q.giver);
      if (p && !p.mark) p.mark = '!';
    }
    // the story waits on whoever has a mark, and on the giver of a chapter that can be taken up: they keep to
    // their post, awake, whatever the hour
    for (const p of this.list) p.wanted = p.mark !== '';
    for (const id in quests) {
      const q = quests[id];
      if (q.kind !== 'main' || !q.giver || L.questState(id) !== 'available') continue;
      const p = this.list.find((v) => v.id === q.giver);
      if (p) p.wanted = true;
    }
  }

  /** The ground's height (game.ts: the world's); none, the spot's height they were made at. */
  ground: ((x: number, z: number) => number) | null = null;
  /** Open ground, for the ways they walk off their day (game.ts: openAt over the surface); none, a straight line. */
  open: OpenFn | null = null;
  /** Whether a storm is on a place (game.ts: the storm cell over it). */
  stormAt: (x: number, z: number) => boolean = () => false;

  /**
   * Each to where their day puts them (people-days.ts) at this hour: walking the day's own walks as the clock
   * goes, hurrying along a way of their own to a place the day did not take them (the storm's, the post the story
   * wants them at), put there at once from further than SNAP. Inside, they are not seen; spoken to at their door,
   * they come out.
   */
  private live(p: Person, dt: number, hour: number, mine: boolean): void {
    const n = p.now;
    const story = this.story.get(p.id);
    if (story && !mine) {
      n.x = story.x;
      n.z = story.z;
      n.yaw = story.yaw;
      n.doing = 'work';
      n.habit = story.habit ?? p.habit;
      n.speed = 0;
      n.seen = true;
    } else if (mine) {
      // spoken to: they stop where they are and stay till the talk is done
      n.x = p.x;
      n.z = p.z;
      n.speed = 0;
      n.seen = true;
      p.way = null;
    } else if (p.wanted || hour < 0) {
      n.x = p.post.x;
      n.z = p.post.z;
      n.yaw = p.post.yaw;
      n.doing = 'work';
      n.habit = p.habit;
      n.speed = 0;
      n.seen = true;
    } else personAt(p.id, hour, this.stormAt(p.post.x, p.post.z), n);
    // the camp's people live their day where the camp stands now: the river camp's day, laid round the current site
    if (!mine && !story && p.camp && this.site !== 'river') {
      const q = onSite(this.site, n.x, n.z, p.camp);
      n.x = q.x;
      n.z = q.z;
    }
    const gap = Math.hypot(n.x - p.x, n.z - p.z);
    let walking = 0;
    if (gap > SNAP || (gap < 2.5 && !p.way)) {
      // on their day's own walk (or there): where the clock says
      p.x = n.x;
      p.z = n.z;
      p.way = null;
      walking = n.speed;
    } else if (gap > 0.05) {
      // off their day: a way of their own, planned once, to where they should be
      const end = p.way ? p.way.pts[p.way.pts.length - 1] : null;
      if (!p.way || !end || Math.hypot(end.x - n.x, end.z - n.z) > 1.5) {
        p.way = this.open ? walkTo({ x: p.x, z: p.z }, { x: n.x, z: n.z }, this.open) : { pts: [{ x: p.x, z: p.z }, { x: n.x, z: n.z }], len: gap };
        p.wayD = 0;
      }
      p.wayD = Math.min(p.way.len, p.wayD + HURRY * dt);
      const pts = p.way.pts;
      let d = p.wayD;
      for (let i = 1; i < pts.length; i++) {
        const L = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
        if (d <= L || i === pts.length - 1) {
          const t = L > 0 ? Math.min(1, d / L) : 1;
          p.x = pts[i - 1].x + (pts[i].x - pts[i - 1].x) * t;
          p.z = pts[i - 1].z + (pts[i].z - pts[i - 1].z) * t;
          n.yaw = Math.atan2(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
          break;
        }
        d -= L;
      }
      walking = HURRY;
      if (p.wayD >= p.way.len) {
        p.x = n.x;
        p.z = n.z;
        p.way = null;
      }
    } else p.way = null;
    if (this.ground) p.y = this.ground(p.x, p.z);
    p.home = n.yaw;
    p.inside = !n.seen && walking === 0 && Math.hypot(n.x - p.x, n.z - p.z) < 0.05;
    p.anim.s.speed = walking;
    p.anim.s.moveYaw = 0;
    p.human.root.position.set(p.x, p.y, p.z);
    const it = p.it;
    if (it) {
      it.x = p.x;
      it.z = p.z;
      it.y = p.y;
      it.yaw = n.yaw;
      // inside, they are still to be had at their door: spoken to, they come out (`mine` above)
      it.radius = this.away.has(p.id) ? 0 : TALK_R;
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

  /** `hour`: the sky's (people-days.ts: their days); none (-1), each stands at their post as V1 stood them. */
  update(dt: number, px: number, py: number, pz: number, cam: THREE.Vector3, hour = -1): void {
    this.site = currentSite(this.logic);
    this.markT -= dt;
    if (this.markT <= 0) {
      this.markT = 0.7;
      this.refreshMarks();
    }
    // the one the staging kit sets the line round turns to him (order 4.1a), else the one the talk is with
    const talking = this.director.dialogue ? this.facing ?? this.director.dialogue.npc : null;
    for (const t of this.tags) this.tagPool.push(t);
    this.tags.length = 0;
    let held = 0;
    for (const p of this.list) if (p.body || p.asked) held++;
    const phone = this.engine.quality.tier === 'phone';
    const most = phone ? MOST_HELD_PHONE : MOST_HELD;
    for (const p of this.list) {
      this.live(p, dt, hour, talking === p.id);
      const dc = Math.hypot(p.x - cam.x, p.z - cam.z);
      const show = dc < (phone ? SHOW_PHONE : SHOW) && !p.inside && !this.away.has(p.id);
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
      // what their day has them doing (people-days.ts); walking, the walk is the animator's from their speed
      const habit = s.speed > 0 ? 'idle' : p.now.habit;
      s.loop = mine ? 'talk' : d < 3.2 && habit !== 'sit' ? 'idle' : habit;
      // each sits his own way: hands on his knees, leaning back on a hand, or bent over his lap (the shepherd's
      // hands are on the hurt ewe before him)
      s.sitWay = p.id === 'shepherd' ? 3 : [0, 1, 3][(p.id.charCodeAt(0) + p.id.length) % 3];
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
