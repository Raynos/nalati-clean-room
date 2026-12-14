// The replay's page side (order 1.7). Registered after the media kit's
// init.js (tools/media/init.js), with `window.__REPLAY_OPTS = {...}` in front:
//   mode   'record' | 'play'
//   ride   (play) the ride file's input: [{ f, type, ...fields }]
//   frames (play) how many frames the ride runs
//   fast   (play, default true) pump frames back to back (init.js's fast pump)
//   setup  (optional) the ride's setup: page source run once, through
//          window.__game, when the game is ready and before its first frame
//          (a ride on horseback unlocks and mounts the horse here). The ride
//          file keeps it, so playback starts from the same state. It may be
//          async: the first frame waits for it.
// Machines that ride along (tools/notice/page.js) push functions onto
// window.__replayStart; each is called with the game after the setup and
// before the first frame.
//
// It works from outside the game, so it runs on the control as on the build:
//   - The clock: init.js's fixed 60 Hz clock with virtualNow, and its zero put
//     at 0, so performance.now() is frame * 1000/60 from the first frame and
//     the game's first dt is one step, not the time the page took to load.
//   - The start: the frame pump is held until the game exists and its map is
//     painted (the world is built in full by then), so frame 1 is the game's
//     first frame in every run, however long the load took.
//   - No audio: AudioContext is hidden, so the game builds its silent engine.
//     The audio engine draws on the shared Math.random by the audio clock and
//     by when its worker hands back sounds, so with it on, two runs of the
//     same input draw different numbers and the world drifts.
//   - Recording: the input the game reads (keydown/keyup on the window,
//     pointer events, wheel, click), caught on the window in the capture
//     phase before anything can stop it, each with the frame it lands on.
//   - Playback: each frame, before the game's own frame runs, the input of
//     that frame is dispatched as DOM events to where the browser would send
//     it (a key to the focused element, a pointer to the element under it and
//     its moves to that same element while it is down), with the recorded
//     timeStamp, so a touch drag turns the camera by the same amount.
//   - The log: every event on the game's bus, the player's own hooks (steps,
//     jumps, landings, mounting, swings, shots, blows taken), each with its
//     frame; and once a second the player's position and the count of
//     Math.random draws so far.
(() => {
  const H = window.__media;
  if (!H || window.__replay) return;
  const O = Object.assign({ mode: 'record', ride: [], frames: 0, fast: true }, window.__REPLAY_OPTS || {});

  H.t0 = 0;
  H.frozen = true;
  try { window.AudioContext = undefined; } catch (e) { /* read-only */ }
  try { window.webkitAudioContext = undefined; } catch (e) { /* read-only */ }

  const rnd = Math.random;
  let draws = 0;
  Math.random = () => { draws++; return rnd(); };

  const R = (window.__replay = {
    mode: O.mode, started: false, done: false, frames: O.frames,
    input: [], events: [], track: [], errors: [],
    /** recording: end the ride on the frame now running */
    stop() { R.frames = H.frame; R.done = true; H.freeze(); },
    result() { return { frames: R.frames, input: R.input, events: R.events, track: R.track, errors: R.errors }; },
  });

  const num = (v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v);
  const ev = (e, d) => R.events.push(d === undefined ? { f: H.frame, e } : { f: H.frame, e, d });

  // ------------------------------------------------------------ the log

  /** a bus payload cut to what names it: ids and plain numbers, never functions or whole defs */
  function brief(p) {
    if (!p || typeof p !== 'object') return p;
    const out = {};
    for (const [k, v] of Object.entries(p)) {
      if (v === null || typeof v === 'string' || typeof v === 'boolean') out[k] = v;
      else if (typeof v === 'number') out[k] = num(v);
      else if (Array.isArray(v)) out[k] = v.length;
      else if (typeof v === 'object' && typeof v.id === 'string') out[k] = v.id;
      else if (k === 'progress' && typeof v === 'object') out[k] = JSON.stringify(v);
    }
    return out;
  }

  function hookGame(g) {
    const emit = g.bus.emit.bind(g.bus);
    g.bus.emit = (type, payload) => { ev(type, brief(payload)); return emit(type, payload); };
    const p = g.player;
    const wrap = (name, f) => {
      const was = p[name];
      p[name] = (...a) => { const [e, d] = f(...a); ev(e, d); return was ? was(...a) : undefined; };
    };
    wrap('onStep', (mounted) => ['step', { mounted }]);
    wrap('onJump', () => ['jump']);
    wrap('onLand', (speed) => ['land', { speed: num(speed) }]);
    wrap('onMount', (on) => ['mount', { on }]);
    wrap('onSwing', (cls, heavy) => ['swing', { cls, heavy }]);
    wrap('onShoot', (cls) => ['shoot', { cls }]);
    const hurt = p.hurt.bind(p);
    p.hurt = (amount, ...rest) => { ev('hurt', { amount: num(amount) }); return hurt(amount, ...rest); };
  }

  function sample() {
    const g = window.__game;
    const p = g.player;
    R.track.push({ f: H.frame, s: H.frame / 60, x: num(p.pos.x), y: num(p.pos.y), z: num(p.pos.z), mounted: !!p.mounted, draws });
  }

  // ------------------------------------------------------------ recording

  const KEYS = ['keydown', 'keyup'];
  const POINTERS = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'];
  const OTHER = ['wheel', 'click'];
  function take(e) {
    if (!R.started || R.done) return;
    const r = { f: H.frame + 1, type: e.type, ts: num(e.timeStamp) };
    if (KEYS.includes(e.type)) Object.assign(r, { code: e.code, key: e.key, repeat: e.repeat });
    else {
      Object.assign(r, { x: num(e.clientX), y: num(e.clientY), button: e.button, buttons: e.buttons });
      if (e.pointerId !== undefined) Object.assign(r, { id: e.pointerId, kind: e.pointerType, primary: e.isPrimary, mx: e.movementX, my: e.movementY });
      if (e.type === 'wheel') Object.assign(r, { dx: e.deltaX, dy: e.deltaY, mode: e.deltaMode });
    }
    R.input.push(r);
  }
  if (O.mode === 'record') for (const t of [...KEYS, ...POINTERS, ...OTHER]) window.addEventListener(t, take, { capture: true });

  // ------------------------------------------------------------ playback

  const held = new Map(); // pointerId -> the element its down went to
  function fire(r) {
    let e;
    let to;
    const at = () => document.elementFromPoint(r.x, r.y) || document.body;
    if (KEYS.includes(r.type)) {
      e = new KeyboardEvent(r.type, { code: r.code, key: r.key, repeat: r.repeat, bubbles: true, cancelable: true });
      to = document.activeElement || document.body;
    } else if (POINTERS.includes(r.type)) {
      e = new PointerEvent(r.type, {
        pointerId: r.id, pointerType: r.kind, isPrimary: r.primary, clientX: r.x, clientY: r.y,
        button: r.button, buttons: r.buttons, movementX: r.mx, movementY: r.my, bubbles: true, cancelable: true, composed: true,
      });
      to = held.get(r.id) || at();
      if (r.type === 'pointerdown') held.set(r.id, to);
      else if (r.type === 'pointerup' || r.type === 'pointercancel') held.delete(r.id);
    } else if (r.type === 'wheel') {
      e = new WheelEvent('wheel', { clientX: r.x, clientY: r.y, deltaX: r.dx, deltaY: r.dy, deltaMode: r.mode, bubbles: true, cancelable: true });
      to = at();
    } else if (r.type === 'click') {
      e = new MouseEvent('click', { clientX: r.x, clientY: r.y, button: r.button, buttons: r.buttons, bubbles: true, cancelable: true });
      to = at();
    } else return;
    Object.defineProperty(e, 'timeStamp', { value: r.ts });
    to.dispatchEvent(e);
  }
  let next = 0;
  const ride = O.ride.slice().sort((a, b) => a.f - b.f);

  H.pre = (f) => {
    if (O.mode !== 'play') return;
    while (next < ride.length && ride[next].f <= f) {
      try { fire(ride[next]); } catch (err) { R.errors.push(String(err)); }
      next++;
    }
  };
  H.post = (f) => {
    if (f % 60 === 0) sample();
    if (O.mode === 'play' && f >= R.frames) { R.done = true; H.freeze(); }
  };

  window.addEventListener('error', (e) => R.errors.push(String(e.message)));

  // ------------------------------------------------------------ the start

  // ready: the game made and the page loaded. Not its map: since 15a89a9 the map is painted over the first frames
  // (requestAnimationFrame), which the held pump never runs; under virtualNow it paints whole in the first frames
  // after the thaw, and nothing the ride reads waits on it
  const wait = setInterval(() => {
    const g = window.__game;
    if (!g || !g.hud || document.readyState !== 'complete') return;
    clearInterval(wait);
    // a setup may be async (the corner's job is begun through a dynamic import): the first frame waits for it
    let ready = null;
    if (O.setup) {
      try { ready = new Function('return ' + O.setup)(); } catch (err) { R.errors.push('setup: ' + String(err)); }
    }
    const start = () => {
      for (const f of window.__replayStart || []) {
        try { f(g); } catch (err) { R.errors.push('start hook: ' + String(err)); }
      }
      hookGame(g);
      R.started = true;
      if (O.mode === 'play') H.fast = O.fast !== false;
      H.thaw();
    };
    if (ready && typeof ready.then === 'function') ready.then(start, (err) => { R.errors.push('setup: ' + String(err)); start(); });
    else start();
  }, 20);
})();
