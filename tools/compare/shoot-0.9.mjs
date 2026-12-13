#!/usr/bin/env node
// Order 0.9, V1 against the references: the shot list, the captures and the
// four pages' manifests, in one place, so a gate-prep lane runs page.mjs on
// each manifest without further choices (docs/look/gates/0.9-PLAN.md).
//
//   node tools/compare/shoot-0.9.mjs --shoot [--only <id,id>] [--page <theme>]
//   node tools/compare/shoot-0.9.mjs --manifests
//
// --shoot takes every capture of ours from untouched V1 (.control/dist), one
// browser at a time, under the media kit's ?media mode, by capture.mjs and
// plant.mjs: raw to tools/compare/out/0.9-<theme>/ (where the manifests point,
// git-ignored) and a small committed copy to docs/look/gates/0.9-<theme>/
// captures/ (H.264 CRF 24, 24 fps, at most 8 s; stills as JPEG), which the
// manifests name as each side's `copy`. It writes captures/shots.json beside
// them: what each capture is and how it was made.
// --manifests writes tools/compare/reviews/0.9-<theme>.json from the list.
//
// A bar V1 has none of is listed in NONE with the reason, and has no pair.
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { capture, controlDist } from './capture.mjs';
import { plant } from './plant.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const flag = (k) => args.includes('--' + k);

const PI = Math.PI;
const KINGS = { start: [50, 3.4], heading: 1.768 };       // the Kings Road east of the crossroads (0.3's walk)
const RIVER = { start: [1, 24], heading: 0 };             // the River Road south from the crossroads toward the camp
const PEOPLE = ['elder', 'smith', 'healer', 'hunter', 'bard', 'trader', 'shepherd', 'child_aruzhan', 'child_timur', 'kokpar_master', 'race_steward', 'horsemaster', 'eagle_hunter'];

// ---------------------------------------------------------------- the shots
// id: file name; scene and opts: tools/compare/scenes.js (walk: walk.js);
// view d (960x540) or p (402x874, touch); hud; secs (clips) or still; plant:
// a fault taken against the same seeded capture (clean.<ext> and <fault>.<ext>).
const SHOTS = [
  // horse and rider
  { page: 'horse-rider', id: 'b1-canter-3m', scene: 'compare/ride', opts: { ...KINGS, gait: 'canter', angle: 45, dist: 3.5, height: 1.6, fov: 50, lookY: 1.2 }, secs: 8,
    what: 'V1 in the saddle at a canter (8.6 m/s), lens 3.5 m off, three-quarter ahead, 1.6 m up, fov 50, 10:30 clear, Kings Road' },
  { page: 'horse-rider', id: 'b1-canter-10m', scene: 'compare/ride', opts: { ...KINGS, gait: 'canter', angle: 0, dist: 10, height: 1.4, fov: 40, lookY: 1.2 }, secs: 8, plant: 'sink',
    what: 'V1 in the saddle at a canter, side-on, 10 m, lens 1.4 m up, fov 40, 10:30 clear, Kings Road' },
  { page: 'horse-rider', id: 'b1-trot-22m', scene: 'compare/ride', opts: { ...KINGS, gait: 'trot', angle: 0, dist: 22, height: 1.6, fov: 30, lookY: 1.2 }, secs: 8,
    what: 'V1 in the saddle at a trot (4.4 m/s), side-on, 22 m, fov 30, 10:30 clear, Kings Road' },
  { page: 'horse-rider', id: 'b1-gallop-10m', scene: 'compare/ride', opts: { ...KINGS, gait: 'gallop', angle: 0, dist: 10, height: 1.4, fov: 40, lookY: 1.2 }, secs: 8,
    what: 'V1 in the saddle at a gallop (14.8 m/s), side-on, 10 m, fov 40, 10:30 clear, Kings Road' },
  { page: 'horse-rider', id: 'b1-herd-35m', scene: 'compare/herd', opts: { gait: 'walk', cam: 'fixed', dist: 35, height: 2, fov: 30, hour: 16 }, secs: 8,
    what: 'V1 in the saddle at a walk among the wild herd on the Running Ground, a fixed lens 35 m off panning with him, fov 30, 16:00' },
  { page: 'horse-rider', id: 'b1-walk-80m', scene: 'compare/ride', opts: { ...KINGS, gait: 'walk', angle: 180, dist: 80, height: 3, fov: 18, lookY: 1 }, secs: 8,
    what: 'V1 in the saddle at a walk (1.9 m/s), side-on from the hill above the road, 80 m, a long lens (fov 18), 10:30 clear, Kings Road' },
  { page: 'horse-rider', id: 'b3-chest-walk-1300', scene: 'compare/ride', opts: { ...KINGS, gait: 'walk', angle: 60, dist: 2.2, height: 2.1, fov: 38, lookY: 1.9, hour: 13 }, secs: 8,
    what: 'the rider chest-up at a walk, a lens riding beside him 2.2 m off, front three-quarter (60 degrees), at his chest, fov 38, 13:00' },
  { page: 'horse-rider', id: 'b3-chest-canter-1830', scene: 'compare/ride', opts: { ...KINGS, gait: 'canter', angle: 60, dist: 2.2, height: 2.1, fov: 38, lookY: 1.9, hour: 18.5 }, secs: 8,
    what: 'the rider chest-up at a canter, a lens riding beside him 2.2 m off, front three-quarter, fov 38, 18:30' },
  { page: 'horse-rider', id: 'b19-run', scene: 'compare/herd', view: 'p', opts: { drive: [110, -165], behind: 10, aside: 8, lead: 1.5, gait: 'canter', cam: 'game', camYaw: 0.7, pitch: -0.06, zoom: 1.4, hour: 16 }, secs: 8,
    what: 'the run: V1 at a canter beside the wild herd at a gallop on V1\'s own stampede line (Herd.driveTo), west across the Running Ground, V1\'s own riding camera, 402x874, HUD off, 16:00' },

  // people and beasts
  ...PEOPLE.map((p) => ({ page: 'people-beasts', id: 'b4-face-' + p, scene: 'compare/face', opts: { person: p }, size: [384, 360], still: true, part: 'b4-faces',
    what: `${p}'s face, 2 m, lens at the eyes, fov 30, 13:00` })),
  { page: 'people-beasts', id: 'b5-plate', scene: 'compare/beasts', opts: { at: [175, -140], height: 2.4, fov: 36, gap: 4, lead: 0.3 }, still: true,
    what: 'seven kinds (wolf, boar, leopard, horse thief, balbal, rider of the Host, wight) in a row 4 m apart as they are set down, 20 m from a lens 2.4 m up that faces the sun at 19:24, the Sky Meadow (a still: V1 beasts walk off or sink into the grass within seconds)' },
  { page: 'people-beasts', id: 'b5-wolf-walk', scene: 'compare/beasts', opts: { at: [175, -140], kinds: ['wolf'], height: 2.4, fov: 30, lead: 0.5 }, secs: 8,
    what: 'one wolf left to itself 20 m from a lens 2.4 m up that faces the sun at 19:24, the Sky Meadow' },
  { page: 'people-beasts', id: 'b6-grass-1300', scene: 'compare/wolves', view: 'p', opts: { hour: 13, mounted: false }, secs: 8, plant: 'windup',
    what: 'three wolves coming at the rider on foot through the tall grass of Wolf Meadows from 22 m, V1\'s own foot camera, 402x874, HUD off, 13:00; the rider cannot die' },
  { page: 'people-beasts', id: 'b6-grass-2130', scene: 'compare/wolves', view: 'p', opts: { hour: 21.5, mounted: true, zoom: 1.2 }, secs: 8,
    what: 'three wolves coming at the rider in the saddle through the tall grass from 22 m, V1\'s riding camera, 402x874, HUD off, 21:30' },
  { page: 'people-beasts', id: 'b14-sabre', scene: 'compare/fight', view: 'p', hud: true, opts: { way: 'sabre' }, secs: 8,
    what: 'one fight (three horse thieves on the Kings Road) won on foot with the sabre: strings of three and a dodge, V1\'s camera, 402x874, HUD on' },
  { page: 'people-beasts', id: 'b14-bow', scene: 'compare/fight', view: 'p', hud: true, opts: { way: 'bow' }, secs: 8,
    what: 'the same fight won from the saddle with the bow, drawn and loosed riding in, V1\'s camera, 402x874, HUD on' },

  // ground, light, weather and wind
  { page: 'ground-light', id: 'b7-grass-pan', scene: 'compare/lens', opts: { pos: [-100, 1.2, 84], at: [-96, 0.5, 84], fov: 50, pan: 30, panSecs: 8, hour: 13 }, secs: 8,
    what: 'the tall grass of Wolf Meadows at 2 m, a lens 1.2 m up turning 30 degrees in 8 s, fov 50, 13:00' },
  { page: 'ground-light', id: 'b8-road-ride', scene: 'compare/ride', view: 'p', opts: { ...RIVER, gait: 'canter', cam: 'game', pitch: -0.1, zoom: 1 }, secs: 8,
    what: 'a played stretch of the River Road south from the crossroads at a canter, V1\'s riding camera, 402x874, HUD off, 10:30' },
  { page: 'ground-light', id: 'b8-yurt-8m', scene: 'compare/lens', opts: { pos: [46, 1.6, 90], at: [46, 1.6, 80], fov: 50, hour: 13 }, still: true,
    what: 'the elder\'s yurt at about 8 m, lens 1.6 m up, fov 50, 13:00' },
  ...[[8, '0800'], [13, '1300'], [18.5, '1830'], [21.5, '2130']].map(([h, n]) => ({ page: 'ground-light', id: 'b9-walk-' + n, scene: 'compare/walk', opts: { cam: 'side', dist: 10, fov: 40, hour: h }, secs: 8, ...(n === '1830' ? { plant: 'shadow' } : {}),
    what: `V1's bare horse at a walk, side-on, 10 m (0.3's walk), at ${n.slice(0, 2)}:${n.slice(2)}, clock frozen` })),
  { page: 'ground-light', id: 'b10-storm-close', scene: 'compare/ride', view: 'p', opts: { start: [60, 40], heading: -PI / 2, gait: 'canter', cam: 'game', pitch: -0.04, zoom: 1.2, hour: 15, storm: [-60, 40, 90] }, secs: 8,
    what: 'riding west at a canter into a storm cell (centre 120 m ahead, 90 m across: the rain starts about 4 s in), V1\'s riding camera, 402x874, HUD off, 15:00' },
  { page: 'ground-light', id: 'b11-gust', scene: 'compare/lens', opts: { pos: [38, 1.5, 111], at: [38, 1.2, 100], fov: 50, horse: [42, 101, PI / 2], weather: 'rain', hour: 13 }, secs: 8,
    what: 'a fixed lens 10 m side-on to the westerly at the camp fire: grass, the horse standing loose, the fire\'s smoke, rain over the camp, 13:00' },

  // hands, screens and the valley
  { page: 'hands-screens', id: 'b12-arc-ride', scene: 'compare/screen', view: 'p', hud: true, opts: { mounted: true }, still: true, plant: 'getdown',
    what: 'V1\'s phone HUD in the saddle at the camp, 402x874: the stick, the right thumb\'s arc of buttons' },
  { page: 'hands-screens', id: 'b12-arc-foot', scene: 'compare/screen', view: 'p', hud: true, opts: { mounted: false }, still: true,
    what: 'V1\'s phone HUD on foot at the camp, 402x874' },
  { page: 'hands-screens', id: 'b15-getdown', scene: 'compare/getdown', view: 'p', hud: true, opts: {}, secs: 8,
    what: 'riding up to the barrow\'s door, getting down by the horse button and walking to the door, V1\'s camera, 402x874, HUD on, 11:00' },
  { page: 'hands-screens', id: 'b16-call', scene: 'compare/call', view: 'p', hud: true, opts: { call: 'hap_wolf_raid', far: 290, bearing: 265 }, secs: 8,
    what: 'the call "Wolves at the Flock" starting as V1 starts it, the rider 290 m west of the corral riding toward it at a canter, V1\'s riding camera, 402x874, HUD on, 13:00' },
  ...['bag', 'quests', 'map', 'pause'].map((panel) => ({ page: 'hands-screens', id: 'b20-' + panel, scene: 'compare/screen', view: 'p', hud: true, opts: { panel, mounted: false }, still: true,
    what: `V1's ${panel} screen at 402x874, opened at the camp` })),
  { page: 'hands-screens', id: 'b21-ride', scene: 'compare/ride', view: 'p', hud: true, opts: { ...RIVER, gait: 'canter', cam: 'game', pitch: -0.1, zoom: 1 }, secs: 8,
    what: 'an open ride at a canter on the River Road, V1\'s riding camera, 402x874, HUD on, 10:30' },
];

// --------------------------------------------------------- the bars V1 lacks
const NONE = {
  B10: null, // shot: V1's storm closes in; the three-minute watch is noted on its pair
  B17: 'V1 has no riders who want something on a call: its only other riders are four race and kokpar rivals (src/play/riding.ts RIVAL_NAMES), seen only inside those games, with no lines.',
  B18: 'V1\'s camp never moves: Aq Bulaq is pitched once (src/world/props.ts); there is no column, load or second site.',
};
const PARTS = {
  B4: 'V1\'s people do not walk: each stands at its spot with an idle habit (src/play/people.ts), so the walks of B4 are V1 has none; the faces are shot.',
  B10: 'V1\'s storm is a cell that forms within a few hundred metres and darkens the sky only under its rain (src/play/skylife.ts Weather): the three-minute watch is V1 has none; its 10 s close is shot.',
};

// ---------------------------------------------------------------- the pages
const out = (page, id, f = '') => `tools/compare/out/0.9-${page}/${id}${f}`;
const cop = (page, file) => `docs/look/gates/0.9-${page}/captures/${file}`;
const shot = (id) => SHOTS.find((s) => s.id === id);
/** our side: the raw capture (or a planted take), with its committed copy */
function ours(id, take = '') {
  const s = shot(id);
  const ext = s.still || s.part ? '.jpg' : '.mp4';
  const file = s.plant ? `${id}/${take || 'clean'}${ext}` : id + ext;
  const copy = s.plant ? `${id}-${take || 'clean'}${ext}` : id + ext;
  return { src: out(s.page, '', file).replace(/\/\//, '/'), copy: cop(s.page, copy), note: `ours: V1 (.control/dist), ${s.what}${take && take !== 'clean' ? `; PLANTED: ${take}` : ''}; tools/compare/shoot-0.9.mjs --shoot --only ${id}` };
}
const ref = (file, note, from = 0) => ({ src: `~/projects/game-demos/nalati-side/refs/${file.split('/')[0]}/${file.split('/')[1]}`, ref: true, from, note: `reference: ${file}${note ? ', ' + note : ''}` });
const R = (name, phone = false) => {
  const dir = name.startsWith('narat-') || name.startsWith('bayinbulak-') || name.startsWith('tangbula-') ? 'nalati' : name.split('-')[0];
  const ext = name.includes('clip') ? '.mp4' : '.jpg';
  return `${dir}/${name}${phone ? '-phone' : ''}${ext}`;
};
const P = { width: 402, height: 874 };
const cmp = (bar, caption, a, b, frame) => ({ kind: 'comparison', bar, caption, ...(frame ? { frame } : {}), sides: [a, b] });

const RUN = 'Run these from the root of the Nalati repo (node 22+, ffmpeg, agent-browser). They use untouched V1, the main checkout\'s <code>.control/dist</code>, served on a free port above 26184, under the media kit\'s <code>?media</code> mode (fresh save, seeded random, fixed 60 Hz clock); the tools put that mode in, so a plain browser will not do.';
const RIDE = '<p><b>Or play it yourself</b> at 402 by 874 as a phone, in the saddle on the Kings Road (or where <code>--at x,z,yaw</code> and <code>--hour</code> say); from then on the game runs in real time and only your input moves it:</p><pre>node tools/compare/ride.mjs [--at &lt;x,z,yaw&gt;] [--hour &lt;h&gt;]</pre><p>It reads commands on its standard input: <code>walk &lt;secs&gt; [px]</code> pushes the left thumb\'s stick up px (default 16; past about 17 px he trots, at the rim, 56 px, he gallops); <code>steer &lt;secs&gt; &lt;dx&gt; &lt;dy&gt;</code> holds the stick anywhere; <code>look &lt;dx&gt; &lt;dy&gt;</code> drags the right thumb to turn the camera; <code>tap &lt;x&gt; &lt;y&gt;</code> touches the screen there (a HUD button); <code>key &lt;code&gt; &lt;secs&gt;</code> holds a key; <code>shot &lt;file.png&gt;</code> takes a screenshot; <code>quit</code> ends it.</p>';
const CAP = (scene, o) => `<pre>node tools/compare/capture.mjs --control --scene ${scene} --out /tmp/my-view.mp4 --secs 8 \\\n  --opts '${o}'</pre>`;

const PAGES = {
  'horse-rider': {
    title: 'The horse and the rider',
    seed: 91,
    intro: '<p>Bars: the horse moving at 2, 20 and 80 m (and between); the rider held in a chest-up shot, hands on the reins; and ten seconds of the run beside herd film. One side of each comparison is a game, the other a reference matched for subject, distance and gait as near as the pack allows. Where a pair shows the game on both sides, name every difference you can see between A and B, or say that there is none.</p>',
    pairs: [
      cmp('B1', 'A horse and rider at a canter, close: about 3 to 4 m, from three-quarter ahead.', ours('b1-canter-3m'), ref(R('rdr2-horse-3m-canter-clip-01'), '3 m, canter, whole clip 0-7 s'), { secs: 7 }),
      cmp('B1', 'A horse and rider at a canter, side-on, about 10 m off.', ours('b1-canter-10m'), ref(R('film-rider-10m-canter-paddock-clip-01'), '10 m, canter, whole clip 0-8 s')),
      cmp('B1', 'A horse and rider at a trot, side-on, about 22 m off.', ours('b1-trot-22m'), ref(R('sotc-agro-22m-trot-clip-01'), '22 m, trot, whole clip 0-8 s')),
      cmp('B1', 'A horse and rider at a gallop, side-on, about 10 m off.', ours('b1-gallop-10m'), ref(R('sotc-agro-10m-gallop-clip-01'), '10 m, gallop, whole clip 0-8 s')),
      cmp('B1', 'Horses at a walk with a rider among them, about 35 m off.', ours('b1-herd-35m'), ref(R('nalati-herd-35m-clip-01'), '35 m, walk, 0-8 s')),
      cmp('B1', 'A rider at a walk far off: one side about 80 m, the other farther (the pack has no 80 m clip; its nearest is 250 m).', ours('b1-walk-80m'), ref(R('film-rider-250m-sagebrush-clip-01'), '250 m, walk, 0-8 s')),
      cmp('B3', 'A rider chest-up at a walk, about 2 m off, by day.', ours('b3-chest-walk-1300'), ref(R('rdr2-rider-2m-chestup-front-01'), '2 m, walk, a still (the pack has no chest-up clip)')),
      cmp('B3', 'A rider chest-up, about 2 m off, in low light.', ours('b3-chest-canter-1830'), ref(R('rdr2-rider-2m-chestup-mist-01'), '2 m, walk, a still')),
      cmp('B19', 'Ten seconds of a herd at a full run, close, on a phone\'s frame (the pack\'s clip is 7 s).', ours('b19-run'), ref(R('film-herd-4m-gallop-clip-01', true), '4 m, gallop, phone crop, whole clip 0-7 s'), { ...P, secs: 7 }),
      { kind: 'identical', bar: 'B1', caption: 'Two clips of the game\'s horse and rider at a canter, side-on, about 10 m off.', sides: [ours('b1-canter-10m'), { ...ours('b1-canter-10m'), same: 0, note: 'ours: the same encode of the same capture, under another name' }] },
      { kind: 'planted', bar: 'B1', caption: 'Two clips of the game\'s horse and rider at a canter, side-on, about 10 m off.', sides: [ours('b1-canter-10m'), ours('b1-canter-10m', 'sink')] },
    ],
    own: {
      caption: 'Choose one view of the horse and rider yourself (a gait, a distance, an angle, an hour), get it from the game, and judge it as you judged the pairs. Say which view you chose and why.',
      html: `<p>${RUN}</p><p><b>Your own lens</b> on the rider in the saddle on the Kings Road, at the gait, distance, angle and hour you choose:</p>${CAP('compare/ride', '{"gait":"canter","angle":0,"dist":10,"height":1.4,"fov":40,"lookY":1.2,"hour":10.5}')}<p><code>gait</code> is stand, walk, trot, canter or gallop; <code>angle</code> turns the lens from side-on toward his head (0 side-on, 45 three-quarter ahead, 90 head-on, -90 behind); <code>dist</code> metres off, <code>height</code> metres up, <code>fov</code> degrees, <code>lookY</code> the height looked at; <code>hour</code> 0 to 24. <code>"cam":"game"</code> uses V1's own riding camera instead. The bare horse, loose, at a walk: <code>--scene compare/walk --opts '{"angle":0,"dist":10}'</code>. The herd: <code>--scene compare/herd --view p</code>.</p>${RIDE}`,
    },
  },
  'people-beasts': {
    title: 'People and beasts',
    seed: 92,
    intro: '<p>Bars: thirteen faces told apart; beasts and the dead told apart in silhouette; a beast\'s intent read above the grass and in the dark; one fight won two ways. One side of each comparison is a game, the other a reference. Where a pair shows the game on both sides, name every difference you can see between A and B, or say that there is none.</p>',
    pairs: [
      cmp('B4', 'Faces at about 2 m: one side is thirteen people of one game, each face on; the other two faces of another.', { src: out('people-beasts', 'b4-faces.jpg'), copy: cop('people-beasts', 'b4-faces.jpg'), note: 'ours: V1, the thirteen people\'s faces at 2 m, 13:00, tiled 5 by 3 in the order ' + PEOPLE.join(', ') + '; shoot-0.9.mjs --shoot --only b4-faces' }, ref(R('rdr2-faces-1m-pair-01'), '1 m, two faces')),
      cmp('B4', 'Faces at about 2 to 3 m.', { src: out('people-beasts', 'b4-faces.jpg'), copy: cop('people-beasts', 'b4-faces.jpg'), note: 'ours: the same tile of thirteen faces' }, ref(R('bdo-faces-3m-duo-01'), '3 m, two faces')),
      cmp('B5', 'Animals standing against the low sun at about 20 m. Name each kind you see.', ours('b5-plate'), ref(R('film-wolf-20m-pond-stand-01'), '20 m, a wolf standing, a still')),
      cmp('B5', 'An animal at about 20 m, left to itself, against the light.', ours('b5-wolf-walk'), ref(R('film-wolf-20m-pond-walk-01'), '20 m, a wolf walking, a still')),
      cmp('B6', 'Wolves in tall grass, by day, on a phone\'s frame. Say what the animals are about to do, and when you knew.', ours('b6-grass-1300'), ref(R('film-wolf-15m-grass-hide-01', true), '15 m, a wolf half hidden in grass, phone crop'), P),
      cmp('B6', 'A rider at night, on a phone\'s frame. Say what is coming, and when you knew.', ours('b6-grass-2130'), ref(R('rdr2-rider-6m-dark-silhouette-01', true), '6 m, a dark rider, almost no light, phone crop'), P),
      cmp('B14', 'A fight, on a phone\'s frame: one way of winning it.', ours('b14-sabre'), ref(R('wwm-fight-8m-night-01', true), '8 m, a sword fight in night grass, phone crop'), P),
      cmp('B14', 'A fight, on a phone\'s frame: another way of winning it.', ours('b14-bow'), ref(R('wwm-melee-15m-fire-01', true), '15 m, a mass melee, phone crop'), P),
      { kind: 'identical', bar: 'B6', caption: 'Two clips of the game\'s wolves in tall grass by day, on a phone\'s frame.', frame: P, sides: [ours('b6-grass-1300'), { ...ours('b6-grass-1300'), same: 0, note: 'ours: the same encode of the same capture, under another name' }] },
      { kind: 'planted', bar: 'B6', caption: 'Two clips of the game\'s wolves in tall grass by day, on a phone\'s frame.', frame: P, sides: [ours('b6-grass-1300'), ours('b6-grass-1300', 'windup')] },
    ],
    own: {
      caption: 'Choose one view yourself: a person met in the camp, a beast and an angle, or a fight from where you like. Get it from the game and judge it as you judged the pairs. Say what you chose and why.',
      html: `<p>${RUN}</p><p><b>A face</b> (person: elder, smith, healer, hunter, bard, trader, shepherd, child_aruzhan, child_timur, kokpar_master, race_steward, horsemaster, eagle_hunter):</p><pre>node tools/compare/capture.mjs --control --scene compare/face --out /tmp/face.jpg \\\n  --opts '{"person":"bard","dist":2,"fov":30,"hour":13}'</pre><p><b>Beasts</b> (kinds: wolf, wolf_yearling, wolf_hunter, boar, leopard, raider, stone, ghost, wight and the rest of V1's enemy ids), at the distance and hour you choose:</p>${CAP('compare/beasts', '{"kinds":["wolf","leopard"],"dist":20,"height":1.3,"hour":19.4,"at":[175,-140]}')}<p><b>Wolves coming</b> through grass, on a phone: <code>--scene compare/wolves --view p --opts '{"hour":13,"mounted":false,"n":3,"far":22}'</code>. <b>A fight</b>: <code>--scene compare/fight --view p --hud --opts '{"way":"sabre"}'</code>.</p>${RIDE.replace('in the saddle on the Kings Road', 'in the saddle on the Kings Road; to meet the people, start at the camp with <code>--at 30,120,3.4</code>')}`,
    },
  },
  'ground-light': {
    title: 'Ground, light, weather and wind',
    seed: 93,
    intro: '<p>Bars: one painted hand at 2 m and at 2 km; no box, stripe or slab in a played frame; every hour seats every object; a storm watched coming; one gust crossing grass, mane, smoke and rain. One side of each comparison is a game, the other a reference. Where a pair shows the game on both sides, name every difference you can see between A and B, or say that there is none.</p>',
    pairs: [
      cmp('B7', 'Grass at 1 to 2 m, the lens turning slowly.', ours('b7-grass-pan'), ref(R('film-featergrass-1m-wind-clip-01'), '1 m, feather grass in wind, 0-8 s')),
      cmp('B7', 'A valley and its ranges at about 2 km, by day.', { src: 'docs/look/corner/v1/A1-1300.jpg', note: 'ours: V1, the corner\'s camera A1 (north from the ford\'s bank, the ranges behind) at 13:00, 2560x1440, shot in order 0.6 by tools/look/shoot-cameras.mjs (committed)' }, ref(R('nalati-valley-2km-peaks-01'), '2 km')),
      cmp('B8', 'A ride along a road, on a phone\'s frame.', ours('b8-road-ride'), ref(R('rdr2-rider-8m-forest-road-clip-01', true), '8 m, trot, a forest road, phone crop, 0-8 s'), P),
      cmp('B8', 'A yurt at about 8 m.', ours('b8-yurt-8m'), ref(R('photo-yurt-8m-door-chimney-01'), '8 m')),
      cmp('B9', 'A horse at a walk, side-on, about 10 m off, in the morning; and a rider at dawn.', ours('b9-walk-0800'), ref(R('rdr2-rider-8m-dawn-mesa-01'), '8 m, trot, dawn, a still')),
      cmp('B9', 'A horse at a walk, side-on, about 10 m off, by day.', ours('b9-walk-1300'), ref(R('rdr2-horse-5m-day-grass-01'), '5 m, walk, day, a still')),
      cmp('B9', 'A horse at a walk, side-on, about 10 m off, at dusk.', ours('b9-walk-1830'), ref(R('rdr2-rider-6m-dusk-road-01'), '6 m, walk, dusk, a still')),
      cmp('B9', 'A horse at a walk, side-on, about 10 m off, at night.', ours('b9-walk-2130'), ref(R('rdr2-rider-5m-night-stars-01'), '5 m, walk, night, a still')),
      cmp('B9', 'A river bank at first light.', { src: 'docs/look/corner/v1/A1-0800.jpg', note: 'ours: V1, the corner\'s camera A1 at 08:00 (order 0.6, committed)' }, ref(R('rdr2-rider-4m-mist-lake-01'), '4 m, dawn mist over a lake')),
      cmp('B10', 'A rider meeting a storm, on a phone\'s frame.', ours('b10-storm-close'), ref(R('rdr2-storm-approach-clip-01', true), '6 m, storm 3 km, canter, phone crop, 0-8 s'), P),
      cmp('B11', 'Wind crossing grass and what stands in it, a fixed lens.', ours('b11-gust'), ref(R('tsushima-grass-gust-clip-01'), '3 m, gusts across pampas grass, 0-8 s')),
      cmp('B11', 'Wind crossing a field, a fixed lens.', ours('b11-gust'), ref(R('film-barley-5m-wind-clip-01'), '5 m, gusts across barley, 0-8 s')),
      { kind: 'identical', bar: 'B9', caption: 'Two clips of the game\'s horse at a walk, side-on, about 10 m off, at dusk.', sides: [ours('b9-walk-1830'), { ...ours('b9-walk-1830'), same: 0, note: 'ours: the same encode of the same capture, under another name' }] },
      { kind: 'planted', bar: 'B9', caption: 'Two clips of the game\'s horse at a walk, side-on, about 10 m off, at dusk.', sides: [ours('b9-walk-1830'), ours('b9-walk-1830', 'shadow')] },
    ],
    own: {
      caption: 'Choose one camera yourself (a place, a distance, an hour, a weather), get its frame or clip from the game, and judge it as you judged the pairs. Say which you chose and why.',
      html: `<p>${RUN}</p><p><b>A fixed lens</b> anywhere: <code>pos</code> and <code>at</code> are [x, metres above the ground there, z] in game metres (x east, z south; the zone runs -250 to 250; the camp is near (40, 100), the ford (1.5, 226), the crossroads (0, 0), Wolf Meadows (-120, 70), the sky meadow (175, -140)); <code>pan</code> turns it that many degrees over the clip; <code>weather</code> clear, breeze, rain or storm; <code>hour</code> 0 to 24. A path ending .jpg is a still:</p>${CAP('compare/lens', '{"pos":[1.5,1.6,232],"at":[1.5,1,222],"fov":50,"hour":18.5,"weather":"clear","pan":0}')}<p>The corner's forty-five fixed cameras, at any hour: <code>node tools/look/shoot-cameras.mjs docs/look/cameras/corner.json --dist ../../.control/dist --only A1 --out /tmp/cams</code> (the camera file lists them; V1's frames at four hours are in <code>docs/look/corner/v1/</code>). The horse's walk at an hour: <code>--scene compare/walk --opts '{"hour":8}'</code>. Riding toward a storm: <code>--scene compare/ride --view p --opts '{"start":[60,40],"heading":-1.571,"cam":"game","storm":[-120,40,90],"hour":15}'</code>.</p>${RIDE}`,
    },
  },
  'hands-screens': {
    title: 'Hands, screens and the valley',
    seed: 94,
    intro: '<p>Bars: the hands (ride, look back, draw, get down, guard, mend, whistle, swing up: no hunting for a button); why a rider gets down; a call seen from across the valley; each screen worth a screenshot; on a ride, two readouts and the middle of the screen clear. All of ours are a phone at 402 by 874; the references are landscape where the pack has no phone frame. Where a pair shows the game on both sides, name every difference you can see between A and B, or say that there is none.</p>',
    pairs: [
      cmp('B12', 'A phone\'s screen in the saddle: the thumbs\' controls.', ours('b12-arc-ride'), ref(R('wwm-hud-ride-sunset-01'), 'a phone ride HUD, landscape'), P),
      cmp('B12', 'A phone\'s screen on foot: the thumbs\' controls.', ours('b12-arc-foot'), ref(R('genshin-hud-4m-plaza-01'), 'a field HUD, landscape'), P),
      cmp('B15', 'A rider gets down from the horse, on a phone\'s frame. Say why he got down.', ours('b15-getdown'), ref(R('tsushima-rider-4m-cliff-silhouette-01', true), '4 m, a rider at a cliff edge, phone crop'), P),
      cmp('B16', 'Riding with something happening across the valley, on a phone\'s frame. Say what is calling, where, and when you knew.', ours('b16-call'), ref(R('wwm-smoke-300m-water-01', true), '300 m, smoke columns over a wetland, phone crop'), P),
      cmp('B20', 'A game\'s bag or profile screen.', ours('b20-bag'), ref(R('genshin-profile-card-01'), 'a profile page, landscape'), P),
      cmp('B20', 'A game\'s journal or menu screen.', ours('b20-quests'), ref(R('genshin-profile-menu-01'), 'a menu popup, landscape'), P),
      cmp('B20', 'A game\'s map or menu screen.', ours('b20-map'), ref(R('genshin-menu-paimon-01'), 'a menu grid, landscape'), P),
      cmp('B20', 'A game\'s pause or settings screen.', ours('b20-pause'), ref(R('genshin-menu-paimon-01'), 'a menu grid, landscape'), P),
      cmp('B21', 'An open ride with the game\'s readouts, on a phone\'s frame.', ours('b21-ride'), ref(R('wwm-hud-ride-grass-01'), 'a phone ride HUD on grass, landscape'), P),
      { kind: 'identical', bar: 'B12', caption: 'Two stills of the game\'s phone screen in the saddle.', frame: P, sides: [ours('b12-arc-ride'), { ...ours('b12-arc-ride'), same: 0, note: 'ours: the same still, under another name' }] },
      { kind: 'planted', bar: 'B12', caption: 'Two stills of the game\'s phone screen in the saddle.', frame: P, sides: [ours('b12-arc-ride'), ours('b12-arc-ride', 'getdown')] },
    ],
    own: {
      caption: 'Do this by hand at 402 by 874 with real input: ride, look back, draw the bow, get down, guard, mend, whistle the horse and swing back up, and open each screen. Say what you tried, where you hunted for a button, what you understood and what you wanted to do again.',
      html: `<p>${RUN}</p>${RIDE.replace('<b>Or play it yourself</b>', '<b>Play it yourself</b>')}<p>Where the buttons are: take a <code>shot</code> first and read it. Some places: the camp (<code>--at 30,120,3.4</code>), the barrow's door (<code>--at 106,80,3.5</code>), the corral (<code>--at 70,120,3.14</code>).</p>`,
    },
  },
};

// ---------------------------------------------------------------- manifests
function manifests() {
  for (const [theme, p] of Object.entries(PAGES)) {
    const m = { review: '0.9-' + theme, title: p.title, seed: p.seed, frame: { width: 960, height: 540, fps: 24, secs: 8 }, intro: p.intro, pairs: p.pairs, own: p.own };
    const f = join(ROOT, `tools/compare/reviews/0.9-${theme}.json`);
    writeFileSync(f, JSON.stringify(m, null, 1) + '\n');
    console.log(`manifest: ${f.slice(ROOT.length + 1)}, ${p.pairs.length} pairs (${p.pairs.filter((x) => x.kind === 'comparison').length} comparisons)`);
  }
}

// ---------------------------------------------------------------- shooting
const ff = (a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a]);
/** the committed copy: small, 24 fps, at most 8 s */
function small(src, dst) {
  mkdirSync(dirname(dst), { recursive: true });
  if (/\.jpg$/.test(src)) ff(['-i', src, '-q:v', '4', dst]);
  else ff(['-i', src, '-t', '8', '-r', '24', '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-pix_fmt', 'yuv420p', '-an', '-movflags', '+faststart', dst]);
}
async function shoot() {
  const only = (opt('only') || '').split(',').filter(Boolean);
  const pg = opt('page');
  const dist = controlDist();
  const session = 'nalati-media-9';
  const logs = {};
  for (const s of SHOTS) {
    const part = s.part && only.includes(s.part);
    if (only.length && !only.includes(s.id) && !part) continue;
    if (pg && s.page !== pg) continue;
    const dir = join(ROOT, `tools/compare/out/0.9-${s.page}`);
    const caps = join(ROOT, `docs/look/gates/0.9-${s.page}/captures`);
    const ext = s.still || s.part ? '.jpg' : '.mp4';
    const base = { dist, scene: s.scene === 'compare/walk' ? undefined : s.scene, view: s.view || 'd', hud: !!s.hud, walk: s.opts, secs: s.secs || 8, size: s.size, session, log: (l) => console.log('  ' + l) };
    console.log(`${s.id}: ${s.what}`);
    const t0 = Date.now();
    if (s.plant) {
      const { ok, report } = await plant({ ...base, out: join(dir, s.id), fault: s.plant, still: !!s.still });
      if (!ok) throw new Error(`${s.id}: the planted ${s.plant} left no mark`);
      small(join(dir, s.id, 'clean' + ext), join(caps, `${s.id}-clean${ext}`));
      small(join(dir, s.id, s.plant + ext), join(caps, `${s.id}-${s.plant}${ext}`));
      copyFileSync(join(dir, s.id, `diff-${s.plant}.png`), join(caps, `${s.id}-diff-${s.plant}.png`));
      logs[s.id] = { ...s, planted: report.planted, diff: { framesDiffering: report.diff.framesDiffering, frames: report.diff.frames, pixelsPerFrame: report.diff.pixelsPerFrame, core: report.diff.core } };
    } else {
      const r = await capture({ ...base, out: join(dir, s.id + ext) });
      if (!s.part) small(join(dir, s.id + ext), join(caps, s.id + ext));
      logs[s.id] = { ...s, first: r.first, last: r.last };
    }
    logs[s.id].secsTaken = Math.round((Date.now() - t0) / 1000);
    // the faces: one tile of thirteen, 5 by 3, in the list's order
    if (s.part === 'b4-faces' && s.id === 'b4-face-' + PEOPLE[PEOPLE.length - 1]) {
      const ins = PEOPLE.flatMap((p) => ['-i', join(dir, `b4-face-${p}.jpg`)]);
      const lay = PEOPLE.map((_, i) => `${(i % 5) * 384}_${Math.floor(i / 5) * 360}`).join('|');
      ff([...ins, '-filter_complex', `xstack=inputs=${PEOPLE.length}:layout=${lay}:fill=black`, '-q:v', '3', join(dir, 'b4-faces.jpg')]);
      small(join(dir, 'b4-faces.jpg'), join(caps, 'b4-faces.jpg'));
    }
    // what each capture is, beside the committed copies
    const lf = join(caps, 'shots.json');
    const old = existsSync(lf) ? JSON.parse(readFileSync(lf, 'utf8')) : {};
    old[s.id] = logs[s.id];
    mkdirSync(caps, { recursive: true });
    writeFileSync(lf, JSON.stringify(old, null, 1) + '\n');
  }
}

/** the bar-by-bar list for docs/look/gates/0.9-PLAN.md: a row a pair, then the bars V1 lacks */
function planRows() {
  const code = { 'horse-rider': 'HR', 'people-beasts': 'PB', 'ground-light': 'GL', 'hands-screens': 'HS' };
  const pad = (s, n) => String(s).padEnd(n);
  const rows = ['| Bar | Pg | Ours                 | Reference (p: its phone crop)           |', '|-----|----|----------------------|-----------------------------------------|'];
  const all = [];
  for (const [theme, p] of Object.entries(PAGES)) for (const x of p.pairs) if (x.kind === 'comparison') all.push([theme, x]);
  all.sort((a, b) => Number(a[1].bar.slice(1)) - Number(b[1].bar.slice(1)));
  for (const [theme, x] of all) {
    const o = x.sides.find((s) => !s.ref), r = x.sides.find((s) => s.ref);
    const id = o.src.startsWith('docs/look/corner/') ? 'corner ' + o.src.split('/').pop().replace('.jpg', '') : o.copy.split('/').pop().replace(/\.(mp4|jpg)$/, '').replace(/-clean$/, '');
    const rn = r.src.split('/').pop().replace(/\.(mp4|jpg)$/, '').replace(/-phone$/, ' p');
    rows.push(`| ${pad(x.bar, 3)} | ${code[theme]} | ${pad(id, 20)} | ${pad(rn, 39)} |`);
  }
  for (const [bar, why] of Object.entries(NONE)) if (why) rows.push(`| ${pad(bar, 3)} | -- | ${pad('V1 has none', 20)} | ${pad('(see below)', 39)} |`);
  return rows.join('\n');
}

if (flag('plan')) console.log(planRows());
if (flag('manifests')) manifests();
if (flag('shoot')) {
  try { await shoot(); } catch (e) { console.log('shoot: FAIL ' + String(e?.message || e).split('\n')[0]); process.exit(1); }
}
if (!flag('manifests') && !flag('shoot') && !flag('plan')) { console.error('usage: shoot-0.9.mjs --shoot [--only <ids>] [--page <theme>] | --manifests'); process.exit(2); }
export { SHOTS, PAGES, NONE, PARTS };
