// The playthrough bot: plays the real game in the page like a phone player.
// It moves with the stick (input.script), turns the camera (rig.yaw/pitch),
// taps and holds HUD buttons (input.press/release), taps the dialogue box and
// its option buttons in the DOM, and drives the simulation itself
// (g.paused + g.frame(1/60) several times per animation frame) so a run is
// faster than real time.
//
// Loaded by tools/bot/run.sh through the Vite dev server:
//   import('/tools/bot/bot.js').then((m) => m.start({ skip: true }))
// Honest mode: no teleport, no debugStep, no ?dev. --skip: when a step stalls
// past its watchdog the bot logs BLOCKED, takes a screenshot and calls
// logic.debugStep() so one run surveys the whole chain.

import { POIS } from '/src/world/layout.ts';
import { NPC_SPOTS, BUTTS, BUTT_Y, SHOOTING_LINE, CAMPFIRE, CAMPFIRE as CAMP_FIRE, LANE, LANE_MARKS } from '/src/play/placements.ts';
import { CHASM, GOLD_DOOR, BARROW_DOOR } from '/src/play/dungeon-plan.ts';
import { gearScore } from '/src/game/progression.ts';
import { WAKING_STONES } from '/src/play/skylife.ts';
import { WATER, lipAt, wayUp } from '/src/game/climb.ts';
import { VERSE } from '/src/play/verse.ts';
import { WALKER } from '/src/play/table.ts';
import { createDrover } from '../move/drover.js';
import { createHerder } from '../job/herder.js';
import { OPENING_AT } from '/src/play/opening.ts';
import { EYRIE } from '/src/game/data/climbs.ts';
import { SHADOW_HOUR, solveStones } from '/src/game/puzzles.ts';
import { SITE } from '/src/game/site.ts';
import { CIRCLE } from '/src/play/stones.ts';
import { FEAST } from '/src/play/feast.ts';
import { MARES_AT, MARES_TUNE } from '/src/play/mares.ts';
import { GOLD_AT } from '/src/play/gold.ts';
import { MEADOW_AT, MEADOW_TUNE } from '/src/play/meadow.ts';
import { buildSurface, buildBarrow } from './nav.js';
import { sidePlan, sideStart, sideObserve, sideKey, sideSummary } from './side.js';
import { makeTouch } from './touch.js';

const DT = 1 / 60;
const TAU = Math.PI * 2;
const hyp = Math.hypot;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const poi = (id) => POIS.find((p) => p.id === id);
/** Camera yaw that looks along (dx, dz). */
const yawTo = (dx, dz) => Math.atan2(-dx, -dz);

let g = null;
const B = {
  opts: { skip: false, speed: 16, stepTimeout: 900, jitter: 0, seed: 1 },
  running: false,
  t: 0, // game seconds the bot has played
  frames: 0,
  lines: [],
  cursor: 0,
  shots: [],
  steps: [],
  cur: null,
  task: null,
  taskKey: '',
  taskRuns: 0,
  want: { choice: null, shop: null },
  deaths: 0,
  potions: 0,
  dmg: 0,
  lastHp: 0,
  done: false,
  error: '',
  doing: '',
  notes: [],
  engaged: new Map(),
  bossHp: new Map(),
  noDefend: new Map(),
  noWay: 0,
  defTarget: null,
  defHp: 0,
  defT: 0,
  bossPos: new Map(),
};
window.__bot = B;

// ------------------------------------------------------------------ logging

function stepLabel() {
  return B.cur ? B.cur.key : '-';
}
function log(msg) {
  const line = `[${B.t.toFixed(1)}s ${stepLabel()} L${g ? g.logic.level : 0}] ${msg}`;
  B.lines.push(line);
}
function note(msg) {
  if (B.cur) {
    if (B.cur.notes.includes(msg)) return;
    B.cur.notes.push(msg);
  } else B.notes.push(msg);
  log('NOTE ' + msg);
}
let shotWanted = null;
function shot(name) {
  shotWanted = name;
}
B.poll = () => {
  const out = { lines: B.lines.slice(B.cursor), shots: B.shots.splice(0), status: status() };
  B.cursor = B.lines.length;
  return JSON.stringify(out);
};
function status() {
  if (!g) return {};
  const p = g.player;
  return {
    running: B.running, done: B.done, error: B.error, t: +B.t.toFixed(1), step: stepLabel(), doing: B.doing,
    pos: [+p.pos.x.toFixed(1), +p.pos.y.toFixed(1), +p.pos.z.toFixed(1)], room: p.room, hp: Math.round(p.hp), maxHp: p.maxHp,
    lvl: g.logic.level, mounted: p.mounted, deaths: B.deaths, hour: +g.world.sky.hour.toFixed(2), fps: Math.round(B.fps || 0),
  };
}

// ------------------------------------------------------------------ the controls (one frame)

let C = null;
const newCtl = () => ({ mx: 0, my: 0, yaw: null, pitch: null, hold: new Set(), tap: new Set() });
const ours = new Set(); // buttons the bot is holding down
const tapRelease = new Set();

let T = null; // the thumbs (--touch)
function applyCtl() {
  const input = g.input;
  // order 2.5: he holds the gallop until he is eased. The bot asks for it by holding sprint (the stick's rim), as
  // it did on V1; when it stops asking, it eases him back to a canter, as a rider does
  if (g.player.mounted && g.steed.holding && !C.hold.has('sprint')) C.tap.add('ease');
  if (T) {
    T.probeFrame();
    // a menu, a conversation or a card holds the game: every finger comes off the play area
    if (input.blocked) T.release();
    else T.apply(C);
    return;
  }
  input.touch = true; // a phone: the touch aim assist
  for (const b of tapRelease) {
    input.release(b);
    ours.delete(b);
  }
  tapRelease.clear();
  for (const b of [...ours]) if (!C.hold.has(b)) {
    input.release(b);
    ours.delete(b);
  }
  for (const b of C.hold) {
    input.press(b);
    ours.add(b);
  }
  for (const b of C.tap) {
    if (input.down.has(b)) continue;
    input.press(b);
    ours.add(b);
    tapRelease.add(b);
  }
  input.script = { moveX: C.mx, moveY: C.my };
  if (C.yaw !== null) g.rig.yaw = wrap(C.yaw);
  if (C.pitch !== null) g.rig.pitch = C.pitch;
}

/** Test only (--khan-fall): after the burst, until the rider has fallen once, no flasks, no dodging, no blows. */
function offering() {
  return !!(B.opts.khanFall && !B.khanFell && B.cur && /^mq_khan:[23]$/.test(B.cur.key));
}

/** Push the stick toward world direction (dx, dz) by turning the camera there. */
function steerDir(dx, dz, speed = 1) {
  C.yaw = yawTo(dx, dz);
  C.my = speed;
  if (g.rig.fp > 0.5) C.pitch = -0.05;
}

// ------------------------------------------------------------------ world queries

const P = () => g.player.pos;
const dist = (x, z) => hyp(x - P().x, z - P().z);
// side content (--side, side.js): a happening or a side job may stand in for the main quest; its quest
// is then the one whose objectives the plans and the watchdog read
const focusQuest = () => {
  for (const id of [B.hap, B.focus && B.focus.kind !== 'act' ? B.focus.id : null]) {
    if (!id) continue;
    const p = g.logic.active().find((q) => q.id === id);
    if (p) return p;
  }
  return null;
};
const mainQuest = () => focusQuest() ?? g.logic.active().find((q) => g.logic.data.quests[q.id].kind === 'main');
const keyNow = () => {
  const sk = sideKey();
  if (sk) return sk;
  const q = mainQuest();
  return q ? `${q.id}:${q.step}` : 'none';
};
const objectives = () => {
  const q = mainQuest();
  if (!q) return [];
  return g.logic.data.quests[q.id].steps[q.step].objectives.map((o, i) => ({ o, have: q.counts[i] ?? 0 }));
};
const enemies = () => g.combat.enc.actors;
const sameRoom = (a) => (a.room || '') === (g.player.room || '');
function potionCount() {
  let n = 0;
  for (const e of g.logic.list()) if (e.item.kind === 'consumable' && e.item.heal) n += e.count;
  return n;
}
function npcSpot(id) {
  const it = g.director.interactables.find((i) => i.id === id);
  return it ? { x: it.x, z: it.z, y: it.y } : NPC_SPOTS[id];
}

// ------------------------------------------------------------------ navigation

let surf = null;
let under = null;
function gridFor() {
  return g.player.room ? under : surf;
}

// --jitter (the swarm, tools/swarm): each run's routes move a little, by its own seed.
// A planned path's inner corners on the surface shift by up to opts.jitter metres,
// where the grid still sees a straight walk from the corner before and to the one
// after. The ends and the jump cells never move. Off (0) by default.
let jitRand = null;
function jitterPath(path, grid) {
  const J = B.opts.jitter || 0;
  if (!(J > 0) || !grid || path.length < 3) return path;
  if (!jitRand) {
    let s = (B.opts.seed ?? 1) | 0;
    jitRand = () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const out = path.map((w) => ({ ...w }));
  for (let i = 1; i < out.length - 1; i++) {
    const w = out[i];
    if (w.jump || out[i - 1].jump || out[i + 1].jump) continue;
    const a = jitRand() * TAU;
    const r = J * Math.sqrt(jitRand());
    const nx = w.x + Math.cos(a) * r;
    const nz = w.z + Math.sin(a) * r;
    if (grid.los(out[i - 1].x, out[i - 1].z, nx, nz) && grid.los(nx, nz, out[i + 1].x, out[i + 1].z)) {
      w.x = nx;
      w.z = nz;
    }
  }
  return out;
}

/** Drive toward (x, z) along a planned path. Returns when within tol. */
function* travelTo(x, z, o = {}) {
  const tol = o.tol ?? 2.5;
  // never ride for the zone edge: nothing stops a horse there
  if (!g.player.room) {
    x = clamp(x, -236, 236);
    z = clamp(z, -236, 236);
  }
  let path = null;
  let idx = 0;
  let planned = '';
  let lastX = P().x;
  let lastZ = P().z;
  let stuckClock = 0;
  let stuckN = 0;
  let escape = 0;
  let escDir = 1;
  let noPath = 0;
  let footUntil = -1;
  for (;;) {
    const p = P();
    const d = dist(x, z);
    if (d < tol) return true;
    if (o.until && o.until()) return true;
    if (o.timeout !== undefined && (o.timeout -= DT) < 0) return false;
    if (!g.player.alive) return false;
    // shot at while on the move (the chasm archers): a potion keeps you on the span
    if (g.player.hp < g.player.maxHp * 0.35) drinkIfLow();
    // put the bow away to travel (first person on the move is half blind)
    if (g.player.hand === 'ranged' && !g.player.act && B.frames % 20 === 0) C.tap.add('swap');
    // the horse: ride anything long when we have one, walk the last bit when asked
    const room = g.player.room;
    if (!room && g.player.canRide && o.mount !== 'no' && !g.player.mounted && B.t > footUntil && (o.mount === 'yes' || d > 45)) {
      const was = B.doing;
      yield* mountUp();
      B.doing = was;
      path = null;
      continue;
    }
    if (g.player.mounted && (o.mount === 'no' || (o.foot && d < 10))) {
      const was = B.doing;
      yield* dismount();
      B.doing = was;
      path = null;
      continue;
    }
    const key = (room || 'surf') + (g.player.mounted ? 'M' : 'F');
    if (!path || planned !== key) {
      const grid = gridFor();
      path = grid ? grid.path(p.x, p.z, x, z) : null;
      planned = key;
      idx = 0;
      if (!path) {
        noPath++;
        if (noPath === 1) log(`no path from ${p.x.toFixed(0)},${p.z.toFixed(0)} to ${x.toFixed(0)},${z.toFixed(0)} (${key}): going straight`);
        path = [{ x, z, jump: false }];
      } else if (!room) path = jitterPath(path, grid);
    }
    // pick the next waypoint
    const look = g.player.mounted ? 5 : 1.6;
    while (idx < path.length - 1 && hyp(path[idx].x - p.x, path[idx].z - p.z) < look) idx++;
    // skip ahead when the next one is in sight (cheap: every few frames)
    if (B.frames % 8 === 0 && idx < path.length - 1) {
      const grid = gridFor();
      if (grid && !path[idx].jump && !path[idx + 1].jump && grid.los(p.x, p.z, path[idx + 1].x, path[idx + 1].z)) idx++;
    }
    const w = path[idx];
    let dx = w.x - p.x;
    let dz = w.z - p.z;
    // past the last cells of the map: turn back in before anything else (the zone has no wall)
    if (!room && (Math.abs(p.x) > 243 || Math.abs(p.z) > 243)) {
      dx = clamp(p.x, -230, 230) - p.x;
      dz = clamp(p.z, -230, 230) - p.z;
      if (!B.edgeNoted) {
        B.edgeNoted = true;
        note(`at the zone edge ${p.x.toFixed(0)},${p.z.toFixed(0)} going to ${x.toFixed(0)},${z.toFixed(0)}: turning in`);
      }
      steerDir(dx, dz, 1);
      path = null;
      yield;
      continue;
    }
    // stuck: barely moved for a second and a half while pushing
    stuckClock += DT;
    if (stuckClock > 1.5) {
      const moved = hyp(p.x - lastX, p.z - lastZ);
      lastX = p.x;
      lastZ = p.z;
      stuckClock = 0;
      const busy = g.director.dialogue || g.menus.open || g.player.act;
      if (moved < 0.8 && !busy) {
        stuckN++;
        escape = 0.7;
        escDir = -escDir;
        if (stuckN === 3 || stuckN === 6) {
          // a wall the grid did not know: block the cell ahead and plan again
          const grid = gridFor();
          const l = hyp(dx, dz) || 1;
          // under the mound the jam is mostly bodies in a doorway: forget it soon
          if (grid) grid.block(p.x + (dx / l) * 1.5, p.z + (dz / l) * 1.5, grid.cs * 0.8, room ? 15 : 90);
          path = null;
        }
        if (stuckN === 7 && g.player.mounted && !room) {
          // the horse is wedged (rocks, trunks): get down and lead on foot for a while
          note(`horse wedged near ${p.x.toFixed(0)},${p.y.toFixed(0)},${p.z.toFixed(0)}: going on foot`);
          footUntil = B.t + 30;
          const was = B.doing;
          yield* dismount();
          B.doing = was;
          path = null;
          continue;
        }
        if (stuckN === 10) {
          note(`stuck near ${p.x.toFixed(0)},${p.y.toFixed(0)},${p.z.toFixed(0)} going to ${x.toFixed(0)},${z.toFixed(0)}`);
          shot(`stuck_${stepLabel().replace(':', '_')}`);
        }
        if (stuckN > 14) return false;
      } else if (moved > 3) stuckN = Math.max(0, stuckN - 1);
    }
    if (escape > 0) {
      escape -= DT;
      steerDir(dx, dz, 0.6);
      C.mx = escDir;
      if (!g.player.mounted && escape > 0.6) C.tap.add('jump');
      yield;
      continue;
    }
    const far = hyp(x - p.x, z - p.z);
    let sp = 1;
    if (!g.player.mounted && far < 4 && tol < 2) sp = 0.5;
    // a horse near a small target: walk it in, a canter turns too wide and orbits
    if (g.player.mounted && far < 9 && tol < 4) sp = 0.3;
    steerDir(dx, dz, sp);
    // run: on foot when the stamina allows, at the gallop on long straights
    if (!g.player.mounted) {
      if (far > 12 && g.player.stamina > g.player.maxStamina * 0.35 && !o.walk) C.hold.add('sprint');
    } else if (far > 25 && !o.canter && g.steed.stamina > 20) C.hold.add('sprint');
    // the gap in the span: run and jump
    if (w.jump || (idx + 1 < path.length && path[idx + 1].jump && hyp(path[idx].x - p.x, path[idx].z - p.z) < 3)) {
      C.hold.add('sprint');
      if (p.x > CHASM.gap.x0 - 1.4 && p.x < CHASM.gap.x0 + 0.2) C.tap.add('jump');
    }
    yield;
  }
}

function* mountUp() {
  B.doing = 'mounting';
  let whistled = -99;
  let tries = 0;
  let away = null;
  // forty seconds, and more for a horse far off: from the road camp to where a raider unhorsed him on the road north
  // of the river, 250 m, he gallops and then wades the ford, and is there in 45 s (chapter 12's ride back up)
  const far = hyp(g.steed.x - P().x, g.steed.z - P().z);
  for (let k = 0; k < 60 * (40 + far / 5); k++) {
    if (g.player.mounted || !g.player.canRide || g.player.room) return;
    const s = g.steed;
    const d = hyp(s.x - P().x, s.z - P().z);
    const pr = g.director.prompt;
    if (away) {
      // out of the prompt's reach and a few metres more: whistle the horse over
      if (hyp(P().x - away.x, P().z - away.z) < away.r) {
        steerDir(P().x - away.x || 1, P().z - away.z, 0.7);
        yield;
        continue;
      }
      away = null;
      C.tap.add('whistle');
      whistled = B.t;
      yield;
      continue;
    }
    const off = g.riding.offer && !g.riding.busy ? g.riding.offer : null;
    if (T && (pr || off) && d < 6 && g.hud.horseBtn === 'interact') {
      // by touch the horse button beside the horse is "interact", and an NPC's prompt or a race post takes that
      // first (the whistle key is turned into a mount only after them): walk out of their reach, then mount
      if (pr) T.finding('game', 'horse button talks instead of mounting', `the prompt '${pr.text}' is up; the horse button sends interact`);
      else T.finding('game', `horse button would start ${off.kind} '${off.name}' instead of mounting`, `offer ${off.id} in reach`);
      const it = pr ? g.director.byId && g.director.byId.get(pr.id) : null;
      away = it ? { x: it.x, z: it.z, r: (it.radius ?? 3) + 5 } : { x: off.x, z: off.z, r: off.kind === 'kokpar' ? 34 : 10 };
      B.walkedOff = (B.walkedOff ?? 0) + 1;
      yield;
      continue;
    }
    if (d < 3.0) {
      // the horse button beside the horse mounts (even next to an NPC's prompt)
      if (k % 20 === 0) {
        C.tap.add('whistle');
        tries++;
        if (tries > 8) {
          note('could not mount the horse beside it');
          return;
        }
      }
    } else {
      // he has come as near as a horse can (the rider stands where a horse cannot go: a crag's top): walk to him
      const coming = g.horseSense && g.horseSense.mind && g.horseSense.mind.coming;
      if (whistled > -50 && B.t - whistled > 3 && !coming && Math.abs(s.speed) < 0.5 && d > 6) {
        B.walkedToHorse = (B.walkedToHorse ?? 0) + 1;
        yield* travelTo(s.x, s.z, { mount: 'no', tol: 2.6, timeout: 90 });
        B.doing = 'mounting';
        whistled = B.t;
        continue;
      }
      if (B.t - whistled > 8 && d > 6) {
        C.tap.add('whistle');
        whistled = B.t;
      }
      if (d < 14) steerDir(s.x - P().x, s.z - P().z, d < 5 ? 0.5 : 1);
    }
    yield;
  }
  const s = g.steed, mind = g.horseSense && g.horseSense.mind;
  note(`horse never came to the whistle (he is at ${s.x.toFixed(0)},${s.y.toFixed(1)},${s.z.toFixed(0)}, ${hyp(s.x - P().x, s.z - P().z).toFixed(0)} m off, ${mind ? mind.act : '?'}, water ${g.world.wade(s.x, s.z).toFixed(1)})`);
}

/**
 * Chapter 6's climb (order 6.1): to the eyrie's foot, on foot; walk at the crag and jump at the low lip, then the
 * way up (climb.ts wayUp) on the stick and jump until he stands on top (tests/climb.test.ts's bot, on the page).
 */
function* climbEyrie() {
  yield* travelTo(EYRIE.x + 6, EYRIE.z + 5, { tol: 3 });
  yield* dismount();
  B.doing = 'climbing to the eyrie';
  const c = g.climbing.climber;
  for (let k = 0; k < 60 * 90 && !g.logic.hasFlag('climb:eyrie'); k++) {
    C.mx = C.my = 0;
    if (c.on) {
      if (c.mode === 'hang' && c.hold) {
        const w = wayUp(c.hold);
        const p = lipAt(c.hold.ledge, c.hold.s);
        const along = Math.cos(g.rig.yaw) * p.tx - Math.sin(g.rig.yaw) * p.tz;
        C.mx = w.side * (along < 0 ? -1 : 1);
        C.my = w.up;
        C.yaw = g.rig.yaw;
        if (w.jump) C.tap.add('jump');
      }
    } else {
      const d = dist(EYRIE.x, EYRIE.z);
      steerDir(EYRIE.x - P().x, EYRIE.z - P().z, 0.6);
      if (d < EYRIE.r + 0.9 && g.player.body.grounded) C.tap.add('jump');
    }
    yield;
  }
}

/**
 * Chapter 8's circle (order 6.7, the puzzle of 6.1a): at each Watcher, on foot, press until its hand's shadow would
 * fall on its mark as the sun goes down (SHADOW_HOUR), as tests/puzzles.test.ts does; then let the sun go down,
 * resting to the next dusk if this one has gone.
 */
function* circleShadows() {
  const W = g.puzzles.all.circle;
  const turned = () => W.watchers.every((w, i) => W.onMark(i, SHADOW_HOUR));
  if (!turned()) {
    yield* travelTo(CIRCLE.x - CIRCLE.r - 6, CIRCLE.z, { tol: 4 });
    if (g.player.mounted) yield* dismount();
    for (let i = 0; i < W.watchers.length; i++) {
      const w = W.watchers[i];
      for (let k = 0; k < 10 && !W.onMark(i, SHADOW_HOUR); k++) {
        B.doing = `the circle: turning Watcher ${i + 1}`;
        yield* travelTo(w.x + 0.8, w.z, { tol: 0.7, foot: true, mount: 'no' });
        let t = 0;
        for (; t < 180 && g.puzzles.prompt() !== 'Turn the Watcher'; t++) {
          steerDir(w.x - P().x, w.z - P().z, 0.25);
          yield;
        }
        if (t >= 180) note(`Watcher ${i + 1}: no prompt at ${P().x.toFixed(1)},${P().z.toFixed(1)}`);
        C.tap.add('interact');
        yield* wait(0.4);
      }
    }
    log(`the circle: the three turned (${turned() ? 'on their marks' : 'NOT on their marks'})`);
  }
  for (let tries = 0; tries < 3 && !g.logic.hasFlag('puzzle:circle'); tries++) {
    const h = g.world.sky.hour;
    if (h > SHADOW_HOUR + 0.6 || h < 5) yield* restUntil('day');
    if (g.world.sky.hour < SHADOW_HOUR - 0.6) yield* restUntil('dusk');
    B.doing = 'the circle: waiting for the low sun';
    for (let k = 0; k < 60 * 90 && !g.logic.hasFlag('puzzle:circle') && g.world.sky.hour < SHADOW_HOUR + 0.6; k++) yield;
  }
}

/** Chapter 8's Captain (order 6.7): the horse will not go in among the Watchers; get down outside, go in on foot. */
function* captainOnFoot(first) {
  if (dist(CIRCLE.x, CIRCLE.z) > CIRCLE.r) {
    yield* travelTo(CIRCLE.x - CIRCLE.r - 5, CIRCLE.z, { tol: 4 });
    if (g.player.mounted) yield* dismount();
    yield* travelTo(CIRCLE.x - 4, CIRCLE.z, { tol: 2, foot: true, mount: 'no' });
  }
  yield* hunt(first, [{ x: CIRCLE.x, z: CIRCLE.z, r: 6 }], { phases: ['dusk', 'night'] });
}

/** The move up (order 6.6, chapter 8's end): on point, a little ahead of the flock at its pace, a stray ridden round on her far side. */
function* moveUpRide() {
  let thr = 0.3;
  const skip = new Map();
  let chase = null;
  let chaseT = 0;
  for (let k = 0; k < 60 * 60 * 30 && !g.logic.hasFlag('move:up'); k++) {
    const m = g.moveUp;
    if (!m) {
      B.doing = 'the move up: waiting for it to begin';
      yield;
      continue;
    }
    if (!g.player.mounted && g.player.canRide) {
      yield* mountUp();
      continue;
    }
    const mid = m.middle();
    // a stray ridden after for 12 s and not brought back (a yurt or a bank between) is left for 30 s
    const strays = m.sheep.filter((s) => s.state === 'flock' && hyp(s.a.x - mid.x, s.a.z - mid.z) > 14 && !(skip.get(s.id) > B.t));
    let tx, tz, pace;
    if (strays.length) {
      const s = strays.sort((a, b) => hyp(b.a.x - mid.x, b.a.z - mid.z) - hyp(a.a.x - mid.x, a.a.z - mid.z))[0];
      if (s.id !== chase) {
        chase = s.id;
        chaseT = B.t;
      } else if (B.t - chaseT > 12) {
        skip.set(s.id, B.t + 30);
        chase = null;
      }
      const dx = s.a.x - mid.x, dz = s.a.z - mid.z, d = hyp(dx, dz) || 1;
      tx = s.a.x + (dx / d) * 8;
      tz = s.a.z + (dz / d) * 8;
      pace = 4.5;
      B.doing = 'the move up: bringing back a stray';
    } else {
      const i = Math.min(m.length, Math.round(m.flockAlong()) + 18);
      tx = m.route[i].x;
      tz = m.route[i].z;
      pace = 2.2;
      B.doing = `the move up: on point, ${Math.round(m.lead)} of ${Math.round(m.length)} m`;
    }
    const d = dist(tx, tz);
    const sp = Math.abs(g.steed.speed);
    thr = clamp(thr + (d < 1.5 ? -0.05 : sp < pace ? 0.02 : -0.02), 0, 1);
    C.my = thr;
    if (d >= 1.5) C.yaw = yawTo(tx - P().x, tz - P().z);
    yield;
  }
  if (g.logic.hasFlag('move:up')) log(`the move up: arrived ${g.logic.kept('moveUp:arrived')?.split(',').length ?? 0}, lost ${g.logic.kept('moveUp:lost') || 'none'}`);
}

/** Chapter 8's last beat: get down at the high camp and pitch the yurt from the bag (as a player does). */
function* pitchHigh() {
  const spots = [[18, 14], [-20, 16], [12, -24], [-24, -12], [28, 0]];
  for (const [ox, oz] of spots) {
    if (g.logic.hasFlag('yurt:high')) return;
    B.doing = 'pitching the yurt at the high camp';
    yield* travelTo(SITE.high.x + ox, SITE.high.z + oz, { tol: 2 });
    // (not in a fight: whatever has turned on him is seen off first)
    if (g.combat.inCombat) yield* fightUntilClear(40, 60);
    if (g.player.mounted) yield* dismount();
    yield* wait(0.5);
    // (the bag opened and its button pressed in one frame: the bot's own bag handling closes a panel it did not open)
    g.menus.show('bag');
    const b = document.querySelector('[data-a="pitch"]');
    if (!b) {
      note('no pitch button in the bag');
      g.menus.close();
      continue;
    }
    uiTap(b, 'pitch your yurt here');
    yield* wait(0.5);
    if (g.menus.yurtNote) log(`pitch refused: ${g.menus.yurtNote}`);
    if (g.menus.open) g.menus.close();
    yield* wait(0.5);
  }
}

/** Chapter 9 (order 7.1): wait where a beat is had until the quest moves on. */
function* waitBeat(key, what, x, z) {
  if (x !== undefined && dist(x, z) > 12) yield* travelTo(x, z, { tol: 8 });
  for (let k = 0; k < 60 * 300 && keyNow() === key; k++) {
    B.doing = what;
    yield;
  }
}

/** Chapter 9's bout: on foot in the ring, against Qaisar, until he yields. */
function* bout() {
  yield* travelTo(FEAST.ring.x - FEAST.ring.r - 4, FEAST.ring.z, { tol: 3 });
  if (g.player.mounted) yield* dismount();
  yield* hunt({ type: 'kill', group: 'feast_champion', count: 1 }, [{ x: FEAST.ring.x, z: FEAST.ring.z, r: 4 }]);
}

/** Chapter 9's bolt: turn him round against his line and hold him there until he comes back to the hand. */
function* boltRound() {
  const key = keyNow();
  for (let k = 0; k < 60 * 90 && keyNow() === key; k++) {
    B.doing = 'he bolts: bringing him round';
    if (!g.player.mounted) {
      yield;
      continue;
    }
    // turn him round, against the line he bolts on
    const by = g.feast.boltYaw + Math.PI;
    C.yaw = yawTo(Math.sin(by), Math.cos(by));
    C.my = 1;
    yield;
  }
}

// ------------------------------------------------------------------ chapters 7, 13 and 14 (the drives, the gold)

/** One frame in the saddle toward (tx, tz) at about `pace` m/s: the gallop at 12 and over, else the stick eased to it. */
function paceFrame(tx, tz, pace, st) {
  const d = dist(tx, tz);
  if (d > 1) C.yaw = yawTo(tx - P().x, tz - P().z);
  if (pace >= 12) {
    C.my = 1;
    C.hold.add('sprint');
    return d;
  }
  const sp = Math.abs(g.steed.speed);
  st.thr = clamp(st.thr + (sp < pace ? 0.02 : -0.02), 0.05, 1);
  C.my = d < 1 ? 0 : st.thr;
  return d;
}

/**
 * Chapter 1's drive (order 4.2): the corner's job played onward (src/play/corner-job.ts), the flock over the ford,
 * through Marat's fold and up the road into the corral. Herded by tools/job/herder.js (as tests/chapter1.test.ts
 * does under node) in two legs, the fold's gate and then the corral's; the mare steered by the stick as
 * tools/job/page.js steers her. A drive begun again (rule 6) begins the herding again.
 */
function* roadDrive() {
  const key = keyNow();
  for (let k = 0; k < 60 * 30 && keyNow() === key && !(g.job && g.job.job.onward && g.job.job.drive.state === 'run'); k++) {
    B.doing = 'the drive: waiting for the flock';
    yield;
  }
  if (!g.job) return;
  const J = g.job.job;
  const W = g.world;
  const SOLIDS = 2 | 64 | 128 | 16;
  const base = {
    water: (x, z) => W.wade(x, z),
    deck: (x, z) => W.props.deckAt(x, z) !== undefined,
    solid: (x, z, r) => g.physics.overlapsCapsule(x, W.ground(x, z) + 0.2, z, r, 1.6, SOLIDS),
  };
  let legs = null, leg = 'A', lastN = 0, lastT = B.t, tries = -1;
  while (keyNow() === key) {
    if (!g.player.alive) {
      yield;
      continue;
    }
    if (!g.player.mounted) {
      yield* mountUp();
      continue;
    }
    if (J.drive.state !== 'run') {
      B.doing = 'the drive: ' + J.drive.state;
      C.my = 0;
      yield;
      continue;
    }
    if (tries !== J.drive.retries) {
      tries = J.drive.retries;
      legs = {
        A: createHerder({ ...base, gate: J.places.fold, ford: J.places.ford }, { keep: 5.5 }),
        B: createHerder({ ...base, gate: J.places.gate, ford: null, box: { x0: -45, z0: 78, nx: 95, nz: 50 } }, { keep: 5.5 }),
      };
      leg = 'A';
      lastT = B.t;
    }
    const F0 = J.fold, G1 = J.drive.gate;
    const nf = J.sheep.filter((a) => !a.out && (F0.through.has(a.id) || G1.through.has(a.id))).length;
    if (nf !== lastN) {
      lastN = nf;
      lastT = B.t;
    }
    if (leg === 'A') {
      const left = J.sheep.filter((a) => !a.out && !F0.through.has(a.id) && !G1.through.has(a.id)).length;
      if (left === 0 || (nf >= 10 && B.t - lastT > 40)) {
        leg = 'B';
        log(`the drive: ${nf} through Marat's fold at ${J.time.toFixed(0)} s, on up the road`);
      }
    }
    const sheep = J.sheep.map((a) => leg === 'A'
      ? { id: a.id, x: a.x, z: a.z, through: F0.through.has(a.id) || G1.through.has(a.id), out: a.out, panic: a.panic }
      : { id: a.id, x: a.x, z: a.z, through: G1.through.has(a.id), out: a.out || !(F0.through.has(a.id) || G1.through.has(a.id) || a.z < J.places.fold.z - 2), panic: a.panic });
    const r = { x: P().x, z: P().z };
    const cmd = legs[leg].tick({ dt: DT, rider: r, sheep });
    const dx = cmd.x - r.x, dz = cmd.z - r.z, d = hyp(dx, dz);
    const s = g.steed;
    B.doing = `the drive (${leg}): ${cmd.mode}, ${nf} through the fold, ${J.result().through} in the corral`;
    if (d > 0.3 && cmd.speed > 0.02) {
      const top = 8.6 * (s.speedMul || 1);
      let speed = cmd.speed;
      // checked to come round when the way is behind her
      if (Math.abs(wrap(Math.atan2(dx, dz) - s.yaw)) > 1.2) speed = Math.min(speed, 1.5);
      C.yaw = yawTo(dx, dz);
      C.my = Math.min(1, speed / top);
    } else C.my = 0;
    yield;
  }
}

/** Ride a planned path to (x, z) at the pace `paceFn` gives (the mares home behind him). */
function* paceRide(x, z, paceFn, o = {}) {
  const st = { thr: 0.3 };
  let path = null, idx = 0, replan = 0;
  let lastX = P().x, lastZ = P().z, stillT = 0;
  for (let k = 0; k < 60 * 60 * 20; k++) {
    if (o.until && o.until()) return true;
    if (!g.player.alive) {
      yield;
      continue;
    }
    if (!g.player.mounted) {
      if (g.player.canRide && !g.player.room) yield* mountUp();
      else yield;
      path = null;
      continue;
    }
    if (dist(x, z) < (o.tol ?? 4)) return true;
    if (!path || B.t > replan) {
      const grid = gridFor();
      path = (grid && grid.path(P().x, P().z, x, z)) || [{ x, z }];
      idx = 0;
      replan = B.t + 8;
    }
    while (idx < path.length - 1 && hyp(path[idx].x - P().x, path[idx].z - P().z) < 5) idx++;
    paceFrame(path[idx].x, path[idx].z, paceFn(), st);
    // wedged: a moment's turn aside and a new plan
    stillT += DT;
    if (stillT > 3) {
      if (hyp(P().x - lastX, P().z - lastZ) < 1 && paceFn() > 0.5) {
        const grid = gridFor();
        const w = path[idx];
        const l = hyp(w.x - P().x, w.z - P().z) || 1;
        if (grid) grid.block(P().x + ((w.x - P().x) / l) * 2, P().z + ((w.z - P().z) / l) * 2, grid.cs * 0.8, 60);
        path = null;
        for (let j = 0; j < 40; j++) {
          C.my = 0.6;
          C.mx = 1;
          yield;
        }
      }
      lastX = P().x;
      lastZ = P().z;
      stillT = 0;
    }
    yield;
  }
  return false;
}

/**
 * A drive in the pressure field (chapter 7's mares, chapter 14's herd), as the node tests' bots play it: ride wide
 * round to the head of the drive at the gallop, then come back at it through its middle at a canter, past its riders,
 * and again. `job` has beat and middle(); `ahead()` the animals still driven; `riders()` those behind them.
 */
function* drivePasses(job, beat, ahead, riders, off, behind, what) {
  let phase = 'round';
  const st = { thr: 0.6 };
  for (let k = 0; k < 60 * 60 * 30 && job.beat === beat; k++) {
    if (!g.player.alive) {
      yield;
      continue;
    }
    if (!g.player.mounted) {
      yield* mountUp();
      continue;
    }
    const left = ahead();
    const rs = riders();
    if (!left.length || !rs.length) {
      yield;
      continue;
    }
    const mid = job.middle();
    const rx = rs.reduce((s, q) => s + q.x, 0) / rs.length, rz = rs.reduce((s, q) => s + q.z, 0) / rs.length;
    const hd = hyp(mid.x - rx, mid.z - rz) || 1, fx = (mid.x - rx) / hd, fz = (mid.z - rz) / hd;
    const along = (P().x - mid.x) * fx + (P().z - mid.z) * fz, across = (P().x - mid.x) * -fz + (P().z - mid.z) * fx;
    if (phase === 'round') {
      const side = across >= 0 ? 1 : -1;
      const tx = mid.x + fx * 22 + -fz * off * side, tz = mid.z + fz * 22 + fx * off * side;
      if (paceFrame(tx, tz, 15, st) < 5 || (along > 18 && Math.abs(across) < off + 4)) phase = 'at';
    } else {
      let near = left[0];
      for (const m of left) if (dist(m.x, m.z) < dist(near.x, near.z)) near = m;
      paceFrame(near.x - fx * 4, near.z - fz * 4, 8.6, st);
      if (along < -behind - 8) phase = 'round';
    }
    B.doing = `${what}: ${phase}, ${left.length} still driven`;
    yield;
  }
}

/** Tap interact on foot near (x, z) until `ok()` (the beat moved on), coming at it from a few sides. */
function* actAt(x, z, ok, what) {
  const sides = [[0, 1.4], [1.4, 0], [0, -1.4], [-1.4, 0], [1, 1], [-1, -1]];
  for (let i = 0; i < sides.length * 2 && !ok(); i++) {
    const [ox, oz] = sides[i % sides.length];
    B.doing = what;
    yield* travelTo(x + ox, z + oz, { tol: 0.8, foot: true, mount: 'no' });
    if (g.player.mounted) yield* dismount();
    for (let k = 0; k < 30 && !ok(); k++) {
      if (k % 10 === 0) C.tap.add('interact');
      yield;
    }
  }
  if (!ok()) note(`${what}: never took at ${P().x.toFixed(1)},${P().z.toFixed(1)}`);
}

/** Chapter 7 (order 6.5): the stolen mares, beat by beat (src/play/mares.ts). */
function* maresBeat(first) {
  const M = g.mares;
  const key = keyNow();
  const beat = M.beat;
  switch (beat) {
    case 'night':
      yield* restUntil('night');
      for (let k = 0; k < 60 * 30 && keyNow() === key; k++) yield;
      return;
    case 'chase':
      // east along the floor to the drive, planned again as it moves
      while (M.beat === 'chase') {
        const mid = M.middle();
        B.doing = `the chase: ${dist(mid.x, mid.z).toFixed(0)} m to the drive`;
        yield* travelTo(mid.x, mid.z, { tol: MARES_TUNE.catchR - 10, mount: 'yes', timeout: 3, until: () => M.beat !== 'chase' });
      }
      return;
    case 'drive': {
      const t0 = B.t;
      yield* drivePasses(M, 'drive', () => M.mares.filter((m) => m.state === 'driven'), () => M.raiders, 30, MARES_TUNE.behind, 'the drive');
      log(`the drive: ${M.turned} turned, ${M.kept} kept, try ${M.tries}, ${Math.round(B.t - t0)} s`);
      return;
    }
    case 'follow':
      yield* travelTo(MARES_AT.camp.x, MARES_AT.camp.z, { tol: MARES_AT.campR - 6, until: () => M.beat !== 'follow' });
      return;
    case 'picket': {
      // the wolves first, then each mare cut loose on foot
      if (first && first.type === 'kill') yield* hunt(first, [{ x: 196, z: -6, r: 8 }, { x: MARES_AT.picket.x, z: MARES_AT.picket.z, r: 6 }]);
      for (let n = 0; n < 20 && M.beat === 'picket'; n++) {
        const tied = M.mares.filter((m) => m.state === 'tied').sort((a, b) => dist(a.x, a.z) - dist(b.x, b.z));
        if (!tied.length) {
          // all loose: the wolves are what is left
          yield* hunt({ type: 'kill', group: 'mares_wolves' }, [{ x: 196, z: -6, r: 8 }], { until: () => M.beat !== 'picket' });
          break;
        }
        const m = tied[0];
        const n0 = tied.length;
        yield* actAt(m.x, m.z, () => M.mares.filter((q) => q.state === 'tied').length < n0 || M.beat !== 'picket', `the picket: cutting ${m.name} loose`);
      }
      return;
    }
    case 'karabas':
      // he comes at you on his horse (a raider is a rider): meet him in the saddle; on foot he keeps out of reach
      yield* hunt({ type: 'kill', group: 'mares_karabas' }, [{ x: 180, z: -14, r: 6 }], { mounted: true });
      return;
    case 'tent':
      yield* actAt(MARES_AT.tent.x, MARES_AT.tent.z, () => M.beat !== 'tent', 'searching his tent');
      return;
    case 'home': {
      // in the saddle: a loose mare follows a rider who comes within MARES_TUNE.followR. Ride by each one not yet
      // with him (along the picket line too), then home at a trot, and back for any that falls behind
      const C0 = MARES_AT.corral;
      const out = () => M.mares.filter((m) => m.state === 'loose' && hyp(m.x - C0.x, m.z - C0.z) > MARES_AT.homeR - 3);
      const reachR = MARES_TUNE.followR - 4;
      for (let k = 0; k < 400 && M.beat === 'home'; k++) {
        if (!g.player.mounted) {
          yield* mountUp();
          continue;
        }
        const far = out().filter((m) => dist(m.x, m.z) > reachR).sort((a, b) => dist(a.x, a.z) - dist(b.x, b.z));
        if (far.length) {
          const m = far[0];
          B.doing = `the mares home: back for ${m.name} (${out().length} out)`;
          yield* paceRide(m.x, m.z, () => (dist(m.x, m.z) > 30 ? 8 : 3), { tol: reachR - 6, until: () => M.beat !== 'home' || dist(m.x, m.z) < reachR - 6 });
        } else {
          B.doing = `the mares home: ${out().length} behind him`;
          // the slowest pace that still draws them, so none is left on a turn
          yield* paceRide(C0.x, C0.z, () => 3.5, { tol: 4, until: () => M.beat !== 'home' || out().some((q) => dist(q.x, q.z) > reachR) });
        }
        yield;
      }
      return;
    }
    default:
      B.doing = 'chapter 7: beat ' + beat;
      yield;
  }
}

/** Chapter 13 (order 8.1): the gold, beat by beat (src/play/gold.ts, staged by endgame-job.ts). */
function* goldBeat() {
  const G = g.endgame.gold;
  const beat = G.beat;
  switch (beat) {
    case 'ride':
      yield* travelTo(GOLD_AT.camp.x, GOLD_AT.camp.z, { tol: GOLD_AT.campR - 6, mount: 'yes', until: () => G.beat !== 'ride' });
      return;
    case 'parley':
      yield* actAt(GOLD_AT.karabas.x + 3, GOLD_AT.karabas.z + 3, () => G.beat !== 'parley' || !!g.director.dialogue, 'the parley: speaking with Karabas');
      for (let k = 0; k < 60 * 60 && (g.director.dialogue || G.beat === 'parley'); k++) yield;
      return;
    case 'carry':
      yield* travelTo(GOLD_AT.door.x, GOLD_AT.door.z + 8, { tol: GOLD_AT.carryR - 6, mount: 'yes', until: () => G.beat !== 'carry' });
      return;
    case 'door':
      // on foot at the door: the dead come three times (a run that starts at the door's step rides there first)
      if (dist(GOLD_AT.door.x, GOLD_AT.door.z) > GOLD_AT.doorR - 4) {
        yield* travelTo(GOLD_AT.door.x, GOLD_AT.door.z + 6, { tol: 4, until: () => G.beat !== 'door' });
      }
      if (g.player.mounted) yield* dismount();
      yield* hunt({ pred: (a) => a.group.startsWith('gold_wave') }, [{ x: GOLD_AT.door.x, z: GOLD_AT.door.z + 6, r: 6 }]);
      return;
    case 'ridge':
      yield* waitBeat(keyNow(), 'watching the ridge');
      return;
    default:
      B.doing = 'chapter 13: beat ' + beat;
      yield;
  }
}

/** Chapter 14 (order 8.2): the empty meadow, beat by beat (src/play/meadow.ts, staged by endgame-job.ts). */
function* meadowBeat() {
  const M = g.endgame.meadow;
  const beat = M.beat;
  switch (beat) {
    case 'night':
      yield* restUntil('night');
      for (let k = 0; k < 60 * 30 && M.beat === 'night'; k++) yield;
      return;
    case 'up':
      while (M.beat === 'up') {
        const mid = M.middle();
        B.doing = `up to the herd: ${dist(mid.x, mid.z).toFixed(0)} m`;
        yield* travelTo(mid.x, mid.z, { tol: MEADOW_AT.upR - 15, mount: 'yes', timeout: 5, until: () => M.beat !== 'up' });
      }
      return;
    case 'drive': {
      const t0 = B.t;
      yield* drivePasses(M, 'drive', () => M.herd.filter((h) => h.state === 'herd' && h.kind !== 'stallion'), () => M.host, 16, MEADOW_TUNE.behind, 'the herd');
      log(`the herd: ${M.counts().turned} of ${M.counts().all} turned, try ${M.tries}, ${Math.round(B.t - t0)} s`);
      return;
    }
    case 'door':
      yield* travelTo(MEADOW_AT.door.x, MEADOW_AT.door.z + 20, { tol: 6, mount: 'yes', until: () => M.beat !== 'door' });
      for (let k = 0; k < 60 * 30 && M.beat === 'door'; k++) {
        B.doing = 'at the mound door';
        yield;
      }
      return;
    default:
      B.doing = 'chapter 14: beat ' + beat;
      yield;
  }
}

/**
 * Chapter 10's ride past (order 7.2): in the saddle by the Host's line, not striking, until he stands for them. It
 * stays about 12 m off the nearest rider of the Host on its line, and lets the file go by.
 */
function* hostBeside() {
  const key = keyNow();
  if (g.world.sky.phase !== 'night') yield* restUntil('night');
  for (let k = 0; k < 60 * 400 && keyNow() === key; k++) {
    if (!g.player.mounted) {
      yield* mountUp();
      continue;
    }
    let best = null;
    let bd = 1e9;
    for (const a of enemies()) {
      if (!a.alive || a.hidden || a.def.archetype !== 'ghostRider' || a.def.tier === 'elite') continue;
      const d = dist(a.x, a.z);
      if (d < bd) {
        bd = d;
        best = a;
      }
    }
    B.doing = `beside the Host: ${g.seals.ridge.heldT.toFixed(1)} s, nearest ${best ? bd.toFixed(0) + ' m' : 'none'}`;
    if (!best) steerDir(-150 - P().x, -74 - P().z, dist(-150, -74) > 8 ? 0.6 : 0);
    else if (bd > 16) steerDir(best.x - P().x, best.z - P().z, bd > 40 ? 1 : 0.4);
    else C.my = 0;
    yield;
  }
}

/**
 * Chapter 11's escort (order 7.3): ride to Saule at the fire, then on to the Veil at a pace she keeps; any outrider
 * of the Host near her is met in passes; she thrown, back to her at the fire.
 */
function* verseEscort() {
  const key = keyNow();
  const V = g.seals.verse;
  const S = V.saule;
  const seenOut = new Set();
  const doneOut = new Set();
  let lastProgress = 0;
  let way = null, wi = 0, wayT = 0;
  for (let k = 0; k < 60 * 600 && keyNow() === key; k++) {
    if (!g.player.mounted) {
      yield* mountUp();
      continue;
    }
    let foe = null;
    let fd = 1e9;
    // what became of the outriders: laid by a pass, or gone
    for (const a of enemies()) {
      if (a.group !== VERSE.outriders.group || !a.alive || seenOut.has(a) || doneOut.has(a)) continue;
      seenOut.add(a);
      log(`escort: an outrider out at ${dist(a.x, a.z).toFixed(0)} m`);
    }
    for (const a of seenOut) {
      if (a.alive && enemies().includes(a)) continue;
      seenOut.delete(a);
      doneOut.add(a);
      log(`escort: an outrider ${a.alive ? 'gone' : 'laid'} (${dist(a.x, a.z).toFixed(0)} m off, Saule ${hyp(a.x - S.x, a.z - S.z).toFixed(0)} m from it)`);
    }
    if (V.waiting && V.progress === 0 && lastProgress > 0.05) log('escort: Saule thrown, back to the fire');
    lastProgress = V.progress;
    for (const a of enemies()) {
      if (!a.alive || !a.mounted || a.group !== VERSE.outriders.group) continue;
      const d = hyp(a.x - S.x, a.z - S.z);
      if (d < fd) {
        fd = d;
        foe = a;
      }
    }
    const ds = dist(S.x, S.z);
    B.doing = `escort: Saule ${ds.toFixed(0)} m${V.waiting ? ' (waiting)' : ''}, ${(V.progress * 100).toFixed(0)}% across${foe ? `, outrider ${fd.toFixed(0)} m from her` : ''}`;
    if (foe && fd < 45) passFrame(foe);
    else if (V.waiting) steerDir(S.x - P().x, S.z - P().z, ds > 30 ? 1 : 0.5);
    else if (ds > 10) steerDir(S.x - P().x, S.z - P().z, 0.6);
    else {
      // on to the Veil by the ground a horse will take (a fight with the night's ghosts can leave the straight line
      // over a drop he balks at): the way planned again every few seconds
      if (!way || (wayT -= DT) < 0) {
        const grid = gridFor();
        way = grid ? grid.path(P().x, P().z, VERSE.veil.x, VERSE.veil.z) : null;
        wi = 0;
        wayT = 4;
      }
      while (way && wi < way.length - 1 && hyp(way[wi].x - P().x, way[wi].z - P().z) < 5) wi++;
      const w = way ? way[wi] : VERSE.veil;
      steerDir(w.x - P().x, w.z - P().z, 0.55);
    }
    yield;
  }
}

/** Chapter 11's climb (order 7.3): on foot behind the Veil, waiting on the hold below each reach for a gust. */
function* climbVeil() {
  const key = keyNow();
  const R = g.climbing.routes.find((r) => r.id === 'veil');
  const F = R.foot;
  if (g.player.mounted) {
    yield* travelTo(VERSE.foot.x, VERSE.foot.z, { tol: 3 });
    yield* dismount();
  }
  yield* travelTo(F.x, F.z, { tol: 0.8, foot: true, mount: 'no' });
  const c = g.climbing.climber;
  const first = R.ledges[0];
  const fx = (first.ax + first.bx) / 2;
  const fz = (first.az + first.bz) / 2 + 0.5;
  let waited = 0;
  for (let k = 0; k < 60 * 240 && keyNow() === key; k++) {
    C.mx = C.my = 0;
    if (c.on) {
      if (c.mode === 'hang' && c.hold) {
        const w = wayUp(c.hold);
        const p = lipAt(c.hold.ledge, c.hold.s);
        const along = Math.cos(g.rig.yaw) * p.tx - Math.sin(g.rig.yaw) * p.tz;
        C.mx = w.side * (along < 0 ? -1 : 1);
        C.my = w.up;
        C.yaw = g.rig.yaw;
        if (w.jump) C.tap.add('jump');
        if (!w.jump && !w.side && !w.up) waited += DT;
      }
    } else {
      const d = dist(fx, fz);
      steerDir(fx - P().x, fz - P().z, d > 0.3 ? 0.4 : 0);
      if (d < 0.9 && g.player.body.grounded && WATER.parted) C.tap.add('jump');
      else if (d < 0.9) waited += DT;
    }
    B.doing = `behind the Veil: ${c.hold ? c.hold.ledge.id : 'at the foot'}, the water ${WATER.parted ? 'parted' : 'shut'}, waited ${waited.toFixed(1)} s`;
    yield;
  }
}

/** Chapter 11's verse: on foot at the stone at the top until it is read. */
function* readVerse() {
  const key = keyNow();
  for (let k = 0; k < 60 * 30 && keyNow() === key; k++) {
    B.doing = 'reading the verse';
    const d = dist(VERSE.read.x, VERSE.read.z);
    steerDir(VERSE.read.x - P().x, VERSE.read.z - P().z, d > 1 ? 0.3 : 0);
    yield;
  }
}

/** Chapter 11's end: down from the shelf and back to Saule at the pool. */
function* backToSaule() {
  const key = keyNow();
  const S = g.seals.verse.saule;
  let wp = 0;
  for (let k = 0; k < 60 * 120 && keyNow() === key; k++) {
    B.doing = `back down to Saule: ${dist(S.x, S.z).toFixed(0)} m`;
    if (g.climbing.climber.on) {
      C.tap.add('crouch');
      yield;
      continue;
    }
    // the way down: east along the shelf and down the slope beyond it (VERSE.down), then to her
    // (never back up the way: on from the nearest waypoint, and straight to her once down by the pool)
    let near = 0;
    for (let i = 1; i < VERSE.down.length; i++) if (dist(VERSE.down[i].x, VERSE.down[i].z) < dist(VERSE.down[near].x, VERSE.down[near].z)) near = i;
    wp = Math.max(wp, near);
    while (wp < VERSE.down.length && dist(VERSE.down[wp].x, VERSE.down[wp].z) < 2.5) wp++;
    const t = wp < VERSE.down.length && P().y > 50 ? VERSE.down[wp] : S;
    steerDir(t.x - P().x, t.z - P().z, 0.45);
    yield;
  }
}

/**
 * Chapter 12's move down (order 7.7): tell the elder the crossing (--via, the bridge unless asked), then bring the camp
 * down as tools/move/page.js does, steered by the move's own drover (tools/move/drover.js): rope loads at the high
 * camp, then keep the back of the herd to the road camp.
 */
function* moveDown() {
  const via = B.opts.via === 'ford' ? 'ford' : 'bridge';
  const key = keyNow();
  for (let n = 0; n < 4 && !g.move && keyNow() === key; n++) {
    if (!['bridge', 'ford'].some((v) => g.logic.hasFlag('move:via:' + v))) yield* talkTo('elder', 'via:' + via);
    for (let k = 0; k < 60 * 5 && !g.move; k++) {
      B.doing = 'the move down: waiting for it to begin';
      yield;
    }
  }
  if (!g.move) return note('the move down never began');
  const J = g.move.job;
  log(`the move down by the ${J.route.via}, ${J.route.length} m`);
  const drover = createDrover(J.route, {});
  let thr = 0.3, remountT = -99;
  for (let k = 0; k < 60 * 60 * 40 && keyNow() === key && J.phase !== 'done'; k++) {
    if (!g.player.mounted && g.player.canRide && hyp(g.steed.x - P().x, g.steed.z - P().z) < 3) {
      g.player.mount();
      yield;
      continue;
    }
    // unhorsed (a raider on the road), he whistles his horse up and mounts, not drives the herd on foot (the chain's
    // ford run walked 240 m to the road camp and left the horse north of the river)
    if (!g.player.mounted && g.player.canRide && J.phase === 'road' && B.t - remountT > 60) {
      remountT = B.t;
      yield* mountUp();
      continue;
    }
    const taken = new Set(J.riders.map((q) => q.load));
    const cmd = drover.tick({
      dt: DT, rider: { x: P().x, z: P().z }, phase: J.phase,
      loads: J.loads.map((l, i) => ({ id: l.id, x: l.x, z: l.z, roped: l.roped, taken: taken.has(i) })),
      herd: J.moving.map((h) => { const f = J.along(h.animal); return { id: h.id, x: h.animal.x, z: h.animal.z, s: f.s, off: f.off, panic: h.animal.panic }; }),
      brink: J.route.brink,
    });
    const d = dist(cmd.x, cmd.z);
    const sp = Math.abs(g.player.mounted ? g.steed.speed : hyp(g.player.vel.x, g.player.vel.z));
    const pace = d < 0.3 ? 0 : cmd.speed;
    thr = clamp(thr + (pace < 0.05 ? -0.08 : sp < pace ? 0.02 : -0.03), 0, 1);
    C.my = thr;
    if (d >= 0.3) C.yaw = yawTo(cmd.x - P().x, cmd.z - P().z);
    B.doing = `the move down: ${cmd.mode}, ${J.phase}, lead ${Math.round(J.lead)} of ${J.route.length} m`;
    if (k % (60 * 30) === 0) log(`move: ${J.phase} lead ${Math.round(J.lead)} herd ${J.moving.length} lost ${J.result().lostAnimals.length}`);
    yield;
  }
  const r = J.result();
  log(`the move down: ${r.phase} in ${Math.round(r.secs)} s; loads dry ${r.dry} wet ${r.wet} lost ${r.lost}; mares in ${J.save().mares.join(', ') || 'none'}; lost ${r.lostAnimals.map((a) => a.id + ' ' + a.why).join(', ') || 'none'}`);
}

/**
 * Chapter 12's Storm Walker (order 7.7) by passes alone: gallop in at him, strike only once under him (within
 * WALKER.under of his middle), carry on out the far side, wheel at 30 m and come again; never into a stroke shown on
 * the ground (a circle or a cone about to fall on the line ahead turns him off it).
 */
function* walkerPasses() {
  const key = keyNow();
  let out = 0, outYaw = 0, passes = 0, under = 0, hpWas = -1;
  for (let k = 0; k < 60 * 60 * 15 && keyNow() === key; k++) {
    const w = g.combat.enc.actors.find((a) => a.alive && a.def.id === 'storm_walker');
    if (!w) {
      B.doing = 'the Storm Walker: riding onto the Table';
      yield* travelTo(poi('storm_ground').x, poi('storm_ground').z, { tol: 12, mount: 'yes', timeout: 30 });
      continue;
    }
    if (!g.player.mounted) {
      yield* mountUp();
      continue;
    }
    drinkIfLow();
    if (hpWas >= 0 && w.hp < hpWas - 0.5) {
      const d = dist(w.x, w.z);
      if (d <= WALKER.under + 0.3) under++;
    }
    hpWas = w.hp;
    const dx = w.x - P().x, dz = w.z - P().z, d = hyp(dx, dz);
    let yaw;
    if (out > 0) {
      out -= DT;
      yaw = outYaw;
      if (d > 30) out = 0;
    } else {
      // aim a little ahead of him (he walks his round at 9 m/s) so the line runs under him
      const lead = Math.min(0.8, d / 16);
      yaw = yawTo(w.x + w.vx * lead - P().x, w.z + w.vz * lead - P().z);
      if (d < WALKER.under && g.player.act !== 'melee' && B.frames % 4 === 0) C.tap.add('attack');
      if (d < 1.5 || (d < 6 && Math.abs(wrap(Math.atan2(dx, dz) - g.player.yaw)) > 1.4)) {
        // through: on out the far side
        passes++;
        out = 2.6;
        outYaw = yawTo(Math.sin(g.player.yaw), Math.cos(g.player.yaw));
        yaw = outYaw;
      }
    }
    // a stroke shown on the ground ahead, about to fall: turn off the line
    for (const tl of g.combat.enc.telegraphs) {
      if (tl.actor !== w) continue;
      const left = tl.dur - tl.t;
      const sp = Math.max(4, Math.abs(g.steed.speed));
      const ax = P().x + Math.sin(g.player.yaw) * sp * left, az = P().z + Math.cos(g.player.yaw) * sp * left;
      const r = tl.shape === 'circle' ? tl.size + 1.5 : tl.size + 1;
      const inCone = tl.shape !== 'cone' || Math.abs(wrap(Math.atan2(ax - tl.x, az - tl.z) - tl.yaw)) < tl.width / 2 + 0.3;
      if (hyp(ax - tl.x, az - tl.z) < r && inCone) {
        const side = (ax - tl.x) * Math.cos(g.player.yaw) - (az - tl.z) * Math.sin(g.player.yaw) >= 0 ? 1 : -1;
        yaw = wrap(yaw + side * 1.0);
        break;
      }
    }
    C.yaw = yaw;
    C.my = 1;
    if (g.steed.stamina > 8) C.hold.add('sprint');
    B.doing = `passes under the Storm Walker hp ${Math.round(w.hp)}/${w.maxHp} at ${d.toFixed(0)}m (${passes} passes)`;
    yield;
  }
  log(`the Storm Walker: ${passes} passes, ${under} blows under him`);
}

function* dismount() {
  B.doing = 'dismounting';
  let away = 0;
  for (let k = 0; k < 60 * 8; k++) {
    if (!g.player.mounted) return;
    // by touch the horse button sends "interact", and a race post, the kokpar field or an NPC's prompt takes it
    // first: ride clear of them, then get down
    const off = g.riding.offer && !g.riding.busy ? g.riding.offer : null;
    const pr = g.director.prompt;
    if (T && (off || pr) && away < 15 && g.hud.horseBtn === 'interact') {
      T.finding('game', off ? `horse button would start ${off.kind} '${off.name}' instead of dismounting` : 'horse button talks instead of dismounting', off ? `offer ${off.id} in reach` : `the prompt '${pr.text}' is up`);
      const it = pr ? g.director.byId && g.director.byId.get(pr.id) : null;
      const ox = it ? it.x : off ? off.x : P().x;
      const oz = it ? it.z : off ? off.z : P().z + 1;
      steerDir(P().x - ox || 1, P().z - oz, 0.8);
      away += DT;
      B.rodeClear = (B.rodeClear ?? 0) + DT;
      k--;
      yield;
      continue;
    }
    // order 2.11a: in the saddle the whistle is a whistle; getting down is the ease held with him at a stand (7.16)
    if (Math.abs(g.steed.speed) > 0.3) {
      C.my = 0;
      if (k % 15 === 0) C.tap.add('ease');
    } else C.hold.add('ease');
    yield;
  }
  note('could not dismount');
}

function* wait(sec) {
  for (let t = sec; t > 0; t -= DT) yield;
}

// ------------------------------------------------------------------ fighting

let lastPot = -99;
let lastDodge = -99;
function reach(a) {
  return 1.6 + g.combat.enc.body(a).radius;
}
function drinkIfLow() {
  const p = g.player;
  // test only (--nodrink-once <step>): no flask in that step until the first fall, to see what a boss carries over
  if (B.opts.noDrinkOnce && B.cur && B.cur.key === B.opts.noDrinkOnce && B.cur.deaths === 0) return;
  if (offering()) return;
  if (p.hp < p.maxHp * 0.38 && B.t - lastPot > 2.5 && potionCount() > 0) {
    C.tap.add('potion');
    lastPot = B.t;
    B.potions++;
    if (B.cur) B.cur.potions++;
  }
}

/** Standing in a ground warning (circle, cone or line) about to land: step or roll out. True if it took the frame. */
function escapeTelegraph() {
  const tels = g.combat.enc.telegraphs;
  if (!tels || !tels.length) return false;
  const p = P();
  for (const tl of tels) {
    const left = tl.dur - tl.t;
    if (left > 1.1) continue;
    // only the big blows: archers' lines come all the time and stepping aside from each one gets nowhere
    const ad = tl.actor && tl.actor.def;
    if (!ad || ad.tier === 'normal' || ad.archetype === 'wightArcher') continue;
    const dx = p.x - tl.x;
    const dz = p.z - tl.z;
    const sy = Math.sin(tl.yaw);
    const cy = Math.cos(tl.yaw);
    const fwd = dx * sy + dz * cy;
    const side = dx * cy - dz * sy;
    let inside = false;
    let ox = 0;
    let oz = 0;
    if (tl.shape === 'circle') {
      inside = hyp(dx, dz) < tl.size + 0.8;
      const l = hyp(dx, dz) || 1;
      ox = dx / l;
      oz = dz / l;
    } else if (tl.shape === 'cone') {
      const ang = Math.abs(wrap(Math.atan2(dx, dz) - tl.yaw));
      inside = hyp(dx, dz) < tl.size + 0.8 && ang < tl.width / 2 + 0.25;
      // out to the side of the cone
      const sgn = side >= 0 ? 1 : -1;
      ox = cy * sgn;
      oz = -sy * sgn;
    } else {
      inside = fwd > -1 && fwd < tl.size + 1 && Math.abs(side) < tl.width / 2 + 0.8;
      const sgn = side >= 0 ? 1 : -1;
      ox = cy * sgn;
      oz = -sy * sgn;
    }
    if (!inside) continue;
    // never step off something to get out of the way (the span over the chasm, a cliff): try the other side, else take it
    const grid = gridFor();
    const okAt = (sx, sz) => !grid || (grid.costAt(p.x + sx * 1.6, p.z + sz * 1.6) > 0 && grid.costAt(p.x + sx * 3, p.z + sz * 3) > 0);
    if (!okAt(ox, oz)) {
      if (tl.shape !== 'circle' && okAt(-ox, -oz)) {
        ox = -ox;
        oz = -oz;
      } else continue;
    }
    if (B.doing !== 'out of the ' + tl.shape + ' warning' && B.cur) B.cur.dodges++;
    B.doing = 'out of the ' + tl.shape + ' warning';
    if (g.player.mounted) {
      C.yaw = yawTo(ox, oz);
      C.my = 1;
      C.hold.add('sprint');
      return true;
    }
    steerDir(ox, oz, 1);
    if (left < 0.5 && g.player.stamina >= 22 && B.t - lastDodge > 0.8) {
      lastDodge = B.t;
      C.tap.add('dodge');
    } else C.hold.add('sprint');
    return true;
  }
  return false;
}

/** One frame of fighting `a` on foot with the sabre. */
function meleeFrame(a) {
  const p = P();
  const dx = a.x - p.x;
  const dz = a.z - p.z;
  const d = hyp(dx, dz);
  if (g.player.hand === 'ranged') {
    if (B.frames % 20 === 0) C.tap.add('swap');
    return;
  }
  drinkIfLow();
  C.yaw = yawTo(dx, dz);
  // a telegraphed blow at arm's length: roll out of it
  if ((a.pose === 'windup' || a.pose === 'aim') && d < 5.5 && g.player.stamina >= 22 && B.t - lastDodge > 1.4 && a.def.tier !== 'normal') {
    lastDodge = B.t;
    C.mx = Math.random() < 0.5 ? 1 : -1;
    C.my = -0.3;
    C.tap.add('dodge');
    return;
  }
  const r = reach(a);
  if (d > r) {
    C.my = 1;
    if (d > 9 && g.player.stamina > 30) C.hold.add('sprint');
  } else {
    C.my = d > r * 0.6 ? 0.25 : 0.08;
    // the weapon's skills when they are ready (the game refuses them on cooldown or short breath)
    if (g.skills && !g.player.act && g.player.stamina >= 30 && B.frames % 47 === 0) C.tap.add(B.frames % 94 === 0 ? 'skill1' : 'skill2');
    else if (B.frames % 9 === 0 && g.player.stamina >= 7) C.tap.add('attack');
  }
}

/** One frame of fighting `a` from the saddle. */
function mountedFrame(a) {
  const p = P();
  const dx = a.x - p.x;
  const dz = a.z - p.z;
  const d = hyp(dx, dz);
  drinkIfLow();
  if (g.player.hand === 'ranged' && B.frames % 20 === 0) C.tap.add('swap');
  const big = a.def.archetype === 'giant' || a.def.archetype === 'khan';
  // pinned alongside him (his body against the horse's flank, both going the same way): the thrust only reaches
  // ahead, so no blow lands however long it lasts (600 s beside the Storm Walker); break away and come again
  if (B.sideOutT > B.t) {
    C.yaw = B.sideYaw;
    C.my = 1;
    C.hold.add('sprint');
    return;
  }
  {
    const r0 = 3.6 + g.combat.enc.body(a).radius;
    const yaw0 = Math.atan2(dx, dz);
    const ahead0 = Math.abs(wrap(yaw0 - g.player.yaw)) < 1.2;
    if (d < r0 && !ahead0) B.sideT = (B.sideT ?? 0) + DT;
    else if (ahead0 || d > r0 + 3) B.sideT = 0;
    if (B.sideT > 4) {
      B.sideT = 0;
      const away = Math.atan2(-dx, -dz) + (Math.random() < 0.5 ? 0.7 : -0.7);
      B.sideYaw = yawTo(Math.sin(away), Math.cos(away));
      B.sideOutT = B.t + 1.8;
      B.sideBreaks = (B.sideBreaks ?? 0) + 1;
      if (B.sideBreaks % 10 === 1) log(`riding alongside ${a.def.id} at ${d.toFixed(1)} m for 4 s with no thrust: breaking away (${B.sideBreaks})`);
    }
  }
  // ride at him, a little to the side, then swing as he comes into the arc
  const side = d > 6 ? 0.25 : 0;
  const yaw = Math.atan2(dx, dz);
  C.yaw = yawTo(Math.sin(yaw + side), Math.cos(yaw + side));
  C.my = 1;
  // riders run at 11 m/s and a canter is 8.6: chase at the gallop
  // with hysteresis: sprinting on the last drops of stamina only matches a running foe's pace (the khan's
  // gallop loop held the bot 5-9 m behind for minutes); let the horse get its wind, then close in one burst
  const st = g.steed.stamina;
  if (st < 6) B.blown = true;
  else if (st > 60) B.blown = false;
  if (d > 3.5 && !B.blown) C.hold.add('sprint');
  const r = 3.6 + g.combat.enc.body(a).radius;
  const ahead = Math.abs(wrap(yaw - g.player.yaw)) < 1.2;
  if (d < r && ahead && B.frames % 8 === 0) C.tap.add('attack');
  if (big && d < 3) C.hold.add('sprint');
}

/** Slow and strong: better fought in passes from the saddle than toe to toe. */
function slowStrong(a) {
  return a.def.speed < 7 && a.def.tier !== 'normal' && !a.room && !g.player.room;
}

/** One frame of riding passes at a slow foe: lance through, ride on out of reach, wheel and come again. */
function passFrame(a) {
  const p = P();
  const dx = a.x - p.x;
  const dz = a.z - p.z;
  const d = hyp(dx, dz);
  drinkIfLow();
  if (g.player.hand === 'ranged' && B.frames % 20 === 0) C.tap.add('swap');
  if (B.passOut > 0) {
    // riding out: keep the heading until well clear, but never over a drop (the Circle of the Watchers
    // ends in a 60 degree bank to the river on its north side: a pass that rides off it lands below the
    // captain with no way back up)
    B.passOut -= DT;
    const fy = g.player.yaw;
    const ax = p.x + Math.sin(fy) * 6;
    const az = p.z + Math.cos(fy) * 6;
    if (g.world.ground(ax, az) < g.world.ground(p.x, p.z) - 1.5) {
      B.passOut = 0;
      return;
    }
    C.yaw = B.passYaw;
    C.my = 1;
    if (g.steed.stamina > 10) C.hold.add('sprint');
    if (d > 16) B.passOut = 0;
    return;
  }
  const yaw = Math.atan2(dx, dz);
  C.yaw = yawTo(dx, dz);
  C.my = 1;
  if (g.steed.stamina > 4) C.hold.add('sprint');
  const r = 3.6 + g.combat.enc.body(a).radius;
  const ahead = Math.abs(wrap(yaw - g.player.yaw)) < 1.0;
  if (d < r && ahead && B.frames % 6 === 0) C.tap.add('attack');
  if (d < 2.2 || (d < r && !ahead)) {
    // through him: carry on the way the horse is going
    B.passOut = 2.5;
    B.passYaw = yawTo(Math.sin(g.player.yaw), Math.cos(g.player.yaw));
  }
}
B.passOut = 0;
B.avoid = {};

let drawT = 0;
/** One frame of shooting at `a` with the bow (first person). */
function bowFrame(a, keep = true) {
  if (!g.player.canRanged) return meleeFrame(a);
  if (B.bowKill?.a !== a) B.bowKill = { a, t0: B.t, id: a.def.id, key: B.cur ? B.cur.key : '-' };
  B.bowKill.last = B.t;
  if (g.player.hand !== 'ranged') {
    if (B.frames % 20 === 0 && !g.player.act) C.tap.add('swap');
    return;
  }
  drinkIfLow();
  const cam = g.engine.camera.position;
  const b = g.combat.enc.body(a);
  const tx = a.x;
  const ty = a.y + b.aimY;
  const tz = a.z;
  const dh = hyp(tx - cam.x, tz - cam.z);
  C.yaw = yawTo(tx - cam.x, tz - cam.z);
  C.pitch = Math.atan2(ty - cam.y, dh);
  const d = dist(a.x, a.z);
  // arrows that do not tell for 12 s (a sleeping wolf on a rise, the shafts striking the lip): walk in closer
  if (a !== B.bowTgt || a.hp < B.bowHp - 0.5) {
    B.bowTgt = a;
    B.bowHp = a.hp;
    B.bowT = B.t;
  } else if (B.t - B.bowT > 12) {
    B.bowT = B.t;
    // each further 12 s without a hit closes in more: 18 m, then 12, then 8
    B.bowCloseTo = B.bowClose > B.t - 1 ? Math.max(8, (B.bowCloseTo ?? 18) - 6) : 18;
    B.bowClose = B.t + 20;
    const ey = Math.atan2(Math.sin(C.yaw - g.rig.yaw), Math.cos(C.yaw - g.rig.yaw));
    log(`BOW walk-in: 12 s of arrows without a hit on ${a.def.id} at ${d.toFixed(0)} m (it at ${a.x.toFixed(0)},${a.y.toFixed(0)},${a.z.toFixed(0)}, me ${P().x.toFixed(0)},${P().y.toFixed(0)},${P().z.toFixed(0)}; aim off by yaw ${ey.toFixed(3)} pitch ${(C.pitch - g.rig.pitch).toFixed(3)} rad, view ${g.rig.fp ?? g.rig.mode ?? '-'}): closing to ${B.bowCloseTo} m`);
  }
  const far = B.bowClose > B.t ? (B.bowCloseTo ?? 18) : 38;
  if (keep) {
    if (d < 7) C.my = -1;
    else if (d > far) C.my = 1;
  }
  if (g.player.draw < 0.97 && drawT < 1.2) {
    C.hold.add('fire');
    drawT += DT;
  } else drawT = 0; // release: the arrow flies on the frame fire goes up
}

/**
 * One frame of shooting `a` from the saddle (order 4.5, mq_bow:4: the kill counts only mounted). The bow is up,
 * so the stick rides the horse (player.ts moveMounted: sideways reins him, forward is the pace) and the look is
 * free to aim. Ride a ring round him at a canter and loose as the draw comes full; a wolf at the hocks (he runs at
 * a galloping horse from behind) is galloped clear and shot over the quarter, then the ring is taken up again.
 */
function saddleBowFrame(a) {
  if (!g.player.canRanged) return mountedFrame(a);
  const p = P();
  const dx = a.x - p.x;
  const dz = a.z - p.z;
  const d = hyp(dx, dz);
  const bear = Math.atan2(dx, dz);
  if (B.ringDir === undefined) B.ringDir = 1;
  // too close: gallop clear, straight away from him, until 18 m lie between
  if (d < 9 && !(B.clearT > B.t)) B.clearT = B.t + 2.5;
  if (B.clearT > B.t && d > 18) B.clearT = 0;
  const clear = B.clearT > B.t;
  let want;
  if (clear) want = bear + Math.PI;
  else {
    // the ring: square to him, turned in when too far out and out when too close
    const corr = Math.max(-0.7, Math.min(0.7, (d - 15) * 0.08));
    want = bear + B.ringDir * (Math.PI / 2 - corr);
  }
  const yaw = g.steed ? g.steed.yaw : g.player.yaw;
  const err = wrap(want - yaw);
  C.mx = -Math.max(-1, Math.min(1, err * 2));
  C.my = 1;
  if (clear && g.steed.stamina > 6) C.hold.add('sprint');
  // wedged (a bank, a trunk): turn the ring the other way
  if (Math.abs(g.steed.speed) < 2) {
    B.ringStuck = (B.ringStuck ?? 0) + DT;
    if (B.ringStuck > 1.5) {
      B.ringStuck = 0;
      B.ringDir = -B.ringDir;
    }
  } else B.ringStuck = 0;
  if (g.player.hand !== 'ranged') {
    if (B.frames % 20 === 0 && !g.player.act) C.tap.add('swap');
    return;
  }
  drinkIfLow();
  if (B.bowKill?.a !== a) B.bowKill = { a, t0: B.t, id: a.def.id, key: B.cur ? B.cur.key : '-' };
  B.bowKill.last = B.t;
  const cam = g.engine.camera.position;
  const b = g.combat.enc.body(a);
  C.yaw = yawTo(a.x - cam.x, a.z - cam.z);
  C.pitch = Math.atan2(a.y + b.aimY - cam.y, hyp(a.x - cam.x, a.z - cam.z));
  if (g.player.draw < 0.97 && drawT < 1.2) {
    C.hold.add('fire');
    drawT += DT;
  } else drawT = 0;
}

function* swapTo(hand) {
  for (let k = 0; k < 120; k++) {
    const h = g.player.hand;
    if (hand === 'ranged' ? h === 'ranged' : h !== 'ranged') return;
    // two weapons or more: the swap held opens the weapon wheel (8bd5c18), and the bot takes its slice, as a
    // thumb on it would: the bow for the ranged hand, the melee weapon in the slot for the other
    if (g.wheelT >= 0 && g.wheelList?.length) {
      const want = hand === 'ranged' ? 'ranged' : 'melee';
      const cur = g.logic.equipped(want)?.id;
      let i = g.wheelList.findIndex((w) => w.slot === want && (want === 'ranged' ? w.id === 'bow_recurve' || g.logic.data.items[w.id]?.weaponClass === 'bow' : w.id === cur));
      if (i < 0) i = g.wheelList.findIndex((w) => w.slot === want);
      if (i >= 0) g.hud.onWheel?.(i);
      yield;
      continue;
    }
    if (!g.player.act) C.hold.add('swap');
    yield;
  }
}

function threat(range = 14) {
  let best = null;
  let bd = range;
  for (const a of enemies()) {
    if (!a.alive || a.hidden || !a.aggro || !sameRoom(a) || a.invulnerable) continue;
    if ((B.noDefend.get(a) ?? 0) > B.t) continue; // found untouchable a moment ago
    const d = dist(a.x, a.z);
    if (d < bd) {
      bd = d;
      best = a;
    }
  }
  return best;
}

// ------------------------------------------------------------------ talking, resting, shopping

function* talkTo(npc, choice = null) {
  B.doing = 'talk ' + npc;
  const sp0 = npcSpot(npc);
  if (!sp0) {
    note('no spot for npc ' + npc);
    return false;
  }
  const before = keyNow();
  for (let attempt = 0; attempt < 6; attempt++) {
    // where he is now: people walk their day (people-days.ts), so the spot is read again each try and each frame
    let sp = npcSpot(npc) ?? sp0;
    // on foot for the last stretch: a horse circles a small spot (the bard by the fire) and never stops on it
    yield* travelTo(sp.x, sp.z, { tol: 2.0, foot: true });
    // close enough: face him and wait for the prompt
    let ok = false;
    for (let k = 0; k < 60 * 4; k++) {
      sp = npcSpot(npc) ?? sp;
      const pr = g.director.prompt;
      if (g.player.mounted && k === 90 && !(pr && pr.id === npc) && dist(sp.x, sp.z) < 8) {
        // a horse cannot always get close (benches, yurts): step down
        yield* dismount();
      }
      if (pr && pr.id === npc) {
        B.want.choice = choice;
        C.tap.add('interact');
        ok = true;
        break;
      }
      // another prompt (the fire beside the bard) wins: come round to the npc's far side from it
      const other = pr && pr.id !== npc ? g.director.interactables.find((it) => it.id === pr.id) : null;
      if (other) {
        const ox = sp.x - other.x;
        const oz = sp.z - other.z;
        const ol = hyp(ox, oz) || 1;
        const ax = sp.x + (ox / ol) * 1.2;
        const az = sp.z + (oz / ol) * 1.2;
        if (k % 60 === 0) B.doing = 'talk ' + npc + ' (round the ' + pr.id + ')';
        steerDir(ax - P().x, az - P().z, 0.4);
      } else steerDir(sp.x - P().x, sp.z - P().z, dist(sp.x, sp.z) > 1.2 ? 0.4 : 0.06);
      if (g.player.mounted && dist(sp.x, sp.z) < 2 && Math.abs(g.steed.speed) > 0.5) C.my = 0;
      yield;
    }
    if (!ok) {
      const pr = g.director.prompt;
      note(`prompt for ${npc} never appeared at ${dist(sp.x, sp.z).toFixed(1)} m (prompt: ${pr ? pr.id : 'none'})`);
      continue;
    }
    yield; // the tap lands on the next frame
    yield;
    // the conversation is handled by the dialogue layer; wait for it to end
    for (let k = 0; k < 60 * 60 && (g.director.dialogue || g.menus.open); k++) yield;
    return true;
  }
  void before;
  return false;
}

function* restUntil(phase) {
  B.doing = 'rest until ' + phase;
  const ok = (ph) => (phase === 'dusk' ? ph === 'dusk' || ph === 'night' : ph === phase);
  for (let attempt = 0; attempt < 5 && !ok(g.world.sky.phase); attempt++) {
    // the camp's fire is where the camp is: after the move down (chapter 12) it burns at the road camp
    const CAMPFIRE = npcSpot('campfire') ?? CAMP_FIRE;
    yield* travelTo(CAMPFIRE.x + 2.2, CAMPFIRE.z + 1.2, { tol: 1.0, foot: true });
    if (g.player.mounted) yield* dismount();
    let ok2 = false;
    for (let k = 0; k < 60 * 4; k++) {
      const pr = g.director.prompt;
      if (pr && pr.id === 'campfire') {
        B.want.choice = 'rest:' + phase;
        C.tap.add('interact');
        ok2 = true;
        break;
      }
      steerDir(CAMPFIRE.x - P().x, CAMPFIRE.z - P().z, dist(CAMPFIRE.x, CAMPFIRE.z) > 2.2 ? 0.4 : 0.06);
      yield;
    }
    if (!ok2) {
      note('campfire rest prompt never appeared');
      continue;
    }
    for (let k = 0; k < 60 * 30 && (g.director.dialogue || !ok(g.world.sky.phase)); k++) yield;
    yield* wait(1);
  }
}

/** Buy what helps at a vendor: potions up to a stock, then gear upgrades. */
function* shopAt(npc) {
  B.doing = 'shop ' + npc;
  B.want.shop = npc;
  yield* talkTo(npc, 'vendor');
  B.want.shop = null;
}

/** The next thing worth buying here (same rules as shopFrame), or null. */
function shopNext(npc, skip) {
  const L = g.logic;
  const def = L.data.npcs[npc];
  if (!def || !def.vendor) return null;
  for (const v of def.vendor) {
    const it = L.data.items[v.item];
    if (!it || !it.slot || (it.level ?? 1) > L.level || skip.has(it.id)) continue;
    if (L.stockLeft(npc, it.id) <= 0) continue;
    const slot = it.weaponClass ? (it.weaponClass === 'bow' || it.weaponClass === 'javelin' ? 'ranged' : 'melee') : it.slot;
    if (slot === 'melee' && it.weaponClass !== (L.equipped('melee')?.weaponClass ?? 'sabre')) continue;
    if (slot === 'ranged' && it.weaponClass !== 'bow') continue;
    const cur = L.equipped(slot);
    const inBag = L.list().some((e) => e.item.id === it.id);
    if (inBag || (cur && gearScore(it) <= gearScore(cur) * 1.05)) continue;
    if (L.price(it.id, 'buy') > L.tenge - 20) continue;
    return it.id;
  }
  const heals = def.vendor.map((v) => L.data.items[v.item]).filter((it) => it && it.kind === 'consumable' && (it.heal ?? 0) >= 0.3 && !skip.has(it.id)).sort((a, b) => b.heal - a.heal);
  const want = B.shopForce ? B.shopForce : g.logic.level >= 11 ? 10 : 6;
  if (potionCount() >= want) return null;
  const it = heals.find((h) => L.price(h.id, 'buy') <= L.tenge && L.stockLeft(npc, h.id) > 0 && L.price(h.id, 'buy') <= 30);
  return it ? it.id : null;
}

/** --touch: buy by tapping the row, then its Buy button, one tap a frame or so; close with the X. */
function shopFrameTouch() {
  const L = g.logic;
  const npc = g.director.shop.npc;
  if (B.frames < (B.uiNext ?? 0)) return;
  B.uiNext = B.frames + 8;
  let st = B.shopT;
  if (!st || st.npc !== npc) st = B.shopT = { npc, bought: [], skip: new Set(), taps: 0, t0: B.t, cur: null, curTaps: 0 };
  const next = B.want.shop === npc ? shopNext(npc, st.skip) : null;
  if (!next || st.taps > 80) {
    if (st.bought.length || B.want.shop === npc) log(`bought at ${npc} by touch: ${st.bought.join(', ') || 'nothing'} (${st.taps} taps, ${(B.t - st.t0).toFixed(1)} s; tenge left ${L.tenge})`);
    B.want.shop = null;
    B.shopForce = false;
    B.shopT = null;
    uiClose('shop', true);
    return;
  }
  if (st.cur !== next) {
    st.cur = next;
    st.curTaps = 0;
  }
  const pn = document.querySelector('.mn .pn');
  if (!pn) return;
  st.taps++;
  st.curTaps++;
  if (st.curTaps > 8) {
    T.finding('stuck', 'shop purchase of ' + next, `${st.curTaps} taps without a sale`);
    st.skip.add(next);
    return;
  }
  const tab = pn.querySelector('[data-a="tab"][data-v="buy"]');
  if (tab && !tab.classList.contains('on')) {
    T.tap(tab, 'shop Buy tab');
    return;
  }
  const buy = pn.querySelector(`.pn-foot [data-a="buy"][data-v="${next}"]`);
  if (buy) {
    const before = L.count(next);
    T.tap(buy, 'shop Buy button');
    if (L.count(next) > before) {
      st.curTaps = 0;
      st.bought.push(next);
      B.shopsByTouch = (B.shopsByTouch ?? 0) + 1;
    }
    return;
  }
  const row = pn.querySelector(`.pn-body [data-a="sel"][data-v="${next}"]`);
  if (!row) {
    T.finding('missing', 'shop row for ' + next);
    st.skip.add(next);
    return;
  }
  T.tap(row, 'shop item row');
}

function shopFrame() {
  if (T) return shopFrameTouch();
  const L = g.logic;
  const npc = g.director.shop.npc;
  const def = L.data.npcs[npc];
  const bought = [];
  if (B.want.shop === npc && def && def.vendor) {
    // gear: the best affordable upgrade per slot
    for (const v of def.vendor) {
      const it = L.data.items[v.item];
      if (!it || !it.slot || (it.level ?? 1) > L.level) continue;
      if (L.stockLeft(npc, it.id) <= 0) continue;
      const slot = it.weaponClass ? (it.weaponClass === 'bow' || it.weaponClass === 'javelin' ? 'ranged' : 'melee') : it.slot;
      if (slot === 'melee' && it.weaponClass !== (L.equipped('melee')?.weaponClass ?? 'sabre')) continue;
      if (slot === 'ranged' && it.weaponClass !== 'bow') continue;
      const cur = L.equipped(slot);
      if (cur && gearScore(it) <= gearScore(cur) * 1.05) continue;
      const price = L.price(it.id, 'buy');
      if (price > L.tenge - 20) continue;
      if (L.buy(npc, it.id).ok) {
        bought.push(it.id);
        L.equip(it.id);
      }
    }
    // potions: keep six heals, the best we can afford
    const heals = def.vendor.map((v) => L.data.items[v.item]).filter((it) => it && it.kind === 'consumable' && (it.heal ?? 0) >= 0.3).sort((a, b) => b.heal - a.heal);
    for (let guard = 0; guard < 12 && potionCount() < (g.logic.level >= 11 ? 10 : 6); guard++) {
      const it = heals.find((h) => L.price(h.id, 'buy') <= L.tenge && L.stockLeft(npc, h.id) > 0 && L.price(h.id, 'buy') <= 30);
      if (!it || !L.buy(npc, it.id).ok) break;
      bought.push(it.id);
    }
    if (bought.length) log(`bought at ${npc}: ${bought.join(', ')} (tenge left ${L.tenge})`);
  }
  B.want.shop = null;
  uiClose('shop');
}

/** A melee weapon's worth for the fight ahead: from the saddle a spear at the gallop is a lance. */
function meleeWorth(it, mounted) {
  const d = it.damage ?? 0;
  if (!mounted) return d;
  const mb = it.mountedBonus ?? (it.weaponClass === 'spear' ? 0.6 : 0.15);
  return d * (it.weaponClass === 'spear' ? 1 + mb * 1.6 : 1 + mb * 0.75);
}

/** Does the current step want fights from the saddle? */
function mountedStep() {
  if (g.player.room) return false;
  return objectives().some((x) => x.o.type === 'kill' && x.o.mounted) || (g.player.mounted && !!threat(20));
}

/** The first upgrade in the bag, or null. */
function bestUpgrade() {
  const L = g.logic;
  const mounted = mountedStep();
  for (const e of L.list()) {
    const it = e.item;
    if (!it.slot || (it.level ?? 1) > L.level) continue;
    const slot = it.weaponClass ? (it.weaponClass === 'bow' || it.weaponClass === 'javelin' ? 'ranged' : 'melee') : it.slot;
    if (slot === 'ranged' && it.weaponClass !== 'bow') continue;
    const cur = L.equipped(slot);
    if (cur && cur.id === it.id) continue;
    // (a bow always takes the ranged slot from a javelin: a javelin picked up first is put on by the game itself, and
    // the bow's steps count only the bow's arrows: seed 4 shot seven wolves with jav_iron for none, mq_bow:2)
    const better = slot === 'melee' && cur ? meleeWorth(it, mounted) > meleeWorth(cur, mounted) * 1.02 : !cur || (slot === 'ranged' && cur.weaponClass !== 'bow') || gearScore(it) > gearScore(cur);
    if (better) return { id: it.id, slot };
  }
  return null;
}

/** --touch: put an item on through the bag panel: the bag button, the item, Equip, the X. */
function bagFrame() {
  const J = B.bagJob;
  const L = g.logic;
  if (B.frames < (B.uiNext ?? 0)) return;
  B.uiNext = B.frames + 8;
  J.taps++;
  const worn = () => Object.values({ a: L.equipped(J.slot) }).some((x) => x && x.id === J.id);
  // first taken off (Take off), then put on again
  if (J.off && !worn()) {
    J.off = false;
    log(`took ${J.id} off through the bag by touch (${J.taps - 1} taps)`);
  }
  if ((worn() && !J.off) || J.taps > 16) {
    if (g.menus.open === 'bag') {
      uiClose('bag', true);
      return;
    }
    log(`${worn() ? 'equipped' : 'COULD NOT equip'} ${J.id} (${J.slot}${J.why ? ', ' + J.why : ''}) through the bag by touch: ${J.taps - 1} taps, ${(B.t - J.t0).toFixed(1)} s`);
    if (!worn()) T.finding('stuck', 'equip ' + J.id + ' from the bag');
    B.bagJob = null;
    return;
  }
  if (g.menus.open !== 'bag') {
    if (g.menus.open) {
      uiClose(g.menus.open, true);
      return;
    }
    // the HUD's one button opens map, bag and song; then the bag (order 2.12)
    const bag = document.querySelector('.q-pop.on button[data-m="bag"]');
    T.tap(bag || g.hud.el.menu, bag ? 'bag button' : 'the one button');
    return;
  }
  const pn = document.querySelector('.mn .pn');
  if (J.off) {
    // worn gear sits in the row of slots at the top of the bag
    const cell = pn.querySelector(`.gear [data-a="sel"][data-v="${J.id}"]`);
    const offB = pn.querySelector('.pn-foot [data-a="unequip"]');
    if (offB && cell && cell.classList.contains('sel')) T.tap(offB, 'bag Take off button');
    else T.tap(cell, 'bag worn-gear cell');
    return;
  }
  const eq = pn.querySelector(`.pn-foot [data-a="equip"][data-v="${J.id}"]`);
  if (eq) {
    T.tap(eq, 'bag Equip button');
    return;
  }
  const cell = pn.querySelector(`.it-grid [data-a="sel"][data-v="${J.id}"]`);
  T.tap(cell, 'bag item cell');
}

/** Equip the best gear in the bag (the bag panel's equip button). */
function equipBest() {
  if (T) {
    if (B.bagJob || g.director.dialogue || g.menus.open || threat(20) || g.riding.busy || !g.player.alive) return;
    const up = bestUpgrade();
    if (up) B.bagJob = { ...up, taps: 0, t0: B.t, why: 'an upgrade' };
    return;
  }
  const L = g.logic;
  const mounted = mountedStep();
  for (const e of L.list()) {
    const it = e.item;
    if (!it.slot || (it.level ?? 1) > L.level) continue;
    const slot = it.weaponClass ? (it.weaponClass === 'bow' || it.weaponClass === 'javelin' ? 'ranged' : 'melee') : it.slot;
    if (slot === 'ranged' && it.weaponClass !== 'bow') continue;
    const cur = L.equipped(slot);
    // (a bow always takes the ranged slot from a javelin: a javelin picked up first is put on by the game itself, and
    // the bow's steps count only the bow's arrows: seed 4 shot seven wolves with jav_iron for none, mq_bow:2)
    const better = slot === 'melee' && cur ? meleeWorth(it, mounted) > meleeWorth(cur, mounted) * 1.02 : !cur || (slot === 'ranged' && cur.weaponClass !== 'bow') || gearScore(it) > gearScore(cur);
    if (better && L.equip(it.id)) log(`equipped ${it.id} (${slot}${slot === 'melee' ? (mounted ? ', for the saddle' : ', on foot') : ''})`);
  }
}

// ------------------------------------------------------------------ dialogue, names, panels

/** Tap a DOM control: with --touch a finger on it (elementFromPoint), else the old synthetic pointerdown. */
/**
 * After the Sleeper (order 8.4a): the last card with the summer's tally, then the credits over Saule's song. Each is
 * read into the log and closed by its button, as a player taps it. True once both are through (or not come in 120 s).
 */
function endCards() {
  const f = g.front;
  const press = (root, what) => {
    const b = root && root.querySelector('button');
    if (!b) return;
    if (T) T.tap(b, what);
    else b.click();
  };
  if (f.open === 'end' && !B.endCard) {
    B.endCard = B.t;
    log(`the end card: ${(f.end ? f.end.innerText : '').replace(/\s+/g, ' ').trim().slice(0, 300)}`);
  }
  if (f.open === 'end' && B.endCard && B.t - B.endCard > 3) press(f.end, 'Keep riding');
  if (f.open === 'credits' && !B.creditsT) {
    B.creditsT = B.t;
    const text = f.creditsEl ? f.creditsEl.innerText : '';
    log(`the credits: ${text.split('\n').filter((l) => l.trim()).length} lines, opening "${text.replace(/\s+/g, ' ').trim().slice(0, 120)}"`);
  }
  if (f.open === 'credits' && B.creditsT && B.t - B.creditsT > 5) press(f.creditsEl, 'credits back');
  if (B.creditsT && f.open === '') {
    if (!B.endLogged) log('the credits closed: the summer is told');
    B.endLogged = true;
    return true;
  }
  if (B.t - (B.endT ?? B.t) > 120) {
    if (!B.endLogged) note(`after the Sleeper: ${B.endCard ? 'the end card' : 'no end card'}, ${B.creditsT ? 'the credits' : 'no credits'} in 120 s (front ${f.open || 'closed'})`);
    B.endLogged = true;
    return true;
  }
  return false;
}

function uiTap(el, what) {
  if (T) return T.tap(el, what);
  if (!el) return false;
  el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
  return true;
}
/** Close the open panel: its X (or "Ride on") under a finger, or menus.close() without --touch. */
function uiClose(what, gated = false) {
  if (!T) {
    g.menus.close();
    return;
  }
  if (!gated) {
    if (B.frames < (B.uiNext ?? 0)) return;
    B.uiNext = B.frames + 8;
  }
  const pn = document.querySelector('.mn .pn');
  const x = pn && (pn.querySelector('.pn-x') || pn.querySelector('[data-a="close"]'));
  if (!x) {
    T.finding('missing', 'close button on panel ' + (g.menus.open || what));
    return;
  }
  T.tap(x, 'close X on ' + (g.menus.open || what));
}

let tapT = 0;
function dialogueFrame() {
  const dv = g.director.dialogue;
  tapT -= DT;
  if (tapT > 0) return;
  tapT = 0.12;
  const box = document.querySelector('.mn .tk');
  const btns = box ? [...box.querySelectorAll('button[data-o]')] : [];
  if (dv.options.length) {
    if (!btns.length) {
      // still typing: a tap finishes the line
      if (box) uiTap(box, 'dialogue box');
      else if (T) T.finding('missing', 'dialogue box');
      else g.menus.next();
      return;
    }
    const ids = btns.map((b) => b.dataset.o);
    let pick = B.want.choice && ids.includes(B.want.choice) ? B.want.choice : null;
    // a ride the step wants offered here (the elder's talk that gives the knot ends on his menu, the ride in it):
    // take it, as a player would, rather than say goodbye and come back for it
    if (!pick) {
      const ride = objectives().find((v) => v.o.type === 'activity' && !v.have && ids.includes('activity:' + v.o.activity));
      if (ride) pick = 'activity:' + ride.o.activity;
    }
    if (!pick) pick = ids.includes('bye') ? 'bye' : ids[ids.length - 1];
    if (pick === B.want.choice) B.want.choice = null;
    const el = btns.find((b) => b.dataset.o === pick);
    log(`dialogue option: ${pick} (of ${ids.join(', ')})`);
    uiTap(el, 'dialogue option ' + pick.split(':')[0]);
    return;
  }
  if (box) uiTap(box, 'dialogue box');
  else if (T) T.finding('missing', 'dialogue box');
  else g.menus.next();
}

/** The bounty board panel: read what is pinned up, take B.want.board if it is there, close it. */
function boardFrame() {
  const pn = document.querySelector('.mn .pn');
  const btns = pn ? [...pn.querySelectorAll('[data-a="accept"]')] : [];
  const empty = pn ? pn.querySelector('.pn-empty') : null;
  if (!btns.length && !empty && (B.boardWait = (B.boardWait || 0) + 1) < 30) return;
  B.boardWait = 0;
  const ids = btns.map((b) => b.dataset.v);
  B.boardSeen = ids;
  const want = B.want.board;
  const el = btns.find((b) => b.dataset.v === want);
  log(`bounty board (L${g.logic.level}): ${ids.join(', ') || 'empty'}${want ? (el ? `; taking ${want}` : `; ${want} is not on it`) : ''}`);
  if (el) uiTap(el, 'board "Take it"');
  B.want.board = undefined;
  uiClose('board');
}

function nameFrame() {
  const sug = document.querySelector('.mn .pn [data-a="sugg"]');
  const ok = document.querySelector('.mn .pn [data-a="named"]');
  if (sug) uiTap(sug, 'name suggestion');
  if (ok) {
    uiTap(ok, 'name confirm');
    log('named the horse ' + (g.steed.name || '?'));
  } else note('name panel open without a confirm button');
}

// ------------------------------------------------------------------ quest steps

/** Matching live enemies for a kill objective. */
function matches(o, a) {
  if (o.pred) return o.pred(a);
  if (o.enemy && a.def.id !== o.enemy) return false;
  if (o.archetype && a.def.archetype !== o.archetype) return false;
  if (o.group && a.group !== o.group) return false;
  return true;
}

function* hunt(o, where, opt = {}) {
  const key = keyNow();
  const spots = Array.isArray(where) ? where : [where];
  let si = 0;
  let wanderA = 0;
  let engaged = 0;
  let tgtId = -1;
  let tgtSeen = 0;
  let tgtHp = 0;
  let tgtHpT = 0;
  // standing still with the target 8-30 m off and its health not moving (a crag wall between): leave it
  let farT = 0;
  let farX = 0;
  let farZ = 0;
  let farHp = 0;
  let stallT = 0;
  let stallX = 0;
  let stallZ = 0;
  let stalls = 0;
  // the bow: where he stood when it last closed in or struck, for a stand-off that goes nowhere
  let bowFarT = 0;
  let bowFarX = 0;
  let bowFarZ = 0;
  let bowFarId = -1;
  let lastF = -1;
  let spin = 0;
  while (keyNow() === key) {
    // never spin inside one frame (a sub-task that returns at once would hang the page)
    if (lastF === B.frames) {
      if (++spin > 8) {
        spin = 0;
        yield;
        continue;
      }
    } else {
      lastF = B.frames;
      spin = 0;
    }
    if (opt.until && opt.until()) return;
    // this kill objective is full but the step goes on (another objective): done here
    const mine = objectives().find((x) => x.o === o);
    if (mine && mine.o.count && mine.have >= mine.o.count) return;
    if (opt.phases && !opt.phases.includes(g.world.sky.phase)) {
      log(`hunt: the sky is ${g.world.sky.phase}, resting until ${opt.phases[0]}`);
      yield* restUntil(opt.phases[0]);
      continue;
    }
    if (!g.player.alive) {
      yield;
      continue;
    }
    // the nearest matching enemy
    let tgt = null;
    let bd = opt.range ?? 140;
    // score: near, already coming at us, already hurt; skip one running home to heal (it cannot be hurt)
    let bs = Infinity;
    for (const a of enemies()) {
      if (!a.alive || !sameRoom(a) || !matches(o, a)) continue;
      const d = dist(a.x, a.z);
      if (d > bd) continue;
      if (a.invulnerable && !a.def.tier.startsWith('boss') && d > 6) continue;
      if ((B.avoid[a.id] ?? -1) > B.t) continue;
      const sc = d * (a.aggro ? 0.6 : 1) * (0.5 + 0.5 * (a.hp / a.maxHp));
      if (sc < bs) {
        bs = sc;
        tgt = a;
      }
    }
    if (tgt) bd = dist(tgt.x, tgt.z);
    B.huntTgt = tgt;
    if (opt.mounted && !g.player.mounted && g.player.canRide && !g.player.room) {
      yield* mountUp();
      continue;
    }
    if (!tgt) {
      // walk the hunting ground until something shows
      const s = spots[si % spots.length];
      if (dist(s.x, s.z) > (s.r ?? 12)) {
        B.doing = `to hunting ground ${s.x},${s.z}`;
        yield* travelTo(s.x, s.z, { tol: s.r ?? 12, until: () => enemies().some((a) => a.alive && sameRoom(a) && matches(o, a) && dist(a.x, a.z) < 60), mount: opt.mounted ? 'yes' : undefined });
      } else {
        B.doing = 'searching';
        wanderA += DT * 0.35;
        const R = (s.r ?? 12) * 0.8;
        const wx = s.x + Math.cos(wanderA) * R;
        const wz = s.z + Math.sin(wanderA) * R;
        steerDir(wx - P().x, wz - P().z, 0.8);
        if (wanderA > TAU * 1.5) {
          si++;
          wanderA = 0;
        }
        yield;
      }
      continue;
    }
    if (tgt.id !== tgtId) {
      tgtId = tgt.id;
      tgtSeen = 0;
      tgtHp = tgt.hp;
      tgtHpT = 0;
    }
    tgtSeen += DT;
    // close to it for 20 s and not one blow lands (up on a ledge, or gone home to heal behind its leash): leave it
    if (tgt.hp < tgtHp - 0.5 || bd > 8) {
      tgtHp = Math.min(tgtHp, tgt.hp);
      if (bd > 8) tgtHp = tgt.hp;
      tgtHpT = 0;
    } else if ((tgtHpT += DT) > 20 && !tgt.def.tier.startsWith('boss')) {
      B.avoid[tgt.id] = B.t + 60;
      note(`no blow lands on ${tgt.def.id} at ${bd.toFixed(0)} m for 20 s (${tgt.x.toFixed(0)},${tgt.y.toFixed(0)},${tgt.z.toFixed(0)}, invulnerable ${!!tgt.invulnerable}, pose ${tgt.pose}): leaving it for 60 s`);
      tgtHpT = 0;
      continue;
    }
    B.doing = `fight ${tgt.def.id} hp ${Math.round(tgt.hp)}/${tgt.maxHp} at ${bd.toFixed(0)}m`;
    // out of reach of the blade (up on a ledge it will not leave): the bow, when he has one
    const bowNow = opt.bow || !!(B.bowOn && B.bowOn[tgt.id]);
    if (!bowNow && !tgt.def.tier.startsWith('boss')) {
      if (tgt.hp < farHp - 0.5 || hyp(P().x - farX, P().z - farZ) > 3 || farT === 0) {
        farHp = tgt.hp;
        farX = P().x;
        farZ = P().z;
        farT = B.t;
      } else if (B.t - farT > 20) {
        farT = 0;
        B.avoid[tgt.id] = B.t + 60;
        const gp = g.world.ground(tgt.x, tgt.z);
        if (g.player.canRanged && bd < 30 && !(B.bowTried && B.bowTried[tgt.id])) {
          B.bowOn = B.bowOn || {};
          B.bowTried = B.bowTried || {};
          B.bowOn[tgt.id] = true;
          B.bowTried[tgt.id] = true;
          delete B.avoid[tgt.id];
          note(`stood ${bd.toFixed(0)} m from ${tgt.def.id} for 20 s, no blow either way (me ${P().x.toFixed(0)},${P().y.toFixed(0)},${P().z.toFixed(0)}, it ${tgt.x.toFixed(0)},${tgt.y.toFixed(0)},${tgt.z.toFixed(0)}, ground ${gp.toFixed(0)}, pose ${tgt.pose}): taking the bow to it`);
          continue;
        }
        note(`stood ${bd.toFixed(0)} m from ${tgt.def.id} for 20 s, no blow either way: me ${P().x.toFixed(0)},${P().y.toFixed(0)},${P().z.toFixed(0)} ${g.player.mounted ? 'mounted' : 'on foot'}, it ${tgt.x.toFixed(0)},${tgt.y.toFixed(0)},${tgt.z.toFixed(0)} (ground ${gp.toFixed(0)}) pose ${tgt.pose} mode ${tgt.mem?.mode ?? '-'} aggro ${!!tgt.aggro} invulnerable ${!!tgt.invulnerable} home ${Math.round(tgt.homeX)},${Math.round(tgt.homeZ)}: leaving it for 60 s`);
        continue;
      }
    }
    // the bow stands off at 38 m and walks in straight from there; from further off, close in by the nav grid, not
    // straight at it (straight from the river's far bank is into deep water the horse will not take: seed 4, mq_bow:2)
    if (bowNow && bd > 30 && tgt.hp >= tgt.maxHp - 0.5) {
      if (hyp(P().x - bowFarX, P().z - bowFarZ) > 3 || bowFarT === 0 || bowFarId !== tgt.id) {
        bowFarX = P().x;
        bowFarZ = P().z;
        bowFarT = B.t;
        bowFarId = tgt.id;
      } else if (B.t - bowFarT > 30) {
        bowFarT = 0;
        B.avoid[tgt.id] = B.t + 60;
        note(`bow: 30 s without moving or a hit on ${tgt.def.id} at ${bd.toFixed(0)} m (me ${P().x.toFixed(0)},${P().y.toFixed(1)},${P().z.toFixed(0)} ${g.player.mounted ? 'mounted' : 'on foot'}, it ${tgt.x.toFixed(0)},${tgt.y.toFixed(0)},${tgt.z.toFixed(0)} pose ${tgt.pose}): leaving it for 60 s`);
        continue;
      }
    } else bowFarT = 0;
    if (bd > (bowNow ? 44 : 30)) {
      // close in along the ground
      const fx = P().x;
      const fz = P().z;
      yield* travelTo(tgt.x, tgt.z, { tol: bowNow ? 34 : 18, timeout: 6, mount: opt.mounted ? 'yes' : undefined });
      // no way there from here (up on the crags, another region of the nav grid): leave him a while
      if (hyp(P().x - fx, P().z - fz) < 0.5) {
        if (++B.noWay >= 10) {
          B.noWay = 0;
          B.avoid[tgt.id] = B.t + 40;
          note(`no way to ${tgt.def.id} at ${tgt.x.toFixed(0)},${tgt.y.toFixed(0)},${tgt.z.toFixed(0)} from ${fx.toFixed(0)},${P().y.toFixed(0)},${fz.toFixed(0)}: leaving it for 40 s`);
        }
      } else B.noWay = 0;
      continue;
    }
    if (tgt.hidden) {
      B.doing = `approach hidden ${tgt.def.id} at ${bd.toFixed(0)}m`;
      if (bd > 2.5) steerDir(tgt.x - P().x, tgt.z - P().z, 0.6);
      yield;
      continue;
    }
    // the khan's gallop loop runs out to 242 (inside HALF - 5): only a foe past that is out of reach
    if (Math.abs(tgt.x) > 245 || Math.abs(tgt.z) > 245) {
      B.doing = 'target at the zone edge: waiting';
      yield;
      continue;
    }
    // the step does not ask for the saddle: fight on foot (rocks and ledges do not stop a man)
    if (g.player.mounted && !opt.mounted && !slowStrong(tgt) && bd < 16 && !g.player.room) {
      const was = B.doing;
      yield* dismount();
      B.doing = was;
      continue;
    }
    // the horse cannot get at him (a ledge, the rocks): get down and go on foot
    if (g.player.mounted && !opt.mounted && !slowStrong(tgt) && tgtSeen > 8 && bd > 3.5 && bd < 25) {
      if (B.closeBest === undefined || tgtSeen < 8.05) {
        B.closeBest = bd;
        B.closeT = tgtSeen;
      }
      if (bd < B.closeBest - 1) {
        B.closeBest = bd;
        B.closeT = tgtSeen;
      } else if (tgtSeen - B.closeT > 7) {
        note(`${tgt.def.id} out of reach from the saddle at ${bd.toFixed(0)} m: dismounting`);
        const was = B.doing;
        yield* dismount();
        B.doing = was;
        tgtSeen = 0;
        continue;
      }
    }
    if (tgtSeen > 45 && !tgt.aggro && bd < 10) note(`${tgt.def.id} stays passive at ${bd.toFixed(0)} m for 45 s`);
    if (tgt.invulnerable && tgtSeen > 40 && tgtSeen < 40 + DT * 1.5) note(`${tgt.def.id} invulnerable for 40 s while fought (pose ${tgt.pose}, attack ${tgt.attack})`);
    // other things biting us while we shoot or ride: deal with them first on foot
    const th = threat(4);
    if (bowNow && g.player.hand !== 'ranged' && g.player.canRanged && !g.player.act) {
      // a tap of swap with two weapons or more opens the wheel and takes the next slice (a second blade, not the
      // bow): take the bow's slice as a thumb would
      const was = B.doing;
      yield* swapTo('ranged');
      B.doing = was;
      continue;
    }
    if (bowNow && g.player.mounted && opt.mounted) {
      B.doing = `from the saddle at ${tgt.def.id} hp ${Math.round(tgt.hp)}/${tgt.maxHp} at ${bd.toFixed(0)}m`;
      saddleBowFrame(th && th !== tgt && !matches(o, th) ? th : tgt);
    } else if (bowNow) {
      if (th && th !== tgt && !matches(o, th)) bowFrame(th, false);
      else bowFrame(tgt);
    } else if (slowStrong(tgt) && g.player.canRide && !(th && th !== tgt && th.def.speed >= 7)) {
      if (!g.player.mounted) {
        if (bd > 12 || !tgt.aggro) {
          yield* mountUp();
          continue;
        }
        // too close to stand and whistle: back off first
        steerDir(P().x - tgt.x, P().z - tgt.z, 1);
        C.hold.add('sprint');
      } else {
        B.doing = `passes at ${tgt.def.id} hp ${Math.round(tgt.hp)}/${tgt.maxHp} at ${bd.toFixed(0)}m`;
        // wedged (fallen down a bank below him, against rocks): ride round by the nav grid to his ground
        stallT += DT;
        if (stallT > 3) {
          const moved = hyp(P().x - stallX, P().z - stallZ);
          stallX = P().x;
          stallZ = P().z;
          stallT = 0;
          if (moved < 1) {
            const sp = spots[0];
            note(`passes wedged at ${P().x.toFixed(0)},${P().y.toFixed(1)},${P().z.toFixed(0)} (${tgt.def.id} at ${bd.toFixed(0)} m, ground ${g.world.ground(tgt.x, tgt.z).toFixed(1)}): riding round to ${sp.x},${sp.z}`);
            B.passOut = 0;
            const was = B.doing;
            yield* travelTo(sp.x, sp.z, { tol: 4, mount: 'yes', timeout: 40 });
            B.doing = was;
            continue;
          }
        }
        passFrame(tgt);
      }
    } else if (g.player.mounted && B.brinkNavT > B.t && bd > 4) {
      // a brink between us and him (the horse held at it twice): go round by the planner, not straight at him
      B.doing = `round the brink to ${tgt.def.id} at ${bd.toFixed(0)}m`;
      yield* travelTo(tgt.x, tgt.z, { tol: 4, timeout: 4, mount: 'yes' });
      continue;
    } else if (g.player.mounted) {
      // wedged on a slope or against rocks while the foe stays out of reach: wheel away and come again
      stallT += DT;
      if (stallT > 2.5) {
        const moved = hyp(P().x - stallX, P().z - stallZ);
        stallX = P().x;
        stallZ = P().z;
        stallT = 0;
        if (moved < 1 && bd > 2.5) {
          stalls++;
          B.passOut = 1.6;
          const away = Math.atan2(P().x - tgt.x, P().z - tgt.z) + (stalls % 2 ? 1.2 : -1.2);
          B.passYaw = yawTo(Math.sin(away), Math.cos(away));
          if (stalls >= 3) {
            // he sits among trunks the horse cannot pass: leave him, ride back to open ground and take another
            B.avoid[tgt.id] = B.t + 25;
            const sp = spots[0];
            if (stalls === 3) note(`mounted fight wedged at ${P().x.toFixed(0)},${P().y.toFixed(0)},${P().z.toFixed(0)} (${tgt.def.id} at ${bd.toFixed(0)} m among trees): back to open ground`);
            B.passOut = 0;
            const was = B.doing;
            yield* travelTo(sp.x, sp.z, { tol: 6, mount: 'yes', timeout: 30 });
            B.doing = was;
            stalls = 0;
            continue;
          }
          if (stalls === 6) note(`mounted fight wedged at ${P().x.toFixed(0)},${P().y.toFixed(0)},${P().z.toFixed(0)} (${tgt.def.id} at ${bd.toFixed(0)} m)`);
        }
      }
      if (B.passOut > 0) {
        B.passOut -= DT;
        C.yaw = B.passYaw;
        C.my = 1;
        C.hold.add('sprint');
      } else mountedFrame(tgt);
    } else {
      // on foot and not getting closer (a rock step or a bank between): walk round by the planner a while
      if (bd > reach(tgt) + 1 && !g.player.room) {
        if (B.footT === undefined || hyp(P().x - B.footX, P().z - B.footZ) > 1) {
          B.footX = P().x;
          B.footZ = P().z;
          B.footT = B.t;
        } else if (B.t - B.footT > 3) {
          B.footT = undefined;
          log(`on foot held ${bd.toFixed(0)} m from ${tgt.def.id} at ${P().x.toFixed(0)},${P().y.toFixed(0)},${P().z.toFixed(0)} (it at ${tgt.x.toFixed(0)},${tgt.y.toFixed(0)},${tgt.z.toFixed(0)}): going round`);
          const was = B.doing;
          yield* travelTo(tgt.x, tgt.z, { tol: 2.5, timeout: 6, foot: true, mount: 'no' });
          B.doing = was;
          continue;
        }
      } else B.footT = undefined;
      meleeFrame(tgt);
    }
    engaged += DT;
    yield;
  }
}

/** Ride up to the long lane's south end and line him up along it (order 4.5). */
function* lineUpOnLane(back = 25) {
  const ux = Math.sin(LANE.yaw);
  const uz = Math.cos(LANE.yaw);
  yield* travelTo(LANE.x - ux * back, LANE.z - uz * back, { tol: 5, mount: 'yes' });
  yield* travelTo(LANE.x - ux * (back - 18), LANE.z - uz * (back - 18), { tol: 4, mount: 'yes' });
}

/** Erbol's reins (order 4.5, mq_bow:2): at a canter on the lane, the bow up, let the stick go and let him hold his line. */
function* reinsLesson() {
  const key = keyNow();
  B.doing = 'the reins dropped';
  for (let tries = 0; tries < 6 && keyNow() === key; tries++) {
    yield* lineUpOnLane();
    yield* swapTo('ranged');
    for (let k = 0; k < 100 && keyNow() === key; k++) {
      C.my = 1;
      yield;
    }
    const v0 = Math.abs(g.steed.speed);
    let k = 0;
    for (; k < 60 * 8 && keyNow() === key; k++) yield;
    log(`reins dropped: at ${v0.toFixed(1)} m/s, then ${Math.abs(g.steed.speed).toFixed(1)} m/s after ${(k / 60).toFixed(1)} s${keyNow() === key ? ', not yet' : ': he held his line'}`);
    yield* swapTo('melee');
  }
}

/** The long lane (order 4.5, mq_bow:3): gallop it with the bow up and shoot each mark as it comes abeam. */
function* laneShots() {
  const key = keyNow();
  B.doing = 'the long lane at the gallop';
  const ux = Math.sin(LANE.yaw);
  const uz = Math.cos(LANE.yaw);
  const along = (x, z) => (x - LANE.x) * ux + (z - LANE.z) * uz;
  let shots = 0;
  let still = 0;
  const hits0 = g.logic.progress('mq_bow')?.counts[0] ?? 0;
  for (let run = 0; run < 8 && keyNow() === key; run++) {
    yield* lineUpOnLane(40);
    yield* swapTo('ranged');
    const fl0 = shots;
    for (let k = 0; k < 60 * 20 && keyNow() === key; k++) {
      const p = g.player.pos;
      const s0 = along(p.x, p.z);
      if (s0 > 100) break;
      C.my = 1;
      C.hold.add('sprint');
      // the next mark not yet passed, 8 to 40 m on
      const m = LANE_MARKS.find((b) => along(b.x, b.z) - s0 > 6 && along(b.x, b.z) - s0 < 40);
      if (!m) {
        drawT = 0;
        yield;
        continue;
      }
      const cam = g.engine.camera.position;
      const ty = g.world.ground(m.x, m.z) + BUTT_Y;
      C.yaw = yawTo(m.x - cam.x, m.z - cam.z);
      C.pitch = Math.atan2(ty - cam.y, hyp(m.x - cam.x, m.z - cam.z));
      if (g.player.draw < 0.97 && drawT < 1.3) {
        C.hold.add('fire');
        drawT += DT;
      } else {
        drawT = 0;
        shots++;
        if (g.steed.stride.aloft) still++;
      }
      yield;
    }
    const now = g.logic.progress('mq_bow')?.counts[0] ?? hits0;
    log(`the lane, run ${run + 1}: ${shots - fl0} arrows at ${Math.abs(g.steed.speed).toFixed(1)} m/s, ${now - hits0} marks hit in all (${still} loosed with no hoof down)`);
    yield* swapTo('melee');
  }
}

/** Arrows into the camp's butts until the step's hit_target count is full: Erbol's five (mq_bow:1), the board's ten (job_butts). */
function* archery() {
  const key = keyNow();
  const [qid, st] = key.split(':');
  const oi = Math.max(0, (g.logic.data.quests[qid]?.steps[Number(st)]?.objectives ?? []).findIndex((o) => o.type === 'hit_target'));
  const hits = () => g.logic.progress(qid)?.counts[oi] ?? 0;
  B.doing = 'archery at the butts';
  yield* travelTo(SHOOTING_LINE.x, SHOOTING_LINE.z, { tol: 1.2, foot: true, mount: 'no' });
  yield* swapTo('ranged');
  let shots = 0;
  let bi = 0;
  // a player who sees the arrows stick high on the straw aims lower (the bow is zeroed far out)
  let hold = 0;
  let firstHold = -1;
  const hits0 = hits();
  while (keyNow() === key) {
    const b = BUTTS[bi % BUTTS.length];
    const cam = g.engine.camera.position;
    const ty = g.world.ground(b.x, b.z) + BUTT_Y - hold;
    const dh = hyp(b.x - cam.x, b.z - cam.z);
    C.yaw = yawTo(b.x - cam.x, b.z - cam.z);
    C.pitch = Math.atan2(ty - cam.y, dh);
    if (g.player.hand !== 'ranged') {
      yield* swapTo('ranged');
      continue;
    }
    if (g.player.draw < 0.97 && drawT < 1.3) {
      C.hold.add('fire');
      drawT += DT;
    } else {
      drawT = 0;
      shots++;
      if (shots % 3 === 0) bi++;
      if (shots === 25) {
        const now = hits();
        note(`25 arrows at the butts, ${now - hits0} counted (targets wired: ${g.director.targets.length} butts; arrowHit counted ${now - hits0})`);
      }
      // let the arrow land, then judge the shot
      const before = hits();
      for (let k = 0; k < 30; k++) {
        C.yaw = yawTo(b.x - cam.x, b.z - cam.z);
        yield;
      }
      const after = g.logic.progress(qid) ? hits() : before;
      if (after > before && firstHold < 0) {
        firstHold = hold;
        if (hold > 0) note('archery: first arrow counted only after holding ' + hold.toFixed(2) + ' m low (' + shots + ' arrows)');
      }
      if (after === before && keyNow() === key) hold = Math.min(0.9, hold + 0.15);
    }
    yield;
  }
  yield* swapTo('melee');
}

function* tame() {
  const key = keyNow();
  const R = g.riding;
  let thrown = 0;
  let lastPhase = R.phase;
  while (keyNow() === key) {
    const ph = R.phase;
    if (ph !== lastPhase) {
      log(`taming: ${lastPhase} -> ${ph} (tries ${R.tries}, calm ${R.calm.toFixed(2)})`);
      if (ph === 'thrown') thrown++;
      lastPhase = ph;
    }
    if (ph === 'riding') {
      B.doing = `bronc ride: balance ${R.balance.toFixed(2)} calm ${R.calm.toFixed(2)}`;
      // lean against the fall, and against the coming buck; grip the big ones
      const bv = (R.balance - (B.prevBal ?? R.balance)) / DT;
      B.prevBal = R.balance;
      let lean = -1.9 * R.balance - 0.55 * bv;
      if (R.buckT < 0.35) lean += -0.6 * R.buckDir;
      C.mx = clamp(lean, -1, 1);
      if (R.bigBuck && R.buckT < 0.5 && R.grip > 0.3) C.hold.add('block');
      yield;
      continue;
    }
    if (ph === 'thrown') {
      B.doing = 'thrown: waiting for him to come back';
      yield;
      continue;
    }
    if (ph === 'naming' || ph === 'done') {
      yield;
      continue;
    }
    // approach: come up behind his shoulder, slowly
    const st = R.stallion;
    const d = dist(st.x, st.z);
    B.doing = `stalking the stallion: ${d.toFixed(1)} m, ${st.state}, wary ${R.wary.toFixed(2)}`;
    if (R.canLeap) {
      C.tap.add('interact');
      yield;
      continue;
    }
    if (d > 30) {
      yield* travelTo(st.x, st.z, { tol: 24, timeout: 8 });
      continue;
    }
    // aim for a point beside his flank, a little behind
    const side = Math.sin(st.yaw + Math.PI / 2) * 1.6;
    const sideZ = Math.cos(st.yaw + Math.PI / 2) * 1.6;
    const back = 1.2;
    const tx = st.x + side - Math.sin(st.yaw) * back;
    const tz = st.z + sideZ - Math.cos(st.yaw) * back;
    const dd = hyp(tx - P().x, tz - P().z);
    let sp = 1;
    if (R.wary > 0.45) sp = 0.15;
    else if (d < 8) sp = st.speed > 3 ? 1 : 0.35;
    steerDir(tx - P().x, tz - P().z, dd < 0.5 ? 0.1 : sp);
    if (d > 10 && R.wary < 0.2 && g.player.stamina > 30) C.hold.add('sprint');
    yield;
  }
  log(`tamed after ${thrown} throws`);
}

/** Order 4.4, his first: get down, walk off, whistle, and take him as he comes, on the run. */
function* whistleCatch() {
  const key = keyNow();
  for (let n = 0; n < 5 && keyNow() === key; n++) {
    if (g.player.mounted) yield* dismount();
    // out onto the open meadow, 30 m or more from him, where he has room to come and to pass
    const s = g.steed;
    const spots = [[185, -122], [160, -160], [176, -142], [196, -150]];
    let best = spots[0];
    let bs = Infinity;
    for (const [x, z] of spots) {
      const d = hyp(x - s.x, z - s.z);
      const score = Math.abs(d - 45) + (d < 30 ? 100 : 0);
      if (score < bs) {
        bs = score;
        best = [x, z];
      }
    }
    yield* travelTo(best[0], best[1], { mount: 'no', tol: 4, timeout: 60 });
    if (keyNow() !== key) return;
    B.doing = 'whistling for him';
    C.tap.add('whistle');
    yield;
    let top = 0;
    for (let k = 0; k < 60 * 40 && keyNow() === key && !g.player.mounted; k++) {
      const d = hyp(g.steed.x - P().x, g.steed.z - P().z);
      const sp = Math.abs(g.steed.speed);
      top = Math.max(top, sp);
      B.doing = `he comes to the whistle: ${d.toFixed(1)} m at ${sp.toFixed(1)} m/s`;
      if (d < g.player.mountReach && sp > 2) C.tap.add('interact');
      yield;
    }
    if (g.player.mounted) log(`whistle: he came at up to ${top.toFixed(1)} m/s and was taken on the run at ${g.player.mountedOnRun.toFixed(1)} m/s`);
    else if (keyNow() === key) note('whistle: he stood before he was taken; again');
    yield;
  }
}

function* courier() {
  const key = keyNow();
  const R = g.riding;
  for (let attempt = 0; attempt < 4 && keyNow() === key; attempt++) {
    if (!R.race) {
      if (!g.player.mounted) yield* mountUp();
      yield* talkTo('elder', 'activity:courier_lotus');
      for (let k = 0; k < 120 && !R.race; k++) yield;
      if (!R.race) {
        note('courier ride did not start from the elder');
        continue;
      }
    }
    log('courier ride started');
    let last = -1;
    while (R.race) {
      const v = R.race;
      if (v.state === 'countdown') {
        yield;
        continue;
      }
      if (v.state === 'done') {
        if (last !== -2) log(`courier finished: ${v.result ? v.result.score + ' s, ' + v.result.medal : '?'}`);
        last = -2;
        yield;
        continue;
      }
      if (v.index !== last) {
        last = v.index;
        B.doing = `courier gate ${v.index + 1}/${v.total} t=${v.t.toFixed(0)}`;
      }
      if (!g.player.mounted) {
        yield* mountUp();
        continue;
      }
      // ride through the gate center; look ahead to the one after for a smoother line
      const p = P();
      const dx = v.next.x - p.x;
      const dz = v.next.z - p.z;
      steerDir(dx, dz, 1);
      if (g.steed.stamina > 10) C.hold.add('sprint');
      yield;
    }
    log('courier ride ended');
    yield* wait(1);
  }
}

function* eagleMarks() {
  const key = keyNow();
  const E = g.eagle;
  const order = [0, 1, 2, 3, 4].map((i) => WAKING_STONES[i]);
  let i = 0;
  while (keyNow() === key) {
    const s = order[i % order.length];
    if (E.isMarked(s.id)) {
      i++;
      yield;
      continue;
    }
    // stand ~45 m off the stone, look at it, and cast her up
    const p = P();
    const ax = p.x - s.x;
    const az = p.z - s.z;
    const l = hyp(ax, az) || 1;
    const sx = s.x + (ax / l) * 45;
    const sz = s.z + (az / l) * 45;
    if (dist(sx, sz) > 15) {
      yield* travelTo(sx, sz, { tol: 12 });
      continue;
    }
    B.doing = `eagle over ${s.id}`;
    if (!E.perched) {
      // let her finish or call her back
      for (let k = 0; k < 60 * 12 && !E.isMarked(s.id) && !E.perched; k++) {
        C.yaw = yawTo(s.x - P().x, s.z - P().z);
        C.pitch = 0.05;
        yield;
      }
      if (!E.perched && !E.isMarked(s.id)) C.tap.add('eagle');
      yield* wait(1);
      continue;
    }
    // stop and face the stone
    for (let k = 0; k < 40; k++) {
      C.yaw = yawTo(s.x - P().x, s.z - P().z);
      C.pitch = 0.05;
      yield;
    }
    C.yaw = yawTo(s.x - P().x, s.z - P().z);
    C.tap.add('eagle');
    yield;
    let t = 0;
    while (!E.isMarked(s.id) && t < 25 && keyNow() === key) {
      C.yaw = yawTo(s.x - P().x, s.z - P().z);
      t += DT;
      yield;
    }
    if (!E.isMarked(s.id)) {
      note(`eagle cast at ${s.id} did not mark it in 25 s (state ${E.state})`);
      i++;
    } else log(`eagle marked ${s.id}`);
  }
}

function* useDoor(id, x, z) {
  const key = keyNow();
  B.doing = 'door ' + id;
  for (let attempt = 0; attempt < 6 && keyNow() === key; attempt++) {
    yield* travelTo(x, z, { tol: 1.6, foot: true, mount: 'no' });
    if (g.player.mounted) yield* dismount();
    let ok = false;
    for (let k = 0; k < 60 * 4; k++) {
      const pr = g.director.prompt;
      if (pr && pr.id === id) {
        log(`door prompt: ${pr.text}`);
        C.tap.add('interact');
        ok = true;
        break;
      }
      if (dist(x, z) > 0.8) steerDir(x - P().x, z - P().z, 0.35);
      yield;
    }
    if (!ok) note(`no prompt at ${id} (${dist(x, z).toFixed(1)} m; prompt ${g.director.prompt ? g.director.prompt.id : 'none'})`);
    yield* wait(2);
  }
}

function* enterBarrow() {
  if (g.player.room) return;
  B.doing = 'entering the barrow';
  yield* travelTo(BARROW_DOOR.x, BARROW_DOOR.z + 2.2, { tol: 1.6, foot: true, mount: 'no' });
  if (g.player.mounted) yield* dismount();
  // the game moves you through the door after a real-time fade (setTimeout), which fast-forward outruns:
  // after each tap give it a couple of wall-clock seconds
  const t0 = performance.now();
  let tapped = -1e9;
  for (let k = 0; k < 60 * 120 && !g.player.room && performance.now() - t0 < 12000; k++) {
    const pr = g.director.prompt;
    if (pr && pr.id === 'barrow_door' && performance.now() - tapped > 2500) {
      C.tap.add('interact');
      tapped = performance.now();
    }
    C.yaw = yawTo(BARROW_DOOR.x - P().x, BARROW_DOOR.z - P().z);
    // no prompt yet: edge closer to the slab
    if (!(pr && pr.id === 'barrow_door') && dist(BARROW_DOOR.x, BARROW_DOOR.z) > 1.6) steerDir(BARROW_DOOR.x - P().x, BARROW_DOOR.z - P().z, 0.35);
    yield;
  }
  if (!g.player.room) note('could not enter the barrow through its door');
  else log('entered the barrow: ' + g.player.room);
}

/** The barrow rooms in order, as waypoints. */
const BARROW_WAY = {
  hall: { x: 141, z: 44 },
  chasmWest: { x: 152, z: 44 },
  chasmEast: { x: 173, z: 44 },
  vault: { x: 168, z: 62 },
  gold: { x: 168, z: 84 },
};

function* barrowHall() {
  const key = keyNow();
  yield* enterBarrow();
  // the antechamber's dead first, then the hall's
  while (keyNow() === key) {
    const kills = objectives()[0];
    const th = threat(18);
    if (th && kills && kills.have < kills.o.count) {
      yield* fightUntilClear(18, 6);
      continue;
    }
    if (kills && kills.have < kills.o.count) {
      yield* hunt(kills.o, [{ x: 112, z: 46, r: 3 }, { x: 133, z: 44, r: 5 }, { x: 133, z: 26, r: 4 }], { range: 60 });
      continue;
    }
    // the hall counts as crossed past x 144.5: walk into the stair beyond it
    B.doing = 'crossing the hall';
    yield* throughBarrow(147, 44, 0.8);
    yield;
  }
}

function* fightUntilClear(range, maxSec) {
  B.clearT = null;
  for (let t = 0; t < maxSec; t += DT) {
    const th = threat(range);
    if (!th) return;
    if (th !== B.clearT || th.hp < B.clearHp - 1) {
      B.clearT = th;
      B.clearHp = th.hp;
      B.clearT0 = t;
    } else if (t - B.clearT0 > 6) {
      B.noDefend.set(th, B.t + 20);
      continue;
    }
    B.doing = `fight ${th.def.id} (clear)`;
    if (g.player.mounted) mountedFrame(th);
    else meleeFrame(th);
    yield;
  }
}

/**
 * Walk back through rooms already fought (after falling and coming in again):
 * whatever wakes and comes at you is put down where it stands, not dragged
 * along to the next fight (running the hall with three wights on your back
 * left the bot at a quarter health in front of the chasm archers).
 */
function* throughBarrow(x, z, tol) {
  for (let k = 0; k < 10; k++) {
    // on the chasm span the archers across it cannot be reached: cross first, fight on the far ledge
    const onSpan = () => g.player.room === 'chasm' && P().x < CHASM.crossedX + 1;
    yield* travelTo(x, z, { tol, timeout: 60, until: () => !onSpan() && !!threat(8) });
    if (dist(x, z) <= tol + 0.5) return;
    if (onSpan()) continue;
    if (!threat(8)) return; // travel gave up on its own
    yield* fightUntilClear(12, 25);
  }
}

function* barrowChasm() {
  const key = keyNow();
  if (!g.player.room) yield* enterBarrow();
  let falls = 0;
  let wasLow = false;
  while (keyNow() === key) {
    if (P().y < CHASM.fallY + 1) wasLow = true;
    else if (wasLow) {
      wasLow = false;
      falls++;
      log(`fell into the chasm (${falls})`);
    }
    // across: the archers on the far ledge (order 8.3) are the step's other half
    if (g.logic.hasFlag('barrow:chasm')) yield* hunt({ type: 'kill', group: 'b_chasm' }, [{ x: BARROW_WAY.chasmEast.x, z: BARROW_WAY.chasmEast.z, r: 4 }], { range: 40 });
    else yield* travelTo(BARROW_WAY.chasmEast.x, BARROW_WAY.chasmEast.z, { tol: 1.5, timeout: 40 });
    yield;
  }
  if (falls) note(`fell into the chasm ${falls} time(s) before crossing`);
}

/**
 * The ossuary (order 8.3; 6.1a's stones): a grille bars the chasm stair until two stones cover the Forty's marks.
 * The pushes are the game's own answer (solveStones); each is made standing on the flag behind the stone.
 */
function* barrowOssuary() {
  const key = keyNow();
  if (!g.player.room) yield* enterBarrow();
  const S = g.puzzles.all.barrow;
  const F = S.floor;
  for (let tries = 0; tries < 4 && keyNow() === key && !S.solved; tries++) {
    const path = solveStones(S);
    if (!path) {
      note(`the ossuary: no answer from stones ${JSON.stringify(S.stones)}`);
      break;
    }
    log(`the ossuary: ${path.length} pushes from ${JSON.stringify(S.stones)}`);
    let ok = true;
    for (const s of path) {
      if (keyNow() !== key || S.solved) break;
      const cp = S.cellAt(S.stones[s.i][0], S.stones[s.i][1]);
      const sx = cp.x - s.dc * F.cell * 0.9, sz = cp.z - s.dr * F.cell * 0.9;
      B.doing = `the ossuary: stone ${s.i} ${s.dc},${s.dr}`;
      yield* travelTo(sx, sz, { tol: 0.4, foot: true, mount: 'no' });
      const before = JSON.stringify(S.stones);
      let k = 0;
      for (; k < 60 * 4 && JSON.stringify(S.stones) === before; k++) {
        if (dist(sx, sz) > 0.3) steerDir(sx - P().x, sz - P().z, 0.25);
        else if (k % 20 === 0 && g.puzzles.prompt()) C.tap.add('interact');
        yield;
      }
      if (JSON.stringify(S.stones) === before) {
        note(`the ossuary: stone ${s.i} would not go ${s.dc},${s.dr} from ${P().x.toFixed(2)},${P().z.toFixed(2)} (prompt '${g.puzzles.prompt()}', room ${g.player.room})`);
        ok = false;
        break;
      }
    }
    if (ok && S.solved) break;
  }
  if (S.solved) log('the ossuary: the marks are covered');
  for (let k = 0; k < 60 * 10 && keyNow() === key; k++) yield;
}

function* barrowGuardian() {
  if (!g.player.room) yield* enterBarrow();
  yield* throughBarrow(BARROW_WAY.chasmEast.x, BARROW_WAY.chasmEast.z, 2);
  yield* hunt({ enemy: 'tomb_guardian' }, [{ x: 168, z: 64, r: 4 }], { range: 60 });
}

function* khanGate() {
  if (!g.player.room) yield* enterBarrow();
  if (g.player.room !== 'guardian_vault' && g.player.room !== 'gold_chamber') yield* throughBarrow(BARROW_WAY.vault.x, BARROW_WAY.vault.z, 2);
  yield* useDoor('gold_door', GOLD_DOOR.x, GOLD_DOOR.z - 2.4);
}

function* khanFight() {
  const key = keyNow();
  if (!g.player.room) yield* enterBarrow();
  if (g.player.room !== 'guardian_vault' && g.player.room !== 'gold_chamber') yield* throughBarrow(BARROW_WAY.vault.x, BARROW_WAY.vault.z, 2);
  yield* travelTo(BARROW_WAY.gold.x, BARROW_WAY.gold.z - 4, { tol: 2, until: () => !!g.combat.enc.actors.find((a) => a.alive && a.def.archetype === 'khan' && sameRoom(a) && dist(a.x, a.z) < 14) });
  yield* hunt({ archetype: 'khan' }, [{ x: 168, z: 88, r: 4 }], { range: 60 });
  void key;
}

function* khanRide() {
  const key = keyNow();
  while (keyNow() === key) {
    if (g.player.room) {
      // the burst should carry us up; wait for it
      B.doing = 'waiting for the burst';
      const th = threat(10);
      if (th) meleeFrame(th);
      yield;
      continue;
    }
    if (!g.player.mounted) {
      yield* mountUp();
      yield;
      continue;
    }
    yield* hunt({ archetype: 'khan' }, [{ x: 168, z: 88, r: 40 }], { range: 200, mounted: true });
  }
}

/** Hunting grounds for a level: active surface groups of normal enemies near that level. */
function groundsFor(level) {
  const L = g.logic;
  const out = [];
  for (const sg of L.data.spawns) {
    if (sg.room || sg.whenStep || sg.whenFlag) continue;
    const def = L.data.enemies[sg.enemy];
    if (!def || def.tier !== 'normal' || def.level > level + 1 || def.level < level - 3) continue;
    if (!L.spawnActive(sg)) continue;
    const pp = sg.poi ? poi(sg.poi) : null;
    const x = sg.x ?? pp?.x;
    const z = sg.z ?? pp?.z;
    if (x === undefined) continue;
    out.push({ x, z, r: Math.max(6, sg.radius), lvl: def.level, id: sg.id });
  }
  out.sort((a, b) => dist(a.x, a.z) - dist(b.x, b.z));
  return out;
}

/** Kill things near your level until the level is reached (a player who is too weak for the next quest). */
function* grindTo(level, maxSec = 1800) {
  const t0 = B.t;
  const lv0 = g.logic.level;
  const key = keyNow();
  log('GRIND from L' + lv0 + ' toward L' + level);
  B.grinding = true;
  while (g.logic.level < level && B.t - t0 < maxSec && keyNow() === key) {
    const gr = groundsFor(g.logic.level);
    if (!gr.length) {
      note('grind: no hunting ground for L' + g.logic.level + ' in phase ' + g.world.sky.phase);
      break;
    }
    const lvl = g.logic.level;
    const pick = gr.slice(0, 3);
    const pred = (a) => a.def.tier === 'normal' && a.def.level <= lvl + 1 && a.def.level >= lvl - 3 && !a.room;
    const until = lvl + 1;
    yield* hunt({ pred }, pick, { range: 60, until: () => g.logic.level >= until || B.t - t0 > maxSec });
  }
  B.grinding = false;
  log('GRIND done: L' + lv0 + ' -> L' + g.logic.level + ' in ' + ((B.t - t0) / 60).toFixed(1) + ' min');
  if (B.cur) B.cur.grind = (B.cur.grind || 0) + (B.t - t0);
}

/** What to do for each main-quest step. */
function planFor(key) {
  const side = sidePlan(key);
  if (side) return side;
  const [id, s] = key.split(':');
  const step = Number(s);
  const o = objectives();
  const first = o[0] ? o[0].o : null;
  // chapters 7, 13 and 14 have a job each whose beat is the step: played beat by beat (the talk at 14's end is a talk)
  if (id === 'ch7_mares') return maresBeat(first);
  if (id === 'ch13_gold') return goldBeat();
  if (id === 'ch14_meadow' && !(first && first.type === 'talk')) return meadowBeat();
  switch (key) {
    // chapter 1 (order 4.2): Marat on the south bank, his mare, the drive to the corral, Sarybai, the wolves at the
    // flock from the saddle
    case 'mq_arrival:0': return talkTo('shepherd');
    case 'mq_arrival:1': return mountUp();
    case 'mq_arrival:2': return roadDrive();
    case 'mq_arrival:3': return talkTo('elder');
    case 'mq_arrival:4': return hunt(first, [{ x: 62, z: 128, r: 8 }], { mounted: true });
    case 'mq_arrival:5': return hunt(first, [{ x: 102, z: 72, r: 10 }], { mounted: true });
    // chapter 2 (order 4.3): to the grass's edge in the saddle and down; one wolf then three on foot
    case 'mq_wolves:0': return (function* () {
      const E = OPENING_AT.edge;
      yield* travelTo(E.x + 6, E.z, { tol: E.r * 0.5, mount: g.player.canRide ? 'yes' : undefined, until: () => keyNow() !== key });
      if (g.player.mounted) yield* dismount();
      for (let k = 0; k < 60 * 5 && keyNow() === key; k++) {
        B.doing = 'down at the grass';
        steerDir(E.x - P().x, E.z - P().z, dist(E.x, E.z) > 4 ? 0.5 : 0);
        yield;
      }
    })();
    case 'mq_wolves:1': return hunt(first, [{ x: -58, z: 87, r: 8 }]);
    case 'mq_wolves:2': return hunt(first, [{ x: -62, z: 84, r: 10 }]);
    case 'mq_bow:1': return archery();
    case 'mq_bow:2': return reinsLesson();
    case 'mq_bow:3': return laneShots();
    case 'mq_bow:4': return hunt(first, [{ x: -70, z: 74, r: 12 }, { x: -120, z: 70, r: 18 }, { x: -150, z: 100, r: 14 }], { bow: true, mounted: true });
    case 'mq_horse:0': return (function* () {
      yield* travelTo(poi('sky_rim').x, poi('sky_rim').z, { tol: 4, mount: 'no' });
    })();
    case 'mq_horse:2': return tame();
    case 'mq_horse:4': return whistleCatch();
    case 'mq_horse:3': return (function* () {
      for (;;) {
        B.doing = 'waiting for the name panel';
        yield;
      }
    })();
    case 'mq_courier:1': return courier();
    case 'mq_courier:2': return hunt(first, [{ x: poi('lotus_mouth').x, z: poi('lotus_mouth').z, r: 14 }], { mounted: true });
    case 'mq_eagle:0': return climbEyrie();
    case 'mq_eagle:1': return hunt(first, [{ x: -104, z: -196, r: 16 }, { x: -128, z: -214, r: 10 }, { x: -84, z: -220, r: 8 }]);
    case 'mq_eagle:3': return eagleMarks();
    // chapter 8 (order 6.7): Temirkhan's axe is the default talk; the circle at dusk; the balbals; the Captain on foot;
    // the seal to the elder (a talk); the move up on point; the yurt pitched at the high camp
    case 'mq_stones:1': return circleShadows();
    case 'mq_stones:2': return hunt(first, [{ x: 130, z: 50, r: 18 }, { x: 204, z: 64, r: 12 }, { x: 150, z: 124, r: 8 }], { phases: ['dusk', 'night'] });
    case 'mq_stones:3': return captainOnFoot(first);
    case 'mq_stones:5': return moveUpRide();
    case 'mq_stones:6': return pitchHigh();
    // chapter 9 (order 7.1): the camps in, the feast (talk), the bout, the council (talk), down to the field (reach),
    // the match until the Host breaks it off, the bolt, Sarybai (talk)
    case 'ch9_feast:0': return waitBeat(key, 'the camps come in', SITE.high.x, SITE.high.z);
    case 'ch9_feast:2': return bout();
    case 'ch9_feast:5': return waitBeat(key, 'kokpar under truce');
    case 'ch9_feast:6': return boltRound();
    case 'mq_riders:0': return restUntil('night');
    case 'mq_riders:1': return (function* () {
      if (g.world.sky.phase !== 'night') yield* restUntil('night');
      yield* travelTo(-150, -62, { tol: 20, mount: 'yes' });
      if (!g.player.mounted) yield* mountUp();
      yield* wait(1);
    })();
    // chapter 10 (order 7.2): the Host rides past and he stands; then passes at a gallop; Kara Bek
    case 'mq_riders:2': return hostBeside();
    case 'mq_riders:3': return hunt(first, [{ x: -150, z: -62, r: 24 }, { x: -196, z: -80, r: 18 }], { mounted: true, phases: ['night'] });
    case 'mq_riders:4': return hunt(first, [{ x: -150, z: -62, r: 6 }], { mounted: true, phases: ['night'] });
    // chapter 11 (order 7.3): Saule across by night, the climb behind the Veil, the verse, back to her
    case 'ch11_verse:0': return restUntil('night');
    case 'ch11_verse:1': return verseEscort();
    case 'ch11_verse:2': return climbVeil();
    case 'ch11_verse:3': return readVerse();
    case 'ch11_verse:4': return backToSaule();
    // chapter 12 (order 7.7): the elder told the crossing in the same talk; the move down; Kozhakhmet (a talk); the
    // Table; the Storm Walker by passes alone; the Heart to the elder (a talk)
    case 'mq_storm:0': return talkTo('elder', 'via:' + (B.opts.via === 'ford' ? 'ford' : 'bridge'));
    case 'mq_storm:1': return moveDown();
    case 'mq_storm:3': return (function* () {
      yield* travelTo(poi('storm_ground').x, poi('storm_ground').z, { tol: 25, mount: 'yes' });
    })();
    case 'mq_storm:4': return walkerPasses();
    case 'mq_barrow:0': return useDoor('barrow_door', BARROW_DOOR.x, BARROW_DOOR.z + 2.2);
    case 'mq_barrow:1': return barrowHall();
    // order 8.3: a step a room: the hall's pack, the ossuary's stones, the chasm and its archers, the Guardian
    case 'mq_barrow:2': return barrowOssuary();
    case 'mq_barrow:3': return barrowChasm();
    case 'mq_barrow:4': return barrowGuardian();
    case 'mq_khan:0': return khanGate();
    case 'mq_khan:1': return khanFight();
    case 'mq_khan:2': return khanRide();
    case 'mq_khan:3': return khanRide();
    default:
      if (first && first.type === 'talk') return (function* () {
        // visit the shops when passing through camp
        if (dist(36, 96) < 70 && B.lastShop < B.t - 240) {
          B.lastShop = B.t;
          yield* shopAt('healer');
          yield* shopAt('smith');
        }
        yield* talkTo(first.npc);
      })();
      if (first && first.type === 'reach') return (function* () {
        const pp = poi(first.poi);
        yield* travelTo(pp.x, pp.z, { tol: Math.min(pp.r * 0.6, 6), mount: first.mounted ? 'yes' : undefined });
      })();
      return (function* () {
        note(`no plan for ${id}:${step}`);
        for (;;) yield;
      })();
  }
}
B.lastShop = -999;

// ------------------------------------------------------------------ step bookkeeping, watchdog

function gearLine() {
  const L = g.logic;
  return ['melee', 'ranged', 'coat', 'hat', 'boots', 'charm', 'saddle'].map((s) => L.equipped(s)?.id).filter(Boolean).join(',');
}

function beginStep(key) {
  if (B.cur) endStep('done');
  const [id, s] = key.split(':');
  const q = g.logic.data.quests[id];
  B.cur = {
    key, title: q ? q.title + ' / ' + (q.steps[Number(s)]?.text ?? '') : key, qlevel: q ? q.level : 0,
    t0: B.t, secs: 0, deaths: 0, lvl0: g.logic.level, lvl1: g.logic.level, dmg: 0, potions: 0, gear: gearLine(), notes: [], result: '', tenge: g.logic.tenge, hits: {}, dodges: 0, landed: {},
    xp0: g.logic.xp, side: !(q && q.kind === 'main'),
  };
  if (Number(s) === 0 && q && q.level > g.logic.level) note(`quest level ${q.level} but player level ${g.logic.level}`);
  log(`STEP ${key}: ${B.cur.title}`);
  if (B.opts.stopAt && key === B.opts.stopAt) {
    log(`stop-at ${key}: run ends here`);
    B.done = true;
    B.running = false;
  }
  if (T && Number(s) === 0 && q && q.kind === 'main' && !B.mapJob) B.mapJob = { taps: 0 };
  equipBest();
  B.task = null;
  B.taskRuns = 0;
  // a side job back from a happening keeps the time it had already gone without progress: seed 4's job_butts
  // was broken off by a happening every 300 to 400 s, each return set this clock to nought, and its 600 s never came
  B.progressT = B.t - (B.sideIdle[key] ?? 0);
  B.lastCounts = JSON.stringify(mainQuest()?.counts ?? []);
}
/** side job step -> game seconds gone without progress when a happening broke it off (side.js clears it when the job ends) */
B.sideIdle = {};

function endStep(result) {
  const c = B.cur;
  if (!c) return;
  c.secs = +(B.t - c.t0).toFixed(1);
  if (c.side && g.logic.data.quests[c.key.split(':')[0]]?.kind !== 'happening') B.sideIdle[c.key] = B.t - B.progressT;
  c.lvl1 = g.logic.level;
  c.result = c.result || result;
  c.gearEnd = gearLine();
  c.tenge1 = g.logic.tenge;
  // who hurt the rider in this step (only worth a line when there were deaths or an elite)
  const hs = Object.entries(c.hits).sort((x, y) => y[1].sum - x[1].sum);
  const big = hs.filter(([id, h]) => c.deaths > 0 || (g.logic.data.enemies[id]?.tier ?? 'normal') !== 'normal' || h.sum > 150);
  if (big.length) c.notes.push('hits taken (hp ' + g.player.maxHp + '): ' + big.slice(0, 4).map(([id, h]) => `${id} ${h.n}x avg ${Math.round(h.sum / h.n)} max ${Math.round(h.max)}`).join('; ') + (c.dodges ? `; ${c.dodges} telegraph escapes` : ''));
  for (const [id, h] of Object.entries(c.landed)) {
    if (h.n < 3) continue;
    c.notes.push(`blows landed on ${id}: ${h.n} (${(h.n / Math.max(c.secs, 1) * 60).toFixed(1)}/min), avg ${Math.round(h.sum / h.n)} max ${Math.round(h.max)}, ${Math.round(h.sum)} in all`);
  }
  B.steps.push(c);
  B.cur = null;
}

function watchdog() {
  const counts = JSON.stringify(mainQuest()?.counts ?? []);
  if (counts !== B.lastCounts) {
    B.lastCounts = counts;
    B.progressT = B.t;
  }
  const limit = B.cur.side ? B.opts.sideTimeout ?? 600 : B.opts.stepTimeout;
  // levelling up for the step is progress of its own (it has its own time cap)
  if (B.grinding) B.progressT = B.t;
  if (B.t - B.progressT < limit) return;
  const p = P();
  const near = enemies().filter((a) => a.alive && dist(a.x, a.z) < 60).map((a) => `${a.def.id}${a.hidden ? '(hidden)' : ''}${a.aggro ? '!' : ''}@${dist(a.x, a.z).toFixed(0)}m`).slice(0, 8);
  log(`BLOCKED ${B.cur.key}: no progress for ${limit}s. doing="${B.doing}" pos=${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)} room=${g.player.room || '-'} mounted=${g.player.mounted} hp=${Math.round(g.player.hp)}/${g.player.maxHp} phase=${g.world.sky.phase} counts=${counts} prompt=${g.director.prompt ? g.director.prompt.id : '-'} enemies=[${near.join(' ')}]`);
  B.cur.result = 'BLOCKED';
  B.cur.notes.push(`BLOCKED after ${limit}s: ${B.doing}`);
  shot('blocked_' + B.cur.key.replace(':', '_'));
  if (B.cur.side) {
    // a side job or happening: give it up and go on with the rest
    B.sideBlocked = B.cur.key;
    B.progressT = B.t;
    B.task = null;
  } else if (B.opts.skip) {
    const now = g.logic.debugStep();
    B.cur.result = 'BLOCKED-skipped';
    log(`--skip: debugStep -> ${now}`);
    B.progressT = B.t;
  } else {
    B.running = false;
    B.done = true;
    endStep('BLOCKED');
    log('honest run stops here');
  }
}

let lastAlive = true;

/** Credit a blow to the living foe nearest its origin (per step: count, total, largest). */
function recordHit(amount, fx, fz) {
  const c = B.cur;
  if (amount > 0) B.lastHurtT = B.t;
  if (!c || amount <= 0) return;
  let best = null;
  let bd = 40;
  for (const a of g.combat.enc.actors) {
    if (!a.alive) continue;
    const d = Math.hypot(a.x - fx, a.z - fz);
    if (d < bd) {
      bd = d;
      best = a;
    }
  }
  const id = best ? best.def.id : 'unknown';
  const h = (c.hits[id] ??= { n: 0, sum: 0, max: 0 });
  h.n++;
  h.sum += amount;
  h.max = Math.max(h.max, amount);
}

/** Blows landed on elites and bosses this step (from their health, every frame), and a trace line every 3 s. */
function watchBosses() {
  const c = B.cur;
  for (const a of g.combat.enc.actors) {
    if (!a.def || a.def.tier === 'normal' || !a.alive) continue;
    const lh = B.bossHp.get(a);
    if (lh !== undefined && a.hp < lh - 0.5 && c) {
      const h = (c.landed[a.def.id] ??= { n: 0, sum: 0, max: 0 });
      h.n++;
      h.sum += lh - a.hp;
      h.max = Math.max(h.max, lh - a.hp);
    }
    B.bossHp.set(a, a.hp);
    if (B.opts.trace && a.def.tier === 'boss' && a.aggro && B.frames % 180 === 0) {
      const pv = B.bossPos.get(a);
      const sp = pv ? Math.hypot(a.x - pv.x, a.z - pv.z) / Math.max(1e-3, B.t - pv.t) : 0;
      B.bossPos.set(a, { x: a.x, z: a.z, t: B.t });
      const st = g.steed;
      log(`TRACE ${a.def.id} ph${a.phase ?? '-'} hp ${Math.round(a.hp)} at ${a.x.toFixed(0)},${a.z.toFixed(0)} wp ${a.mem.wp ?? '-'} d ${dist(a.x, a.z).toFixed(1)} his speed ${sp.toFixed(1)} mine ${g.player.mounted ? st.speed.toFixed(1) : 'foot'} stam ${st.stamina !== undefined ? Math.round(st.stamina) : '-'} pose ${a.pose} doing ${B.doing}`);
    }
  }
}

/** A horse holds at a brink (5df2c08): log every hold of 1 s or more, and after 1 s turn the way that is not a drop. */
function brinkAhead(x, z, yaw) {
  const fx = -Math.sin(yaw);
  const fz = -Math.cos(yaw);
  const here = g.world.ground(x, z);
  for (const far of [2.5, 4, 6]) if (here - g.world.ground(x + fx * far, z + fz * far) >= far * 1.2 + 0.6) return true;
  return false;
}
function brinkGuard() {
  const p = g.player;
  const yaw = C.yaw ?? g.rig.yaw;
  const pushing = p.mounted && !p.room && p.alive && C.my > 0.3;
  const at = pushing && brinkAhead(p.pos.x, p.pos.z, yaw) && Math.abs(g.steed.speed) < 2;
  if (at) {
    if (B.brinkT === undefined) {
      // held at a brink again close to the last one: let the planner take the next few seconds
      if (B.lastBrink && B.t - B.lastBrink.t < 15 && hyp(p.pos.x - B.lastBrink.x, p.pos.z - B.lastBrink.z) < 8) B.brinkNavT = B.t + 10;
      B.lastBrink = { t: B.t, x: p.pos.x, z: p.pos.z };
      B.brinkT = B.t;
      B.brinkPos = `${p.pos.x.toFixed(0)},${p.pos.y.toFixed(0)},${p.pos.z.toFixed(0)}`;
      B.brinkDoing = B.doing;
    }
  } else if (B.brinkT !== undefined && !(B.brinkTurnT > B.t)) {
    const held = B.t - B.brinkT;
    if (held >= 1) log(`BRINK hold ${held.toFixed(1)} s at ${B.brinkPos} doing ${B.brinkDoing}${held >= 3 ? ' (3 s or more)' : ''}`);
    B.brinkT = undefined;
  }
  // a rider turns from the edge: the side without a drop, for a second
  if (B.brinkTurnT > B.t) {
    C.yaw = B.brinkYaw;
    C.my = 1;
    C.mx = 0;
    return;
  }
  if (at && B.t - B.brinkT > 1) {
    const left = yaw + 1.3;
    const right = yaw - 1.3;
    const lOk = !brinkAhead(p.pos.x, p.pos.z, left);
    const rOk = !brinkAhead(p.pos.x, p.pos.z, right);
    B.brinkYaw = lOk && !rOk ? left : rOk && !lOk ? right : (B.brinkSide = !B.brinkSide) ? left : yaw + Math.PI;
    B.brinkTurnT = B.t + 1.2;
  }
}

/** Watch only: standing within 2 m for 10 s or more with no foe close and nothing to wait for (a wedge or a stall). */
function watchStill() {
  const p = g.player;
  const x = p.pos.x;
  const z = p.pos.z;
  if (B.stillT === undefined || Math.hypot(x - B.stillX, z - B.stillZ) > 2 || !p.alive) {
    if (B.stillLogged) log(`STILL ended after ${(B.t - B.stillT).toFixed(0)} s at ${B.stillX.toFixed(0)},${B.stillZ.toFixed(0)}`);
    B.stillX = x;
    B.stillZ = z;
    B.stillT = B.t;
    B.stillLogged = false;
    return;
  }
  if (B.stillLogged || B.t - B.stillT < 10) return;
  if (/talk|dialogue|rest|wait|dead|catching|shop|healer|door/.test(B.doing || '')) return;
  for (const a of enemies()) if (a.alive && a.aggro && dist(a.x, a.z) < 8) return;
  B.stillLogged = true;
  const t = B.huntTgt && B.huntTgt.alive && /^fight /.test(B.doing || '') ? B.huntTgt : null;
  const ts = t ? ` | it ${t.def.id} at ${t.x.toFixed(0)},${t.y.toFixed(0)},${t.z.toFixed(0)} (ground ${g.world.ground(t.x, t.z).toFixed(0)}) pose ${t.pose} mode ${t.mem?.mode ?? '-'} aggro ${!!t.aggro} invulnerable ${!!t.invulnerable}` : '';
  log(`STILL 10 s at ${x.toFixed(0)},${p.pos.y.toFixed(0)},${z.toFixed(0)} ${p.mounted ? 'mounted' : 'on foot'} room=${p.room || '-'} doing ${B.doing}${ts}`);
}

/** Elites and bosses: how long from the first blow either way to the kill. */
function watchElites() {
  for (const a of g.combat.enc.actors) {
    if (!a.def || a.def.tier === 'normal') continue;
    const e = B.engaged.get(a);
    if (!e && a.alive && (a.aggro || a.hp < a.maxHp)) B.engaged.set(a, { t0: B.t, done: false });
    else if (e && !e.done && !a.alive) {
      e.done = true;
      const secs = (B.t - e.t0).toFixed(0);
      log(`KILLED ${a.def.id} (L${a.def.level ?? '?'}, ${Math.round(a.maxHp)} hp) after ${secs}s engaged`);
      if (B.cur) B.cur.notes.push(`killed ${a.def.id} in ${secs}s from first contact`);
    }
  }
}
function observe() {
  const p = g.player;
  // damage taken
  if (p.hp < B.lastHp && p.alive) {
    B.dmg += B.lastHp - p.hp;
    if (B.cur) B.cur.dmg += B.lastHp - p.hp;
  }
  B.lastHp = p.hp;
  if (lastAlive && !p.alive) {
    B.deaths++;
    if (B.cur && /^mq_khan:[23]$/.test(B.cur.key) && B.opts.khanFall && !B.khanFell) {
      B.khanFell = true;
      const k = g.combat.enc.actors.find((a) => a.alive && a.def.archetype === 'khan');
      log(`KHAN-FALL test: rider fell; khan ${k ? `hp ${Math.round(k.hp)} phase ${k.phase} at ${k.x.toFixed(0)},${k.z.toFixed(0)} room ${k.room || 'field'}` : 'not found'}`);
      B.khanFallWatch = B.t;
    }
    if (B.cur) B.cur.deaths++;
    const th = threat(30);
    log(`DIED (${B.deaths}) at ${p.pos.x.toFixed(0)},${p.pos.z.toFixed(0)}${th ? ' to ' + th.def.id : ''}`);
    B.task = null; // after the respawn, plan again from the ford
    B.grinding = false;
    B.engaged = new Map(); // bosses come back whole: the clock starts again
  }
  lastAlive = p.alive;
  if (B.frames % 15 === 0) watchElites();
  watchBosses();
  if (B.frames % 30 === 0) watchStill();
  // test (--khan-fall): where and how the Khan stands when the fight resumes
  if (B.khanFallWatch && g.player.alive && B.t - B.khanFallWatch > 4 && B.frames % 30 === 0) {
    const k = g.combat.enc.actors.find((a) => a.alive && a.def.archetype === 'khan');
    if (k) {
      B.khanFallWatch = 0;
      log(`KHAN-FALL test: fight resumes; khan hp ${Math.round(k.hp)} phase ${k.phase} mounted ${!!k.mounted} at ${k.x.toFixed(0)},${k.y.toFixed(0)},${k.z.toFixed(0)} room ${k.room || 'field'}; rider at ${P().x.toFixed(0)},${P().z.toFixed(0)} room ${g.player.room || 'field'}`);
    }
  }
  // under the floor on the surface
  if (!p.room && p.alive) {
    // (the land's own height too: under the bridge's deck a rider swimming the river is not under the ground)
    const gy = Math.min(g.world.ground(p.pos.x, p.pos.z), g.world.zone.heightAt(p.pos.x, p.pos.z));
    if (p.pos.y < gy - 2.5 && !B.fellNoted) {
      B.fellNoted = true;
      note(`below the ground at ${p.pos.x.toFixed(0)},${p.pos.y.toFixed(1)},${p.pos.z.toFixed(0)} (ground ${gy.toFixed(1)})`);
      shot('under_ground');
    }
    // fell off the world (past the zone edge nothing holds you): the game never recovers
    if (!p.room && p.pos.y < gy - 60) {
      log(`FELL OUT OF THE WORLD at ${p.pos.x.toFixed(0)},${p.pos.z.toFixed(0)}`);
      if (B.cur) B.cur.notes.push('fell out of the world (zone edge)');
      if (B.opts.skip) {
        // survey only: put the rider back at camp
        const cx = CAMPFIRE.x + 4;
        const cz = CAMPFIRE.z + 4;
        if (g.player.mounted) g.player.dismount(true);
        g.steed.x = cx + 3;
        g.steed.z = cz;
        g.steed.y = g.world.ground(cx + 3, cz);
        g.steed.speed = 0;
        g.player.teleport(cx, g.world.ground(cx, cz) + 0.5, cz);
        log('--skip: put back at camp (survey run)');
        B.task = null;
      } else {
        B.running = false;
        B.done = true;
        if (B.cur) endStep('BLOCKED');
        log('honest run stops here');
      }
    }
  }
  if (B.opts.side) sideObserve();
  const key = keyNow();
  if (!B.cur || B.cur.key !== key) {
    if (key === 'none') {
      if (B.cur) endStep('done');
      if (g.logic.hasFlag('game:complete') || g.logic.questState('mq_khan') === 'done') {
        if (!B.mainDoneLogged) {
          log('MAIN QUEST COMPLETE');
          B.endT = B.t;
        }
        B.mainDoneLogged = true;
        if (endCards() && (!B.opts.side || B.sideDone)) {
          B.done = true;
          B.running = false;
        }
      }
    } else beginStep(key);
  }
}

// ------------------------------------------------------------------ the frame

function brain() {
  const p = g.player;
  // the title card (a run with --touch starts on it, as a phone player does)
  if (g.front && g.front.open === 'title') {
    B.doing = 'title card';
    if (B.frames % 30 === 0) {
      const b = document.querySelector('button[data-a="ride"]');
      if (uiTap(b, 'title "' + (b ? b.textContent.trim() : 'ride') + '"')) log('title card: tapped ' + (b ? b.textContent.trim() : '?'));
    }
    return;
  }
  if (!p.alive) {
    B.doing = 'dead';
    return;
  }
  if (g.menus.open === 'name') {
    if (B.frames % 10 === 0) nameFrame();
    return;
  }
  // the last card after the khan (it holds every input): "Keep riding"
  if (g.front && g.front.open === 'end') {
    if (B.frames % 30 === 0) {
      const btn = [...document.querySelectorAll('button[data-a="close"]')].find((b) => /keep riding/i.test(b.textContent || ''));
      if (btn) {
        log('end card: Keep riding');
        if (T) T.tap(btn, 'end card "Keep riding"');
        else btn.click();
      }
    }
    return;
  }
  if (g.director.shop) {
    shopFrame();
    return;
  }
  if (g.director.board) {
    if (B.want.board !== undefined) boardFrame();
    else uiClose('board');
    return;
  }
  if (g.director.dialogue) {
    dialogueFrame();
    return;
  }
  if (T && B.bagJob) {
    B.doing = 'bag: ' + B.bagJob.id;
    bagFrame();
    return;
  }
  if (T && B.mapJob) {
    mapFrame();
    return;
  }
  if (g.menus.open) {
    uiClose(g.menus.open);
    return;
  }
  if (B.frames % 300 === 0) equipBest();
  // rest a moment when hurt and nothing is near (health comes back on its own)
  // (never while blows are still landing: one we gave up on as untouchable may still reach us)
  if (p.hp < p.maxHp * 0.45 && !threat(25) && B.t - (B.lastHurtT ?? -99) > 3 && !g.riding.busy && !g.player.room) {
    B.doing = 'catching breath';
    B.interrupted = true;
    return;
  }
  // a warning on the ground under us: get out first
  if (offering() && g.player.alive && !g.player.room) {
    // ride beside him and take what comes
    const k = g.combat.enc.actors.find((a) => a.alive && a.def.archetype === 'khan');
    B.doing = 'KHAN-FALL test: offering';
    if (k) {
      const d = dist(k.x, k.z);
      if (d > 2) steerDir(k.x - P().x, k.z - P().z, 1);
    }
    B.interrupted = true;
    return;
  }
  if (!g.riding.busy && !B.doing.startsWith('courier') && escapeTelegraph()) {
    B.interrupted = true;
    return;
  }
  // defend: something is biting, and the task is not already a fight
  let th = threat(9);
  // one we cannot touch (an archer up on a ledge, a foe across the chasm): stop squaring up to it after 6 s
  if (th) {
    if (B.defTarget !== th || th.hp < B.defHp - 1) {
      B.defTarget = th;
      B.defHp = th.hp;
      B.defT = B.t;
    } else if (B.t - B.defT > 6) {
      B.noDefend.set(th, B.t + 20);
      B.defTarget = null;
      th = null;
    }
  } else B.defTarget = null;
  // judge by the task's own label: the defend label itself must not count, or defending and the task
  // take turns frame by frame (the bot stood a minute in the hall's east door, half turning to a wight
  // and half walking away, never landing a blow)
  const tl = B.task ? B.taskDoing || '' : B.doing;
  // (and on the chasm span: the archers across it cannot be reached, and squaring up to them held the bot
  // half a metre short of the east ledge for minutes)
  const crossing = g.player.room === 'chasm' && P().x < CHASM.crossedX + 1;
  const fighting = tl.startsWith('fight') || tl.startsWith('passes') || tl.startsWith('bronc') || tl.startsWith('courier') || crossing;
  if (th && !fighting && !g.riding.busy && (!p.mounted || dist(th.x, th.z) < 6)) {
    if (p.mounted) mountedFrame(th);
    else meleeFrame(th);
    B.doing = 'fight (defend) ' + th.def.id;
    B.interrupted = true;
    return;
  }
  if (!B.task) {
    const q = B.cur ? g.logic.data.quests[B.cur.key.split(':')[0]] : null;
    const slack = B.opts.grindSlack ?? 1;
    // the level wanted: the quest's, or near the elite this step sends you against
    let need = q ? q.level - slack : 0;
    for (const x of objectives()) {
      const d = x.o.type === 'kill' && x.o.enemy ? g.logic.data.enemies[x.o.enemy] : null;
      if (d && (d.tier === 'elite' || d.tier === 'rare')) need = Math.max(need, d.level - 1 - slack);
    }
    if (B.opts.grind && q && g.logic.level < need && !B.cur.grinded && !g.player.room && !g.riding.busy) {
      B.cur.grinded = true;
      B.task = grindTo(need);
    } else if (((B.taskRuns > 0 && potionCount() < 3) || (/^mq_(barrow|khan):[0-3]$/.test(B.cur ? B.cur.key : '') && potionCount() < 8)) && !(/^mq_khan:[23]$/.test(B.cur ? B.cur.key : '') && potionCount() > 0) && g.logic.tenge >= 60 && !g.player.room && !g.riding.busy && B.lastShop < B.t - 90) {
      // (and before going under the mound: a player stocks up for the Guardian and the Sleeper)
      // fell with the flasks gone: ride back to the healer before going in again (a player would)
      B.lastShop = B.t;
      B.task = (function* () {
        log('out of flasks (' + potionCount() + '): back to the healer first');
        yield* shopAt('healer');
        B.taskRuns = 1;
        B.task = null;
      })();
    } else if (!B.cur) {
      // main quest done, the side agenda still going: wait for the next job
      B.doing = 'idle (side agenda)';
      return;
    } else B.task = planFor(B.cur.key);
    B.taskRuns++;
    if (B.taskRuns > 1) log(`re-planning ${B.cur ? B.cur.key : ''} (#${B.taskRuns})`);
  }
  // an interrupt (breath, defend) may have overwritten the label: put the task's back
  if (B.interrupted) {
    B.doing = B.taskDoing;
    B.interrupted = false;
  }
  const r = B.task.next();
  B.taskDoing = B.doing;
  if (r.done) B.task = null;
}

/** --touch: open the map from the minimap, look at it a moment, close it. */
function mapFrame() {
  const J = B.mapJob;
  B.doing = 'reading the map';
  if (J.tap0 === undefined) J.tap0 = T.stats.taps;
  if (B.frames < (B.uiNext ?? 0)) return;
  B.uiNext = B.frames + 8;
  J.taps++;
  if (g.menus.open === 'map') {
    if (!J.openAt) {
      J.openAt = B.t;
      const cv = document.querySelector('.mn .pn .mp canvas');
      J.seen = cv ? `${cv.clientWidth}x${cv.clientHeight} map` : 'no map canvas';
    }
    if (B.t - J.openAt < 1.5) return;
    uiClose('map', true);
    return;
  }
  if (J.openAt || J.taps > 10) {
    log(`map read by touch: ${J.openAt ? 'opened from the minimap and closed' : 'NEVER OPENED'} (${J.seen ?? '-'}; ${T.stats.taps - J.tap0} taps)`);
    if (!J.openAt) T.finding('stuck', 'open the map');
    B.mapJob = null;
    B.mapsRead = (B.mapsRead ?? 0) + (J.openAt ? 1 : 0);
    return;
  }
  if (g.menus.open) {
    uiClose(g.menus.open, true);
    return;
  }
  // a phone has no minimap: the HUD's one button opens map, bag and song; then the map (order 2.12)
  const map = document.querySelector('.q-pop.on button[data-m="map"]');
  T.tap(map || g.hud.el.menu, map ? 'map button' : 'the one button');
}

B.chores = {
  // a purchase at the healer, by touch
  *chore_shop() {
    B.shopForce = potionCount() + 1; // one more flask than he has
    const n0 = B.shopsByTouch ?? 0;
    yield* shopAt('healer');
    B.shopForce = false;
    return (B.shopsByTouch ?? 0) > n0;
  },
  // a weapon put on from the bag (and the better one back on)
  *chore_weapon() {
    const L = g.logic;
    const cur = L.equipped('melee');
    const other = L.list().find((e) => e.item.weaponClass && e.item.weaponClass !== 'bow' && e.item.weaponClass !== 'javelin' && (e.item.level ?? 1) <= L.level && (!cur || e.item.id !== cur.id));
    if (!other) {
      if (!cur) {
        note('chore_weapon: no melee weapon at all');
        return false;
      }
      // nothing else to wield: the sabre is taken off and put back on, both through the bag
      log(`chore_weapon: no other melee weapon in the bag; taking ${cur.id} off and on again`);
      B.bagJob = { id: cur.id, slot: 'melee', taps: 0, t0: B.t, why: 'off and on again', off: true };
      for (let k = 0; k < 900 && B.bagJob; k++) yield;
      return L.equipped('melee')?.id === cur.id;
    }
    B.bagJob = { id: other.item.id, slot: 'melee', taps: 0, t0: B.t, why: 'the chore' };
    for (let k = 0; k < 600 && B.bagJob; k++) yield;
    const ok = L.equipped('melee')?.id === other.item.id;
    if (cur && ok) {
      B.bagJob = { id: cur.id, slot: 'melee', taps: 0, t0: B.t, why: 'back to the better one' };
      for (let k = 0; k < 600 && B.bagJob; k++) yield;
    }
    return ok;
  },
  *chore_map() {
    B.mapJob = { taps: 0 };
    for (let k = 0; k < 600 && B.mapJob; k++) yield;
    return true;
  },
};

function frame() {
  C = newCtl();
  // a target the bow was on has fallen: how long it took from the first draw
  if (B.bowKill && !(B.bowKill.a.alive && B.bowKill.a.hp > 0)) {
    const k = B.bowKill;
    if (B.t - k.last < 3) {
      (B.bowKills = B.bowKills || []).push({ id: k.id, key: k.key, secs: +(k.last - k.t0).toFixed(1) });
      log(`bow kill: ${k.id} in ${(k.last - k.t0).toFixed(1)} s of bow work`);
    }
    B.bowKill = null;
  }
  if (surf) surf.now = B.t;
  if (under) under.now = B.t;
  observe();
  if (!B.running) return;
  try {
    brain();
  } catch (e) {
    B.error = String(e && e.stack ? e.stack : e);
    log('BOT ERROR ' + B.error);
    B.task = null;
  }
  brinkGuard();
  applyCtl();
  g.frame(DT);
  B.t += DT;
  B.frames++;
  // --step-shots S: a picture S seconds into each step and every 30 s after, for a board of the story's beats
  if (B.opts.stepShots && B.cur && !shotWanted) {
    const into = B.t - B.cur.t0 - B.opts.stepShots;
    if (into >= 0 && (B.cur.shots ?? 0) <= into / 30) {
      B.cur.shots = (B.cur.shots ?? 0) + 1;
      shot(`step_${B.cur.key.replace(':', '_')}_${B.cur.shots}`);
    }
  }
  if (shotWanted) {
    try {
      const url = document.getElementById('game').toDataURL('image/jpeg', 0.8);
      B.shots.push({ name: shotWanted, data: url });
    } catch (e) {
      log('screenshot failed ' + e);
    }
    shotWanted = null;
  }
  if (B.cur) watchdog();
}

// --steady (the swarm): every animation frame runs exactly `speed` sim frames, so a
// run is the same frames whatever the machine's load; without it a frame stops
// early after 60 ms of wall clock. B.inPump is up while the bot's frames run (the
// swarm's page clock puts the timers they set on the game's own time).
function pump() {
  if (!B.running) return;
  const t0 = performance.now();
  const n = Math.max(1, Math.round(B.opts.speed));
  B.inPump = true;
  try {
    for (let i = 0; i < n && B.running; i++) {
      frame();
      if (!B.opts.steady && performance.now() - t0 > 60) break;
    }
  } finally {
    B.inPump = false;
  }
  const el = performance.now() - t0;
  B.fps = B.fps ? B.fps * 0.95 + (n / Math.max(1, el)) * 1000 * 0.05 : 60;
  if (B.running) requestAnimationFrame(pump);
  else finish();
}

function finish() {
  if (B.cur && B.done) endStep(B.cur.result || 'stopped');
  g.paused = false;
  if (T) T.release();
  g.input.script = null;
  for (const b of ours) g.input.release(b);
  ours.clear();
  log('bot stopped');
}

B.report = () => {
  const rows = [...B.steps];
  if (B.cur) rows.push({ ...B.cur, secs: +(B.t - B.cur.t0).toFixed(1), lvl1: g.logic.level, result: B.cur.result || 'in progress' });
  return JSON.stringify({
    t: +B.t.toFixed(1), deaths: B.deaths, potions: B.potions, dmg: Math.round(B.dmg), level: g.logic.level, xp: g.logic.xp, tenge: g.logic.tenge,
    gear: gearLine(), done: B.done, complete: g.logic.hasFlag('game:complete'), notes: B.notes, side: B.opts.side ? sideSummary() : null,
    touch: T ? T.summary() : null, bowKills: B.bowKills ?? [], maps: B.mapsRead ?? 0, view: `${innerWidth}x${innerHeight}`, steps: rows.map((r) => ({
      key: r.key, secs: r.secs, deaths: r.deaths, qlevel: r.qlevel, lvl0: r.lvl0, lvl1: r.lvl1, dmg: Math.round(r.dmg), potions: r.potions, gear: r.gearEnd || r.gear,
      result: r.result, notes: r.notes, grind: Math.round(r.grind || 0), side: !!r.side,
    })),
  });
};
B.stop = () => {
  B.running = false;
};

export async function start(opts = {}) {
  g = window.__game;
  if (!g) throw new Error('no window.__game');
  Object.assign(B.opts, opts);
  if (B.opts.touch) {
    T = makeTouch(g, log);
    log(`TOUCH mode: ${innerWidth}x${innerHeight}, layout ${g.hud.layout}, pointer events only (no input.press/script, no rig writes)`);
  }
  const t0 = performance.now();
  surf = buildSurface(g);
  under = buildBarrow();
  log(`nav grids built in ${(performance.now() - t0).toFixed(0)} ms (surface ${surf.nx}x${surf.nz}, ${surf.brinkEdges} brink edges, barrow ${under.nx}x${under.nz})`);
  if (B.opts.from) {
    // test setup (not an honest run): jump the main quest to a step
    let guard = 0;
    while (keyNow() !== B.opts.from && keyNow() !== 'none' && guard++ < 80) g.logic.debugStep();
    if (B.opts.hour !== undefined) g.world.sky.hour = B.opts.hour;
    log(`SETUP: jumped to ${keyNow()} with debugStep (test run, not honest)`);
    // a jump skips the loot and the shops: hand over what a player of this level would carry (shop and drop gear at or under the level)
    const L = g.logic;
    const best = {};
    for (const it of Object.values(L.data.items)) {
      if (!it.slot || (it.level ?? 1) > L.level || it.unique || (it.value ?? 0) <= 0) continue;
      const slot = it.weaponClass ? (it.weaponClass === 'bow' || it.weaponClass === 'javelin' ? 'ranged' : 'melee') : it.slot;
      if (slot === 'ranged' && it.weaponClass !== 'bow') continue;
      if (!best[slot] || gearScore(it) > gearScore(best[slot])) best[slot] = it;
    }
    const got = [];
    for (const it of Object.values(best)) {
      L.add(it.id, 1);
      L.equip(it.id);
      got.push(it.id);
    }
    const flask = L.level >= 10 ? 'kumis_old' : 'kumis';
    L.add(flask, 8);
    log('SETUP: kit for L' + L.level + ': ' + got.join(', ') + ', 8 ' + flask + ' (test run)');
  }
  if (B.opts.accept) {
    // test setup (not an honest run): take these quests or board jobs without the board's deal
    for (const id of B.opts.accept.split(',')) log(`SETUP: accept ${id}: ${g.logic.accept(id) ? 'taken' : 'refused'} (test run)`);
  }
  if (B.opts.ranged) {
    // test setup (not an honest run): this in the ranged slot, as the game puts on the first one picked up
    g.logic.add(B.opts.ranged, 1);
    g.logic.equip(B.opts.ranged);
    log('SETUP: ' + (g.logic.equipped('ranged')?.id ?? '-') + ' in the ranged slot (test run)');
  }
  if (B.opts.place) {
    // test setup (not an honest run): stand the rider here, mounted, wherever that is (the river too: no settling)
    const [x, z] = B.opts.place;
    const p = g.player;
    if (p.mounted) p.dismount();
    p.teleport(x, g.world.ground(x, z) + 0.1, z, 0);
    const s = g.steed;
    s.x = x;
    s.z = z;
    s.y = g.world.ground(x, z);
    s.speed = 0;
    if (p.canRide) p.mount();
    log(`SETUP: placed at ${x},${P().y.toFixed(1)},${z} ${p.mounted ? 'mounted' : 'on foot'} (test run, not honest)`);
  }
  // game.ts 62630f2 keeps Combat's hook: the patch would fire every arrow twice
  if (B.opts.patchBow && /loose|playerShoot/.test(String(g.player.onShoot))) {
    log('PATCH: --patch-bow ignored, the game already looses the arrow');
    B.opts.patchBow = false;
  }
  if (B.opts.patchBow) {
    // survey only: emulate the presentation fix (game.ts wireAudio overwrites Combat's onShoot hook)
    const prev = g.player.onShoot;
    // the arrow first, then the sound and the camera kick (kick first would lift every shot ~0.03 rad)
    g.player.onShoot = (cls, power) => {
      g.combat.playerShoot(cls, power);
      prev?.(cls, power);
    };
    log('PATCH: player.onShoot chained to combat.playerShoot (survey run, not honest)');
  }
  // watch only: which foe landed each blow (the hurt hook gives the blow's origin)
  const prevHurt = g.combat.onPlayerHurt;
  g.combat.onPlayerHurt = (amount, fx, fz) => {
    prevHurt?.(amount, fx, fz);
    recordHit(amount, fx, fz);
  };
  // watch only: the horse rearing at a brink (5df2c08)
  const prevBrink = g.player.onBrink;
  g.player.onBrink = () => {
    prevBrink?.();
    const pp = g.player.pos;
    log(`REAR at brink ${pp.x.toFixed(0)},${pp.y.toFixed(0)},${pp.z.toFixed(0)} doing ${B.doing}`);
  };
  // watch only: the horse balking at ground it cannot take (1d2c9e5)
  g.bus?.on?.('toast', (e) => {
    if (e && /balks/.test(e.text || '')) {
      const pp = g.player.pos;
      log(`BALK at ${pp.x.toFixed(0)},${pp.y.toFixed(0)},${pp.z.toFixed(0)} doing ${B.doing}`);
    }
  });
  if (B.opts.side) sideStart();
  B.lastHp = g.player.hp;
  g.paused = true;
  B.running = true;
  observe();
  requestAnimationFrame(pump);
  return 'started';
}
B.start = start;

// for side.js (the side content plays through the same moves)
export {
  g, B, C, DT, TAU, hyp, clamp, wrap, poi, yawTo, log, note, shot, P, dist, keyNow, objectives, enemies, threat, npcSpot, surf,
  travelTo, mountUp, dismount, wait, talkTo, restUntil, hunt, steerDir, potionCount, shopAt, endStep, matches, archery,
};
