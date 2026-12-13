// Order 2.5's fourth replay: the lent mare never above a canter. The corner's
// job is begun as its door fixture begins it (Game.startJob: Marat's mare is
// lent, the rider owns no horse), and she is turned up the road to the north.
// A phone rider then asks her for everything: the thumb to the stick's rim
// and held there, Shift (the burst, by a key) twice, and the burst's own
// place on the phone's HUD twice. tools/replay/line-gait.mjs reads her speed
// off every frame of the playback.
const actions = [];
const key = (f, k, down) => actions.push({ f, key: k, down });
const X0 = 96, Y0 = 704, R = 56;

actions.push({ f: 30, touch: 'start', x: X0, y: Y0 });
for (let i = 1; i <= 6; i++) actions.push({ f: 30 + i, touch: 'move', x: X0, y: Math.round(Y0 - (i / 6) * R) });
for (const f of [150, 240]) { key(f, 'ShiftLeft', true); key(f + 4, 'ShiftLeft', false); }

/** run in the page through window.__game, before the first frame (the first frame waits for it) */
async function setup() {
  const g = window.__game;
  await g.startJob('corner', { seed: 2 });
  const p = g.player;
  const s = g.steed;
  const yaw = Math.PI; // up the road, north (-z)
  s.yaw = yaw;
  p.yaw = yaw;
  g.rig.yaw = yaw + Math.PI;
}

export default { name: 'mare', frames: 480, actions, setup };
