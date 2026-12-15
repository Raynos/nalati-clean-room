// node tools/compare/b6-fight.mjs <session> <url> --policy mash|read|dodge|stand [--seed n] [--pack wolf,wolf_yearling,...]
//   [--secs 150] [--view phone|land|desk] [--out file.json]
// Gate 4, B6 (lane 2): a wolf pack fought by a scripted rider in act1-foot (level 2, the sabre in Whirlwind), in the
// real game on the media kit's fixed 60 Hz clock with a seeded random, frames pumped back to back. The pack is set
// down 9 to 11 m round the rider and turned on him. Each frame the rider faces the nearest wolf, and by policy:
//   mash   swings whenever he can and spins the whirlwind when it is ready; never guards or dodges
//   read   the same, but a stare he has seen for REACT s (a wolf's windup in the picture) he answers with the guard,
//          held till that wolf's blow is over, and swings at nothing meanwhile
//   dodge  the same as read, with a dodge for the guard
//   stand  nothing at all
// What it prints, as one JSON line: hp lost, bites landed and turned, time to win (every wolf of the pack dead), and
// for the B6 faults: each windup's length, how much of it the stare was drawn (show.stare > 0.5) and how much of it
// the picture hid the wolf (fair.ts lensOff: 1 off it, 2 behind the rider, 3 under the thumb), and the frames a wolf
// within 6 m stood still in the picture, not winding up, by pose (a wolf that waits and looks like it stares).
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const args = process.argv.slice(2);
const [session, url] = args;
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const policy = opt('policy', 'mash');
const seed = Number(opt('seed', 7));
const pack = opt('pack', 'wolf_yearling,wolf,wolf_yearling,wolf').split(',');
const secs = Number(opt('secs', 150));
const VIEWS = { phone: [402, 874, 2], land: [874, 402, 2], desk: [1600, 900, 1] };
const view = VIEWS[opt('view', 'phone')];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const save = JSON.parse(readFileSync(ROOT + '/tools/fixtures/saves/door-act1-foot.json', 'utf8'));

await ab(session, 'set', 'viewport', String(view[0]), String(view[1]), String(view[2]));
const P = await connect(await browserUrlAsync(session));
try {
  await P.initScript(`window.__MEDIA_OPTS = { fresh: false, seed: ${seed} };\n` + readFileSync(ROOT + '/tools/media/init.js', 'utf8'));
  await P.initScript(`(() => { if (!/^https?:/.test(location.protocol)) return;
    for (let i = localStorage.length - 1; i >= 0; i--) { const n = localStorage.key(i); if (n && n.startsWith('nalati.save')) localStorage.removeItem(n); }
    const k = ${JSON.stringify(save.keys)}; for (const n in k) if (n.startsWith('nalati.')) localStorage.setItem(n, k[n]); })();`);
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
  await sleep(2500);
  const out = await P.eval(`new Promise((done) => {
    const H = window.__media, g = window.__game, inp = g.input, p = g.player, enc = g.combat.enc;
    const POLICY = ${JSON.stringify(policy)}, SECS = ${secs}, REACT = 0.25;
    const ang = g.time * 0.37;
    const pack = ${JSON.stringify(pack)}.map((k, i) => {
      const b = ang + (i / ${pack.length}) * Math.PI * 2, r = 9 + (i % 3);
      const a = enc.spawn(k, p.pos.x + Math.sin(b) * r, p.pos.z + Math.cos(b) * r, { group: 'b6_pack' });
      a.mem.provoked = 1;
      return a;
    });
    const R = { policy: POLICY, seed: ${seed}, pack: pack.length, hp0: p.hp, lost: 0, bites: 0, turned: 0, reads: 0, died: false, win: null,
      windups: [], hid: { 1: 0, 2: 0, 3: 0 }, windupFrames: 0, waitStill: {}, waitFrames: 0, answered: 0 };
    const seen = new Map(), open = new Map();
    let t0 = g.time, hpWas = p.hp, held = new Set(), answering = null;
    const press = (b) => { if (!inp.down.has(b)) inp.press(b); held.add(b); };
    const taps = [];
    const tap = (b) => { if (inp.down.has(b)) return; inp.press(b); taps.push(b); };
    const log0 = g.combat.guards.log.length;
    H.fast = true;
    H.pre = () => {
      while (taps.length) inp.release(taps.pop());
      const t = g.time - t0;
      // the blow taken
      if (p.hp < hpWas) { R.lost += hpWas - p.hp; R.bites++; }
      hpWas = p.hp;
      if (!p.alive) { R.died = true; }
      const live = pack.filter((a) => a.alive);
      if (!live.length || !p.alive || t > SECS) {
        H.pre = null; H.fast = false;
        for (const b of held) inp.release(b);
        inp.script = null;
        R.win = live.length ? null : +t.toFixed(2);
        R.left = live.length;
        R.lost = Math.round(R.lost);
        R.reads = g.combat.guards.log.slice(log0).filter((e) => e.what === 'read').length;
        for (const w of open.values()) R.windups.push(w);
        done(R);
        return;
      }
      // what each wolf of the pack is doing
      let near = null, nd = 1e9;
      for (const a of live) {
        const d = Math.hypot(a.x - p.pos.x, a.z - p.pos.z);
        if (d < nd) { nd = d; near = a; }
        const v = g.combat.views.views.get(a.id);
        const stare = v ? v.show.stare ?? 0 : 0;
        const was = seen.get(a.id);
        if (a.pose === 'windup' && was !== 'windup') open.set(a.id, { atk: a.attack, dur: +a.poseDur.toFixed(2), held: 0, stare: 0, hid: 0, why: {}, inPic: 0, d: +d.toFixed(1) });
        if (a.pose === 'windup') {
          const w = open.get(a.id);
          R.windupFrames++;
          w.held += 1 / 60;
          if (stare > 0.5) w.stare += 1 / 60;
          const off = a.mem.lensOff || 0;
          if (off) { w.hid += 1 / 60; w.why[off] = (w.why[off] || 0) + 1; R.hid[off]++; }
          else w.inPic += 1 / 60;
        } else if (was === 'windup') {
          const w = open.get(a.id); open.delete(a.id);
          if (w) { for (const k of ['held', 'stare', 'hid', 'inPic']) w[k] = +w[k].toFixed(2); R.windups.push(w); }
        }
        // a wolf near him, in the picture, standing still and not winding up
        if (a.pose !== 'windup' && d < 6 && !(a.mem.lensOff) && Math.hypot(a.vx, a.vz) < 0.5 && a.pose !== 'dead' && a.pose !== 'down') {
          const k = a.pose + (a.attack ? ':' + a.attack : '');
          R.waitStill[k] = (R.waitStill[k] || 0) + 1;
          R.waitFrames++;
        }
        seen.set(a.id, a.pose);
      }
      if (POLICY === 'stand') return;
      // face the nearest wolf
      if (near) p.yaw = Math.atan2(near.x - p.pos.x, near.z - p.pos.z);
      // a stare seen long enough to answer
      if ((POLICY === 'read' || POLICY === 'dodge') && !answering) {
        for (const a of live) {
          const w = open.get(a.id);
          if (w && w.inPic >= REACT) { answering = a; R.answered++; p.yaw = Math.atan2(a.x - p.pos.x, a.z - p.pos.z); if (POLICY === 'read') press('block'); else tap('dodge'); break; }
        }
      }
      if (answering) {
        const busy = answering.alive && (answering.pose === 'windup' || answering.pose === 'leap' || answering.pose === 'strike');
        if (busy) { p.yaw = Math.atan2(answering.x - p.pos.x, answering.z - p.pos.z); return; }
        answering = null;
        if (held.has('block')) { inp.release('block'); held.delete('block'); }
      }
      if (near && nd < 3.4 && !p.act) tap('attack');
      if (near && nd < 3.4 && g.skills.slots()[0] && (g.skills.cd.get(g.skills.slots()[0].id) ?? 0) <= 0 && p.stamina >= 30 && !p.act) tap('skill1');
    };
    H.thaw();
  })`, 900000);
  const line = JSON.stringify(out);
  console.log(line);
  if (opt('out')) writeFileSync(opt('out'), line + '\n', { flag: 'a' });
} finally {
  P.close();
  await closeSession(session);
}
