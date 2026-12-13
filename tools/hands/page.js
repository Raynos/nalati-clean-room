// The hands' replay, the page side (order 2.11a; V2-BUILD 7.16). Loaded after
// the media adapter, the probes' page and the screens' page (SCR.stage) into a
// game opened under ?media. It puts the rider where a line of the table can
// be done (on foot, in the saddle at a gait, in a fight, hurt, beside the
// horse, far from it, before a person), says where each of a phone's places
// is drawn, holds a pad as the browser hands one over, and reads what the
// game did. The machine (tools/hands/hands.mjs) does the input itself, as a
// thumb, a keyboard and a mouse, or a pad.
//
//   HANDS.setup()      the test rider: level 6 (two sabre moves), a bow, three
//                      kumis, the eagle; never killed; every press logged
//   HANDS.state(name)  put him in one of the states below
//   HANDS.at(what)     where a phone's place is drawn: { x, y, hit } or null
//   HANDS.read()       what the game shows now
//   HANDS.pad(i, on)   a pad's button down or up; HANDS.axes([..]) its sticks
(() => {
  const g = () => window.__game;
  const A = () => window.MEDIA_ADAPTER;
  const P = () => window.PROBE;
  const SPOT = { x: -26, z: 52, yaw: Math.PI };

  const HANDS = (window.HANDS = {
    log: [],
    async setup() {
      const G = g(), L = G.logic, a = A();
      // every button the game is handed, by its name, for the lines that are only placed yet
      const input = G.input;
      const press = input.press.bind(input);
      input.press = (b) => { HANDS.log.push(b); press(b); };
      // and what the last finger or button came down on, for a line that is not done
      document.addEventListener('pointerdown', (e) => { const t = e.target; HANDS.down = e.pointerType + ' on ' + (t && t.className && typeof t.className === 'string' ? t.className : t && t.tagName); }, true);
      // the test rider: two moves on the sabre, a bow, kumis, the eagle (each line needs its thing in hand)
      for (let i = 0; i < 40 && L.level < 6; i++) L.addXp(2000);
      L.setFlag('unlock:bow');
      L.add('bow_recurve', 1);
      L.equip('bow_recurve');
      L.add('kumis', 3);
      L.setFlag('unlock:eagle');
      if (G.eagle && 'unlocked' in G.eagle) G.eagle.unlocked = true;
      a.god(true);
      a._godFloor = 0.3;
      // a pad, as navigator.getGamepads hands one over: the standard mapping, seventeen buttons, two sticks
      window.__pad = { id: 'hands replay pad', index: 0, connected: true, mapping: 'standard', timestamp: 0,
        buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })), axes: [0, 0, 0, 0] };
      window.__padOn = false;
      Object.defineProperty(navigator, 'getGamepads', { value: () => (window.__padOn ? [window.__pad] : []), configurable: true });
      await P().frames(30);
      // the test rider's gifts (levels, moves, a bow) are no part of what is shown: their banners and lines go
      const h = G.hud;
      if (h.banners) { h.banners.length = 0; h.bannerT = 0; h.el.banner.className = 'h-banner'; h.el.feed.innerHTML = ''; }
      return HANDS.read();
    },
    /** a finger drawn where a touch lands (for the clip and the stills): a ring that stays while it is down */
    finger(x, y, on) {
      let f = document.getElementById('hands-finger');
      if (!f) {
        f = document.createElement('div');
        f.id = 'hands-finger';
        f.style.cssText = 'position:fixed;z-index:99999;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;pointer-events:none;'
          + 'border:3px solid rgba(255,255,255,0.95);background:rgba(255,236,170,0.35);box-shadow:0 0 0 2px rgba(0,0,0,0.45);display:none';
        document.body.appendChild(f);
      }
      f.style.left = x + 'px';
      f.style.top = y + 'px';
      f.style.display = on ? 'block' : 'none';
    },
    padOn(on) { window.__padOn = !!on; },
    pad(i, on) { const b = window.__pad.buttons[i]; b.pressed = !!on; b.value = on ? 1 : 0; },
    axes(v) { window.__pad.axes = v.slice(); },

    /** the rider put somewhere a line can be done */
    async state(name) {
      const G = g(), p = G.player, s = G.steed, a = A();
      a.stick(null);
      G.input.script = null;
      G.menus.close();
      G.hud.wayT = 0;
      a.clear();
      G.combat.enc.scan = () => {};
      p.hp = p.maxHp;
      p.stamina = p.maxStamina;
      p.crouching = false;
      if (p.hand === 'ranged') { p.hand = 'none'; p.human.hold('none'); p.draw = 0; }
      G.stance = 0;
      G.focus = null;
      G.calling = 0;
      const foot = (x, z, yaw) => {
        if (p.mounted) p.dismount();
        a.place(x, z, yaw);
        G.rig.yaw = yaw + Math.PI;
        G.rig.pitch = -0.12;
      };
      if (name === 'foot' || name === 'fight' || name === 'hurt') {
        foot(SPOT.x, SPOT.z, SPOT.yaw);
        // the horse well away, so his prompt is not up
        Object.assign(s, { x: SPOT.x + 30, z: SPOT.z + 30, speed: 0 });
        if (name === 'fight') { await P().frames(20); SCR.wolves(9, 3); }
        if (name === 'hurt') p.hp = p.maxHp * 0.5;
      } else if (name === 'bow') {
        foot(SPOT.x, SPOT.z, SPOT.yaw);
        Object.assign(s, { x: SPOT.x + 30, z: SPOT.z + 30, speed: 0 });
        await P().frames(4);
        G.input.tap('swap');
        await P().frames(30);
      } else if (name === 'beside') {
        foot(SPOT.x, SPOT.z, SPOT.yaw);
        Object.assign(s, { x: SPOT.x + 1.8, z: SPOT.z, y: G.world.ground(SPOT.x + 1.8, SPOT.z), yaw: SPOT.yaw, speed: 0, visible: true });
      } else if (name === 'far') {
        foot(SPOT.x, SPOT.z, SPOT.yaw);
        Object.assign(s, { x: SPOT.x + 25, z: SPOT.z + 20, y: G.world.ground(SPOT.x + 25, SPOT.z + 20), speed: 0, visible: true });
      } else if (name === 'stand' || name === 'canter' || name === 'gallop') {
        if (p.mounted) p.dismount();
        await P().frames(2);
        a.ride(SPOT.x, SPOT.z, SPOT.yaw);
        await P().frames(4);
        if (name !== 'stand') {
          a.stick({ moveY: 1 });
          await P().secs(1.5);
          if (name === 'gallop') { s.holding = true; await P().secs(1.2); }
          // the reins kept: the stick stays on, so he holds his gait while the line is done
        }
      } else if (name === 'person') {
        // before a person, near enough that their name shows over their head
        foot(36, 92, 0);
        await P().frames(10);
        const t = (G.people.tags || []).find((q) => !q.item && q.name);
        if (t) {
          const yaw = Math.atan2(t.x - 36, t.z - 92);
          const d = Math.hypot(t.x - 36, t.z - 92);
          const back = Math.max(0, d - 6);
          const x = 36 + Math.sin(yaw) * back, z = 92 + Math.cos(yaw) * back;
          foot(x, z, yaw);
          G.rig.pitch = -0.05;
        }
      }
      await P().frames(name === 'fight' ? 40 : 12);
      // a swing, a roll or a gesture from the line before is let finish
      for (let i = 0; i < 120 && (p.act || p.dashT > 0 || p.rollT > 0); i++) await P().frames(1);
      HANDS.log.length = 0;
      return HANDS.read();
    },

    /** where a phone's place is drawn, and whether a finger there lands on it */
    at(what) {
      const h = g().hud;
      let el = null;
      if (what === 'strike') el = h.strike.el;
      else if (what === 'badge') el = h.badge.el;
      else if (what === 'flask') el = h.flask.el;
      else if (what === 'prompt') el = h.el.prompt;
      else if (what === 'menu') el = h.el.menu;
      else if (what === 'eagle') el = h.el.eagle;
      else if (what.startsWith('pop:')) el = h.el.pop.querySelector(`button[data-m="${what.slice(4)}"]`);
      else if (what === 'name') el = [...document.querySelectorAll('.fl-tag.near .nm')].find((e) => e.textContent.trim() && e.getBoundingClientRect().width > 0 && Number(getComputedStyle(e.parentElement).opacity) > 0.5) || null;
      else el = (h.keys.find((k) => k.verb === what) || {}).el || null;
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      if (r.width <= 0 || cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) < 0.05) return { shown: false, el: what };
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      const top = document.elementFromPoint(x, y);
      return { shown: true, x: Math.round(x), y: Math.round(y), w: Math.round(r.width), hit: !!top && (top === el || el.contains(top)), word: (el.querySelector('.lbl, .txt') || el).textContent.trim().slice(0, 30) };
    },

    /** the prompt as the HUD draws it: its words, or null when it is down */
    prompt() {
      const e = g().hud.el.prompt;
      return e && e.classList.contains('on') ? e.querySelector('.txt').textContent.trim() : null;
    },
    read() {
      const G = g(), p = G.player, s = G.steed, hs = G.hs;
      const L = G.logic;
      return {
        mounted: !!p.mounted, act: !!p.act, dash: p.dashT > 0 || p.rollT > 0, crouching: !!p.crouching, blocking: !!p.blocking, draw: +(p.draw || 0).toFixed(2),
        vy: +(p.vy || 0).toFixed(2), grounded: !!p.body.grounded, sprinting: !!p.sprinting, hand: p.hand, hp: Math.round(p.hp), maxHp: Math.round(p.maxHp),
        speed: +Math.abs(s.speed).toFixed(2), holding: !!s.holding, cap: s.cap, gait: +s.gait.toFixed(2),
        cd: hs.skills.map((k) => (k ? +k.cd.toFixed(2) : null)), stance: G.stance, kumis: L.count('kumis'),
        whistled: +G.whistled.toFixed(2), time: +G.time.toFixed(2), calling: G.horseSense ? (G.horseSense.mind.coming ? 1 : 0) : +(G.calling || 0).toFixed(2),
        menu: G.menus.open, prompt: HANDS.prompt(), focus: G.focus ? (G.focus.def ? G.focus.def.id : 'x') + '@' + Math.round(G.focus.x) + ',' + Math.round(G.focus.z) : null,
        foes: G.combat.enc.actors.filter((q) => q.alive && q.aggro && !q.hidden).length, log: HANDS.log.slice(-12), down: HANDS.down || '', layout: G.hud.layout,
      };
    },
  });
})();
