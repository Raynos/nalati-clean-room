// The running game: owns the frame, wires world, physics, player, camera,
// audio and (soon) combat, actors, quests and HUD together.

import * as THREE from 'three';
import { Engine, QUALITIES, pickQuality } from '../core/engine.ts';
import { HOLD_S, Input } from '../core/input.ts';
import { guardLeave, guardPage } from '../core/page-guard.ts';
import { toggleFullscreen } from '../core/fullscreen.ts';
import { frameLog } from '../core/frame-log.ts';
import { CameraRig } from '../core/camera.ts';
import { GROUP, Physics } from '../core/physics.ts';
import { landNear } from '../core/world-stamp.ts';
import { clamp, damp } from '../core/math.ts';
import { WIND_UNIT } from '../core/wind.ts';
import { World } from '../world/world.ts';
import { getPoi } from '../world/layout.ts';
import { MOUNT_REACH, Player, STAND_SPEED } from '../actors/player.ts';
import { GAITS, Steed } from '../actors/steed.ts';
import { Staging, beatLines, heardBeats, threatened, type StagePerson } from './staging.ts';
import { RideLine } from '../ui/ride-line.ts';
import { loadHorseFiles } from '../actors/horse-body.ts';
import type { Human } from '../actors/humanoid.ts';
import { createAudio, type AudioEngine, type SfxId } from '../audio/audio.ts';
import { Emitter } from '../core/events.ts';
import type { Bus, GameEvents, TimePhase } from '../game/contract.ts';
import { SAVE_VERSION, createLogic, type Logic, type ObjectiveLine } from '../game/logic.ts';
import { Combat } from './combat.ts';
import { newHudState, type HudApi } from '../ui/hud.ts';
import { createHud } from '../ui/screen/index.ts';
import { ViewModel } from '../actors/viewmodel.ts';
import { Director } from './director.ts';
import type { Spot } from './director-types.ts';
import { ENTRY, SURFACE_OUT, VAULT_LANDING, roomAt } from './dungeon-plan.ts';
import { addSolids } from './solids.ts';
import { type Ground, type Spot as GroundSpot, barrowGround, nearestOpen, openAt, placeToSave, resumeAt, rideSpot, stepDownAt, surfaceGround } from './safe-ground.ts';
import { HorseSense, senseGround } from './horse-sense.ts';
import { type Rescue, Unstuck, campWake, leaveRide } from './unstuck.ts';
import { SETTINGS_KEY, clearOwnSaves, nukeLegacySaves, readWhere } from '../game/saves.ts';
import { YURT_BEAT, atYurt, calledName, giveName, hornRiders, pitchWhy, pitchYurt, raiseYurt, settleNames, yurt as homeYurt } from '../game/home.ts';
import { WATER_Y } from '../world/layout.ts';
import { PhotoMode, type Ball } from './photo.ts';
import { People } from './people.ts';
import { GESTURE_CLIP, ValleyRidersView } from './valley-riders-view.ts';
import { MapPin } from './map-pin.ts';
import { LESSONS } from '../game/data/lessons.ts';
import { itemIcon } from '../ui/item-icons.ts';

/** the weapon wheel's lit one moves on this often while the hold lasts, s */
const WHEEL_STEP_S = 0.7;
/** the look (rad) that aims the weapon wheel all the way to a slice: about 40 px of a mouse at the usual speed */
const WHEEL_AIM = 0.1;
/** a foe turned on him within this keeps the yurt from being pitched, m */
const PITCH_FOE = 15;
import type { GestureKind } from '../game/data/riders.ts';
import { Cast, type BeastMember } from './cast.ts';
import type { StagedJob } from './corner-job.ts';
import { Opening, mareLent } from './opening.ts';
import type { StagedFlock } from './flock-job.ts';
import type { StagedMove } from './move-job.ts';
import type { MoveSave, Trip } from '../game/move.ts';
import { CornerSound, Hoofbeats, groundOf, warn, type Ground as HoofGround } from './corner-sound.ts';
import { StorySound, footGround, footSound, swingSound } from './opening-sound.ts';
import { RideSound, SignSound, VALLEY_BEDS, scoreTheme, signWhere, valleyAir, voiceAnswer } from './valley-sound.ts';
import { ActSound, actTheme, herdThunder, lastChase, puzzleSound } from './act-sound.ts';
import { Chat, answerLine, raceDone, type ChatWorld, type RaceDone } from './chat.ts';
import { layWalks } from './people-days.ts';
import { Twins, type TwinKind } from '../ui/twins.ts';
import { stanceFor } from '../game/data/stances.ts';
import { waymark } from './waymark.ts';
import { barrowWay, roomGoal, roomName } from './barrow-way.ts';
import { Barrow } from '../world/barrow.ts';
import { RIDING, Riding, STALLIONS } from './riding.ts';
import { FindSense, eagleMarks, snatchFind } from './finds.ts';
import { FIND_KINDS } from '../game/data/finds.ts';
import { PICKUPS } from './placements.ts';
import { VISTA_LOOK, VISTA_SHOT, vistaShot, vistaSide } from './vista.ts';
import { titleShot } from './title-shot.ts';
import { RidingViews } from './ridingviews.ts';
import { HomeView } from './home-view.ts';
import { GallopFx } from './gallop-fx.ts';
import { YurtInside } from './yurt-inside.ts';
import { Birds, EAGLE, Eagle, Happenings, WAKING_STONES, Weather, Wildlife } from './skylife.ts';
import { Calls, SIGN_RANGE } from './calls.ts';
import { HerdRun, RUN } from './herd-run.ts';
import { Mares } from './mares.ts';
import { FEAST, Feast, herdPasture } from './feast.ts';
import { SUMMER_BLOB, summerPasture } from '../game/summer.ts';
import { SummerCamp } from './summer-camp.ts';
import { FeastView } from './feast-view.ts';
import { GREEN, learned } from './firsts.ts';
import { EagleGuide, guides, showsArrow } from './eagle-guide.ts';
import { campPoi, currentSite } from '../game/site.ts';
import { MaresView } from './mares-view.ts';
import { EndgameJob } from './endgame-job.ts';
import { SealsJob } from './seals-job.ts';
import { TABLE, moveWant } from './table.ts';
import { Gates, GateRiders, type GateRider } from './gates.ts';
import CREDITS_MD from '../ui/credits-md.ts';
import { creditsHtml } from '../ui/screen/credits.ts';
import type { MoveUp } from '../game/move-up.ts';
import { MOVE_UP_AFTER, finishMoveUp, keepMoveUp, moveUpDue, resumeMoveUp, yurtToPitch, yurtUpHigh } from './move-up-job.ts';
import { type Guide, meadowGuide, moveDownGuide, moveUpGuide } from './move-guide.ts';
import { MARES_QUEST, MEADOW_QUEST } from '../game/data/quests-chapters.ts';
import { CIRCLE, captainOnFoot, circleShut } from './stones.ts';
import { MoveUpView } from './move-up-view.ts';
import { type WakeSpot, arenaWake, wakeAt } from './falling.ts';
import { flaskPick } from './mending.ts';
import { Song } from './song.ts';
import { SkyViews } from './skyviews.ts';
import { WorldViews } from './worldviews.ts';
import { GoalMark } from './goal-mark.ts';
import { Herons } from './herons.ts';
import { G } from '../gfx/globals.ts';
import { P } from '../gfx/particles.ts';
import { Front } from '../ui/front.ts';
import { Skills } from './skills.ts';
import { Menus, type HorseSheet } from '../ui/menus.ts';
import { paintMapSoon } from '../ui/mappaint.ts';
import { FOLD, HALF, POIS, braidDist, streamDist } from '../world/layout.ts';
import { Climbing } from './climbing.ts';
import { climbRoutes } from '../game/data/climbs.ts';
import { PuzzleRoom } from './puzzles.ts';
import { makePuzzles } from '../game/data/puzzles.ts';
import { LensSolids } from './lens-solids.ts';

const _f = new THREE.Vector3();
const _aimAt = { x: 0, y: 0, z: 0 };

const NO_TAGS: Game['people']['tags'] = [];
/** The barrow's doors shut to the step's way: none, or the grille at the hall's east door (order 8.3). */
const NO_DOORS: ReadonlySet<string> = new Set();
const GRILLE_SHUT: ReadonlySet<string> = new Set(['d_hall_e']);

/** What a call's result means, as the banner says it when it ends. */
const CALL_KEPT: Record<string, string> = {
  whole: 'The flock is whole.', short: 'A lamb is gone from the flock.', turned: 'The herd turned short of the brink.',
  over: 'Horses went over the escarpment.', through: 'The camels are through.', robbed: 'The caravan was robbed.',
  in: 'The foals are in.', out: 'Foals are still out on the meadow.', followed: 'You followed the host to the mounds.',
  seen: 'The host saw you, and was gone.', lost: 'The host went on without you.',
  felled: 'The Storm Walker is down.', walked: 'The Storm Walker walked off into his weather.',
};

export class Game {
  readonly engine: Engine;
  readonly world: World;
  readonly physics: Physics;
  readonly input: Input;
  readonly rig: CameraRig;
  readonly player: Player;
  readonly steed: Steed;
  readonly audio: AudioEngine;
  readonly bus: Bus = new Emitter<GameEvents>();
  readonly logic: Logic;
  readonly combat: Combat;
  /** Every unlock granted from the start (testing). */
  readonly dev: boolean;
  /** Seconds of frozen simulation left (hit-stop). */
  hitStop = 0;
  /** Freeze the simulation but keep drawing (photo mode, tests). */
  paused = false;
  time = 0;
  private last = 0;
  private params = new URLSearchParams(location.search);
  /**
   * Order 3.1's load test, a probe off by default (docs/DECISIONS.md): ?run=N makes the wild herd N horses and
   * draws every one, its running horses kick up the one effects pool's dust, and the riding camera opens on it.
   * ?rundust=0 and ?runnear=<m> are section 6's first two cuts.
   */
  private run = { n: Math.max(0, Math.round(Number(this.params.get('run')) || 0)), dust: this.params.get('rundust') !== '0', near: Number(this.params.get('runnear')) || 0, t: 0 };
  private phase: TimePhase = 'day';
  private deadT = 0;
  private enclosed = false;
  private story!: StorySound;
  /** the sign of the call that is up, heard from three hundred metres (order 5.13b) */
  private signSound!: SignSound;
  /** The later acts' chapters heard: their jobs' events and the camp on the move (order 6.9a). */
  private actSound!: ActSound;
  /** the riders' chat (order 5.2): what is true now, said by the nearest; and the last race he rode to the line */
  private readonly chat = new Chat();
  private lastRace: RaceDone | null = null;
  private chatWorld: ChatWorld | null = null;
  /** the people's walks laid over open ground (order 5.3): a few each frame until all are */
  private peopleLaid = false;
  /** seconds of play before the people's walks are laid */
  private layWait = 20;
  private fireT = 0;
  private readonly fireGain = [0, 0, 0, 0];
  private thicket = 0;
  private thicketT = 0;
  /** Weapon skills on the slots beside the attack button. */
  private skills!: Skills;
  /** Title, death and ending cards. */
  private front!: Front;
  private titleT = 0;
  private readonly titleCam = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 46, blend: 1 };
  private endPending = false;
  /** Seconds until the next note of where the rider is goes into the save. */
  private edgeT = 0;
  /** the valley's four gates, each kept by a rider who turns you back (order 8.9b, gates.ts) */
  readonly gates = new Gates();
  private readonly gateRiders = new GateRiders(() => this.cast);
  private whereT = 2;
  /** The khan's end: seconds since he fell (0 = none) and where. */
  private fallenT = 0;
  private readonly fallen = new THREE.Vector3();
  private readonly fallCam = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 42, blend: 1 };
  private fallAng = 0;
  /** The khan's burst through the mound: seconds since it began (0 = none) and where. */
  private burstT = 0;
  private readonly burst = new THREE.Vector3();
  readonly hud: HudApi;
  readonly view: ViewModel;
  readonly director: Director;
  readonly people: People;
  /** the pin set on the map, standing in the world (order 4.7) */
  readonly pin: MapPin;
  /** the ten riders who share the valley (order 5.1) */
  readonly riders: ValleyRidersView;
  /** the gesture button held this long (-1 up), and the rider whose name was tapped for it */
  private gestureT = -1;
  private gestureTo: string | undefined;
  /** The new bodies of order 2.9 (the people, the sheep, the wolf). Empty until one is asked for. */
  readonly cast: Cast;
  readonly barrow: Barrow;
  /** What the camera alone keeps out of: whatever is drawn and holds still, the trees' crowns (Gate 4 B26). */
  readonly lensSolids: LensSolids;
  readonly riding: Riding;
  readonly rideViews: RidingViews;
  /** Your own yurt where it is pitched, and your horse's tack as you chose it (5.8, 5.11): home-view.ts. */
  private readonly homeView: HomeView;
  /** What his horse throws up at each footfall and the wind's lines at a burst (gallop-fx.ts). */
  private readonly gallopFx: GallopFx;
  private readonly yurtInside: YurtInside;
  readonly eagle: Eagle;
  readonly weather: Weather;
  readonly happenings: Happenings;
  /** The five calls (order 5.4): each one's sign, its ask, and the result the valley keeps for a day. */
  readonly calls: Calls;
  /** The run (order 7.4): the wild herd at its size on the Stampede call's front, its camera, dust and thunder. */
  readonly herdRun: HerdRun;
  /** Saule's song (order 5.10): the journal's verses and lines. */
  readonly song: Song;
  /** The stolen mares, rough (order 3.6): chapter 7's beats, and V1's horses standing in for its bodies. */
  readonly mares: Mares;
  private readonly maresView: MaresView;
  private maresAct = false;
  /** Chapter 9, the feast (order 7.1): the camps in, the bout, the council, the truce match and the Host through it. */
  readonly feast: Feast;
  /** The gold's chapters (stage 8): chapter 13's beats, and the companions who ride them with you. */
  readonly endgame: EndgameJob;
  /** The seals' chapters (stage 7): chapter 10's Host on the ridge, and on. */
  readonly seals: SealsJob;
  /** the move up (order 6.6): under way from the Captain's fall until the camp stands at the high camp */
  private moveUp: MoveUp | null = null;
  private moveUpView: MoveUpView | null = null;
  private feastView: FeastView | null = null;
  private moveUpKeepT = 0;
  /** chapter 8 (order 6.7): the circle's word to a rider in the saddle has been said this step */
  private circleSaid = false;
  readonly wildlife: Wildlife;
  readonly birds: Birds;
  readonly skyViews: SkyViews;
  readonly worldViews: WorldViews;
  readonly herons: Herons;
  /** The stamp of the solid world this build put together (docs/SAVES.md). */
  readonly stamp: string;
  /** The same without the tier's flora: a graphics tier change keeps a save's place (docs/SAVES.md). */
  readonly coreStamp: string;
  /** The land round a place (docs/SAVES.md): a save whose stamps differ keeps its place where this is the same. */
  private readonly landHere: (x: number, z: number) => string;
  /** Open-ground checks on the surface. */
  private readonly surface: Ground;
  /** His mind (order 2.8a): what he notices, shies at, does loose, and the way he comes when called. */
  private readonly horseSense: HorseSense;
  /** The unstuck facility: the watch on the rider's body, the last safe spot, the button. */
  private readonly unstuck: Unstuck;
  private wolfXZ = new Float32Array(32);
  private riderXZY = new Float32Array(72);
  private frozen = false;
  private rider = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, speed: 0, mounted: false, alive: true, concealed: false };
  private reinHands!: { human: Human; both: boolean };
  private rin = { lean: 0, hold: false, pull: 0 };
  private under = false;
  private surfFog = new THREE.Vector4();
  private surfShadow = new THREE.Vector4();
  private surfCloud = 0;
  readonly menus: Menus;
  /** photo mode (order 4.7b): a free lens over a world held still */
  readonly photo: PhotoMode;
  private fadeEl: HTMLDivElement;
  private fading = false;
  private volume = 1;
  private viewLook = '';
  private hs = newHudState();
  private readonly foe = { name: '', level: 1, frac: 1, title: '' };
  /** the enemy the rider has picked with "next enemy" (V2-BUILD 7.16), while it is still in the fight */
  private focus: unknown = null;
  private nextFoe = false;
  /** the horse notices a find as they pass it (order 5.9, finds.ts) */
  private readonly findSense = new FindSense();
  /** which of the weapon's two moves is on the arc (the badge's tap; V1's two skills stand for the two stances) */
  stance = 0;
  /** the game time of the last whistle (a probe reads it: in the saddle a whistle is heard, and nothing else yet) */
  whistled = -1;
  private hudT = 0;
  private poi = '';
  private zoneName = '';
  private questMark: { x: number; z: number } | null = null;
  /** where the tracked quest goes; the mark may be a waymark on the way (src/play/waymark.ts) */
  private questGoal: { x: number; z: number } | null = null;
  /** under the mounds: the way's length past the mark (src/play/barrow-way.ts), added to the step's distance */
  private questRest = 0;
  private prompt = { icon: 'talk', text: '' };
  /** the prompt is your yurt's (order 5.8) */
  private yurtPrompt = false;
  /** the prompt up is chapter 8's "Pitch your yurt here" */
  private pitchPrompt = false;
  /** kokpar's shoulder and brace are pressed by the hold, and say so (order 5.6) */
  private holdPrompt = { icon: 'horse', text: '', btn: 'block' as const };
  /** a tapped hold (the prompt on a touch screen) is held this much longer, s: long enough to brace through a barge */
  private holdLatch = 0;
  /**
   * The corner's job (order 2.3), when it has been begun. Until order 4.2 puts it in chapter 1 only a door fixture
   * begins it (startJob), and with none this is null and the game is V1's.
   */
  job: StagedJob | null = null;
  /** Chapters 1 and 2 (orders 4.2, 4.3): their beats staged; chapter 1's drive is `job`, played onward. */
  readonly opening: Opening;
  /** The flock's drive to the corral (order 3.2), when a door fixture has begun it; else null. */
  flock: StagedFlock | null = null;
  /** The move down (order 7.5), begun by a door fixture until chapter 12 begins it, or put back from the save; else null. */
  move: StagedMove | null = null;
  /** chapter 12's move down is being staged (order 7.7) */
  private moveAsked = false;
  /** The camp's moves in the summer after the Khan (order 8.7): a day at each camp, with the rider on point if he chose. */
  readonly summerCamp: SummerCamp;
  /** The corner's own sounds while its job is on (order 2.11). */
  cornerSound: CornerSound | null = null;
  /** Each hoof heard as the gait model puts it down, on the ground under it; and the score's beat from them (2.11). */
  hoofbeats!: Hoofbeats;
  /** The seen twin of every warning sound (P8): a mark on screen in the frame the warning sounds. */
  twins!: Twins;
  /** seconds since the job's drive failed: the beat begins again after a breath (rule 6) */
  private jobFailT = 0;
  private jobLines: ObjectiveLine[] = [{ text: '', have: 0, need: 0, done: false }];
  private talkWith = '';
  /** a talk card was up at the last frame (a key that shut it since does nothing more) */
  private talkOpen = false;
  /** "Click to look around": shown while the mouse is the game's to take and it does not have it (Input.wantsLock) */
  private lockHint!: HTMLElement;
  /** a panel, a fade or the title held the hands at the last frame */
  private shutLast = false;
  private talkCam = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 40, blend: 1 };
  /** the staging kit (order 4.1a): its shots, who turns, the skip and the replay, lines said on the move */
  staging!: Staging;
  private rideLine!: RideLine;
  /** game time of the last blow he took */
  private hurtAt = -99;
  private stagePeople: StagePerson[] = [];
  private dp = { x: 0, y: 0, z: 0, yaw: 0, mounted: false, room: null as string | null, alive: true, hour: 12 };

  private constructor(engine: Engine, world: World, physics: Physics, input: Input, audio: AudioEngine) {
    this.engine = engine;
    this.world = world;
    this.physics = physics;
    this.input = input;
    this.audio = audio;
    const zone = world.zone;
    this.rig = new CameraRig(engine.camera);
    // the lens keeps over the water as it keeps over the ground: a swimmer's camera never goes under (V2-BUILD 7.17)
    this.rig.groundAt = (x, z) => world.ground(x, z) + world.wade(x, z);
    // and over the grass, the tall grass's blades as world/grass.ts grows them (Gate 4 B6 rerun, c3-07: blades across
    // the lens in a pack fight); none on the road, gravel, rock or snow
    this.rig.grassAt = (x, z) => {
      const s = world.surface(x, z);
      const cover = (1 - Math.max(s.road, s.pad * 0.9)) * (1 - s.gravel) * (1 - s.rock) * (1 - s.snow) * (1 - s.forest * 0.55);
      return (0.42 + 0.78 * s.tall) * clamp(cover * 1.5, 0, 1);
    };
    this.photo = new PhotoMode(engine.renderer.domElement);

    // colliders: the ground, trunks and boulders, props, the butts, the edge walls, and the barrow under the mounds
    addSolids(physics, { zone, placed: world.flora.placed, props: world.props.colliders, ground: (x, z) => world.ground(x, z) });
    this.barrow = new Barrow(physics);
    // the lens's own solids (play/lens-solids.ts): everything in the scene but the sky, the land, the grass, water and
    // bushes, the trees (their crowns are their own) and the bodies; taken when asked for, so what the views build
    // later is in it
    this.lensSolids = new LensSolids(physics, () => {
      const skip = new Set<THREE.Object3D | null | undefined>([world.sky.mesh, world.terrain.mesh, world.terrain.backdrop, world.grass.group, world.water.group, world.bushes.group, world.flora.group, this.people?.group, this.riders?.group]);
      return engine.scene.children.filter((c) => !skip.has(c));
    }, () => [world.flora.group]);
    // the world stamp: the solid world is whole and no save has touched it yet (the gold door stands shut)
    this.stamp = physics.stamp();
    this.coreStamp = physics.stamp(undefined, true);
    const land = physics.landTiles();
    this.landHere = (x, z) => (land ? landNear(land, x, z) : '');
    this.surface = surfaceGround(physics, (x, z) => world.ground(x, z), (x, z) => world.wade(x, z));
    const sense = senseGround(physics, { ground: (x, z) => world.ground(x, z), wade: (x, z) => world.wade(x, z), fallFoot: world.water.fallFoot });
    this.horseSense = new HorseSense(sense);
    // whistled from far, or with no way to the rider, he is put down nearer, out of the picture (arcade, V2-FINISH 6)
    this.horseSense.place = (x, z) => (this.player.room ? null : rideSpot(this.surface, x, z, 3));
    this.horseSense.eye = () => this.engine.camera.position;

    const start = getPoi('start');
    this.player = new Player(engine, physics, 'coat_blue', { tall: (x, z) => world.surface(x, z).tall, water: (x, z) => world.wade(x, z) });
    this.player.setGear({ melee: { cls: 'sabre', look: 'sabre_iron' }, ranged: { cls: 'bow', look: 'bow_horn' } });
    // (his arms wear the coat his body wears, the pale felt with its dark red cuff: they were V1's blue and gold)
    this.view = new ViewModel({ skin: 0xc68a5e, sleeve: 0xe2d8c0, trim: 0x8e2a22 });
    engine.scene.add(this.view.group);
    // a teleport is a cut: the camera is put with him at once, never a frame behind in the place he left (Gate 4, the
    // swarm: the lens stayed in the gold chamber once "He has broken out of the mound" had moved him out)
    this.player.onPlaced = () => {
      this.lensSolids?.placed(this.player.pos.x, this.player.pos.z);
      this.rig.snap(this.player.camera(), physics);
    };
    this.player.teleport(start.x, zone.heightAt(start.x, start.z) + 0.1, start.z, Math.PI);

    this.steed = new Steed(engine, (x, z) => world.ground(x, z));
    // loose in water over his chest he swims, as he does ridden (V2-BUILD 7.17)
    this.steed.water = (x, z) => world.wade(x, z);
    engine.scene.add(this.steed.body.root);
    this.reinHands = { human: this.player.human, both: true };
    this.steed.x = start.x + 3;
    this.steed.z = start.z - 4;
    this.steed.y = zone.heightAt(this.steed.x, this.steed.z);
    this.steed.yaw = 2.6;
    this.player.steed = this.steed;
    // a dismount (or a throw) steps down on open ground the rider can reach from the saddle, never into a
    // rock, a trunk or a tent beside the horse (docs/SAVES.md: every teleport goes through open ground)
    this.player.footAt = (x, z, fromX, fromZ) =>
      stepDownAt(this.player.room ? barrowGround(physics, this.player.room) : this.surface, x, z, { x: fromX, y: this.player.pos.y, z: fromZ });
    // and he is mounted where the horse's body fits: never inside a rock, a trunk or the camp fire's seats
    this.player.rideAt = (x, z) => (this.player.room ? null : rideSpot(this.surface, x, z));

    // ---- rules: stats, items, quests, saves
    this.dev = this.params.has('dev');
    let store: Storage | undefined;
    try {
      store = window.localStorage;
      // every save an older build wrote goes, once, before anything reads one (docs/SAVES.md)
      nukeLegacySaves(store);
      if (this.params.has('fresh')) {
        clearOwnSaves(store, SAVE_VERSION);
        store.removeItem(SETTINGS_KEY);
      }
    } catch {
      store = undefined;
    }
    this.logic = createLogic(this.bus, { phase: () => world.sky.phase, playerPos: () => this.player.pos, isMounted: () => this.player.mounted }, this.params.has('nosave') ? undefined : store, { world: this.stamp, core: this.coreStamp, land: this.landHere });
    const loaded = this.logic.load();
    // a save from before the names and the yurt (order 5.8) comes up to where its chapters stand
    settleNames(this.logic);
    if (!loaded) this.logic.reset();
    // Saule's song (order 5.10): each deed sung as it is done, into the chapter it was done in
    this.song = new Song(this.logic, this.bus);
    if (this.dev) {
      // a full kit from the first step, for testing
      if (!this.logic.equipped('melee')) this.logic.add('sabre_iron');
      if (!this.logic.equipped('ranged')) this.logic.add('bow_recurve');
    }
    if (this.params.has('level')) while (this.logic.level < Number(this.params.get('level')) && this.logic.xpToNext > 0) this.logic.addXp(this.logic.xpToNext);
    this.bus.on('gear:change', () => this.syncPlayer());
    this.bus.on('level:up', () => {
      this.syncPlayer();
      this.player.hp = this.player.maxHp;
    });
    this.bus.on('flag:set', () => this.syncPlayer());
    this.bus.on('level:up', (e) => {
      for (const sk of Object.values(this.logic.data.skills)) if (sk.unlockLevel === e.level) this.hud.banner('New skill', sk.name, sk.desc);
    });
    this.bus.on('enemy:killed', (e) => {
      if (e.def.id !== 'altyn_khan') return;
      this.fallen.set(e.x, e.y, e.z);
      this.fallenT = 0.0001;
      audio.stinger('victory');
      audio.play('gold_shatter', { x: e.x, y: e.y, z: e.z, vol: 1 });
    });

    this.combat = new Combat(engine, world, physics, this.player, this.rig, audio, this.logic, this.bus, input, document.getElementById('ui') as HTMLElement);
    this.skills = new Skills(this.logic, this.player, this.combat, this.rig, audio);
    this.skills.onDeny = () => audio.play('ui_error', { vol: 0.35 });
    this.combat.onPlayerDeath = () => {
      this.skills.reset();
      this.deadT = 0.001;
      audio.stinger('death');
      this.bus.emit('player:died', {});
    };
    this.syncPlayer();
    this.player.hp = this.player.maxHp;
    this.phase = world.sky.phase;

    // ---- the HUD
    const ui = document.getElementById('ui') as HTMLElement;
    this.hud = createHud(ui, input, this.bus);
    // climbing on marked ledges (order 6.1): the climb has his body while he is on the wall
    this.climbing = new Climbing(this.player, climbRoutes((x, z) => zone.heightAt(x, z)), {
      setFlag: (f) => this.logic.setFlag(f), hasFlag: (f) => this.logic.hasFlag(f), banner: (t, s) => this.hud.banner(t, s, '', false),
    }, physics, engine.scene);
    this.player.climb = this.climbing;
    // a person's name over their head, tapped, is a gesture (V2-BUILD 7.16; order 5.1 gives the riders their answers)
    // held, the four gestures go round (order 5.1): the tag is the button while the finger is on it
    this.combat.floaters.onTagTap = (key) => {
      this.gestureTo = ValleyRidersView.tagged(key);
      input.press('gesture');
      const up = (): void => {
        input.release('gesture');
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
      };
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    };
    this.twins = new Twins(ui);
    // a blow begun out of the picture is heard first, and its twin put up (order 4.9)
    this.combat.twins = this.twins;
    // ?warn=body (a review of the beasts' tells, Gate 4 B6): no beast's badge or ground warning, only its body
    if (this.params.get('warn') === 'body') {
      this.combat.warnBody = true;
      this.twins.hidden.add('wolf');
    }
    this.combat.onMarker = (k) => this.hud.mark(k);
    this.combat.onPlayerHurt = (amount, fx, fz) => {
      this.hurtAt = this.time;
      const p = this.player.pos;
      // bearing of the blow, clockwise from where the camera looks
      const bearing = Math.atan2(fx - p.x, -(fz - p.z));
      this.hud.hurt(amount / this.player.maxHp, bearing + this.rig.view);
    };
    for (const ev of ['quest:started', 'quest:progress', 'quest:step', 'quest:done', 'quest:removed'] as const) this.bus.on(ev, () => (this.hudT = 0));
    // (painted in slices once the first frames are drawn: nothing shows it under the title)
    paintMapSoon(zone, 384, (map) => (this.hud.mapImage = map));

    // ---- the world's people, doors, pickups and conversations
    this.fadeEl = document.createElement('div');
    this.fadeEl.style.cssText = 'position:absolute;inset:0;background:#07070b;opacity:0;pointer-events:none;transition:opacity 0.35s ease';
    ui.appendChild(this.fadeEl);
    // the staging kit (order 4.1a), and its line said on the move
    this.staging = new Staging(this.logic.data, (who) => this.logic.speaker(who));
    this.rideLine = new RideLine(ui);
    this.director = new Director(this.logic, this.bus, {
      aside: (lines) => this.staging.aside(lines, { mounted: this.player.mounted, speed: Math.abs(this.steed.speed), threat: this.threat() }),
      threat: () => this.threat(),
      travel: (to) => this.travel(to),
      restUntil: (phase) => this.restUntil(phase),
      onDoor: (id) => {
        if (id === 'barrow_door') world.props.setBarrowOpen(true);
        else if (id === 'gold_door') this.barrow.setGoldOpen(true);
        // the barrow's air (order 8.9a): the slab of the door grinding back
        audio.play('door_stone', { vol: 1 });
        this.rig.shake(0.5);
      },
      onPickup: (p) => {
        audio.play('quest_tick');
        this.combat.fx.sparkle(p.x, p.y + 0.6, p.z);
        // the first of a kind says what it means (order 5.9)
        const f = FIND_KINDS[p.kind];
        if (f && this.logic.pickupCount(p.kind) === 1) this.hud.banner(f.name, '', f.meaning, false);
      },
      onFall: (respawn, damage) => {
        this.player.hp = Math.max(1, this.player.hp - damage * this.player.maxHp);
        this.travel(respawn);
      },
      onVista: (poi) => {
        this.frameVista(poi);
        const p = POIS.find((q) => q.id === poi);
        this.hud.banner('Vista', p?.name ?? '', p?.desc ?? 'The whole steppe lies open below you.', true);
        audio.stinger('discover');
      },
      onKhanBurst: (k) => {
        this.combat.enc.hush();
        this.rig.shake(1);
        engine.fx.flash.setRGB(1.6, 1.3, 0.8);
        audio.play('giant_slam');
        audio.play('gold_shatter', { vol: 0.9 });
        this.burst.set(k.x, world.ground(k.x, k.z), k.z);
        this.burstT = 0.0001;
        // he rides out to die at sunrise: the sky turns while the fade carries the rider up
        if (this.player.room !== '') world.sky.hour = 6.05;
      },
      getDown: () => {
        if (this.player.mounted) this.player.dismount();
      },
      heightAt: (x, z) => world.ground(x, z),
      startActivity: (id) => {
        this.riding.start(id);
      },
    }, { actors: this.combat.enc.actors });
    this.combat.rooms = this.director;
    if (this.director.barrowOpen()) world.props.setBarrowOpen(true, true);

    // ---- horses: the wild herd, the stallion, races, the courier ride, kokpar
    // the races' and kokpar's sounds, by the host's own names (valley-sound.ts)
    const rideSound = new RideSound(audio, (x, z) => world.ground(x, z));
    this.riding = new Riding(this.logic, this.bus, {
      heightAt: (x, z) => world.ground(x, z),
      blocked: (x, z) => this.combat.blocked(x, z, ''),
      freeze: (on) => {
        this.frozen = on;
      },
      placeRider: (x, z, yaw) => {
        const { player, steed, rig } = this;
        if (player.mounted) player.dismount();
        // every teleport goes through open ground (docs/SAVES.md)
        const at = this.settle({ x, z }, '');
        x = at.x;
        z = at.z;
        steed.x = x;
        steed.z = z;
        steed.y = world.ground(x, z);
        steed.yaw = yaw;
        steed.speed = 0;
        rig.yaw = yaw + Math.PI;
        rig.pitch = -0.12;
        player.teleport(x, steed.y + 0.1, z, yaw);
        player.mount();
      },
      onLeap: () => {
        const { player, steed } = this;
        const st = this.riding.stallion;
        steed.x = st.x;
        steed.z = st.z;
        steed.y = world.ground(st.x, st.z);
        steed.yaw = st.yaw;
        player.bronc = true;
        player.mount();
        audio.play('neigh');
        this.rig.shake(0.3);
      },
      onBuck: (_dir, big) => {
        this.steed.rearT = big ? 0.75 : 0.32;
        this.rig.shake(big ? 0.55 : 0.25);
        audio.play(big ? 'horse_rear' : 'snort');
      },
      onThrown: (damage) => {
        const { player } = this;
        player.bronc = false;
        player.dismount(true);
        player.hp = Math.max(1, player.hp - damage);
        this.hud.hurt(damage / player.maxHp, 0);
        this.rig.shake(0.8);
        audio.play('land_heavy');
        this.hud.banner('Thrown', 'Get up', 'He will circle back. Come at him from any side but his nose, and leap.');
      },
      onTamed: () => {
        this.player.bronc = false;
        this.steed.wild = false;
        this.syncPlayer();
        audio.play('neigh');
        audio.stinger('victory');
      },
      askName: (names, done) => {
        // a save made while the horse is being named: Riding asks while the game is still being built,
        // before the menus exist (V1 threw here and never booted); the panel opens once they do
        const ask = (): void => {
          if (!this.menus) {
            setTimeout(ask, 50);
            return;
          }
          this.menus.askName(names, (name) => {
            done(name);
            this.steed.name = name;
          });
        };
        ask();
      },
      onHerdCue: (name, _i, x, z) => {
        if (name === 'stampede') audio.play('horse_gallop_breath', { x, y: world.ground(x, z), z });
        else if (name === 'whinny') audio.play('whinny_far', { x, y: world.ground(x, z), z });
        else if (name === 'snort') audio.play('snort', { x, y: world.ground(x, z), z });
      },
      onCountdown: (id, n) => rideSound.onCountdown(id, n),
      onCheckpoint: () => {
        rideSound.onCheckpoint();
        this.rig.punchFov(2.5);
      },
      onFinish: (r) => {
        const def = this.logic.data.activities[r.activity];
        this.rideViews.finish(r, def?.name ?? 'Finish', r.activity === 'kokpar');
        // the valley talks of it today: who of the rivals was over the line ahead of him (chat.ts)
        if (r.activity !== 'kokpar' && this.riding.rivals.length) {
          this.lastRace = raceDone(r.activity, def?.name ?? r.activity, this.logic.day, r.score, r.place, this.riding.rivals);
        }
        rideSound.onFinish(r);
      },
      onAbort: (_id, reason) => {
        rideSound.onAbort();
        if (reason === 'time') this.hud.banner('Out of time', 'Time ran out', 'No medal this run. Ride back to the post to try again.');
        else if (reason === 'left-field') this.hud.banner('Abandoned', 'You rode off the field', 'Ride back to the kokpar master to play again.');
        else this.hud.banner('Abandoned', reason === 'off-route' ? 'You left the course' : reason === 'dismounted' ? 'You left the saddle' : 'The ride is over', '');
      },
      onCue: (name, x, z) => {
        rideSound.onCue(name, x, z);
        // past the pennants: where the field stops, and how far on the match is lost (Gate 4 B25)
        if (name === 'edge') this.hud.banner('Off the field', 'You are past the pennants', `Turn back: ${RIDING.kokpar.leaveR - RIDING.kokpar.warnR} m on and the match is lost.`, true);
        if (name === 'goal') this.rig.shake(0.3);
      },
    }, { herdSize: (this.run.n || RUN.size) + 1 });
    // the run's size (order 7.4): the wild herd is 160, every one drawn
    this.rideViews = new RidingViews(engine, this.riding, (x, z) => world.ground(x, z), ui, { drawAll: true, near: this.run.near });
    this.herdRun = new HerdRun(this.riding.herd);
    engine.scene.add(this.rideViews.group);
    this.homeView = new HomeView(engine, this.logic, this.steed.body, (x, z) => world.ground(x, z));
    engine.scene.add(this.homeView.group);
    this.gallopFx = new GallopFx(this.combat.fx, { surface: (x, z) => world.surface(x, z), water: (x, z) => world.wade(x, z) }, engine.quality.tier === 'phone');
    this.yurtInside = new YurtInside((x, z) => world.ground(x, z), engine.quality.tier === 'phone');
    engine.scene.add(this.yurtInside.group);
    this.steed.name = this.logic.getBlob<string>('horse.name') ?? '';
    // ---- the sky and what lives under it: the eagle, weather, happenings, animals, birds
    const ground = (x: number, z: number): number => world.ground(x, z);
    this.eagle = new Eagle(this.logic, this.bus, {
      heightAt: ground,
      windAt: (x, z, out) => this.weather.windAt(x, z, out),
      damageEnemy: (id, amount, x, z) => {
        const a = this.combat.enc.actors.find((q) => q.id === id);
        if (a && a.alive) this.combat.enc.damage(a, amount, 'eagle', x, z, 0.6);
      },
      onStrike: (_id, x, y, z) => {
        audio.play('eagle_strike', { x, y, z });
        this.combat.fx.hit('flesh', x, y, z, 0, 1, 1.1);
        this.combat.fx.cuttings(x, y + 0.2, z, 10, 0, 0, 0.42, 0.3, 0.18);
        this.rig.shake(0.3);
      },
      onDive: (x, y, z) => audio.play('eagle_swoop', { x, y, z }),
      onState: (state) => {
        if (state === 'launch') audio.play('eagle_cry', { vol: 0.8 });
        else if (state === 'perched') audio.play('cloth', { vol: 0.5 });
      },
      onMark: () => {
        audio.play('quest_tick');
        this.hud.banner('The eagle sees', 'Marked', '', false);
      },
      onReveal: () => audio.play('ui_tap', { vol: 0.5 }),
    }, [...WAKING_STONES, ...eagleMarks(PICKUPS)]);
    this.eagle.load(this.logic.getBlob('eagle'));
    this.weather = new Weather(this.logic, this.bus, {
      // an aimed bolt's warning (order 7.9a): heard as its ring goes down on the ground, in the same frame
      onBoltWarn: (x, z) => audio.play('bolt_warn', { x, y: ground(x, z) + 0.5, z, vol: 1 }),
      onBolt: (x, z) => {
        const d = Math.hypot(x - this.player.pos.x, z - this.player.pos.z);
        // he hears it, and close it startles him (until chapter 12's first)
        this.horseSense.sound(x, z, 400, Math.hypot(x - this.steed.x, z - this.steed.z) < 60, true);
        audio.play(d < 45 ? 'lightning_crack' : 'thunder_far', { x, y: ground(x, z), z, vol: 1 });
        if (d < 120) audio.play('thunder_near', { vol: clamp(1.1 - d / 120, 0.2, 1) });
        this.rig.shake(clamp(0.9 - d / 70, 0, 0.9));
        if (d < 60) this.combat.fx.shock(x, ground(x, z) + 0.2, z, 5, 0.7, 0.85, 1.4, 0.5);
        if (d < 60) this.combat.fx.dust(x, ground(x, z) + 0.3, z, 6, 0.3, 0.28, 0.3, 2);
      },
      hurtRider: (amount, x, z) => {
        this.combat.hitPlayer({ amount, from: null, def: null, fromX: x, fromZ: z, knock: 5, unhorse: false, kind: 'slam', blocked: false });
      },
      onScare: (x, z, r) => {
        this.riding.stampede(x, z, clamp(r / 100, 0.2, 1));
        this.wildlife.scare(x, z, r);
        this.birds.scare(x, z, r);
      },
    });
    this.calls = new Calls(this.logic, {
      foes: (group) => this.combat.enc.actors.filter((a) => a.alive && a.group === group),
      ended: (id, won, kept) => {
        const q = this.logic.data.quests[id];
        this.hud.banner(won ? 'Call answered' : 'Call lost', q?.title ?? '', CALL_KEPT[kept.split(':')[0]] ?? kept, false);
        this.song.call(id, kept);
        audio.stinger(won ? 'quest_done' : 'dusk');
        // (the Storm Walker's weather goes with him, order 8.7)
        if (Calls.kind(id) === 'walker') this.weather.clearForce();
      },
    });
    this.bus.on('quest:done', (e) => this.calls.noteDone(e.quest.id));
    // the stolen mares, rough (order 3.6): the horn at night once chapter 6 is done, and each beat said as it comes
    this.mares = new Mares(this.logic, { cover: () => 0, scent: () => 1, light: () => (this.world.sky.phase === 'night' ? 0.7 : 1) });
    this.mares.onEvent = (e) => {
      const said: Record<string, [string, string]> = {
        horn: ['Riders in Red', 'A horn at the camp: twelve mares are gone east, Ak Bie among them'],
        // (arcade, MARES_TUNE.turnR: a driven mare he comes near is turned)
        caught: ['The drive', 'Ride in among the mares: each one you come near turns for home. Six before the Kings Road'],
        again: ['The drive', 'Too few turned: they are driven on. Again, from the start'],
        turned: ['The drive', 'The camp\'s riders have the ones you turned. Follow the rest'],
        camp: ['The red camp', 'Get down. Wolves are at the picket line'],
        loose: ['The picket line', 'Every mare cut loose. Karabas rides out: to your horse'],
        karabas: ['Karabas', 'He wheels his horse away and is gone'],
        home: ['Riders in Red', 'All twelve are home'],
      };
      const s = said[e];
      if (s) this.hud.banner(s[0], '', s[1], e === 'horn' || e === 'home');
      if (e === 'horn') audio.stinger('dusk');
      this.actSound.job('mares', e);
    };
    this.maresView = new MaresView(engine, (x, z) => world.ground(x, z));
    engine.scene.add(this.maresView.group);
    // chapter 9, the feast (order 7.1): its beats on the high camp, the ten riders' names, V1's kokpar and the Host
    this.feast = new Feast(this.logic, {
      hour: () => world.sky.hour,
      setHour: (h) => (world.sky.hour = h),
      startMatch: () => this.riding.start('kokpar'),
      matchLive: () => this.riding.kokpar !== null,
      breakMatch: () => this.riding.abort('cancelled'),
      champion: () => {
        const a = this.combat.enc.actors.find((x) => x.alive && x.group === 'feast_champion');
        // the bout is on foot: he stands in the ring as a rider thrown does, and fights there (riders.ts footRaider)
        if (a && a.mounted) {
          a.mem.thrown = 1;
          a.mounted = false;
        }
        return a ? a.hp / a.maxHp : null;
      },
      yieldChampion: () => {
        for (const a of this.combat.enc.actors) if (a.group === 'feast_champion') a.mem.despawn = 1;
      },
      say: (lines) => this.bus.emit('dialogue', { lines }),
      banner: (t, l, big) => this.hud.banner(t, '', l, big),
    });
    this.feast.onEvent = (e) => {
      const said: Record<string, [string, string]> = {
        knots: ['Feast of Four Roads', "Sarybai's knots go out by the four roads"],
        yield: ['The bout', 'Qaisar yields'],
        match: ['Kokpar under truce', 'For Aq Bulaq, against Karabas and his riders'],
        host: ['The Host', 'Off the ridge and through the game. The match is broken off'],
        bolt: ['He bolts', 'Ride it out, and bring him round'],
        round: ['Brought round', 'He comes back to your hand'],
        spent: ['Run out', 'He runs himself out, and comes back to your hand'],
      };
      const s = said[e];
      if (s) this.hud.banner(s[0], '', s[1], e === 'knots' || e === 'host');
      if (e === 'host') audio.stinger('dusk');
      this.actSound.job('feast', e);
    };
    // the gold's chapters (stage 8): their beats, said and staged (endgame-job.ts)
    this.endgame = new EndgameJob({ logic: this.logic, bus: this.bus, hud: this.hud, audio, sky: world.sky, enc: this.combat.enc, cast: () => this.cast, engine, ground: (x, z) => world.ground(x, z), land: { fx: this.combat.fx, push: (x, y, z, r) => world.push(x, y, z, r), press: (x, z, r, dx, dz, k) => world.press(x, z, r, dx, dz, k) }, getDown: () => {
      if (this.player.mounted) this.player.dismount();
    } });
    // the seals' chapters (stage 7): their beats, said and staged (seals-job.ts)
    this.seals = new SealsJob({ logic: this.logic, hud: this.hud, audio, sky: world.sky, enc: this.combat.enc, gust: (x, z) => this.weather.field.gust(x, z), cast: () => this.cast });
    // your name and your yurt (order 5.8): a chapter's end may give a name, and the mares home raise the yurt
    this.bus.on('quest:done', (e) => {
      const n = giveName(this.logic, e.quest.id);
      if (n) {
        this.hud.banner('Your name', n.name, 'The camp calls you this now. It opens ' + n.word + '.', true);
        if (n.line) this.hud.say(this.logic.data.npcs[n.who]?.name ?? n.who, n.line);
      }
      if (e.quest.id === YURT_BEAT && raiseYurt(this.logic)) this.hud.feed('The camp has raised a yurt for you', 'fire');
    });
    this.signSound = new SignSound(audio, ground);
    this.actSound = new ActSound(audio, ground);
    this.happenings = new Happenings(this.logic, {
      onHappening: (def) => {
        // its sign goes up, seen or heard from three hundred metres (order 5.4); a horn is heard over the land
        this.calls.start(def.quest, this.time);
        // its sound (the horn, the herd's thunder, the caravan's shout, the crows) is SignSound's, from this frame
        // the call is seen and heard across the valley: the nearest of the ten takes the flank you leave (order 5.1)
        const at = Happenings.place(def);
        const up = (): boolean => this.logic.happeningLeft(def.quest) !== undefined;
        if (at && Calls.kind(def.quest) === 'walker') {
          // the sixth (order 8.7): the Storm Walker stands in his weather on the Table, and the riders gather round him
          this.weather.force('storm', { x: at.x, z: at.z, r: 140 }, def.seconds);
          this.riders.gather(def.quest, at.x, at.z, up);
        } else if (at) {
          this.riders.call(def.quest, at.x, at.z, up);
        }
        const q = this.logic.data.quests[def.quest];
        this.hud.banner('Happening', q?.title ?? '', q?.summary ?? '', true);
        audio.stinger('discover');
      },
      // a happening's clock would run out while the rider races, plays kokpar, fights a boss or talks
      busy: () => this.riding.busy || this.combat.enc.boss !== null || !!this.director.dialogue || this.menus.open !== '' || this.front.open !== '',
    }, { range: SIGN_RANGE });
    let lastCue = 0;
    this.wildlife = new Wildlife({
      heightAt: ground,
      blocked: (x, z) => this.combat.blocked(x, z, ''),
      cue: (name, _i, x, z) => {
        if (this.time - lastCue < 0.7) return;
        const id = name === 'bleat' ? 'sheep_bleat' : name === 'whistle' ? 'marmot_whistle' : name === 'bolt' ? 'deer_bark' : null;
        if (!id) return;
        lastCue = this.time;
        audio.play(id, { x, y: ground(x, z), z, vol: 0.7 });
      },
    });
    this.birds = new Birds({
      heightAt: ground,
      onBurst: (_f, x, z) => audio.play('cloth', { x, y: ground(x, z) + 2, z, vol: 0.9 }),
    });
    this.skyViews = new SkyViews(engine, this.eagle, this.weather, this.wildlife, this.birds, ground);
    this.combat.fx.wind = this.weather.field;
    // the four puzzles (order 6.1a): the hour, the wind, the water and the stones
    this.puzzles = new PuzzleRoom(this.player, makePuzzles((x, z) => zone.heightAt(x, z)), {
      hour: () => world.sky.hour, wind: () => this.weather.field,
      setFlag: (f) => this.logic.setFlag(f), hasFlag: (f) => this.logic.hasFlag(f), give: (it) => this.logic.add(it, 1),
      banner: (t, l) => this.hud.banner(t, '', l, true), getBlob: (k) => this.logic.getBlob(k), setBlob: (k, v) => this.logic.setBlob(k, v),
      sound: (id, what) => puzzleSound(id, what).forEach((s) => audio.play(s, { vol: 0.9 })),
    }, engine.scene);
    engine.scene.add(this.skyViews.group);
    this.worldViews = new WorldViews(engine, physics, this.director, this.combat.fx);
    this.worldViews.fall = { top: this.world.water.fallTop, foot: this.world.water.fallFoot };
    engine.scene.add(this.worldViews.group);
    this.herons = new Herons(engine, this.world.zone);
    this.herons.onFlush = (x, y, z) => audio.play('cloth', { x, y, z, vol: 0.8 });
    engine.scene.add(this.herons.group);
    this.combat.onShotRest = (x, y, z, hit) => {
      if (!this.director.arrowHit(x, y, z, hit)) return false;
      audio.play('arrow_hit_wood', { x, y, z, vol: 1 });
      audio.play('quest_tick', { vol: 0.7 });
      this.worldViews.strawBurst(x, y, z);
      this.combat.floaters.number('Hit!', x, y + 0.9, z, 'crit');
      return true;
    };
    engine.scene.add(this.barrow.group);
    if (this.director.goldOpen()) this.barrow.setGoldOpen(true, true);
    this.people = new People(engine, this.logic, this.director);
    // their days (order 5.3): the ground they stand on, the ways they walk, the storm over them
    this.people.ground = (x, z) => world.ground(x, z);
    this.people.open = (x, z) => openAt(this.surface, x, z).why === 'open';
    this.people.stormAt = (x, z) => {
      const c = this.weather.cell;
      return c.active && c.strength > 0.35 && Math.hypot(x - c.x, z - c.z) < c.r + 30;
    };
    engine.scene.add(this.people.group);
    this.riders = new ValleyRidersView(engine, (x, z) => world.ground(x, z), ui, (x, z) => Math.abs(x) > 248 || Math.abs(z) > 248 || openAt(this.surface, x, z).why === 'open');
    engine.scene.add(this.riders.group);
    this.pin = new MapPin(engine.scene, this.logic, (x, z) => world.ground(x, z));
    this.riders.onSay = (who, text) => this.hud.say(who, text);
    // the riders talk of what is true now, and answer a gesture only with what is true now (chat.ts)
    this.chat.onSay = (who, text) => this.hud.say(who, text);
    this.riders.sim.answerLine = (who, kind) => answerLine(this.chatNow(), who, kind);
    this.cast = new Cast(engine, (x, z) => world.ground(x, z));
    // order 2.9: the corner's people and animals as bodies, only when asked for (?cast=corner)
    if (this.params.get('cast') === 'corner') {
      void this.cast.stageCorner(this).catch((e) => console.warn('no corner cast', e));
      // the corner's far-bank rider is Erzhan, one of the ten: the cast draws him there
      this.riders.hidden.add('erzhan');
    }
    // chapters 1 and 2 (orders 4.2, 4.3): Marat and his lent mare, the drive up to the corral, the wolves (opening.ts)
    this.opening = new Opening({
      logic: this.logic,
      player: this.player,
      steed: this.steed,
      ground: (x, z) => world.ground(x, z),
      hud: this.hud,
      story: this.people.story,
      post: (id) => this.people.get(id)?.post ?? null,
      stageRoad: async (o) => {
        const j = await this.startRoad();
        if (o.penned) j.job.pen();
      },
      road: () => {
        const j = this.job?.job;
        return j && j.onward ? { state: j.drive.state, begin: () => j.begin(), place: () => this.job?.place() } : null;
      },
      endRoad: () => this.endRoad(),
      ewe: async (at) => {
        const e = await this.cast.beast('sheep', at, undefined, 0.77);
        e.mind = (m) => {
          m.x = at.x;
          m.z = at.z;
          m.yaw = at.yaw;
        };
        return e;
      },
      dropEwe: (e) => this.cast.remove(e as BeastMember),
      doorJob: () => (this.job !== null && !this.job.job.onward) || this.flock !== null,
    });
    this.menus = new Menus(ui, {
      logic: this.logic,
      bus: this.bus,
      director: this.director,
      input,
      map: () => this.hud.mapImage,
      where: () => ({ x: this.player.pos.x, z: this.player.pos.z, yaw: this.player.yaw, mark: this.questMark }),
      onUse: (eff) => this.applyUse(eff),
      sound: (id) => audio.play(id === 'open' ? 'ui_open' : id === 'close' ? 'ui_close' : id === 'buy' ? 'ui_buy' : id === 'equip' ? 'ui_equip' : id === 'deny' ? 'ui_error' : id === 'page' ? 'ui_tab' : 'ui_tap'),
      setVolume: (v) => {
        this.volume = v;
        audio.setVolumes({ master: v });
      },
      volume: () => this.volume,
      setVolumes: (v) => audio.setVolumes(v),
      rest: (phase) => this.restUntil(phase),
      song: () => this.song.verses(),
      heard: () => heardBeats(this.logic).map((b) => ({ key: b.key, title: b.title, chapter: b.chapter })),
      replay: (key) => this.director.replay(beatLines(this.logic.data, key)),
      photo: {
        enter: () => {
          const p = this.player.pos;
          this.photo.enter(this.engine.camera, { x: p.x, y: p.y + (this.player.mounted ? 2.2 : 1.55), z: p.z }, this.world.sky.hour);
        },
        exit: () => (this.world.sky.hour = this.photo.exit()),
        hour: (h) => {
          if (h !== undefined) this.world.sky.hour = ((h % 24) + 24) % 24;
          return this.world.sky.hour;
        },
        // the frame drawn and read in the same task, before the browser clears it
        snap: () => {
          const c = this.engine.renderer.domElement;
          this.engine.render(0);
          return new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/png'));
        },
      },
      // the yurt pitched where the rider stands, the door toward the way he faces (order 5.8)
      pitchHere: () => this.pitchHere(),
      setShake: (on) => (this.rig.shakeOn = on),
      setHands: (scale, lefty) => this.hud.setHands?.(scale, lefty),
      setGraphics: (g) => this.engine.setQuality(g === 'auto' ? pickQuality(true) : QUALITIES[g]),
      unstuck: () => this.unstuckPress(),
      horse: () => (this.player.canRide ? this.horseSheet() : null),
      pin: (at) => this.pin.set(at),
      pinAt: () => this.pin.at,
      restart: () => {
        this.logic.reset();
        try {
          clearOwnSaves(window.localStorage, SAVE_VERSION);
        } catch {
          // nothing stored
        }
        window.location.reload();
      },
    });
    this.hud.onMenu = (which) => this.menus.toggle(which);
    // the Rim of the Sky the first time it is reached: the framed view (order 4.4, appendix A item 7)
    this.bus.on('poi:enter', (e) => {
      if (VISTA_LOOK[e.poi] && !this.logic.hasFlag('seen:' + e.poi) && this.player.room === '') {
        this.logic.setFlag('seen:' + e.poi);
        this.frameVista(e.poi);
      }
    });
    this.bus.on('discover', (e) => {
      const p = POIS.find((q) => q.id === e.poi);
      // a place found in the middle of a boss fight goes on the map without a word: nothing talks over the fight
      if (p && p.kind !== 'entrance' && !this.combat.enc.boss) {
        this.hud.banner('Discovered', p.name, p.desc ?? '');
        audio.stinger('discover');
      }
    });

    this.wireAudio();
    if (this.params.has('hour')) world.sky.hour = Number(this.params.get('hour'));
    if (this.params.has('freeze')) world.sky.rate = 0;

    // ---- pick the journey up where it was left
    this.director.load(this.logic.getBlob('director'));
    // the save's place is trusted only in the world it was written in, or where the land round it is the same
    // (logic.load drops it otherwise), and
    // only on open ground: a spot inside a boulder or a tent, under deep water or on a cliff face becomes
    // the nearest open ground, and with no place at all the rider wakes at the camp fire (docs/SAVES.md)
    const w = loaded && !this.params.has('hour') && !this.params.has('level') ? readWhere(this.logic.getBlob('where')) : null;
    if (loaded && !this.params.has('hour') && !this.params.has('level')) {
      const to = resumeAt(this.surface, w, this.homeSpot());
      const yaw = w && to.from === 'saved' ? w.yaw : Math.PI;
      this.rig.yaw = yaw + Math.PI;
      this.player.teleport(to.x, to.y + 0.1, to.z, yaw);
      const sx = to.x + Math.cos(yaw) * 2.4;
      const sz = to.z - Math.sin(yaw) * 2.4;
      const sp = rideSpot(this.surface, sx, sz) ?? to;
      this.steed.x = sp.x;
      this.steed.z = sp.z;
      this.steed.y = world.ground(sp.x, sp.z);
      this.steed.yaw = yaw;
      if (w && Number.isFinite(w.hour)) world.sky.hour = ((w.hour % 24) + 24) % 24;
      if (w && Number.isFinite(w.hp) && w.hp > 0) this.player.hp = Math.min(this.player.maxHp, Math.max(this.player.maxHp * 0.3, w.hp));
      // saved in the saddle, he wakes in it, on his horse where he stood (mount() seats the horse on open ground)
      if (w?.mounted && to.from === 'saved' && this.player.canRide) {
        this.steed.x = to.x;
        this.steed.z = to.z;
        this.steed.y = to.y;
        this.player.mount();
      }
      this.phase = world.sky.phase;
    }
    this.unstuck = new Unstuck({
      ground: (room) => (room ? barrowGround(physics, room) : this.surface),
      terrain: (x, z) => physics.terrainHeightAt(x, z),
      home: () => {
        // below ground, home is outside the barrow door (where a fall down there wakes you too)
        const h = this.player.room !== '' ? SURFACE_OUT : this.homeSpot();
        return { x: h.x, y: world.ground(h.x, h.z), z: h.z, room: '' };
      },
    });
    const keep = (): void => {
      this.notePlace();
      this.logic.save();
    };
    window.addEventListener('pagehide', keep);
    // a phone dims and locks after half a minute without a touch: reading a long tale, a courier ride on a loose
    // rein and the ending are all longer. Asked for on a touch (the browser wants a gesture) and again on coming back.
    const wake = (): void => {
      const nav = navigator as Navigator & { wakeLock?: { request(type: 'screen'): Promise<unknown> } };
      if (document.visibilityState === 'visible') void nav.wakeLock?.request('screen').catch(() => {});
    };
    window.addEventListener('pointerdown', wake, { once: true });
    document.addEventListener('visibilitychange', wake);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'hidden') return;
      keep();
      // the phone is put away mid-ride (a call, the home bar): the world waits behind the pause panel rather
      // than running on under the thumbs as the app comes back
      if (this.menus.open === '' && this.front.open === '' && !this.director.dialogue && !this.fading && this.player.alive) this.menus.toggle('pause');
    });

    // the mouse taken away and not by the game (Escape, another window in front): the world waits behind the pause
    // panel, where a click on Resume takes the mouse back. Before this the game ran on with a mouse that turned
    // nothing (Jake, 2026-12-15). The Escape that did it is not also read as "shut the pause".
    input.onLockLost = () => {
      if (this.menus.open !== '' || this.front.open !== '' || this.director.dialogue || this.fading || !this.player.alive) return;
      this.menus.quietEscUntil = performance.now() + 400;
      this.menus.show('pause');
    };
    // and where the mouse is the game's to take and it does not have it (a panel shut by a key, which no browser
    // counts as a click): the picture says how to take it
    this.lockHint = document.createElement('div');
    this.lockHint.textContent = 'Click to look around';
    this.lockHint.style.cssText = 'position:absolute;left:50%;top:64%;transform:translateX(-50%);padding:9px 18px;border-radius:999px;background:rgba(14,16,30,0.62);border:1px solid rgba(255,240,206,0.28);color:#fff0c8;font:italic 500 16px/1 "Cochin","Palatino","Palatino Linotype","Book Antiqua",Georgia,serif;letter-spacing:0.04em;white-space:nowrap;pointer-events:none;opacity:0;transition:opacity 0.25s';
    ui.appendChild(this.lockHint);

    // ---- title, death and ending cards
    this.front = new Front(ui);
    // the credits roll (order 8.4a): Saule's song as it stands, and every line of docs/CREDITS.md
    this.front.creditsOf = () => creditsHtml(CREDITS_MD, this.song.verses());
    this.bus.on('flag:set', (e) => {
      if (e.flag === 'game:complete') this.endPending = true;
    });
    // a move the save keeps (order 7.5): mid-move it resumes there; done, the road camp stands as it was left (and in
    // the summer, order 8.7, the last of the summer's moves: the camp's beasts where the camp is)
    const kept = loaded ? this.logic.getBlob<MoveSave>(SUMMER_BLOB) ?? this.logic.getBlob<MoveSave>('move') : undefined;
    if (kept?.move === 'down' || kept?.move === 'summer') void this.startMove({ kept });
    this.summerCamp = new SummerCamp({
      logic: this.logic,
      staged: () => this.move,
      stage: (o) => this.stageMove(o),
      site: (s) => this.director.setSite(s),
      banner: (kind, text, sub, big) => this.hud.banner(kind, text, sub, big),
    });
    let skip = ['dev', 'shots', 'nohud', 'freeze', 'level', 'hour', 'notitle'].some((k) => this.params.has(k)) && !this.params.has('title');
    try {
      if (window.sessionStorage.getItem('nalati.ride') === '1') skip = true;
      window.sessionStorage.removeItem('nalati.ride');
    } catch {
      // no session storage: show the title
    }
    if (!skip) {
      const tracked = this.logic.tracked ? this.logic.data.quests[this.logic.tracked] : undefined;
      const saved = loaded && (this.logic.level > 1 || this.logic.completions('mq_arrival') > 0 || this.logic.active().length > 1);
      this.front.showTitle(saved ? { level: this.logic.level, where: tracked?.title ?? 'Aq Bulaq' } : null, () => {
        audio.unlock();
        audio.play('ui_open');
        // the card lifts and the camera settles behind the rider: no cut
        this.front.closeTitle();
        this.rig.cine = null;
        if (!saved) audio.stinger('quest_start');
      }, () => {
        this.logic.reset();
        try {
          clearOwnSaves(window.localStorage, SAVE_VERSION);
          window.sessionStorage.setItem('nalati.ride', '1');
        } catch {
          // nothing stored
        }
        window.location.reload();
      });
    }
  }

  static async create(canvas: HTMLCanvasElement, onProgress?: (f: number) => void): Promise<Game> {
    const engine = new Engine(canvas, pickQuality());
    const audio = createAudio();
    const input = new Input(canvas);
    guardPage(canvas);
    input.onGesture = () => audio.unlock();
    // the horse's body is read before the game is made: the steed and every herd wear it from their first frame
    const [world, physics] = await Promise.all([World.create(engine, onProgress), Physics.create(), loadHorseFiles()]);
    // the world's programs link while the game is made over it, and the game's own after; the first frame (the title,
    // 7.18) then draws without linking any
    const warm = engine.warm();
    const game = new Game(engine, world, physics, input, audio);
    // the game's own full screen, Escape kept for the pause (core/fullscreen.ts); and in play a close of the tab asks
    // first and the browser's back pauses (core/page-guard.ts guardLeave)
    input.onFull = toggleFullscreen;
    guardLeave({
      inPlay: () => game.front.open === '' && !game.menus.blocking && !game.fading && !game.director.dialogue && game.player.alive,
      onBack: () => {
        if (game.menus.open === '') game.menus.show('pause');
      },
    });
    await Promise.all([warm, engine.warm()]);
    onProgress?.(1);
    (window as unknown as { __game: Game }).__game = game;
    return game;
  }

  /** Pull level, gear and unlocks from the rules into the body that acts on them. */
  /**
   * Begin a job of the corner (order 2.3). Only a door fixture calls this until order 4.2 puts the job in chapter 1:
   * it stages the corner's cast (the bodies of order 2.9), lends the rider Marat's mare and begins the drive.
   */
  async startJob(id = 'corner', o: { seed?: number; via?: 'bridge' | 'ford' } = {}): Promise<StagedJob | StagedFlock | StagedMove> {
    if (id === 'flock') return this.startFlock(o.seed ?? 1);
    if (id === 'move') return this.startMove(o);
    if (id !== 'corner') throw new Error(`no job "${id}"`);
    if (this.job) return this.job;
    const job = await this.stageCornerJob(o.seed ?? 1, false);
    job.job.onPay = () => this.hud.banner('Work done', 'The flock is in the fold', '', false);
    job.place();
    job.job.begin();
    return job;
  }

  /**
   * Chapter 1's drive (order 4.2, opening.ts): the corner's job played onward, through the fold's gate and up the road
   * into the corral. Staged as the chapter begins, so the flock grazes on the bank while Marat lends his mare; the
   * chapter begins the drive at its step, and its pay is the step's flag.
   */
  async startRoad(): Promise<StagedJob> {
    if (this.job) return this.job;
    const job = await this.stageCornerJob(1, true);
    job.job.onPay = () => {
      this.logic.setFlag('drive:corral');
      this.hud.banner('The Summer Road', 'The flock is in the corral', '', false);
    };
    return job;
  }

  /** Chapter 1's flock let go: its bodies, its sounds, and Erzhan back among the valley's riders. */
  private endRoad(): void {
    const j = this.job;
    if (!j || !j.job.onward) return;
    j.job.dispose();
    const C = j.corner;
    for (const m of [...C.sheep, C.wolf, C.far, C.farHorse, C.rider, C.mare]) if (m) this.cast.remove(m);
    this.job = null;
    this.cast.corner = null;
    this.cornerSound = null;
    this.riders.hidden.delete('erzhan');
    this.syncPlayer();
  }

  /** The corner's job staged in the game, its sounds with it (the door's, or chapter 1's onward). */
  private async stageCornerJob(seed: number, onward: boolean): Promise<StagedJob> {
    const { startCornerJob } = await import('./corner-job.ts');
    const job = await startCornerJob(this, seed, { onward });
    this.job = job;
    // the corner's far-bank rider is Erzhan, one of the ten: the cast draws him there
    this.riders.hidden.add('erzhan');
    if (!onward) this.steed.wild = false;
    this.syncPlayer();
    const J = job.job;
    const steed = this.steed;
    this.cornerSound = new CornerSound(this.audio, this.twins, {
      ground: (x, z) => this.world.ground(x, z),
      wade: (x, z) => this.world.wade(x, z),
      mare: steed,
      mareHead: () => steed.headPos(new THREE.Vector3()),
    }, {
      sheep: J.sheep,
      wolf: J.wolf,
      get wolfState() {
        return J.wolfState;
      },
      broke: J.broke,
      mareAttends: (r) => J.mareAttends(r),
    });
    this.hudT = 0;
    return job;
  }

  /**
   * Begin the flock's drive (order 3.2): the dozen, a mare and her foal from the fold to the corral's north gate, and
   * a wolf that comes in at the foal. The rider is on the lent mare; a blow from the saddle that reaches the wolf
   * as he comes in stops him (the pass).
   */
  private async startFlock(seed: number): Promise<StagedFlock> {
    if (this.flock) return this.flock;
    const { startFlockJob } = await import('./flock-job.ts');
    const cast = this.cast;
    const f = await startFlockJob({
      physics: this.physics, player: this.player, steed: this.steed, world: this.world, weather: this.weather, rig: this.rig,
      cast: { beast: (k, at, coat, s) => cast.beast(k, at, coat, s), horse: (at, coat, tacked) => cast.horse(at, coat, tacked) },
    }, seed);
    this.flock = f;
    this.steed.wild = false;
    this.syncPlayer();
    f.job.onPay = () => this.hud.banner('Work done', 'The flock is in the corral', '', false);
    // the pass: a blow from the saddle (or on foot) that reaches the wolf as he comes in
    const melee = this.player.onMelee;
    this.player.onMelee = (s) => {
      melee?.(s);
      this.flock?.job.strike(this.player.pos.x, this.player.pos.z, s.range);
    };
    f.place();
    f.job.begin();
    return f;
  }

  /**
   * Begin the move down (order 7.5) by a crossing, or put back the one the save keeps: mid-move it resumes where it
   * was, the rider on foot beside the lead beast; done, the road camp stands as it was left (move-job.ts).
   */
  private async startMove(o: { seed?: number; via?: 'bridge' | 'ford'; kept?: MoveSave | null }): Promise<StagedMove> {
    if (this.move) return this.move;
    const { startMoveJob } = await import('./move-job.ts');
    const m = await startMoveJob(this, o);
    this.move = m;
    this.steed.wild = false;
    if (m.job.phase !== 'done') m.place();
    // taken up from a save at the high camp, the crossing long since told: what to do now is said again (Gate 4)
    if (o.kept && m.job.trip.kind === 'down' && m.job.phase === 'load') this.hud.banner('The move down', '', 'Rope what you can reach: stand at a load until it is tied. The camp goes when the storm breaks', true);
    return m;
  }

  /**
   * A summer's move (order 8.7, summer-camp.ts) staged in place of the move staged now: the new one's beasts are made
   * first and the old put away after, so the camp is never without them. The rider is not moved: he is at the camp
   * (on point), or out of sight of it.
   */
  private async stageMove(o: { trip: Trip; via: 'bridge' | 'ford'; seed: number; arrive: boolean }): Promise<StagedMove> {
    const { startMoveJob } = await import('./move-job.ts');
    const m = await startMoveJob(this, o);
    const old = this.move;
    this.move = m;
    old?.dispose();
    return m;
  }

  /** The flock's step each frame, and its one failure: the beat begins again as it was (rule 6). */
  private updateFlock(dt: number): void {
    const f = this.flock;
    if (!f) return;
    f.update(dt);
    const D = f.job.drive;
    if (D.state !== 'failed') return;
    if (this.jobFailT === 0) this.hud.banner(D.why === 'time' ? 'The light is going' : D.why === 'wolf' ? 'The wolf has the foal' : 'The flock is scattered', 'Begin again', '', false);
    this.jobFailT += dt;
    if (this.jobFailT > 2.5) {
      this.jobFailT = 0;
      D.retry();
    }
  }

  /** The job's step each frame, and its one failure: the beat begins again as it was (rule 6). */
  private updateJob(dt: number): void {
    const job = this.job;
    if (!job) return;
    job.update(dt);
    const D = job.job.drive;
    if (D.state !== 'failed') return;
    if (this.jobFailT === 0) this.hud.banner(D.why === 'time' ? 'The light is going' : 'The flock is scattered', 'Begin again', '', false);
    this.jobFailT += dt;
    if (this.jobFailT > 2.5) {
      this.jobFailT = 0;
      D.retry();
    }
  }

  /** The run (order 7.4, src/play/herd-run.ts): the Stampede call's front runs the wild herd, and each of its horses
   * at a canter or faster within 150 m kicks up dust from the one effects pool three times a second (a stand-in for
   * 7.8's one dust system for the herd; ?rundust=0 is section 6's first cut). */
  private readonly puff = (x: number, z: number): void => this.combat.fx.dust(x, this.world.ground(x, z) + 0.1, z, 0.5, 0.6, 0.53, 0.42, 0.8);
  private runDust(dt: number): void {
    // (only while the call is on: an ended call stays `on` until the next, and its front, stopped, held the herd at a
    // gallop at the brink until then, off its pasture by the hour)
    const on = this.calls.on;
    this.herdRun.update(dt, this.player.pos, on && !on.done && on.kind === 'stampede' ? on.front : null, this.run.dust ? this.puff : null);
    this.signPlume(dt);
  }

  /**
   * A call's sign seen from across the valley (5.4: three hundred metres): while a call with a sign that stands
   * (the stampede's dust, the caravan's smoke) is up, a column of it rises where the sign is now, to the sign's top,
   * from the one effects pool (a stand-in for the graphics lane's sign; Gate 4, Codex B16: in call-stampede the
   * banner came up at 165 m from the call and no sign of it stood in the world to ride toward).
   */
  private plumeT = 0;
  private signPlume(dt: number): void {
    const sign = this.calls.sign, on = this.calls.on;
    if (!sign || sign.top <= 0 || (sign.kind !== 'dust' && sign.kind !== 'smoke') || (on && on.id === sign.id && on.done)) return;
    const at = signWhere(sign, on), cam = this.engine.camera.position;
    if (Math.hypot(at.x - cam.x, at.z - cam.z) > sign.range) return;
    this.plumeT += dt;
    // each puff passes the sign's top two thirds of the way through its life, so the column stands that tall
    const every = 0.15, life = 10;
    const dust = sign.kind === 'dust';
    const [r, g, b] = dust ? [0.62, 0.55, 0.44] : [0.42, 0.42, 0.45];
    const fx = this.combat.fx, y0 = this.world.ground(at.x, at.z);
    while (this.plumeT >= every) {
      this.plumeT -= every;
      const w = fx.windHere(at.x, at.z, 0.4);
      const sx = (Math.random() - 0.5) * (dust ? 14 : 3), sz = (Math.random() - 0.5) * (dust ? 14 : 3);
      fx.particles.emit(P.puff, at.x + sx, y0 + 1, at.z + sz, w.x, (1.5 * sign.top / life) * (0.8 + Math.random() * 0.4), w.z, life, dust ? 6 : 3, dust ? 20 : 12, r, g, b, 0, 0);
    }
  }

  /** A vista's framed view in hand (order 4.4): which, how long in, and where the rider stood. */
  private vista: { poi: string; t: number; x: number; z: number; side: number } | null = null;
  private readonly vistaCam = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 55, blend: 1 };
  /** the eagle as the guide (order 6.3): what she was sent for, and the view from her height over it */
  private readonly eagleGuide = new EagleGuide();
  /** Climbing on marked ledges (order 6.1). */
  readonly climbing: Climbing;
  /** The four puzzles (order 6.1a). */
  readonly puzzles: PuzzleRoom;
  private readonly eagleCam = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 50, blend: 1 };
  private pickT = 0;
  /** What the eagle has found, lit on the ground under her view (order 6.3). */
  private readonly goalMark = new GoalMark();
  /** Frame a vista: the land it looks over, the rider at the foot of the frame. */
  private frameVista(poi: string): void {
    if (!VISTA_LOOK[poi]) return;
    const L = VISTA_LOOK[poi];
    const x = this.player.pos.x;
    const z = this.player.pos.z;
    this.vista = { poi, t: 0, x, z, side: vistaSide(x, z, L[0], L[1], this.world.flora.placed) };
  }

  /** The coat the steed wears now (riding.ts STALLIONS), -1 before the first. */
  private steedCoat = -1;
  private readonly stallionLook = { x: 0, y: 0, z: 0 };
  private coatSteed(i: number): void {
    if (i === this.steedCoat || !STALLIONS[i]) return;
    this.steedCoat = i;
    this.steed.setCoat(STALLIONS[i].coat, 0.37);
  }

  /** Marat's old mare is under him, lent, and no horse is his own: on a door's job, or in chapters 1 and 2 (opening.ts). */
  private lentMare(): boolean {
    if (this.logic.hasFlag('unlock:horse')) return false;
    return (this.job !== null && !this.job.job.onward) || this.flock !== null || mareLent(this.logic);
  }

  private syncPlayer(): void {
    const { logic, player, steed } = this;
    const st = logic.stats();
    player.maxHp = st.maxHp;
    player.maxStamina = st.maxStamina;
    player.hp = Math.min(player.hp, player.maxHp);
    steed.speedMul = st.horseSpeed;
    steed.maxStamina = 100 * st.horseStamina;
    steed.windBack = st.horseRecover;
    const melee = logic.equipped('melee');
    const ranged = logic.equipped('ranged');
    player.canRanged = this.dev || (!!ranged && logic.hasFlag('unlock:bow'));
    // on the job the mare is Marat's, lent: he can sit her and owns no horse
    player.canRide = this.dev || logic.hasFlag('unlock:horse') || this.lentMare();
    // and she will not gallop (order 2.5)
    steed.gallops = !this.lentMare();
    steed.visible = player.canRide;
    // he wears the coat of the one of the three you chose (order 4.4); a save from before the choice, the bay
    if (!steed.wild) this.coatSteed(Math.max(0, STALLIONS.findIndex((t) => logic.hasFlag('horse:coat:' + t.id))));
    player.setGear({
      melee: { cls: melee?.weaponClass ?? 'sabre', look: melee?.look ?? 'sabre_iron' },
      ranged: player.canRanged ? { cls: ranged?.weaponClass ?? 'bow', look: ranged?.look ?? 'bow_horn' } : undefined,
    });
    const rl = (ranged?.look ?? 'bow_horn') + '|' + (ranged?.weaponClass ?? 'bow');
    if (rl !== this.viewLook) {
      this.viewLook = rl;
      if (ranged?.weaponClass === 'javelin') this.view.setJavelin(ranged.look);
      else this.view.setBow(ranged?.look ?? 'bow_horn');
    }
  }

  /**
   * The yurt pitched where the rider stands, the door toward the way he faces (order 5.8), or why not. Not with a foe
   * on him: one turned on him within PITCH_FOE m (Gate 4, Codex move-up: the plateau's outriders, roaming 40 to 80 m
   * off and turning on him at the high camp's edge, kept "Not in a fight" up for minutes with none of them near).
   */
  private pitchHere(): { at: { x: number; z: number; yaw: number } } | { why: string } {
    const p = this.player;
    const foe = this.combat.enc.actors.some((a) => a.alive && a.aggro && Math.hypot(a.x - p.pos.x, a.z - p.pos.z) < PITCH_FOE);
    const why = p.mounted ? 'Get down first' : foe ? 'Not with a foe on you' : pitchWhy(p.pos.x, p.pos.z, {
      slope: (x, z) => this.world.zone.slopeAt(x, z),
      wet: (x, z) => this.world.zone.heightAt(x, z) < WATER_Y + 0.35,
    });
    return why ? { why } : { at: { x: p.pos.x, z: p.pos.z, yaw: p.yaw + Math.PI } };
  }

  /** The tracker's line and mark while the tracked chapter is a move or the drive (move-guide.ts), else null. */
  private moveGuide(quest: string): Guide | null {
    const at = { x: this.player.pos.x, z: this.player.pos.z };
    if (quest === MOVE_UP_AFTER) return moveUpGuide(this.moveUp);
    if (quest === TABLE.quest && this.logic.progress(quest)?.step === TABLE.ask && this.move?.job.trip.kind === 'down') return moveDownGuide(this.move.job, at);
    if (quest === MEADOW_QUEST) return meadowGuide(this.endgame.meadow, at);
    // the picket (chapter 7): its wolves down, the mares cut loose and the nearest still tied (Gate 4, Codex act2-foot)
    if (quest === MARES_QUEST) {
      const p = this.logic.progress(quest);
      const kill = p ? this.logic.data.quests[quest]?.steps[p.step]?.objectives[0] : undefined;
      return this.mares.picketGuide(at, !!p && !!kill && kill.type === 'kill' && (p.counts[0] ?? 0) >= (kill.count ?? 1));
    }
    return null;
  }

  /** Where a quest marker id (a place or a spawn group) is in the world. */
  private markerPos(id: string): { x: number; z: number } | null {
    const p = POIS.find((q) => q.id === id);
    // a mark that points at the camp points where the camp stands now (order 6.4)
    if (p) return campPoi(currentSite(this.logic), p) ?? p;
    const g = this.logic.data.spawns.find((q) => q.id === id);
    if (!g) return null;
    // a group under the mounds is reached by the barrow's door (the Sleeper's place is the Golden Mound over his
    // room: from the door in the field the step pointed 60 m on at the mound's crown)
    if (g.room) return POIS.find((q) => q.id === 'barrow_door') ?? null;
    if (g.poi) return POIS.find((q) => q.id === g.poi) ?? null;
    return { x: g.x ?? 0, z: g.z ?? 0 };
  }

  /**
   * Under the mounds the step's mark leads on door by door to the room its group is in (or out by the stair to a
   * goal on the grass), and its distance is the way's length (Gate 4, boss-guardian and last-fifteen: a barrow
   * group's place was the door in the field, so the mark pointed back the way he came and the distance rose as he
   * went deeper). The grille is shut to the way until the ossuary's stones are set. On the grass a step in the
   * barrow marks its door, and its distance is to the door and on down to the room.
   */
  private barrowMark(id: string, at: { x: number; z: number }): void {
    const g = this.logic.data.spawns.find((q) => q.id === id);
    const L = this.logic;
    const shut = L.hasFlag('puzzle:barrow') || L.hasFlag('barrow:chasm') ? NO_DOORS : GRILLE_SHUT;
    const goal = g?.room ? roomGoal(g.room) : { x: at.x, z: at.z };
    if (!goal) return;
    const P = this.player;
    if (!P.room) {
      if (!g?.room) return;
      this.questRest = barrowWay(ENTRY.x, ENTRY.y, ENTRY.z, ENTRY.room!, goal, shut)?.dist ?? 0;
      return;
    }
    const w = barrowWay(P.pos.x, P.pos.y, P.pos.z, P.room, goal, shut);
    if (!w) return;
    this.questGoal = null;
    this.questMark = { x: w.x, z: w.z };
    this.questRest = w.rest;
  }

  /** The arena the tracked step is fought in, if he fell at it: where at its edge he wakes (falling.ts arenaWake). */
  private fallArena(): { wake: WakeSpot; at: { x: number; z: number } } | null {
    const L = this.logic;
    const id = L.tracked ?? L.active()[0]?.id;
    const m = id ? L.markerFor(id) : undefined;
    const a = m ? POIS.find((q) => q.id === m && q.kind === 'arena') : undefined;
    if (!a) return null;
    const foes: Array<{ x: number; z: number }> = [];
    for (const g of L.data.spawns) {
      if (g.room || g.poi === a.id) continue;
      const p = g.poi ? POIS.find((q) => q.id === g.poi) : g.x !== undefined ? { x: g.x, z: g.z ?? 0 } : undefined;
      if (p) foes.push(p);
    }
    const w = arenaWake(this.player.pos.x, this.player.pos.z, a, foes);
    return w ? { wake: w, at: a } : null;
  }

  /** An enemy turned on him in reach, or a blow just taken (order 4.1a): no talk begins, one under way ends. */
  private threat(): boolean {
    const p = this.player.pos;
    return threatened(this.combat.enc.actors, { x: p.x, z: p.z, room: this.player.room }, this.time - this.hurtAt);
  }

  private fillHud(rawDt: number): void {
    const { hs, player, steed, logic, rig, world, combat } = this;
    hs.hp = player.hp;
    hs.maxHp = player.maxHp;
    hs.stamina = player.stamina;
    hs.maxStamina = player.maxStamina;
    hs.level = logic.level;
    hs.xp = logic.xpToNext > 0 ? logic.xp / logic.xpToNext : 1;
    hs.mounted = player.mounted;
    hs.steed = steed.stamina / steed.maxStamina;
    const lent = this.lentMare();
    hs.horseName = player.canRide && !lent ? steed.name : '';
    steed.gallops = !lent;
    hs.holding = player.mounted && steed.holding;
    hs.gallops = steed.gallops;
    // the aiming view: first person on foot, over his shoulder in the saddle
    hs.firstPerson = rig.fp > 0.5 || rig.shoulder > 0.5;
    hs.draw = player.draw;
    hs.hand = player.hand;
    hs.canRanged = player.canRanged;
    // (under the mounds no whistle is offered: no horse comes down a barrow's stair, Gate 4)
    hs.canRide = player.canRide && !player.room;
    hs.canEagle = logic.hasFlag('unlock:eagle');
    const hd = Math.hypot(steed.x - player.pos.x, steed.z - player.pos.z);
    hs.horseAction = player.mounted ? 'dismount' : hd < player.mountReach + 0.4 ? 'mount' : 'whistle';
    hs.x = player.pos.x;
    hs.z = player.pos.z;
    hs.camYaw = rig.view;
    hs.bodyYaw = player.yaw;
    hs.inCombat = combat.inCombat;
    hs.gait = player.mounted ? steed.gait : 0;
    this.skills.fill(hs.skills);
    if (!hs.skills[this.stance]) this.stance = 0;
    hs.stance = this.stance;
    hs.hidden = this.params.has('nohud') || !!this.director.dialogue || this.fading || this.menus.open !== '' || this.front.open !== '' || this.fallenT > 0 || this.deadT > 0.7;
    this.lockHint.style.opacity = this.input.wantsLock && !hs.hidden ? '1' : '0';
    // mid-race or mid-match nobody stops to talk: no prompts for people by the course
    const sporting = this.riding.race !== null || this.riding.kokpar !== null;
    const pr = sporting ? null : this.director.prompt;
    // on the wall, or under a marked lip (order 6.1)
    const climbWord = sporting ? '' : this.climbing.prompt();
    const puzzleWord = sporting || climbWord ? '' : this.puzzles.prompt();
    if (pr) {
      this.prompt.icon = pr.icon === 'hand' || pr.icon === 'pick' ? 'interact' : pr.icon === 'board' ? 'scroll' : pr.icon;
      this.prompt.text = pr.text;
      hs.prompt = this.prompt;
    } else if (climbWord) {
      this.prompt.icon = 'jump';
      this.prompt.text = climbWord;
      hs.prompt = this.prompt;
    } else if (puzzleWord) {
      this.prompt.icon = 'interact';
      this.prompt.text = puzzleWord;
      hs.prompt = this.prompt;
    } else if (!sporting && this.endgame.actHere({ x: player.pos.x, z: player.pos.z, speed: 0, mounted: player.mounted })) {
      // the gold's chapters (stage 8): the parley at the red camp
      this.prompt.icon = 'talk';
      this.prompt.text = this.endgame.actHere({ x: player.pos.x, z: player.pos.z, speed: 0, mounted: player.mounted }) ?? '';
      hs.prompt = this.prompt;
    } else if (!sporting && this.mares.actHere({ x: player.pos.x, z: player.pos.z, speed: 0, mounted: player.mounted })) {
      // chapter 7 (order 3.6): cut a tied mare loose, search Karabas's tent; on a phone the prompt is the only button
      this.prompt.icon = 'interact';
      this.prompt.text = this.mares.actHere({ x: player.pos.x, z: player.pos.z, speed: 0, mounted: player.mounted }) ?? '';
      hs.prompt = this.prompt;
    } else if (this.riding.canLeap && !player.mounted) {
      this.prompt.icon = 'horse';
      this.prompt.text = 'Swing up onto ' + (STALLIONS[this.riding.stallion.coat]?.word ?? 'the stallion');
      hs.prompt = this.prompt;
    } else if (this.riding.kokpar?.canGrab) {
      this.prompt.icon = 'interact';
      this.prompt.text = 'Grab the goat';
      hs.prompt = this.prompt;
    } else if (this.riding.kokpar?.canShoulder || this.riding.kokpar?.brace) {
      this.holdPrompt.text = this.riding.kokpar.brace ? 'Brace' : 'Shoulder him';
      hs.prompt = this.holdPrompt;
    } else if (this.riding.offer && !this.riding.busy) {
      this.prompt.icon = 'horse';
      this.prompt.text = this.riding.offer.name;
      hs.prompt = this.prompt;
    } else if (player.canRide && !player.mounted && hd < 3.6 && player.alive && !combat.inCombat) {
      this.prompt.icon = 'horse';
      this.prompt.text = lent ? "Mount Marat's mare" : 'Mount ' + (steed.name || 'your horse');
      hs.prompt = this.prompt;
    } else if (player.mounted && !player.bronc && player.alive && !player.swimming && !sporting && Math.abs(steed.speed) < STAND_SPEED && !combat.inCombat) {
      // in the saddle at a stand the prompt offers the getting down (7.16), as it offers the mount beside him
      this.prompt.icon = 'horse';
      this.prompt.text = 'Get down';
      hs.prompt = this.prompt;
    } else if (!player.mounted && player.alive && !combat.inCombat && !sporting && atYurt(logic, player.pos.x, player.pos.z)) {
      // your yurt (order 5.8): the bed, the chest, the rack and the wall
      this.prompt.icon = 'fire';
      this.prompt.text = 'Your yurt';
      hs.prompt = this.prompt;
    } else if (!player.mounted && player.alive && !sporting && yurtToPitch(logic, player.pos.x, player.pos.z)) {
      // chapter 8's last step: the struck yurt is pitched where he stands, from the world as from the bag
      this.prompt.icon = 'fire';
      this.prompt.text = 'Pitch your yurt here';
      hs.prompt = this.prompt;
    } else hs.prompt = null;
    this.yurtPrompt = hs.prompt !== null && this.prompt.text === 'Your yurt';
    this.pitchPrompt = hs.prompt !== null && this.prompt.text === 'Pitch your yurt here';
    const boss = combat.enc.boss;
    hs.boss = boss ? { name: boss.def.name, title: boss.def.title ?? '', frac: boss.hp / boss.maxHp, phase: boss.phase, phases: boss.def.tier === 'boss' ? 3 : 1 } : null;
    // who the fight is with: the nearest enemy that has turned on the rider, or the one "next enemy" picked while it
    // is still in the fight (Tab, RS, a flick of the looking thumb: 7.16); each press takes the next nearer-first
    const near: Array<{ a: (typeof combat.enc.actors)[number]; d: number }> = [];
    for (const a of combat.enc.actors) {
      if (!a.alive || !a.aggro || a.hidden) continue;
      const d = (a.x - player.pos.x) ** 2 + (a.z - player.pos.z) ** 2;
      if (d < 45 * 45) near.push({ a, d });
    }
    near.sort((p, q) => p.d - q.d);
    let at = near.findIndex((n) => n.a === this.focus);
    if (this.nextFoe && near.length) at = ((at < 0 ? 0 : at) + 1) % near.length;
    this.nextFoe = false;
    if (at < 0) this.focus = null;
    else this.focus = near[at].a;
    const foe = at >= 0 ? near[at].a : near.length ? near[0].a : null;
    if (foe) {
      const t = this.foe;
      t.name = foe.def.name;
      t.level = foe.def.level;
      t.frac = foe.hp / foe.maxHp;
      t.title = foe.def.title ?? '';
      hs.target = t;
    } else hs.target = null;

    // slower things: twice a second
    this.hudT -= rawDt;
    if (this.hudT <= 0) {
      this.hudT = 0.5;
      // no horse grazes at a giant's feet: a boss abroad on the steppe keeps the wild herd running from him
      if (boss && boss.room === '' && boss.def.tier === 'boss') this.riding.stampede(boss.x, boss.z, 0.7);
      const melee = logic.equipped('melee');
      const ranged = logic.equipped('ranged');
      hs.canMelee = !!melee;
      hs.meleeIcon = melee?.weaponClass ?? 'sabre';
      hs.rangedIcon = ranged?.weaponClass ?? 'bow';
      let pots = 0;
      for (const e of logic.list()) if (e.item.kind === 'consumable' && e.item.heal) pots += e.count;
      hs.potions = pots;
      const h = world.sky.hour;
      const hh = Math.floor(h) % 24;
      const mm = Math.floor((h % 1) * 6) * 10;
      hs.clock = (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm;
      hs.zone = this.director.place || 'Nalati Grasslands';
      const id = logic.tracked ?? logic.active()[0]?.id;
      const q = id ? logic.data.quests[id] : undefined;
      if (q && id) {
        const m = logic.markerFor(id);
        const mp = m ? this.markerPos(m) : null;
        hs.quest = {
          kind: q.kind === 'main' ? 'Main Quest' : q.kind === 'bounty' ? 'Bounty' : q.kind === 'happening' ? 'Happening' : 'Side Quest',
          title: q.title,
          lines: logic.objectiveLines(id),
          dist: mp ? Math.hypot(mp.x - player.pos.x, mp.z - player.pos.z) : -1,
        };
        this.questGoal = mp;
        this.questMark = mp && waymark(player.pos.x, player.pos.z, mp, world.zone, world);
        this.questRest = 0;
        if (m && mp) this.barrowMark(m, mp);
      } else {
        hs.quest = null;
        this.questGoal = this.questMark = null;
        this.questRest = 0;
      }
      const J = this.job?.job;
      if (J && !J.onward) {
        // the job's own line in the tracker (the words lane owes these words: docs/DECISIONS.md, order 2.3)
        const r = J.result();
        const l = this.jobLines[0];
        l.text = r.state === 'passed' ? 'The flock is in the fold' : 'Bring the flock through the gate of the fold';
        l.have = r.through;
        l.need = J.drive.def.pass;
        l.done = r.state === 'passed';
        this.questGoal = this.questMark = FOLD.gate;
        hs.quest = { kind: 'Work', title: "Marat's flock", lines: this.jobLines, dist: 0 };
      } else if (J && J.drive.state === 'run' && hs.quest) {
        // chapter 1's drive (order 4.2): the count in the corral, and the way on: the fold's gate until most are
        // through it, then the corral's
        const r = J.result();
        const l = this.jobLines[0];
        l.text = 'In the corral';
        l.have = r.through;
        l.need = J.drive.def.pass;
        l.done = false;
        const folded = J.sheep.filter((a) => J.fold.through.has(a.id) || J.drive.gate.through.has(a.id)).length;
        const goal = folded >= J.drive.def.pass ? J.places.gate : J.places.fold;
        this.questGoal = goal;
        this.questMark = waymark(player.pos.x, player.pos.z, goal, world.zone, world);
        hs.quest.lines = this.jobLines;
      }
      // the moves and the drive (Gate 4): the one thing to do now, its count, and the mark on where it is done
      const G = hs.quest && id ? this.moveGuide(id) : null;
      if (G && hs.quest) {
        Object.assign(this.jobLines[0], G.line);
        hs.quest.lines = this.jobLines;
        this.questGoal = G.goal;
        this.questMark = waymark(player.pos.x, player.pos.z, G.goal, world.zone, world);
      }
      hs.questRev++;
    }
    const goal = this.questGoal ?? this.questMark;
    if (hs.quest && goal) hs.quest.dist = Math.hypot(goal.x - player.pos.x, goal.z - player.pos.z) + this.questRest;

    // minimap markers
    const mk = hs.markers;
    mk.length = 0;
    // the way-marker is gone once the eagle is yours: she is the guide (order 6.3); but she cannot follow him under
    // the earth, so in the barrow the mark is shown (Gate 4, boss-guardian)
    if (this.questMark && (showsArrow(this.logic) || player.room)) mk.push({ x: this.questMark.x, z: this.questMark.z, kind: 'quest' });
    if (this.pin.at) mk.push({ x: this.pin.at.x, z: this.pin.at.z, kind: 'pin' });
    if (player.canRide && !player.mounted) mk.push({ x: steed.x, z: steed.z, kind: 'horse' });
    for (const a of combat.enc.actors) if (a.alive && a.aggro && !a.hidden) mk.push({ x: a.x, z: a.z, kind: 'enemy' });
    for (const m of this.eagle.marked) if (m.t < EAGLE.markShow) mk.push({ x: m.x, z: m.z, kind: m.kind === 'enemy' ? 'enemy' : 'poi' });
    this.hud.update(rawDt, hs);
  }

  /** The eagle button: stoop on what the crosshair is on, else send her up, else call her down. */
  private eagleOrder(): void {
    const { eagle, combat, engine, player, audio } = this;
    if (!eagle.unlocked || player.room) return;
    const cam = engine.camera;
    cam.getWorldDirection(_f);
    let target = combat.enc.aimTarget(cam.position.x, cam.position.y, cam.position.z, _f.x, _f.y, _f.z, 70, 0.12, _aimAt);
    if (!target) {
      let best = 45 * 45;
      for (const a of combat.enc.actors) {
        if (!a.alive || a.hidden || a.room || !a.aggro) continue;
        const d = (a.x - player.pos.x) ** 2 + (a.z - player.pos.z) ** 2;
        if (d < best) {
          best = d;
          target = a;
        }
      }
    }
    if (target && eagle.canStrike && eagle.strike(target)) return;
    if (target && !eagle.canStrike) {
      audio.play('ui_error', { vol: 0.5 });
      return;
    }
    if (eagle.perched) {
      // scout where the rider looks
      // once she is yours she goes up for what you are looking for (order 6.3); with nothing sought, where you look
      const h = Math.hypot(_f.x, _f.z) || 1;
      const sought = guides(this.logic) ? this.eagleGuide.cast(this.questGoal ?? this.questMark) : null;
      eagle.cast(sought ?? { x: clamp(player.pos.x + (_f.x / h) * 60, -240, 240), z: clamp(player.pos.z + (_f.z / h) * 60, -240, 240) });
    } else eagle.recall();
  }

  /** Fade to black, move the rider, fade back. */
  private travel(to: Spot): void {
    if (this.fading) return;
    this.fading = true;
    this.fadeEl.style.opacity = '1';
    setTimeout(() => {
      const { player, rig } = this;
      this.endBronc();
      if (player.mounted) player.dismount();
      player.room = to.room ?? '';
      // the mask first: the terrain's safety net would lift a rider placed under it
      player.setUnderground(player.room !== '');
      // every teleport goes through open ground (docs/SAVES.md)
      const at = this.settle(to, player.room);
      // (the lens turned first: the teleport puts it with him, behind him as he will face)
      rig.yaw = to.yaw + Math.PI;
      rig.pitch = -0.1;
      // (a cut however short: the Unstuck button moved him under 2 m in the vault's corner and the lens stayed on the
      // wall, Gate 4 B26; put with him, it turns to the side with room)
      player.teleport(at.x, at.y + 0.1, at.z, to.yaw, true);
      this.unstuck.reset();
      this.fadeEl.style.opacity = '0';
      setTimeout(() => (this.fading = false), 250);
    }, 380);
  }

  /**
   * Every teleport goes through here (docs/SAVES.md): the spot if it is open ground, else the nearest open
   * ground to it (10 m), else the designed home. The feet height is the ground's there.
   */
  private settle(to: { x: number; z: number }, room: string): GroundSpot {
    const g = room ? barrowGround(this.physics, room) : this.surface;
    const o = openAt(g, to.x, to.z);
    if (o.why === 'open') return { x: to.x, y: o.y, z: to.z };
    const n = nearestOpen(g, to.x, to.z, 10);
    if (n) return n;
    const h = room ? SURFACE_OUT : this.homeSpot();
    return nearestOpen(this.surface, h.x, h.z, 10) ?? { x: h.x, y: this.world.ground(h.x, h.z), z: h.z };
  }

  /**
   * What he may notice this frame (order 2.8a): every wolf about, those lying up in the grass too (he hears them
   * before the rider sees them), the corner's wolf while its job is on, and the wild herd on the wind.
   */
  private gatherNotice(): void {
    const T = this.horseSense.things;
    T.length = 0;
    for (const a of this.combat.enc.actors) {
      if (!a.alive || a.room) continue;
      if (a.def.archetype === 'wolf') T.push({ kind: 'wolf', x: a.x, z: a.z, hidden: a.hidden });
      // the Host's riders (order 5.10a): he shies from them until chapter 10's first, and then stands for them
      else if (a.def.archetype === 'ghostRider') T.push({ kind: 'dead', x: a.x, z: a.z });
    }
    const job = this.job?.job;
    if (job && job.wolfState !== 'gone') T.push({ kind: 'wolf', x: job.wolf.x, z: job.wolf.z, hidden: job.wolfState === 'lie' });
    const h = this.riding.herd;
    if (h.n > 1) T.push({ kind: 'herd', x: h.cx, z: h.cz });
  }

  /** A bronc ride the rider is taken off (a rescue, the Unstuck button, a travel) ends quietly, and the stuck watch is back on. */
  private endBronc(): void {
    leaveRide(this.player, this.riding);
  }

  /** The designed respawn on the surface: the camp fire once the rider has arrived, the road in before that. */
  private homeSpot(): { x: number; z: number } {
    return this.logic.completions('mq_arrival') > 0 ? campWake(currentSite(this.logic)) : getPoi('start');
  }

  /** Put a stuck rider down where the unstuck facility says, on foot, his horse beside him. */
  private rescue(r: Rescue): void {
    const { player, steed, rig } = this;
    this.endBronc();
    if (player.mounted) player.dismount();
    // a fall into the chasm says so, and where it put him back (Gate 4: the barrow's falls woke him with no word)
    const below = player.room;
    if (below && r.kind === 'fell') this.hud.banner('You fell', 'Into the dark of ' + roomName(below), r.room ? 'Back where you last stood firm.' : 'You wake outside the barrow\'s door.', false);
    player.room = r.room;
    player.setUnderground(r.room !== '');
    rig.yaw = player.yaw + Math.PI;
    // (a cut however short the move: the Unstuck button moved him under 2 m and left the lens in the bank, Gate 4)
    player.teleport(r.x, r.y + 0.1, r.z, player.yaw, true);
    this.unstuck.reset();
    if (r.room === '') {
      const sp = rideSpot(this.surface, r.x + Math.cos(player.yaw) * 2.4, r.z - Math.sin(player.yaw) * 2.4) ?? r;
      steed.x = sp.x;
      steed.z = sp.z;
      steed.y = this.world.ground(sp.x, sp.z);
      steed.speed = 0;
    }
    this.engine.fx.flash.setRGB(0.5, 0.5, 0.5);
    if (r.kind !== 'button' && r.kind !== 'home' && !(below && r.kind === 'fell')) this.hud.banner('Freed', 'Back on open ground', '', false);
  }

  /** The pause panel's Unstuck button. */
  private unstuckPress(): void {
    const { player } = this;
    if (!player.alive || this.fading) return;
    const r = this.unstuck.button({ x: player.pos.x, y: player.pos.y, z: player.pos.z, room: player.room });
    this.menus.close();
    if (r.kind === 'home') this.hud.banner('Unstuck', r.room === '' && player.room !== '' ? 'Outside the barrow' : 'Back at the fire', 'Pressed twice: home.', false);
    this.travel({ x: r.x, y: r.y, z: r.z, yaw: player.yaw, room: r.room === '' ? null : r.room });
  }

  /** A gate's man turns you back, in his own words (order 8.9b); the edge's word waits its turn after him. */
  private gateSays(r: GateRider): void {
    this.edgeT = 25;
    this.hud.banner(`${r.man.name}, ${r.man.who}`, 'Turn back', r.man.line);
  }

  /** Write where the rider stands (and the eagle, and what the director remembers) into the save's blobs. */
  private notePlace(): void {
    const { player, logic } = this;
    if (!player.alive || this.fading) return;
    // never wake inside the barrow: outside its door instead
    const deep = player.room !== '';
    // never a spot that is not open ground: up on a boulder, wedged or in deep water, the last safe spot is kept
    const safe = this.unstuck.lastSafe?.room === '' ? this.unstuck.lastSafe : null;
    // a spot he is pushing against and going nowhere from (a trap no test sees) is never written
    const at = deep ? SURFACE_OUT : placeToSave(this.surface, this.unstuck.suspect ? { x: Number.NaN, y: 0, z: Number.NaN } : player.pos, safe, this.homeSpot());
    // in the saddle on his own horse (not a race's, a bronc's or a lent mare), the load wakes him there (Gate 4)
    const mounted = !deep && player.mounted && !player.bronc && !this.riding.busy && !this.lentMare();
    logic.setBlob('where', { x: at.x, z: at.z, yaw: deep ? SURFACE_OUT.yaw : player.yaw, hour: this.world.sky.hour, hp: player.hp, land: this.landHere(at.x, at.z), mounted });
    logic.setBlob('eagle', this.eagle.save());
    logic.setBlob('director', this.director.save());
  }

  /** The bodies photo mode's lens keeps out of (order 4.7b): the rider, his horse and every foe, as balls. */
  private photoBodies(): Ball[] {
    const out: Ball[] = [];
    const p = this.player.pos;
    out.push({ x: p.x, y: p.y + 0.9, z: p.z, r: 0.6 }, { x: p.x, y: p.y + 1.6, z: p.z, r: 0.45 });
    const s = this.steed;
    // (his head is at one end or the other as his yaw is read: both ends are kept)
    if (this.player.canRide) {
      const fx = Math.sin(s.yaw), fz = Math.cos(s.yaw);
      for (const [f, up, r] of [[-1.9, 2.0, 0.6], [-1.5, 1.8, 0.75], [-0.9, 1.35, 0.85], [0, 1.3, 0.9], [0.9, 1.35, 0.85], [1.5, 1.8, 0.75], [1.9, 2.0, 0.6]] as const) out.push({ x: s.x + fx * f, y: s.y + up, z: s.z + fz * f, r });
    }
    for (const a of this.combat.enc.actors) {
      if (!a.alive) continue;
      const k = a.def.scale || 1;
      out.push({ x: a.x, y: a.y + 0.8 * k, z: a.z, r: 1.3 * k }, { x: a.x, y: a.y + 1.7 * k, z: a.z, r: 0.7 * k });
    }
    return out;
  }

  /** Sit by the fire until the sky reaches `phase`. */
  private restUntil(phase: TimePhase): void {
    if (this.fading) return;
    this.fading = true;
    this.fadeEl.style.opacity = '1';
    setTimeout(() => {
      this.world.sky.hour = phase === 'dawn' ? 5.05 : phase === 'day' ? 8 : phase === 'dusk' ? 19.05 : 21.2;
      this.player.hp = this.player.maxHp;
      this.player.stamina = this.player.maxStamina;
      this.logic.save();
      this.fadeEl.style.opacity = '0';
      this.hud.banner('You rest by the fire', phase === 'dawn' ? 'Dawn' : phase === 'day' ? 'Morning' : phase === 'dusk' ? 'Dusk' : 'Night', '');
      setTimeout(() => (this.fading = false), 250);
    }, 600);
  }

  /** The valley as it is this frame, for the chat (chat.ts): the clock, the herd, the storm, the call, the last race. */
  private chatNow(): ChatWorld {
    const w = (this.chatWorld ??= {
      hour: 0, day: 0, phase: 'day', player: { x: 0, z: 0 }, herd: null, storm: this.weather.cell, call: null,
      kept: (key) => this.logic.kept(key), race: null,
      nearWater: (x, z) => braidDist(x, z) < 30 || streamDist(x, z) < 12,
      lambs: () => this.director.pickups.filter((p) => p.kind === 'lamb' && p.shown),
    });
    const sky = this.world.sky;
    w.hour = sky.hour;
    w.day = this.logic.day;
    w.phase = sky.phase;
    w.player.x = this.player.pos.x;
    w.player.z = this.player.pos.z;
    const herd = this.riding.herd;
    w.herd = herd.n > 0 ? { x: herd.cx, z: herd.cz } : null;
    w.storm = this.weather.cell;
    const sign = this.calls.sign;
    const at = sign ? signWhere(sign, this.calls.on) : null;
    w.call = sign && at ? { id: sign.id, x: at.x, z: at.z } : null;
    w.race = this.lastRace;
    return w;
  }

  /**
   * The player makes a gesture (order 5.1), and the rider it is to answers. A greeting with no rider named, beside
   * the horse's neck on foot or up at a stand, is a pat (order 2.8a).
   */
  private makeGesture(kind: GestureKind): void {
    const player = this.player, steed = this.steed;
    if (kind === 'greet' && !this.gestureTo) {
      const nx = steed.x + Math.sin(steed.yaw) * 0.9, nz = steed.z + Math.cos(steed.yaw) * 0.9;
      const near = player.canRide && !player.bronc && (player.mounted ? Math.abs(steed.speed) < STAND_SPEED : Math.hypot(player.pos.x - nx, player.pos.z - nz) < 2.4);
      if (near && !this.riders.gesture(kind, player.pos.x, player.pos.z, player.yaw, undefined, true)) {
        player.gesture('pat', 1.6);
        this.horseSense.mind.pat(player.pos.x, player.pos.z);
        return;
      }
    }
    const [clip, dur] = GESTURE_CLIP[kind];
    player.gesture(clip, dur);
    // the rider who answers is heard as well as read (valley-sound.ts GESTURE_VOICE)
    const who = this.riders.gesture(kind, player.pos.x, player.pos.z, player.yaw, this.gestureTo);
    if (who) voiceAnswer(this.audio, kind, who.x, this.world.ground(who.x, who.z), who.z);
  }

  /** the weapon wheel: what is on it, which is lit, how long it has been lit (-1: put away), a slice tapped */
  private wheelList: Array<{ id: string; slot: 'melee' | 'ranged'; icon: string; name: string; cur: boolean }> = [];
  private wheelLit = 0;
  private wheelT = -1;
  private wheelTapped = -1;
  /**
   * The look moved while the wheel is open (the mouse under its lock, the pad's right stick), kept as a stick inside
   * WHEEL_AIM of its middle: past half of it the slice that way is lit, and the ring stops going round (Gate 4, Codex
   * B12: in the barrow, the bow up and the mouse locked, moving the pointer over the icons lit nothing). x right, y down.
   */
  private readonly wheelAim = { x: 0, y: 0, on: false };

  /** every weapon the rider carries, blades first, the one in hand marked */
  private weapons(): typeof this.wheelList {
    const L = this.logic, hand = this.player.hand;
    const inHand = hand === 'ranged' ? L.equipped('ranged')?.id : L.equipped('melee')?.id;
    const out: typeof this.wheelList = [];
    for (const slot of ['melee', 'ranged'] as const) {
      const worn = L.equipped(slot);
      const ids = new Set<string>();
      if (worn) ids.add(worn.id);
      for (const e of L.list()) if (e.item.slot === slot && (e.item.level ?? 0) <= L.level) ids.add(e.item.id);
      for (const id of ids) {
        const it = L.data.items[id];
        if (it) out.push({ id, slot, icon: itemIcon(it), name: it.name, cur: id === inHand });
      }
    }
    return out;
  }

  private updateWheel(rawDt: number, held: boolean): void {
    const input = this.input, player = this.player;
    if (this.wheelT < 0) {
      if (held || !player.alive || !input.hit('swap')) return;
      // the hold of the badge or Q: the wheel, not V1's swap
      input.pressed.delete('swap');
      this.wheelList = this.weapons();
      if (this.wheelList.length < 2) {
        // one weapon: nothing to choose; the hold draws or puts up the bow as before
        input.pressed.add('swap');
        return;
      }
      const cur = this.wheelList.findIndex((w) => w.cur);
      this.wheelLit = (cur + 1) % this.wheelList.length;
      this.wheelT = 0;
      this.wheelTapped = -1;
      Object.assign(this.wheelAim, { x: 0, y: 0, on: false });
      this.hud.onWheel = (i) => (this.wheelTapped = i);
      this.hud.onWheelAim = (i) => {
        this.wheelLit = i;
        this.wheelAim.on = true;
      };
      this.hud.wheel(this.wheelList, this.wheelLit);
      return;
    }
    input.pressed.delete('swap');
    this.wheelT += rawDt;
    // the look aims the wheel and does not turn the picture while it is open
    const aim = this.wheelAim;
    aim.x += input.lookX;
    aim.y -= input.lookY * (input.settings.invertY ? -1 : 1);
    input.lookX = input.lookY = 0;
    const al = Math.hypot(aim.x, aim.y);
    if (al > WHEEL_AIM) {
      aim.x *= WHEEL_AIM / al;
      aim.y *= WHEEL_AIM / al;
    }
    if (al > WHEEL_AIM * 0.5) {
      // slice i stands at (i / n) of a turn from the top, clockwise (quiet.ts wheel)
      const n = this.wheelList.length;
      const turn = (Math.atan2(aim.y, aim.x) + Math.PI / 2) / (Math.PI * 2);
      this.wheelLit = ((Math.round(turn * n) % n) + n) % n;
      aim.on = true;
    }
    // the lit one goes round while it is held, a turn of the ring in under a breath at five weapons
    if (this.wheelTapped < 0 && !aim.on && this.wheelT > WHEEL_STEP_S) {
      this.wheelT = 0;
      this.wheelLit = (this.wheelLit + 1) % this.wheelList.length;
    }
    if (this.wheelTapped >= 0) this.wheelLit = this.wheelTapped;
    this.hud.wheel(this.wheelList, this.wheelLit);
    if (input.holding() && this.wheelTapped < 0 && player.alive) return;
    // let go (or a slice tapped): the lit one is taken, and brought to hand
    const w = this.wheelList[this.wheelLit];
    this.wheelT = -1;
    this.hud.wheel(null, 0);
    if (!w || !player.alive) return;
    if (this.logic.equipped(w.slot)?.id !== w.id) this.logic.equip(w.id);
    if ((w.slot === 'ranged') !== (player.hand === 'ranged')) input.pressed.add('swap');
    this.audio.play('ui_equip');
  }

  /** The horse as the sheet shows him (order 4.7): his name, his wind, each gait's top speed with his tack, how he is. */
  private horseSheet(): HorseSheet {
    const s = this.steed, mind = this.horseSense.mind;
    const mood = this.player.mounted ? 'Under saddle' : ({ stand: 'Calm', graze: 'Grazing', drink: 'Drinking', 'go-drink': 'Going to water', come: 'Coming to you', shy: 'Afraid', bolt: 'Afraid', patted: 'Content' } as Record<string, string>)[mind.act] ?? 'Calm';
    return { name: s.name, wind: s.stamina, maxWind: s.maxStamina, mood: mind.heedKind && mood === 'Calm' ? 'Wary' : mood, gaits: [['Walk', GAITS.walk * s.speedMul], ['Trot', GAITS.trot * s.speedMul], ['Canter', GAITS.canter * s.speedMul], ['Gallop', GAITS.gallop * s.speedMul]] };
  }

  private applyUse(eff: { heal: number }): void {
    const { player } = this;
    if (eff.heal > 0) {
      player.hp = Math.min(player.maxHp, player.hp + eff.heal * player.maxHp);
      this.combat.floaters.number('+' + Math.round(eff.heal * player.maxHp), player.pos.x, player.pos.y + 2, player.pos.z, 'heal');
    }
    this.audio.play('flask_drink');
    this.hudT = 0;
  }

  /** Drink the best thing in the bag. */
  private drink(): void {
    const { logic, player } = this;
    if (!player.alive || player.hp >= player.maxHp) return;
    // the flask pours the best thing in the bag that heals (order 5.12a, mending.ts)
    const best = flaskPick(logic.list());
    if (!best) return;
    const eff = logic.use(best);
    if (!eff) return;
    player.hp = Math.min(player.maxHp, player.hp + eff.heal * player.maxHp);
    this.audio.play('flask_drink');
    this.combat.floaters.number('+' + Math.round(eff.heal * player.maxHp), player.pos.x, player.pos.y + 2, player.pos.z, 'heal');
    for (let i = 0; i < 14; i++) this.combat.fx.particles.emit(5, player.pos.x + (Math.random() - 0.5), player.pos.y + Math.random() * 1.6, player.pos.z + (Math.random() - 0.5), 0, 1.2 + Math.random(), 0, 0.8, 0.09, 0, 0.4, 1.3, 0.5, -0.4, 0.6, Math.random() * 0.2);
    this.hudT = 0;
  }

  private stepSound(mounted: boolean): SfxId {
    const p = this.player.pos;
    const s = this.world.surface(p.x, p.z);
    // a foot on each ground (opening-sound.ts)
    return footSound(footGround({ deck: this.world.props.deckAt(p.x, p.z) !== undefined, wade: this.world.wade(p.x, p.z), snow: s.snow, gravel: s.gravel, rock: s.rock, road: s.road }), mounted);
  }

  /** The ground under a place as a hoof hears it: the bridge's boards, the ford's water, gravel, rock, road, grass. */
  groundAt(x: number, z: number): HoofGround {
    const w = this.world;
    const s = w.surface(x, z);
    return groundOf({ deck: w.props.deckAt(x, z) !== undefined, wade: w.wade(x, z), gravel: s.gravel, rock: s.rock, road: s.road });
  }

  /** Sound a warning and put its seen twin on screen, in the same frame (P8). */
  warn(kind: TwinKind, id: SfxId, x: number, y: number, z: number, vol = 1): void {
    warn(this.audio, this.twins, kind, id, x, y, z, { vol });
  }

  private wireAudio(): void {
    const p = this.player;
    const a = this.audio;
    // what the story tells the player is heard: a quest begun, a step, a quest done, a reward (opening-sound.ts)
    this.story = new StorySound(this.bus, a);
    // each hoof is heard on the step the gait model puts it down, at that foot, on the ground under it (order 2.11)
    this.hoofbeats = new Hoofbeats(a, (x, z) => this.groundAt(x, z));
    this.steed.onFootfall = (e) => this.hoofbeats.footfall(e, this.steed.stride.lead, this.steed.stride.dir);
    p.onStep = (mounted, strength) => {
      // the pitch's draw is kept when mounted, so the seeded stream (?media, replays, the swarm) is V1's
      const pitch = 0.94 + Math.random() * 0.12;
      if (mounted) {
        if (strength > 0.9) this.rig.shake(0.035);
        return;
      }
      // a footstep where the walker is
      const at = p.pos;
      a.play(this.stepSound(false), { x: at.x, y: at.y, z: at.z, vol: 0.5 + strength * 0.5, pitch });
    };
    p.onJump = () => a.play('jump', { vol: 0.7 });
    // the burst: the lens opens with the surge
    p.onBurst = () => this.rig.punchFov(4);
    p.groundAt = (x, z) => this.world.zone.heightAt(x, z);
    // (and what he stands on, a deck too: a bridge's side is a brink to him)
    p.topAt = (x, z) => this.world.ground(x, z);
    // (arcade: he leans onto the way drawn him to the step's place, the waymark, when the rider's line is near it;
    // in a race, the Lotus Ride or a courier ride the way is the next gate, not the tracked quest's mark, which
    // stays on the giver or the start while it runs)
    p.wayAt = () => {
      const rc = this.riding.race;
      return rc && rc.state === 'run' ? rc.next : this.questMark;
    };
    // (and in chapter 8's Captain step the Circle of the Watchers is for a man on foot: stones.ts)
    p.noSwimAt = (x, z) => (this.horseSense.mind.ground.noSwim?.(x, z) ?? false) || circleShut(this.logic, x, z, p.pos.x, p.pos.z);
    p.onBrink = () => a.play('horse_rear', { vol: 0.8 });
    p.onBalk = () => {
      // not in a fight (a horse shouldering a foe is not a horse refusing ground), and not nose to nose with someone
      // the rider has ridden up to speak to: a rider was told so twenty times in half an hour
      // (a rise too steep to stand on is ground, though: he says so in a fight too, Gate 4 act3-saddle)
      // (and a brink is ground: in boss-karabas, at the bank by the river (200, -36), Tulpar stood at a drop of seven
      // metres through Burst after Burst with the fight on, and nothing said why, Gate 4 Codex B25)
      if (this.combat.inCombat && !p.refusedRise && !p.heldAtBrink) return false;
      for (const n of this.people.list) if (n.shown && Math.hypot(n.x - p.pos.x, n.z - p.pos.z) < 4.5) return false;
      a.play('horse_rear', { vol: 0.8 });
      const who = this.steed.name || 'Your horse';
      const text = p.refusedRise ? `${who} will not take a rise this steep. Ride across it, or round.`
        : p.heldAtBrink ? `${who} will not go over a drop. Ride along it, or down on foot.` : `${who} balks. No way through in the saddle.`;
      this.bus.emit('toast', { text, tone: 'info' });
      return true;
    };
    p.onLand = (v) => {
      a.play(v > 11 ? 'land_heavy' : 'land', { vol: clamp(v / 12, 0.4, 1) });
      this.rig.shake(clamp(v / 40, 0.05, 0.4));
    };
    // a fall of more than three metres on foot: a roll and its cost in health; more than eight wakes him at the fire
    // (the fall is the game's own: the grey, and the banner, "You wake by the fire") (V2-BUILD 7.17)
    p.onFall = (drop, cost, wake) => {
      a.play('land_heavy', { vol: 1 });
      this.rig.shake(wake ? 0.6 : clamp(0.2 + drop / 30, 0.2, 0.5));
      this.engine.fx.flash.setRGB(0.55, 0.06, 0.04);
      if (cost > 0 && !wake) this.combat.floaters.number(String(cost), p.pos.x, p.pos.y + 1.8, p.pos.z, 'hurt');
      if (wake) this.combat.onPlayerDeath?.();
    };
    // a swimming horse is heard at each stroke as the ford's water is (order 2.11's call)
    // (its pitch from where it is, not a draw: the seeded stream of ?media, the replays and the swarm is left as it was)
    this.steed.onStroke = (x, y, z) => a.play('hoof_water', { x, y, z, vol: 0.55, pitch: 0.82 + 0.08 * Math.abs(Math.sin(x * 12.9898 + z * 78.233)) });
    p.onDodge = () => a.play('dodge');
    p.onSwing = (cls, heavy) => a.play(swingSound(cls, heavy), { pitch: 0.95 + Math.random() * 0.1 });
    p.onDrawStart = () => a.play('bow_draw');
    // Combat hooked the arrow itself onto onShoot when it was built: keep it, and loose the arrow
    // before the kick (the kick first would lift every shot off the crosshair)
    const loose = p.onShoot;
    p.onShoot = (cls, power) => {
      loose?.(cls, power);
      if (cls === 'bow') this.view.shot();
      a.play(cls === 'bow' ? 'bow_release' : 'javelin_throw', { vol: 0.6 + power * 0.4 });
      this.rig.kick(0.012 + power * 0.02);
      this.rig.shake(0.08 + power * 0.1);
    };
    p.onMount = (on) => {
      // (a swing onto a stallion being broken is not his own horse's mount)
      if (!p.bronc) this.bus.emit('player:mount', { mounted: on, run: on ? p.mountedOnRun : 0 });
      a.play(on ? 'tack_jingle' : 'land', { vol: 0.8 });
      if (on) a.play('snort', { x: this.steed.x, z: this.steed.z, vol: 0.7 });
      // thrown (QA: not left standing nose to the grass over him): his fall frightens the horse, who shies from it
      // and runs a way off (horse-mind's shy and bolt), then stands, for the whistle or the walk to him
      else if (p.wasThrown) this.horseSense.sound(p.pos.x, p.pos.z, 30, true);
    };
    p.onSwap = () => a.play('cloth', { vol: 0.8 });
  }

  start(): void {
    this.last = performance.now();
    const loop = (now: number): void => {
      frameLog.push(Math.max(0, now - this.last));
      // a frame's stamp is when the browser began it, and the first after a long load can be older than the clock read
      // in start(): a step back in time, which threw the rider 20 m up at the ford before the title had lifted
      const dt = Math.min(0.05, Math.max(0, now - this.last) / 1000);
      this.last = now;
      if (this.paused) this.engine.render(0);
      else this.frame(dt);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  frame(rawDt: number): void {
    const { engine, world, input, rig, player, steed, physics, audio, combat } = this;
    let dt = rawDt;
    if (combat.hitStop > 0) {
      this.hitStop = Math.max(this.hitStop, combat.hitStop);
      combat.hitStop = 0;
    }
    if (this.hitStop > 0) {
      this.hitStop -= rawDt;
      dt = rawDt * 0.04;
    } else if (combat.slowMo > 0) dt = rawDt * 0.32;
    this.time += dt;
    input.update();

    // ---- menus: keys open them; a panel pauses the world, a conversation only holds the rider still
    const menus = this.menus;
    const director = this.director;
    // a key that closed a talk card since the last frame (Escape, E) did that and no more: it opens no pause and puts
    // no rider down (Gate 4 B12: Escape opened the pause over a card; E from the saddle at a talk got him down)
    const talkShut = this.talkOpen && !director.dialogue;
    this.talkOpen = !!director.dialogue;
    if (talkShut || director.dialogue) input.pressed.delete('interact');
    if (talkShut) input.pressed.delete('pause');
    // (an Escape that took the mouse away has opened the pause already, in onLockLost: the same key does not shut it)
    if (input.hit('pause') && performance.now() >= menus.quietEscUntil) menus.open ? menus.close() : menus.toggle('pause');
    if (input.hit('bag')) menus.toggle('bag');
    if (input.hit('quests')) menus.toggle('quests');
    if (input.hit('map')) menus.toggle('map');
    if (input.hit('sheet')) menus.toggle('sheet');
    // a verb's first use writes its lesson in the journal (order 4.7)
    for (const l of LESSONS) if (!this.logic.hasFlag('verb:' + l.id) && l.btns.some((b) => input.hit(b))) this.logic.setFlag('verb:' + l.id);
    // the one button on a pad (View): the map, then the bag, then the song, then shut (V2-BUILD 7.16)
    if (input.hit('menu')) {
      const next = ({ '': 'map', map: 'bag', bag: 'quests' } as Record<string, 'map' | 'bag' | 'quests'>)[menus.open];
      if (next) menus.toggle(next);
      else menus.close();
    }
    const held = menus.blocking || this.fading;
    // a panel or the title shut, the mouse is taken back for the lens (input.relock)
    const shut = held || this.front.open !== '';
    if (this.shutLast && !shut) input.relock();
    this.shutLast = shut;
    if (held && !input.blocked && document.pointerLockElement) {
      input.scriptUnlock = true;
      document.exitPointerLock();
    }
    input.blocked = held || this.frozen || this.front.open !== '';
    // your yurt's panel stands in its room: the lens goes inside while it is open (the sheet docked right on a wide screen)
    this.yurtInside.update(menus.open === 'yurt' ? homeYurt(this.logic).at : null, rawDt, engine.camera, world.sky.hour, innerWidth >= 900 ? Math.min(0.5, 560 / innerWidth) : 0);
    if (menus.open && menus.open !== 'shop' && menus.open !== 'board' && menus.open !== 'name') {
      if (menus.open === 'photo') {
        this.photo.update(rawDt, engine.camera, physics, (x, z) => world.ground(x, z), this.photoBodies());
        // the world held still, but its sky at the hour chosen and its near things drawn round the lens
        world.update(0, engine.camera, engine);
      }
      menus.update(rawDt);
      this.fillHud(rawDt);
      engine.render(0);
      input.endFrame();
      return;
    }
    // use what is in front of you; the horse answers the whistle button when it is beside you
    const riding = this.riding;
    if (!held && input.hit('interact') && director.prompt && player.alive && riding.race === null && riding.kokpar === null) {
      director.interact();
      input.pressed.delete('interact');
    } else if (!held && input.hit('interact') && this.yurtPrompt && player.alive) {
      menus.show('yurt');
      input.pressed.delete('interact');
    } else if (!held && input.hit('interact') && this.pitchPrompt && player.alive) {
      const r = this.pitchHere();
      if ('at' in r && pitchYurt(this.logic, r.at)) {
        this.logic.save();
        this.audio.play('ui_equip');
      } else {
        this.audio.play('ui_error');
        this.bus.emit('toast', { text: 'why' in r ? r.why : 'Not here', tone: 'info' });
      }
      input.pressed.delete('interact');
    } else if (!held && input.hit('interact') && player.alive && this.mares.actHere({ x: player.pos.x, z: player.pos.z, speed: 0, mounted: player.mounted })) {
      // the stolen mares (order 3.6): cut a tied mare loose, search Karabas's tent
      this.maresAct = true;
      input.pressed.delete('interact');
    } else if (!held && input.hit('interact') && player.alive && this.endgame.actHere({ x: player.pos.x, z: player.pos.z, speed: 0, mounted: player.mounted })) {
      // the gold's chapters (stage 8): the parley at the red camp
      this.endgame.press();
      input.pressed.delete('interact');
    } else if (!held && player.alive && (input.hit('interact') || input.hit('attack')) && (riding.canLeap || riding.kokpar?.canGrab || (riding.offer && !riding.busy && input.hit('interact')))) {
      if (riding.interact()) {
        input.pressed.delete('interact');
        input.pressed.delete('attack');
      }
    }
    // at kokpar with the goat in reach the interact press is a pull: it never puts the rider down (the ease held at a stand still does)
    if (riding.saddleBound) input.pressed.delete('interact');
    // on foot beside the horse the whistle swings you up, as V1's horse button did. In the saddle it is a whistle
    // (V2-BUILD 7.16): getting down is the ease held at a stand, the prompt, or E
    // coming to the whistle he can be taken as he passes (order 4.4): the reach is longer while he runs to you
    // (arcade, V2-FINISH 6: 4.5 m at a stand, 6.5 as he comes; it was 3.2 and 5)
    player.mountReach = player.canRide && !player.mounted && this.horseSense.mind.coming && Math.abs(steed.speed) > 2 ? MOUNT_REACH.coming : MOUNT_REACH.stand;
    if (!held && input.hit('whistle') && player.canRide && !player.mounted && Math.hypot(steed.x - player.pos.x, steed.z - player.pos.z) < player.mountReach + 0.4) {
      input.pressed.delete('whistle');
      input.pressed.add('interact');
    }
    if (!held && input.hit('whistle') && player.mounted && player.alive) {
      audio.play('whistle');
      this.whistled = this.time;
    }
    // the badge held (Q, Y): the weapon wheel (order 4.7). Open while the hold lasts, the lit one taken as it ends
    this.updateWheel(rawDt, held);
    // the badge's tap (Q, Y): the weapon's other move onto the arc; with one move, blade for bow as V1's Q did
    if (!held && input.hit('stance') && player.alive) {
      if (this.skills.slots()[1]) this.stance = 1 - this.stance;
      else input.pressed.add('swap');
    }
    if (!held && input.hit('target')) this.nextFoe = true;
    // a gesture (V2-BUILD 7.16; order 5.1): tapped, a greeting; held, the four go round and the one lit is made
    if (!held && input.hit('gesture') && player.canAct) this.gestureT = 0;
    if (this.gestureT >= 0) {
      if (!held && input.held('gesture')) {
        this.gestureT += rawDt;
        if (this.gestureT > HOLD_S) this.riders.holding(rawDt);
      } else {
        const long = this.gestureT > HOLD_S, kind = this.riders.letGo();
        this.gestureT = -1;
        if (player.canAct) this.makeGesture(long ? kind : 'greet');
        this.gestureTo = undefined;
      }
    }

    // ---- the turning day
    const phase = world.sky.phase;
    if (phase !== this.phase) {
      this.phase = phase;
      this.bus.emit('time:phase', { phase });
      if (phase === 'dusk') audio.stinger('dusk');
      else if (phase === 'dawn') audio.stinger('dawn');
    }

    // ---- his mind (order 2.8a, horse-mind.ts): loose he stands, grazes, drinks and comes when whistled, from where he
    // is by a way a horse takes (never put down behind the camera); ridden or loose he notices and shies
    if (player.canRide && !player.bronc) {
      if (!player.mounted && input.hit('whistle') && player.alive && player.room) {
        this.bus.emit('toast', { text: `${this.steed.name || 'Your horse'} cannot hear you under the mound. He waits by the door.`, tone: 'info' });
      } else if (!player.mounted && input.hit('whistle') && player.alive) {
        player.gesture('whistle', 0.9);
        audio.play('whistle');
        this.whistled = this.time;
        this.horseSense.call(steed, player.pos.x, player.pos.z);
      }
      this.gatherNotice();
      this.horseSense.update(dt, steed, player.mounted, player.pos.x, player.pos.z);
      const m = this.horseSense.mind;
      if (m.neigh) {
        audio.play('whinny_far', { x: steed.x, y: steed.y + 1.6, z: steed.z });
        m.neigh = false;
      }
      if (m.snort) audio.play('snort', { x: steed.x, y: steed.y + 1.5, z: steed.z, vol: 0.7 });
    }

    // breaking a horse, racing, at kokpar: the rider cannot answer a blow, so nobody starts a fight with him
    combat.away = this.riding.busy;
    // under a talk card or the title no fight starts and no blow lands (Gate 4: Qaisar's first blows came under a card)
    combat.carded = !!director.dialogue || this.front.open !== '';
    combat.update(dt, this.time, phase);
    physics.step(dt);

    // ---- the wild stallion wears the horse's body until he is yours
    const tame = riding.phase;
    // (chapter 1's first beat: Marat's mare stands saddled at his side, opening.ts, and is no wild horse)
    if ((!player.canRide || player.bronc) && !this.opening.holdsMare) {
      const st = riding.stallion;
      const show = (tame === 'approach' || tame === 'riding' || tame === 'thrown') && st.visible;
      steed.wild = true;
      steed.visible = show;
      if (show) {
        steed.x = st.x;
        steed.z = st.z;
        steed.y = world.ground(st.x, st.z);
        steed.yaw = st.yaw;
        steed.speed = st.speed;
        // the nearest of the three wears the near body, in his own coat; his head is on you while he looks back
        this.coatSteed(st.coat);
        const at = this.stallionLook;
        at.x = player.pos.x;
        at.y = player.pos.y + 1.6;
        at.z = player.pos.z;
        steed.body.attend = st.looking && !player.bronc ? at : null;
      }
    }
    // green at water and the steep path until chapter 5's first (order 6.2, firsts.ts)
    player.green = learned(this.logic, 'water') ? null : GREEN;
    // his firsts that change his mind (order 5.10a): the dead (chapter 10), thunder (12), you over the herd (14)
    const ml = this.horseSense.mind.learned;
    ml.dead = learned(this.logic, 'dead');
    ml.thunder = learned(this.logic, 'thunder');
    ml.herd = learned(this.logic, 'herd');
    // shy of the dark until chapter 7's first: on the chase after the mares he learns to run at night (order 6.5)
    player.nightShy = phase === 'night' && !learned(this.logic, 'night');
    if (!this.frozen) this.puzzles.input(input);
    player.update(dt, input, rig);
    // the fight's bodies make way for him where he has moved to, and for his horse standing or coming (clip QA B)
    const es = combat.enc.steed;
    es.on = !player.mounted && steed.visible && player.canRide;
    es.x = steed.x;
    es.z = steed.z;
    es.yaw = steed.yaw;
    combat.enc.makeWay(player.pos.x, player.pos.z, player.mounted ? steed.yaw : player.yaw);
    this.climbing.update(dt, rig);
    this.puzzles.update(dt);
    // ---- never stuck: buried, wedged, in a crease, out of or under the world (docs/SAVES.md); deep water is swum (7.17)
    // (on the wall he hangs still and off the ground: that is the climb, not a trap)
    if (player.alive && !player.frozen && !player.bronc && !player.climbing && !this.frozen && !this.fading && !director.dialogue && this.front.open === '' && dt > 0) {
      const b = player.body;
      const r = this.unstuck.update(dt, {
        x: player.pos.x, y: player.pos.y, z: player.pos.z, vx: player.vel.x, vy: player.vel.y, vz: player.vel.z,
        grounded: b.grounded, normalY: b.groundNormal.y, push: input.blocked ? 0 : Math.min(1, Math.hypot(input.moveX, input.moveY)),
        room: player.room, collides: b.collides,
        // the stick in world space, as the player turns it (camera forward (-sin, -cos), right (cos, -sin))
        pushX: input.blocked ? 0 : -Math.sin(rig.moveYaw) * input.moveY + Math.cos(rig.moveYaw) * input.moveX,
        pushZ: input.blocked ? 0 : -Math.cos(rig.moveYaw) * input.moveY - Math.sin(rig.moveYaw) * input.moveX,
        jump: player.jumped, mounted: player.mounted, swimming: player.swimming,
      });
      if (r) this.rescue(r);
    }
    const kcap = riding.kokpar ? riding.kokpar.speedCap : 99;
    if (player.mounted && steed.speed > kcap) steed.speed = Math.max(kcap, steed.speed - dt * 14);
    // the reins: both hands when unarmed, the left alone when the right holds a weapon (animator.ts, riding)
    this.reinHands.both = player.anim.s.stance === 'none';
    steed.heldBy = player.mounted ? this.reinHands : null;
    this.hoofbeats.tick(dt);
    this.hoofbeats.ridden = player.mounted;
    steed.update(dt);
    const rd = this.rider;
    rd.x = player.pos.x;
    rd.y = player.pos.y;
    rd.z = player.pos.z;
    rd.yaw = player.yaw;
    rd.vx = player.vel.x;
    rd.vz = player.vel.z;
    rd.speed = player.speed;
    rd.mounted = player.mounted && !player.bronc;
    rd.alive = player.alive;
    rd.concealed = player.inTallGrass && player.crouching;
    this.rin.lean = input.moveX;
    this.holdLatch = this.riding.kokpar && input.hit('block') ? 0.6 : Math.max(0, this.holdLatch - dt);
    this.rin.hold = input.held('block') || input.held('dodge') || input.held('aim') || this.holdLatch > 0;
    this.rin.pull = input.held('attack') || input.held('interact') ? 1 : 0;
    // ---- the sky: weather drifts, the eagle flies, animals graze and bolt
    const sr = combat.enc.player;
    if (!held && input.hit('eagle') && player.alive) this.eagleOrder();
    // the stance he stands in (order 3.4, V2-BUILD 7.5): the weapon's skill slot he has chosen, its strikes and guard
    combat.guards.stance = stanceFor(this.skills.slots()[this.stance]?.id);
    // weapon skills
    if (!held && player.alive) {
      // the weapon's move is the stance's on the arc (7.16); 1, RB and the arc's place press it
      if (!this.skills.slots()[this.stance]) this.stance = 0;
      if (input.hit('move')) this.skills.use(this.stance);
      if (input.hit('skill1')) this.skills.use(0);
      if (input.hit('skill2')) this.skills.use(1);
      if (input.hit('skill3')) this.skills.use(2);
    }
    this.skills.update(dt);
    this.weather.update(dt, sr);
    // the one wind: the shaders get the very numbers the processor evaluates with
    {
      const F = this.weather.field;
      G.uWind.value.set(F.W.x, F.W.y, F.W.z, F.W.w);
      G.uWindT.value = F.t;
    }
    world.sky.storm = damp(world.sky.storm, this.weather.storm, 1.2, dt);
    G.uCloud.value.z = damp(G.uCloud.value.z, clamp(0.4 + this.weather.cloud * 0.8, 0.3, 0.97), 0.5, dt);
    this.eagle.update(dt, sr, combat.enc.actors);
    this.happenings.update(dt, phase, sr);
    this.calls.update(dt, sr);
    // the stolen mares (order 3.6): Karabas is up while his group is; at half his strength he is gone
    if (this.mares.beat === 'idle' || this.mares.beat === 'night') this.mares.horn(phase === 'night');
    const kb = this.mares.beat === 'karabas' ? combat.enc.actors.find((a) => a.alive && a.group === 'mares_karabas') : undefined;
    this.mares.update(dt, sr, { act: this.maresAct, karabas: kb ? kb.hp / kb.maxHp : null });
    this.maresAct = false;
    if (kb && this.mares.karabasGone) kb.mem.despawn = 1;
    // chapter 9 (order 7.1): its beats; while he bolts he holds his own line at a gallop, against the rein
    this.feast.update(dt, { x: player.pos.x, z: player.pos.z, yaw: player.mounted ? steed.yaw : player.yaw, mounted: player.mounted });
    // (and while it is on, the Running Ground's herd grazes off away from the ring: feast.ts herdPasture)
    {
      // (after the Khan it moves pasture with the hour: summer.ts, order 8.7)
      const h = this.riding.herd, home = herdPasture(this.logic) ?? summerPasture(this.logic, world.sky.hour) ?? getPoi('herd_range');
      if (h.homeX !== home.x || h.homeZ !== home.z) {
        h.homeX = h.rangeX = home.x;
        h.homeZ = h.rangeZ = home.z;
      }
    }
    // (the feast as seen, 7.1: the ring, the cloth and the guests, made when the chapter first shows them)
    if (this.feastView || (this.feast.beat !== 'idle' && this.feast.beat !== 'done')) {
      this.feastView ??= new FeastView(engine, (x, z) => world.ground(x, z));
      this.feastView.update(rawDt, this.feast.beat, engine.camera.position);
    }
    if (this.feast.bolting && player.mounted) {
      steed.speed = Math.max(steed.speed, FEAST.pace);
      const off = Math.atan2(Math.sin(this.feast.boltYaw - steed.yaw), Math.cos(this.feast.boltYaw - steed.yaw));
      steed.yaw += Math.sign(off) * Math.min(Math.abs(off), dt * FEAST.pull);
    }
    this.endgame.update(dt, sr);
    this.seals.update(dt, sr);
    // chapter 11: Saule out with you is drawn by the chapter, not at the fire as well
    if (this.seals.verse.saule.shown) this.people.away.add('bard');
    else this.people.away.delete('bard');
    // chapter 12 (order 7.7, table.ts): the move down begun by the crossing the elder was told; in, the step is done
    const mw = moveWant(this.logic, this.move ? this.move.job.phase : null);
    if (mw === 'done') this.logic.setFlag(TABLE.down);
    else if (mw && !this.moveAsked) {
      this.moveAsked = true;
      void this.startMove({ via: mw.start, seed: 1 + (this.logic.day % 97) }).finally(() => {
        this.moveAsked = false;
      });
    }
    // the summer (order 8.7, summer-camp.ts): the camp moves with the grass between the road camp and the high camp
    this.summerCamp.update(world.sky.hour, player.pos);
    this.wildlife.update(dt, this.time, sr, combat.enc.actors);
    this.birds.update(dt, this.time, sr);
    let nw = 0;
    for (const a of combat.enc.actors) {
      if (nw >= 16) break;
      if (a.alive && !a.hidden && !a.room && a.def.archetype === 'wolf') {
        this.wolfXZ[nw * 2] = a.x;
        this.wolfXZ[nw * 2 + 1] = a.z;
        nw++;
      }
    }
    riding.setWolves(this.wolfXZ, nw);
    // the fight's horsemen, and his own horse standing or coming while he is on foot: the wild herd makes way for
    // their horses (clip QA B)
    let nr = 0;
    if (!player.mounted && steed.visible && player.canRide) {
      this.riderXZY[0] = steed.x;
      this.riderXZY[1] = steed.z;
      this.riderXZY[2] = steed.yaw;
      nr = 1;
    }
    for (const a of combat.enc.actors) {
      if (nr >= 24) break;
      if (a.alive && !a.hidden && !a.room && a.mounted) {
        this.riderXZY[nr * 3] = a.x;
        this.riderXZY[nr * 3 + 1] = a.z;
        this.riderXZY[nr * 3 + 2] = a.yaw;
        nr++;
      }
    }
    riding.setRiders(this.riderXZY, nr);
    if (!player.room) riding.update(dt, rd, this.rin);
    // a lost lamb, a ribbon, a feather or a thing for the wall is snatched up from the saddle at a canter, by
    // kokpar's snatch (orders 5.6, 5.9); and the horse turns his head to a find he knows as they pass it
    if (!player.room && rd.mounted && !riding.busy) {
      const got = snatchFind(director.pickups, rd);
      if (got) director.snatch(got.id);
      const seen = this.findSense.update(director.pickups, rd);
      if (seen) this.hud.say(steed.name || 'Your horse', 'turns his head: ' + (FIND_KINDS[seen.kind]?.name ?? 'something').toLowerCase() + ', there.');
    }
    this.rideViews.update(rawDt, player.pos.x, player.pos.z);
    this.homeView.update(rawDt);
    this.maresView.update(rawDt, this.mares);
    // the move up (order 6.6): from the Captain's fall the camp goes up the Coiling Dragon road to the high camp, the
    // player on point; kept in the save as it goes; at its end the camp stands at the high camp (site.ts)
    if (!this.moveUp && moveUpDue(this.logic)) {
      this.moveUp = resumeMoveUp(this.logic, { cover: () => 0, scent: () => 1, light: () => (this.world.sky.phase === 'night' ? 0.7 : 1) });
      // (the camp waits on the road out for him: said as the move is taken up, here or from a save)
      if (!this.moveUp.going) this.hud.banner('The move up', '', 'The camp waits on the road out with Marat\'s flock. Ride to it in the saddle and take the point', true);
      this.moveUp.onEvent = (e) => {
        if (e.type === 'go') this.hud.banner('The move up', '', 'You have the point. Lead them up the road: near you they keep a good pace; the camp\'s riders hold the flanks', false);
        else if (e.type === 'cross') this.hud.banner('The crossroads', 'Four roads, and the flock wants all of them', '', false);
        else if (e.type === 'brink') this.hud.banner('The brink', 'Easy above the drop: a fright here goes over', '', false);
        else if (e.type === 'behind') this.hud.banner('One behind', 'A ewe is falling back down the road', '', false);
        else if (e.type === 'done') this.hud.banner('The high camp', 'The camp stands on the Sky Meadow', '', true);
        this.actSound.job('moveUp', e);
      };
      if (!this.moveUpView) {
        this.moveUpView = new MoveUpView((x, z) => world.ground(x, z), engine);
        engine.scene.add(this.moveUpView.group);
      }
    }
    if (this.moveUp) {
      this.moveUp.update(dt, { x: player.pos.x, z: player.pos.z, speed: player.mounted ? Math.abs(steed.speed) : 2, mounted: player.mounted });
      if ((this.moveUpKeepT -= rawDt) <= 0) {
        this.moveUpKeepT = 3;
        if (!this.moveUp.done) keepMoveUp(this.logic, this.moveUp);
      }
      if (this.moveUp.done) {
        finishMoveUp(this.logic, this.moveUp);
        this.moveUp = null;
      }
    }
    this.moveUpView?.update(this.moveUp);
    this.actSound.column(dt, this.moveUp, player.pos.x, player.pos.z);
    // chapter 8's end (order 6.7): your yurt pitched at the high camp; and the Captain is met on foot in his circle
    if (yurtUpHigh(this.logic)) this.hud.banner('When the Stones Wake', '', 'Your yurt stands at the high camp', true);
    const onFoot = captainOnFoot(this.logic);
    if (onFoot && !this.circleSaid && player.mounted && Math.hypot(player.pos.x - CIRCLE.x, player.pos.z - CIRCLE.z) < CIRCLE.r + 6) {
      this.circleSaid = true;
      this.hud.banner('The Circle of the Watchers', '', 'He will not go in among the Watchers. Get down and go in on foot', false);
    }
    if (!onFoot) this.circleSaid = false;
    this.runDust(rawDt);
    if (player.room) player.room = roomAt(player.pos.x, player.pos.y, player.pos.z) ?? player.room;
    this.dp.x = player.pos.x;
    this.dp.y = player.pos.y;
    this.dp.z = player.pos.z;
    this.dp.yaw = player.yaw;
    this.dp.mounted = player.mounted;
    this.dp.room = player.room || null;
    this.dp.alive = player.alive;
    this.dp.hour = this.world.sky.hour;
    director.update(dt, this.dp);
    // a conversation is staged (order 4.1a, play/staging.ts): the shot the beat names for each line, set round the one
    // who speaks and him, clear of everything; he turns to them on foot, they to him; a fight breaks it off
    const sp = this.stagePeople;
    sp.length = 0;
    for (const p of this.people.list) sp.push({ id: p.id, x: p.x, y: p.y, z: p.z, face: p.anim.s.loop === 'sit' ? p.top * 0.55 : p.top * 0.92, shown: p.shown });
    const stg = this.staging.update({
      dialogue: director.dialogue, people: sp,
      rider: { x: player.pos.x, y: player.pos.y, z: player.pos.z, face: Math.max(1.2, player.camera().eye.y - player.pos.y), yaw: player.yaw, mounted: player.mounted, speed: Math.abs(this.steed.speed), room: player.room },
      horse: player.mounted || (this.steed.visible && Math.hypot(this.steed.x - player.pos.x, this.steed.z - player.pos.z) < 6) ? { x: this.steed.x, y: this.steed.y, z: this.steed.z, yaw: this.steed.yaw } : null,
      foes: this.combat.enc.actors, hurtAgo: this.time - this.hurtAt, physics: this.physics, ground: (x, z) => world.ground(x, z),
      aspect: engine.camera.aspect, cam: engine.camera.position,
    });
    if (stg.breakOff) director.breakOff();
    this.people.facing = stg.facing;
    if (stg.turnTo !== null) player.yaw = stg.turnTo;
    const speaker = stg.shot ? stg.facing : null;
    if (stg.shot) {
      const tc = this.talkCam;
      tc.pos.set(stg.shot.pos.x, stg.shot.pos.y, stg.shot.pos.z);
      tc.look.set(stg.shot.look.x, stg.shot.look.y, stg.shot.look.z);
      tc.fov = stg.shot.fov;
      this.talkWith = stg.facing ?? 'talk';
      rig.cine = tc;
    } else if (this.talkWith) {
      this.talkWith = '';
      if (rig.cine === this.talkCam) rig.cine = null;
    }
    // a vista's framed view: held a few seconds, or until he walks off
    const vs = this.vista;
    if (vs && !speaker) {
      vs.t += rawDt;
      const L = VISTA_LOOK[vs.poi];
      if (vs.t > VISTA_SHOT.secs || Math.hypot(player.pos.x - vs.x, player.pos.z - vs.z) > 4 || !player.alive) {
        this.vista = null;
        if (rig.cine === this.vistaCam) rig.cine = null;
      } else {
        this.vistaCam.fov = vistaShot(vs.t, player.pos.x, player.pos.y, player.pos.z, L[0], L[1], (x, z) => world.ground(x, z), engine.camera.aspect < 1, this.vistaCam.pos, this.vistaCam.look, vs.side);
        rig.cine = this.vistaCam;
      }
    }
    // the view from the eagle's height over what is sought, picked out below (order 6.3; the sparks stand in for its look)
    const ev = this.eagleGuide.update(rawDt, this.eagle, (x, z) => world.ground(x, z));
    // (the place is lit: a warm pool with rings going out and a shaft over it, up in half a second and gone with the view)
    this.goalMark.update(rawDt, ev && !speaker && !this.vista ? ev : null, (x, z) => world.ground(x, z), engine.scene);
    if (ev && !speaker && !this.vista) {
      this.eagleCam.pos.set(ev.pos.x, ev.pos.y, ev.pos.z);
      this.eagleCam.look.set(ev.look.x, ev.look.y, ev.look.z);
      this.eagleCam.fov = ev.fov;
      rig.cine = this.eagleCam;
      if ((this.pickT -= rawDt) <= 0) {
        this.pickT = 0.25;
        combat.fx.sparkle(ev.look.x, ev.look.y + 1, ev.look.z);
      }
    } else if (rig.cine === this.eagleCam) rig.cine = null;
    // the people's walks are laid once the opening is over (20 s in play), at a millisecond a frame: until a walk is laid
    // it is the straight line. Laid during the first load, their A* and ground tests were 0.4 GB of the load's garbage,
    // all of it at once, and the page's memory at riding over the phone's 1,200 MB
    if (!this.peopleLaid && this.people.open && (this.layWait -= dt) <= 0) this.peopleLaid = layWalks(this.people.open, 1);
    // chapters 1 and 2: who stands where for the beat, Marat's mare, the drive (opening.ts)
    this.opening.update(dt);
    this.people.update(dt, player.pos.x, player.pos.y, player.pos.z, engine.camera.position, world.sky.hour);
    this.pin.update(dt, player.pos.x, player.pos.z, engine.camera.position);
    this.riders.update(dt, world.sky.hour, player.pos.x, player.pos.y, player.pos.z, engine.camera.position);
    // the nearest rider says what is true now; nobody talks over a conversation or under the mounds
    if (!this.director.dialogue && player.room === '') this.chat.update(rawDt, this.chatNow(), this.riders.sim.now, this.combat.inCombat);
    // a line said on the move (order 4.1a): low on the screen, clear of the thumbs, for as long as it takes to read
    this.rideLine.update(rawDt, this.director.dialogue ? null : this.staging.aside1(rawDt), this.input.touch);
    if (this.job) this.updateJob(dt);
    if (this.flock) this.updateFlock(dt);
    this.move?.update(dt);
    this.cornerSound?.update(dt);
    this.cast.update(dt);

    // ---- the khan tears out of his mound: earth and gold thrown at the sky, and your horse comes to you
    if (this.burstT > 0) {
      const b = this.burst;
      const t0 = this.burstT;
      const t1 = (this.burstT += rawDt);
      const fx = combat.fx;
      // wait out the fade that carries the rider up, so the eruption is seen
      if (t0 < 0.7 && t1 >= 0.7) {
        fx.erupt(b.x, b.y, b.z, 1.3);
        rig.shake(1);
        engine.fx.flash.setRGB(1.8, 1.4, 0.8);
        audio.play('mound_burst', { x: b.x, y: b.y, z: b.z, vol: 1 });
        audio.play('khan_roar', { x: b.x, y: b.y, z: b.z, vol: 1 });
        if (this.logic.hasFlag('unlock:horse') && !player.mounted && player.room === '') {
          const yaw = player.yaw;
          const bx = player.pos.x + Math.cos(yaw) * 1.7 + Math.sin(yaw) * 1.2;
          const bz = player.pos.z - Math.sin(yaw) * 1.7 + Math.cos(yaw) * 1.2;
          const sp = rideSpot(this.surface, bx, bz) ?? { x: bx, z: bz };
          steed.x = sp.x;
          steed.z = sp.z;
          steed.y = world.ground(steed.x, steed.z);
          steed.yaw = yaw;
          steed.speed = 0;
          audio.play('neigh', { x: steed.x, y: steed.y + 1.5, z: steed.z, vol: 0.9 });
        }
      }
      if (t1 > 0.7 && t1 < 4.5) {
        // the wound keeps breathing gold and shedding dirt
        if (Math.floor(t1 * 14) !== Math.floor(t0 * 14)) {
          fx.fountain(b.x + (Math.random() - 0.5) * 3, b.y + 0.2, b.z + (Math.random() - 0.5) * 3);
          fx.dust(b.x + (Math.random() - 0.5) * 5, b.y + 0.2, b.z + (Math.random() - 0.5) * 5, 2.2, 0.5, 0.42, 0.32, 1.5);
        }
        if (Math.floor(t1 * 1.4) !== Math.floor(t0 * 1.4)) fx.shock(b.x, b.y + 0.3, b.z, 9, 1.6, 1.2, 0.5, 0.7);
      }
      if (t1 > 4.5) this.burstT = 0;
    }

    // ---- the gates: at each a rider of the valley meets you and turns you back (order 8.9b, gates.ts)
    if (player.room === '') {
      const met = this.gates.update(dt, player.pos);
      if (met) this.gateSays(met);
      this.gateRiders.update(this.gates, player.pos.x, player.pos.z);
    }
    // ---- the edge of the map: a word, once in a while, to the one leaning on it (at a gate, its man's)
    if ((this.edgeT -= rawDt) <= 0 && player.room === '' && this.front.open === '' && Math.max(Math.abs(player.pos.x), Math.abs(player.pos.z)) > HALF) {
      this.edgeT = 25;
      const man = this.gates.nearest(player.pos.x, player.pos.z);
      if (man) this.gateSays(man);
      else this.hud.banner('The edge of Nalati', 'Turn back', 'The road runs on to other tales. Yours is here.');
    }
    // ---- remember the place for the next autosave
    if ((this.whereT -= rawDt) <= 0) {
      this.whereT = 4;
      if (this.front.open !== 'title' && !combat.enc.actors.some((a) => a.alive && a.aggro && a.def.tier === 'boss')) this.notePlace();
    }
    // ---- the title card: a slow drift behind the rider, looking north to the snow range
    if (this.front.open === 'title') {
      const t = (this.titleT += rawDt);
      // he and his horse stand whole and large, low in the picture, clear of the words (title-shot.ts; Jake,
      // 2026-12-15: "main menu looks cutoff", "dont see horse legs")
      titleShot(this.titleCam, t, engine.camera.aspect, window.innerHeight <= 520, player.pos.x, player.pos.y, player.pos.z, steed.visible && !player.mounted ? steed : null, (x, z) => world.ground(x, z));
      rig.cine = this.titleCam;
      rig.yaw = 0;
      rig.pitch = -0.1;
    }
    // ---- the last card, once the elder has said his piece
    if (this.endPending && !director.dialogue && this.menus.open === '' && !this.fading && this.front.open === '') {
      this.endPending = false;
      const L = this.logic;
      const quests = Object.keys(L.data.quests).filter((id) => L.completions(id) > 0).length;
      const kinds = ['lamb', 'snow_lotus', 'ribbon', 'petroglyph', 'feather', 'cache'];
      let found = 0;
      for (const k of kinds) found += L.pickupCount(k);
      audio.stinger('victory');
      // the summer's tally (order 8.4a): V1's four, and what the valley calls you and how many answered the horn
      const tally: Array<[string, string]> = [['Level', String(L.level)], ['Tales told', String(quests)], ['Places found', String(L.discovered().length)], ['Keepsakes', String(found)]];
      tally.push(['Your name', calledName(L)], ['Riders at the horn', String(hornRiders(L))]);
      this.front.showEnd(steed.name || 'his horse', tally, () => {
        audio.play('ui_close');
        // then the credits, over Saule's song
        this.front.showCredits(() => audio.play('ui_close'));
      });
    }
    this.front.death(this.deadT > 0.7 && this.deadT < 3.2);

    // ---- the khan's end: his gold goes to light, then to dust, and the sun clears the range
    if (this.fallenT > 0) {
      const f = this.fallen;
      const t0 = this.fallenT;
      const t1 = (this.fallenT += rawDt);
      const fx = combat.fx;
      if (t0 < 0.05) {
        // the camera leaves the saddle to watch him go
        const cp = engine.camera.position;
        this.fallAng = Math.atan2(cp.x - f.x, cp.z - f.z);
        this.frozen = true;
        fx.erupt(f.x, f.y - 0.6, f.z, 0.8);
        fx.shock(f.x, f.y, f.z, 14, 1.8, 1.4, 0.6, 1.1);
        engine.fx.flash.setRGB(2.0, 1.6, 0.9);
        rig.shake(0.9);
      }
      if (t1 < 5 && Math.floor(t1 * 9) !== Math.floor(t0 * 9)) {
        const a = Math.random() * 6.283;
        const d = Math.random() * (1 + t1 * 1.4);
        fx.fountain(f.x + Math.cos(a) * d, world.ground(f.x + Math.cos(a) * d, f.z + Math.sin(a) * d) + 0.1, f.z + Math.sin(a) * d);
        fx.sparkle(f.x + Math.cos(a) * d * 1.5, f.y + 0.5 + Math.random() * 2.5, f.z + Math.sin(a) * d * 1.5);
      }
      if (t1 > 1 && Math.floor(t1 * 0.9) !== Math.floor(t0 * 0.9) && t1 < 5) fx.shock(f.x, f.y - 0.5, f.z, 8 + t1 * 3, 1.5, 1.2, 0.6, 1.2);
      // sunrise, whatever the hour was
      const sky = world.sky;
      if (sky.hour < 6.8 || sky.hour > 12) sky.hour = sky.hour > 12 ? 6.05 : Math.min(6.8, sky.hour + rawDt * 0.14);
      if (!this.talkWith) {
        // swing round until the rising sun stands behind what is left of him
        const sun = G.uSunDir.value;
        let turn = Math.atan2(-sun.x, -sun.z) - this.fallAng;
        turn = Math.atan2(Math.sin(turn), Math.cos(turn));
        const k = clamp((t1 - 0.6) / 4.2, 0, 1);
        const ang = this.fallAng + turn * k * k * (3 - 2 * k);
        const back = 8.5 + t1 * 0.5;
        const cx = f.x + Math.sin(ang) * back;
        const cz = f.z + Math.cos(ang) * back;
        this.fallCam.pos.set(cx, Math.max(world.ground(cx, cz) + 1.2, f.y + 1.6 + t1 * 0.35), cz);
        this.fallCam.look.set(f.x, f.y + 0.8 + t1 * 0.3, f.z);
        this.fallCam.fov = engine.camera.aspect < 1 ? 50 : 38;
        rig.cine = t1 < 7 ? this.fallCam : null;
      }
      // nothing touches the rider while the steppe goes quiet
      player.iframes = Math.max(player.iframes, 0.5);
      if (t1 > 8) {
        this.fallenT = 0;
        this.frozen = false;
        if (!this.talkWith) rig.cine = null;
      }
    }

    // ---- falling in battle: a breath of grey, then back at the camp fire
    if (this.deadT > 0) {
      this.deadT += rawDt;
      engine.fx.grey = clamp(this.deadT / 1.2, 0, 1);
      if (this.deadT > 3.6) {
        // wake outside the barrow if it took you there, else by the nearer of the camp fire and the road in
        const camp = getPoi('camp');
        const road = getPoi('start');
        const deep = player.room !== '';
        const fellIn = player.room;
        // fallen before the Guardian or the Sleeper: wake at the door of the stair down to the vault, not out under the sky
        const vault = player.room === 'guardian_vault' || player.room === 'gold_chamber';
        const near = (p: { x: number; z: number }): number => Math.hypot(p.x - player.pos.x, p.z - player.pos.z);
        // on the surface he wakes at the nearest fire, the camp's or a herders', his horse beside him (order 5.12)
        // fallen at the arena his step is fought in, he wakes at its edge, on the side away from the valley's foes (Gate
        // 4, boss-captain: he woke at a fire 45 m off with the balbals' field between him and the circle)
        const ring = deep ? null : this.fallArena();
        const wake = ring
          ? ring.wake
          : this.logic.completions('mq_arrival') > 0
          ? wakeAt(player.pos.x, player.pos.z, campWake(currentSite(this.logic)), road, true)
          : near(camp) < near(road) + 60 ? { ...campWake(), name: 'the fire' } : { x: road.x, z: road.z, name: 'the road in' };
        const home = deep ? SURFACE_OUT : wake;
        combat.enc.clear();
        if (vault) {
          player.room = VAULT_LANDING.room;
          player.setUnderground(true);
          const at = this.settle(VAULT_LANDING, VAULT_LANDING.room);
          // (his facing and the lens's before he is put there: the teleport puts the lens behind him as he faces)
          player.yaw = VAULT_LANDING.yaw;
          rig.yaw = player.yaw + Math.PI;
          rig.pitch = -0.1;
          player.revive(at.x, at.y + 0.1, at.z);
          this.unstuck.reset();
          // a breath before anything on the landing can touch you
          player.iframes = 3;
        } else {
          player.room = '';
          player.setUnderground(false);
          const at = this.settle(home, '');
          // (facing into the ring)
          if (ring) player.yaw = Math.atan2(ring.at.x - at.x, ring.at.z - at.z);
          rig.yaw = player.yaw + Math.PI;
          rig.pitch = -0.1;
          player.revive(at.x, at.y + 0.1, at.z);
          this.unstuck.reset();
        }
        // the horse waits beside you, where he fits (three metres off the camp wake is the fire's log seat)
        const hs = rideSpot(this.surface, home.x + 3, home.z - 3) ?? { x: home.x + 3, z: home.z - 3 };
        steed.x = hs.x;
        steed.z = hs.z;
        steed.y = world.ground(hs.x, hs.z);
        steed.speed = 0;
        // nobody wakes empty-handed: someone has left kumis by you, so a fall never leaves you with nothing to drink
        {
          let pots = 0;
          for (const e of this.logic.list()) if (e.item.kind === 'consumable' && e.item.heal) pots += e.count;
          if (pots < 3) this.logic.add('kumis', 3 - pots);
        }
        if (vault) this.hud.banner('You fell', 'The door of the vault', 'He waits below. Draw breath, and go down again.', true);
        // under the mounds he is told where he fell and where he is now (Gate 4, last-fifteen: from a fight in the
        // ossuary to standing outside the door, with no word of what happened)
        else if (deep) this.hud.banner('You fell', 'In ' + roomName(fellIn) + ', to its dead', 'You wake outside the barrow\'s door. What you cut down below stays down a while: go in again.', true);
        else this.hud.banner('You fell', wake.name === 'the road in' ? 'You wake on the road in' : 'You wake by ' + wake.name, 'The steppe gives back what it takes. Ride on.', true);
        this.deadT = 0;
        engine.fx.grey = 0;
        engine.fx.flash.setRGB(0.6, 0.6, 0.6);
      }
    }

    // ---- grass parts around feet and hooves
    world.push(player.pos.x, player.pos.y, player.pos.z, player.mounted ? 1.5 : 0.75);
    if (!player.mounted && steed.visible) world.push(steed.x, steed.y, steed.z, 1.4);
    // the pressed grass (src/world/press.ts): the rider's feet here, and each hoof where the gait model put it down
    // this step (the same footfalls steed.onFootfall hands the hoof sound)
    if (!player.mounted && player.vel.x * player.vel.x + player.vel.z * player.vel.z > 0.04) world.press(player.pos.x, player.pos.z, 0.3, player.vel.x, player.vel.z, 0.7);
    if (steed.visible) for (const e of steed.stride.events) if (e.down) world.press(e.x, e.z, 0.32, Math.sin(steed.yaw), Math.cos(steed.yaw), e.gait >= 3 ? 1 : 0.85);
    // and what each hoof throws up: dust, clods, spray (gallop-fx.ts); at a canter and over the grass closes behind him
    if (steed.visible && !player.room) for (const e of steed.stride.events) this.gallopFx.footfall(e, steed.yaw, steed.speed);
    if (player.mounted && steed.speed > 7) world.push(player.pos.x - Math.sin(steed.yaw) * 2.3, player.pos.y, player.pos.z - Math.cos(steed.yaw) * 2.3, 1.25);

    // the flock of a job, ahead of him in the saddle, opens the riding camera to its shape
    const herd = player.camera().herd;
    herd.r = 0;
    if (this.job && player.mounted) {
      const flock = this.job.job.flock().flock;
      if (flock.length >= 3) {
        let hx = 0;
        let hz = 0;
        for (const a of flock) {
          hx += a.x;
          hz += a.z;
        }
        herd.x = hx / flock.length;
        herd.z = hz / flock.length;
        for (const a of flock) herd.r = Math.max(herd.r, Math.hypot(a.x - herd.x, a.z - herd.z));
        herd.r += 1;
      }
    }
    // the wild herd at a run near him opens the riding camera to its shape (order 7.4); under the load test's
    // probe (?run) the whole herd does, running or not
    if (player.mounted && !this.job && !this.herdRun.frame(herd) && this.run.n) {
      const h = this.riding.herd;
      herd.x = h.cx;
      herd.z = h.cz;
      herd.r = h.spread * 2 + 1;
    }
    this.lensSolids.update(rawDt, player.pos.x, player.pos.z);
    rig.update(rawDt, input, player.camera(), physics);
    this.twins.update(rawDt, engine.camera);
    this.view.update(rawDt, engine.camera, {
      show: rig.fp, cls: player.rangedClass === 'javelin' ? 'javelin' : 'bow', draw: player.draw, aim: rig.aim, lookX: input.lookX, lookY: input.lookY,
      speed: player.speed, mounted: player.mounted, stride: steed.stride.phase, throwT: player.throwProgress, time: this.time,
    });
    engine.shadowFocus.copy(player.pos);
    combat.present(dt, rawDt);
    this.logic.update(dt);
    // the days of the clock: the board's deal, what the valley keeps, the rivals' times (orders 5.4, 5.5, 5.7)
    this.logic.clock(this.world.sky.hour);
    if (input.hit('potion')) this.drink();
    {
      // enemy plates keep out from under the boss bar, the minimap and the menu column
      const fl = this.combat.floaters;
      const lay = this.hud.layout;
      const bossOn = combat.enc.boss !== null;
      fl.safeTop = lay === 'portrait' ? (bossOn ? 240 : 64) : lay === 'landscape' ? (bossOn ? 92 : 0) : bossOn ? 118 : 0;
      fl.cornerLeft = lay === 'portrait' ? window.innerWidth - 64 : 1e9;
      fl.cornerBottom = lay === 'portrait' ? 300 : 0;
    }
    // in talk the panel names the speaker: no name plates or quest marks from across the camp over its words
    // (no names over a talk, nor under the title's words: Marat's stood on "Ride out")
    this.combat.floaters.setTags(this.director.dialogue || this.front.open === 'title' ? NO_TAGS : this.riders.tagsWith(this.people.tags), engine.camera);
    // (ridden past at a canter or faster the plates are their marks alone: floaters.ts)
    this.combat.floaters.ride(player.mounted && Math.abs(steed.speed) > (this.combat.floaters.riding ? 4.5 : 6));
    menus.update(rawDt);
    this.fillHud(rawDt);

    // ---- feel: speed blur, wind in the ears
    const rush = player.camera().rush;
    // (past the gallop, in a burst: the blur to its full, and the wind's lines going by the lens, gallop-fx.ts)
    const surge = player.mounted ? clamp((Math.abs(steed.speed) - steed.top) / (steed.top * 0.2), 0, 1) : 0;
    engine.fx.speed = damp(engine.fx.speed, player.mounted ? rush * 0.7 + surge * 0.45 : 0, 5, rawDt);
    this.gallopFx.lines(rawDt, surge, Math.sin(steed.yaw), Math.cos(steed.yaw), engine.camera.position.x, engine.camera.position.y, engine.camera.position.z, player.pos.y);
    rig.forward(_f);
    audio.setListener(engine.camera.position.x, engine.camera.position.y, engine.camera.position.z, _f.x, _f.z);
    // under the mounds the steppe falls silent: no wind, birds or grass, a low drone in the stone, every sound closed in
    const below = player.room !== '';
    if (below !== this.enclosed) {
      this.enclosed = below;
      audio.setEnclosure(below ? 1 : 0);
    }
    audio.loop('cave_drone', below ? 0.55 : 0);
    // the wind's sound is the one wind where you stand: louder with its speed, and a front swells it as it passes
    {
      const w = this.weather.wind;
      const ws = Math.hypot(w.x, w.z);
      audio.loop('wind', below ? 0 : 0.2 + clamp(ws / WIND_UNIT, 0, 2.4) * 0.3 + world.sky.storm * 0.2 + w.gust * 0.25, clamp(0.2 + ws / 12, 0.2, 1));
    }
    // water is heard before it is seen: the braided river, the stream down the valley, the fall
    {
      const px = player.pos.x;
      const pz = player.pos.z;
      const river = below || pz < 60 ? 0 : clamp(1 - braidDist(px, pz) / 48, 0, 1);
      const stream = below ? 0 : clamp(1 - streamDist(px, pz) / 20, 0, 1);
      const foot = world.water.fallFoot;
      const fall = below ? 0 : clamp(1 - Math.hypot(px - foot.x, pz - foot.z, (player.pos.y - foot.y) * 0.5) / 75, 0, 1);
      audio.loop('river', river * river * 0.7);
      audio.loop('stream', stream * (1 - fall) * 0.8);
      audio.loop('waterfall', fall * fall * 1.1);
    }
    audio.loop('gallop_wind', player.mounted ? clamp(Math.abs(steed.speed) / GAITS.gallop, 0, 1) * 0.8 : 0);
    // sixty horses at a run (order 7.9a): the wild herd's hoof thunder, from as many as run near
    audio.loop('herd_run', below ? 0 : herdThunder(this.riding.herd, player.pos.x, player.pos.z));
    audio.loop('grass_rustle', below ? 0 : clamp(player.speed / 8, 0, 1) * (player.inTallGrass ? 0.9 : 0.25));
    // the air of each place by the hour: the marsh, the meadow, the ridge, the camp at its work (valley-sound.ts)
    {
      const air = valleyAir(phase, player.pos.x, player.pos.z, world.ground(player.pos.x, player.pos.z));
      for (const bed of VALLEY_BEDS) audio.loop(bed, below ? 0 : air[bed]);
    }
    // the sign of the call that is up, heard from three hundred metres (not under the mounds)
    this.signSound.update(rawDt, below ? null : this.calls.sign, this.calls.on, player.pos.x, player.pos.z);
    this.story.update(rawDt);
    audio.loop('heartbeat_low', player.alive && player.hp < player.maxHp * 0.3 ? 0.7 : 0);
    const boss = combat.enc.boss;
    // the score follows the moment: the title, the win, a boss, a fight, the dark under the mounds, a storm
    // overhead, a gallop, the camp's fire, else the hour of the day
    const atCamp = !below && (player.pos.x - 36) ** 2 + (player.pos.z - 96) ** 2 < 42 * 42;
    audio.setMusic(
      this.front.open === 'title' ? 'title'
        : this.front.open === 'end' || this.fallenT > 0 ? 'victory'
        // the last chase runs to the tune Saule plays at the fire (order 8.9a): the gallop's, the Khan or no
        : lastChase(this.endgame.sunrise.beat) ? 'gallop'
        : boss ? 'boss'
        : combat.inCombat ? 'combat'
        : below ? 'dungeon'
        : this.weather.storm > 0.5 ? 'storm'
        : player.mounted && rush > 0.3 ? 'gallop'
        : atCamp ? 'camp'
        : phase === 'night' ? 'explore_night' : phase === 'dusk' ? 'explore_dusk' : 'explore_day',
      lastChase(this.endgame.sunrise.beat) ? 1 : combat.inCombat ? clamp(1 - combat.calm / 8, 0.3, 1) : this.weather.storm > 0.5 ? this.weather.storm : rush,
      // the act's score: the first act's until its four chapters are done, then the open valley's; a later act's
      // while one of its chapters is under way (act-sound.ts actTheme)
      actTheme((id) => this.logic.questState(id), scoreTheme((id) => this.logic.questState(id))),
    );
    // the gallop tune takes its beat from the horse's footfalls
    audio.setStride(player.mounted ? steed.strideRate : 0);
    audio.update(rawDt);

    world.update(dt, engine.camera, engine);
    G.uFocus.value.set(player.pos.x, player.pos.y + (player.mounted ? 2.2 : 1.2), player.pos.z, 1 - rig.fp);
    // a staged shot (talk, title, the khan's fall) frames bodies on purpose: nothing dissolves there
    G.uNearFade.value = rig.cine ? 0 : 1 - rig.fp;
    // in among the trees? (two or more trunks within a few strides): then low boughs part around the camera
    this.thicketT -= rawDt;
    if (this.thicketT <= 0) {
      this.thicketT = 0.3;
      let n = 0;
      for (const t of world.flora.placed) {
        if (t.kind !== 'spruce') continue;
        const dx = t.x - player.pos.x;
        const dz = t.z - player.pos.z;
        if (dx * dx + dz * dz < 64 && ++n >= 2) break;
      }
      this.thicket = n >= 2 ? 1 : 0;
    }
    G.uPrune.value = damp(G.uPrune.value, this.thicket, 3, rawDt);
    // ---- under the mounds: no sky, torch light on every body
    const under = player.room !== '';
    if (under !== this.under) {
      this.under = under;
      player.setUnderground(under);
      world.setSurface(!under);
      if (under) {
        this.surfFog.copy(G.uFog.value);
        this.surfShadow.copy(G.uShadowParams.value);
        this.surfCloud = G.uCloud.value.w;
      } else {
        G.uFog.value.copy(this.surfFog);
        G.uShadowParams.value.copy(this.surfShadow);
        G.uCloud.value.w = this.surfCloud;
      }
    }
    const perchY = player.pos.y + (player.mounted ? 2.52 : 1.56) - (player.crouching ? 0.4 : 0);
    this.skyViews.update(rawDt, engine.camera.position, player.pos.x, perchY, player.pos.z, player.yaw, under, rig.fp);
    this.herons.update(rawDt, player.pos.x, player.pos.z, under);
    this.worldViews.update(rawDt, engine.camera.position, player.pos.x, player.pos.z, under, phase === 'dusk' || phase === 'night', world.props.fires, world.props.smokes, this.barrow.fires);
    // firelight: the four lit flames nearest the camera warm what stands round them, strongest after dark
    {
      const slots = G.uFires.value;
      for (const v of slots) v.w = 0;
      if (!under) {
        const torches = phase === 'dusk' || phase === 'night';
        const dark = 0.14 + 0.86 * Math.max(G.uWeather.value.z, phase === 'dusk' ? 0.55 : 0, this.weather.storm * 0.6);
        const cx = engine.camera.position.x;
        const cz = engine.camera.position.z;
        const fs = world.props.fires;
        for (let i = 0; i < fs.length; i++) {
          const f = fs[i];
          if (f.kind === 'torch' && !torches) continue;
          const d2 = (f.x - cx) ** 2 + (f.z - cz) ** 2;
          if (d2 > 70 * 70) continue;
          // keep the four nearest: w holds the squared distance while sorting
          let worst = 0;
          for (let k = 1; k < 4; k++) if (slots[k].w === 0 ? slots[worst].w !== 0 : slots[worst].w !== 0 && slots[k].w > slots[worst].w) worst = k;
          if (slots[worst].w !== 0 && slots[worst].w <= d2) continue;
          const fl = 0.86 + 0.09 * Math.sin(this.fireT * 9.1 + i * 2.1) + 0.06 * Math.sin(this.fireT * 17.3 + i * 5.3);
          slots[worst].set(f.x, f.y + 0.5, f.z, d2);
          this.fireGain[worst] = f.size * 2.4 * dark * fl;
        }
        for (let k = 0; k < 4; k++) if (slots[k].w !== 0) slots[k].w = this.fireGain[k];
        // and the Host's pale horses, in the slots left: a cold pool at their feet (Gate 4, B9)
        this.combat.views.spiritLights(slots, cx, cz);
      }
      this.fireT += rawDt;
    }
    audio.loop('fire', clamp(1 - this.worldViews.fireDist / 15, 0, 1) * 0.7);
    audio.loop('rain', under ? 0 : this.weather.rain * 0.8);
    audio.loop('storm_rumble', under ? 0 : this.weather.storm * 0.55);
    this.barrow.update(dt, player.pos.x, player.pos.y, player.pos.z, player.room);
    if (under) {
      const b = this.barrow;
      G.uSunDir.value.copy(b.keyDir);
      G.uSunColor.value.setRGB(1.5, 0.8, 0.38).multiplyScalar(b.keyPower);
      G.uAmbSky.value.setRGB(0.1, 0.12, 0.22);
      G.uAmbGround.value.setRGB(0.13, 0.085, 0.07);
      G.uFogColor.value.setRGB(0.02, 0.018, 0.04);
      G.uFogSun.value.setRGB(0.02, 0.018, 0.04);
      G.uFog.value.set(0.021, 0, -100, 0.94);
      G.uShadowParams.value.y = -2;
      G.uShadowParams.value.z = -1;
      G.uCloud.value.w = 0;
      G.uWeather.value.set(0, 0, 0, 0);
      engine.fx.exposure = 0.92;
    }
    engine.render(rawDt);
    input.endFrame();
  }
}
