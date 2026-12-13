#!/usr/bin/env node
// The four guards in the running game (order 3.4, V2-BUILD 7.5): a replay of
// a phone's thumb on the Guard key for each stance, and what each shows.
//
//   node tools/replay/stances.mjs [--record] [--only parry,sidestep,set,stepback]
//        [--dist dist] [--port 26454] [--session nalati-bot-stances]
//
//   parry     Falcon's (sabre): one of the armed dead cuts at him; the guard is
//             touched a tenth of a second before the blow lands. He takes
//             nothing, the wight staggers, and the riposte cuts it.
//   sidestep  Whirlwind (sabre): two wolves come; a tap on the guard steps him
//             aside, out of the line of the nearest, and turns him to it.
//   set       Impaler's (spear): a boar charges; the guard held sets the
//             spear, and the boar runs onto it, takes the blow and stops.
//   stepback  Herder's (spear): a wolf comes; a tap on the guard steps him
//             straight back from it.
//
// Each ride is set up in the page through window.__game (the level, the
// weapon, the stance, one enemy on open grass, the world's own spawning
// stopped) and its input is a real touch on the Guard key where the phone's
// screen draws it, recorded by the replay tool (order 1.7) under ?media.
// --record records them again on this build (the parry's touch is timed to
// the wight's blow: a first ride without the guard finds the frame the blow
// lands, and the touch goes six frames before it). Each ride is then played
// back once, frame-locked, with a reader that writes down every frame; the
// playback must match the ride, and the frames must show what the table
// says the guard does. Prints a line a ride and a last line; exits 0 when
// all show it.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { closeSession } from '../media/cdp.mjs';
import { compare, play, record, serveDist } from './replay.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const flag = (n) => args.includes('--' + n);
const say = (s) => console.log('stances: ' + s);
const RIDES = ['parry', 'sidestep', 'set', 'stepback'];
const only = opt('only') ? opt('only').split(',') : RIDES;
const session = opt('session', 'nalati-bot-stances');

/** the Guard key on the phone's portrait screen (402 by 874), on foot: the arc's third place */
const GUARD = { x: 350, y: 726 };
const touch = (f, hold) => [{ f, touch: 'start', x: GUARD.x, y: GUARD.y }, { f: f + hold, touch: 'end' }];

/**
 * The page's set-up for a ride: open grass at (150, -125) on the Sky Meadow, noon, level 9, the weapon drawn and
 * the stance chosen; `enemy` at `d` m due north of him (he faces it), its brain provoked; `pose` puts it in a pose
 * at once. Page source, kept in the ride file.
 */
function setupFor({ weapon, slot, enemy, d, pose = '' }) {
  return `async () => {
  const g = window.__game, L = g.logic, p = g.player;
  for (let i = 0; i < 200 && L.questState('mq_horse') !== 'done'; i++) L.debugStep();
  while (L.level < 9) L.addXp(L.xpToNext);
  const d0 = g.director;
  d0.queue.length = 0;
  if (d0.session || d0.dialogue) d0.close();
  d0.queue.length = 0;
  g.menus.close();
  g.world.sky.hour = 12;
  g.combat.enc.clear();
  g.combat.enc.scan = () => {};
  if (p.mounted) p.dismount();
  const x = 150, z = -125;
  const y = g.world.ground(x, z);
  p.teleport(x, y + 0.1, z, Math.PI);
  p.yaw = Math.PI;
  p.vel.set(0, 0, 0);
  g.rig.yaw = 0;
  g.steed.visible = false;
  ${weapon === 'spear' ? `L.add('spear_boar'); L.equip('spear_boar'); p.setGear({ melee: { cls: 'spear', look: 'spear_iron' } });` : ''}
  p.hand = 'melee';
  p.human.hold('melee', true);
  g.stance = ${slot};
  p.hp = p.maxHp;
  const a = g.combat.enc.spawn('${enemy}', x, z - ${d}, { group: 'replay_${enemy}' });
  a.yaw = 0;
  a.aggro = true;
  a.mem.provoked = 1;
  a.mem.mode = 2;
  ${pose}
  window.__stancesFoe = a.id;
}`;
}

/** the reader: a row a frame (his place, health, guard, the foe's place, pose and health), and the guards' log */
const READER = `
(window.__replayStart = window.__replayStart || []).push((g) => {
  const H = window.__media;
  const S = (window.__stances = { rows: [], log: null, info: null });
  const old = H.post;
  H.post = (f) => {
    const p = g.player;
    const a = g.combat.enc.actors.find((x) => x.id === window.__stancesFoe);
    S.rows.push([f, p.pos.x, p.pos.z, p.hp, p.blocking ? 1 : 0, p.yaw, a ? a.x : 0, a ? a.z : 0, a ? a.pose : 'gone', a ? a.hp : 0, a ? a.attack : '']);
    S.log = g.combat.guards.log.slice();
    if (!S.info) S.info = { stance: g.combat.guards.stance && g.combat.guards.stance.id, weapon: p.meleeClass, level: g.logic.level };
    if (old) old(f);
  };
});
`;

const RIDE = {
  parry: { weapon: 'sabre', slot: 1, enemy: 'wight', d: 2.2, frames: 420, stance: 'falcon', pose: "a.mem.risen = 1; a.hidden = false; a.invulnerable = false; a.pose = 'idle'; a.poseT = 0; a.poseDur = 0;" },
  sidestep: { weapon: 'sabre', slot: 0, enemy: 'wolf', d: 6, frames: 240, stance: 'whirlwind', input: touch(70, 6) },
  set: { weapon: 'spear', slot: 0, enemy: 'boar', d: 13, frames: 480, stance: 'impaler', input: touch(20, 440) },
  stepback: { weapon: 'spear', slot: 1, enemy: 'wolf', d: 6, frames: 240, stance: 'herder', input: touch(70, 6) },
};

const f2 = (v) => v.toFixed(2);
const s2 = (f) => (f / 60).toFixed(2) + ' s';

function judge(name, d) {
  const rows = d.rows;
  if (!rows.length || !d.info) return { ok: false, text: 'the reader saw no frame' };
  const want = RIDE[name].stance;
  if (d.info.stance !== want) return { ok: false, text: `he stood in ${d.info.stance}, not ${want} (${d.info.weapon}, level ${d.info.level})` };
  const log = d.log || [];
  const hurt = rows.filter((r, i) => i > 0 && r[3] < rows[i - 1][3]);
  if (name === 'parry') {
    const p = log.find((e) => e.what === 'parried');
    const r = log.find((e) => e.what === 'riposte');
    if (!p) return { ok: false, text: `no parry (${hurt.length} blows taken; guard held on ${rows.filter((x) => x[4]).length} frames)` };
    const i = rows.findIndex((x) => x[0] / 60 >= p.t - 1e-6);
    const after = rows.slice(i, i + 30);
    const staggered = after.some((x) => x[8] === 'stagger');
    const cut = rows[Math.max(0, i - 1)][9] - (after[after.length - 1] || rows[i])[9];
    const before = rows.filter((x) => x[0] / 60 < p.t);
    const tookThen = hurt.filter((x) => Math.abs(x[0] / 60 - p.t) < 0.05).length;
    const ok = staggered && r && r.n === 1 && cut > 0 && tookThen === 0;
    return { ok, text: `the guard was touched at ${s2(before.findIndex((x) => x[4]) >= 0 ? rows.find((x) => x[4])[0] : 0)}; the wight's blow came at ${s2(p.t * 60)} and was parried (no health lost then), the wight staggered, and the riposte cut it for ${cut} (${hurt.length} blows taken in the ride, all before or after)` };
  }
  if (name === 'sidestep' || name === 'stepback') {
    const st = log.find((e) => e.what === 'step');
    if (!st) return { ok: false, text: 'no step on the guard' };
    const i = rows.findIndex((x) => x[0] / 60 >= st.t - 1e-6);
    const a = rows[Math.max(0, i - 1)];
    const b = rows[Math.min(rows.length - 1, i + 30)];
    const mx = b[1] - a[1], mz = b[2] - a[2];
    const moved = Math.hypot(mx, mz);
    const to = Math.atan2(a[6] - a[1], a[7] - a[2]);
    const way = Math.atan2(mx, mz);
    const off = Math.abs(Math.atan2(Math.sin(way - to), Math.cos(way - to)));
    const face = Math.abs(Math.atan2(Math.sin(b[5] - to), Math.cos(b[5] - to)));
    if (name === 'sidestep') {
      const ok = moved > 1.2 && Math.abs(off - Math.PI / 2) < 0.35;
      return { ok, text: `a tap on the guard at ${s2(st.t * 60)} stepped him ${f2(moved)} m at ${f2(off * 180 / Math.PI)} deg to the line of the wolf, out of it, and he turned to face it (${f2(face * 180 / Math.PI)} deg off it after)` };
    }
    const ok = moved > 1.2 && Math.abs(off - Math.PI) < 0.35;
    return { ok, text: `a tap on the guard at ${s2(st.t * 60)} stepped him ${f2(moved)} m back, at ${f2(off * 180 / Math.PI)} deg from the line to the wolf` };
  }
  if (name === 'set') {
    const s = log.find((e) => e.what === 'set');
    if (!s) return { ok: false, text: `the boar never ran onto the spear (${hurt.length} blows taken; poses ${[...new Set(rows.map((x) => x[8]))].join(', ')})` };
    const i = rows.findIndex((x) => x[0] / 60 >= s.t - 1e-6);
    const at = rows[i];
    const dist = Math.hypot(at[6] - at[1], at[7] - at[2]);
    const after = rows.slice(i, i + 40);
    const stopped = after.every((x) => x[8] !== 'charge') && after.some((x) => x[8] === 'stagger');
    const blow = rows[Math.max(0, i - 1)][9] - at[9];
    const tookFromCharge = hurt.filter((x) => Math.abs(x[0] - at[0]) < 30).length;
    const ok = stopped && blow > 0 && tookFromCharge === 0 && s.n === 1;
    return { ok, text: `the guard held from ${s2(rows.find((x) => x[4])?.[0] ?? 0)}; the boar charged and ran onto the set spear ${f2(dist)} m off at ${s2(at[0])}, took ${blow} and stopped (stagger, its charge over), and he took nothing from it` };
  }
  return { ok: false, text: 'no judge' };
}

const distDir = resolve(opt('dist', join(ROOT, 'dist')));
if (!existsSync(join(distDir, 'index.html'))) {
  say('building this checkout into ' + relative(ROOT, distDir) + ' ...');
  execFileSync(join(ROOT, 'node_modules/.bin/vite'), ['build', '--outDir', distDir, '--emptyOutDir', '--logLevel', 'warn'], { cwd: ROOT, stdio: 'inherit' });
}
const server = await serveDist(distDir, Number(opt('port', 26454)));
for (const sig of ['SIGINT', 'SIGTERM']) process.once(sig, async () => { await closeSession(session); server.stop(); process.exit(130); });
let passed = 0;
try {
  for (const name of only) {
    const R = RIDE[name];
    const file = join(HERE, 'rides', 'guard-' + name + '.json');
    let line;
    try {
      if (flag('record') || !existsSync(file)) {
        let input = R.input;
        if (name === 'parry') {
          // a ride without the guard: the frame the wight's blow lands
          const probe = await record({ base: server.url, script: { name: 'guard-parry-probe', frames: R.frames, actions: [], setup: new Function('return (' + setupFor(R) + ')()') }, session });
          await closeSession(session);
          const blow = probe.events.find((e) => e.e === 'hurt');
          if (!blow) throw new Error('the wight never struck in the probe ride');
          input = touch(blow.f - 6, 40);
          say(`the wight's first blow lands on frame ${blow.f}: the guard goes down on frame ${blow.f - 6}`);
        }
        const script = { name: 'guard-' + name, frames: R.frames, actions: input, setup: new Function('return (' + setupFor(R) + ')()') };
        const ride = await record({ base: server.url, script, session });
        ride.control = false;
        ride.script = relative(ROOT, join(HERE, 'stances.mjs'));
        if (ride.errors.length || ride.pageErrors.length) throw new Error('recording: page error: ' + [...ride.errors, ...ride.pageErrors][0]);
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, JSON.stringify(ride, null, 1) + '\n');
        say(`recorded ${relative(ROOT, file)}: ${ride.frames} frames, ${ride.input.length} inputs`);
        await closeSession(session);
      }
      const ride = JSON.parse(readFileSync(file, 'utf8'));
      const run = await play({ base: server.url, ride, session, extra: READER, peek: 'JSON.stringify(window.__stances)' });
      await closeSession(session);
      const c = compare(ride, run, 0.5);
      const errors = [...run.errors, ...run.pageErrors];
      const j = judge(name, JSON.parse(run.peek));
      const same = `the playback is the ride (${ride.frames} frames, worst ${c.worst.toFixed(3)} m off, ${c.events} events the same)`;
      const differs = `the playback DIFFERS from the ride (worst ${c.worst.toFixed(3)} m at ${c.worstS} s${c.diff ? `, event ${c.diff.i} ride "${c.diff.ride}" run "${c.diff.run}"` : ''})`;
      const ok = j.ok && c.ok && !errors.length;
      line = { ok, text: `${ok ? 'pass' : 'FAIL'} ${name}: ${j.text}; ${c.ok ? same : differs}${errors.length ? '; page error: ' + errors[0] : ''}` };
    } catch (e) {
      line = { ok: false, text: `FAIL ${name}: ${String(e?.message || e).split('\n')[0]}` };
      await closeSession(session).catch(() => {});
    }
    say(line.text);
    if (line.ok) passed++;
  }
} finally {
  await closeSession(session).catch(() => {});
  server.stop();
}
let rev = 'unknown';
try { rev = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { /* not a checkout */ }
say((passed === only.length ? 'PASS ' : 'FAIL ') + passed + ' of ' + only.length + ' guards on build ' + rev + ' (+ the working tree if built from it): '
  + 'Falcon\'s parry and riposte, Whirlwind\'s step aside, Impaler\'s set spear, Herder\'s step back');
process.exit(passed === only.length ? 0 : 1);
