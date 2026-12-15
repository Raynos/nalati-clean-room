// A ride up the River Road on horseback (order 1.5's ride): from the south
// gate, where the road comes into the valley, north over the Künes bridge,
// past the camp to the Crossroads Cairn, at a canter, as a player with a
// keyboard rides it: W held to go, A and D to follow the road's bends (chosen
// while recording from where he is: setup below). It stops short of the
// cairn and sits a few seconds.
//
// A fresh save has no horse, so the setup (run once in the page before the
// first frame, tools/replay/page.js) gets him the honest way, through the
// game's own logic.debugStep() as the feel machines do (on through the
// naming step, so no panel asks for his name), names him, drops the
// talk it queued, and puts the rider up on him at the gate facing north.
// Everything after that is device input.
const actions = [];
const key = (f, k, down) => actions.push({ f, key: k, down });

key(30, 'KeyW', true);
key(1740, 'KeyW', false);

/**
 * run in the page through window.__game, before the first frame. Recording, it also steers: each frame it holds
 * A or D toward the next point of the old ride's line (the committed ride of 2026-12-14, one point a second: the
 * bridge's south end, over the deck, past the sheep and the hoard to the cairn), as a rider who watches the road
 * does, and the recorder writes those keys down like any other. Played back, the steering is off (mode 'play'):
 * the ride is the recorded keys alone. (V2-FINISH 6: the blind list of keys and drags it was rode off the bridge
 * once the horse kept his pace along what he met.)
 */
function setup() {
  const g = window.__game;
  const L = g.logic;
  // through the naming step too, or the game asks for his name on its first frame
  for (let i = 0; i < 200 && L.questState('mq_horse') !== 'done'; i++) L.debugStep();
  if (!L.hasFlag('unlock:horse')) throw new Error('the horse never unlocked');
  g.steed.name = 'Aqboz';
  L.setBlob('horse.name', 'Aqboz');
  const d = g.director;
  d.queue.length = 0;
  if (d.session || d.dialogue) d.close();
  d.queue.length = 0;
  g.menus.close();
  const x = 0;
  const z = 244;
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
  const opts = window.__REPLAY_OPTS || {};
  if (opts.mode !== 'record') return;
  const line = [[0.3, 237.4], [1.1, 228.8], [1.9, 220.2], [2.6, 211.7], [3.1, 203.3], [3.3, 194.9], [2.3, 186.5], [1.2, 178.0],
    [0.1, 169.4], [-1.0, 160.9], [-1.5, 153.3], [-2.7, 145.2], [-4.8, 137.3], [-5.9, 128.8], [-7.0, 120.3], [-8.0, 111.7],
    [-9.3, 103.5], [-9.8, 95.0], [-9.8, 86.4], [-9.8, 77.8], [-9.8, 69.2], [-9.8, 60.6], [-9.0, 52.1], [-7.6, 43.6],
    [-6.2, 35.1], [-4.8, 26.6], [-3.5, 18.2], [-2.1, 9.7], [-1.4, 5.9]];
  let k = 0;
  let held = '';
  const press = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code.slice(3).toLowerCase(), bubbles: true }));
  const steer = () => {
    if (!p.mounted) return requestAnimationFrame(steer);
    while (k < line.length - 1 && Math.hypot(line[k][0] - p.pos.x, line[k][1] - p.pos.z) < 6) k++;
    const [tx, tz] = line[k];
    const want = Math.atan2(tx - p.pos.x, tz - p.pos.z);
    let err = want - s.yaw;
    while (err > Math.PI) err -= 2 * Math.PI;
    while (err < -Math.PI) err += 2 * Math.PI;
    // (yaw grows turning left here: facing north, yaw pi; east, pi / 2)
    const next = err < -0.06 ? 'KeyD' : err > 0.06 ? 'KeyA' : '';
    if (next !== held) {
      if (held) press(held, false);
      if (next) press(next, true);
      held = next;
    }
    requestAnimationFrame(steer);
  };
  requestAnimationFrame(steer);
}

export default { name: 'river-road', frames: 2100, actions, setup };
