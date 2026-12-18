// The media adapter for Nalati Grasslands: the one file in tools/media that
// knows this game. shoot.mjs and trailer/shoot.mjs read its plain fields in
// node; the page gets it after runner.js.
//
// Conventions for shots.js and clips.js:
//   - Coordinates are game metres: x runs east, z runs south, y is up. The
//     zone spans -250..250 on x and z (src/world/layout.ts); the road level is
//     about y 0, the barrow's rooms sit at y -6..-10 (src/play/dungeon-plan.ts).
//   - Body yaw (A.place): 0 faces south (+z); a body facing (dx, dz) has yaw
//     atan2(dx, dz). Camera yaw: 0 looks north (-z), looking along (dx, dz) is
//     atan2(-dx, -dz). Both are src/core/camera.ts's.
//   - M.cam(hold) takes one of two shapes:
//       { yaw, pitch, zoom }            the game's own third-person rig, held
//                                       at that camera yaw and pitch (zoom is
//                                       the rig's distance multiplier, 1 = the
//                                       game's default)
//       { pos: [x,y,z], at: [x,y,z], fov }  a fixed lens through the rig's
//                                       cinematic override (the one the title
//                                       card and conversations use); pos may
//                                       be a function of the frame for moves
//   - Every shot runs with ?shots, which the game reads as "a capture": it
//     turns off dynamic resolution, keeps the drawing buffer and skips the
//     title card. It changes nothing in play. ?dev is never used: it hands the
//     rider the full kit from the first step.
//   - Story state is reached the honest way where it matters: A.progress()
//     finishes main-quest steps through the game's own logic.debugStep(), so
//     levels, rewards, flags and unlocks are the ones a player would hold.
window.MEDIA_ADAPTER = {
  // ======================================================== node side (data)

  /** the phone tier, plus ?shots (capture mode: no dynamic resolution, no title card) */
  query(item, view) {
    if (item && item.titleCard) return 'q=medium&title';
    if (item && item.trailer) return 'q=high&shots';
    return 'q=medium&shots';
  },

  views: { p: [402, 874, 2], l: [874, 402, 2], d: [1440, 900, 1] },

  // the game ticks on requestAnimationFrame's timestamp; nothing it simulates
  // reads performance.now(), so the wall clock is left alone
  init: { touch: true },

  // staging frames pumped back to back (the kit README, "Faster takes"):
  // checked 2026-12-05 on 31 stills from every section, three views, against
  // two plain runs: mean pixel difference max 8.15 (plain against plain
  // 8.55), the worst takes the same picture by eye; staging 8.3 s to 1.0 s a take
  fastPump: true,

  inject: [],

  // ====================================================== page side (verbs)

  get g() { return window.__game; },

  defaults: { hour: 10.5, weather: 'clear' },

  /** booted: the game exists, the world is built and the map is painted */
  ready(item) {
    const g = window.__game;
    if (!g || !g.hud || !g.world) return false;
    if (item && item.titleCard) return g.front.open === 'title';
    return !!g.hud.mapImage;
  },

  _view: 'p',
  _god: false,
  _shake: false,
  _weather: 'clear',
  _natural: false,

  async freshStart(item, view, M) {
    const g = this.g;
    this._shake = !!item.shake;
    this._natural = !!item.natural;
    this._god = false;
    this._godFloor = 0.85;
    // the game's own handles, patched from the page
    if (!g.player.__mediaHurt) {
      const hurt = g.player.hurt.bind(g.player);
      g.player.__mediaHurt = hurt;
      g.player.hurt = (amount, fx, fz, knock, unhorse) => {
        if (!this._god) return hurt(amount, fx, fz, knock, unhorse);
        // the blow lands (knock-back, flinch, the red edge) but the rider never dies
        const r = hurt(Math.min(amount, Math.max(0, g.player.hp - 1)), fx, fz, knock, false);
        g.player.hp = Math.max(g.player.hp, g.player.maxHp * (this._godFloor ?? 0.85));
        return r;
      };
    }
    const enc = g.combat.enc;
    if (!enc.__mediaScan) {
      enc.__mediaScan = enc.scan.bind(enc);
      // a cleared scene stays clear: camps and spawn groups only refill when an item asks for them
      enc.scan = () => { if (this._natural) enc.__mediaScan(); };
    }
    // a clean world (A.clean, the polished trailer only): the world-space HUD the game draws into the canvas is
    // drawn but never seen. The ground warnings (lance lanes, the archers' lines, the bosses' rings: combat's
    // fx.telegraphs) are given an empty list, the beacons over what can be taken are hidden, the storm's own
    // bolts are held off (A.bolt throws one on purpose), and a full-frame flash (a strike, the mound bursting,
    // a level) is kept to the edge glow a small one makes. Play is unchanged: only what is drawn.
    if (!g.__mediaClean) {
      g.__mediaClean = true;
      const fx = g.combat.fx, tel = fx.telegraphs.bind(fx);
      fx.telegraphs = (list, y) => tel(this._clean ? [] : list, y);
      const fl = g.engine.fx.flash, set = fl.setRGB.bind(fl);
      fl.setRGB = (r, gg, b) => {
        if (!this._clean) return set(r, gg, b);
        // (the red edge of a blow taken, under god mode, is kept to a breath: a whole frame tinted red reads as a glitch)
        const cap = r > 3 * gg ? 0.15 : 0.45, m = Math.max(r, gg, b), k = m > cap ? cap / m : 1;
        return set(r * k, gg * k, b * k);
      };
      // a body struck flashes white from head to foot and the frame splits red from blue (the chromatic punch):
      // at trailer size both read as a glitch, so in clean mode the struck body keeps a short rim of it and the punch is off
      const vs = g.combat.views, hit = vs.hit.bind(vs);
      vs.hit = (a, s) => { hit(a, s); const v = this._clean && vs.views.get(a.id); if (v) v.flash = 0.1; };
      const efx = g.engine.fx;
      let punch = efx.punch;
      Object.defineProperty(efx, 'punch', { get: () => (this._clean ? 0 : punch), set: (v) => { punch = v; }, configurable: true });
    }
    this._clean = false;
    if (!item.titleCard) {
      g.menus.close();
      this.quiet();
      g.rig.cine = null;
    }
    await M.frames(10);
    this.hideClutter();
  },

  /** p portrait touch, l landscape touch, d desktop mouse: the HUD reads (pointer: coarse) and the window */
  layout(view) {
    this._view = view;
    const g = this.g;
    if (!window.__mediaMM) {
      const mm = window.matchMedia.bind(window);
      window.__mediaMM = mm;
      window.matchMedia = (q) => {
        const r = mm(q);
        if (/pointer:\s*coarse|hover:\s*none/.test(q)) {
          const on = this._view !== 'd';
          return new Proxy(r, { get: (t, k) => (k === 'matches' ? on : typeof t[k] === 'function' ? t[k].bind(t) : t[k]) });
        }
        return r;
      };
    }
    if (g) {
      g.input.touch = view !== 'd';
      g.hud.relayout();
      g.engine.resize();
    }
  },

  hour(h) {
    const s = this.g.world.sky;
    s.hour = h;
    s.rate = 0;
  },

  /** 'clear' holds off the drifting storms; 'storm' and 'rain' put a cell over the rider (moved with A.place) */
  weather(kind) {
    this._weather = kind;
    const g = this.g, p = g.player.pos;
    if (kind === 'clear') g.weather.force('clear', { x: p.x, z: p.z, r: 10 }, 1e9);
    else g.weather.force(kind, { x: p.x, z: p.z, r: 160 }, 1e9);
  },

  /** a storm cell somewhere else (watched from outside), or over (x, z) */
  stormAt(x, z, r = 90, kind = 'storm') {
    this._weather = 'placed';
    this.g.weather.force(kind, { x, z, r }, 1e9);
    this.fastWeather();
  },

  /** run the weather simulation (cell strength, rain, wind, cloud) a minute ahead, without drawing */
  fastWeather(secs = 60) {
    const g = this.g, w = g.weather, p = g.player;
    const rider = { x: p.pos.x, y: p.pos.y, z: p.pos.z, room: p.room || '', mounted: p.mounted, alive: true, speed: 0, yaw: p.yaw, vx: 0, vz: 0 };
    for (let t = 0; t < secs; t += 0.1) w.update(0.1, rider);
    g.world.sky.storm = w.storm;
    // no bolt left mid-telegraph from the fast-forward
    w.bolts.length = 0;
  },

  async settle() {
    this.fastWeather();
    await window.MEDIA.secs(1);
  },

  camera(hold, snap) {
    const rig = this.g.rig;
    if (!this._shake) { rig.trauma = 0; rig.recoil = 0; }
    if (hold.pos) {
      const f = window.__media.frame;
      const pos = typeof hold.pos === 'function' ? hold.pos(f) : hold.pos;
      const at = typeof hold.at === 'function' ? hold.at(f) : hold.at;
      if (!this._cine) this._cine = { pos: new rig.cam.position.constructor(), look: new rig.cam.position.constructor(), fov: 50, blend: 1 };
      const c = this._cine;
      c.pos.set(pos[0], pos[1], pos[2]);
      c.look.set(at[0], at[1], at[2]);
      c.fov = hold.fov ?? (this._view === 'p' ? 62 : 46);
      // raw: exactly here, not kept out of the land and what stands (the lens self-tests put it in a rock on purpose)
      c.raw = hold.raw === true;
      rig.cine = c;
      if (snap) rig.cineW = 1;
    } else {
      rig.cine = null;
      if (snap) rig.cineW = 0;
      if (hold.yaw !== undefined) rig.yaw = hold.yaw;
      if (hold.pitch !== undefined) rig.pitch = hold.pitch;
      if (hold.zoom !== undefined) rig.zoom = hold.zoom;
    }
  },
  cameraFree() { this.g.rig.cine = null; },

  pre(frame) {
    const g = this.g;
    if (!g) return;
    if (!this._shake) { g.rig.trauma = 0; }
    if (this._god) { g.player.hp = Math.max(g.player.hp, 1); }
    if (this._clean) {
      if (g.worldViews.beams) g.worldViews.beams.visible = false;
      // the storm's next bolt never comes; a bolt already falling (A.bolt) runs out
      g.weather.nextBolt = Math.max(g.weather.nextBolt, 30);
    }
  },

  _clean: false,
  /** the world without its HUD (ground warnings, beacons, stray bolts, full-frame flashes) for the trailer; off for stills */
  clean(on = true) {
    this._clean = on;
    const g = this.g;
    if (!on && g.worldViews.beams) g.worldViews.beams.visible = true;
  },
  /** one bolt of the storm's own, a strike at (x, z) (the weather's addBolt), for a shot built round it */
  bolt(x, z) {
    const g = this.g, p = g.player.pos;
    g.weather.addBolt(x, z, 'strike', 0.4, false, { x: p.x, y: p.y, z: p.z, room: p.room || '', mounted: g.player.mounted, alive: true, speed: 0, yaw: 0, vx: 0, vz: 0 });
  },

  god(on = true) { this._god = on; },

  /** the rider at (x, z) facing yaw; on the ground unless y is given; room for the barrow's rooms */
  place(x, z, yaw = 0, y = null, room = '') {
    const g = this.g, p = g.player, s = g.steed;
    if (p.mounted) p.dismount();
    p.room = room;
    p.setUnderground(room !== '');
    const gy = y ?? g.world.ground(x, z);
    p.teleport(x, gy + 0.1, z, yaw);
    p.yaw = yaw;
    p.vel.set(0, 0, 0);
    g.rig.yaw = yaw + Math.PI;
    // the horse stands a few strides off to the side and ahead: beside the rider in a wide frame, not half a
    // horse against the lens behind him; 4.2 m is past the mount prompt (3.6 m) and inside the mount reach
    // (so no whistle prompt either); under the mounds he waits outside the barrow door, as he does in play
    if (room) { s.x = 112; s.z = 70; }
    else {
      s.x = x + Math.cos(yaw) * 3 + Math.sin(yaw) * 3;
      s.z = z - Math.sin(yaw) * 3 + Math.cos(yaw) * 3;
    }
    s.y = g.world.ground(s.x, s.z);
    s.yaw = yaw;
    s.speed = 0;
    if (this._weather === 'storm' || this._weather === 'rain') this.weather(this._weather);
  },

  /** the horse stood at (x, z) facing yaw, where a shot wants him out of its way */
  horse(x, z, yaw = 0) {
    const g = this.g, s = g.steed;
    if (g.player.mounted) return;
    s.x = x; s.z = z; s.y = g.world.ground(x, z); s.yaw = yaw; s.speed = 0;
  },

  /** the rider in one of the barrow's rooms (src/play/dungeon-plan.ts), on its floor */
  room(room, x, z, yaw = 0, y = null) {
    const g = this.g;
    g.world.props.setBarrowOpen(true, true);
    const fy = y ?? ({ antechamber: -6, hall_forty: -7, ossuary: -7, chasm: -9, guardian_vault: -10, gold_chamber: -10 })[room] ?? -7;
    this.place(x, z, yaw, fy, room);
  },

  /** on horseback at (x, z) facing yaw */
  ride(x, z, yaw = 0) {
    const g = this.g, p = g.player, s = g.steed;
    this.place(x, z, yaw);
    s.x = x; s.z = z; s.y = g.world.ground(x, z); s.yaw = yaw; s.speed = 0;
    s.visible = true;
    p.mount();
  },

  spawn(kind, x, z, opts = {}) {
    const g = this.g;
    const a = g.combat.enc.spawn(kind, x, z, { room: opts.room ?? g.player.room ?? '' });
    if (a && opts.yaw !== undefined) a.yaw = opts.yaw;
    return a;
  },

  clear() {
    this.g.combat.enc.clear();
  },

  openPanel(name) {
    const g = this.g;
    if (name === 'shop' || name === 'board') return; // reached by talking: see shots.js
    g.menus.show(name);
  },
  closePanels() { this.g.menus.close(); },

  /** end any conversation and drop the queued ones (story steps finished by script queue their lines) */
  quiet() {
    const d = this.g.director;
    d.queue.length = 0;
    if (d.session || d.dialogue) d.close();
    d.queue.length = 0;
  },

  hideClutter() {
    const h = this.g.hud;
    h.banners.length = 0;
    h.bannerT = 0;
    if (h.el.banner) h.el.banner.className = 'h-banner';
    if (h.el.feed) h.el.feed.innerHTML = '';
    this.clearChat();
  },
  /** the chat lines (the valley's calls and the story lines the script's steps queued): off every still, kept or not */
  clearChat() {
    const h = this.g.hud;
    if (h.el.chat) {
      if (h.chatLines) h.chatLines.length = 0;
      if (h.held) h.held.length = 0;
      h.chatT = 0;
      h.el.chat.classList.remove('on');
      h.el.chat.innerHTML = '';
    }
    // and the story's lines said on the move (a gallop or a fight turns a step's words into a line over the road)
    const st = this.g.staging;
    if (st?.asides) { st.asides.length = 0; st.asideT = 0; }
  },

  // ----------------------------------------------------------- the thumbs

  /** hold the stick and buttons every frame ({ moveX, moveY, hold: [...] }); null lets go of all of them */
  stick(script) {
    const inp = this.g.input;
    if (!script) { for (const b of inp.script?.hold ?? []) inp.release(b); }
    else for (const b of inp.script?.hold ?? []) if (!(script.hold || []).includes(b)) inp.release(b);
    inp.script = script;
  },
  /** one press of a button, as a tap on the HUD does */
  async tap(btn, M, frames = 3) {
    const inp = this.g.input;
    inp.press(btn);
    await M.frames(frames);
    inp.release(btn);
  },
  /**
   * the ranged weapon in hand (first person), as the player's own swap does it (Player.update, "weapon swap"). A tap
   * of the swap button now opens the weapon wheel when he carries more than one weapon, and the wheel lands on
   * whichever is next, so the media takes the swap's own three lines instead.
   */
  drawRanged(on = true) {
    const p = this.g.player;
    if (!p.canRanged) return false;
    p.hand = on ? 'ranged' : 'none';
    p.human.hold(p.hand);
    p.draw = 0;
    p.onSwap?.(on);
    return true;
  },
  /** turn the rider (and the camera behind) toward (tx, tz) */
  face(tx, tz) {
    const g = this.g, p = g.player.pos;
    const yaw = Math.atan2(tx - p.x, tz - p.z);
    g.player.yaw = yaw;
    g.rig.yaw = yaw + Math.PI;
    return yaw;
  },

  // ----------------------------------------------------------- story state

  /**
   * Bring the main quest up to quest `id` (accepted, at step 0), finishing
   * every step before it through the game's own debugStep, so the level,
   * rewards, flags and unlocks are the ones a player holds there. Then name
   * the horse if he has been broken.
   */
  progress(id, step = 0) {
    const L = this.g.logic;
    for (let i = 0; i < 200; i++) {
      const cur = L.active().find((q) => L.data.quests[q.id].kind === 'main');
      if (cur && cur.id === id && cur.step >= step) break;
      if (!cur && L.completions(id) > 0) break;
      L.debugStep();
    }
    if (L.hasFlag('unlock:horse')) this.name('Aqboz');
    this.quiet();
    this.hideClutter();
  },
  /** name the stallion, as the naming panel does */
  name(n) {
    const g = this.g;
    g.steed.name = n;
    g.logic.setBlob('horse.name', n);
  },
  /** finish every main quest step up to and including the end */
  finishAll() { this.progress('__none__'); },

  async afterSetup(item, view, M) {
    if (!item.keep) this.hideClutter();
    else this.clearChat();
    // golden frames and pure looks: the canvas only
    if (item.hud === false) this.trailer.hud(false);
  },

  // ============================================================== trailer
  trailer: {
    canvas() { return document.getElementById('game'); },
    hud(on) {
      // a class, not the root's visibility: the quiet HUD's readouts set their own visibility (src/ui/screen/css.ts)
      const ui = document.getElementById('ui');
      if (ui) { ui.style.visibility = on ? '' : 'hidden'; ui.classList.toggle('hud-off', !on); }
    },
    reset() {
      const g = window.__game;
      if (g) { g.rig.cine = null; g.input.script = null; }
    },
    card: { title: 'NALATI', sub: 'Grasslands', end: 'A steppe lived on horseback' },
    // card variants (trailer/card.js; recorded as `card-<name>`): `t30`, the polished cut's, is set in the game's own
    // title type (src/ui/screen/title.ts: Optima caps, cream and brass, the rule with its diamond), centred, with no
    // white flash, its tag line on a dark band so it reads over grass and sky
    cards: {
      t30: {
        hour: 17.6,
        html: '<div class="n-card"><div class="kick">A tale of the high steppe</div><h1>Nalati</h1><h2>Grasslands</h2>'
          + '<div class="tag">A herder, a horse and an eagle. A king who sleeps in gold under the hill.</div></div>',
        css: ' .tcard{font-family:Optima,"Avenir Next","Gill Sans",system-ui,sans-serif;color:#f8f1df;'
          + 'background:radial-gradient(ellipse 62% 54% at 50% 50%,rgba(10,14,30,.72),rgba(10,14,30,.4) 55%,rgba(10,14,30,0) 88%)}'
          + ' .tcard .n-card{display:flex;flex-direction:column;align-items:center;animation:tc-in .9s cubic-bezier(.2,1.1,.3,1) both}'
          + ' .tcard h1{font:500 min(9.6vw,17vh)/1 Optima,"Avenir Next",serif;letter-spacing:.3em;text-indent:.3em;text-transform:uppercase;margin:0;'
          + 'text-shadow:0 3px 18px rgba(0,0,0,.55)}'
          + ' .tcard h2{position:relative;font:600 min(2vw,3.6vh)/1 Optima,"Avenir Next",serif;letter-spacing:.56em;text-indent:.56em;text-transform:uppercase;'
          + 'margin:3.2vh 0 0;padding-top:3.2vh;border-top:2px solid #e6c780;width:min(46vw,82vh);text-align:center;text-shadow:0 2px 8px rgba(0,0,0,.7);animation:tc-fade .8s .3s both}'
          + ' .tcard h2::before{content:"";position:absolute;left:50%;top:-1.1vh;width:1.8vh;height:1.8vh;margin-left:-.9vh;transform:rotate(45deg);background:#e6c780}'
          + ' .tcard .kick{order:3;margin-top:2.6vh;color:#f3d998;font-weight:700;font-size:min(1.6vw,2.9vh);letter-spacing:.42em;text-indent:.42em;text-transform:uppercase;'
          + 'text-shadow:0 1px 3px #000,0 0 12px rgba(0,0,0,.8);animation:tc-fade .8s .5s both}'
          + ' .tcard .tag{order:4;margin-top:2.2vh;padding:.55em 1.4em;border-radius:6px;background:rgba(10,14,30,.6);font:italic 400 min(1.7vw,3vh)/1.4 Optima,serif;'
          + 'text-shadow:0 1px 3px rgba(0,0,0,.9);animation:tc-fade .8s .7s both}',
        async scene(M, A) {
          // the sky meadow at golden hour: the wild herd grazing under the striped peak, the lens drifting along them
          A.progress('mq_stones');
          A.weather('clear');
          A.fastWeather();
          A.clear();
          A.place(150, -104, Math.atan2(45, -31));
          const t0 = window.__media.frame, gy = A.g.world.ground(150, -100);
          M.cam({ pos: (f) => { const t = (f - t0) / 60; return [146 + t * 1.1, gy + 7 + t * 0.15, -96 + t * 0.5]; }, at: [196, gy + 6, -138], fov: 50 });
          await M.secs(1);
        },
      },
    },
    async cardScene(M, A) {
      A.hour(18.6);
      A.weather('clear');
      A.fastWeather();
      A.clear();
      A.ride(30, 150, Math.PI);
      const t0 = window.__media.frame;
      M.cam({ pos: (f) => { const t = (f - t0) / 60; return [34 - t * 0.6, 7 + t * 0.15, 158 + t * 0.4]; }, at: [20, 14, 60], fov: 44 });
      await M.secs(0.5);
    },
  },
};
