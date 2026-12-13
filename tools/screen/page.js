// The screens' replay, the page side (order 2.12). Loaded after the media
// adapter and the probes' page (tools/gate/probes/probe.js) into a game opened
// under ?media with ?title, ?loadhold and a ?layout. It reaches the game
// through window.__game and the adapter's verbs, as the media kit's shots do,
// and reads the page as a player sees it.
//
//   SCR.stage()      behind the loading screen: the story brought to the
//                    courier's ride (a horse, a name), the rider in the saddle
//                    on open ground, the valley cleared of enemies
//   SCR.quiet()      the open-ride test: which readouts are up, and what the
//                    screens draw in the middle third
//   SCR.ride(secs)   the stick pushed forward; resolves after that long
//   SCR.fight(foot)  wolves put in front of the rider, turned on him
(() => {
  const g = () => window.__game;
  const H = () => window.__media;
  const A = () => window.MEDIA_ADAPTER;
  const P = () => window.PROBE;

  /** where the ride starts, and the way it faces (north, up the valley from the crossroads) */
  const SPOT = { x: -26, z: 52, yaw: Math.PI };

  const shown = (el, root) => {
    let o = 1;
    for (let e = el; e && e !== root.parentElement; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden') return 0;
      o *= Number(cs.opacity);
    }
    return o;
  };
  const alpha = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c); if (!m) return 0; const p = m[1].split(/[,/ ]+/).filter(Boolean); return p.length > 3 ? Number(p[3]) : 1; };
  /** does this element put ink on the screen itself (not through its children)? */
  const paints = (el) => {
    const tag = el.tagName.toLowerCase();
    if (['path', 'circle', 'rect', 'ellipse', 'line', 'polygon', 'canvas', 'img'].includes(tag)) return true;
    for (const n of el.childNodes) if (n.nodeType === 3 && n.textContent.trim()) return true;
    const cs = getComputedStyle(el);
    if (alpha(cs.backgroundColor) > 0.02 || cs.backgroundImage !== 'none') return true;
    for (const s of ['Top', 'Right', 'Bottom', 'Left']) if (parseFloat(cs['border' + s + 'Width']) > 0 && cs['border' + s + 'Style'] !== 'none' && alpha(cs['border' + s + 'Color']) > 0.02) return true;
    for (const ps of ['::before', '::after']) {
      const p = getComputedStyle(el, ps);
      if (p.content !== 'none' && p.display !== 'none' && (alpha(p.backgroundColor) > 0.02 || p.backgroundImage !== 'none' || parseFloat(p.borderTopWidth) > 0 || parseFloat(p.borderLeftWidth) > 0)) return true;
    }
    return false;
  };
  const name = (el) => el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).join('.') : el.className && el.className.baseVal ? '.' + el.className.baseVal : '');

  const SCR = (window.SCR = {
    SPOT,
    async stage() {
      const G = g(), a = A();
      // the adapter's own patches: a cleared valley stays clear, a blow never kills
      await a.freshStart({ titleCard: true }, a._view, { frames: (n) => P().frames(n) });
      a.progress('mq_courier');
      a.hour(10.5);
      a.weather('clear');
      a.fastWeather();
      a.clear();
      a.ride(SPOT.x, SPOT.z, SPOT.yaw);
      G.player.hp = G.player.maxHp;
      await P().frames(30);
      a.hideClutter();
      return SCR.where();
    },
    where() {
      const G = g(), p = G.player;
      return { x: +p.pos.x.toFixed(1), z: +p.pos.z.toFixed(1), mounted: !!p.mounted, hp: Math.round(p.hp), maxHp: Math.round(p.maxHp), title: G.front.open, combat: !!G.combat.inCombat, quest: G.logic.tracked || null,
        layout: G.hud.layout, prompt: G.director.prompt ? G.director.prompt.text : null, gait: +G.steed.gait.toFixed(2), wind: +(G.steed.stamina / G.steed.maxStamina).toFixed(2) };
    },
    /** the title's way in: where to tap */
    rideButton() {
      const b = document.querySelector('.fr-title.on button[data-a="ride"]');
      if (!b) return null;
      const r = b.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, text: b.textContent.trim() };
    },
    async ride(secs, hold = []) {
      A().stick({ moveY: 1, hold });
      await P().secs(secs);
      A().hideClutter();
      // the way at rest: its steps open for a few seconds when the tale moves and then close. How long ago
      // that was depends on how long the title stood, so the still is taken with them closed
      if ('wayT' in g().hud) { g().hud.wayT = 0; await P().frames(2); }
      return SCR.where();
    },
    /** wolves in front of the rider, `ahead` metres on, turned on him as the game turns them */
    wolves(ahead, n = 3) {
      const G = g(), p = G.player, a = A();
      const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
      const out = [];
      for (let i = 0; i < n; i++) {
        const side = (i - (n - 1) / 2) * 3.2;
        const d = ahead + (i % 2) * 2.5;
        const w = a.spawn('wolf', p.pos.x + fx * d + fz * side, p.pos.z + fz * d - fx * side, { yaw: p.yaw + Math.PI });
        if (w) out.push(w.def.id);
      }
      return out;
    },
    /** on foot among wolves: struck a few times, hurt, a flask in the bag, one of them named */
    async fight() {
      const G = g(), p = G.player, a = A();
      a.stick(null);
      const yaw = p.yaw;
      a.place(p.pos.x, p.pos.z, yaw);
      G.rig.pitch = -0.16;
      a.god(true);
      a._godFloor = 0.5;
      SCR.wolves(5.5, 3);
      for (let i = 0; i < 6; i++) {
        await P().secs(0.45);
        G.input.press('attack');
        await P().frames(3);
        G.input.release('attack');
      }
      // the still wants him hurt: half his health gone, as three bites leave him
      p.hp = Math.min(p.hp, p.maxHp * 0.56);
      await P().secs(0.4);
      a.hideClutter();
      return { ...SCR.where(), target: G.hs && G.hs.target ? G.hs.target.name : null, potions: G.hs ? G.hs.potions : null };
    },

    /**
     * The open-ride test (V2-BUILD 2.12): two readouts, and nothing in the
     * middle third of the screen. A readout is a thing the screen tells the
     * rider (the HUD marks each with data-readout); the things under the
     * thumbs are not readouts. The middle third is the third of the screen's
     * long side that holds the horse: a band across a phone held upright, a
     * column on a phone on its side or a desktop, edge to edge. Everything the
     * screens draw is looked at (#ui: the HUD, the cards, the panels, the
     * loading screen), each element that puts ink down itself, as shown. The
     * world's own name plates and marks (the floaters' layer) are counted apart:
     * they are things in the world.
     */
    quiet() {
      const w = innerWidth, h = innerHeight;
      const band = h > w ? { x0: 0, x1: w, y0: h / 3, y1: (2 * h) / 3 } : { x0: w / 3, x1: (2 * w) / 3, y0: 0, y1: h };
      const roots = [document.getElementById('ui'), document.getElementById('loading')].filter(Boolean);
      const readouts = [], mid = [], world = [];
      let looked = 0;
      for (const root of roots) {
        for (const el of root.querySelectorAll('*')) {
          const inWorld = !!el.closest('.fl-layer');
          if (el.dataset && el.dataset.readout !== undefined) {
            const r = el.getBoundingClientRect();
            if (shown(el, root) > 0.05 && r.width * r.height > 0) readouts.push(el.dataset.readout);
          }
          if (!paints(el)) continue;
          const r = el.getBoundingClientRect();
          if (r.width <= 0 || r.height <= 0 || r.right <= 0 || r.bottom <= 0 || r.left >= w || r.top >= h) continue;
          if (shown(el, root) <= 0.05) continue;
          looked++;
          if (r.right > band.x0 && r.left < band.x1 && r.bottom > band.y0 && r.top < band.y1) {
            (inWorld ? world : mid).push({ el: name(el), box: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)] });
          }
        }
      }
      return { size: [w, h], band: Object.values(band).map(Math.round), readouts, mid, world, looked };
    },

    /**
     * Whose health is whose, in a fight (tools/screen/whose.mjs judges it):
     * the rider's bar and the enemy's, each with the label that names it, as
     * the screen shows them.
     */
    whose() {
      const ui = document.getElementById('ui');
      const vis = (el) => !!el && shown(el, ui) > 0.05 && el.getBoundingClientRect().width > 0;
      const box = (el) => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map((v) => +v.toFixed(1)); };
      const side = (bar, lab) => {
        const text = vis(lab) ? lab.textContent.trim() : '';
        return { bar: vis(bar) ? box(bar) : null, label: text, labelBox: text ? box(lab) : null };
      };
      const q = (s) => ui.querySelector(s);
      return { me: side(q('.q-me .q-hp'), q('.q-me .q-mn')), foe: side(q('.q-target .q-thp'), q('.q-target .q-tn')) };
    },

    /**
     * At a phone's safe-area insets: the type and the buttons the screens
     * draw (#ui and the loading screen) that cross into an inset. Pictures and
     * washes drawn edge to edge are meant to run under them and are not
     * looked at; nor are the world's own name plates.
     */
    inside(ins) {
      const w = innerWidth, h = innerHeight;
      const roots = [document.getElementById('ui'), document.getElementById('loading')].filter(Boolean);
      const out = [];
      const sel = '.qb, button, .q-menu, .q-eagle, .q-prompt, [role=progressbar]';
      for (const root of roots) {
        for (const el of root.querySelectorAll('*')) {
          if (el.closest('.fl-layer')) continue;
          const text = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
          if (!text && !el.matches(sel)) continue;
          if (shown(el, root) <= 0.05) continue;
          const r = el.getBoundingClientRect();
          if (r.width <= 0 || r.height <= 0) continue;
          const over = [];
          if (r.top < ins.top - 0.5) over.push('top');
          if (r.bottom > h - ins.bottom + 0.5) over.push('bottom');
          if (r.left < ins.left - 0.5) over.push('left');
          if (r.right > w - ins.right + 0.5) over.push('right');
          if (over.length) out.push({ el: name(el), text: (el.textContent || '').trim().slice(0, 24), over, box: [r.left, r.top, r.right, r.bottom].map(Math.round) });
        }
      }
      return out;
    },

    // ------------------------------------------------ the clip: frames on the fixed clock, the page's own animations with them
    _anims: new Map(),
    /** hold every CSS animation and transition at the fixed clock's time */
    css() {
      const f = H().frame;
      for (const an of document.getAnimations()) {
        let s = SCR._anims.get(an);
        if (!s) { s = { f, c: Number(an.currentTime) || 0 }; SCR._anims.set(an, s); try { an.pause(); } catch (e) { /* gone */ } }
        try { an.currentTime = s.c + (f - s.f) * H().step; } catch (e) { /* gone */ }
      }
    },
    step(n) {
      return new Promise((ok) => {
        const end = H().frame + n;
        const old = H().post;
        H().post = (f) => {
          if (old) old(f);
          if (f >= end) { H().post = old; H().freeze(); SCR.css(); ok(f); }
        };
        H().thaw();
      });
    },
  });
})();
