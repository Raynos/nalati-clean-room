#!/usr/bin/env node
// Chapter 10, the Host on the Ridge (order 7.2; V2-PLAN 4 "The pass"): a replay of two passes at a rider of the Host
// in the running game, by night.
//
//   node tools/clips/host.mjs --url http://localhost:26570 [--out <dir>] [--session nalati-bot-host] [--slow 0.35]
//
// The game is opened on a fresh save played on (logic.debugStep, a test set-up) to the fight of chapter 10, the Host
// turned on you; the hour is put to the middle of the night, the rider is given a spear and iron-tipped javelins and
// put in the saddle on the open meadow, and the world's own spawning is stopped. The driver gallops (the stick forward
// with the run held, as a thumb at the rim) and steers onto a rider of the Host set 60 m ahead, charging.
//   lance:    the spear couched at the gallop, the attack pressed once at 10.5 m: the pass throws him from his horse,
//             and the dead unhorsed are laid.
//   javelin:  the javelin in hand, thrown once ahead at 16 m into his charge: it stops him the same way.
//
// Writes <out>/frames/*.jpg, <out>/host.mp4, <out>/board.jpg (each pass: the meeting, the blow, after) and
// <out>/report.json. Exits 0 when the lance pass and the javelin each threw a rider of the Host from the saddle, and
// each counted toward the chapter's "Ghost riders unhorsed".
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const base = opt('url', 'http://localhost:26570');
const out = opt('out', '/tmp/nalati-host');
const session = opt('session', 'nalati-bot-host');
const slow = Number(opt('slow', 0.35));
const env = { ...process.env, AGENT_BROWSER_SESSION: session };
const ab = (...a) => execFileSync('agent-browser', a, { env, encoding: 'utf8', maxBuffer: 64 << 20, timeout: 120000 }).trim();
const ev = (js) => { const o = ab('eval', js); try { return JSON.parse(o); } catch { return o; } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

rmSync(join(out, 'frames'), { recursive: true, force: true });
mkdirSync(join(out, 'frames'), { recursive: true });

const SETUP = `(() => {
  const G = window.__game, L = G.logic, P = G.player, S = G.steed, I = G.input;
  for (let i = 0; i < 400 && L.progress('mq_riders')?.step !== 3; i++) L.debugStep();
  if (L.progress('mq_riders')?.step !== 3) return 'not at the fight of chapter 10';
  while (L.level < 10) L.addXp(L.xpToNext);
  const d0 = G.director;
  d0.queue.length = 0;
  if (d0.session || d0.dialogue) d0.close();
  d0.queue.length = 0;
  G.menus.close();
  if (G.director.dialogue || G.menus.open) return 'a conversation or a panel is still up';
  G.world.sky.hour = 23.5;
  const enc = G.combat.enc;
  enc.clear();
  enc.scan = () => {};
  L.add('spear_boar');
  L.equip('spear_boar');
  L.add('jav_iron');
  L.equip('jav_iron');
  P.setGear({ melee: { cls: 'spear', look: 'spear_iron' }, ranged: { cls: 'javelin', look: 'jav_iron' } });
  I.touch = true;
  const cap = document.createElement('div');
  cap.style.cssText = 'position:fixed;left:0;right:0;bottom:118px;text-align:center;font:600 17px/1.3 Avenir Next,system-ui;color:#fff3d0;text-shadow:0 1px 3px #000,0 0 10px #000;z-index:99;pointer-events:none';
  document.body.appendChild(cap);
  const W = window.__ho = { t: 0, phase: 'start', ride: 0, rides: [], marks: [], caption: '', count0: 0 };
  const say = (s) => { W.caption = s; cap.textContent = s; };
  const RIDES = ['lance', 'javelin'];
  const count = () => L.progress('mq_riders')?.counts?.[0] ?? 0;
  const start = (k) => {
    enc.clear();
    const x0 = 44 + k * 14, z0 = -40, yaw = 0;
    if (!P.alive) P.revive?.();
    P.hp = P.maxHp;
    P.teleport(x0, G.world.ground(x0, z0) + 0.1, z0, yaw);
    S.x = x0 + 1.2; S.z = z0; S.y = G.world.ground(S.x, S.z); S.yaw = yaw; S.speed = 0;
    if (!P.mounted) P.mount();
    S.yaw = yaw;
    G.rig.yaw = yaw + Math.PI;
    const jav = RIDES[k] === 'javelin';
    P.hand = jav ? 'ranged' : 'melee';
    P.human.hold(jav ? 'ranged' : 'melee', true);
    W.a = null; W.t0 = W.t; W.pressed = false; W.rec = { ride: RIDES[k] }; W.count0 = count();
    I.script = { moveY: 1, hold: ['sprint'] };
    say(jav ? 'At a gallop, a javelin in hand.' : 'At a gallop, the lance couched.');
    W.phase = 'gallop';
  };
  const frame = G.frame.bind(G);
  G.frame = (dt) => {
    dt *= ${slow};
    W.t += dt;
    G.world.sky.hour = 23.5;
    const sp = Math.abs(S.speed);
    if (W.phase === 'start') start(0);
    const a = W.a;
    const ride = RIDES[W.ride];
    if (W.phase === 'gallop' && sp > 14 && W.t - W.t0 > 1) {
      // a rider of the Host, 60 m ahead, turned on you and charging
      const fx = Math.sin(S.yaw), fz = Math.cos(S.yaw);
      const ax = P.pos.x + fx * 60, az = P.pos.z + fz * 60;
      const r = enc.spawn('ghost', ax, az, { group: 'clip_host' });
      if (!r) return frame(dt);
      r.aggro = true; r.mem.mode = 2; r.mem.provoked = 1; r.mem.hd = S.yaw + Math.PI; r.mem.spd = 9; r.mem.nextAtk = W.t + 1e6;
      W.a = r;
      W.phase = 'closing';
      say('A rider of the Host, ahead on the line, coming.');
    } else if (W.phase === 'closing' && a) {
      // steer onto him as the stick does
      const dx = a.x - P.pos.x, dz = a.z - P.pos.z;
      const d = Math.hypot(dx, dz);
      const b = Math.atan2(-dx * Math.cos(S.yaw) + dz * Math.sin(S.yaw), dx * Math.sin(S.yaw) + dz * Math.cos(S.yaw));
      I.script = { moveY: 1, moveX: Math.max(-1, Math.min(1, b * 2.5)), hold: ['sprint'] };
      G.rig.yaw = S.yaw + Math.PI;
      if (!W.rec.met && d < 30) { W.rec.met = +d.toFixed(1); W.marks.push({ ride, what: 'met', t: W.t }); }
      const at = ride === 'lance' ? 10.5 : 16;
      const btn = ride === 'lance' ? 'attack' : 'fire';
      if (!W.pressed && d <= at) { W.pressed = true; I.press(btn); W.rec.pressed = +d.toFixed(1); W.rec.speed = +sp.toFixed(1); say(ride === 'lance' ? 'The lance, couched.' : 'Thrown ahead, into his charge.'); }
      else if (W.pressed) I.release(btn);
      if (!a.mounted && W.rec.thrownAt === undefined) {
        W.rec.thrownAt = +d.toFixed(1); W.rec.riderUp = P.mounted; W.rec.laid = !a.alive; W.rec.counted = count() - W.count0;
        W.marks.push({ ride, what: 'blow', t: W.t });
        say(ride === 'lance' ? 'The pass throws him from his horse. The dead unhorsed are laid.' : 'The javelin stops him in his charge.');
        W.phase = 'after'; W.t1 = W.t;
      }
      if (!P.mounted && W.rec.riderThrown === undefined) { W.rec.riderThrown = +d.toFixed(1); }
      if (W.t - W.t0 > 16) { W.rec.none = true; W.phase = 'next'; }
    } else if (W.phase === 'after') {
      I.script = { moveY: 0.4 };
      if (W.t - W.t1 > 2.2) { W.marks.push({ ride, what: 'after', t: W.t }); W.phase = 'next'; }
    } else if (W.phase === 'next') {
      W.rides.push(W.rec);
      W.ride++;
      if (W.ride >= RIDES.length) { W.phase = 'done'; I.script = null; }
      else start(W.ride);
    }
    frame(dt);
  };
  return 'ok';
})()`;

async function main() {
  try { ab('close'); } catch { /* none */ }
  ab('open', 'about:blank');
  try { ab('network', 'route', '**/@vite/client', '--abort'); } catch { /* fine */ }
  ab('open', `${base}/?notitle&fresh&nosave&nohud`);
  ab('set', 'viewport', '402', '874', '2');
  for (let i = 0; i < 80 && ev('typeof window.__game') !== 'object'; i++) await sleep(500);
  await sleep(4000);
  const r = ev(SETUP);
  if (r !== 'ok') throw new Error('setup: ' + r);
  const shots = [];
  const t0 = Date.now();
  for (let k = 0; (Date.now() - t0) / 1000 < 300; k++) {
    const f = join(out, 'frames', String(k).padStart(4, '0') + '.jpg');
    ab('screenshot', f);
    const o = ev('JSON.stringify({ t: __ho.t, cap: __ho.caption, phase: __ho.phase })');
    const s = typeof o === 'string' ? JSON.parse(o) : o;
    shots.push({ f, ...s });
    if (s.phase === 'done') break;
  }
  const W = ev('JSON.stringify({ rides: __ho.rides, marks: __ho.marks })');
  const rep = typeof W === 'string' ? JSON.parse(W) : W;
  rep.shots = shots.map((s) => ({ f: s.f, t: s.t, cap: s.cap }));
  writeFileSync(join(out, 'report.json'), JSON.stringify(rep, null, 1));
  const list = shots.map((s, i) => `file '${s.f}'\nduration ${Math.max(0.03, (shots[i + 1]?.t ?? s.t + 0.2) - s.t).toFixed(3)}`).join('\n') + `\nfile '${shots[shots.length - 1].f}'\n`;
  writeFileSync(join(out, 'frames.txt'), list);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', join(out, 'frames.txt'), '-vf', 'scale=402:874,fps=30,format=yuv420p', '-c:v', 'libx264', join(out, 'host.mp4')]);
  // the board: for each pass, the meeting, the blow, after
  const at = (t) => shots.reduce((b, s) => (Math.abs(s.t - t) < Math.abs(b.t - t) ? s : b), shots[0]);
  const picks = rep.marks.map((m) => at(m.t).f).slice(0, 6);
  if (picks.length === 6) {
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...picks.flatMap((p) => ['-i', p]), '-filter_complex', picks.map((_, i) => `[${i}]scale=402:874[v${i}]`).join(';') + ';' + picks.map((_, i) => `[v${i}]`).join('') + `xstack=inputs=6:layout=0_0|w0_0|w0+w1_0|0_h0|w0_h0|w0+w1_h0`, '-q:v', '3', join(out, 'board.jpg')]);
  }
  const ok = (x) => !!x && x.thrownAt !== undefined && x.riderUp === true && x.laid === true && x.counted === 1;
  const say = (x) => (x ? `${x.ride}: pressed at ${x.pressed} m at ${x.speed} m/s, ${x.thrownAt !== undefined ? `thrown from his horse at ${x.thrownAt} m, ${x.laid ? 'laid' : 'NOT laid'}, counted ${x.counted}, the rider ${x.riderUp ? 'still up' : 'down'}` : 'NOT thrown'}` : 'no ride');
  const [L, J] = [rep.rides.find((x) => x.ride === 'lance'), rep.rides.find((x) => x.ride === 'javelin')];
  console.log('host: ' + say(L));
  console.log('host: ' + say(J));
  console.log(`host: ${join(out, 'host.mp4')}${picks.length === 6 ? ', ' + join(out, 'board.jpg') : ''}; ${ok(L) && ok(J) ? 'a rider of the Host unhorsed by a lance pass at a gallop, and one stopped by a javelin thrown ahead' : 'NOT both'}`);
  return ok(L) && ok(J);
}

main()
  .then((ok) => { try { ab('close'); } catch { /* closed */ } process.exit(ok ? 0 : 1); })
  .catch((e) => { console.error('host: ' + (e.stack || e)); try { ab('close'); } catch { /* closed */ } process.exit(1); });
