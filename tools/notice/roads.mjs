#!/usr/bin/env node
// A ride of each road for the noticing recorder (order 5.9): for each of the layout's roads, record a ride on
// horseback from its first point to its last at the pace the stick asks with it held full forward, then play it
// under the recorder (notice.mjs) and say each road's longest gap. 5.9 is done when no road has a gap over 40 s.
//
//   node tools/notice/roads.mjs [--road <id>] --dist <dir> [--port <n>] [--session <name>] [--rides <dir>]
//        [--keep]   (keep the recorded rides beside the timelines)
//
// The ride is not hand-steered: its setup (run in the page before the first frame) puts the rider up at the road's
// start facing along it, and gives the game's input a script (Input.script, as the bots use) whose stick points at
// a spot 6 m on along the road (through the camera, as a thumb would), so he keeps to the road through the
// switchbacks. At the road's end the stick is let go.
// Every ride is fresh from the same setup, so it replays the same.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { closeSession } from '../media/cdp.mjs';
import { record, serveDist } from '../replay/replay.mjs';
import { HALF, ROADS } from '../../src/world/layout.ts';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
/** the pace a full stick asks, m/s (a full stick canters; this is its mean with the start and the bends) and the seconds sat at the end */
const PACE = 7;
const SIT = 3;

/** the road's points inside the valley (the roads run on past its edge, HALF), one every ~6 m */
function points(road) {
  const inside = road.pts.filter((p) => Math.abs(p.x) <= HALF - 8 && Math.abs(p.z) <= HALF - 8);
  const out = [inside[0]];
  for (const p of inside) {
    const q = out[out.length - 1];
    if (Math.hypot(p.x - q.x, p.z - q.z) >= 6) out.push(p);
  }
  const last = inside[inside.length - 1];
  if (out[out.length - 1] !== last) out.push(last);
  return out.map((p) => [Math.round(p.x * 10) / 10, Math.round(p.z * 10) / 10]);
}

/** the page's setup for one road, as source (record() runs it as `(<source>)();`) */
function setupFor(pts) {
  return `function setup() {
  const PTS = ${JSON.stringify(pts)};
  const g = window.__game;
  const L = g.logic;
  for (let i = 0; i < 200 && L.questState('mq_horse') !== 'done'; i++) L.debugStep();
  if (!L.hasFlag('unlock:horse')) throw new Error('the horse never unlocked');
  g.steed.name = 'Aqboz';
  L.setBlob('horse.name', 'Aqboz');
  const d = g.director;
  d.queue.length = 0;
  if (d.session || d.dialogue) d.close();
  d.queue.length = 0;
  g.menus.close();
  const [x, z] = PTS[0];
  const yaw = Math.atan2(PTS[1][0] - x, PTS[1][1] - z);
  const p = g.player;
  const s = g.steed;
  if (p.mounted) p.dismount();
  const y = g.world.ground(x, z);
  p.teleport(x, y + 0.1, z, yaw);
  p.yaw = yaw;
  p.vel.set(0, 0, 0);
  g.rig.yaw = yaw + Math.PI;
  s.x = x; s.z = z; s.y = y; s.yaw = yaw; s.speed = 0; s.visible = true;
  p.mount();
  // the thumb: the stick points at a spot 6 m on along the road, through the camera
  let i = 0;
  const stick = { moveX: 0, moveY: 0 };
  const steer = () => {
    const px = p.pos.x, pz = p.pos.z;
    while (i < PTS.length - 1 && Math.hypot(PTS[i][0] - px, PTS[i][1] - pz) < 6) i++;
    const [tx, tz] = PTS[i];
    const end = i === PTS.length - 1 && Math.hypot(tx - px, tz - pz) < 6;
    if (end) { stick.moveX = 0; stick.moveY = 0; return; }
    const dx = tx - px, dz = tz - pz, l = Math.hypot(dx, dz) || 1;
    const cy = g.rig.yaw;
    stick.moveY = (dx / l) * -Math.sin(cy) + (dz / l) * -Math.cos(cy);
    stick.moveX = (dx / l) * Math.cos(cy) + (dz / l) * -Math.sin(cy);
  };
  g.input.script = { get moveX() { steer(); return stick.moveX; }, get moveY() { return stick.moveY; } };
}`;
}

async function main() {
  const args = process.argv.slice(2);
  const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
  const say = (s) => console.log('roads: ' + s);
  const dist = resolve(opt('dist', join(ROOT, 'dist')));
  const rides = resolve(opt('rides', join(HERE, 'rides')));
  const only = opt('road');
  const session = opt('session', 'nalati-bot-roads-' + process.pid);
  const port = Number(opt('port', 0));
  const roads = ROADS.filter((r) => !only || r.id === only);
  if (!roads.length) { say(`FAIL no road "${only}"`); process.exit(2); }
  mkdirSync(rides, { recursive: true });
  const lines = [];
  let worst = 0;
  for (const road of roads) {
    const pts = points(road);
    let len = 0;
    for (let k = 1; k < pts.length; k++) len += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
    const frames = Math.ceil((len / PACE + SIT + 2) * 60);
    const script = { name: 'road-' + road.id, frames, actions: [], setup: setupFor(pts) };
    const server = await serveDist(dist, port);
    let ride;
    try {
      ride = await record({ base: server.url, script, session });
    } finally {
      await closeSession(session);
      server.stop();
    }
    const last = ride.track[ride.track.length - 1];
    const end = pts[pts.length - 1];
    const short = last ? Math.round(Math.hypot(last.x - end[0], last.z - end[1])) : -1;
    const file = join(rides, `road-${road.id}.json`);
    writeFileSync(file, JSON.stringify({ ...ride, script: 'tools/notice/roads.mjs --road ' + road.id }, null, 1) + '\n');
    const out = join(rides, `road-${road.id}-notice.json`);
    let line = '';
    try {
      line = execFileSync(process.execPath, [join(HERE, 'notice.mjs'), file, '--dist', dist, '--port', String(port), '--session', session, '--out', out, '--quiet'], { encoding: 'utf8' }).trim();
    } catch (e) {
      line = String(e.stdout || e.message).trim();
    }
    const m = /longest gap ([\d.]+) s \(([^)]*)\)/.exec(line);
    const gap = m ? Number(m[1]) : Infinity;
    worst = Math.max(worst, gap);
    const said = `${road.name} (${road.id}, ${Math.round(len)} m): longest gap ${gap} s${m ? ' (' + m[2] + ')' : ''}; ended ${short} m from its end; ${line.replace(/^notice: /, '').split(':')[1]?.split(';')[0]?.trim() ?? line}`;
    lines.push(said);
    say(said);
  }
  say(`${worst <= 40 ? 'PASS' : 'FAIL'} ${roads.length} roads, the longest gap ${worst} s (the bar is 40 s)`);
  process.exit(worst <= 40 ? 0 : 1);
}

main();
