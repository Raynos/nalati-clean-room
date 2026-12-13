// Order 2.5's second replay: a burst that spends his wind. By keys, on the
// lane the feel machines ride (120 m due east from (100, 0)): W is a canter;
// Shift under the gallop asks for the gallop, which costs nothing; at the
// gallop the burst's place on the phone's HUD is touched, and that is the
// burst. tools/replay/line-gait.mjs reads the speed and
// the wind off every frame of the playback.
const actions = [];
const key = (f, k, down) => actions.push({ f, key: k, down });
const tap = (f, k) => { key(f, k, true); key(f + 4, k, false); };

key(30, 'KeyW', true);
tap(90, 'ShiftLeft'); // the gallop: free
// at the gallop: the burst, by its own place on the phone's HUD (the Brass screen's, in portrait: the arc's top
// key in the saddle, 48 px, its middle 51 from the right edge and 202 from the foot of 402 by 874; V1's place,
// (188, 810), is now the arc's foot)
actions.push({ f: 270, touch: 'start', x: 351, y: 672 });
actions.push({ f: 275, touch: 'end' });
key(470, 'KeyW', false);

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
  const x = 100;
  const z = 0;
  const yaw = Math.PI / 2; // facing east (+x)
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

export default { name: 'burst', frames: 600, actions, setup };
