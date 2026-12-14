// The page side of tools/summer/summer.mjs (order 8.7, "The summer goes on"): three days of the clock after the ending,
// in the running game. Put into a page booted under ?media after tools/gate/probes/probe.js, tools/move/drover.js
// (as window.createDrover) and tools/move/page.js (MOVEBOT, which rides a staged move by the game's own stick). It
// reaches the game only through window.__game. Each step returns what it saw; the node side judges and reports.
(() => {
  const g = () => window.__game;
  const H = window.__media;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const r0 = (v) => Math.round(v);
  const near = (a, x, z) => Math.hypot(a.x - x, a.z - z);
  const banners = [];

  /**
   * the clock to an hour (the sky held still between: setup), forward only: an hour earlier than now is the next
   * day's, and the logic counts the day; `next` says that is meant
   */
  async function hour(h, frames = 30, next = false) {
    const now = g().world.sky.hour;
    if (h < now - 0.25 && !next) throw new Error(`the clock asked back from ${now.toFixed(2)} to ${h}`);
    g().world.sky.hour = next ? h : Math.max(h, now);
    await PROBE.frames(frames);
    return g().logic.day;
  }

  /** the end card and the credits closed by their own buttons */
  async function closeFront() {
    const F = g().front;
    for (let i = 0; i < 20 && F.open !== ''; i++) {
      const el = F.open === 'end' ? F.end : F.open === 'credits' ? F.creditsEl : null;
      const b = el && el.querySelector('button');
      if (b) b.click();
      await PROBE.frames(10);
    }
    return F.open;
  }

  /** his horse whistled to him and mounted, as a player does: the whistle, then (beside him) the whistle again */
  async function saddle() {
    const G = g(), p = G.player, s = G.steed;
    for (let i = 0; i < 6 && !p.mounted; i++) {
      G.input.tap('whistle');
      for (let k = 0; k < 20 && Math.hypot(s.x - p.pos.x, s.z - p.pos.z) > p.mountReach; k++) await PROBE.frames(30);
      await PROBE.frames(60);
    }
    return p.mounted;
  }

  /** a call put up as the game's Happenings puts one up (its sign, its riders, its banner) */
  function raise(id) {
    const G = g(), L = G.logic;
    if (!L.startHappening(id)) return false;
    G.happenings.host.onHappening(L.data.happenings[id], id);
    return true;
  }

  window.SUMMERBOT = {
    /** the story to the Khan's fall, the end card closed, and the camp in at the road camp as chapter 12 leaves it */
    async setup() {
      const G = g(), L = G.logic;
      const hb = G.hud.banner.bind(G.hud);
      G.hud.banner = (kind, text, sub, big) => {
        banners.push({ day: L.day, hour: +G.world.sky.hour.toFixed(2), kind, text, sub });
        return hb(kind, text, sub, big);
      };
      for (let i = 0; i < 900 && L.completions('mq_khan') === 0; i++) L.debugStep();
      if (L.completions('mq_khan') === 0) throw new Error('the story did not reach the Khan\'s fall');
      L.setFlag('camp:stays');
      // the sky held still: the bot moves the clock (a move ridden in takes some ten minutes of play)
      G.world.sky.rate = 0;
      // the calls are the bot's to put up, each at its hour: none of the game's own between. With the clock moved by
      // hand a call's seven minutes outlast the day, and one that went up by itself held the valley for days (the Storm
      // Walker up by itself on day 1, so each call the bot put up after it was the Walker's, and his giant kept the
      // herd off its pasture)
      G.happenings.wait = 1e9;
      await PROBE.start();
      await PROBE.frames(60);
      const front = await closeFront();
      // chapter 12's move, in at the road camp (debugStep does not ride it): its beasts where they stand
      const m = await G.startJob('move', { via: 'bridge', seed: 3 });
      if (m.job.phase !== 'done') m.job.arrive();
      L.setBlob('move', m.job.save());
      L.keep('site', 'road', 1e6);
      G.director.setSite('road');
      await PROBE.place(60, 220, 0);
      await hour(12, 60);
      return { level: L.level, day: L.day, front, site: L.kept('site'), fallen: L.hasFlag('khan:fallen'), staged: m.job.trip.kind, phase: m.job.phase };
    },

    /** the herd's pasture by the hour: its home, and (`walk`) where the herd has got to after a minute and a half */
    async pasture(h, walk) {
      const G = g(), herd = G.riding.herd;
      await hour(h, 30);
      // (a minute and a half; when a Stampede call of the game's own has run it off within the day, the time its range
      // takes to wander back from where the run left it, at its stroll of 0.25 m/s (herd.ts), and a minute and a half)
      let secs = 0;
      const off = () => Math.hypot(herd.cx - herd.homeX, herd.cz - herd.homeZ);
      const ran = walk ? G.logic.kept('call:hap_stampede') || null : null;
      const most = ran ? Math.min(600, 90 + Math.hypot(herd.rangeX - herd.homeX, herd.rangeZ - herd.homeZ) / 0.25) : 90;
      if (walk) await PROBE.place(herd.homeX + 40, herd.homeZ + 30, 0);
      for (; walk && (secs < 90 || (off() >= 45 && secs < most)); secs += 10) await PROBE.secs(10);
      return { hour: h, home: [r0(herd.homeX), r0(herd.homeZ)], herd: walk ? [r0(herd.cx), r0(herd.cz)] : null, off: walk ? r0(off()) : null, secs, ran };
    },

    /** the board's jobs, and the rivals' top paces in each race today (a race begun, read and given up) */
    async boardAndRivals() {
      const G = g(), L = G.logic, R = G.riding;
      const board = L.bountyBoard().map((q) => (typeof q === 'string' ? q : q.id || q.quest || JSON.stringify(q)));
      const rivals = {};
      for (const id of ['race_valley', 'race_dragon', 'race_sky']) {
        if (!R.start(id)) continue;
        await PROBE.frames(5);
        const run = R.raceRun;
        rivals[id] = run.pool.slice(0, run.nRivals).map((p) => +p.vmax.toFixed(3));
        R.abort('cancelled');
        await PROBE.frames(5);
      }
      return { day: L.day, board, rivals };
    },

    /** a call goes up: its sign, the rider who takes the flank (or those who gather), and then it is given up */
    async call(id, at, h) {
      const G = g(), L = G.logic;
      await hour(h, 10);
      if (at) await PROBE.place(at[0], at[1], 0);
      const ok = raise(id);
      await PROBE.secs(20);
      const c = G.calls.on, S = G.riders.sim;
      const seen = { id, up: ok, kind: c && c.kind, sign: G.calls.sign && G.calls.sign.kind, flank: S.onCall ? S.onCall.def.id : null, gathered: S.gathered.map((r) => r.def.id) };
      if (L.happeningLeft(id) !== undefined) L.abandon(id);
      await PROBE.frames(30);
      seen.kept = L.kept('call:' + id) || null;
      return seen;
    },

    /** the sixth call: the Storm Walker on the Table, the riders round him, his weather; then he is brought down */
    async walker(h) {
      const G = g(), L = G.logic, id = 'hap_storm_walker';
      await hour(h, 10);
      const T = { x: 190, z: -184 };
      // (inside the fight's reach of the Table, outside the giant's)
      await PROBE.place(T.x - 96, T.z + 24, Math.atan2(96, -24));
      const ok = raise(id);
      await PROBE.secs(60);
      const S = G.riders.sim;
      const giant = G.combat.enc.actors.find((a) => a.alive && a.group === id);
      const ring = S.gathered.map((r) => ({ id: r.def.id, d: r0(near(r, T.x, T.z)) }));
      const seen = {
        up: ok, kind: G.calls.on && G.calls.on.kind, sign: G.calls.sign && G.calls.sign.kind,
        walker: giant ? { id: giant.def.id, level: giant.def.level, at: [r0(giant.x), r0(giant.z)], hp: r0(giant.hp) } : null,
        // (his weather where he stands: the storm cell's rain there, the call's forced storm on him)
        ring, storm: giant ? +G.weather.intensityAt(giant.x, giant.z).toFixed(2) : 0,
        forced: G.weather.source === 'forced' && G.weather.fKind === 'storm', questLeft: r0(L.happeningLeft(id) || 0),
      };
      window.SUMMER_SHOT = 'walker';
      await wait(1500);
      if (giant) G.combat.enc.damage(giant, 1e8, 'sabre', giant.x, giant.z, 0);
      await PROBE.secs(4);
      seen.felled = !(giant && giant.alive);
      seen.kept = L.kept('call:' + id) || null;
      seen.after = S.gathered.length;
      return seen;
    },

    /** the camp's move today: on point (he tells the elder, waits at the camp, and rides it), or on its own */
    async campMove(point) {
      const G = g(), L = G.logic, from = L.kept('site');
      const camp = from === 'high' ? { x: 152, z: -146 } : { x: 26, z: 232 };
      const opts = L.talk('elder').options.map((o) => o.id);
      const ans = L.choose('elder', point ? 'point:on' : 'point:off');
      if (point) await PROBE.place(camp.x + 12, camp.z + 8, 0);
      else await PROBE.place(-150, 0, 0);
      await hour(5.5, 30, true);
      const waited = G.move && G.move.job.trip.kind === 'summer' && G.move.job.phase !== 'done';
      await hour(6.2, 120);
      for (let i = 0; i < 40 && G.summerCamp.last && G.summerCamp.last.day !== L.day; i++) await PROBE.frames(30);
      await PROBE.frames(120);
      const M = G.move, seen = {
        point, from, options: opts, answered: !!(ans && ans.lines.length), waitedBeforeDawn: !waited,
        last: G.summerCamp.last, trip: M && M.job.trip.kind + ':' + M.job.trip.from + '->' + M.job.trip.to, phase: M && M.job.phase,
      };
      if (point && M && M.job.trip.kind === 'summer' && M.job.phase !== 'done') {
        // he rides point in the saddle: his horse whistled up and mounted (put down on foot at the camp, he had ridden
        // the move on foot, and stood where a man cannot climb while the herd went on alone)
        seen.saddled = await saddle();
        window.SUMMER_SHOT = 'point';
        await wait(1500);
        MOVEBOT.begin({ secs: 1500 });
        const r = await MOVEBOT.run();
        MOVEBOT.end();
        // (set: those that set out; one lost in an earlier move is not with the camp, and has no why)
        const set = M.job.herd.filter((h) => h.state !== 'lost' || h.why).length;
        seen.ride = { phase: r.phase, secs: r0(r.secs), set, arrived: r.arrived.length, lost: r.lostAnimals.filter((l) => l.why).map((l) => l.id + ':' + l.why), loadLost: r.loadLost, strokes: r.strokes };
        await PROBE.frames(120);
      }
      seen.site = L.kept('site');
      seen.staged = G.move && { trip: G.move.job.trip.to, phase: G.move.job.phase, beasts: G.cast.members.filter((m) => m.kind === 'horse' && !m.steed).length };
      seen.board = [r0(G.director.byId.get('bounty_board')?.x ?? NaN), r0(G.director.byId.get('bounty_board')?.z ?? NaN)];
      seen.blob = (L.getBlob('summerMove') || {}).to || null;
      return seen;
    },

    /** the barrow entered again by its door: its dead at 20 */
    async barrow(h) {
      const G = g();
      await hour(h, 10);
      await PROBE.place(112, 66.2, Math.PI);
      const t0 = performance.now();
      let tapped = -1e9;
      while (!G.player.room && performance.now() - t0 < 20000) {
        const pr = G.director.prompt;
        if (pr && pr.id === 'barrow_door' && performance.now() - tapped > 2500) {
          G.input.tap('interact');
          tapped = performance.now();
        }
        await PROBE.frames(10);
        await wait(100);
      }
      const room = G.player.room;
      await PROBE.secs(6);
      const dead = G.combat.enc.actors.filter((a) => a.alive && a.room).map((a) => a.def.id + '@' + a.def.level);
      window.SUMMER_SHOT = 'barrow';
      await wait(1500);
      const out = { room, open: G.director.barrowOpen(), dead: [...new Set(dead)], at20: dead.length > 0 && dead.every((d) => /@20$/.test(d) || /guardian|khan/.test(d)) };
      // back out into the day
      await PROBE.place(-150, 0, 0);
      G.player.setUnderground && G.player.setUnderground(false);
      await PROBE.frames(30);
      return out;
    },

    /** V1's rares where V1 has them: the rider rides near each, and it is out */
    async rares(h) {
      const G = g(), out = [];
      await hour(h, 10);
      for (const [id, x, z] of [['wm_kokzhal', -170, 48], ['poplar_kaban', -128, 182], ['gate_shora', 202, 18], ['crag_smoke', -84, -220]]) {
        await PROBE.place(x + 30, z + 30, 0);
        await PROBE.secs(4);
        const a = G.combat.enc.actors.find((q) => q.alive && q.group === id);
        out.push({ id, out: !!a, enemy: a ? a.def.id + '@' + a.def.level : null });
      }
      return out;
    },

    banners() {
      return banners.slice();
    },
  };
})();
