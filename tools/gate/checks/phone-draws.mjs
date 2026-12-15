// The phone's draw budget (V2-BUILD section 6, "The size of the run"): under
// 200 draw calls and under 1.5 M triangles a frame on the phone tier, at the
// valley's busiest places. One page on the phone (402 x 874 at 2, touch, an
// iPhone's user agent, ?tier=phone), the story stepped forward through the
// game's own debugStep (PROBE.toStep), the rider put down at each place by the
// riding host and the engine's own counts read (renderer.info over the whole
// frame, the shadow pass and the scene: engine.drawCalls and .triangles) every
// fourth frame for some 200 frames after 3 s to settle, on the page's own
// clock (not ?media: the media kit's still world draws less than the game),
// at 60 frames a second as a phone draws:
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
//   ledge     Lotus Ledge at 13h, the rider below its east end facing the
//             Snow Crag
//   mound     (read after the feast) the Forty's mound (84, 62) at 18h30,
//             the rider at its foot as a hoard's gold goes back into it
//             (8.5), read for the whole moment (400 frames)
//
// Every place is read as the player sees it: the rider on his horse (on foot
// with his horse beside him on the move down's road), the game's own lens
// behind him, and both in the lens; each read says in how many frames they
// were. It fails when any frame read at any place is at 200 draws or more, or
// at 1.5 M triangles or more, or when a place was read with the rider and his
// horse out of the lens in half its frames or more, and names the place. The figures are in
// tools/gate/out/phone-draws.log. The load lane's own tool reads the same counts
// once a second with the processor slowed four times and gives the same draws.
import { openGame, sessionName } from '../probes/page.mjs';

export const name = 'phone-draws';
export const timeout = 360;
// it counts draws and triangles, which do not hang on the machine's speed (the processor slowed four times gives the
// same draws, above), so it runs beside another browser check
export const pair = true;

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
  // the Forty's mound (84, 62) at 18h30 as the gold goes back into it (8.5): the rider on his horse at its foot facing
  // it, the game's own lens behind him, and the hoard put back as he stands there, so the frames read cover the whole
  // moment (6 s): the opened turf, the gold, the breath through the grass, the rider of the Forty on his pale horse.
  // (Before the move down is staged: the staged move's string and herd at the high camp, 280 m off, cost the lens
  // looking north from here 28 draws and 116k triangles more, and the move down is not under way at the mound.)
  { id: 'mound', step: 'ch9_feast:1', at: [84, 74.5, Math.PI], hour: 18.5, forty: true },
  { id: 'climb', step: 'ch9_feast:1', move: 'climb' },
  { id: 'crossing', step: 'ch9_feast:1', move: 'crossing' },
  // Lotus Ledge at 13h: the rider on his horse below the ledge's east end facing the Snow Crag, the game's own lens
  // behind him (not at the crag's foot, where the climb's own camera takes the lens). The graphics lane's camera C1
  // (cams-crag.json: from (-196, 96, -136) at (-213, 96, -157), 55 degrees) was held here first; it stands 12 to 25 m
  // over the ground and the rider is never in it, and every place is read with the rider and his horse in the lens.
  { id: 'ledge', step: 'ch9_feast:1', at: [-196, -134, Math.atan2(-17, -21)], hour: 13 },
];

const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];

/** obs: { spots: [{ id, draws: [n...], tris: [n...], seen: frames read with the rider and his horse in the lens, why? }] } */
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
    // (what the player sees has him in it: a place read with the rider and his horse out of the lens is not read)
    if (!(s.seen >= s.draws.length / 2)) bad.push(`${s.id} read with the rider and his horse in the lens in ${s.seen ?? 0} of ${s.draws.length} frames`);
  }
  return bad.length
    ? { ok: false, line: `the phone is over its budget (${DRAWS} draws, ${TRIS / 1e6} M triangles): ${bad.join('; ')}. Draws median/most and triangles most: ${say.join('; ')}` }
    : { ok: true, line: `the phone is under ${DRAWS} draws and ${TRIS / 1e6} M triangles at ${spots.length} places (draws median/most, triangles most): ${say.join('; ')}` };
}

const fake = (d, t = 1.2e6) => Array.from({ length: 70 }, (_, i) => ({ d: d - (i % 9), t: t - (i % 5) * 1e4 }));
const spot = (id, d, t) => { const f = fake(d, t); return { id, draws: f.map((x) => x.d), tris: f.map((x) => x.t), seen: f.length }; };
export const selfTest = [
  { what: 'every place under', ok: true, obs: { spots: SPOTS.map((s) => spot(s.id, 190)) } },
  { what: 'the camp at 208 draws', ok: false, obs: { spots: SPOTS.map((s) => spot(s.id, s.id === 'camp' ? 208 : 190)) } },
  { what: 'the drive at 1.53 M triangles', ok: false, obs: { spots: SPOTS.map((s) => spot(s.id, 190, s.id === 'drive' ? 1.53e6 : 1.2e6)) } },
  { what: 'the mound read without the rider in the lens', ok: false, obs: { spots: SPOTS.map((s) => (s.id === 'mound' ? { ...spot(s.id, 150), seen: 0 } : spot(s.id, 190))) } },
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
  // (the settles are 1 s and 3 s, as when the page was held to 30 frames a second: read at 1.5 s, the mound's
  // place had not yet put away what it draws at once, 202 draws, and 194 at 3 s)
  await PROBE.frames(60);
  const S = ${JSON.stringify(s)};
  const mares = () => { const m = G.mares.mares.filter((q) => q.state === 'driven'); let x = 0, z = 0; for (const q of m) { x += q.x; z += q.z; } return m.length ? { x: x / m.length, z: z / m.length } : { x: 112, z: 56 }; };
  const put = () => { if (S.drive) { const c = mares(); G.riding.host.placeRider(c.x - 18, c.z - 4, Math.atan2(18, 4)); } else G.riding.host.placeRider(S.at[0], S.at[1], S.at[2]); };
  if (S.move) await (${MOVE_DOWN})(S.move);
  else put();
  if (S.hour != null) G.world.sky.hour = S.hour;
  // a held lens: the game's cinematic hold (camera.ts), put back at each of the rig's updates
  const R = G.rig, u0 = R.update;
  if (S.cine) {
    const gy = (a) => (S.cine.ground ? G.world.ground(a[0], a[2]) : 0);
    const v = (a) => G.engine.camera.position.clone().set(a[0], a[1] + gy(a), a[2]);
    const hold = { pos: v(S.cine.pos), look: v(S.cine.at), fov: S.cine.fov, blend: 1 };
    R.update = function (...a) { R.cine = hold; R.cineW = 1; return u0.apply(R, a); };
  }
  await PROBE.frames(180);
  // the Forty's gold put back where the rider stands (every hoard read as found, none yet returned: as the look
  // lane's stage.forty), and the counts read from that moment
  if (S.forty) {
    const L = G.logic, E = G.endgame, V = E.fortyView, p = G.player.pos, hf = L.hasFlag.bind(L);
    L.pickedUp = () => true;
    L.hasFlag = (f) => (String(f).startsWith('forty:') ? false : hf(f));
    if (V && !V.made) { V.make(); for (let i = 0; i < 40 && !V.figure; i++) await PROBE.frames(6); }
    E.mounted = !!G.player.mounted;
    E.lastAt = { x: p.x, z: p.z };
    if (!E.forty.press({ x: p.x, z: p.z })) throw new Error('no hoard goes back into the mound at ' + S.at);
  }
  // the rider and his horse drawn in the lens (the player sees them: every place is read with them shown)
  const cam = G.engine.camera, P0 = cam.position.clone();
  const inLens = (x, y, z) => { const q = P0.clone().set(x, y, z).project(cam); return Math.abs(q.x) <= 1 && Math.abs(q.y) <= 1 && q.z < 1; };
  const shown = () => {
    const pl = G.player, st = G.steed;
    if (!pl.human.root.visible || !st.visible || !st.body.root.visible) return false;
    return inLens(pl.pos.x, pl.pos.y + 1, pl.pos.z) || inLens(st.x, st.y + 1.2, st.z);
  };
  out.seen = 0;
  out.mounted = 0;
  const n = S.drive ? 150 : S.forty ? 100 : 50;
  for (let i = 0; i < n; i++) {
    if (S.drive && i % 30 === 0) put();
    await PROBE.frames(4);
    out.draws.push(G.engine.drawCalls);
    out.tris.push(G.engine.triangles);
    if (shown()) out.seen++;
    if (G.player.mounted) out.mounted++;
  }
  if (S.cine) { R.update = u0; R.cine = null; }
  return out;
})()`;

export async function run(ctx) {
  const url = await ctx.serve();
  const obs = { spots: [] };
  // at 60 frames a second, as a phone draws (agent-browser holds a page to 30 unless asked): the frames counted
  // are the same, and the moments they cover are the ones written above (the mound's 400 frames, 6 s)
  const page = await openGame(url, { session: sessionName('phone-draws'), view: [402, 874, 2], phone: true, media: false, query: 'fresh&tier=phone', fps: 60 });
  try {
    const tier = await page.P.eval('__game.engine.quality.tier');
    if (tier !== 'phone') return { ok: false, line: `?tier=phone runs the ${tier} tier` };
    const cap = await page.P.eval('window.__agentFpsCap || 0');
    ctx.log?.(`the page is drawn at up to ${cap || 'any number of'} frames a second`);
    let at = '';
    for (const s of SPOTS) {
      try {
        if (s.step !== at) { await page.ev(`PROBE.toStep(${JSON.stringify(s.step)})`); at = s.step; }
        const r = await page.ev(READ(s), 120000);
        obs.spots.push({ id: s.id, ...r });
        ctx.log?.(`${s.id} (${s.step}): draws median ${med(r.draws)} most ${Math.max(...r.draws)}; triangles median ${(med(r.tris) / 1e6).toFixed(2)} M most ${(Math.max(...r.tris) / 1e6).toFixed(2)} M; the rider and his horse in the lens in ${r.seen} of ${r.draws.length} frames read, mounted in ${r.mounted}`);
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
