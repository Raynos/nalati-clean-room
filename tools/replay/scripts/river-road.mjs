// A ride up the River Road on horseback (order 1.5's ride): from the south
// gate, where the road comes into the valley, north over the Künes bridge,
// past the camp to the Crossroads Cairn, at a canter, as a phone player with
// a keyboard rides it: W held to go, a thumb on the right of the screen to
// follow the road's bends. It stops short of the cairn and sits a few seconds.
//
// A fresh save has no horse, so the setup (run once in the page before the
// first frame, tools/replay/page.js) gets him the honest way, through the
// game's own logic.debugStep() as the feel machines do (on through the
// naming step, so no panel asks for his name), names him, drops the
// talk it queued, and puts the rider up on him at the gate facing north.
// Everything after that is device input.
const actions = [];
const key = (f, k, down) => actions.push({ f, key: k, down });
/** a slow touch drag on the right half of the screen: dx pixels over n frames */
const drag = (f, dx, n = 12, x = 300, y = 330) => {
  actions.push({ f, touch: 'start', x, y });
  for (let i = 1; i <= n; i++) actions.push({ f: f + i, touch: 'move', x: x + Math.round((dx * i) / n), y });
  actions.push({ f: f + n + 2, touch: 'end' });
};

key(30, 'KeyW', true);
// the road's bends: a touch east toward the bridge, back west past the
// Hunters Trail fork, then a touch east again for the cairn
for (const [f, dx] of DRAGS()) drag(f, dx);
key(1740, 'KeyW', false);

function DRAGS() {
  return [[60, 14], [420, -34], [1080, 20], [1380, 26]];
}

/** run in the page through window.__game, before the first frame */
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
}

export default { name: 'river-road', frames: 2100, actions, setup };
