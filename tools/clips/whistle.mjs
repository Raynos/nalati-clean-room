#!/usr/bin/env node
// The whistle (order 4.4, V2-PLAN 3 "Keeping him"): a clip of him heard, then seen, then taken on the run.
//
//   node tools/clips/whistle.mjs --url http://localhost:26560 [--out <dir>] [--session nalati-bot-whistle]
//        [--rider 34,30] [--horse -14,6] [--secs 12] [--slow 0.3]
//
// The game is opened on a fresh save and brought to the horse chapter's last step (his first: he comes to the
// whistle) by the game's own logic.debugStep (a test set-up, as the bot's --from). The rider stands on foot
// on the valley floor with the horse grazing out of sight behind him, the camera looking away from the horse.
// A driver hooked into the game's frame whistles; once he is heard the camera turns to the sound, as a player's
// thumb would; and as the horse comes within the rider's reach at more
// than a walk, presses the mount, and then rides on with the stick forward. Every sound the game plays for
// the horse is written down (his neigh, his hoofbeats), with where the horse is on the screen each frame.
// Screenshots are taken all along; a caption drawn in the page says what is happening in each.
//
// Writes <out>/frames/*.jpg, <out>/whistle.mp4 (the frames at their game-time spacing), <out>/board.jpg (six
// frames: the whistle, the first sound of him, the first frame he is on the screen, coming, the mount, after) and
// <out>/report.json. Prints the order: heard at, seen at, mounted at and his speed then. Exits 0 when he is
// heard before he is seen and mounted at more than a walk.
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const base = opt('url', 'http://localhost:26560');
const out = opt('out', '/tmp/nalati-whistle');
const session = opt('session', 'nalati-bot-whistle');
const rider = opt('rider', '34,30').split(',').map(Number);
const horse = opt('horse', '-14,6').split(',').map(Number);
// the game runs at this share of real time while it is shot, so the frames come close together in game time
const slow = Number(opt('slow', 0.3));
const secs = Number(opt('secs', 12));
const env = { ...process.env, AGENT_BROWSER_SESSION: session };
const ab = (...a) => execFileSync('agent-browser', a, { env, encoding: 'utf8', maxBuffer: 64 << 20, timeout: 120000 }).trim();
const ev = (js) => { const o = ab('eval', js); try { return JSON.parse(o); } catch { return o; } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

rmSync(join(out, 'frames'), { recursive: true, force: true });
mkdirSync(join(out, 'frames'), { recursive: true });

const SETUP = `(() => {
  const G = window.__game, L = G.logic;
  for (let i = 0; i < 60; i++) { const p = L.progress('mq_horse'); if (p && !p.done && p.step >= 4) break; L.debugStep(); }
  const p = L.progress('mq_horse');
  if (!p || p.step !== 4) return 'not at the whistle step: ' + JSON.stringify(p);
  // (the steps' talk, said and done)
  for (let i = 0; i < 300 && G.director.dialogue; i++) G.director.advance();
  if (G.director.dialogue || G.menus.open) return 'a conversation or a panel is still up';
  G.world.sky.hour = 9.5;
  const P = G.player, S = G.steed;
  if (P.mounted) P.dismount();
  const [rx, rz] = ${JSON.stringify(rider)}, [hx, hz] = ${JSON.stringify(horse)};
  P.teleport(rx, G.world.ground(rx, rz) + 0.1, rz, 0);
  S.x = hx; S.z = hz; S.y = G.world.ground(hx, hz); S.speed = 0; S.yaw = Math.atan2(rx - hx, rz - hz) + 1.2;
  // the camera looks away from him, a little to one side, so he comes into the frame from its edge as he nears:
  // camera forward is (-sin yaw, -cos yaw)
  const dx = rx - hx, dz = rz - hz;
  G.rig.yaw = Math.atan2(-dx, -dz) + 1.1;
  G.rig.pitch = -0.05;
  P.yaw = Math.atan2(dx, dz) + Math.PI;
  const cap = document.createElement('div');
  cap.id = 'wh-cap';
  cap.style.cssText = 'position:fixed;left:0;right:0;bottom:118px;text-align:center;font:600 17px/1.3 Avenir Next,system-ui;color:#fff3d0;text-shadow:0 1px 3px #000,0 0 10px #000;z-index:99;pointer-events:none';
  document.body.appendChild(cap);
  const W = window.__wh = { t: 0, log: [], phase: 'wait', heard: -1, seen: -1, mounted: -1, run: 0, near: 99, caption: '' };
  const say = (s) => { W.caption = s; cap.textContent = s; };
  say('On foot on the valley floor. He is grazing far behind.');
  const play = G.audio.play.bind(G.audio);
  G.audio.play = (id, o) => {
    if (W.phase !== 'wait' && /whinny|neigh|hoof/.test(id) && o && o.x !== undefined && Math.hypot(o.x - S.x, o.z - S.z) < 3) {
      W.log.push({ t: +W.t.toFixed(2), sound: id, d: +Math.hypot(S.x - P.pos.x, S.z - P.pos.z).toFixed(1) });
      if (W.heard < 0) { W.heard = W.t; say('Heard: ' + (id.startsWith('hoof') ? 'hoofbeats' : 'his neigh') + ', ' + Math.round(Math.hypot(S.x - P.pos.x, S.z - P.pos.z)) + ' m off, not in sight'); }
    }
    return play(id, o);
  };
  const V = new G.engine.camera.position.constructor();
  const onScreen = () => {
    const cam = G.engine.camera;
    V.set(S.x, S.y + 1.2, S.z).project(cam);
    return V.z < 1 && Math.abs(V.x) < 0.95 && Math.abs(V.y) < 0.95;
  };
  const frame = G.frame.bind(G);
  G.frame = (dt) => {
    dt *= ${slow};
    W.t += dt;
    const I = G.input;
    const d = Math.hypot(S.x - P.pos.x, S.z - P.pos.z);
    W.near = Math.min(W.near, d);
    if (W.phase === 'wait' && W.t > 1.2) { W.phase = 'called'; W.whistle = W.t; I.press('whistle'); say('A whistle.'); }
    else if (W.phase === 'called') {
      I.release('whistle');
      // heard, the rider turns to the sound, as anyone would: the camera swings round to where he comes from
      if (W.heard >= 0 && W.t > W.heard + 0.8) {
        const want = Math.atan2(-(S.x - P.pos.x), -(S.z - P.pos.z));
        const dy = Math.atan2(Math.sin(want - G.rig.yaw), Math.cos(want - G.rig.yaw));
        G.rig.yaw += dy * Math.min(1, dt * 2.2);
      }
      if (W.seen < 0 && onScreen()) { W.seen = W.t; say('Seen: over the grass, ' + Math.round(d) + ' m off'); }
      if (d < P.mountReach && Math.abs(S.speed) > 2) { I.press('interact'); W.phase = 'taking'; }
    } else if (W.phase === 'taking') {
      I.release('interact');
      if (P.mounted) { W.phase = 'up'; W.mounted = W.t; W.run = P.mountedOnRun; I.script = { moveY: 1 }; say('Up as he passes, at ' + P.mountedOnRun.toFixed(1) + ' m/s: he never stops'); }
      else W.phase = 'called';
    }
    W.log.push({ t: +W.t.toFixed(2), d: +d.toFixed(1), v: +Math.abs(S.speed).toFixed(1), on: onScreen() ? 1 : 0, up: P.mounted ? 1 : 0 });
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
  // (game seconds: the page runs slower while it is shot)
  for (let k = 0; (Date.now() - t0) / 1000 < 240; k++) {
    const f = join(out, 'frames', String(k).padStart(4, '0') + '.jpg');
    ab('screenshot', f);
    const w = ev('JSON.stringify({ t: window.__wh.t, cap: window.__wh.caption, phase: window.__wh.phase })');
    const o = typeof w === 'string' ? JSON.parse(w) : w;
    shots.push({ f, ...o });
    if (o.t > secs) break;
  }
  const W = ev('JSON.stringify({ heard: __wh.heard, seen: __wh.seen, mounted: __wh.mounted, whistle: __wh.whistle, run: __wh.run, near: __wh.near, sounds: __wh.log.filter((l) => l.sound), track: __wh.log.filter((l, i) => !l.sound && i % 6 === 0) })');
  const rep = typeof W === 'string' ? JSON.parse(W) : W;
  rep.shots = shots.map((s) => ({ f: s.f, t: s.t, cap: s.cap }));
  writeFileSync(join(out, 'report.json'), JSON.stringify(rep, null, 1));
  // the clip: the frames at their real spacing (game seconds)
  const list = shots.map((s, i) => `file '${s.f}'\nduration ${Math.max(0.03, (shots[i + 1]?.t ?? s.t + 0.2) - s.t).toFixed(3)}`).join('\n') + `\nfile '${shots[shots.length - 1].f}'\n`;
  writeFileSync(join(out, 'frames.txt'), list);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', join(out, 'frames.txt'), '-vf', 'scale=402:874,fps=30,format=yuv420p', '-c:v', 'libx264', join(out, 'whistle.mp4')]);
  // the board: the whistle, heard, seen, coming, taken, after
  const at = (t) => shots.reduce((b, s) => (Math.abs(s.t - t) < Math.abs(b.t - t) ? s : b), shots[0]);
  const picks = [rep.whistle ?? 1.2, rep.heard, rep.seen + 0.3, (rep.seen + rep.mounted) / 2, rep.mounted, rep.mounted + 1.5].map((t) => at(t >= 0 ? t : 0).f);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...picks.flatMap((p) => ['-i', p]), '-filter_complex', picks.map((_, i) => `[${i}]scale=402:874[v${i}]`).join(';') + ';' + picks.map((_, i) => `[v${i}]`).join('') + `xstack=inputs=6:layout=0_0|w0_0|w0+w1_0|0_h0|w0_h0|w0+w1_h0`, '-q:v', '3', join(out, 'board.jpg')]);
  const ok = rep.heard >= 0 && rep.seen > rep.heard && rep.mounted > rep.seen && rep.run > 1.9;
  console.log(`whistle: heard at ${rep.heard.toFixed(2)} s, seen at ${rep.seen.toFixed(2)} s, mounted at ${rep.mounted.toFixed(2)} s at ${rep.run.toFixed(1)} m/s (nearest ${rep.near.toFixed(1)} m); ${ok ? 'heard, then seen, then taken on the run' : 'NOT in that order'}`);
  console.log(`whistle: ${join(out, 'whistle.mp4')}, ${join(out, 'board.jpg')}`);
  return ok;
}

main()
  .then((ok) => { try { ab('close'); } catch { /* closed */ } process.exit(ok ? 0 : 1); })
  .catch((e) => { console.error('whistle: ' + (e.stack || e)); try { ab('close'); } catch { /* closed */ } process.exit(1); });
