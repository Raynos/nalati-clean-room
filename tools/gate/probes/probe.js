// The fault probes' page side (order 1.11): small verbs on window.__game, put
// into a booted page from outside (tools/gate/probes/page.mjs). It reaches the
// game only through window.__game, as the bot does; under ?media it steps the
// kit's fixed clock (tools/media/init.js).
(() => {
  if (window.PROBE) return;
  const g = () => window.__game;
  const H = () => window.__media;

  // frames on the fixed clock: a waiter list run after each pumped frame
  let waiters = [];
  if (H() && !(H().post && H().post.__probe)) {
    const old = H().post;
    const hook = (f) => {
      if (old) old(f);
      const w = waiters;
      waiters = [];
      for (const it of w) if (--it.n <= 0) it.ok(); else waiters.push(it);
    };
    hook.__probe = true;
    H().post = hook;
  }

  const PROBE = (window.PROBE = {
    /** resolve after n frames of the game (the fixed clock's, under ?media; else real ones) */
    frames(n) {
      if (!H()) return new Promise((ok) => { let k = n; const f = () => (--k <= 0 ? ok() : requestAnimationFrame(f)); requestAnimationFrame(f); });
      return new Promise((ok) => { waiters.push({ n, ok }); if (H().frozen) H().thaw(); });
    },
    /** game seconds as frames at 60 Hz */
    secs(s) { return PROBE.frames(Math.round(s * 60)); },

    /** play started: no panel, no conversation, no staged camera, no banner */
    async start() {
      const G = g();
      G.menus.close();
      const d = G.director;
      d.queue.length = 0;
      if (d.session || d.dialogue) d.close();
      d.queue.length = 0;
      G.rig.cine = null;
      await PROBE.frames(10);
      if (window.MEDIA_ADAPTER) window.MEDIA_ADAPTER.hideClutter();
    },

    /** bring the main quest to `key` (quest:step) through the game's own debugStep */
    toStep(key) {
      const L = g().logic;
      const [id, s] = key.split(':');
      const step = Number(s);
      for (let i = 0; i < 200; i++) {
        const cur = L.active().find((q) => L.data.quests[q.id].kind === 'main');
        if (cur && cur.id === id && cur.step >= step) break;
        if (!cur && L.completions(id) > 0) break;
        L.debugStep();
      }
      const cur = L.active().find((q) => L.data.quests[q.id].kind === 'main');
      const at = cur ? cur.id + ':' + cur.step : 'none';
      if (at !== key) throw new Error(`the main quest reached ${at}, not ${key}`);
      if (L.hasFlag('unlock:horse') && window.MEDIA_ADAPTER) window.MEDIA_ADAPTER.name('Aqboz');
      PROBE.start();
      return at;
    },

    /** put the rider down at (x, z) on foot, facing yaw, by the game's own teleport (no settling to open ground) */
    async place(x, z, yaw = 0) {
      const G = g(), p = G.player;
      if (p.mounted) p.dismount();
      p.room = '';
      p.setUnderground(false);
      p.teleport(x, G.world.ground(x, z) + 0.1, z, yaw);
      G.unstuck.reset();
      G.rig.yaw = yaw + Math.PI;
      G.rig.pitch = -0.1;
      await PROBE.frames(2);
      return { x: p.pos.x, y: p.pos.y, z: p.pos.z };
    },

    where() { const p = g().player.pos; return { x: p.x, y: p.y, z: p.z }; },
  });
})();
