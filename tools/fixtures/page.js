// Door fixtures, the page side (order 1.8). Loaded after the media adapter
// into a game booted under ?media with V1's ?fresh, ?hour and ?level. It
// reaches the game only through window.__game, as the bot does, and sets a
// door fixture (tools/fixtures/fixtures.json) from outside:
//
//   1. the step: the main quest brought to it by the game's own
//      logic.debugStep(), so the level, rewards, flags and unlocks are the
//      ones a player holds there; a side quest accepted, a happening
//      started, through the game's own logic;
//   2. the level (at least the fixture's, as V1's ?level does), the gear it
//      names, the flags it names, the hour (V1's ?hour, held again after the
//      steps);
//   3. the place: the game's own travel(), which goes through open ground
//      (docs/SAVES.md), into a barrow room if it names one; then mounted or
//      on foot, the horse beside or waiting outside the barrow;
//   4. the set-up a set piece needs, through the game's own calls: a race or
//      kokpar started and run through its countdown, the herd spooked, the
//      Khan brought back out on the steppe as the game brings him back after
//      a fall (his slot's carryAbroad);
//   5. the actors: the game's own spawn groups are let fill (they scan four
//      times a second); a kind still missing after `wait` seconds is spawned
//      at the fixture's spot, and named in `ensured`;
//   6. settled for half a second, any conversation the steps queued closed,
//      the HUD's banners cleared; then the frame pump is frozen. That is the
//      first frame, and FIX.apply hands back its state.
(() => {
  const g = () => window.__game;
  const H = () => window.__media;
  const A = () => window.MEDIA_ADAPTER;
  const log = [];

  // ------------------------------------------------ frames on the fixed clock
  let waiters = [];
  let runLeft = 0;
  function post() {
    if (runLeft > 0 && --runLeft === 0) H().freeze();
    const w = waiters;
    waiters = [];
    for (const it of w) if (--it.n <= 0) it.ok(); else waiters.push(it);
  }
  if (!H().post || !H().post.__fix) {
    const old = H().post;
    const hook = (f) => { if (old) old(f); post(); };
    hook.__fix = true;
    H().post = hook;
  }
  const frames = (n) => new Promise((ok) => { waiters.push({ n, ok }); });
  async function until(test, secs) {
    for (let i = 0; i < secs * 60; i++) {
      if (test()) return true;
      await frames(1);
    }
    return test();
  }

  // ------------------------------------------------ what happened: the game's events
  function hook() {
    const G = g();
    if (G.__fixHooked) return;
    G.__fixHooked = true;
    const emit = G.bus.emit.bind(G.bus);
    G.bus.emit = (type, p) => {
      const d = {};
      if (p && typeof p === 'object') {
        for (const [k, v] of Object.entries(p)) {
          if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') d[k] = v;
          else if (v && typeof v === 'object' && typeof v.id === 'string') d[k] = v.id;
        }
      }
      log.push({ f: H().frame, e: type, d });
      return emit(type, p);
    };
    const host = G.combat.enc.host;
    const cue = host.onCue;
    host.onCue = (a, name, x, z) => { log.push({ f: H().frame, e: 'cue', d: { enemy: a.def.id, name } }); return cue ? cue.call(host, a, name, x, z) : undefined; };
    const rh = G.riding.host;
    const hc = rh.onHerdCue;
    rh.onHerdCue = (name, i, x, z) => { if (name === 'stampede') log.push({ f: H().frame, e: 'herd', d: { name } }); return hc ? hc.call(rh, name, i, x, z) : undefined; };
  }

  // ------------------------------------------------ the steps
  const mainKey = () => {
    const L = g().logic;
    const p = L.active().find((q) => L.data.quests[q.id].kind === 'main');
    return p ? p.id + ':' + p.step : 'none';
  };
  /** bring the main quest to `key` (quest:step) through the game's own debugStep */
  function toStep(key) {
    const L = g().logic;
    const [id, s] = key.split(':');
    const step = Number(s);
    for (let i = 0; i < 200; i++) {
      const cur = L.active().find((q) => L.data.quests[q.id].kind === 'main');
      if (cur && cur.id === id && cur.step >= step) break;
      if (!cur && L.completions(id) > 0) break;
      L.debugStep();
    }
    if (mainKey() !== key) throw new Error(`the main quest reached ${mainKey()}, not ${key}`);
    if (L.hasFlag('unlock:horse')) A().name('Aqboz');
  }

  // ------------------------------------------------ the place
  const ground = (x, z, room) => {
    const G = g();
    const fy = { antechamber: -6, hall_forty: -7, ossuary: -7, chasm: -9, guardian_vault: -10, gold_chamber: -10 };
    return room ? fy[room] ?? -7 : G.world.ground(x, z);
  };
  async function place(fx) {
    const G = g(), p = G.player, s = G.steed, gr = fx.ground;
    const room = gr.room || '';
    const face = gr.face || [gr.x, gr.z - 1];
    const yaw = Math.atan2(face[0] - gr.x, face[1] - gr.z);
    if (room) G.world.props.setBarrowOpen(true, true);
    await until(() => !G.fading, 3);
    G.travel({ x: gr.x, y: ground(gr.x, gr.z, room), z: gr.z, yaw, room: room || null });
    if (!(await until(() => !G.fading && (p.room || '') === room, 4))) throw new Error('travel did not land in room "' + room + '"');
    p.yaw = yaw;
    G.rig.yaw = yaw + Math.PI;
    G.rig.pitch = -0.1;
    if (room) { s.x = 112; s.z = 70; }
    else if (fx.mounted) { s.x = p.pos.x; s.z = p.pos.z; }
    else {
      // the horse a few strides off to the side and behind, out of mount range
      s.x = p.pos.x + Math.cos(yaw) * 4.2 - Math.sin(yaw) * 2.5;
      s.z = p.pos.z - Math.sin(yaw) * 4.2 - Math.cos(yaw) * 2.5;
    }
    s.y = G.world.ground(s.x, s.z);
    s.yaw = yaw;
    s.speed = 0;
    if (fx.mounted) {
      if (!p.canRide) throw new Error('mounted, but the horse is not unlocked at ' + fx.step);
      p.mount();
      p.yaw = yaw;
    }
  }

  // ------------------------------------------------ the set-ups
  const near = (x, z, px, pz) => Math.hypot(x - px, z - pz);
  const SET = {
    /** a race, the courier ride or kokpar, started at its post and run through its countdown */
    async activity(fx, o) {
      const R = g().riding;
      if (!R.start(o.id)) throw new Error('the activity ' + o.id + ' would not start');
      const ok = await until(() => (R.race && R.race.state === 'run') || (R.kokpar && R.kokpar.state === 'play'), 12);
      if (!ok) throw new Error('the activity ' + o.id + ' did not get past its countdown');
    },
    /** a happening, started as the game starts one (logic.startHappening, then the host's banner) */
    async happening(fx, o) {
      const G = g();
      const L = G.logic;
      if (!L.startHappening(o.id)) throw new Error('the happening ' + o.id + ' would not start (phase ' + G.world.sky.phase + ', state ' + L.questState(L.data.happenings[o.id].quest) + ')');
      G.happenings.host.onHappening?.(L.data.happenings[o.id], o.id);
    },
    /** a side quest taken */
    async accept(fx, o) {
      if (!g().logic.accept(o.id)) throw new Error('the quest ' + o.id + ' could not be taken');
    },
    /** the herd spooked from behind it (the game's own stampede, as a storm or a wolf spooks it) */
    async stampede(fx, o) {
      const G = g();
      const h = G.riding.herd;
      G.riding.stampede(o.x, o.z, o.strength ?? 1);
      await until(() => h.runners >= (o.runners ?? 20), o.secs ?? 3);
    },
    /**
     * the Khan out on the steppe, as the game brings him back after a fall with the mound broken: his slot's
     * carryAbroad and its wound (encounters.ts addActor), with khan:wake and khan:phase2 set
     */
    async khan(fx, o) {
      const G = g();
      const L = G.logic;
      for (const f of ['khan:wake', 'khan:phase2']) if (!L.hasFlag(f)) L.setFlag(f);
      const st = G.combat.enc.groupById.get('b_khan');
      const slot = st.slots[0];
      slot.carryAbroad = true;
      slot.carryHp = 1e9; // stands in for "whole"; the wound below is the fixture's
      const ok = await until(() => !!slot.actor, 3);
      if (!ok) throw new Error('the Khan did not come back out on the steppe');
      const a = slot.actor;
      a.hp = Math.max(1, a.maxHp * o.hp);
      log.push({ f: H().frame, e: 'set', d: { khanHp: +(a.hp / a.maxHp).toFixed(3), phase: a.phase } });
    },
    /**
     * a job of the corner (order 2.3), begun as order 4.2 will begin it: Game.startJob stages the corner's cast and
     * lends the rider Marat's mare. A `before` set-up: the mare must be his to sit before he is placed in the saddle.
     */
    async job(fx, o) {
      const G = g();
      await G.startJob(o.id ?? 'corner', { seed: o.seed ?? 1, via: o.via });
      if (G.player.mounted) G.player.dismount();
    },
    /** the job's beat begins now, with the rider placed: what a retry puts back is this frame */
    async beat() {
      const J = g().job ?? g().flock;
      if (!J) throw new Error('no job has been begun');
      J.job.begin();
    },
  };

  // ------------------------------------------------ the actors
  /** how many of one need are there: { have, list } */
  function count(need, fx) {
    const G = g(), p = G.player.pos, room = G.player.room || '';
    const r = need.r ?? 40;
    if (need.enemy || need.archetype) {
      const list = G.combat.enc.actors.filter((a) => a.alive && (a.room || '') === room
        && (need.enemy ? a.def.id === need.enemy : a.def.archetype === need.archetype) && near(a.x, a.z, p.x, p.z) <= r);
      return { have: list.length, list };
    }
    if (need.herd) {
      const h = G.riding.herd;
      let n = 0;
      let run = 0;
      for (let i = 1; i < h.n; i++) {
        if (!h.active[i] || near(h.x[i], h.z[i], p.x, p.z) > r) continue;
        n++;
        if (h.state[i] === 3) run++;
      }
      return { have: need.running ? Math.min(n, run) : n, n, run };
    }
    if (need.stallion) {
      const s = G.riding.stallion;
      return { have: s.visible && G.riding.phase === 'approach' && near(s.x, s.z, p.x, p.z) <= r ? 1 : 0, phase: G.riding.phase };
    }
    if (need.rivals) {
      const R = G.riding;
      const list = R.kokpar ? R.kokpar.rivals : R.race ? R.rivals : [];
      return { have: list.filter((v) => near(v.x, v.z, p.x, p.z) <= r).length };
    }
    if (need.race) {
      const R = G.riding;
      const v = R.race || R.kokpar;
      return { have: v && (v.state === 'run' || v.state === 'play') && (!R.race || R.race.id === need.race) ? 1 : 0 };
    }
    if (need.goat) {
      const k = G.riding.kokpar;
      return { have: k && near(k.carcass.x, k.carcass.z, p.x, p.z) <= r ? 1 : 0 };
    }
    if (need.flock) {
      const J = G.job ?? G.flock;
      return { have: J ? J.job.sheep.filter((a) => !a.out && near(a.x, a.z, p.x, p.z) <= r).length : 0 };
    }
    if (need.wolf) {
      const J = G.job ?? G.flock;
      return { have: J && J.job.wolfState === (need.wolf === 'lying' ? 'lie' : need.wolf) && near(J.job.wolf.x, J.job.wolf.z, p.x, p.z) <= r ? 1 : 0 };
    }
    if (need.mares) {
      // the move down's herd (order 7.5): its mares and foals still on the move
      const M = G.move;
      return { have: M ? M.job.moving.filter((h) => near(h.animal.x, h.animal.z, p.x, p.z) <= r).length : 0 };
    }
    if (need.storm) {
      const at = need.at || [p.x, p.z];
      const v = G.weather.intensityAt(at[0], at[1]);
      return { have: v >= need.storm ? 1 : 0, v };
    }
    return { have: 0 };
  }
  const label = (n) => (n.storm ? 'storm' + (n.at ? ` at (${n.at})` : '') : '') || n.enemy || n.archetype || (n.herd ? 'herd' + (n.running ? ' at a run' : '') : n.stallion ? 'the stallion' : n.rivals ? 'rivals' : n.race ? n.race + ' running' : n.goat ? 'the goat' : n.flock ? 'sheep of the flock' : n.mares ? 'mares of the move' : n.wolf ? 'wolf ' + n.wolf : n.storm ? 'storm' : '?');
  const want = (n) => n.count ?? n.herd ?? n.flock ?? n.mares ?? (n.rivals || 1);

  /** spawn what the game's own groups did not bring */
  function ensure(fx) {
    const G = g(), out = [];
    for (const n of fx.actors) {
      if (!n.enemy) continue;
      const c = count(n, fx);
      const at = n.at || [fx.ground.x, fx.ground.z];
      for (let i = c.have; i < want(n); i++) {
        const ang = i * 2.4;
        const a = G.combat.enc.spawn(n.enemy, at[0] + Math.sin(ang) * (i ? 2 : 0), at[1] + Math.cos(ang) * (i ? 2 : 0), { room: fx.ground.room || '' });
        if (a) out.push(n.enemy);
      }
    }
    return out;
  }

  // ------------------------------------------------ the first frame
  function state(fx, ensured) {
    const G = g(), p = G.player, L = G.logic;
    const actors = fx.actors.map((n) => {
      const c = count(n, fx);
      const need = `${want(n)} ${label(n)} within ${n.r ?? 40} m`;
      let got = `${c.have} ${label(n)}`;
      if (c.list) {
        const hid = c.list.filter((a) => a.hidden).length;
        const d = c.list.map((a) => near(a.x, a.z, p.pos.x, p.pos.z));
        if (d.length) got += ` at ${Math.min(...d).toFixed(0)}-${Math.max(...d).toFixed(0)} m${hid ? `, ${hid} hidden` : ''}`;
      }
      if (n.herd) got += ` (${c.n} near, ${c.run} running)`;
      if (n.storm) got += ` (${c.v.toFixed(2)})`;
      return { need, got, ok: c.have >= want(n) };
    });
    const control = {
      dead: !p.alive,
      conversation: !!G.director.dialogue,
      panel: G.menus.open || '',
      card: G.front.open || '',
      fade: !!G.fading,
      held: !!(p.frozen || G.frozen || p.bronc),
      blocked: !!G.input.blocked,
      paused: !!G.paused,
    };
    return {
      step: mainKey(), level: L.level, hour: G.world.sky.hour, phase: G.world.sky.phase, frame: H().frame,
      player: { x: p.pos.x, y: p.pos.y, z: p.pos.z, room: p.room || '', mounted: p.mounted, hp: Math.round(p.hp), maxHp: p.maxHp },
      actors, ensured, control, events: log.slice(-40),
    };
  }

  const FIX = (window.FIX = {
    log,
    async apply(fx) {
      const G = g(), L = G.logic, ad = A();
      FIX.at = 'start';
      hook();
      H().fast = true;
      G.menus.close();
      ad.quiet();
      G.rig.cine = null;
      FIX.at = 'step';
      toStep(fx.step);
      G.world.sky.hour = fx.hour;
      for (const o of fx.before || []) await SET[o.do](fx, o);
      if (fx.level) while (L.level < fx.level && L.xpToNext > 0) L.addXp(L.xpToNext);
      for (const id of fx.equip || []) { if (!L.count(id)) L.add(id); L.equip(id); }
      for (const f of fx.flags || []) if (!L.hasFlag(f)) L.setFlag(f);
      G.world.sky.hour = fx.hour;
      ad.quiet();
      FIX.at = 'place';
      await place(fx);
      if (fx.weather) ad.weather(fx.weather);
      FIX.at = 'setup';
      for (const o of fx.setup || []) await SET[o.do](fx, o);
      FIX.at = 'actors';
      // the game's own groups first; then whatever is still missing
      await until(() => fx.actors.every((n) => count(n, fx).have >= want(n)), fx.wait ?? 2);
      const ensured = ensure(fx);
      FIX.at = 'settle';
      await frames(30);
      ad.quiet();
      ad.hideClutter();
      G.player.hp = G.player.maxHp;
      await frames(2);
      H().freeze();
      return state(fx, ensured);
    },
    where() { const p = g().player.pos; return { x: p.x, z: p.z }; },
    /** run n frames, then freeze again */
    run(n) { runLeft = n; H().thaw(); return true; },
    ran() { return runLeft === 0 && H().frozen; },
    state,
  });
})();
