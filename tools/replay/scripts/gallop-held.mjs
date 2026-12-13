// Order 2.5's first replay: a gallop kept for thirty seconds while steering,
// with his wind unchanged. A phone rider on the widest open ground in the
// valley (36 m round (44, 0)): the left thumb goes to the stick's rim, which
// asks for the gallop, then relaxes to a little over half the stick and
// steers him round the meadow, now wider and now tighter, for thirty-six
// seconds. Nothing else is touched. tools/replay/line-gait.mjs reads the
// speed and the wind off every frame of the playback.
//
// The setup gets him the horse the honest way (logic.debugStep() on through
// the naming step), clears the meadow of enemies, and puts the rider up on
// him facing north. Everything after that is device input.
const actions = [];
/** the stick's rest on the phone's HUD (src/ui/hud.ts): the thumb comes down here */
const X0 = 96, Y0 = 704, R = 56;
const rad = (deg) => (deg * Math.PI) / 180;
const at = (f, tilt, deg, type = 'move') => actions.push({ f, touch: type, x: Math.round(X0 + Math.sin(rad(deg)) * tilt * R), y: Math.round(Y0 - Math.cos(rad(deg)) * tilt * R) });

at(30, 0, 0, 'start');
// to the rim, straight up, over six frames: the gallop is asked for
for (let i = 1; i <= 6; i++) at(30 + i, i / 6, 0);
// the thumb relaxes to 0.55 of the stick and leans right: he comes round the meadow. The lean changes every
// three seconds, so the circle is now wider and now tighter
const LEANS = [38, 50, 34, 46, 36, 52, 34, 48, 38, 50, 36, 46];
let f = 75;
let was = 0;
for (const deg of LEANS) {
  for (let i = 1; i <= 8; i++) at(f + i, 0.55, deg * (i / 8) + was * (1 - i / 8));
  was = deg;
  f += 180;
}
actions.push({ f: 2250, touch: 'end' });

/** run in the page through window.__game, before the first frame */
function setup() {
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
  g.combat.enc.clear();
  // and none is brought back: a blow in passing is no part of this ride
  g.combat.enc.scan = () => {};
  const x = 34;
  const z = -3;
  const yaw = Math.PI; // facing north (-z)
  const p = g.player;
  const s = g.steed;
  if (p.mounted) p.dismount();
  const y = g.world.ground(x, z);
  p.teleport(x, y + 0.1, z, yaw);
  p.yaw = yaw;
  p.vel.set(0, 0, 0);
  g.rig.yaw = yaw + Math.PI;
  s.x = x;
  s.z = z;
  s.y = y;
  s.yaw = yaw;
  s.speed = 0;
  s.visible = true;
  p.mount();
}

export default { name: 'gallop-held', frames: 2340, actions, setup };
