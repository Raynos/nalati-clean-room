#!/usr/bin/env node
// The beasts' warnings hidden (Gate 4 B6, DECISIONS 0c05c12): a control door opened with `--warn body`
// (doors.mjs open ... --warn body, which opens the game at /?warn=body) draws no beast's badge (the wolf's
// seen twin, src/ui/twins.ts) and no beast's ground arc or charge lane, so only the body can tell what a wolf is
// about to do. This check opens the controls' door (act1-foot, chapter 2's wolves in the grass) twice, as it is
// and with --warn body, keeps the rider standing and alive, and watches for 40 s:
//   - as it is: a wolf's pounce lane is up (its own, or one put up through the fight's telegraph() as beasts.ts
//     does, for this door's wolves mostly bite in close) and is drawn, and the wolf badge comes up;
//   - --warn body: the wolves wind up as often, and no beast's warning is drawn and no wolf badge is up.
//
//   node tools/fixtures/warn-body.mjs --url <served build> [--secs 40]
//
// Exits 0 when both hold. It writes to window.__game only to keep the rider alive (hp to full each sample) and to
// set the pack within 100 m on him (as walking in among them would), and to step him 7 m back from a wolf in close
// every 2 s (a pounce, with its lane, comes from 3.5 to 9.5 m; in close a wolf only bites).
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const base = opt('url');
const secs = Number(opt('secs', '40'));
if (!base) {
  console.log('warn-body: give --url <served build>');
  process.exit(2);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** one sample: the fight's live beast warnings, the ground warnings drawn, the wolf badge up */
const SAMPLE = `(() => {
  const g = window.__game;
  if (!g || !g.combat) return null;
  g.player.hp = g.player.maxHp;
  // the wolves near him woken and set on him, as a rider walking in among them does
  for (const a of g.combat.enc.actors) if (a.alive && Math.hypot(a.x - g.player.pos.x, a.z - g.player.pos.z) < 100) a.mem.provoked = 1;
  // a wolf in close only bites (no ground warning); one that has him at 3.5 to 9.5 m pounces down a drawn lane: every
  // 2 s a wolf within 3.5 m has him step 7 m back from it, as a rider giving ground does
  const p = g.player.pos;
  const w = window.__warnBodyAt = window.__warnBodyAt || { t: 0 };
  if (performance.now() - w.t > 2000) {
    const near = g.combat.enc.actors.find((a) => a.alive && Math.hypot(a.x - p.x, a.z - p.z) < 3.5);
    if (near) {
      w.t = performance.now();
      const d = Math.hypot(p.x - near.x, p.z - near.z) || 1;
      const x = near.x + ((p.x - near.x) / d) * 7, z = near.z + ((p.z - near.z) / d) * 7;
      g.player.teleport(x, g.world.ground(x, z) + 0.1, z, Math.atan2(near.x - x, near.z - z));
    }
  }
  const beast = (a) => a && (a.def.archetype === 'wolf' || a.def.archetype === 'leopard' || a.def.archetype === 'boar');
  // this door's wolves bite in close and seldom pounce, the one move with a drawn lane: with none up, the nearest
  // wolf's pounce lane is put up through the fight's own telegraph() (as beasts.ts does), to see whether it is drawn
  const enc = g.combat.enc;
  if (!enc.telegraphs.some((t) => beast(t.actor))) {
    const wolf = enc.actors.filter((a) => a.alive && !a.hidden && beast(a)).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
    if (wolf && Math.hypot(wolf.x - p.x, wolf.z - p.z) < 40) {
      enc.telegraph(wolf, { shape: 'line', x: wolf.x, z: wolf.z, yaw: Math.atan2(p.x - wolf.x, p.z - wolf.z), size: 6, width: 1.4, dur: 0.6, follow: false });
    }
  }
  const live = enc.telegraphs.filter((t) => beast(t.actor)).length;
  const drawn = (g.combat.fx.tels || []).filter((t) => t.mesh && t.mesh.visible).length;
  const b = document.querySelector('#twins .twin[data-kind="wolf"]');
  const badge = b && Number(getComputedStyle(b).opacity) > 0.05 ? 1 : 0;
  return { live, drawn, badge, warnBody: g.combat.warnBody };
})()`;

async function watch(warn) {
  const session = `nalati-bot-warn-${warn ?? 'plain'}-${process.pid}`;
  execFileSync(process.execPath, [join(HERE, 'doors.mjs'), 'open', 'act1-foot', '--url', base, '--session', session, ...(warn ? ['--warn', warn] : [])], { stdio: 'ignore' });
  const P = await connect(await browserUrlAsync(session));
  const n = { samples: 0, live: 0, drawn: 0, drawnWhileLive: 0, badge: 0, warnBody: false };
  try {
    // the door wakes under the title: "Ride on", as the reviewer chooses it
    for (let i = 0; i < 40; i++) {
      const up = await P.eval(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Ride on'); if (b && window.__game.front.open === 'title') { b.click(); return false; } return window.__game.front.open !== 'title'; })()`, 10000).catch(() => false);
      if (up) break;
      await sleep(250);
    }
    const end = Date.now() + secs * 1000;
    while (Date.now() < end) {
      const s = await P.eval(SAMPLE, 10000).catch(() => null);
      if (s) {
        n.samples++;
        n.warnBody = s.warnBody;
        if (s.live) n.live++;
        if (s.drawn) n.drawn++;
        if (s.live && s.drawn) n.drawnWhileLive++;
        n.badge += s.badge;
      }
      await sleep(100);
    }
  } finally {
    P.close();
    await closeSession(session);
  }
  return n;
}

const plain = await watch(null);
const body = await watch('body');
const line = (k, n) => `${k}: ${n.samples} samples, a wolf winding up in ${n.live}, a ground warning drawn in ${n.drawn} (${n.drawnWhileLive} while one wound up), the wolf badge up in ${n.badge}`;
console.log('  ' + line('as it is', plain));
console.log('  ' + line('--warn body', body));
const ok = plain.live > 0 && plain.drawnWhileLive > 0 && !plain.warnBody && body.warnBody && body.live > 0 && body.drawn === 0 && body.badge === 0;
console.log(`warn-body: ${ok ? 'PASS' : 'FAIL'}: --warn body hides the beasts' badge and ground warnings while they wind up (as it is: ${plain.drawnWhileLive} drawn of ${plain.live}; hidden: ${body.drawn} drawn of ${body.live}, badge ${body.badge})`);
process.exit(ok ? 0 : 1);
