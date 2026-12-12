// Save fixtures, the page side (order 1.8). Put into the page after the game
// boots and before the bot starts (fixture.mjs record-saves). It reaches the
// game only through window.__game and watches the bot (window.__bot) play.
//
// After every frame the bot steps (g.frame is wrapped, nothing else is), it
// looks at the main quest step the bot is on and takes a snapshot of the
// save, the way the game itself keeps one when the page is hidden: the
// game's own notePlace() and logic.save(), then every `nalati.` key in
// localStorage, as they are. A snapshot is taken:
//   - at the start of each chapter (the first frame a main quest is in hand), once;
//   - in the middle of each kind of step, the first time the bot meets it.
//     A kind is the step's objective types joined by '+' (kill, reach,
//     talk, kill+flag, ...). The middle of a step with a count (six wolves,
//     five arrows) is its first counted progress short of the count; the
//     middle of any other step is MID_SECS of play into it, if the bot is
//     still on it; a step that ends sooner is kept as it was at its start.
// Snapshots queue in window.__saves.snaps; the node side drains them.
(() => {
  if (window.__saves) return;
  const MID_SECS = 8;
  const g = window.__game;
  const S = (window.__saves = { snaps: [], kinds: {}, started: {}, key: '', t0: 0, frames: 0, errors: [], cand: null });

  const mainKey = () => {
    const L = g.logic;
    const p = L.active().find((q) => L.data.quests[q.id].kind === 'main');
    return p ? p.id + ':' + p.step : 'none';
  };
  const stepDef = (key) => {
    const [id, s] = key.split(':');
    const q = g.logic.data.quests[id];
    return q ? q.steps[Number(s)] : null;
  };
  const kindOf = (st) => [...new Set(st.objectives.map((o) => o.type))].join('+');

  function take(id, why, key) {
    const L = g.logic;
    try { g.notePlace(); } catch (e) { S.errors.push('notePlace: ' + e); }
    L.save();
    const keys = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('nalati.')) keys[k] = localStorage.getItem(k);
    }
    const [quest, step] = key.split(':');
    const p = g.player.pos;
    const prog = L.progress(quest);
    return {
      id, kind: 'save', why, chapter: quest, step: Number(step), stepText: stepDef(key)?.text ?? '',
      stepKind: stepDef(key) ? kindOf(stepDef(key)) : '', counts: prog ? prog.counts : [],
      level: L.level, botSecs: +(window.__bot?.t ?? 0).toFixed(1), at: { x: +p.x.toFixed(2), z: +p.z.toFixed(2), room: g.player.room || '' },
      mounted: g.player.mounted, hour: +g.world.sky.hour.toFixed(2), made: new Date().toISOString(), keys,
    };
  }
  const snap = (id, why, key) => S.snaps.push(take(id, why, key));

  function check() {
    const B = window.__bot;
    const key = mainKey();
    if (key === 'none') return;
    const t = B ? B.t : S.frames / 60;
    if (key !== S.key) {
      // a step without a count that ended before its middle: keep what it was at its start
      if (S.cand) { S.kinds[S.cand.kind] = S.key; S.snaps.push(S.cand.snap); S.cand = null; }
      S.key = key;
      S.t0 = t;
      const [quest, step] = key.split(':');
      // a chapter whose first step is met at once (night already fallen) is first seen at a later step
      if (!S.started[quest]) {
        S.started[quest] = true;
        snap('start-' + quest, step === '0' ? 'the start of the chapter' : 'the start of the chapter, its first step already met', key);
      }
    }
    const st = stepDef(key);
    if (!st) return;
    const kind = kindOf(st);
    if (S.kinds[kind]) return;
    const [quest] = key.split(':');
    const prog = g.logic.progress(quest);
    const counted = st.objectives.findIndex((o) => (o.count ?? 1) > 1);
    let mid = false;
    if (counted < 0 && !S.cand && t === S.t0) {
      const id = 'mid-' + kind.replace(/\+/g, '-');
      S.cand = { kind, snap: take(id, 'a step of kind ' + kind + ' that ended before ' + MID_SECS + ' s of play: taken at its start', key) };
    }
    if (counted >= 0) {
      const have = prog?.counts?.[counted] ?? 0;
      mid = have >= 1 && have < st.objectives[counted].count;
    } else mid = t - S.t0 >= MID_SECS;
    if (!mid) return;
    S.kinds[kind] = key;
    S.cand = null;
    snap('mid-' + kind.replace(/\+/g, '-'), 'the middle of a step of kind ' + kind, key);
  }

  const frame = g.frame.bind(g);
  g.frame = (dt) => {
    frame(dt);
    S.frames++;
    try { check(); } catch (e) { S.errors.push(String(e && e.stack || e)); }
  };
  S.drain = () => { const out = S.snaps; S.snaps = []; return out; };
})();
