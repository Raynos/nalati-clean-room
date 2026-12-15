// The world director: everything the player can walk up to and act on, and
// the scripted glue between the world and Logic. No three.js, no DOM: the
// HUD draws `prompt`, `dialogue`, `shop`, `board`, `place`; views read
// `pickups`, `targets`, `marks`, `interactables`; game.ts implements the
// DirectorHost callbacks (see director-types.ts).
//
// Frame order (host):
//   1. director.update(dt, player)     prompt, POI discovery, barrow rooms, falls, the khan's burst
//   2. input: director.interact() / advance() / choose(id) / close() / closeShop() / closeBoard()
//   3. arrows: director.arrowHit(x, y, z) where a player arrow comes to rest
//
// Logic itself emits 'npc:talk' inside logic.talk(), so the director never
// emits it again (a second emit would tick the next step's talk objective).
//
// Allocation: `prompt` and `dialogue` are reused objects (compare id / text /
// index, not identity); `pickups`, `targets`, `interactables` are stable
// arrays of stable objects. update() allocates nothing in the steady state.

import type { Actor } from '../game/ai/types.ts';
import type { Bus, DialogueLine, TimePhase } from '../game/contract.ts';
import type { Logic, TalkResult } from '../game/logic.ts';
import { POIS, type Poi, type Zone, getPoi, getZone } from '../world/layout.ts';
import type {
  DialogueOption, DialogueView, DirectorHost, DirectorOpts, DirectorPlayer, DirectorSave, Interactable, PickupState,
  Prompt, PromptIcon, ShopView, Spot, Target,
} from './director-types.ts';
import {
  BARROW_DOOR, BURST_KHAN, BURST_PLAYER, CHASM, ENTRY, EXIT_AT, GOLD_DOOR, SURFACE_OUT, type DRoom, floorAt, roomAnchor,
  roomName,
} from './dungeon-plan.ts';

/** The chasm stair's grille, x on the hall's side (order 8.3). */
const GRILLE_X = 145.8;
import {
  BOARD, BUTTS, BUTT_Y, CAMPFIRE, LANE_MARKS, MARE_LINE, MARKS, NPC_SPOTS, PICKUPS, PICKUP_QUEST, PICKUP_TEXT, RIBBON_POLE, VISTAS,
} from './placements.ts';
import { CAMP_POIS, type SiteId, currentSite, onSite } from '../game/site.ts';
import { FINDS_LOW_SUN, FINDS_SADDLE, lowSun } from '../game/data/finds.ts';
import { ARCADE } from '../game/pressure.ts';

/**
 * From the saddle, arcade (2026-12-15 finish; on with ARCADE.on): a talk, a hand-in, a pick-up, the ribbon pole, the
 * mares' milking, the board and the fire are taken from the saddle from `reach` m (the mount's own reach) at any pace;
 * a door into the ground (the barrow's, the gold door, the way out) is fought on foot: pressed from the saddle, the game
 * gets him down at it (DirectorHost.getDown) before it opens. A place a step asks
 * him to ride to counts from `ring` m outside its own edge while he rides (as the race gates are taken from 15 m).
 */
export const SADDLE_REACH = {
  reach: 4.5, ring: 15, foot: new Set(['door', 'exit']),
  /** the places steps ask him to ride to (not the climbs' tops, which stay on foot and at their own edge) */
  ridden: new Set(['bridge', 'lone_tree', 'herd_range', 'riders_ridge', 'storm_ground', 'kokpar_field']),
};

const PHASES: TimePhase[] = ['dawn', 'day', 'dusk', 'night'];
const PHASE_TEXT: Record<TimePhase, string> = { dawn: 'Rest until dawn', day: 'Rest until midday', dusk: 'Rest until dusk', night: 'Rest until nightfall' };
/** A talk session ends when the player walks this far from the NPC. */
const TALK_LEAVE = 6;
/** Height window for reaching an interactable (separates the barrow from the grass above). */
const REACH_DY = 2.6;
/** Facing weight in the prompt score (metres per unit of 1 - cos). */
const FACING_W = 1.5;
/** what the step under way names wins the prompt over anything else in reach (2026-12-15 finish) */
const STEP_FIRST = 100;
/** Fraction of max HP a fall into the chasm costs. */
const FALL_DAMAGE = 0.25;

interface Session {
  npc: string | null;
  lines: DialogueLine[];
  index: number;
  options: DialogueOption[];
  vendor: boolean;
  then?: () => void;
}

export class Director {
  /** The best thing in reach, or null. Reused object. */
  prompt: Prompt | null = null;
  /** The conversation on screen, or null. Reused object. */
  dialogue: DialogueView | null = null;
  /** An open vendor; the UI calls logic.buy/sell/price/stockLeft itself. */
  shop: ShopView | null = null;
  /** The bounty board is open; the UI lists logic.bountyBoard() and calls logic.accept. */
  board = false;
  /** Where the camp stands now (order 6.4): its fire, board, pole and people are there. */
  site: SiteId = 'river';
  /** The camp's own interactables, at the river camp: moved round the current site. */
  private readonly riverAt = new Map<string, { x: number; z: number; a: string }>();
  /** Name of where the player is (smallest POI around them, or the barrow room). */
  place = '';
  /** Every interactable in the zone and the barrow. Stable. */
  readonly interactables: Interactable[] = [];
  /** The camp's archery butts. Stable. */
  readonly targets: Target[] = [];
  /** World pickups with live taken/shown flags. Stable. */
  readonly pickups: PickupState[] = [];
  /** Eagle-markable balbals (another module drives the eagle). */
  readonly marks = MARKS;

  private readonly logic: Logic;
  private readonly bus: Bus;
  private readonly host: DirectorHost;
  private readonly zone: Zone;
  private readonly actors: readonly Actor[] | null;
  private readonly burstDelay: number;
  private readonly offs: Array<() => void> = [];

  private readonly byId = new Map<string, Interactable>();
  private readonly talkText = new Map<string, string>();
  private readonly pickupById = new Map<string, PickupState>();
  /** finds seen only from the saddle, or only in the low sun (order 5.9): shown again each frame */
  private readonly gated: PickupState[] = [];
  private readonly inside: boolean[] = POIS.map(() => false);
  private readonly promptObj: Prompt = { id: '', icon: 'talk', text: '' };
  private readonly view: DialogueView = {
    npc: null, speaker: '', title: '', who: '', line: '', index: 0, total: 0, options: [], vendor: false,
  };
  private readonly noOptions: DialogueOption[] = [];
  private session: Session | null = null;
  private readonly queue: Session[] = [];
  /** talks kept waiting by a fight (breakOff), shown once it is over */
  private held = false;
  private readonly viewed = new Set<string>();

  private readonly player: DirectorPlayer = { x: 0, y: 0, z: 0, yaw: 0, mounted: false, room: null, alive: true };
  private underground = false;
  private reannounce = false;
  private falling = false;
  /** Seconds until the khan's burst carries everyone up; < 0 = none pending. */
  private burstT = -1;

  constructor(logic: Logic, bus: Bus, host: DirectorHost, opts: DirectorOpts = {}) {
    this.logic = logic;
    this.bus = bus;
    this.host = host;
    this.zone = opts.zone ?? getZone();
    this.actors = opts.actors ?? null;
    this.burstDelay = opts.burstDelay ?? 2;
    this.build();
    this.refreshPickups();

    const refresh = (): void => this.refreshPickups();
    this.offs.push(bus.on('dialogue', (e) => {
      // said on the move (order 4.1a): riding at speed or in a fight, no card stops him
      if (e.lines.length && this.host.aside?.(e.lines)) {
        e.then?.();
        return;
      }
      this.enqueue({ npc: null, lines: e.lines, index: 0, options: this.noOptions, vendor: false, then: e.then });
    }));
    this.offs.push(bus.on('quest:step', () => {
      this.reannounce = true;
      refresh();
    }));
    this.offs.push(bus.on('quest:started', refresh));
    this.offs.push(bus.on('quest:done', refresh));
    this.offs.push(bus.on('quest:removed', refresh));
    this.offs.push(bus.on('world:pickup', refresh));
    this.offs.push(bus.on('flag:set', (e) => {
      if (e.flag === 'khan:phase2' && this.burstT < 0) this.burstT = this.burstDelay;
    }));
  }

  // ---------------------------------------------------------------- registry

  private ground(x: number, z: number): number {
    return this.host.heightAt ? this.host.heightAt(x, z) : this.zone.heightAt(x, z);
  }

  private add(i: Omit<Interactable, 'y'> & { y?: number }): void {
    const it: Interactable = { ...i, y: i.y ?? this.ground(i.x, i.z) };
    this.interactables.push(it);
    this.byId.set(it.id, it);
  }

  private build(): void {
    const npcs = this.logic.data.npcs;
    // NPCs without an authored spot stand on a ring round their POI
    const ringN = new Map<string, number>();
    for (const n of Object.values(npcs)) {
      let s = NPC_SPOTS[n.id];
      if (!s) {
        const p = getPoi(n.poi);
        const k = ringN.get(n.poi) ?? 0;
        ringN.set(n.poi, k + 1);
        const a = k * 2.1;
        const x = p.x + Math.sin(a) * Math.min(4, p.r * 0.6);
        const z = p.z + Math.cos(a) * Math.min(4, p.r * 0.6);
        s = { npc: n.id, x, z, yaw: Math.atan2(p.x - x, p.z - z) };
      }
      this.add({ id: n.id, kind: 'npc', x: s.x, z: s.z, radius: 2.6, room: null, yaw: s.yaw, foot: false, ref: n.id });
      if (CAMP_POIS.has(n.poi)) this.riverAt.set(n.id, { x: s.x, z: s.z, a: n.poi });
      this.talkText.set(n.id, `Talk to ${n.name}`);
    }
    this.add({ id: 'campfire', kind: 'rest', x: CAMPFIRE.x, z: CAMPFIRE.z, radius: 2.8, room: null, yaw: 0, foot: true, ref: 'campfire' });
    // the camp's mares on their line, milked once a day for kumis (order 5.12a)
    this.add({ id: 'mares', kind: 'milk', x: MARE_LINE.x, z: MARE_LINE.z, radius: 3, room: null, yaw: 0, foot: true, ref: 'mares' });
    this.riverAt.set('mares', { x: MARE_LINE.x, z: MARE_LINE.z, a: MARE_LINE.anchor });
    this.add({ id: 'bounty_board', kind: 'board', x: BOARD.x, z: BOARD.z, radius: 2.4, room: null, yaw: BOARD.yaw, foot: true, ref: 'bounty_board' });
    this.add({ id: 'ribbon_pole', kind: 'pole', x: RIBBON_POLE.x, z: RIBBON_POLE.z, radius: 2.4, room: null, yaw: 0, foot: true, ref: 'ribbon_pole' });
    for (const id of ['campfire', 'bounty_board', 'ribbon_pole']) this.riverAt.set(id, { x: this.byId.get(id)!.x, z: this.byId.get(id)!.z, a: id });
    this.add({ id: 'barrow_door', kind: 'door', x: BARROW_DOOR.x, z: BARROW_DOOR.z, radius: 3, room: null, yaw: BARROW_DOOR.yaw, foot: true, ref: 'barrow_door' });
    this.add({ id: 'gold_door', kind: 'door', x: GOLD_DOOR.x, y: GOLD_DOOR.y, z: GOLD_DOOR.z - 0.8, radius: 3, room: 'guardian_vault', yaw: GOLD_DOOR.yaw, foot: true, ref: 'gold_door' });
    this.add({ id: 'barrow_exit', kind: 'exit', x: EXIT_AT.x, y: floorAt(EXIT_AT.x, EXIT_AT.z, 'antechamber'), z: EXIT_AT.z, radius: 2.4, room: 'antechamber', yaw: 0, foot: true, ref: 'barrow_exit' });
    for (const v of VISTAS) this.add({ id: `vista:${v.poi}`, kind: 'vista', x: v.x, z: v.z, radius: 4, room: null, yaw: 0, foot: false, ref: v.poi });
    for (const p of PICKUPS) {
      const ps: PickupState = { ...p, y: this.ground(p.x, p.z), taken: false, shown: false };
      this.pickups.push(ps);
      this.pickupById.set(p.id, ps);
      if (FINDS_SADDLE.has(p.id) || FINDS_LOW_SUN.has(p.id)) this.gated.push(ps);
      this.add({ id: p.id, kind: 'pickup', x: p.x, y: ps.y, z: p.z, radius: 1.8, room: null, yaw: 0, foot: true, ref: p.kind });
    }
    for (const b of BUTTS) this.targets.push({ x: b.x, y: this.ground(b.x, b.z) + BUTT_Y, z: b.z, yaw: b.yaw, r: b.r });
    for (const b of LANE_MARKS) this.targets.push({ x: b.x, y: this.ground(b.x, b.z) + BUTT_Y, z: b.z, yaw: b.yaw, r: b.r, lane: true });
  }

  /** Stand the camp at this site (order 6.4): the fire, the board, the pole and the camp's people. */
  setSite(site: SiteId): void {
    if (site === this.site) return;
    this.site = site;
    for (const [id, at] of this.riverAt) {
      const it = this.byId.get(id);
      if (!it) continue;
      const p = onSite(site, at.x, at.z, at.a);
      it.x = p.x;
      it.z = p.z;
      it.y = this.ground(p.x, p.z);
    }
  }

  /** Recompute which pickups are taken / offered (called on quest and pickup events; cheap). */
  refreshPickups(): void {
    const L = this.logic;
    for (const p of this.pickups) {
      p.taken = L.pickedUp(p.id);
      p.shown = !p.taken && this.wanted(p.kind) && this.visible(p);
    }
  }

  /** A find seen only from the saddle is hidden from a rider on foot; one cut for the low sun is read only in it. */
  private visible(p: PickupState): boolean {
    if (FINDS_SADDLE.has(p.id) && !this.player.mounted) return false;
    if (FINDS_LOW_SUN.has(p.id) && !lowSun(this.player.hour ?? 12)) return false;
    return true;
  }

  private wanted(kind: string): boolean {
    const qid = PICKUP_QUEST[kind];
    if (!qid) return true;
    const pr = this.logic.progress(qid);
    if (!pr || pr.done) return false;
    const st = this.logic.data.quests[qid]?.steps[pr.step];
    return !!st && st.objectives.some((o) => o.type === 'pickup' && o.kind === kind);
  }

  // ---------------------------------------------------------------- state queries

  /** The barrow door stands open (derived from Logic). */
  barrowOpen(): boolean {
    return this.logic.hasFlag('barrow:open') || this.logic.completions('mq_barrow') > 0;
  }

  /** The gold door stands open (derived from Logic). */
  goldOpen(): boolean {
    return this.logic.hasFlag('khan:wake') || this.logic.completions('mq_khan') > 0;
  }

  /** Whether a door is open: 'barrow_door' | 'gold_door'. */
  doorOpen(id: string): boolean {
    return id === 'barrow_door' ? this.barrowOpen() : id === 'gold_door' ? this.goldOpen() : false;
  }

  /** The khan has broken out and still lives. */
  khanOut(): boolean {
    return this.logic.hasFlag('khan:phase2') && !this.logic.hasFlag('khan:fallen');
  }

  /** The player is in the barrow (as of the last update). */
  get isUnderground(): boolean {
    return this.underground;
  }

  /**
   * EncounterHost.roomAnchor: a room's spawn anchor, or null while the barrow
   * is shut or the player is above ground (the gold chamber stays anchored
   * while the khan rides the steppe).
   */
  roomAnchor(room: string): DRoom['anchor'] | null {
    return roomAnchor(room, { open: this.barrowOpen(), awake: this.underground, khanOut: this.khanOut() });
  }

  // ---------------------------------------------------------------- the frame

  update(dt: number, player: DirectorPlayer): void {
    this.setSite(currentSite(this.logic));
    const P = this.player;
    P.x = player.x;
    P.y = player.y;
    P.z = player.z;
    P.yaw = player.yaw;
    P.mounted = player.mounted;
    P.room = player.room ? player.room : null;
    P.alive = player.alive;
    P.hour = player.hour;
    for (const g of this.gated) g.shown = !g.taken && this.wanted(g.kind) && this.visible(g);
    this.underground = P.room !== null;

    if (!P.alive) {
      this.closeAll();
      this.prompt = null;
      return;
    }

    // a talk kept waiting by a fight (breakOff) comes once the fight is over
    if (this.held && !this.session && !this.shop && !this.board && !this.host.threat?.()) {
      this.held = false;
      const next = this.queue.shift();
      if (next) {
        this.session = next;
        this.show();
      }
    }
    this.watchKhan(dt);
    this.discover();
    if (this.underground) {
      this.barrowFlags();
      this.checkFall();
    } else this.falling = false;

    // walk away from a conversation or a stall and it ends
    const s = this.session;
    const talkNpc = s?.npc ?? this.shop?.npc ?? null;
    if (talkNpc) {
      const it = this.byId.get(talkNpc);
      if (it && Math.hypot(it.x - P.x, it.z - P.z) > TALK_LEAVE) this.closeAll();
    }

    this.pickPrompt();
  }

  private discover(): void {
    const P = this.player;
    if (this.underground) {
      for (let i = 0; i < this.inside.length; i++) this.inside[i] = false;
      this.place = roomName(P.room!);
      this.reannounce = false;
      return;
    }
    let best: Poi | null = null;
    const again = this.reannounce;
    this.reannounce = false;
    for (let i = 0; i < POIS.length; i++) {
      const p = POIS[i];
      const dx = P.x - p.x;
      const dz = P.z - p.z;
      // (arcade: in the saddle a place counts from SADDLE_REACH.ring m outside its edge)
      const r = P.mounted && ARCADE.on && SADDLE_REACH.ridden.has(p.id) ? p.r + SADDLE_REACH.ring : p.r;
      const inn = dx * dx + dz * dz <= r * r;
      if (inn && (!this.inside[i] || again)) this.bus.emit('poi:enter', { poi: p.id });
      this.inside[i] = inn;
      if (inn && (!best || p.r < best.r)) best = p;
    }
    this.place = best ? best.name : '';
  }

  private barrowFlags(): void {
    if (!this.barrowOpen()) return;
    const P = this.player;
    const L = this.logic;
    const room = P.room;
    const beyond = room === 'guardian_vault' || room === 'gold_chamber';
    if (!L.hasFlag('barrow:hall') && (beyond || room === 'chasm' || (room === 'hall_forty' && P.x > 144.5))) L.setFlag('barrow:hall');
    if (!L.hasFlag('barrow:chasm') && (beyond || (room === 'chasm' && P.x >= CHASM.crossedX && P.y >= CHASM.ledgeY - 1))) L.setFlag('barrow:chasm');
    // order 8.3: a grille bars the stair down to the chasm until the Forty's marks in the ossuary are covered
    if (room === 'hall_forty' && P.x > GRILLE_X && !L.hasFlag('puzzle:barrow') && !L.hasFlag('barrow:chasm')) {
      const x = GRILLE_X - 1.2;
      const z = Math.min(45, Math.max(43, P.z));
      this.host.travel({ x, y: floorAt(x, z, 'hall_forty'), z, yaw: -Math.PI / 2, room: 'hall_forty' });
      this.bus.emit('toast', { text: 'A grille of bronze bars the stair. On it, the marks of the Forty, as on the ossuary floor.', tone: 'lore' });
    }
  }

  private checkFall(): void {
    const P = this.player;
    if (P.room !== CHASM.room) {
      this.falling = false;
      return;
    }
    if (P.y < CHASM.fallY) {
      if (this.falling) return;
      this.falling = true;
      const r = CHASM.respawn;
      const to: Spot = { x: r.x, y: r.y, z: r.z, yaw: r.yaw, room: r.room };
      if (this.host.onFall) this.host.onFall(to, FALL_DAMAGE);
      else this.host.travel(to);
    } else if (P.y > CHASM.fallY + 1) this.falling = false;
  }

  /** The khan's burst: detect it (flag or actor pose), then carry him and the player up onto the mound. */
  private watchKhan(dt: number): void {
    const acts = this.actors;
    if (acts && this.burstT < 0) {
      for (let i = 0; i < acts.length; i++) {
        const a = acts[i];
        if (a.alive && a.def.archetype === 'khan' && a.room === 'gold_chamber' && a.pose === 'special' && a.attack === 'burst') {
          this.burstT = this.burstDelay;
          break;
        }
      }
    }
    if (this.burstT < 0) return;
    this.burstT -= dt;
    if (this.burstT > 0) return;
    this.burstT = -1;
    const k: Spot = { x: BURST_KHAN.x, y: this.ground(BURST_KHAN.x, BURST_KHAN.z), z: BURST_KHAN.z, yaw: BURST_KHAN.yaw, room: null };
    if (acts) {
      for (let i = 0; i < acts.length; i++) {
        const a = acts[i];
        if (!a.alive || a.def.archetype !== 'khan' || a.room !== 'gold_chamber') continue;
        a.room = '';
        a.x = k.x;
        a.z = k.z;
        a.y = k.y;
        a.vx = 0;
        a.vz = 0;
        a.yaw = k.yaw;
        a.faceYaw = k.yaw;
      }
    }
    this.host.onKhanBurst?.(k);
    if (this.underground) {
      this.closeAll();
      this.host.travel({ x: BURST_PLAYER.x, y: this.ground(BURST_PLAYER.x, BURST_PLAYER.z), z: BURST_PLAYER.z, yaw: BURST_PLAYER.yaw, room: null });
    }
  }

  // ---------------------------------------------------------------- prompt

  /** Whether an interactable is on offer right now (ignoring distance). */
  private offered(it: Interactable): boolean {
    const P = this.player;
    if (it.room !== P.room) return false;
    if (it.foot && P.mounted && !(ARCADE.on && (!SADDLE_REACH.foot.has(it.kind) || this.host.getDown))) return false;
    switch (it.kind) {
      case 'pickup': return this.pickupById.get(it.id)?.shown ?? false;
      case 'pole': {
        const pr = this.logic.progress('sq_ribbons');
        return !!pr && !pr.done && pr.step === 1;
      }
      case 'door': return it.id === 'gold_door' ? !this.goldOpen() : true;
      default: return true;
    }
  }

  private pickPrompt(): void {
    if (this.dialogue || this.shop || this.board) {
      this.prompt = null;
      return;
    }
    const P = this.player;
    const fx = Math.sin(P.yaw);
    const fz = Math.cos(P.yaw);
    let best: Interactable | null = null;
    let bs = Infinity;
    const wanted = this.stepWants();
    for (let i = 0; i < this.interactables.length; i++) {
      const it = this.interactables[i];
      const dx = it.x - P.x;
      const dz = it.z - P.z;
      const d = Math.sqrt(dx * dx + dz * dz);
      const reach = P.mounted && ARCADE.on ? Math.max(it.radius, SADDLE_REACH.reach) : it.radius;
      if (d > reach || Math.abs(it.y - P.y) > REACH_DY + (P.mounted ? 1 : 0)) continue;
      if (!this.offered(it)) continue;
      // no talk is begun with a fight on him (order 4.1a)
      if (it.kind === 'npc' && this.host.threat?.()) continue;
      const cos = d > 0.05 ? (dx * fx + dz * fz) / d : 1;
      // what the step under way names (its person, its find, its thing to press) is put ahead of anything nearer
      const named = (it.kind === 'npc' || it.kind === 'pickup' ? wanted.has(it.ref) : wanted.has(it.id)) ? STEP_FIRST : 0;
      const score = d + (1 - cos) * FACING_W - named;
      if (score < bs) {
        bs = score;
        best = it;
      }
    }
    if (!best) {
      this.prompt = null;
      return;
    }
    const o = this.promptObj;
    o.id = best.id;
    o.icon = this.iconFor(best);
    o.text = this.textFor(best);
    this.prompt = o;
  }

  private readonly wants = new Set<string>();

  /** The people, finds and things the current steps of the quests under way name (talk, pickup, interact). */
  private stepWants(): ReadonlySet<string> {
    const w = this.wants;
    w.clear();
    for (const q of this.logic.active()) {
      for (const o of this.logic.data.quests[q.id]?.steps[q.step]?.objectives ?? []) {
        if (o.type === 'talk') w.add(o.npc);
        else if (o.type === 'pickup') w.add(o.kind);
        else if (o.type === 'interact') w.add(o.target);
      }
    }
    return w;
  }

  private iconFor(it: Interactable): PromptIcon {
    switch (it.kind) {
      case 'npc': return 'talk';
      case 'rest': return 'fire';
      case 'board': return 'board';
      case 'door': case 'exit': return 'door';
      case 'vista': return 'eye';
      case 'pole': return 'hand';
      case 'milk': return 'hand';
      case 'pickup': return PICKUP_TEXT[it.ref]?.icon ?? 'hand';
    }
  }

  private textFor(it: Interactable): string {
    switch (it.kind) {
      case 'npc': return this.talkText.get(it.ref) ?? 'Talk';
      case 'rest': return 'Rest by the fire';
      case 'board': return 'Read the bounty board';
      case 'pole': return 'Tie the ribbons to the pole';
      case 'milk': return 'Milk the mares';
      case 'exit': return 'Climb out of the barrow';
      case 'vista': return VISTA_TEXT.get(it.ref) ?? 'Look out';
      case 'pickup': return PICKUP_TEXT[it.ref]?.text ?? 'Pick up';
      case 'door':
        if (it.id === 'barrow_door') {
          if (this.barrowOpen()) return 'Enter the Barrow of the Forty';
          return this.canOpenBarrow() ? 'Set the Seal of the Watchers in the door' : 'Barrow of the Forty: sealed';
        }
        return this.canOpenGold() ? 'Open the gold door with the Golden Key' : 'The gold door: locked';
    }
  }

  private stepIs(quest: string, step: number): boolean {
    const pr = this.logic.progress(quest);
    return !!pr && !pr.done && pr.step === step;
  }

  private canOpenBarrow(): boolean {
    return this.stepIs('mq_barrow', 0) && this.logic.count('seal_watchers') > 0;
  }

  private canOpenGold(): boolean {
    return this.stepIs('mq_khan', 0) && this.logic.count('golden_key') > 0;
  }

  // ---------------------------------------------------------------- acting

  /** Act on the prompt (or advance an open dialogue). Returns true if something happened. */
  interact(): boolean {
    if (this.dialogue) {
      this.advance();
      return true;
    }
    if (this.shop || this.board || !this.prompt) return false;
    const it = this.byId.get(this.prompt.id);
    if (!it) return false;
    this.prompt = null;
    // (arcade: a door into the ground, pressed from the saddle: the game gets him down at it)
    if (it.foot && this.player.mounted && SADDLE_REACH.foot.has(it.kind)) this.host.getDown?.();
    switch (it.kind) {
      case 'npc':
        this.talkTo(it.ref);
        return true;
      case 'rest':
        this.openRest(null);
        return true;
      case 'board':
        this.board = true;
        return true;
      case 'pole':
        this.bus.emit('world:interact', { target: 'ribbon_pole' });
        return true;
      case 'milk':
        this.logic.milk();
        return true;
      case 'vista':
        this.viewed.add(it.ref);
        this.bus.emit('poi:enter', { poi: it.ref });
        this.host.onVista?.(it.ref);
        return true;
      case 'pickup':
        return this.take(it.id);
      case 'exit':
        this.host.travel({ x: SURFACE_OUT.x, y: this.ground(SURFACE_OUT.x, SURFACE_OUT.z), z: SURFACE_OUT.z, yaw: SURFACE_OUT.yaw, room: null });
        return true;
      case 'door':
        return it.id === 'barrow_door' ? this.useBarrowDoor() : this.useGoldDoor();
    }
  }

  /**
   * A pickup taken up from the saddle (order 5.6: a lost lamb snatched at a canter, riding.ts snatchLamb), as the
   * walk-up take does on foot. True if it was there to take.
   */
  snatch(id: string): boolean {
    const p = this.pickupById.get(id);
    return !!p && p.shown && this.take(id);
  }

  private take(id: string): boolean {
    const p = this.pickupById.get(id);
    if (!p || p.taken) return false;
    this.bus.emit('world:pickup', { kind: p.kind, id: p.id });
    this.refreshPickups();
    this.host.onPickup?.(p);
    return true;
  }

  private useBarrowDoor(): boolean {
    if (this.barrowOpen()) {
      this.closeAll();
      this.host.travel({ ...ENTRY });
      return true;
    }
    if (this.canOpenBarrow()) {
      this.bus.emit('world:interact', { target: 'barrow_door' });
      if (this.barrowOpen()) this.host.onDoor?.('barrow_door');
      return true;
    }
    this.bus.emit('toast', {
      text: this.logic.count('seal_watchers') > 0
        ? 'The seal grows warm against the stone. Not yet: the elder has not sent you.'
        : 'A slab of stone carved with forty riders around a sleeping king. It will not move.',
      tone: 'lore',
    });
    return true;
  }

  private useGoldDoor(): boolean {
    if (this.goldOpen()) return false;
    if (this.canOpenGold()) {
      this.bus.emit('world:interact', { target: 'gold_door' });
      if (this.goldOpen()) this.host.onDoor?.('gold_door');
      return true;
    }
    this.bus.emit('toast', { text: 'A door of beaten gold. Its keyhole is shaped like a coiled leopard.', tone: 'lore' });
    return true;
  }

  /** Start a conversation with an NPC (also usable by scripts). */
  talkTo(npc: string): void {
    this.closeAll();
    const res = this.logic.talk(npc);
    this.session = this.fromTalk(npc, res);
    this.show();
  }

  private fromTalk(npc: string, res: TalkResult): Session {
    const lines = res.lines.length ? res.lines : [{ who: npc, text: '...' }];
    return {
      npc,
      lines,
      index: 0,
      options: res.options.map((o) => ({ id: o.id, text: o.label, kind: o.kind })),
      vendor: !!res.npc.vendor?.length,
    };
  }

  private openRest(npc: string | null): void {
    const opts: DialogueOption[] = PHASES.map((ph) => ({ id: `rest:${ph}`, text: PHASE_TEXT[ph], kind: 'rest' }));
    opts.push({ id: 'bye', text: 'Stay awake', kind: 'bye' });
    const sess: Session = {
      npc,
      lines: [{ who: 'player', text: 'The fire cracks and settles. How long to sit?' }],
      index: 0,
      options: opts,
      vendor: false,
    };
    if (this.session) {
      this.session = sess;
      this.show();
    } else this.enqueue(sess, true);
  }

  private enqueue(s: Session, front = false): void {
    if (!s.lines.length) {
      s.then?.();
      return;
    }
    if (!this.session) {
      this.session = s;
      this.show();
    } else if (front) this.queue.unshift(s);
    else this.queue.push(s);
  }

  /** Refresh the reused DialogueView from the session. */
  private show(): void {
    const s = this.session;
    if (!s) {
      this.dialogue = null;
      return;
    }
    const v = this.view;
    const line = s.lines[s.index];
    const L = this.logic;
    v.npc = s.npc;
    v.who = line.who;
    v.speaker = L.speaker(line.who);
    v.title = line.who === 'player' ? '' : L.data.npcs[line.who]?.title ?? L.data.enemies[line.who]?.title ?? '';
    v.line = line.text;
    v.index = s.index;
    v.total = s.lines.length;
    v.options = s.index === s.lines.length - 1 ? s.options : this.noOptions;
    v.vendor = s.vendor;
    this.dialogue = v;
    this.prompt = null;
  }

  /** Next line; on the last line without options, closes. */
  advance(): void {
    const s = this.session;
    if (!s) return;
    if (s.index < s.lines.length - 1) {
      s.index++;
      this.show();
    } else if (!s.options.length) this.close();
  }

  /** Pick a dialogue option (ids from dialogue.options). */
  choose(optionId: string): void {
    const s = this.session;
    if (!s) return;
    if (s.index < s.lines.length - 1) {
      // skipped ahead: jump to the choice
      s.index = s.lines.length - 1;
    }
    if (!s.options.some((o) => o.id === optionId)) return;
    const npc = s.npc;
    if (optionId === 'bye') {
      this.close();
      return;
    }
    if (optionId.startsWith('rest:')) {
      const ph = optionId.slice(5) as TimePhase;
      this.close();
      this.host.restUntil?.(ph);
      return;
    }
    if (optionId === 'rest') {
      this.openRest(npc);
      return;
    }
    if (!npc) {
      this.close();
      return;
    }
    if (optionId === 'vendor') {
      this.closeDialogueOnly();
      this.shop = { npc, name: this.logic.data.npcs[npc]?.name ?? npc };
      this.prompt = null;
      return;
    }
    if (optionId.startsWith('activity:')) {
      this.closeDialogueOnly();
      this.host.startActivity?.(optionId.slice(9));
      return;
    }
    const res = this.logic.choose(npc, optionId);
    if (!res) {
      this.close();
      return;
    }
    const next = this.fromTalk(npc, res);
    next.then = s.then;
    this.session = next;
    this.show();
  }

  /** End the current dialogue session (runs its `then`, shows the next queued one). */
  close(): void {
    const s = this.session;
    this.session = null;
    if (s?.then) s.then();
    const next = this.queue.shift();
    if (next && !this.session) this.session = next;
    this.show();
  }

  /** The talk's skip (order 4.1a): to its answers if it has any but a farewell, else to its end. */
  skip(): void {
    const s = this.session;
    if (!s) return;
    if (s.options.some((o) => o.kind !== 'bye')) {
      if (s.index < s.lines.length - 1) {
        s.index = s.lines.length - 1;
        this.show();
      }
      return;
    }
    this.close();
  }

  /**
   * A fight has come (order 4.1a): the talk ends now, its ending run. What waited behind it with no answers is said
   * on the move if the host takes it, else it waits as before.
   */
  breakOff(): void {
    if (!this.session) return;
    const s = this.session;
    this.session = null;
    s.then?.();
    for (let i = 0; i < this.queue.length; i++) {
      const q = this.queue[i];
      if (q.npc || q.options.length || !this.host.aside?.(q.lines)) continue;
      this.queue.splice(i--, 1);
      q.then?.();
    }
    this.held = this.queue.length > 0;
    this.dialogue = null;
    this.prompt = null;
  }

  /** A beat heard again from the journal (order 4.1a): its lines on the card, as a scripted talk, never on the move. */
  replay(lines: DialogueLine[]): void {
    if (!lines.length) return;
    this.enqueue({ npc: null, lines: lines.slice(), index: 0, options: this.noOptions, vendor: false });
  }

  private closeDialogueOnly(): void {
    const s = this.session;
    this.session = null;
    s?.then?.();
    this.dialogue = null;
  }

  closeShop(): void {
    this.shop = null;
    if (!this.session && this.queue.length) {
      this.session = this.queue.shift()!;
      this.show();
    }
  }

  closeBoard(): void {
    this.board = false;
  }

  /** Close every panel (death, travel). Queued scripted lines are kept and shown next. */
  private closeAll(): void {
    if (this.session) {
      const s = this.session;
      this.session = null;
      s.then?.();
    }
    this.shop = null;
    this.board = false;
    if (this.queue.length) {
      this.session = this.queue.shift()!;
      this.show();
    } else this.dialogue = null;
  }

  // ---------------------------------------------------------------- archery

  /**
   * A player arrow came to rest at (x, y, z). True if it is in a butt's face: 'target:hit' for a camp butt,
   * 'lane:hit' for a mark on the long lane, with whether it was loosed on the still moment and at the gallop.
   */
  arrowHit(x: number, y: number, z: number, shot?: { still?: boolean; gallop?: number }): boolean {
    for (let i = 0; i < this.targets.length; i++) {
      const t = this.targets[i];
      const vx = x - t.x;
      const vy = y - t.y;
      const vz = z - t.z;
      const along = vx * Math.sin(t.yaw) + vz * Math.cos(t.yaw);
      if (Math.abs(along) > 0.4) continue;
      const radial2 = vx * vx + vy * vy + vz * vz - along * along;
      if (radial2 <= t.r * t.r) {
        if (t.lane) this.bus.emit('lane:hit', { still: shot?.still === true, gallop: (shot?.gallop ?? 0) >= 0.75 });
        else this.bus.emit('target:hit', {});
        return true;
      }
    }
    return false;
  }

  // ---------------------------------------------------------------- save

  save(): DirectorSave {
    return { v: 1, viewed: [...this.viewed] };
  }

  /** Restore director state (call after logic.load(); undefined is fine). */
  load(obj: unknown): void {
    this.viewed.clear();
    const o = obj as Partial<DirectorSave> | null | undefined;
    if (o && o.v === 1 && Array.isArray(o.viewed)) for (const v of o.viewed) if (typeof v === 'string') this.viewed.add(v);
    this.session = null;
    this.queue.length = 0;
    this.dialogue = null;
    this.shop = null;
    this.board = false;
    this.prompt = null;
    this.burstT = -1;
    this.falling = false;
    for (let i = 0; i < this.inside.length; i++) this.inside[i] = false;
    this.refreshPickups();
  }

  /** Vista already looked at. */
  hasViewed(poi: string): boolean {
    return this.viewed.has(poi);
  }

  dispose(): void {
    for (const off of this.offs) off();
    this.offs.length = 0;
  }
}

const VISTA_TEXT = new Map<string, string>(VISTAS.map((v) => [v.poi, `Look out from ${getPoi(v.poi).name}`]));
