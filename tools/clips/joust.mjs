#!/usr/bin/env node
// Riders against riders (order 6.4b; V2-PLAN 4 "The pass"): a replay of two head-on passes in the running game.
//
//   node tools/clips/joust.mjs --url http://localhost:26560 [--out <dir>] [--session nalati-bot-joust] [--slow 0.35]
//
// The game is opened on a fresh save past the horse's naming (logic.debugStep, a test set-up), the rider is given a
// spear and put in the saddle on the open meadow, and the world's own spawning is stopped. The driver gallops (the
// stick forward with the run held, as a thumb at the rim) and steers onto one of the men in red set 60 m ahead.
//   lance:  the raider lowers his lance and meets the line; the driver presses the attack once at 10.5 m and the
//           lance, couched at the gallop, throws him from his horse before his own can reach. He lies a while and
//           gets up to fight on foot, and the rider is still in the saddle.
//   thrown: the same, and the driver does not strike: the raider's pass throws the rider who rides straight at it.
//
// Writes <out>/frames/*.jpg, <out>/joust.mp4, <out>/board.jpg (each pass: the meeting, the blow, after) and
// <out>/report.json. Exits 0 when the lance threw the raider and he got up on foot, and the raider's pass threw
// the rider.
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const base = opt('url', 'http://localhost:26560');
const out = opt('out', '/tmp/nalati-joust');
const session = opt('session', 'nalati-bot-joust');
const slow = Number(opt('slow', 0.35));
const env = { ...process.env, AGENT_BROWSER_SESSION: session };
const ab = (...a) => execFileSync('agent-browser', a, { env, encoding: 'utf8', maxBuffer: 64 << 20, timeout: 120000 }).trim();
const ev = (js) => { const o = ab('eval', js); try { return JSON.parse(o); } catch { return o; } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

rmSync(join(out, 'frames'), { recursive: true, force: true });
mkdirSync(join(out, 'frames'), { recursive: true });

const SETUP = `(() => {
  const G = window.__game, L = G.logic, P = G.player, S = G.steed, I = G.input;
  for (let i = 0; i < 200 && L.questState('mq_horse') !== 'done'; i++) L.debugStep();
  while (L.level < 6) L.addXp(L.xpToNext);
  const d0 = G.director;
  d0.queue.length = 0;
  if (d0.session || d0.dialogue) d0.close();
  d0.queue.length = 0;
  G.menus.close();
  if (G.director.dialogue || G.menus.open) return 'a conversation or a panel is still up';
  G.world.sky.hour = 10;
  const enc = G.combat.enc;
  enc.clear();
  enc.scan = () => {};
  L.add('spear_boar');
  L.equip('spear_boar');
  P.setGear({ melee: { cls: 'spear', look: 'spear_iron' } });
  const cap = document.createElement('div');
  cap.style.cssText = 'position:fixed;left:0;right:0;bottom:118px;text-align:center;font:600 17px/1.3 Avenir Next,system-ui;color:#fff3d0;text-shadow:0 1px 3px #000,0 0 10px #000;z-index:99;pointer-events:none';
  document.body.appendChild(cap);
  const W = window.__jo = { t: 0, phase: 'start', ride: 0, rides: [], marks: [], caption: '' };
  const say = (s) => { W.caption = s; cap.textContent = s; };
  const RIDES = ['lance', 'thrown'];
  // each pass starts in the saddle on the open meadow, facing north, at a stand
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
    P.hand = 'melee';
    P.human.hold('melee', true);
    W.a = null; W.t0 = W.t; W.pressed = false; W.rec = { ride: RIDES[k] };
    I.script = { moveY: 1, hold: ['sprint'] };
    say(RIDES[k] === 'lance' ? 'At a gallop, the lance couched.' : 'At a gallop again, straight at him.');
    W.phase = 'gallop';
  };
  const frame = G.frame.bind(G);
  G.frame = (dt) => {
    dt *= ${slow};
    W.t += dt;
    const sp = Math.abs(S.speed);
    if (W.phase === 'start') start(0);
    const a = W.a;
    const ride = RIDES[W.ride];
    if (W.phase === 'gallop' && sp > 14 && W.t - W.t0 > 1) {
      // one of the men in red, 60 m ahead on his line, in the fight and riding toward him
      const fx = Math.sin(S.yaw), fz = Math.cos(S.yaw);
      const ax = P.pos.x + fx * 60, az = P.pos.z + fz * 60;
      const r = enc.spawn('raider_rider', ax, az, { group: 'clip_joust' });
      if (!r) return frame(dt);
      r.aggro = true; r.mem.mode = 2; r.mem.provoked = 1; r.mem.hd = S.yaw + Math.PI; r.mem.spd = 7.5; r.mem.nextAtk = W.t + 1e6;
      W.a = r;
      W.phase = 'closing';
      say('A man in red, ahead on the line.');
    } else if (W.phase === 'closing' && a) {
      // steer onto him as the stick does
      const dx = a.x - P.pos.x, dz = a.z - P.pos.z;
      const d = Math.hypot(dx, dz);
      const b = Math.atan2(-dx * Math.cos(S.yaw) + dz * Math.sin(S.yaw), dx * Math.sin(S.yaw) + dz * Math.cos(S.yaw));
      I.script = { moveY: 1, moveX: Math.max(-1, Math.min(1, b * 2.5)), hold: ['sprint'] };
      if (a.pose === 'windup' && a.attack === 'lance' && !W.rec.met) { W.rec.met = +d.toFixed(1); W.marks.push({ ride, what: 'met', t: W.t }); say('He lowers his lance and meets the line.'); }
      if (ride === 'lance' && !W.pressed && d <= 10.5) { W.pressed = true; I.press('attack'); W.rec.pressed = +d.toFixed(1); }
      else if (W.pressed) I.release('attack');
      if (!a.mounted && W.rec.thrownAt === undefined) {
        W.rec.thrownAt = +d.toFixed(1); W.rec.riderUp = P.mounted; W.marks.push({ ride, what: 'blow', t: W.t });
        say('The lance throws him from his horse.');
        W.phase = 'after'; W.t1 = W.t;
      }
      if (!P.mounted && W.rec.riderThrown === undefined) {
        W.rec.riderThrown = +d.toFixed(1); W.rec.raiderUp = a.mounted; W.marks.push({ ride, what: 'blow', t: W.t });
        I.script = null;
        say('His lance throws the rider who rode straight at it.');
        W.phase = 'after'; W.t1 = W.t;
      }
      if (W.t - W.t0 > 14) { W.rec.none = true; W.phase = 'next'; }
    } else if (W.phase === 'after') {
      if (ride === 'lance') {
        I.script = { moveY: 0.4 };
        W.rec.poses = W.rec.poses || [];
        if (W.rec.poses[W.rec.poses.length - 1] !== a.pose) W.rec.poses.push(a.pose);
        if (a.pose !== 'down' && W.t - W.t1 > 1 && !W.rec.onFoot) { W.rec.onFoot = !a.mounted && a.alive; W.marks.push({ ride, what: 'after', t: W.t }); say('Up, and on foot.'); W.t2 = W.t; }
        if (W.rec.onFoot && W.t - W.t2 > 1.2) W.phase = 'next';
        if (W.t - W.t1 > 8) W.phase = 'next';
      } else if (W.t - W.t1 > 5.5) {
        W.marks.push({ ride, what: 'after', t: W.t });
        W.rec.onGround = !P.mounted;
        // where his horse went: a thrown rider's horse shies from the fall and runs a way off (QA)
        W.rec.horseOff = +Math.hypot(S.x - P.pos.x, S.z - P.pos.z).toFixed(1);
        W.phase = 'next';
      }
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
    const o = ev('JSON.stringify({ t: __jo.t, cap: __jo.caption, phase: __jo.phase })');
    const s = typeof o === 'string' ? JSON.parse(o) : o;
    shots.push({ f, ...s });
    if (s.phase === 'done') break;
  }
  const W = ev('JSON.stringify({ rides: __jo.rides, marks: __jo.marks })');
  const rep = typeof W === 'string' ? JSON.parse(W) : W;
  rep.shots = shots.map((s) => ({ f: s.f, t: s.t, cap: s.cap }));
  writeFileSync(join(out, 'report.json'), JSON.stringify(rep, null, 1));
  const list = shots.map((s, i) => `file '${s.f}'\nduration ${Math.max(0.03, (shots[i + 1]?.t ?? s.t + 0.2) - s.t).toFixed(3)}`).join('\n') + `\nfile '${shots[shots.length - 1].f}'\n`;
  writeFileSync(join(out, 'frames.txt'), list);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', join(out, 'frames.txt'), '-vf', 'scale=402:874,fps=30,format=yuv420p', '-c:v', 'libx264', join(out, 'joust.mp4')]);
  // the board: for each pass, the meeting, the blow, after
  const at = (t) => shots.reduce((b, s) => (Math.abs(s.t - t) < Math.abs(b.t - t) ? s : b), shots[0]);
  const picks = rep.marks.map((m) => at(m.t).f).slice(0, 6);
  if (picks.length === 6) {
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...picks.flatMap((p) => ['-i', p]), '-filter_complex', picks.map((_, i) => `[${i}]scale=402:874[v${i}]`).join(';') + ';' + picks.map((_, i) => `[v${i}]`).join('') + `xstack=inputs=6:layout=0_0|w0_0|w0+w1_0|0_h0|w0_h0|w0+w1_h0`, '-q:v', '3', join(out, 'board.jpg')]);
  }
  const [L, T] = [rep.rides.find((x) => x.ride === 'lance'), rep.rides.find((x) => x.ride === 'thrown')];
  const lanceOk = !!L && L.met !== undefined && L.thrownAt !== undefined && L.riderUp === true && L.onFoot === true && L.riderThrown === undefined;
  const thrownOk = !!T && T.met !== undefined && T.riderThrown !== undefined && T.raiderUp === true;
  console.log(`joust: lance: ${L ? `met the line at ${L.met} m, pressed at ${L.pressed} m, ${L.thrownAt !== undefined ? `the raider thrown at ${L.thrownAt} m, the rider ${L.riderUp ? 'still up' : 'down too'}, ${L.onFoot ? 'and the raider up on foot' : 'the raider not seen on foot'} (${(L.poses || []).join(' > ')})` : 'the raider NOT thrown'}` : 'no ride'}`);
  console.log(`joust: thrown: ${T ? `met the line at ${T.met} m, ${T.riderThrown !== undefined ? `the rider thrown at ${T.riderThrown} m, the raider ${T.raiderUp ? 'still up' : 'down'}, his horse ${T.horseOff} m off him after` : 'the rider NOT thrown'}` : 'no ride'}`);
  console.log(`joust: ${join(out, 'joust.mp4')}${picks.length === 6 ? ', ' + join(out, 'board.jpg') : ''}; ${lanceOk && thrownOk ? 'the lance throws a raider head on at a gallop, and a raider\'s pass throws a rider who rides straight at it' : 'NOT both'}`);
  return lanceOk && thrownOk;
}

main()
  .then((ok) => { try { ab('close'); } catch { /* closed */ } process.exit(ok ? 0 : 1); })
  .catch((e) => { console.error('joust: ' + (e.stack || e)); try { ab('close'); } catch { /* closed */ } process.exit(1); });
