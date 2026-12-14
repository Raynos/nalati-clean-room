// Gate 4's saves at the doors, the page side (tools/fixtures/doors.mjs record).
// Put into the page after the game boots and before the bot starts, with
// window.__DOOR_KEYS set to the main quest steps to keep (quest:step). It
// reaches the game only through window.__game and watches the bot play.
//
// After every frame the game steps, it looks at the main quest step in hand.
// At the first frame of a listed step it takes the save as the game itself
// keeps one when the page is hidden (notePlace(), logic.save(), then every
// `nalati.` key in localStorage), and again SETTLE_SECS of play later if the
// bot is still on that step, once any cut or fade of the step's start is over.
// Snapshots queue in window.__doors.snaps; the node side drains them.
(() => {
  if (window.__doors) return;
  const SETTLE_SECS = 6;
  const g = window.__game;
  const want = new Set(window.__DOOR_KEYS || []);
  const S = (window.__doors = { snaps: [], key: '', t0: 0, settled: {}, errors: [] });

  const mainKey = () => {
    const L = g.logic;
    const p = L.active().find((q) => L.data.quests[q.id].kind === 'main');
    return p ? p.id + ':' + p.step : 'none';
  };

  function take(key, when) {
    const L = g.logic;
    try { g.notePlace(); } catch (e) { S.errors.push('notePlace: ' + e); }
    L.save();
    const keys = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('nalati.')) keys[k] = localStorage.getItem(k);
    }
    const p = g.player.pos;
    return {
      key, when, level: L.level, botSecs: +(window.__bot?.t ?? 0).toFixed(1),
      at: { x: +p.x.toFixed(2), z: +p.z.toFixed(2), room: g.player.room || '' }, mounted: g.player.mounted,
      hour: +g.world.sky.hour.toFixed(2), fading: !!g.fading, made: new Date().toISOString(), keys,
    };
  }

  function check() {
    const key = mainKey();
    const t = window.__bot ? window.__bot.t : 0;
    if (key !== S.key) {
      S.key = key;
      S.t0 = t;
      if (want.has(key)) S.snaps.push(take(key, 'start'));
      return;
    }
    if (want.has(key) && !S.settled[key] && t - S.t0 >= SETTLE_SECS && !g.fading) {
      S.settled[key] = true;
      S.snaps.push(take(key, 'settled'));
    }
  }

  const frame = g.frame.bind(g);
  g.frame = (dt) => {
    frame(dt);
    try { check(); } catch (e) { S.errors.push(String(e && e.stack || e)); }
  };
  S.drain = () => { const out = S.snaps; S.snaps = []; return out; };
})();
