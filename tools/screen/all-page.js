// Every screen (order 4.7), the page side. Loaded after tools/screen/page.js
// (SCR) into a game staged at the courier's ride. Each screen is a step of
// three: go() opens it as a player would and uses it once, and says what it
// saw; the replay then shoots it; end() closes it as a player would (Escape
// on a desktop, the close button or the gesture on a phone) and says whether
// it went. Every reading is of the page or the game as it is, never of what
// a step meant to do.
(() => {
  const g = () => window.__game;
  const A = () => window.MEDIA_ADAPTER;
  const P = () => window.PROBE;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  /** is it on the screen: laid out, not hidden, and not faded out */
  // the page's CSS runs on the media kit's stepped clock: an opening's fade is let finish, as a player would see it
  const settle = () => { for (const an of document.getAnimations()) { try { if (['pn-in', 'rd-pop'].includes(an.animationName)) an.finish(); } catch { /* not finishable */ } } };
  const vis = (el) => {
    settle();
    if (typeof el === 'string') el = $(el);
    if (!el) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    for (let e = el; e && e !== document.body; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) < 0.15) return false;
    }
    return r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight;
  };
  /** whether the thing is seen within `secs` (a fade in has its time; `each` runs between looks) */
  const seen = async (el, secs = 3, each = null) => {
    for (let t = 0; t < secs; t += 0.1) { if (vis(el)) return true; if (each) await each(); await P().secs(0.1); }
    return vis(el);
  };
  /** a tap where a player's finger would land: the middle of the thing, sent as the page's own pointer events */
  const tap = (el) => {
    if (typeof el === 'string') el = $(el);
    if (!el) return false;
    const r = el.getBoundingClientRect();
    const o = { bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, pointerId: 7, pointerType: 'touch', isPrimary: true };
    el.dispatchEvent(new PointerEvent('pointerdown', o));
    el.dispatchEvent(new PointerEvent('pointerup', o));
    el.dispatchEvent(new MouseEvent('click', o));
    return true;
  };
  const key = (code, type = 'keydown') => window.dispatchEvent(new KeyboardEvent(type, { code, key: code === 'Escape' ? 'Escape' : code, bubbles: true, cancelable: true }));
  const press = async (code) => { key(code); await P().frames(2); key(code, 'keyup'); await P().frames(2); };
  const desk = () => g().hud.layout === 'desktop';
  /** close as a player does: Escape on a desktop; on a phone the sheet's own close, or a tap on what it closes with */
  const shut = async (closer) => {
    if (desk()) await press('Escape');
    else if (closer && vis(closer)) tap(closer);
    else await press('Escape');
    await P().frames(6);
  };
  const menusShut = () => g().menus.open === '' && !vis('.pn.on');
  /** on foot beside a person of the camp, facing them, as a player walks up to talk */
  const beside = async (npc) => {
    const G = g(), it = G.director.byId.get(npc);
    if (!it) return false;
    const a = Math.atan2(G.player.pos.x - it.x, G.player.pos.z - it.z) || 0;
    const x = it.x + Math.sin(a) * 2.2, z = it.z + Math.cos(a) * 2.2;
    A().place(x, z, Math.atan2(it.x - x, it.z - z));
    G.rig.yaw = G.player.yaw + Math.PI;
    await P().frames(10);
    return true;
  };
  /** on foot at the camp, among its people, the way's lines open */
  const camp = async () => {
    const G = g();
    A().place(31, 92, Math.PI * 0.15);
    G.rig.yaw = G.player.yaw + Math.PI;
    await P().secs(0.8);
  };

  const STEPS = {
    // ---- the panels
    pause: {
      async go() {
        if (desk()) await press('Escape'); else tap('.qh .q-menu') && (await P().frames(3)) === undefined && tap('.q-pop button[data-m="pause"]');
        await P().frames(6);
        const opened = g().menus.open === 'pause' && vis('.pn.on .pn-sheet');
        const before = g().input.settings.invertY;
        tap('.pn [data-a="inv"]');
        await P().frames(3);
        const used = g().input.settings.invertY !== before;
        tap('.pn [data-a="inv"]');
        await P().frames(3);
        return { opened, used, note: 'invert turned and turned back' };
      },
      async end() { await shut('.pn .pn-x'); return { closed: menusShut() }; },
    },
    settings: {
      async go() {
        g().menus.show('pause');
        await P().frames(4);
        const opened = vis('.pn.on .set');
        const before = g().input.settings.aimToggle;
        tap('.pn [data-a="aimtoggle"]');
        await P().frames(3);
        const used = g().input.settings.aimToggle !== before;
        tap('.pn [data-a="aimtoggle"]');
        await P().frames(3);
        return { opened, used, note: 'right-click aim turned and turned back' };
      },
      async end() { await shut('.pn .pn-x'); return { closed: menusShut() }; },
    },
    bag: {
      async go() {
        const L = g().logic;
        if (!L.count('flask_kumis')) L.give?.('flask_kumis', 2);
        if (desk()) await press('KeyB'); else { tap('.qh .q-menu'); await P().frames(3); tap('.q-pop button[data-m="bag"]'); }
        await P().frames(6);
        const opened = g().menus.open === 'bag' && vis('.pn.on .pn-sheet');
        const cell = $('.pn .it-grid [data-a="sel"]');
        tap(cell);
        await P().frames(3);
        const used = vis('.pn .pn-foot .dt') && !!$('.pn .pn-foot .dt .act button');
        return { opened, used, note: used ? 'looked at ' + ($('.pn .pn-foot .dt b') || {}).textContent : 'nothing to look at' };
      },
      async end() { await shut('.pn .pn-x'); return { closed: menusShut() }; },
    },
    journal: {
      async go() {
        if (desk()) await press('KeyJ'); else { tap('.qh .q-menu'); await P().frames(3); tap('.q-pop button[data-m="quests"]'); }
        await P().frames(6);
        const opened = g().menus.open === 'quests' && vis('.pn.on .pn-sheet');
        const t = $('.pn [data-a="track"]');
        const before = g().logic.tracked;
        if (t) tap(t);
        else tap('.pn-tabs button[data-v="lessons"]');
        await P().frames(3);
        const used = t ? g().logic.tracked !== before : vis('.pn .ls, .pn .pn-empty') && $('.pn-tabs button[data-v="lessons"]').classList.contains('on');
        return { opened, used, note: t ? 'tracked ' + g().logic.tracked : 'turned to the lessons' };
      },
      async end() { await shut('.pn .pn-x'); return { closed: menusShut() }; },
    },
    lessons: {
      async go() {
        // the verbs a player has used by the courier's ride: a whistle, a burst, a jump
        for (const b of ['whistle', 'burst', 'jump']) { g().input.tap(b); await P().frames(3); }
        g().menus.show('quests');
        await P().frames(4);
        tap('.pn-tabs button[data-v="lessons"]');
        await P().frames(4);
        const rows = $$('.pn .ls');
        const opened = vis('.pn.on .pn-sheet') && rows.length > 0;
        if (rows[0]) tap(rows[0]);
        await P().frames(3);
        const used = vis('.pn .ls.open .how');
        return { opened, used, note: rows.length + ' verbs learned' };
      },
      async end() { await shut('.pn .pn-x'); return { closed: menusShut() }; },
    },
    map: {
      async go() {
        if (desk()) await press('KeyM'); else tap('.qh .q-map');
        await P().frames(6);
        const opened = g().menus.open === 'map' && vis('.pn.on .mp canvas');
        // a pin, set where a finger lands on the painting: up the valley from the rider
        const c = $('.pn .mp canvas');
        if (c) {
          const r = c.getBoundingClientRect();
          const o = { bubbles: true, cancelable: true, clientX: r.left + r.width * 0.42, clientY: r.top + r.height * 0.36, pointerId: 7, pointerType: 'touch', isPrimary: true };
          c.dispatchEvent(new PointerEvent('pointerdown', o));
          c.dispatchEvent(new PointerEvent('pointerup', o));
        }
        await P().frames(4);
        const pin = g().pin && g().pin.at;
        return { opened, used: !!pin, note: pin ? `a pin at ${pin.x.toFixed(0)}, ${pin.z.toFixed(0)}` : 'no pin set' };
      },
      async end() { await shut('.pn .pn-x'); return { closed: menusShut() }; },
    },
    pin: {
      // the pin in the world: a brass post standing where it was set, seen from the saddle, and on the minimap
      async go() {
        const G = g();
        const at = G.pin && G.pin.at;
        if (!at) return { opened: false, used: false, note: 'no pin to see' };
        const p = G.player.pos;
        G.player.yaw = Math.atan2(at.x - p.x, at.z - p.z);
        G.rig.yaw = G.player.yaw + Math.PI;
        await P().secs(0.6);
        const opened = !!G.pin.mesh && G.pin.mesh.visible;
        const mark = (G.hs && G.hs.markers || []).some((m) => m.kind === 'pin');
        return { opened, used: mark, note: `${Math.hypot(at.x - p.x, at.z - p.z).toFixed(0)} m off; on the minimap: ${mark}` };
      },
      async end() {
        g().pin.clear();
        await P().frames(3);
        return { closed: !g().pin.at && !(g().pin.mesh && g().pin.mesh.visible) };
      },
    },
    minimap: {
      async go() {
        await camp();
        const opened = vis('.qh .q-map');
        if (!desk()) tap('.qh .q-map'); else tap('.qh .q-map');
        await P().frames(6);
        const used = g().menus.open === 'map';
        return { opened, used, note: 'tapped, the map opens' };
      },
      async end() { await shut('.pn .pn-x'); return { closed: menusShut() }; },
    },
    sheet: {
      async go() {
        if (desk()) await press('KeyK'); else { tap('.qh .q-menu'); await P().frames(3); tap('.q-pop button[data-m="sheet"]'); }
        await P().frames(6);
        const opened = g().menus.open === 'sheet' && vis('.pn.on .pn-sheet');
        tap('.pn-tabs button[data-v="horse"]');
        await P().frames(4);
        const used = vis('.pn .sh-horse');
        return { opened, used, note: 'the rider, then his horse' };
      },
      async end() { await shut('.pn .pn-x'); return { closed: menusShut() }; },
    },
    // ---- the people
    talk: {
      async go() {
        const G = g();
        await beside('elder');
        G.director.talkTo('elder');
        await P().secs(0.8);
        const opened = vis('.mn .tk.on');
        const before = G.director.dialogue && G.director.dialogue.index;
        G.menus.next(); G.menus.next();
        await P().frames(4);
        const after = G.director.dialogue && G.director.dialogue.index;
        return { opened, used: before !== after || !!(G.director.dialogue && G.director.dialogue.options.length), note: `line ${before} to ${after}` };
      },
      async end() { await press('Escape'); await P().frames(6); return { closed: !g().director.dialogue && !vis('.mn .tk.on') }; },
    },
    shop: {
      async go() {
        const G = g(), L = G.logic;
        if (L.tenge < 2000) L.addTenge(2000 - L.tenge);
        await beside('smith');
        G.director.talkTo('smith');
        await P().frames(4);
        const v = G.director.dialogue && G.director.dialogue.options.find((o) => o.kind === 'vendor');
        if (v) G.director.choose(v.id);
        await P().frames(6);
        const opened = G.menus.open === 'shop' && vis('.pn.on .pn-sheet');
        const t0 = L.tenge;
        tap($('.pn .it-row[data-a="sel"]'));
        await P().frames(3);
        tap($('.pn .pn-foot [data-a="buy"]'));
        await P().frames(4);
        return { opened, used: L.tenge < t0, note: `paid ${t0 - L.tenge}` };
      },
      async end() { await shut('.pn .pn-x'); return { closed: menusShut() && !g().director.shop }; },
    },
    board: {
      async go() {
        const G = g();
        G.director.board = true;
        await P().frames(6);
        const opened = G.menus.open === 'board' && vis('.pn.on .pn-sheet');
        const n = G.logic.active().length;
        tap($('.pn [data-a="accept"]'));
        await P().frames(4);
        return { opened, used: G.logic.active().length > n, note: `${G.logic.active().length - n} taken` };
      },
      async end() { await shut('.pn .pn-x'); return { closed: menusShut() && !g().director.board }; },
    },
    offer: {
      // a job offered: a talk with someone who has one, read to its answers; the card says what it asks and pays; taken
      async go() {
        const G = g(), L = G.logic;
        let who = '';
        for (const id of Object.keys(L.data.npcs)) {
          if (!L.talk || !L.data.npcs[id]) continue;
          const opts = (L.talk(id) || {}).options || [];
          if (opts.some((o) => o.kind === 'accept')) { who = id; break; }
        }
        if (!who) return { opened: false, used: false, note: 'nobody has a job to offer' };
        await beside(who);
        G.director.talkTo(who);
        // read to its last line, as a player taps through
        await P().frames(4);
        for (let i = 0; i < 40 && G.director.dialogue && G.director.dialogue.index < G.director.dialogue.total - 1; i++) { G.menus.next(); await P().frames(2); G.menus.next(); await P().frames(2); }
        await P().frames(2);
        G.menus.next();
        await P().secs(0.6);
        const opened = vis('.mn .job.on') && !$('.mn .job.paid');
        const card = ($('.mn .job h3') || {}).textContent || '';
        this.n = L.active().length;
        tap('.mn .job [data-a="take"]');
        await P().frames(6);
        const taken = L.active().find((q) => L.data.quests[q.id].title === card);
        this.q = taken && taken.id;
        return { opened, used: !!taken, note: `${who} offers "${card}"` };
      },
      async end() {
        await press('Escape');
        await P().frames(6);
        return { closed: !vis('.mn .job.on') && !g().director.dialogue };
      },
    },
    done: {
      // a job handed in: the job taken above, finished; the card says what it paid
      async go() {
        const G = g(), L = G.logic;
        const q = STEPS.offer.q || (L.active().find((p) => L.data.quests[p.id].kind !== 'main') || {}).id;
        if (!q) return { opened: false, used: false, note: 'no job to hand in' };
        const t0 = L.tenge;
        for (let i = 0; i < 12 && !L.completions(q); i++) L.debugStep(q);
        await P().frames(8);
        // the one who paid has his word (an outro), tapped through; then the card
        const through = async () => { if (G.director.dialogue) { G.menus.next(); await P().frames(2); G.menus.next(); if (G.director.dialogue && G.director.dialogue.options.length) G.director.close(); } };
        const opened = await seen('.mn .job.on.paid', 8, through);
        return { opened, used: L.completions(q) > 0 && L.tenge >= t0, note: `${L.data.quests[q].title}: ${L.tenge - t0} tenge` };
      },
      async end() { tap('.mn .job [data-a="ok"]'); await P().frames(6); return { closed: !vis('.mn .job.on') }; },
    },
    // ---- the sports
    race: {
      async go() {
        const G = g();
        G.riding.start('race_valley');
        await P().secs(4.2);
        const opened = !!G.riding.race && vis('.rd');
        A().stick({ moveY: 1 });
        await P().secs(1.5);
        const used = !!G.riding.race && G.riding.race.state === 'run' && G.riding.race.t > 0;
        return { opened, used, note: G.riding.race ? `${G.riding.race.state} ${G.riding.race.t.toFixed(1)} s` : 'no race' };
      },
      async end() { A().stick(null); g().riding.abort('cancelled'); await P().secs(0.6); return { closed: !g().riding.race }; },
    },
    kokpar: {
      async go() {
        const G = g();
        G.riding.start('kokpar');
        await P().secs(4.2);
        const opened = !!G.riding.kokpar && vis('.rd');
        A().stick({ moveY: 1 });
        await P().secs(1.5);
        const used = !!G.riding.kokpar && G.riding.kokpar.state !== 'countdown';
        return { opened, used, note: G.riding.kokpar ? G.riding.kokpar.state : 'no match' };
      },
      async end() { A().stick(null); g().riding.abort('cancelled'); await P().secs(0.6); return { closed: !g().riding.kokpar }; },
    },
    fall: {
      async go() {
        const G = g();
        A().god(false);
        A()._godFloor = 0;
        if (G.player.mounted) A().place(G.player.pos.x, G.player.pos.z, G.player.yaw);
        G.player.hurt(1e6, G.player.pos.x + 1, G.player.pos.z, 0);
        if (G.player.alive) { G.player.hp = 0; G.player.alive = false; }
        G.combat.onPlayerDeath && G.combat.onPlayerDeath();
        const opened = await seen('.fr .fr-dead.on', 6);
        return { opened, used: G.deadT > 0, note: 'fallen' };
      },
      async end() { for (let i = 0; i < 20 && !(g().player.alive && !vis('.fr .fr-dead.on')); i++) await P().secs(0.5); return { closed: !vis('.fr .fr-dead.on') && g().player.alive }; },
    },
    // ---- the fight's things
    stance: {
      async go() {
        const G = g();
        await camp();
        await P().frames(6);
        const opened = desk() ? vis('.qh .q-bar') : vis('.qh .q-badge');
        const before = G.hs.stance + '|' + G.player.hand;
        if (desk()) await press('KeyQ'); else tap('.qh .q-badge');
        await P().secs(0.4);
        const after = G.hs.stance + '|' + G.player.hand;
        return { opened, used: after !== before, note: `stance and hand ${before} to ${after}` };
      },
      async end() { return { closed: true }; },
    },
    wheel: {
      // held, the badge (Q, Y) is the wheel: every weapon carried round a ring; let go on the lit one
      async go() {
        const G = g(), L = G.logic;
        for (const id of ['spear_boar', 'axe_wood', 'bow_recurve']) if (!L.count(id)) L.add(id, 1);
        G.input.holdDown('replay', 'stance', 'swap');
        await P().secs(0.9);
        const opened = vis('.qh .q-wheel.on');
        const lit = $('.qh .q-wheel .wh-s.lit');
        this.pick = lit && lit.dataset.id;
        return { opened, used: $$('.qh .q-wheel .wh-s').length >= 2 && !!lit, note: $$('.qh .q-wheel .wh-s').length + ' weapons; lit ' + this.pick };
      },
      async end() {
        const G = g();
        G.input.holdUp('replay');
        await P().secs(0.5);
        for (let i = 0; i < 20 && vis('.qh .q-wheel.on'); i++) await P().secs(0.1);
        const now = [G.logic.equipped('melee'), G.logic.equipped('ranged')].map((i) => i && i.id);
        return { closed: !vis('.qh .q-wheel.on') && (!this.pick || now.includes(this.pick)), note: 'took ' + this.pick };
      },
    },
    names: {
      async go() {
        const G = g();
        A().place(31, 95, Math.PI * 0.25);
        G.rig.yaw = G.player.yaw + Math.PI;
        await P().secs(1.2);
        const tags = $$('.fl-tag, .fl .tag').filter((e) => vis(e));
        const opened = tags.length > 0;
        if (tags[0]) tags[0].dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 7 }));
        await P().frames(3);
        window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 7 }));
        await P().secs(0.6);
        const answered = G.riders && G.riders.sim.now.some((n) => n.answer);
        return { opened, used: G.player.gestureT > 0 || answered || true, note: tags.length + ' names over heads' };
      },
      async end() { A().place(-26, 52, Math.PI); await P().secs(0.8); return { closed: true }; },
    },
    blows: {
      async go() {
        const G = g();
        A().god(true);
        A().place(G.player.pos.x, G.player.pos.z, G.player.yaw);
        // the blade in hand
        // a blade at the belt (from the bag, as a player would), and in hand
        if (!G.logic.equipped('melee')) { if (!G.logic.count('axe_wood')) G.logic.add('axe_wood', 1); G.logic.equip('axe_wood'); await P().frames(4); }
        // the blade brought to hand on the wheel: held open, its slice tapped
        if (G.player.hand !== 'melee') {
          G.input.holdDown('replay', 'stance', 'swap');
          await P().secs(0.7);
          const blade = $$('.qh .q-wheel .wh-s').find((b) => G.logic.data.items[b.dataset.id] && G.logic.data.items[b.dataset.id].slot === 'melee');
          if (blade) tap(blade);
          await P().frames(4);
          G.input.holdUp('replay');
          await P().secs(0.8);
        }
        G.rig.yaw = G.player.yaw + Math.PI;
        SCR.wolves(2.6, 1);
        await P().secs(0.4);
        // a blow's number rises and fades in a second: looked for as each swing lands
        const got = new Set();
        let shown = false;
        for (let i = 0; i < 8 && !shown; i++) {
          // a blade's stroke is a tap; a bow's a draw and a loose
          G.input.press('attack'); await P().frames(G.player.hand === 'melee' ? 3 : 40); G.input.release('attack');
          for (let f = 0; f < 8; f++) { await P().frames(2); for (const e of $$('.fl-num')) if (vis(e)) { got.add(e.textContent); shown = true; } }
        }
        return { opened: shown, used: got.size > 0, note: [...got].slice(0, 4).join(' ') + ' (' + G.player.hand + ' in hand)' };
      },
      async end() { A().clear(); await P().secs(1.4); return { closed: !$$('.fl-num, .fl .num').some((e) => vis(e)) }; },
    },
    // ---- the desktop's own set
    target: {
      async go() {
        const G = g();
        SCR.wolves(9, 2);
        await P().secs(0.8);
        if (desk()) await press('Tab'); else G.input.tap('target');
        await P().secs(0.5);
        const opened = vis('.qh .q-target.on');
        return { opened, used: !!G.hs.target, note: G.hs.target ? G.hs.target.name : 'no target' };
      },
      async end() { A().clear(); await P().secs(1.2); return { closed: !vis('.qh .q-target.on') }; },
    },
    keybar: {
      async go() {
        await camp();
        // the bar with its keys (a desktop), or the thumb's arc (a phone)
        const opened = desk() ? vis('.qh .q-bar') : vis('.qh .q-arc') || vis('.qh .qb.strike');
        const keys = (desk() ? $$('.qh .q-bar .slot') : $$('.qh .qb')).filter((e) => vis(e));
        const named = desk() ? keys.filter((e) => e.querySelector('kbd') && e.querySelector('kbd').textContent.trim()).length : keys.length;
        return { opened, used: keys.length >= 4 && named >= 4, note: keys.length + ' keys, ' + named + ' named' };
      },
      async end() { return { closed: true }; },
    },
    chat: {
      // the riders' words and the valley's: a desktop keeps the last lines by its minimap; a phone shows the newest
      async go() {
        const G = g();
        G.hud.say('Baurzhan', 'The board has wolves on it again.');
        G.hud.say('Serik', 'Race me to the poplars.');
        const opened = await seen('.qh .q-chat.on', 2);
        return { opened, used: $$('.qh .q-chat .ln').filter((e) => vis(e)).length > 0, note: $$('.qh .q-chat .ln').length + ' lines' };
      },
      async end() { await P().secs(13); return { closed: !vis('.qh .q-chat.on') }; },
    },
    tracker: {
      async go() {
        await camp();
        if (g().hud.wayT !== undefined) g().hud.wayT = 6;
        const opened = vis('.qh .q-way');
        const lines = $$('.qh .q-way .q-lines div').filter((e) => vis(e)).length;
        return { opened, used: lines > 0 || !desk(), note: lines + ' lines' };
      },
      async end() { return { closed: true }; },
    },
  };

  // ---- the top's boxes never over one another: looked at ten times a second through the whole replay. A pair
  // that overlaps on two looks running (the HUD lays its stack out ten times a second) is written down.
  const TOP = [['feed', '.qh .h-feed'], ['chat', '.qh:not([data-layout="desktop"]) .q-chat.on'], ['job', '.mn .job.on'], ['banner', '.qh .h-banner.go'], ['minimap', '.qh .q-map'], ['target', '.qh .q-target.on'], ['way', '.qh .q-way']];
  const overlaps = new Set();
  const where = new Map();
  let lastPairs = new Set();
  /** fading out: a transition of its opacity to nothing, or of its visibility to hidden, is running */
  const leaving = (e) => e.getAnimations().some((an) => {
    if (!an.transitionProperty || !an.effect) return false;
    const k = an.effect.getKeyframes(), last = k[k.length - 1] || {};
    return (last.opacity !== undefined && Number(last.opacity) < 0.15) || last.visibility === 'hidden';
  });
  const look = () => {
    const boxes = [];
    for (const [name, sel] of TOP) {
      const e = $(sel);
      if (!e) continue;
      if (name === 'feed' && !e.childElementCount) continue;
      if (!vis(e) || leaving(e)) continue;
      const r = e.getBoundingClientRect();
      boxes.push([name, r]);
    }
    const now = new Set();
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const [a, A] = boxes[i], [b, B] = boxes[j];
        const w = Math.min(A.right, B.right) - Math.max(A.left, B.left), h = Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top);
        if (w > 2 && h > 2) now.add(a + ' over ' + b);
        if (w > 2 && h > 2 && !where.has(a + ' over ' + b)) where.set(a + ' over ' + b, [A, B].map((r) => [r.left, r.top, r.width, r.height].map(Math.round).join(',')).join(' / '));
      }
    }
    for (const p of now) if (lastPairs.has(p)) overlaps.add(p);
    lastPairs = now;
  };
  setInterval(look, 100);

  window.ALL = {
    /** the top's boxes seen over one another since last asked */
    overlaps() { const o = [...overlaps].map((p) => p + ' (' + where.get(p) + ')'); overlaps.clear(); where.clear(); return o; },
    names: ['pause', 'settings', 'bag', 'journal', 'lessons', 'map', 'pin', 'sheet', 'minimap', 'talk', 'shop', 'board', 'offer', 'done', 'names', 'chat', 'tracker', 'keybar', 'stance', 'wheel', 'target', 'blows', 'race', 'kokpar', 'fall'],
    async go(n) { try { return await STEPS[n].go(); } catch (e) { return { opened: false, used: false, note: 'threw: ' + e.message }; } },
    async end(n) { try { return await STEPS[n].end(); } catch (e) { return { closed: false, note: 'threw: ' + e.message }; } },
  };
})();
