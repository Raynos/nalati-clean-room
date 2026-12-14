// Chapters 1 and 2 in the game (orders 4.2 and 4.3; V2-BUILD 10, "The Summer Road" and "Grass Taller Than a
// Saddle"). The steps are data (game/data/quests-main.ts); this stages each beat as its step comes, from the step
// the save is on, so a save resumes the beat from its start.
//
//   chapter 1   Marat sits on the south bank with a hurt ewe, his old mare saddled beside him: spoken to, he lends
//               her (`lent:mare`), and she is mounted. The drive is the corner's job played onward (corner-job.ts):
//               the twelve over the ford, through his fold and up the road into the corral, nine or more through
//               its gate (`drive:corral`); the wolf in the grass only watches. Sarybai has walked to the corral to
//               watch them come in: his welcome, and the plain sabre handed up (the step's `give`). Wolves at the
//               flock, fought from the mare: one in the open east of the corral, then a pair.
//   chapter 2   Sarybai sends you west. At the Wolf Meadows' edge you get down (`wolves:down`, on foot within
//               OPENING_AT.edge). On foot, one wolf, then three; below level 4 one comes at a time
//               (ai/common.ts attackLimit), and Whirlwind is shown as the three come. Back at his yurt Marat takes
//               his mare again (`lent:back`).
//
// The lent mare is the game's own steed: while she is lent the rider can sit her and owns no horse, and she will
// not gallop (game.ts syncPlayer). Before Marat lends her she stands saddled at his side and cannot be mounted.
//
// Marat's and Sarybai's motion here is what the animator has: Marat sits (the people's 'sit' loop), the ewe lies at
// his knees, Sarybai stands; the sabre is handed in a talk. The look of the ewe across his knees and of the sabre
// handed up to a rider is specified for the graphics lane (scratchpad notes-for-fable.md, "the opening").

import type { Logic } from '../game/logic.ts';
import type { LoopPose } from '../actors/animator.ts';

/** Where the beats are, on V1's ground. */
export const OPENING_AT = {
  /** Marat on the south bank, a few metres from where the road comes in (the start), facing it, sitting */
  marat: { x: 6.5, z: 221.5, yaw: -0.84 },
  /** the hurt ewe across his knees: this far in front of him, m */
  ewe: 0.55,
  /** his old mare, saddled, at his side */
  mare: { x: 3.6, z: 223.2, yaw: 2.6 },
  /** Sarybai at the corral's gate, watching the flock come in (chapter 1 from the drive to the wolves) */
  elder: { x: 72, z: 90, yaw: -0.23 },
  /** the Wolf Meadows' east edge, where the tall grass begins: on foot within r of it, he is down */
  edge: { x: -50, z: 90, r: 22 },
} as const;

export type OpeningBeat = '' | 'marat' | 'mount' | 'drive' | 'welcome' | 'wolf' | 'pair' | 'west' | 'one' | 'three' | 'back';
/** The beat of each step: chapter 1's, chapter 2's. */
export const CH1_BEATS: OpeningBeat[] = ['marat', 'mount', 'drive', 'welcome', 'wolf', 'pair'];
export const CH2_BEATS: OpeningBeat[] = ['west', 'one', 'three', 'back'];

type Reads = Pick<Logic, 'progress' | 'hasFlag'>;

/** The opening's beat now: the step of chapter 1 or 2 in hand, or '' when neither is. */
export function openingBeat(L: Reads): OpeningBeat {
  const a = L.progress('mq_arrival');
  if (a && !a.done) return CH1_BEATS[a.step] ?? '';
  const w = L.progress('mq_wolves');
  if (w && !w.done) return CH2_BEATS[w.step] ?? '';
  return '';
}

/** Marat's old mare is lent: from his word on the south bank until he takes her back, and never once a horse is yours. */
export function mareLent(L: Pick<Logic, 'hasFlag'>): boolean {
  return L.hasFlag('lent:mare') && !L.hasFlag('lent:back') && !L.hasFlag('unlock:horse');
}

export interface StoryPost {
  x: number;
  z: number;
  yaw: number;
  habit?: LoopPose;
}

/** Who the beat wants where: Marat with his ewe, Sarybai at the corral, Marat beside Sarybai to take his mare back. */
export function storyPosts(beat: OpeningBeat, elderPost: { x: number; z: number; yaw: number } | null): Map<string, StoryPost> {
  const m = new Map<string, StoryPost>();
  const A = OPENING_AT;
  if (beat === 'marat' || beat === 'mount' || beat === 'drive') m.set('shepherd', { ...A.marat, habit: 'sit' });
  if (beat === 'drive' || beat === 'welcome' || beat === 'wolf' || beat === 'pair') m.set('elder', { ...A.elder, habit: 'idle' });
  if (beat === 'back' && elderPost) {
    // at Sarybai's left hand, half turned to him
    const s = Math.sin(elderPost.yaw), c = Math.cos(elderPost.yaw);
    m.set('shepherd', { x: elderPost.x + c * 1.6 + s * 0.4, z: elderPost.z - s * 1.6 + c * 0.4, yaw: elderPost.yaw - 0.6, habit: 'idle' });
  }
  return m;
}

/** The hurt ewe as the stage draws her: a sheep of the cast. */
export interface EweBody {
  x: number;
  z: number;
  yaw: number;
  lie: number;
  graze: number;
  alert: number;
  visible: boolean;
}

/** What the beats ask of the game. */
export interface OpeningHost {
  logic: Logic;
  player: { pos: { x: number; z: number }; mounted: boolean; alive: boolean; bronc?: boolean; dismount(thrown?: boolean): void };
  steed: { x: number; z: number; y: number; yaw: number; speed: number; visible: boolean; wild: boolean };
  ground(x: number, z: number): number;
  hud: { banner(kind: string, text: string, sub?: string, big?: boolean): void };
  /** where people stand for the story (people.ts story), and a person's own post */
  story: Map<string, StoryPost>;
  post(id: string): { x: number; z: number; yaw: number } | null;
  /** chapter 1's drive: stage it (the flock grazing on the bank, or penned in the corral for a save past it) */
  stageRoad(o: { penned: boolean }): Promise<void>;
  /** the drive as staged: its state, begin it, put the rider at its start; null when not staged */
  road(): { state: 'idle' | 'run' | 'passed' | 'failed'; begin(): void; place(): void } | null;
  endRoad(): void;
  /** the hurt ewe, a body of the cast; and let her go */
  ewe(at: { x: number; z: number; yaw: number }): Promise<EweBody>;
  dropEwe(e: EweBody): void;
  /** another job has lent the mare (a door fixture's): leave the saddle alone */
  doorJob(): boolean;
}

export class Opening {
  beat: OpeningBeat = '';
  /** the mare stands saddled at Marat's side and is not yet to be ridden (chapter 1's first beat) */
  holdsMare = false;
  /** the beat's own events, for a probe and the tests: 'lend', 'drive', 'down', 'whirlwind', 'back' */
  readonly said: string[] = [];
  private readonly host: OpeningHost;
  private staging = false;
  private ewe: EweBody | null = null;
  private eweAsked = false;
  private wasLent = false;
  /** the beat was come to in play (not woken into from a save) */
  private live = false;

  constructor(host: OpeningHost) {
    this.host = host;
  }

  /** Once a frame. */
  update(_dt: number): void {
    const H = this.host, L = H.logic;
    const b = openingBeat(L);
    if (b !== this.beat) {
      this.enter(b, this.beat);
      this.beat = b;
    }

    // ---- who stands where
    H.story.clear();
    for (const [id, p] of storyPosts(b, H.post('elder'))) H.story.set(id, p);

    // ---- the mare at Marat's side, saddled, until he lends her
    this.holdsMare = b === 'marat' && !mareLent(L);
    if (this.holdsMare) {
      const M = OPENING_AT.mare, s = H.steed;
      s.wild = false;
      s.visible = true;
      s.x = M.x;
      s.z = M.z;
      s.y = H.ground(M.x, M.z);
      s.yaw = M.yaw;
      s.speed = 0;
    }

    // ---- the hurt ewe across his knees while he sits with her
    const eweHere = b === 'marat' || b === 'mount' || b === 'drive';
    if (eweHere && !this.eweAsked) {
      this.eweAsked = true;
      const A = OPENING_AT.marat;
      void H.ewe({ x: A.x + Math.sin(A.yaw) * OPENING_AT.ewe, z: A.z + Math.cos(A.yaw) * OPENING_AT.ewe, yaw: A.yaw + Math.PI / 2 })
        .then((e) => {
          this.ewe = e;
        })
        .catch(() => undefined);
    }
    if (this.ewe) {
      this.ewe.lie = 1;
      this.ewe.graze = 0;
      this.ewe.visible = eweHere;
      if (!eweHere) {
        H.dropEwe(this.ewe);
        this.ewe = null;
      }
    }

    // ---- chapter 1's drive: the flock is on the bank from the first beat; the drive is begun at its step
    const ch1 = CH1_BEATS.includes(b);
    const road = H.road();
    if (ch1 && !road && !this.staging) {
      this.staging = true;
      const penned = CH1_BEATS.indexOf(b) > CH1_BEATS.indexOf('drive');
      void H.stageRoad({ penned }).finally(() => {
        this.staging = false;
      });
    }
    if (b === 'drive' && road && road.state === 'idle') {
      // woken into the drive from a save: the beat's start is the drive's own, the rider on the mare behind the flock
      if (!this.live) road.place();
      road.begin();
      this.said.push('drive');
    }
    // the flock is let go once chapter 2 is behind him (or for a save past chapter 1 that never staged it)
    if (road && b === '' && !H.doorJob()) H.endRoad();

    // ---- chapter 2: down at the grass's edge
    if (b === 'west' && !H.player.mounted && H.player.alive) {
      const E = OPENING_AT.edge;
      if (Math.hypot(H.player.pos.x - E.x, H.player.pos.z - E.z) < E.r && !L.hasFlag('wolves:down')) {
        L.setFlag('wolves:down');
        this.said.push('down');
      }
    }

    // ---- Marat has his mare back: he is put down from her if he is still up
    const lent = mareLent(L);
    if (this.wasLent && !lent && H.player.mounted && !L.hasFlag('unlock:horse') && !H.doorJob() && !H.player.bronc) {
      H.player.dismount();
      this.said.push('back');
    }
    this.wasLent = lent;
  }

  private enter(b: OpeningBeat, was: OpeningBeat): void {
    // a beat come to from the one before it is live; one woken into from a save (or a skip) is not
    const order = [...CH1_BEATS, ...CH2_BEATS];
    this.live = was !== '' && order.indexOf(b) === order.indexOf(was) + 1;
    if (b === 'mount' && this.live) this.said.push('lend');
    if (b === 'three') {
      // Whirlwind shown: the move above the strike, made for a pack (its skill opens at 2, the chapter's level)
      this.host.hud.banner('For a pack', 'Steppe Whirlwind', 'With wolves about you, the move above the strike: the blade out, all the way round', false);
      this.said.push('whirlwind');
    }
  }
}
