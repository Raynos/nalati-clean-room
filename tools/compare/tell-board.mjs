// node tools/compare/tell-board.mjs <session> <url> <outdir> <tag> [--plant] [--hour 22] [--seed n]
// act1-foot at 402x874 (device ratio 2), ?warn=body, on the media kit's fixed 60 Hz clock with a seeded random. The
// fight runs at its speed until a wolf has turned on the rider; then it is stepped two frames a picture and each
// picture kept for 0.8 s; when a wolf's bite or lunge begins, the pictures 0.6 s and 0.3 s before it and the one it
// begins on are written <outdir>/<tag>-m06.jpg, -m03.jpg, -0.jpg (with what the wolf was doing in each, json).
// Gate 4 B6's board (docs/look/gates/8.10-gate4/b6-tell) is four runs, day-clean, day-plant --plant, night-clean
// --hour 23 and night-plant --plant --hour 23, laid out a row each with ImageMagick (+append, -append).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';
const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const args = process.argv.slice(2);
const [session, url, outdir, tag] = args;
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const plant = args.includes('--plant');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(outdir, { recursive: true });
const save = JSON.parse(readFileSync(ROOT + '/tools/fixtures/saves/door-act1-foot.json', 'utf8'));

await ab(session, 'set', 'viewport', '402', '874', '2');
const P = await connect(await browserUrlAsync(session));
try {
  await P.initScript(`window.__MEDIA_OPTS = { fresh: false, seed: ${Number(opt('seed', 7))} };\n` + readFileSync(ROOT + '/tools/media/init.js', 'utf8'));
  await P.initScript(`(() => { if (!/^https?:/.test(location.protocol)) return;
    for (let i = localStorage.length - 1; i >= 0; i--) { const n = localStorage.key(i); if (n && n.startsWith('nalati.save')) localStorage.removeItem(n); }
    const k = ${JSON.stringify(save.keys)}; for (const n in k) if (n.startsWith('nalati.')) localStorage.setItem(n, k[n]); })();`);
  if (plant) await P.initScript(readFileSync(ROOT + '/tools/compare/faults.js', 'utf8')
    + `\n;(function plantWhenUp() { const g = window.__game; if (g && g.combat && g.steed && g.hud) { try { window.COMPARE_FAULTS.plant('windup', g); } catch (e) { console.warn(e); } } else setTimeout(plantWhenUp, 200); })();`);
  const at = new URL('/', url);
  at.searchParams.set('warn', 'body');
  at.searchParams.set('media', '');
  await P.open(at.href);
  for (let i = 0; i < 240; i++) {
    if (await P.eval('!!(window.__game && window.__game.hud && document.readyState === "complete")', 10000).catch(() => false)) break;
    await sleep(500);
  }
  for (let i = 0; i < 80; i++) {
    const up = await P.eval(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Ride on'); if (b && window.__game.front.open === 'title') { b.click(); return false; } return window.__game.front.open !== 'title'; })()`).catch(() => false);
    if (up) break;
    await sleep(250);
  }
  await sleep(3000);
  if (plant) console.log('plant:', await P.eval('window.__compareFault || "not planted"'));
  if (opt('hour')) await P.eval(`window.__game.world.sky.hour = ${opt('hour')}; 1`);
  // the page side: step n frames then hold; what each wolf near him is doing
  await P.eval(`(() => {
    const H = window.__media, g = window.__game;
    let left = 0, done = null;
    H.post = () => { if (left > 0 && --left === 0) { H.freeze(); const d = done; done = null; d && d(); } };
    window.__step = (n) => new Promise((ok) => { left = n; done = ok; H.thaw(); });
    const was = new Map();
    window.__look = () => {
      const p = g.player.pos, cam = g.engine.camera, V = cam.position.clone();
      g.player.hp = Math.max(g.player.hp, 60);
      let began = null;
      const ws = [];
      for (const a of g.combat.enc.actors) {
        if (!a.alive || a.def.archetype !== 'wolf') continue;
        const d = Math.hypot(a.x - p.x, a.z - p.z);
        if (d < 60) a.mem.provoked = 1;
        if (d > 14) continue;
        const v = g.combat.views.views.get(a.id);
        V.set(a.x, a.y + 0.6, a.z).project(cam);
        ws.push({ id: a.id, pose: a.pose, atk: a.attack, pT: +a.poseT.toFixed(2), d: +d.toFixed(1), stare: v ? +(v.show.stare ?? 0).toFixed(2) : 0, sx: Math.round((V.x + 1) / 2 * 402), sy: Math.round((1 - V.y) / 2 * 874) });
        const w0 = was.get(a.id);
        if ((a.pose === 'leap' || a.pose === 'strike') && w0 && w0 !== 'leap' && w0 !== 'strike') began = a.id;
        was.set(a.id, a.pose);
      }
      return { t: +g.time.toFixed(3), began, ws, aggro: g.combat.enc.actors.some((a) => a.alive && a.aggro && Math.hypot(a.x - p.x, a.z - p.z) < 12) };
    };
    return 1;
  })()`);
  // run at speed until a wolf is on him
  for (let i = 0; i < 120; i++) { const s = await P.eval('window.__look()'); if (s.aggro) break; await sleep(250); }
  await P.eval('window.__media.freeze(); 1');
  const ring = [];
  let skip = Number(opt('skip', '0'));
  for (let k = 0; k < 1500; k++) {
    await P.eval('window.__step(2)');
    const s = await P.eval('window.__look()');
    const img = await P.shot(402, 874, 2, 88);
    ring.push({ s, img });
    while (ring.length && ring[0].s.t < s.t - 0.85) ring.shift();
    if (s.began === null) continue;
    const w = s.ws.find((x) => x.id === s.began);
    // a bite whose wolf is in the picture
    if (!w || w.sx < 0 || w.sx > 402 || w.sy < 0 || w.sy > 874 || skip-- > 0) continue;
    const pick = (dt) => ring.reduce((b, r) => (Math.abs(r.s.t - (s.t - dt)) < Math.abs(b.s.t - (s.t - dt)) ? r : b));
    const out = {};
    for (const [name, dt] of [['m06', 0.6], ['m03', 0.3], ['0', 0]]) {
      const r = pick(dt);
      writeFileSync(join(outdir, `${tag}-${name}.jpg`), r.img);
      out[name] = { at: +(r.s.t - s.t).toFixed(3), wolf: r.s.ws.find((x) => x.id === s.began) };
    }
    writeFileSync(join(outdir, `${tag}.json`), JSON.stringify(out, null, 1));
    console.log(tag, JSON.stringify(out));
    break;
  }
} finally {
  P.close();
  await closeSession(session);
}
