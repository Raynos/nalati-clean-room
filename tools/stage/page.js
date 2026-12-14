// The staging kit's run, the page side (order 4.1a; tools/stage/run.mjs drives it). After tools/media/runner.js,
// adapter.js and the lens watch (tools/gate/lens/watch.js). window.__stage:
//   beat(key, mounted)   bring the story to the beat, stand the rider by its speaker (on foot or in the saddle) and
//                        start it as play starts it: the talk with its speaker, or the step whose ending says it
//   line()               the line on the card now and the shot the kit holds: { who, index, total, shot, said }
//   next()               the card's next line (as a tap does)
//   skip()               the card's Skip button pressed
//   replay(key)          the journal opened and the beat's row pressed
//   run(secs)            the game run on for secs, then held for a picture
//   lens()               the lens watch's report since the last call (then reset)
//   canter(lines)        on his own horse at a canter on open ground, the lines said: { gait, card, line, rect, thumbs }
(() => {
  const H = window.__media, M = window.MEDIA, A = window.MEDIA_ADAPTER;
  const g = () => window.__game;
  const run = async (secs) => {
    H.thaw();
    await M.secs(secs);
    H.freeze();
  };
  const tap = (el) => el && el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'touch' }));
  // where each beat's quest step stands, and whom it is said with ('talk': he speaks to them; 'step': its ending)
  const BEATS = {
    'mq_arrival:0': { q: 'mq_arrival', s: 0, npc: 'shepherd', how: 'talk' },
    'mq_arrival:3': { q: 'mq_arrival', s: 3, npc: 'elder', how: 'talk' },
    'mq_wolves:intro': { q: 'mq_arrival', s: 5, npc: 'elder', how: 'step' },
    'mq_wolves:3': { q: 'mq_wolves', s: 3, npc: 'elder', how: 'talk' },
    'mq_horse:1': { q: 'mq_horse', s: 1, npc: 'horsemaster', how: 'talk' },
    'mq_horse:2': { q: 'mq_horse', s: 2, npc: 'horsemaster', how: 'step' },
    'mq_horse:3': { q: 'mq_horse', s: 3, npc: 'horsemaster', how: 'step' },
    'mq_bow:0': { q: 'mq_bow', s: 0, npc: 'hunter', how: 'talk' },
    'mq_bow:1': { q: 'mq_bow', s: 1, npc: 'hunter', how: 'step' },
    'mq_bow:5': { q: 'mq_bow', s: 5, npc: 'hunter', how: 'talk' },
  };
  const S = (window.__stage = {
    BEATS,
    async boot() {
      window.__lensWatch.install();
      A.god(true);
      return true;
    },
    async beat(key, mounted) {
      const b = BEATS[key];
      const G = g(), L = G.logic;
      A.progress(b.q, b.s);
      A.clear();
      // the beat's people come to their places (opening.ts story posts): walked there, they are waited for
      const p = G.people.list.find((x) => x.id === b.npc);
      await run(1);
      const story = () => G.people.list.filter((x) => x.id === b.npc || G.people.story.has(x.id));
      for (let i = 0; i < 80 && story().some((x) => x.anim.s.speed > 0); i++) await run(0.5);
      // the rider stands 2.6 m off (3.2 in the saddle), on the first clear side, facing them
      const r = mounted ? 3.2 : 2.6;
      let at = null;
      for (let k = 0; k < 16 && !at; k++) {
        const th = p.yaw + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.39;
        const x = p.x + Math.sin(th) * r, z = p.z + Math.cos(th) * r;
        const y = G.world.ground(x, z);
        if (G.physics.overlapsBall(x, y + 1, z, mounted ? 1.2 : 0.5, 2 | 16 | 64)) continue;
        at = { x, z };
      }
      if (!at) at = { x: p.x + Math.sin(p.yaw) * r, z: p.z + Math.cos(p.yaw) * r };
      const yaw = Math.atan2(p.x - at.x, p.z - at.z);
      if (mounted) {
        if (!L.hasFlag('unlock:horse') && !L.hasFlag('lent:mare')) L.setFlag('lent:mare');
        A.ride(at.x, at.z, yaw);
      } else A.place(at.x, at.z, yaw);
      G.rig.cine = null;
      await run(2.5);
      window.__lensWatch.reset();
      if (b.how === 'talk') G.director.talkTo(b.npc);
      else L.debugStep();
      await run(0.3);
      // the stallion was named by the adapter (A.name): the naming panel the step opens is put away
      if (G.menus.open === 'name') {
        G.menus.open = '';
        G.menus.pn.classList.remove('on');
        G.menus.pn.innerHTML = '';
      }
      await run(0.9);
      return { at, npc: { x: p.x, z: p.z }, mounted: G.player.mounted, dialogue: !!G.director.dialogue };
    },
    line() {
      const G = g(), d = G.director.dialogue, s = G.staging.last;
      return {
        who: d ? d.who : '', text: d ? d.line : '', index: d ? d.index : -1, total: d ? d.total : 0,
        cine: !!G.rig.cine, shot: s ? s.kind : '', said: G.staging.said.slice(-1)[0] ?? '',
      };
    },
    async next() {
      const G = g();
      // a tap finishes the line if it is still being written, the next tap goes on
      if (G.menus.typed < G.menus.tkLine.length) G.menus.next();
      G.menus.next();
      await run(1.1);
      return S.line();
    },
    async skip() {
      tap(document.querySelector('.tk-skip'));
      await run(1.4);
      const G = g();
      return { dialogue: !!G.director.dialogue, cine: !!G.rig.cine };
    },
    async replay(key) {
      const G = g();
      G.menus.show('quests');
      await run(0.4);
      const row = [...document.querySelectorAll('[data-a="replay"]')].find((e) => e.dataset.v === key);
      if (!row) return { ok: false, rows: [...document.querySelectorAll('[data-a="replay"]')].map((e) => e.dataset.v) };
      tap(row);
      await run(1.2);
      return { ok: !!G.director.dialogue, ...S.line() };
    },
    run,
    lens() {
      const r = window.__lensWatch.report();
      window.__lensWatch.reset();
      return { frames: r.frames, bad: r.bad, things: r.things, first: (r.first || []).slice(0, 2) };
    },
    /** to the end of a talk (its farewell) */
    async close() {
      const G = g();
      for (let i = 0; i < 30 && G.director.dialogue; i++) {
        if (G.director.dialogue.options.length) G.director.close();
        else { if (G.menus.typed < G.menus.tkLine.length) G.menus.next(); G.menus.next(); }
        await run(0.2);
      }
      await run(1);
    },
    async canter(lines) {
      const G = g();
      A.quiet();
      A.clear();
      A.ride(20, 150, Math.PI);
      await run(1.5);
      A.stick({ moveX: 0, moveY: 1, hold: [] });
      await run(5);
      const speed = Math.abs(G.steed.speed);
      G.bus.emit('dialogue', { lines });
      await run(1.5);
      const el = document.querySelector('.rl');
      const r = el.getBoundingClientRect();
      const thumbs = [...document.querySelectorAll('.qh[data-touch="1"] .qb, .qh[data-touch="1"] .q-prompt, .qh[data-touch="1"] .q-menu, .qh[data-touch="1"] .q-eagle')]
        .filter((e) => getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 1)
        .map((e) => { const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)]; });
      const under = thumbs.filter(([l, t, rr, bb]) => l < r.right && rr > r.left && t < r.bottom && bb > r.top);
      return {
        speed, gait: G.steed.gait, card: !!G.director.dialogue, on: el.classList.contains('on'), text: el.textContent,
        rect: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)], H: innerHeight, W: innerWidth, thumbs, under: under.length,
      };
    },
    stop() { A.stick(null); },
  });
  true;
})();
