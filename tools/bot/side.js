// Side content for the playthrough bot (--side): side quests, bounties, the
// races, the courier ride, kokpar and the happenings, played between the main
// quest's steps the way a player picks them up, through the same moves as the
// main quest (stick, camera, buttons, dialogue options, the bounty board panel).
//
// How it hooks in (bot.js): sideObserve() runs every frame before the step key
// is read; sideKey() puts a side job's or a happening's key ahead of the main
// quest's ('sq_lambs:0', 'b_faceless:accept', 'race_sky:run', ...); planFor()
// asks sidePlan(key) first. The main quest's own steps are left alone; jobs
// are only started at a main step that is a natural pause (step 0 or a "go
// back and talk" step, never in the barrow or the khan's fight).

import {
  g, B, C, DT, hyp, clamp, wrap, poi, log, note, P, dist, keyNow, objectives, npcSpot, surf,
  travelTo, mountUp, dismount, wait, talkTo, restUntil, hunt, steerDir,
} from './bot.js';
import { VISTAS } from '/src/play/placements.ts';

// ------------------------------------------------------------------ the agenda

// id, kind (quest | bounty | act), the main quest that must be done first, the level to wait for
const AGENDA = [
  ['sq_lambs', 'quest', 'mq_arrival', 2],
  ['sq_ribbons', 'quest', 'mq_arrival', 3],
  ['sq_pelts', 'quest', 'mq_arrival', 3],
  ['b_cull_wolves', 'bounty', 'mq_wolves', 3],
  ['sq_tusks', 'quest', 'mq_wolves', 4],
  ['sq_race', 'quest', 'mq_horse', 4],
  ['sq_kokpar', 'quest', 'mq_horse', 4],
  ['sq_grey_mother', 'quest', 'mq_wolves', 5],
  ['b_kokzhal', 'bounty', 'mq_wolves', 5],
  ['sq_petroglyphs', 'quest', 'mq_horse', 5],
  ['courier_lotus', 'act', 'mq_courier', 1],
  ['sq_lotus', 'quest', 'mq_courier', 6],
  ['sq_caches', 'quest', 'mq_horse', 6],
  ['race_dragon', 'act', 'mq_horse', 4],
  ['race_sky', 'act', 'mq_horse', 4],
  ['sq_vistas', 'quest', 'mq_eagle', 6],
  ['sq_feathers', 'quest', 'mq_eagle', 7],
  ['sq_ak_bars', 'quest', 'mq_eagle', 9],
  ['b_faceless', 'bounty', 'mq_riders', 10],
];
const HAPS = ['hap_wolf_raid', 'hap_stampede', 'hap_caravan', 'hap_storm_front', 'hap_ghost_procession'];
const MAX_TRIES = { quest: 2, bounty: 4, act: 1 };

const S = {
  jobs: [],
  haps: {},
  acts: [],
  mainKey: '',
  hapComp0: 0,
};

const L = () => g.logic;
const active = (id) => L().active().find((q) => q.id === id) || null;
const need = (o) => o.count ?? 1;

function mainKeyNow() {
  const q = L().active().find((p) => L().data.quests[p.id].kind === 'main');
  return q ? `${q.id}:${q.step}` : 'none';
}

/** A main step a player would break off at to do something else. */
function pauseAt(key) {
  if (key === 'none') return true;
  const [id, s] = key.split(':');
  if (/^mq_(barrow|khan)$/.test(id)) return false;
  const st = L().data.quests[id]?.steps[Number(s)];
  return Number(s) === 0 || (!!st && st.objectives[0]?.type === 'talk');
}

function safe() {
  const p = g.player;
  if (!p.alive || p.room || g.riding.busy || g.director.dialogue) return false;
  for (const a of g.combat.enc.actors) if (a.alive && a.aggro && !a.hidden && dist(a.x, a.z) < 15) return false;
  return true;
}

export function sideStart() {
  // (test runs: --side-only a,b keeps just those jobs)
  const only = B.opts.sideOnly ? B.opts.sideOnly.split(',') : null;
  S.jobs = AGENDA.filter(([id]) => !only || only.includes(id)).map(([id, kind, after, lvl]) => ({ id, kind, after, lvl, state: 'pending', tries: 0, notBefore: 0, runs: [] }));
  for (const h of HAPS) S.haps[h] = { fired: 0, answered: 0, done: 0, expired: 0, events: [] };
  B.focus = null;
  B.hap = null;
  B.sideCheck = true;
  // what the game says when something is won (the toast is what the player reads)
  g.bus.on('toast', (e) => {
    if (e && e.tone === 'good' && /medal|Jigit|Batyr|Champion|bounty|Bounty/.test(e.text || '')) log(`TOAST ${e.text}`);
  });
  g.bus.on('quest:done', (e) => {
    const q = e.quest;
    if (q.kind !== 'main') log(`QUEST DONE ${q.id} (${q.kind}): reward ${q.reward.xp} xp, ${q.reward.tenge} tenge${q.reward.items ? ', ' + q.reward.items.map((i) => i.item + (i.count ? ' x' + i.count : '')).join(', ') : ''}`);
  });
  g.bus.on('quest:started', (e) => {
    const q = e.quest;
    if (q.kind !== 'main') log(`QUEST STARTED ${q.id} (${q.kind})`);
  });
  log(`SIDE agenda: ${S.jobs.length} jobs, happenings watched: ${HAPS.join(', ')}`);
}

function pickJob() {
  const lv = L().level;
  for (const j of S.jobs) {
    if (j.state !== 'pending' || j.notBefore > B.t) continue;
    if (j.after && !(L().completions(j.after) > 0)) continue;
    if (lv < j.lvl) continue;
    if (j.kind !== 'act') {
      const st = L().questState(j.id);
      if (st !== 'available' && st !== 'active') continue;
    } else if (!g.riding.available(j.id)) continue;
    return j;
  }
  return null;
}

function startJob(j) {
  j.tries++;
  j.cur = { t0: B.t, deaths0: B.deaths, dmg0: B.dmg, lvl0: L().level };
  B.focus = { id: j.id, kind: j.kind === 'act' ? 'act' : 'quest', job: j, accepted: !!active(j.id), comp0: L().completions(j.id), over: null, failed: null, tries: 0 };
  log(`SIDE start ${j.id} (${j.kind}, try ${j.tries}) at L${L().level}`);
}

function finishJob(j, result) {
  const c = j.cur;
  const run = { result, secs: +(B.t - c.t0).toFixed(1), deaths: B.deaths - c.deaths0, dmg: Math.round(B.dmg - c.dmg0), lvl0: c.lvl0, lvl1: L().level };
  j.runs.push(run);
  if (result === 'done') j.state = 'done';
  else if (j.tries >= (MAX_TRIES[j.kind] ?? 2)) j.state = 'failed';
  else j.notBefore = B.t + 300;
  log(`SIDE end ${j.id}: ${result} in ${run.secs} s, deaths ${run.deaths}, L${run.lvl0}>${run.lvl1}${j.state === 'pending' ? ' (will try again later)' : ''}`);
  B.focus = null;
  B.sideBlocked = null;
  B.sideCheck = true;
  B.task = null;
}

// ------------------------------------------------------------------ happenings

function canAnswer() {
  const p = g.player;
  if (!p.alive || p.room || g.riding.busy) return false;
  const mk = S.mainKey;
  if (/^mq_(barrow|khan)/.test(mk) || /^mq_(stones:2|riders:3|storm:2)$/.test(mk)) return false;
  return true;
}

function watchHappenings() {
  const cur = L().active().find((p) => L().data.quests[p.id].kind === 'happening');
  const id = cur ? cur.id : null;
  if (id && S.hapLive !== id) {
    const h = S.haps[id] || (S.haps[id] = { fired: 0, answered: 0, done: 0, expired: 0, events: [] });
    h.fired++;
    S.hapLive = id;
    S.hapComp0 = L().completions(id);
    S.hapT0 = B.t;
    const def = L().data.happenings[id];
    const pl = def.poi ? poi(def.poi) : def;
    S.hapAnswered = false;
    log(`HAPPENING ${id} fired (${g.world.sky.phase}, ${L().happeningLeft(id)?.toFixed(0)} s on the clock) at ${pl.x},${pl.z}, the rider ${dist(pl.x, pl.z).toFixed(0)} m off at ${P().x.toFixed(0)},${P().z.toFixed(0)} during ${S.mainKey}${B.focus ? ' / ' + B.focus.id : ''}`);
  }
  if (id && B.hap !== id && canAnswer()) {
    B.hap = id;
    if (!S.hapAnswered) S.haps[id].answered++;
    S.hapAnswered = true;
    log(`HAPPENING ${id}: answering`);
  }
  if (!id && S.hapLive) {
    const was = S.hapLive;
    const h = S.haps[was];
    const ok = L().completions(was) > S.hapComp0;
    if (ok) h.done++;
    else h.expired++;
    h.events.push({ t: +S.hapT0.toFixed(0), secs: +(B.t - S.hapT0).toFixed(0), result: ok ? 'done' : 'expired', answered: S.hapAnswered });
    log(`HAPPENING ${was} ${ok ? 'DONE' : 'EXPIRED'} after ${(B.t - S.hapT0).toFixed(0)} s${S.hapAnswered ? '' : ' (not answered: busy)'}`);
    S.hapLive = null;
    B.hap = null;
    B.task = null;
  }
}

// ------------------------------------------------------------------ the frame hook

export function sideObserve() {
  // a ride the main quest started (the courier step): keep its result too
  if (!S.curAct && B.cur && !B.cur.side && g.riding.race && g.riding.race.state !== 'done') {
    const v = g.riding.race;
    const route = g.riding.routes[v.id];
    const res = {
      id: v.id, try: S.acts.filter((a) => a.id === v.id).length + 1, t0: B.t, lvl: L().level, len: Math.round(route.length), total: route.cps.length,
      bound: +flatOut(route.length).toFixed(1), splits: [], hard: [], missed: 0, gallop: 0, stuck: [], score: null, medal: null, place: null,
      rivals: null, gains: null, tenge: 0, abort: null, medals: { ...L().data.activities[v.id].medals }, passive: true, bag0: bagMap(), tenge0: L().tenge, lastT: 0, rideT: 0,
    };
    S.acts.push(res);
    S.curAct = res;
    log(`${v.id} started by the main quest (route ${res.len} m, ${res.total} gates; flat-out bound ${res.bound} s; medals ${JSON.stringify(res.medals)}; horse x${g.steed.speedMul.toFixed(2)} speed, ${Math.round(g.steed.maxStamina)} wind)`);
  }
  watchActs();
  if (B.frames % 15 !== 0) return;
  const mk = mainKeyNow();
  if (mk !== S.mainKey) {
    S.mainKey = mk;
    if (pauseAt(mk)) B.sideCheck = true;
  }
  watchHappenings();
  const f = B.focus;
  if (f) {
    if (f.kind !== 'act' && active(f.id)) f.accepted = true;
    let over = null;
    if (B.sideBlocked && B.sideBlocked.startsWith(f.id + ':')) over = 'BLOCKED (no progress for ' + (B.opts.sideTimeout ?? 600) + ' s)';
    else if (f.kind === 'act' && f.over) over = f.over;
    else if (f.kind !== 'act' && f.accepted && !active(f.id)) over = L().completions(f.id) > f.comp0 ? 'done' : 'dropped';
    else if (f.kind !== 'act' && !f.accepted && f.failed) over = f.failed;
    if (over) finishJob(f.job, over);
    return;
  }
  if (B.hap && active(B.hap)) return;
  if (!B.sideCheck || !safe()) return;
  B.sideCheck = false;
  const j = pickJob();
  if (j) startJob(j);
  else if (mk === 'none') {
    // the main quest is over: what is left are happenings never seen to the end
    const left = S.jobs.some((x) => x.state === 'pending');
    const linger = nextLinger();
    if (linger) {
      S.lingerFor = linger;
      B.focus = { id: 'linger_' + linger, kind: 'act', job: lingerJob(linger), accepted: true, over: null };
      B.focus.job.tries++;
      B.focus.job.cur = { t0: B.t, deaths0: B.deaths, dmg0: B.dmg, lvl0: L().level };
      log(`SIDE start linger for ${linger}`);
    } else if (!left) {
      B.sideDone = true;
      log('SIDE agenda through');
    } else B.sideCheck = true; // waiting on a retry
  }
}

export function sideKey() {
  if (!B.opts.side || !g) return null;
  if (B.hap) {
    const p = active(B.hap);
    if (p) return `${B.hap}:${p.step}`;
  }
  const f = B.focus;
  if (!f) return null;
  if (f.kind === 'act') return `${f.id}:run`;
  const p = active(f.id);
  if (p) return `${f.id}:${p.step}`;
  if (!f.accepted) return `${f.id}:accept`;
  return null;
}

// ------------------------------------------------------------------ plans

export function sidePlan(key) {
  if (!B.opts.side) return null;
  const [id, s] = key.split(':');
  if (B.hap === id) return doObjectives(key);
  if (!B.focus || B.focus.id !== id) return null;
  if (s === 'accept') return acceptQuest(id);
  if (B.focus.kind === 'act') {
    if (id.startsWith('linger_')) return linger(id.slice(7));
    return (function* () {
      const r = yield* activity(id, null, 1);
      B.focus.over = r ? 'done' : 'no result';
    })();
  }
  return doObjectives(key);
}

function* acceptQuest(id) {
  const q = L().data.quests[id];
  B.doing = 'accept ' + id;
  if (q.kind === 'bounty') {
    B.want.board = id;
    yield* talkTo('bounty_board');
    yield* wait(0.5);
    if (!active(id)) {
      const seen = (B.boardSeen || []).filter((b) => !active(b));
      // not pinned up: take the lowest one there and come back when it is done (the board fills the gap)
      const filler = seen.map((b) => L().data.quests[b]).filter((b) => b && b.level <= L().level + 1).sort((a, b) => a.level - b.level)[0];
      if (filler && !S.jobs.some((j) => j.id === filler.id && j.state === 'pending')) {
        B.want.board = filler.id;
        yield* talkTo('bounty_board');
        yield* wait(0.5);
        if (active(filler.id)) {
          S.jobs.unshift({ id: filler.id, kind: 'bounty', after: null, lvl: 1, state: 'pending', tries: 0, notBefore: 0, runs: [], filler: true });
          log(`${id} is not on the board: took ${filler.id} to make room`);
        }
      }
      B.focus.failed = `not on the board (${(B.boardSeen || []).join(', ') || 'empty'})`;
    }
    return;
  }
  for (let k = 0; k < 2 && !active(id); k++) {
    yield* talkTo(q.giver, 'accept:' + id);
    yield* wait(0.5);
  }
  if (!active(id)) B.focus.failed = `${q.giver} did not offer it (state ${L().questState(id)}, L${L().level})`;
}

/** Work through the step's objectives in order (the step rolls on by itself when they are full). */
function* doObjectives(key) {
  const [qid] = key.split(':');
  let lastSpin = -1;
  while (keyNow() === key) {
    const todo = objectives().find((x) => x.have < need(x.o));
    if (!todo) {
      yield;
      continue;
    }
    const o = todo.o;
    const f0 = B.frames;
    switch (o.type) {
      case 'talk':
        yield* talkTo(o.npc);
        break;
      case 'interact':
        yield* talkTo(o.target);
        break;
      case 'pickup':
        yield* collectPickups(o.kind);
        break;
      case 'reach':
        yield* reachPoi(o);
        break;
      case 'kill': {
        const { spots, opt } = huntFor(o, qid);
        // Ak Bars keeps to Lotus Ledge, which the bot cannot climb: the nearest it found to stand and shoot from
        // (a shelf 12 m east and 4 m under the ledge, reached on foot round the north side)
        if (o.enemy === 'ak_bars' && dist(-199, -166) > 4) {
          yield* travelTo(-187, -168, { tol: 4, timeout: 90 });
          yield* travelTo(-199, -166, { tol: 2, mount: 'no', timeout: 60 });
        }
        // a cull ("eight wolves") is the common sort: the Grey Mother is a wolf too, and her own quest wants her
        const want = o.archetype && !o.enemy ? { ...o, pred: (a) => a.def.archetype === o.archetype && a.def.tier === 'normal' && (!o.group || a.group === o.group) } : o;
        yield* hunt(want, spots, opt);
        break;
      }
      case 'collect': {
        const { spots, opt } = huntFor(o, qid);
        yield* hunt({ pred: (a) => (o.item === 'wolf_pelt' ? a.def.archetype === 'wolf' : a.def.archetype === 'boar') && a.def.tier === 'normal' && !a.room }, spots, { ...opt, until: () => L().count(o.item) >= o.count });
        break;
      }
      case 'activity':
        yield* activity(o.activity, o.medal ?? null, 3);
        break;
      default:
        note(`no plan for a ${o.type} objective in ${key}`);
        yield* wait(10);
    }
    if (B.frames === f0 && lastSpin === f0) yield;
    lastSpin = B.frames;
    yield;
  }
}

/** Where to look for what a kill objective wants, and how (the spawn tables say where and when). */
function huntFor(o, qid) {
  const D = L().data;
  const sp = [];
  let phases = null;
  let always = false;
  let mounted = false;
  for (const s of D.spawns) {
    if (s.room) continue;
    const def = D.enemies[s.enemy];
    if (!def) continue;
    let ok = false;
    if (o.group) ok = s.id === o.group;
    else if (o.enemy) ok = s.enemy === o.enemy;
    else if (o.archetype) ok = def.archetype === o.archetype && !s.whenStep && !s.whenFlag && def.tier === 'normal';
    else if (o.type === 'collect') ok = (o.item === 'wolf_pelt' ? def.archetype === 'wolf' : def.archetype === 'boar') && !s.whenStep && def.tier === 'normal';
    if (!ok) continue;
    const pp = s.poi ? poi(s.poi) : null;
    const x = s.x ?? pp?.x;
    const z = s.z ?? pp?.z;
    if (x === undefined) continue;
    sp.push({ x, z, r: Math.max(6, s.radius) });
    if (s.phases) phases = [...new Set([...(phases || []), ...s.phases])];
    else always = true;
    if (def.archetype === 'ghostRider' || /rider|outrider/.test(s.enemy)) mounted = true;
  }
  if (!sp.length) {
    const q = D.quests[qid];
    const mk = q?.steps.find((st) => st.objectives.includes(o))?.marker;
    const pp = mk ? poi(mk) : null;
    if (pp) sp.push({ x: pp.x, z: pp.z, r: Math.min(pp.r, 20) });
  }
  sp.sort((a, b) => dist(a.x, a.z) - dist(b.x, b.z));
  const opt = { range: 160 };
  // the day-time spawns are listed as dawn, day (and dusk): rest until the first of them
  if (phases && !always) opt.phases = phases.includes('day') ? ['day', ...phases.filter((p) => p !== 'day')] : phases;
  if (mounted) opt.mounted = true;
  // a happening runs on a clock: no resting for it
  if (L().data.quests[qid]?.kind === 'happening') delete opt.phases;
  return { spots: sp.slice(0, 4), opt };
}

/** Walk up to each wanted pickup (nearest first) and take it. */
function* collectPickups(kind) {
  const key = keyNow();
  const skip = new Map();
  while (keyNow() === key) {
    const left = g.director.pickups.filter((p) => p.kind === kind && p.shown && !p.taken && !((skip.get(p.id) ?? -1) > B.t));
    if (!left.length) {
      B.doing = `no ${kind} left to take`;
      if (!S.noneNoted) note(`no ${kind} pickup left that the bot can reach (${[...skip.keys()].join(', ')})`);
      S.noneNoted = true;
      yield* wait(5);
      continue;
    }
    left.sort((a, b) => dist(a.x, a.z) - dist(b.x, b.z));
    const p = left[0];
    const t0 = B.t;
    B.doing = `to ${p.id} at ${p.x},${p.z}`;
    yield* travelTo(p.x, p.z, { tol: 1.2, foot: true, timeout: 240 });
    let got = false;
    for (let k = 0; k < 60 * 6; k++) {
      if (p.taken) {
        got = true;
        break;
      }
      if (g.player.mounted) {
        yield* dismount();
        continue;
      }
      const pr = g.director.prompt;
      B.doing = `taking ${p.id}`;
      if (pr && pr.id === p.id) C.tap.add('interact');
      else steerDir(p.x - P().x, p.z - P().z, dist(p.x, p.z) > 0.8 ? 0.4 : 0.05);
      yield;
    }
    if (got) log(`took ${p.id} at ${p.x},${p.z} (${(B.t - t0).toFixed(0)} s)`);
    else {
      const pr = g.director.prompt;
      note(`could not take ${p.id} at ${p.x},${p.y.toFixed(0)},${p.z}: rider at ${P().x.toFixed(0)},${P().y.toFixed(0)},${P().z.toFixed(0)}, ${dist(p.x, p.z).toFixed(1)} m off, prompt ${pr ? pr.id : 'none'}`);
      skip.set(p.id, B.t + 900);
    }
  }
}

/** Stand in a place (a vista: its standing spot). A mounted reach counts on entering, so ride in from outside. */
function* reachPoi(o) {
  const pp = poi(o.poi);
  const v = VISTAS.find((x) => x.poi === o.poi);
  const tx = v ? v.x : pp.x;
  const tz = v ? v.z : pp.z;
  const key = keyNow();
  const counted = () => {
    const m = objectives().find((x) => x.o === o);
    return !m || m.have >= need(o) || keyNow() !== key;
  };
  if (o.mounted && dist(pp.x, pp.z) < pp.r) {
    // already inside: out past the edge and back in, in the saddle
    const a = Math.atan2(P().x - pp.x, P().z - pp.z);
    B.doing = `out of ${o.poi} to ride in again`;
    yield* travelTo(pp.x + Math.sin(a) * (pp.r + 8), pp.z + Math.cos(a) * (pp.r + 8), { tol: 4, mount: 'yes', timeout: 60 });
  }
  B.doing = `reach ${o.poi}${o.mounted ? ' mounted' : ''}`;
  yield* travelTo(tx, tz, { tol: v ? 2 : Math.min(pp.r * 0.5, 6), mount: o.mounted ? 'yes' : undefined, until: counted, timeout: 400 });
  for (let k = 0; k < 60 && !counted(); k++) yield;
  if (!counted() && v) {
    // a vista can also be looked out from (the eye button)
    if (g.player.mounted) yield* dismount();
    for (let k = 0; k < 60 * 4 && !counted(); k++) {
      const pr = g.director.prompt;
      if (pr && pr.id === 'vista:' + o.poi) C.tap.add('interact');
      else steerDir(tx - P().x, tz - P().z, dist(tx, tz) > 0.6 ? 0.4 : 0.05);
      yield;
    }
  }
  if (!counted()) {
    note(`reached ${o.poi} (rider at ${P().x.toFixed(0)},${P().y.toFixed(0)},${P().z.toFixed(0)}, ${dist(pp.x, pp.z).toFixed(0)} m from its centre, r ${pp.r}) but it did not count`);
    yield* wait(20);
  }
}

// ------------------------------------------------------------------ races, the courier ride, kokpar

/** What the rider owns: the bag and what he wears (a won saddle goes straight on and the old one into the bag). */
function bagMap() {
  const m = {};
  for (const e of L().list()) m[e.item.id] = e.count;
  for (const slot of ['melee', 'ranged', 'coat', 'hat', 'boots', 'charm', 'saddle', 'bridle', 'blanket']) {
    const it = L().equipped(slot);
    if (it) m[it.id] = (m[it.id] ?? 0) + 1;
  }
  return m;
}
function gains(before) {
  const now = bagMap();
  const out = [];
  for (const [id, n] of Object.entries(now)) if (n > (before[id] ?? 0)) out.push(id + (n - (before[id] ?? 0) > 1 ? ' x' + (n - (before[id] ?? 0)) : ''));
  return out;
}

/** Fastest a horse can ride `len` metres flat out (gallop on the wind he has, then canter-gallop at an even wind). */
function flatOut(len) {
  const st = g.steed;
  const G = 14.8 * st.speedMul;
  const Cn = 8.6 * st.speedMul;
  const wind = st.maxStamina / 7;
  if (len / G <= wind) return len / G;
  return (len - ((G - Cn) / 2) * wind) / ((G + Cn) / 2);
}

const MEDAL_RANK = { none: 0, bronze: 1, silver: 2, gold: 3 };

/** Ride an activity until the medal (or once): returns the last result. */
function* activity(id, medal, tries) {
  let last = null;
  for (let k = 0; k < tries; k++) {
    if (k > 0 && medal && MEDAL_RANK[L().medal(id)] >= MEDAL_RANK[medal]) break;
    const r = id === 'kokpar' ? yield* kokparRun() : yield* raceRun(id);
    if (r) last = r;
    if (!medal) break;
    if (r && MEDAL_RANK[r.medal] >= MEDAL_RANK[medal]) break;
  }
  return last;
}

/** Get the race going: the elder for the courier ride, the start post (or the steward) for a race. */
function* startRace(id) {
  const R = g.riding;
  const route = R.routes[id];
  if (id === 'courier_lotus') {
    yield* talkTo('elder', 'activity:courier_lotus');
    for (let k = 0; k < 120 && !R.race; k++) yield;
    return !!R.race;
  }
  B.doing = `to the start of ${id}`;
  yield* travelTo(route.start.x, route.start.z, { tol: 5, mount: 'yes' });
  if (!g.player.mounted) yield* mountUp();
  for (let k = 0; k < 60 * 12 && !R.race; k++) {
    B.doing = `starting ${id}`;
    const pr = g.director.prompt;
    if (R.offer && R.offer.id === id && !pr) {
      if (k % 20 === 0) C.tap.add('interact');
    } else if (pr && pr.id === 'race_steward') {
      // the steward stands on the Valley Sprint's mark: his talk offers the race
      B.want.choice = 'activity:' + id;
      if (k % 20 === 0) C.tap.add('interact');
    } else steerDir(route.start.x - P().x, route.start.z - P().z, dist(route.start.x, route.start.z) > 3 ? 0.4 : 0);
    yield;
  }
  if (!R.race) {
    note(`${id} did not start at its post (offer ${R.offer ? R.offer.id : 'none'}, prompt ${g.director.prompt ? g.director.prompt.id : 'none'}, ${dist(route.start.x, route.start.z).toFixed(1)} m from it): asking the steward`);
    yield* talkTo('race_steward', 'activity:' + id);
    for (let k = 0; k < 120 && !R.race; k++) yield;
  }
  return !!R.race;
}

/** A point inside a gate's ring on open ground (the nav grid's), on the short way from here to the gate after. */
function gateAim(c, n, p) {
  let best = null;
  let bc = Infinity;
  const cands = [{ x: c.x, z: c.z }];
  for (let k = 0; k < 16; k++) {
    const a = (k * Math.PI) / 8;
    for (const rr of [2.5, 5]) cands.push({ x: c.x + Math.cos(a) * rr, z: c.z + Math.sin(a) * rr });
  }
  for (const q of cands) {
    const cost = surf ? surf.costAt(q.x, q.z) : 1;
    // clear of trunks (a cell beside one costs more): a gap between two spruce is no gate for a galloping horse
    if (cost <= 0 || cost > 1.8) continue;
    const sc = hyp(q.x - p.x, q.z - p.z) + (n ? hyp(n.x - q.x, n.z - q.z) : 0) + cost * 6;
    if (sc < bc) {
      bc = sc;
      best = q;
    }
  }
  return best ?? { x: c.x, z: c.z };
}

function* raceRun(id) {
  const R = g.riding;
  const route = R.routes[id];
  const res = {
    id, try: S.acts.filter((a) => a.id === id).length + 1, t0: B.t, lvl: L().level, len: Math.round(route.length), total: route.cps.length,
    bound: +flatOut(route.length).toFixed(1), splits: [], hard: [], missed: 0, gallop: 0, stuck: [], score: null, medal: null, place: null,
    rivals: null, gains: null, tenge: 0, abort: null, medals: { ...L().data.activities[id].medals },
  };
  const bagPre = bagMap();
  const tengePre = L().tenge;
  if (!R.race && !(yield* startRace(id))) {
    note(`${id}: could not start it`);
    return null;
  }
  S.acts.push(res);
  S.curAct = res;
  res.bag0 = bagPre;
  res.tenge0 = tengePre;
  res.medalBefore = L().medal(id);
  res.lastT = 0;
  res.rideT = 0;
  log(`${id} started (route ${res.len} m, ${res.total} gates; flat-out bound ${res.bound} s; medals ${JSON.stringify(res.medals)}; horse x${g.steed.speedMul.toFixed(2)} speed, ${Math.round(g.steed.maxStamina)} wind)`);
  if (res.try === 1) log(`${id} gates: ${route.cps.map((c) => `${c.x.toFixed(0)},${c.z.toFixed(0)}`).join(' ')}`);
  let last = -1;
  let wasMissed = false;
  let path = null;
  let pathT = 0;
  let pi = 0;
  let aim = null;
  let aimIdx = -1;
  const noPath = new Set();
  let sx = P().x;
  let sz = P().z;
  let st = 0;
  while (R.race && R.race.id === id) {
    const v = R.race;
    if (v.state === 'countdown') {
      B.doing = `${id}: countdown ${v.count}`;
      yield;
      continue;
    }
    if (v.state === 'done') {
      C.my = 0;
      B.doing = `${id}: finished`;
      yield;
      continue;
    }
    res.rideT += DT;
    if (!g.player.mounted) {
      yield* mountUp();
      continue;
    }
    const p = P();
    if (v.index !== last) {
      if (last >= 0) {
        const sec = +(v.t - res.lastT).toFixed(1);
        res.splits.push(sec);
        const a = last === 0 ? route.start : route.cps[last - 1];
        const b = route.cps[last];
        const fast = hyp(b.x - a.x, b.z - a.z) / 14.8;
        if (sec > fast * 1.8 + 3) res.hard.push(`gate ${last + 1} at ${b.x.toFixed(0)},${b.z.toFixed(0)}: ${sec} s for ${hyp(b.x - a.x, b.z - a.z).toFixed(0)} m`);
      }
      last = v.index;
      res.lastT = v.t;
      path = null;
      B.doing = `${id}: gate ${v.index + 1}/${v.total} t=${v.t.toFixed(0)}`;
    }
    if (v.missed && !wasMissed) {
      res.missed++;
      log(`${id}: past gate ${v.index + 2} without gate ${v.index + 1} (${v.next.x.toFixed(0)},${v.next.z.toFixed(0)}); rider at ${p.x.toFixed(0)},${p.z.toFixed(0)}: going back`);
    }
    wasMissed = v.missed;
    const c = route.cps[v.index];
    const n = route.cps[v.index + 1];
    // where to ride through the gate: open ground inside its ring on the short way on to the next one
    if (!aim || aimIdx !== v.index || B.frames % 30 === 0) {
      aim = gateAim(c, n, p);
      aimIdx = v.index;
    }
    let tx = aim.x;
    let tz = aim.z;
    // the straight line is blocked (trunks, rocks, a bank): the planner's path to the gate
    if (surf && (B.frames % 12 === 0 || !path)) {
      if (!surf.los(p.x, p.z, tx, tz)) {
        if (!path || B.t - pathT > 3) {
          path = surf.path(p.x, p.z, tx, tz) || [];
          pathT = B.t;
          pi = 0;
          if (!path.length && !noPath.has(v.index)) {
            noPath.add(v.index);
            log(`${id}: no planned way to gate ${v.index + 1} (${c.x.toFixed(0)},${c.z.toFixed(0)}) from ${p.x.toFixed(0)},${p.z.toFixed(0)}: straight at it`);
          }
        }
      } else path = null;
    }
    if (path && path.length) {
      while (pi < path.length - 1 && hyp(path[pi].x - p.x, path[pi].z - p.z) < 6) pi++;
      tx = path[pi].x;
      tz = path[pi].z;
    }
    // a gate inside the turning circle: off the gallop until his nose comes round
    const sp = Math.abs(g.steed.speed);
    const want = Math.atan2(tx - p.x, tz - p.z);
    const off = Math.abs(wrap(want - g.steed.yaw));
    const d = hyp(tx - p.x, tz - p.z);
    const rate = 3.0 + (1.05 - 3.0) * clamp(sp / 14.8, 0, 1);
    const rho = sp / rate;
    let thr = 1;
    let gallop = true;
    if (off > 0.35 && d < 2 * rho * Math.sin(Math.min(off, Math.PI / 2)) + 1) {
      gallop = false;
      thr = off > 1.3 ? 0.45 : 0.75;
    }
    steerDir(tx - p.x, tz - p.z, thr);
    if (gallop) C.hold.add('sprint');
    if (g.player.sprinting && sp > 8.7) res.gallop += DT;
    // held: barely moving for 2 s (trunks, a bank): note it, then let the travel code (with its ways out of a wedge) take the horse to the gate
    st += DT;
    if (st > 2) {
      const moved = hyp(p.x - sx, p.z - sz);
      sx = p.x;
      sz = p.z;
      st = 0;
      if (moved < 3) {
        res.stuck.push(`${p.x.toFixed(0)},${p.y.toFixed(0)},${p.z.toFixed(0)} before gate ${v.index + 1}`);
        log(`${id}: held at ${p.x.toFixed(0)},${p.y.toFixed(0)},${p.z.toFixed(0)} on the way to gate ${v.index + 1} (${c.x.toFixed(0)},${c.z.toFixed(0)}): working round`);
        const idx = v.index;
        const was = B.doing;
        yield* travelTo(aim.x, aim.z, { tol: 3, mount: 'yes', timeout: 25, until: () => !R.race || R.race.index !== idx || R.race.state !== 'run' });
        B.doing = was;
        path = null;
        continue;
      }
    }
    yield;
  }
  watchActs();
  return res.score === null ? null : res;
}

/** Every frame: catch an activity's result while the game still shows it (the quest may roll on and take the plan away). */
function watchActs() {
  const a = S.curAct;
  if (!a) return;
  const R = g.riding;
  const v = a.id === 'kokpar' ? R.kokpar : R.race;
  if (v && v.state === 'done' && v.result && a.score === null) {
    a.score = v.result.score;
    a.medal = v.result.medal;
    if (a.id === 'kokpar') a.rivalGoals = v.rivalScore;
    else {
      a.place = v.result.place;
      a.newBest = v.result.newBest;
      a.splits.push(+(v.t - a.lastT).toFixed(1));
    }
  }
  if (v && a.id !== 'kokpar' && v.state === 'done') a.rivals = R.rivals.map((r) => `${r.name} ${r.done ? 'in' : 'out'}`).join(', ');
  if (v) {
    a.lastV = a.id === 'kokpar' ? `${v.state} ${v.t.toFixed(0)} s, ${v.score}:${v.rivalScore}` : `gate ${v.index + 1}/${v.total} at ${v.t.toFixed(0)} s, ${v.state}`;
    return;
  }
  S.curAct = null;
  if (a.score === null) {
    a.abort = `ended without a result (${a.lastV ?? '?'}; rider at ${P().x.toFixed(0)},${P().z.toFixed(0)}, mounted ${g.player.mounted}, alive ${g.player.alive})`;
    log(`${a.id} ABORTED: ${a.abort}`);
    return;
  }
  a.gains = gains(a.bag0);
  a.tenge = L().tenge - a.tenge0;
  delete a.bag0;
  if (a.id === 'kokpar') {
    a.goals = a.score;
    log(`kokpar FINISHED ${a.score} goals to ${a.rivalGoals}, ${a.medal}; grabs ${a.grabs}, tugs kept ${a.keeps} lost ${a.lostTug}, steals ${a.steals} failed ${a.stealFail}, dropped ${a.dropped}; reward +${a.tenge} tenge${a.gains.length ? ', ' + a.gains.join(', ') : ''}${a.locks.length ? '; locks ' + a.locks.length : ''}`);
    return;
  }
  a.gallopShare = +(a.gallop / Math.max(1, a.rideT)).toFixed(2);
  log(`${a.id} FINISHED ${a.score} s, ${a.medal}, place ${a.place}${a.newBest ? ' (best)' : ''}; bound ${a.bound} s; galloping ${Math.round(a.gallopShare * 100)}% of the ride; missed ${a.missed}; rivals ${a.rivals}; reward +${a.tenge} tenge${a.gains.length ? ', ' + a.gains.join(', ') : ''}; splits ${a.splits.join(' ')}${a.hard.length ? '; slow gates: ' + a.hard.join('; ') : ''}${a.stuck.length ? '; held at ' + a.stuck.slice(0, 5).join(' | ') : ''}`);
}

function* kokparRun() {
  const R = g.riding;
  const res = { id: 'kokpar', try: S.acts.filter((a) => a.id === 'kokpar').length + 1, t0: B.t, lvl: L().level, grabs: 0, keeps: 0, lostTug: 0, steals: 0, stealFail: 0, dropped: 0, goals: 0, rivalGoals: 0, locks: [], score: null, medal: null, gains: null, tenge: 0, abort: null };
  const bag0 = bagMap();
  const tenge0 = L().tenge;
  if (!R.kokpar) {
    yield* talkTo('kokpar_master', 'activity:kokpar');
    for (let k = 0; k < 120 && !R.kokpar; k++) yield;
  }
  if (!R.kokpar) {
    note('kokpar: the match did not start from the kokpar master');
    return null;
  }
  S.acts.push(res);
  S.curAct = res;
  res.bag0 = bag0;
  res.tenge0 = tenge0;
  log('kokpar started');
  let lastCarrier = 'none';
  let tug = null;
  let mashK = 0;
  let lockT = 0;
  let lockX = 0;
  let lockZ = 0;
  let lastState = '';
  let lastV = null;
  while (R.kokpar) {
    const K = R.kokpar;
    lastV = K;
    if (K.state !== lastState) {
      lastState = K.state;
      if (K.state === 'reset') log(`kokpar: goal (${K.score} : ${K.rivalScore}) at ${K.t.toFixed(0)} s`);
    }
    if (K.state === 'countdown') {
      B.doing = 'kokpar countdown';
      yield;
      continue;
    }
    if (K.state === 'done') {
      C.my = 0;
      yield;
      continue;
    }
    if (!g.player.mounted) {
      if (K.carrier === 'none' && lastCarrier === 'player') res.dropped++;
      lastCarrier = K.carrier;
      yield* mountUp();
      continue;
    }
    // what happened since the last frame
    if (K.carrier !== lastCarrier) {
      if (K.carrier === 'player' && !(tug && tug.mode === 'steal')) res.grabs++;
      lastCarrier = K.carrier;
    }
    if (K.tug && !tug) tug = { mode: K.tug.mode };
    else if (!K.tug && tug) {
      if (tug.mode === 'keep') {
        if (K.carrier === 'player') res.keeps++;
        else res.lostTug++;
      } else if (K.carrier === 'player') res.steals++;
      else res.stealFail++;
      tug = null;
    }
    const p = P();
    // the scrum locked: play goes on, nobody has the goat and it does not move for 20 s
    if (K.state === 'play' && K.carrier === 'none' && hyp(K.carcass.x - lockX, K.carcass.z - lockZ) < 0.5) {
      lockT += DT;
      if (lockT > 20 && lockT < 20 + DT * 1.5) {
        res.locks.push(`goat untouched at ${K.carcass.x.toFixed(0)},${K.carcass.z.toFixed(0)} for 20 s (me ${dist(K.carcass.x, K.carcass.z).toFixed(1)} m off, speed ${g.steed.speed.toFixed(1)}, rivals ${K.rivals.map((r) => hyp(r.x - K.carcass.x, r.z - K.carcass.z).toFixed(0)).join('/')} m)`);
        log('kokpar LOCK ' + res.locks[res.locks.length - 1]);
      }
    } else {
      lockT = 0;
      lockX = K.carcass.x;
      lockZ = K.carcass.z;
    }
    if (K.tug) {
      // wrestle: hold and tap the button, a thumb's pace (about 7 taps a second)
      mashK++;
      // (the attack button: interact pulls too, but a press of it below a canter is also "get down", and the goat goes with you)
      if (mashK % 8 < 4) C.hold.add('attack');
      const gl = K.goal;
      steerDir(gl.x - p.x, gl.z - p.z, 0.6);
      B.doing = `kokpar tug (${K.tug.mode}) ${K.tug.t.toFixed(2)}/${K.tug.need}`;
    } else if (K.carrier === 'player') {
      const gl = K.goal;
      steerDir(gl.x - p.x, gl.z - p.z, 1);
      C.hold.add('sprint');
      B.doing = `kokpar carrying, ${dist(gl.x, gl.z).toFixed(0)} m to the kazan`;
    } else if (K.carrier === 'none') {
      const d = dist(K.carcass.x, K.carcass.z);
      // come in slow enough to snatch it (under a canter)
      steerDir(K.carcass.x - p.x, K.carcass.z - p.z, d < 3 ? 0.25 : d < 9 ? 0.5 : 1);
      if (d > 14) C.hold.add('sprint');
      if (K.canGrab) C.tap.add('attack');
      B.doing = `kokpar for the goat ${d.toFixed(1)} m`;
    } else {
      const rv = K.rivals[K.carrier];
      const d = dist(rv.x, rv.z);
      const lead = Math.min(1, d / 10);
      const tx = rv.x + Math.sin(rv.yaw) * rv.speed * 0.3 * lead;
      const tz = rv.z + Math.cos(rv.yaw) * rv.speed * 0.3 * lead;
      steerDir(tx - p.x, tz - p.z, 1);
      if (d > 4) C.hold.add('sprint');
      if (d < 1.8) C.hold.add('attack');
      B.doing = `kokpar after ${rv.name} ${d.toFixed(1)} m`;
    }
    yield;
  }
  void lastV;
  watchActs();
  return res.score === null ? null : res;
}

// ------------------------------------------------------------------ waiting for a happening

function nextLinger() {
  for (const id of HAPS) {
    const h = S.haps[id];
    if (h.done > 0 || h.lingered) continue;
    return id;
  }
  return null;
}
function lingerJob(id) {
  return { id: 'linger_' + id, kind: 'act', state: 'pending', tries: 0, runs: [] };
}

/** Be where a happening is staged, at an hour it may come, and wait for it (up to 15 min). */
function* linger(id) {
  const h = S.haps[id];
  h.lingered = true;
  if (h.fired0 === undefined) h.fired0 = h.fired;
  const def = L().data.happenings[id];
  const pl = def.poi ? poi(def.poi) : def;
  const ph = def.phases ? (def.phases.includes('day') ? 'day' : def.phases[0]) : null;
  const t0 = B.t;
  while (B.t - t0 < 900 && h.fired === h.fired0) {
    if (ph && !def.phases.includes(g.world.sky.phase)) {
      yield* restUntil(ph);
      continue;
    }
    if (dist(pl.x, pl.z) > 60) {
      B.doing = `to ${id}'s ground`;
      yield* travelTo(pl.x, pl.z, { tol: 40, mount: 'yes', timeout: 120 });
      continue;
    }
    B.doing = `waiting for ${id} (${(B.t - t0).toFixed(0)} s)`;
    yield* wait(1);
  }
  if (h.fired === h.fired0) log(`linger for ${id}: it did not fire in ${(B.t - t0).toFixed(0)} s`);
  // fired: let it play out (the happening's own key stands in front of this one until it ends)
  while (S.hapLive === id) yield;
  B.focus.over = h.fired > h.fired0 ? 'it fired' : 'it did not fire';
}

// ------------------------------------------------------------------ the report

export function sideSummary() {
  return {
    jobs: S.jobs.map((j) => ({ id: j.id, kind: j.kind, state: j.state, filler: !!j.filler, runs: j.runs })),
    haps: S.haps,
    acts: S.acts,
  };
}
