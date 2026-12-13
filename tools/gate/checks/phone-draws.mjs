// The phone's draw budget (V2-BUILD section 6, "The size of the run"): under
// 200 draw calls and under 1.5 M triangles a frame on the phone tier, at the
// valley's busiest places. One page on the phone (402 x 874 at 2, touch, an
// iPhone's user agent, ?tier=phone), the story stepped forward through the
// game's own debugStep (PROBE.toStep), the rider put down at each place by the
// riding host and the engine's own counts read (renderer.info over the whole
// frame, the shadow pass and the scene: engine.drawCalls and .triangles) every
// fourth frame for some 200 frames after 90 to settle, on the page's own
// clock (not ?media: the media kit's still world draws less than the game):
//
//   camp      the river camp, chapter 7 (36, 122)
//   96,50     the camera at (96, 50) above the meadow, chapter 7
//   ford      the ford (-18, 196), chapter 7
//   rim, lake the Rim of the Sky and Mirror Tarn's shore, looking north
//   drive     the stolen mares' drive, chapter 7's third step, the rider 18 m
//             behind the driven mares and following them for 600 frames
//   move up   the move up (6.6) through the river camp: the flock, the pack
//             string, the two riders leaving, mq_stones' sixth step
//   feast     the feast at the high camp's ring (7.1), chapter 9's second step:
//             the set, the forty plain guests and the named in built bodies
//   climb     the move down (7.5) by the bridge, begun by Game.startJob('move')
//             and put along its route (the job's own save and load): the
//             string 20 m past the brink of the Coiling Dragon Climb, the herd
//             behind it, the rider beside the lead beast (the job's place())
//   crossing  the same, the string's lead 10 m past the bridge's middle
//   ledge     Lotus Ledge at 13h, the lens held on the Snow Crag (the graphics
//             lane's camera C1, from the ledge's east end)
//
// It fails when any frame read at any place is at 200 draws or more, or at
// 1.5 M triangles or more, and names the place. The figures are in
// tools/gate/out/phone-draws.log. The load lane's own tool reads the same counts
// once a second with the processor slowed four times and gives the same draws.
import { openGame, sessionName } from '../probes/page.mjs';

export const name = 'phone-draws';
export const timeout = 360;

const DRAWS = 200;
const TRIS = 1.5e6;

/** in story order: the page steps forward only */
export const SPOTS = [
  { id: 'camp', step: 'ch7_mares:0', at: [36, 122, Math.PI] },
  { id: '96,50', step: 'ch7_mares:0', at: [96, 50, Math.atan2(18, 4)] },
  { id: 'ford', step: 'ch7_mares:0', at: [-18, 196, Math.PI] },
  // the zone's two cameras with the most flora in view (docs/look/cameras/zone.json 04-rim, 08-lake-shore), north
  { id: 'rim', step: 'ch7_mares:0', at: [112, -84, Math.PI] },
  { id: 'lake', step: 'ch7_mares:0', at: [126, -181, Math.PI] },
  { id: 'drive', step: 'ch7_mares:2', drive: true },
  { id: 'move up', step: 'mq_stones:5', at: [36, 122, Math.PI] },
  // (12 m short of the ring, src/play/feast.ts FEAST.ring, looking at it)
  { id: 'feast', step: 'ch9_feast:1', at: [184, -181, Math.PI] },
  { id: 'climb', step: 'ch9_feast:1', move: 'climb' },
  { id: 'crossing', step: 'ch9_feast:1', move: 'crossing' },
  // Lotus Ledge at 13h, the lens held on the Snow Crag from the ledge's east end, as the graphics lane's camera C1
  // (cams-crag.json: from (-196, 96, -136) at (-213, 96, -157), 55 degrees), the rider below it facing the crag
  // (not at its foot, where the climb's own camera takes the lens)
  { id: 'ledge', step: 'ch9_feast:1', at: [-196, -134, Math.atan2(-17, -21)], hour: 13, cine: { pos: [-196, 96, -136], at: [-213, 96, -157], fov: 55 } },
];

const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];

/** obs: { spots: [{ id, draws: [n...], tris: [n...], why? }] } */
export function judge(obs) {
  const spots = obs.spots || [];
  if (spots.length < SPOTS.length) return { ok: false, line: `only ${spots.length} of ${SPOTS.length} places read${obs.why ? ': ' + obs.why : ''}` };
  const bad = [];
  const say = [];
  for (const s of spots) {
    if (!s.draws || !s.draws.length) { bad.push(`${s.id} not read${s.why ? ' (' + s.why + ')' : ''}`); continue; }
    const dMax = Math.max(...s.draws), tMax = Math.max(...s.tris);
    say.push(`${s.id} ${med(s.draws)}/${dMax}, ${(tMax / 1e6).toFixed(2)} M`);
    if (dMax >= DRAWS) bad.push(`${s.id} at ${dMax} draws`);
    if (tMax >= TRIS) bad.push(`${s.id} at ${(tMax / 1e6).toFixed(2)} M triangles`);
  }
  return bad.length
    ? { ok: false, line: `the phone is over its budget (${DRAWS} draws, ${TRIS / 1e6} M triangles): ${bad.join('; ')}. Draws median/most and triangles most: ${say.join('; ')}` }
    : { ok: true, line: `the phone is under ${DRAWS} draws and ${TRIS / 1e6} M triangles at ${spots.length} places (draws median/most, triangles most): ${say.join('; ')}` };
}

const fake = (d, t = 1.2e6) => Array.from({ length: 70 }, (_, i) => ({ d: d - (i % 9), t: t - (i % 5) * 1e4 }));
const spot = (id, d, t) => { const f = fake(d, t); return { id, draws: f.map((x) => x.d), tris: f.map((x) => x.t) }; };
export const selfTest = [
  { what: 'every place under', ok: true, obs: { spots: SPOTS.map((s) => spot(s.id, 190)) } },
  { what: 'the camp at 208 draws', ok: false, obs: { spots: SPOTS.map((s) => spot(s.id, s.id === 'camp' ? 208 : 190)) } },
  { what: 'the drive at 1.53 M triangles', ok: false, obs: { spots: SPOTS.map((s) => spot(s.id, 190, s.id === 'drive' ? 1.53e6 : 1.2e6)) } },
  { what: 'a place not reached', ok: false, obs: { spots: SPOTS.slice(0, 4).map((s) => spot(s.id, 190)), why: 'the main quest reached none' } },
];

/**
 * The move down put along its route: the string's lead at s, its loads roped behind it a gap apart, the herd in
 * pairs behind the string; then the job's own load() and place().
 */
const MOVE_DOWN = `async (where) => {
  const G = __game;
  const m = await G.startJob('move', { via: 'bridge' });
  const J = m.job, R = J.route;
  const s = where === 'climb' ? (R.brink[0] + R.brink[1]) / 2 + 20 : (R.river[0] + R.river[1]) / 2 + 10;
  const sv = J.save();
  sv.phase = 'road';
  sv.lead = s;
  let i = 0;
  for (const id of Object.keys(sv.loads)) { const k = sv.loads[id]; k.roped = true; k.s = s - 4.5 * i++; }
  const tail = s - 4.5 * i;
  let j = 0;
  for (const id of Object.keys(sv.herd)) {
    const at = R.at(tail - 6 - (j >> 1) * 2.2), side = (j % 2 ? 1 : -1) * (0.8 + (j % 3));
    Object.assign(sv.herd[id], { x: at.x - at.dz * side, z: at.z + at.dx * side, yaw: Math.atan2(at.dx, at.dz) });
    j++;
  }
  J.load(sv);
  m.place();
}`;

/** the page's side: settle, then the counts every fourth frame; the drive follows the mares */
const READ = (s) => `(async () => {
  const G = __game, out = { draws: [], tris: [] };
  await PROBE.start();
  await PROBE.frames(30);
  const S = ${JSON.stringify(s)};
  const mares = () => { const m = G.mares.mares.filter((q) => q.state === 'driven'); let x = 0, z = 0; for (const q of m) { x += q.x; z += q.z; } return m.length ? { x: x / m.length, z: z / m.length } : { x: 112, z: 56 }; };
  const put = () => { if (S.drive) { const c = mares(); G.riding.host.placeRider(c.x - 18, c.z - 4, Math.atan2(18, 4)); } else G.riding.host.placeRider(S.at[0], S.at[1], S.at[2]); };
  if (S.move) await (${MOVE_DOWN})(S.move);
  else put();
  if (S.hour != null) G.world.sky.hour = S.hour;
  // a held lens: the game's cinematic hold (camera.ts), put back at each of the rig's updates
  const R = G.rig, u0 = R.update;
  if (S.cine) {
    const v = (a) => G.engine.camera.position.clone().set(a[0], a[1], a[2]);
    const hold = { pos: v(S.cine.pos), look: v(S.cine.at), fov: S.cine.fov, blend: 1 };
    R.update = function (...a) { R.cine = hold; R.cineW = 1; return u0.apply(R, a); };
  }
  await PROBE.frames(90);
  const n = S.drive ? 150 : 50;
  for (let i = 0; i < n; i++) {
    if (S.drive && i % 30 === 0) put();
    await PROBE.frames(4);
    out.draws.push(G.engine.drawCalls);
    out.tris.push(G.engine.triangles);
  }
  if (S.cine) { R.update = u0; R.cine = null; }
  return out;
})()`;

export async function run(ctx) {
  const url = await ctx.serve();
  const obs = { spots: [] };
  const page = await openGame(url, { session: sessionName('phone-draws'), view: [402, 874, 2], phone: true, media: false, query: 'fresh&tier=phone' });
  try {
    const tier = await page.P.eval('__game.engine.quality.tier');
    if (tier !== 'phone') return { ok: false, line: `?tier=phone runs the ${tier} tier` };
    let at = '';
    for (const s of SPOTS) {
      try {
        if (s.step !== at) { await page.ev(`PROBE.toStep(${JSON.stringify(s.step)})`); at = s.step; }
        const r = await page.ev(READ(s), 120000);
        obs.spots.push({ id: s.id, ...r });
        ctx.log?.(`${s.id} (${s.step}): draws median ${med(r.draws)} most ${Math.max(...r.draws)}; triangles median ${(med(r.tris) / 1e6).toFixed(2)} M most ${(Math.max(...r.tris) / 1e6).toFixed(2)} M`);
      } catch (e) {
        obs.why = String(e.message || e).slice(0, 160);
        ctx.log?.(`${s.id}: ${obs.why}`);
        break;
      }
    }
    if (page.errors.length) ctx.log?.(`page errors: ${page.errors.slice(0, 3).join(' | ')}`);
  } finally {
    await page.close();
  }
  return judge(obs);
}
