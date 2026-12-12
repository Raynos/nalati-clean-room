// The first ride (order 1.7): a minute from a fresh save, on foot (a fresh
// save has no horse yet), played as a phone player with a keyboard would:
// keys to walk, run, jump and talk, a thumb on the right of the screen to
// turn. Up the River Road to the camp, a word with Sarybai, then west at a
// run toward the tall grass. Frames are the fixed 60 Hz clock's; the recorder
// puts each action in as the page reaches its frame and writes down the frame
// it really landed on.
const actions = [];
const key = (f, k, down) => actions.push({ f, key: k, down });
const tap = (f, k) => { key(f, k, true); key(f + 6, k, false); };
/** a slow touch drag on the right half of the screen: dx pixels over n frames */
const drag = (f, dx, n = 12, x = 300, y = 330) => {
  actions.push({ f, touch: 'start', x, y });
  for (let i = 1; i <= n; i++) actions.push({ f: f + i, touch: 'move', x: x + Math.round((dx * i) / n), y });
  actions.push({ f: f + n + 2, touch: 'end' });
};

// up the road at a run, turned a little east toward the Elder's Yurt
drag(30, 47);
key(60, 'KeyW', true);
key(62, 'ShiftLeft', true);
// walk the last steps to Sarybai, then talk and hear him out
key(1440, 'ShiftLeft', false);
key(1540, 'KeyW', false);
for (let f = 1600; f <= 2500; f += 150) tap(f, 'KeyE');
// his last line ends on a choice: a thumb taps Farewell (the low button)
actions.push({ f: 2640, touch: 'start', x: 201, y: 838 });
actions.push({ f: 2646, touch: 'end' });
// turn west and run for the tall grass, jumping twice on the way
drag(2680, -120, 20, 340);
drag(2710, -120, 20, 340);
key(2750, 'KeyW', true);
key(2752, 'ShiftLeft', true);
tap(2950, 'Space');
drag(3050, 30, 10);
tap(3250, 'Space');
key(3500, 'ShiftLeft', false);
key(3560, 'KeyW', false);

export default { name: 'first-minute', frames: 3600, actions };
