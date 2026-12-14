// The first ride (order 1.7; the opening as orders 4.2 and 4.3 made it): a
// minute from a fresh save, played as a phone player with a keyboard would:
// keys to walk, talk and whistle, a thumb on the right of the screen to turn.
// He wakes on the south bank beside Marat, who sits with a hurt ewe; walks to
// him and hears him out (he lends his old mare); swings up onto her with the
// whistle key; and rides west for the flock grazing above the ford, where the
// drive begins. Frames are the fixed 60 Hz clock's; the recorder puts each
// action in as the page reaches its frame and writes down the frame it really
// landed on.
const actions = [];
const key = (f, k, down) => actions.push({ f, key: k, down });
const tap = (f, k) => { key(f, k, true); key(f + 6, k, false); };
/** a slow touch drag on the right half of the screen: dx pixels over n frames */
const drag = (f, dx, n = 12, x = 300, y = 330) => {
  actions.push({ f, touch: 'start', x, y });
  for (let i = 1; i <= n; i++) actions.push({ f: f + i, touch: 'move', x: x + Math.round((dx * i) / n), y });
  actions.push({ f: f + n + 2, touch: 'end' });
};

// turn south-east to Marat where he sits, and walk the few steps to him
drag(30, 130, 16);
key(60, 'KeyW', true);
key(112, 'KeyW', false);
// talk, and hear him out: the ewe, the mare, the way to the corral
for (let f = 180; f <= 1080; f += 150) tap(f, 'KeyE');
// his last line ends on a choice: a thumb taps Farewell (the low button)
actions.push({ f: 1200, touch: 'start', x: 201, y: 838 });
actions.push({ f: 1206, touch: 'end' });
// the mare stands at his side: the whistle key beside her swings him up
tap(1260, 'KeyR');
tap(1380, 'KeyR');
// turn west along the bank to come behind the flock, at her trot (she will not gallop)
drag(1500, -370, 30, 390);
key(1560, 'KeyW', true);
key(1740, 'KeyW', false);
// then north behind them, toward the ford, and on at a walk
drag(1800, 240, 20, 120);
key(1860, 'KeyW', true);
key(3400, 'KeyW', false);

export default { name: 'first-minute', frames: 3600, actions };
