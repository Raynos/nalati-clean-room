#!/usr/bin/env node
// A beast in the game, on one board: the game's own drawing of it (src/play/actorviews.ts), in the game's light,
// standing, trotting and gathered to spring, with the lens 2 m and then 8 m from it. Two rows, three pictures each.
//
//   node tools/beasts/room/ingame.mjs --dist <built game> --beast wolf [--out docs/look/beasts/wolf.jpg]
//        [--port 26522] [--session nalati-horse-room-4] [--hour 12] [--bearing 50] [--shows stand,trot,windup]
//        [--at 150,-26,-0.23] [--lens 2,0.62,0.5/8,1.5,0.45] [--cols 3] [--fov 40]
//
// --beast: an enemy of the game's list by what the board knows of it (BEASTS below). --shows: also strike, leap,
// howl, stalk, sleep, dead, run. --bearing: degrees round from its nose the lens stands, or `sun`: looking into the
// sun over it. --at: x, z, heading (the place it stands by default has the noon sun over the lens's shoulder and the
// rider behind the lens: a beast between the lens and the rider is opened up by the game, as any body is).
// --lens: for each row its distance, the lens's height and the height it looks at, m, and (for a beast too long for
// the frame at 2 m) that row's own field of view.
//
// The game is not built here: build it into a folder of your own first (pnpm exec vite build --outDir <dir>).
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { closeSession } from '../../media/cdp.mjs';
import { openPage } from '../../fixtures/fixture.mjs';
import { serveDist } from '../../replay/replay.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../../..');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const say = (s) => console.log('beast-board: ' + s);
const ffmpeg = (a) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...a], { stdio: ['ignore', 'ignore', 'inherit'] });

/** the enemies a board is made of, as src/game/data/enemies.ts has them (what the drawing reads of each) */
const BEASTS = {
  wolf: { id: 'wolf', archetype: 'wolf', look: 'grey', scale: 1 },
  yearling: { id: 'wolf_yearling', archetype: 'wolf', look: 'grey', scale: 0.85 },
  'wolf-hunter': { id: 'wolf_hunter', archetype: 'wolf', look: 'dusk', scale: 1 },
  kokzhal: { id: 'wolf_rare', archetype: 'wolf', look: 'blue', scale: 1.3 },
  'grey-mother': { id: 'grey_mother', archetype: 'wolf', look: 'silver', scale: 1.5 },
  boar: { id: 'boar', archetype: 'boar', look: 'brown', scale: 1 },
  leopard: { id: 'leopard', archetype: 'leopard', look: 'smoke', scale: 1 },
  'snow-leopard': { id: 'leopard_snow', archetype: 'leopard', look: 'white', scale: 1 },
  'smoke-on-the-rocks': { id: 'leopard_rare', archetype: 'leopard', look: 'ghost', scale: 1.3 },
  'ak-bars': { id: 'ak_bars', archetype: 'leopard', look: 'snow', scale: 1.5 },
  tusker: { id: 'boar_tusker', archetype: 'boar', look: 'black', scale: 1.12 },
  // the flock's sheep: no enemy, so the cast draws her (cast: its kind; look: a fleece of SHEEP_COATS)
  sheep: { cast: 'sheep', look: 'cream', scale: 1 },
  'sheep-rust': { cast: 'sheep', look: 'rust', scale: 1 },
  'sheep-russet': { cast: 'sheep', look: 'russet', scale: 1 },
  deer: { cast: 'deer', look: 'tawny', scale: 1 },
  'deer-grey': { cast: 'deer', look: 'grey', scale: 1 },
  ibex: { cast: 'ibex', look: 'brown', scale: 1 },
  'ibex-grey': { cast: 'ibex', look: 'grey', scale: 1 },
  'sheep-black': { cast: 'sheep', look: 'black', scale: 1 },
};
/** what it shows: the game's pose, how far through it, m/s over the ground, frames before the picture */
const SHOWS = {
  stand: ['idle', 0, 0, 50], trot: ['idle', 0, 3.2, 96], windup: ['windup', 1, 0, 40], walk: ['idle', 0, 1.3, 110], run: ['run', 0, 8.2, 80],
  strike: ['strike', 0.5, 0, 14], leap: ['leap', 0.5, 0, 12], howl: ['howl', 0.5, 0, 60], stalk: ['stalk', 0, 1.0, 100], alert: ['alert', 0, 0, 40],
  sleep: ['sleep', 0, 0, 120], dead: ['dead', 0, 0, 90], stagger: ['stagger', 0.5, 0, 20],
  // the sheep's
  graze: ['graze', 0, 0, 110], amble: ['idle', 0, 0.9, 110], flee: ['idle', 0, 6.0, 80],
};
// a show with a number after it (run+6) is the same show that many frames later: a stride in pictures
const showOf = (name) => { const [n, more] = name.split('+'); const s = SHOWS[n]; return [s[0], s[1], s[2], s[3] + Number(more || 0)]; };
const DIST = opt('dist'), NAME = opt('beast', 'wolf');
if (!DIST) throw new Error('--dist <dir>');
if (!BEASTS[NAME]) throw new Error(`no beast ${NAME}: ${Object.keys(BEASTS).join(', ')}`);
const OUT = resolve(opt('out', join(ROOT, `docs/look/beasts/${NAME}.jpg`)));
const session = opt('session', 'nalati-horse-room-4');
const WANT = opt('shows', 'stand,trot,windup').split(',');
const [W, H] = [800, 500];
const BEARING = opt('bearing') === 'sun' ? "'sun'" : (Number(opt('bearing', 50)) * Math.PI) / 180;
const [AX, AZ, AYAW] = opt('at', '150,-26,-0.23').split(',').map(Number);
// the lens: 2 m off at the height of its shoulder, then 8 m off at a standing man's eye, the same field of view
const LENS = opt('lens', '2,0.62,0.5/8,1.5,0.45').split('/').map((l) => l.split(',').map(Number));
const FOV = Number(opt('fov', 40));
// --cols: pictures a row (one row a distance, unless told)
const COLS = Number(opt('cols', WANT.length));

const server = await serveDist(resolve(DIST), Number(opt('port', 26522)));
for (const sig of ['SIGINT', 'SIGTERM']) process.once(sig, async () => { await closeSession(session); server.stop(); process.exit(130); });
let code = 1;
let made = 0;
const frames = OUT + '.frames';
try {
  mkdirSync(dirname(OUT), { recursive: true });
  rmSync(frames, { recursive: true, force: true });
  mkdirSync(frames, { recursive: true });
  const errors = [];
  // --tier phone: the phone's level (fewer bodies, the middle level nearest, the half-size maps)
  const page = await openPage(server.url, session, 'fresh' + (opt('tier') ? '&tier=' + opt('tier') : ''));
  try {
    await page.P.viewport(W, H, 1.5);
    for (const f of ['tools/media/adapter.js', 'tools/gate/lens/assert.js', 'tools/camera/page.js', 'tools/horse/motion/page.js']) await page.P.eval(readFileSync(join(ROOT, f), 'utf8') + '\n;0');
    await page.P.eval(readFileSync(join(HERE, 'beast-page.js'), 'utf8') + '\n;0');
    const label = (text) => page.P.eval(`(() => { let d = document.getElementById('beast-board-label'); if (!d) { d = document.createElement('div'); d.id = 'beast-board-label'; d.style.cssText = 'position:fixed;left:14px;top:10px;font:600 20px system-ui;color:#fff;text-shadow:0 1px 3px #000;z-index:99999'; document.body.appendChild(d); } d.textContent = ${JSON.stringify(text)}; return 0; })()`);
    // the rider is put on the lane the horse's boards use, standing, the hour set; the beast stands off from him
    await page.ev(`WALKCLIP.start('side', ${JSON.stringify({ x: 160, z: 0, yaw: Math.PI / 2, tilt: 0, rim: false, hour: Number(opt('hour', 12)), lead: 30, plan: null, dist: 5.6, eye: 1.15, fov: 28, at: 1.12, bearing: 0 })})`, 180000);
    let ready = [];
    for (let i = 0; i < 40 && !ready.length; i++) {
      await page.ev('WALKCLIP.step(5)', 60000);
      ready = await page.ev('BEASTSHOT.ready()', 60000);
    }
    say(`bodies here: ${ready.join(', ') || 'none'}`);
    const shots = [];
    if (args.includes('--flock')) {
      // the flock as the job has it: twelve of the cast's sheep, each in her own fleece, from two distances
      await page.ev(`(BEASTSHOT.flock(12, ${AX}, ${AZ}, ${AYAW}), BEASTSHOT.show('graze', 0, 0), 0)`, 60000);
      for (let i = 0; i < 80 && (await page.ev('(BEASTSHOT.others || []).length', 60000)) < 11; i++) await page.ev('WALKCLIP.step(5)', 60000);
      for (const [d, eye, fov] of [[7, 1.6, 50], [16, 2.6, 40]]) {
        await page.ev(`(WALKCLIP.aim = () => { BEASTSHOT.tick(); BEASTSHOT.aim(${d}, ${eye}, ${BEARING}, ${fov}, 0.4); }, WALKCLIP.step(90))`, 60000);
        await label(`the flock: twelve sheep, ${d} m`);
        writeFileSync(join(frames, String(shots.length).padStart(3, '0') + '.jpg'), await page.P.shot(W, H, 1, 93));
        shots.push('flock');
      }
    }
    if (args.includes('--wild')) {
      // a grazing flock of the valley's own, from near (its sheep in their bodies) and from far (most of them blocks)
      // (--wild deer: a band of the valley's deer, from nearer, since a band is three)
      const deer = args[args.indexOf('--wild') + 1] === 'deer', KIND = deer ? 1 : 0;
      // (the lens stands at --bearing if one is given: a band at a wood's edge is hidden from most sides)
      const WB = args.includes('--bearing') ? BEARING : 0.6;
      // (--band n: the nth band from the best; --wild-lens d,eye,fov/...: its own distances)
      const BAND = Number(opt('band', 0));
      // (--whole: the lens looks at the middle of the band, not at one of it)
      const WHOLE = args.includes('--whole');
      const WL = opt('wild-lens') ? opt('wild-lens').split('/').map((l) => l.split(',').map(Number)) : null;
      let seen = await page.ev(`BEASTSHOT.wild(${KIND}, ${BAND}, ${WHOLE})`, 60000);
      for (const [d, eye, fov, b = WB] of WL ?? (deer ? [[9, 1.9, 44], [24, 3.2, 36], [70, 9, 20]] : [[13, 2.6, 50], [38, 7, 36], [95, 16, 22]])) {
        await page.ev(`(WALKCLIP.aim = () => { BEASTSHOT.aim(${d}, ${eye}, ${b}, ${fov}, 0.4); }, WALKCLIP.step(30))`, 60000);
        for (let i = 0; i < 40 && !(seen = await page.ev(`BEASTSHOT.wild(${KIND}, ${BAND}, ${WHOLE})`, 60000)).bodies && d < 60; i++) await page.ev('WALKCLIP.step(5)', 60000);
        await page.ev(`(WALKCLIP.aim = () => { BEASTSHOT.aim(${d}, ${eye}, ${b}, ${fov}, 0.4); }, WALKCLIP.step(40))`, 60000);
        seen = await page.ev(`BEASTSHOT.wild(${KIND}, ${BAND}, ${WHOLE})`, 60000);
        say(`wild ${deer ? 'deer' : 'flock'} at ${d} m: ${JSON.stringify(seen)}`);
        await label(deer ? `the valley's deer, ${d} m: ${seen.bodies} in bodies` : `a grazing flock, ${d} m: ${seen.round} sheep, ${seen.bodies} in bodies`);
        writeFileSync(join(frames, String(shots.length).padStart(3, '0') + '.jpg'), await page.P.shot(W, H, 1, 93));
        shots.push('wild');
      }
    }
    if (opt('hinds')) {
      // --hinds n: hinds by the stag (the same body, bare-headed), as the valley's bands have them
      await page.ev(`BEASTSHOT.hinds(${Number(opt('hinds'))}, ${AX}, ${AZ}, ${AYAW})`, 60000);
      for (let i = 0; i < 80 && (await page.ev('(BEASTSHOT.others || []).length', 60000)) < Number(opt('hinds')); i++) await page.ev('WALKCLIP.step(5)', 60000);
    }
    for (const [d, eye, at, fov] of args.includes('--flock') || args.includes('--wild') ? [] : LENS) {
      for (const show of WANT) {
        const [pose, through, speed, lead] = showOf(show);
        await page.ev(`(BEASTSHOT.put(${JSON.stringify(BEASTS[NAME])}, ${AX}, ${AZ}, ${AYAW}), BEASTSHOT.show('idle', 0, 0), WALKCLIP.aim = () => { BEASTSHOT.tick(); BEASTSHOT.aim(${d}, ${eye}, ${BEARING}, ${fov || FOV}, ${at} * BEASTSHOT.a.def.scale); }, WALKCLIP.step(20))`, 60000);
        // one of the cast's comes when its files do
        for (let i = 0; i < 60 && BEASTS[NAME].cast && (await page.ev('BEASTSHOT.drawn()', 60000)).by !== 'body'; i++) await page.ev('WALKCLIP.step(5)', 60000);
        await page.ev(`(BEASTSHOT.show('${pose}', ${through}, ${speed}, ${show !== 'dead'}), WALKCLIP.step(${lead}))`, 60000);
        // --pre <expression>: something done to the page before the picture, for whoever is finding a fault
        if (opt('pre')) await page.ev(`((${opt('pre')}), WALKCLIP.step(3))`, 60000);
        const seen = await page.ev('BEASTSHOT.drawn()', 60000);
        if (seen.by !== 'body') errors.push(`${NAME}, ${show}: drawn by ${seen.by}`);
        await label(`${NAME}, ${show}, ${d} m${seen.by === 'body' ? `: ${seen.triangles} triangles` : ': ' + seen.by}`);
        writeFileSync(join(frames, String(shots.length).padStart(3, '0') + '.jpg'), await page.P.shot(W, H, 1, 93));
        shots.push(show);
      }
    }
    // --peek <expression>: something of the page said, for whoever is finding a fault
    if (opt('peek')) say('peek: ' + JSON.stringify(await page.ev(opt('peek'), 60000)));
    made = shots.length;
    errors.push(...page.errors.slice(0, 5));
  } finally {
    await page.close();
  }
  ffmpeg(['-framerate', '1', '-i', join(frames, '%03d.jpg'), '-vf', `tile=${COLS}x${Math.ceil((made || WANT.length * LENS.length) / COLS)}:padding=4:color=0x101010`, '-frames:v', '1', '-q:v', '3', OUT]);
  say(`${errors.length ? 'FAIL ' + errors.join('; ') : 'ok'} ${OUT}: ${WANT.join(', ')} at ${LENS.map((l) => l[0] + ' m').join(' and ')}`);
  code = errors.length ? 1 : 0;
} catch (e) {
  say('FAIL ' + (e?.stack || e));
} finally {
  rmSync(frames, { recursive: true, force: true });
  await closeSession(session).catch(() => {});
  server.stop();
}
process.exit(code);
