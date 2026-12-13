#!/usr/bin/env node
// The riding camera, measured in the running game (order 2.6; V2-PLAN 4,
// "The camera rides with him").
//
//   node tools/camera/ride.mjs [--no-build] [--port 26431]
//        [--session nalati-media-43] [--json <file>]
//
// The game is built from this checkout into dist/ and served; one page is
// opened under the media kit's ?media mode (seeded random, fixed 60 Hz
// clock) on a phone held upright (402 by 874). The story is stepped to where
// the rider has his own horse, which gallops, and a bow. Then
// tools/camera/page.js rides him by the game's own stick and buttons and,
// after each frame, writes down where the lens is and where the horse's
// middle (the middle of his trunk, by his own bones) is in the picture; the
// lens assert (tools/gate/lens/assert.js) says each frame whether the lens
// is inside a rock, an animal or a body.
//
// What must be so, a line each:
//   gaits     at a walk, a trot, a canter, the gallop and in a burst, the
//             horse's middle is in the lower third of the picture on every
//             frame watched, and the lens is further back and wider the
//             faster he goes
//   turns     in a steady turn to either hand, at a walk, a canter and the
//             gallop, the lens is on the outside of his line and the picture
//             looks into the turn
//   bow       with the bow in hand and drawn, standing and at a canter, the
//             view is not first person: the lens is behind his head, to its
//             right and above it, he and his horse are in the picture, and
//             the arrow leaves from him for what the mark is on
//   squeeze   with a wall close behind him the lens goes into neither him
//             nor the horse
//   frame     after a turn and a halt, the frame the stick is read in is the
//             picture
// Exits 0 when every line passes.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { closeSession } from '../media/cdp.mjs';
import { openPage } from '../fixtures/fixture.mjs';
import { serveDist } from '../replay/replay.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const flag = (n) => args.includes('--' + n);
const say = (s) => console.log('ride-camera: ' + s);
const session = opt('session', 'nalati-media-43');
const f1 = (v) => v.toFixed(1);
const f2 = (v) => v.toFixed(2);
const deg = (r) => ((r * 180) / Math.PI).toFixed(0);
/** the lower third of the picture begins here (0 its top, 1 its bottom) */
const THIRD = 2 / 3;
/** the speeds a gait is watched at, m/s (src/actors/gait.ts: 1.9, 4.4, 8.6, 14.8; a burst is 1.2 of the gallop) */
const PACE = { walk: [1.8, 2.0], trot: [4.3, 4.5], canter: [8.5, 8.7], gallop: [14.7, 14.9], burst: [14.8, 17.9] };

if (!flag('no-build')) {
  say('building this checkout into dist/ ...');
  execFileSync(join(ROOT, 'node_modules/.bin/vite'), ['build', '--logLevel', 'warn'], { cwd: ROOT, stdio: 'inherit' });
}
const rev = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim();
const server = await serveDist(join(ROOT, 'dist'), Number(opt('port', 26431)));
for (const sig of ['SIGINT', 'SIGTERM']) process.once(sig, async () => { await closeSession(session); server.stop(); process.exit(130); });

const lines = [];
const all = {};
const line = (ok, text) => { lines.push(ok); say((ok ? 'pass ' : 'FAIL ') + text); };
let code = 1;
try {
  const page = await openPage(server.url, session, 'fresh');
  try {
    await page.P.eval(readFileSync(join(ROOT, 'tools/gate/lens/assert.js'), 'utf8') + '\n;0');
    await page.P.eval(readFileSync(join(HERE, 'page.js'), 'utf8') + '\n;0');
    const first = await page.P.eval('RIDECAM.setup()');
    all.setup = first;
    const run = (expr) => page.ev(expr, 240000);
    const tall = first.view[1] > first.view[0];
    line(first.horse && first.bow && tall, `the test: his own horse (${first.horse ? 'he gallops' : 'NOT his'}), a rider with a bow (${first.bow}), a picture ${first.view[0]} by ${first.view[1]} (upright: ${tall})`);

    // ---- every gait, straight
    const gaits = [['walk', 5, 2], ['trot', 5, 2], ['canter', 5, 2], ['gallop', 6, 1.5], ['burst', 5.5, 1.4]];
    const G = {};
    for (const [name, settle, secs] of gaits) G[name] = await run(`RIDECAM.gait(${JSON.stringify(name)}, ${settle}, ${secs})`);
    all.gaits = G;
    for (const [name] of gaits) {
      const r = G[name];
      const [lo, hi] = PACE[name];
      const ok = r.speed[0] >= lo && r.speed[1] <= hi && r.midY[0] > THIRD && r.midY[1] < 0.97 && r.midX[0] > 0.2 && r.midX[1] < 0.8 && r.bad === 0 && r.fp[1] === 0;
      line(ok, `${name === 'burst' ? 'in a burst' : name === 'gallop' ? 'at the gallop, the thumb relaxed' : 'at a ' + name} (${f1(r.speed[0])} to ${f1(r.speed[1])} m/s, ${r.n} frames): the horse's middle is ${f2(r.midY[0])} to ${f2(r.midY[1])} of the way down the picture `
        + `(the lower third begins at 0.67), ${f2(r.midX[2])} across; the lens ${f1(r.behind[2])} m behind him and ${f1(r.up[2])} m over his feet, ${f1(r.fov[2])} degrees; `
        + `the lens looks level at ${f2(r.level[2])} of the way down (the sky has what is above the land's line); ${r.bad ? 'the lens was inside ' + r.inside.join(', ') : 'the lens inside nothing'}`);
    }
    {
      const order = ['walk', 'trot', 'canter', 'gallop', 'burst'];
      let back = true, wide = true;
      for (let i = 1; i < order.length; i++) {
        if (!(G[order[i]].behind[2] > G[order[i - 1]].behind[2] + 0.2)) back = false;
        if (!(G[order[i]].fov[2] > G[order[i - 1]].fov[2])) wide = false;
      }
      const low = G.walk.up[2] < 3.1;
      line(back && wide && low, `it sits low behind at a walk (${f1(G.walk.up[2])} m up, ${f1(G.walk.behind[2])} m back) and pulls back and widens with speed: `
        + order.map((n) => `${n} ${f1(G[n].behind[2])} m, ${f1(G[n].fov[2])} deg`).join('; '));
    }

    // ---- turns to both hands
    const T = {};
    for (const [name, lean, settle, secs] of [['walk', 0.7, 3, 2], ['canter', 0.5, 3, 2], ['gallop', 0.5, 3, 2]]) {
      for (const hand of ['left', 'right']) T[name + ' ' + hand] = await run(`RIDECAM.turn(${JSON.stringify(name)}, ${JSON.stringify(hand)}, ${lean}, ${settle}, ${secs})`);
    }
    all.turns = T;
    for (const [k, r] of Object.entries(T)) {
      const hand = k.split(' ')[1];
      const sign = hand === 'left' ? 1 : -1;
      const turning = r.turn[0] * sign > 0.1 && r.turn[1] * sign > 0.1;
      const ok = turning && r.out[0] > 0.5 && r.into[0] > 0.05 && r.midY[0] > THIRD && r.midY[1] < 0.97 && r.bad === 0;
      line(ok, `a turn to the ${hand} at ${k.startsWith('gallop') ? 'the gallop' : 'a ' + k.split(' ')[0]} (${f1(r.speed[2])} m/s, turning ${f2(Math.abs(r.turn[2]))} rad/s, ${r.n} frames): the lens is ${f1(r.out[0])} to ${f1(r.out[1])} m to the outside of his line `
        + `(his ${hand === 'left' ? 'right' : 'left'} hand), the picture looking ${deg(r.into[0])} to ${deg(r.into[1])} degrees into the turn; his middle ${f2(r.midY[0])} to ${f2(r.midY[1])} down the picture; ${r.bad ? 'the lens was inside ' + r.inside.join(', ') : 'the lens inside nothing'}`);
    }

    // ---- the bow drawn
    const B = {};
    for (const [k, canter, aim, pitch] of [['standing, the aim ahead', false, 0, -0.02], ['standing, the aim at the ground before him', false, 0, -0.3], ['at a canter, the aim ahead', true, 0, -0.02],
      ['at a canter, the aim a quarter turn to his left', true, 1.57, -0.02], ['at a canter, the aim behind him', true, 2.9, -0.02]]) {
      B[k] = await run(`RIDECAM.bow(${canter}, ${aim}, ${pitch})`);
    }
    all.bow = B;
    for (const [k, r] of Object.entries(B)) {
      const seen = r.headX[0] > 0.02 && r.headX[1] < 0.98 && r.headY[0] > 0.02 && r.headY[1] < 0.98 && r.headAhead !== false;
      const horse = r.backY[0] > 0.3 && r.backY[1] < 0.99;
      const shot = r.shot && r.shot.fromHead < 2.2 && r.shot.miss < 0.15;
      const ok = r.hand === 'ranged' && r.draw[0] > 0.9 && r.fp[1] === 0 && r.whole.fp[1] === 0 && r.shoulder[0] > 0.99 && r.sBack[0] > 1.2 && r.sBack[1] < 4.5 && r.sRight[0] > 0.25 && r.sUp[0] > 0.2
        && seen && horse && !!shot && r.whole.bad === 0 && r.after.shoulder < 0.01 && r.after.bad === 0;
      line(ok, `the bow drawn ${k} (draw ${f2(r.draw[0])}): not first person (its blend ${f2(r.whole.fp[1])} throughout) but over his shoulder (${f2(r.shoulder[0])}): the lens ${f1(r.sBack[2])} m behind his head along the aim, ${f2(r.sRight[2])} m to its right and ${f2(r.sUp[2])} m above it; `
        + `his head is in the picture at (${f2(r.headX[2])}, ${f2(r.headY[2])}) and his horse's back at ${f2(r.backY[2])} down it; `
        + (r.shot ? `the arrow left ${f1(r.shot.fromHead)} m from his head (${f1(r.shot.fromLens)} m from the lens) and its line passes ${f2(r.shot.miss)} m to the side of what the mark is on, ${f1(r.shot.far)} m off; ` : 'NO arrow was loosed; ')
        + `${r.whole.bad || r.after.bad ? 'the lens was inside ' + r.whole.inside.join(', ') : 'the lens inside nothing'}; put away, the riding camera again (${f2(r.after.shoulder)})`);
    }

    // ---- a wall close behind
    const S = await run('RIDECAM.squeeze()');
    all.squeeze = S;
    line(S.bad === 0, `a wall ${S.wallBehind} m behind the standing horse's middle, then the bow drawn there (${S.n} frames): the lens came to ${f1(S.behind[0])} m behind him and kept ${f1(S.up[0])} m or more over his feet (his head is ${f1(S.headH[2])} m up); `
      + `${S.bad ? 'the lens was inside ' + S.inside.join(', ') + ' on ' + S.bad + ' frames' : 'the lens inside nothing: not the wall, not the horse, not the rider'}`);

    // ---- the frame and the picture
    const F = await run('RIDECAM.frame()');
    all.frame = F;
    const fr = Math.max(Math.abs(F.halted[0]), Math.abs(F.halted[1]));
    line(fr < 0.03 && F.speed[1] < 0.2, `in a turn at a canter the picture is ${deg(Math.max(Math.abs(F.turning[0]), Math.abs(F.turning[1])))} degrees ahead of the frame the stick is read in; halted with the thumb lifted, the frame is the picture (${deg(fr)} degrees apart): a push from rest goes where the picture points`);

    if (page.errors.length) line(false, 'page error: ' + page.errors[0]);
    all.errors = page.errors.slice(0, 5);
  } finally {
    await page.close();
  }
  const passed = lines.filter(Boolean).length;
  say(`${passed === lines.length ? 'PASS' : 'FAIL'} ${passed} of ${lines.length} on build ${rev}: the horse's middle in the lower third of an upright picture at every gait, the lens on the outside of a turn, over the shoulder with the bow drawn`);
  code = passed === lines.length ? 0 : 1;
} catch (e) {
  say('FAIL ' + (e?.stack || e));
} finally {
  await closeSession(session).catch(() => {});
  server.stop();
}
if (opt('json')) writeFileSync(opt('json'), JSON.stringify(all, null, 1) + '\n');
process.exit(code);
