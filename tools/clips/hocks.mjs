#!/usr/bin/env node
// The wolf at the hocks (order 4.5a; V2-PLAN 4 "The pass"): a replay of a wolf coming from behind for the horse's
// hocks, stopped by a pass to its side, on his left and then on his right.
//
//   node tools/clips/hocks.mjs --url http://localhost:26560 [--out <dir>] [--session nalati-bot-hocks] [--slow 0.35]
//
// The game is opened on a fresh save and brought to the bow chapter's wolves (mq_bow:4) by logic.debugStep (a test
// set-up, as the bot's --from). The rider is put in the saddle on the long lane and canters up it (the stick
// forward, as a thumb would). A wolf of a pack already on him is set level with him on one side; the real wolf
// brain runs it in to his quarter. When it has held at the hocks for half a second the driver strikes (the attack
// pressed once): the pass sends the cut to the wolf's side (combat.ts, pass.ts). Then the other side.
//
// Writes <out>/frames/*.jpg, <out>/hocks.mp4, <out>/board.jpg (each side: at the hocks, the cut, stopped) and
// <out>/report.json. Exits 0 when on each side the wolf was at the hocks, was struck by the pass, and was stopped
// (down, or fallen 6 m behind).
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const base = opt('url', 'http://localhost:26560');
const out = opt('out', '/tmp/nalati-hocks');
const session = opt('session', 'nalati-bot-hocks');
const slow = Number(opt('slow', 0.35));
const env = { ...process.env, AGENT_BROWSER_SESSION: session };
const ab = (...a) => execFileSync('agent-browser', a, { env, encoding: 'utf8', maxBuffer: 64 << 20, timeout: 120000 }).trim();
const ev = (js) => { const o = ab('eval', js); try { return JSON.parse(o); } catch { return o; } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

rmSync(join(out, 'frames'), { recursive: true, force: true });
mkdirSync(join(out, 'frames'), { recursive: true });

const SETUP = `(() => {
  const G = window.__game, L = G.logic;
  for (let i = 0; i < 80; i++) { const p = L.progress('mq_bow'); if (p && p.step >= 4) break; L.debugStep(); }
  for (let i = 0; i < 300 && G.director.dialogue; i++) G.director.advance();
  if (G.director.dialogue || G.menus.open) return 'a conversation or a panel is still up';
  if (!L.equipped('melee')) return 'no blade';
  G.world.sky.hour = 10;
  const P = G.player, S = G.steed, I = G.input;
  // in the saddle at the long lane's foot, facing up it (placements.ts LANE: (10,-20), yaw pi/8)
  const yaw = Math.PI / 8;
  const x0 = 10 - Math.sin(yaw) * 10, z0 = -20 - Math.cos(yaw) * 10;
  P.teleport(x0, G.world.ground(x0, z0) + 0.1, z0, yaw);
  S.x = x0 + Math.cos(yaw) * 1.2; S.z = z0 - Math.sin(yaw) * 1.2; S.y = G.world.ground(S.x, S.z); S.yaw = yaw; S.speed = 0;
  if (!P.mounted) P.mount();
  if (!P.mounted) return 'not mounted';
  S.yaw = yaw;
  G.rig.yaw = yaw + Math.PI;
  const cap = document.createElement('div');
  cap.style.cssText = 'position:fixed;left:0;right:0;bottom:118px;text-align:center;font:600 17px/1.3 Avenir Next,system-ui;color:#fff3d0;text-shadow:0 1px 3px #000,0 0 10px #000;z-index:99;pointer-events:none';
  document.body.appendChild(cap);
  const W = window.__hk = { t: 0, phase: 'ride', side: 1, sideNo: 0, wolf: null, atT: 0, sides: [], caption: '', marks: [] };
  const say = (s) => { W.caption = s; cap.textContent = s; };
  say('At a canter up the long lane.');
  I.script = { moveY: 1 };
  const enc = G.combat.enc;
  const name = (sd) => (sd > 0 ? 'right' : 'left');
  const frame = G.frame.bind(G);
  G.frame = (dt) => {
    dt *= ${slow};
    W.t += dt;
    const sp = Math.max(0.1, Math.abs(S.speed));
    const fx = Math.sin(S.yaw), fz = Math.cos(S.yaw);
    const w = W.wolf;
    const rel = w ? { along: (w.x - P.pos.x) * fx + (w.z - P.pos.z) * fz, right: -(w.x - P.pos.x) * fz + (w.z - P.pos.z) * fx } : null;
    if (W.phase === 'ride' && W.t > 1.6 && sp > 7) {
      // a wolf of a pack already on him, level with him and 4 m out on this side (his right is (-cos, sin) of his yaw)
      const sd = W.sideNo === 0 ? -1 : 1;
      W.side = sd;
      const rx = -Math.cos(S.yaw) * sd, rz = Math.sin(S.yaw) * sd;
      const a = enc.spawn('wolf', P.pos.x + rx * 4, P.pos.z + rz * 4, { group: 'clip_hocks' });
      if (a) { a.aggro = true; a.mem.mode = 2; a.pose = 'run'; W.wolf = a; W.hp0 = a.hp; W.phase = 'coming'; W.t0 = W.t; say('A wolf on his ' + name(sd) + ', coming for the hocks.'); }
    } else if (W.phase === 'coming' && w) {
      const at = rel.along < -0.8 && rel.along > -3.6 && Math.abs(rel.right) > 0.5 && Math.abs(rel.right) < 2.8 && Math.sign(rel.right) === W.side;
      W.atT = at ? W.atT + dt : 0;
      if (at && W.atT > 0.5) { W.phase = 'strike'; W.marks.push({ side: W.side, what: 'at', t: W.t }); say('At the hocks, on his ' + name(W.side) + ': the pass, a cut to that side.'); I.press('attack'); W.st = W.t; }
      else if (W.t - W.t0 > 8) { W.phase = 'next'; W.sides.push({ side: W.side, at: false }); }
    } else if (W.phase === 'strike') {
      I.release('attack');
      if (w.hp < W.hp0 || !w.alive) { W.phase = 'after'; W.marks.push({ side: W.side, what: 'cut', t: W.t }); W.hitT = W.t; say('Struck, on his ' + name(W.side) + '.'); }
      else if (W.t - W.st > 1.2) { W.atT = 0; W.phase = 'coming'; }
    } else if (W.phase === 'after') {
      const behind = -rel.along;
      if (!w.alive || behind > 6 || w.pose === 'down') {
        if (W.t - W.hitT > 1.2) {
          W.sides.push({ side: W.side, at: true, struck: true, stopped: true, cuts: W.cuts ?? 1, down: !w.alive || w.pose === 'down', behind: +behind.toFixed(1) });
          W.cuts = 1;
          W.marks.push({ side: W.side, what: 'stopped', t: W.t });
          say('Stopped: ' + (!w.alive ? 'down for good' : w.pose === 'down' ? 'rolled in the grass' : 'left behind') + '.');
          W.phase = 'next';
          W.nextT = W.t;
        }
      } else if (W.t - W.hitT > 1.4 && (W.cuts ?? 1) < 3 && behind < 4) {
        // still at his hocks (it was mid-snap, and a blow does not break a bite begun): cut again as he rides on
        W.cuts = (W.cuts ?? 1) + 1;
        W.hp0 = w.hp;
        W.phase = 'strike';
        W.st = W.t;
        I.press('attack');
        say('Still at the hocks: cut again, on his ' + name(W.side) + '.');
      } else if (W.t - W.hitT > 4) { W.sides.push({ side: W.side, at: true, struck: true, stopped: false, cuts: W.cuts ?? 1 }); W.phase = 'next'; W.nextT = W.t; W.cuts = 1; }
    } else if (W.phase === 'next' && W.t - (W.nextT ?? W.t) > 1.5) {
      W.sideNo++;
      W.wolf = null;
      W.phase = W.sideNo >= 2 ? 'done' : 'ride';
      W.t = Math.max(W.t, 1.7);
    }
    frame(dt);
  };
  return 'ok';
})()`;

async function main() {
  try { ab('close'); } catch { /* none */ }
  ab('open', 'about:blank');
  try { ab('network', 'route', '**/@vite/client', '--abort'); } catch { /* fine */ }
  ab('open', `${base}/?notitle&fresh&nohud`);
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
    const o = ev('JSON.stringify({ t: __hk.t, cap: __hk.caption, phase: __hk.phase })');
    const s = typeof o === 'string' ? JSON.parse(o) : o;
    shots.push({ f, ...s });
    if (s.phase === 'done') break;
  }
  const W = ev('JSON.stringify({ sides: __hk.sides, marks: __hk.marks })');
  const rep = typeof W === 'string' ? JSON.parse(W) : W;
  rep.shots = shots.map((s) => ({ f: s.f, t: s.t, cap: s.cap }));
  writeFileSync(join(out, 'report.json'), JSON.stringify(rep, null, 1));
  const list = shots.map((s, i) => `file '${s.f}'\nduration ${Math.max(0.03, (shots[i + 1]?.t ?? s.t + 0.2) - s.t).toFixed(3)}`).join('\n') + `\nfile '${shots[shots.length - 1].f}'\n`;
  writeFileSync(join(out, 'frames.txt'), list);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', join(out, 'frames.txt'), '-vf', 'scale=402:874,fps=30,format=yuv420p', '-c:v', 'libx264', join(out, 'hocks.mp4')]);
  // the board: for each side, at the hocks, the cut, stopped
  const at = (t) => shots.reduce((b, s) => (Math.abs(s.t - t) < Math.abs(b.t - t) ? s : b), shots[0]);
  const picks = rep.marks.map((m) => at(m.t + (m.what === 'cut' ? 0.05 : 0)).f).slice(0, 6);
  if (picks.length === 6) {
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...picks.flatMap((p) => ['-i', p]), '-filter_complex', picks.map((_, i) => `[${i}]scale=402:874[v${i}]`).join(';') + ';' + picks.map((_, i) => `[v${i}]`).join('') + `xstack=inputs=6:layout=0_0|w0_0|w0+w1_0|0_h0|w0_h0|w0+w1_h0`, '-q:v', '3', join(out, 'board.jpg')]);
  }
  const ok = rep.sides.length === 2 && rep.sides.every((s) => s.at && s.struck && s.stopped) && new Set(rep.sides.map((s) => s.side)).size === 2;
  for (const s of rep.sides) console.log(`hocks: on his ${s.side > 0 ? 'right' : 'left'}: ${s.at ? 'at the hocks' : 'never at the hocks'}${s.struck ? ', struck by the pass' : ''}${s.stopped ? ', stopped (' + (s.down ? 'down' : s.behind + ' m behind') + ', ' + s.cuts + (s.cuts > 1 ? ' cuts' : ' cut') + ')' : s.struck ? ', not stopped' : ''}`);
  console.log(`hocks: ${join(out, 'hocks.mp4')}${picks.length === 6 ? ', ' + join(out, 'board.jpg') : ''}; ${ok ? 'a wolf at the hocks stopped by a pass on each side' : 'NOT on both sides'}`);
  return ok;
}

main()
  .then((ok) => { try { ab('close'); } catch { /* closed */ } process.exit(ok ? 0 : 1); })
  .catch((e) => { console.error('hocks: ' + (e.stack || e)); try { ab('close'); } catch { /* closed */ } process.exit(1); });
