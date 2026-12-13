// The page side of tools/sound/sound.mjs (order 2.11): a recorder outside
// the game. Loaded after tools/job/page.js (JOBBOT), it wraps the game's
// audio engine, the mare's footfall hook and the warning marks, and from
// SOUNDREC.start() on logs, frame by frame of the media kit's clock:
//
//  - every call the game makes on its audio engine, with its arguments (the
//    log src/audio/ride.ts renders offline for a clip with sound);
//  - every footfall of the gait model (Steed.onFootfall), where it came down;
//  - every warning sounded (a play call that names its warning), and in the
//    same frame, after the game has drawn it, whether that warning's mark is
//    on screen: in the DOM, shown, opaque and inside the window;
//  - the first frame the mare's ears go to the wolf.
//
// Nothing of the game is changed: each wrapper passes its call on as it came.
(() => {
  const G = window.__game, H = window.__media, A = G.audio;
  const METHODS = ['setListener', 'play', 'loop', 'setMusic', 'setStride', 'hoofbeat', 'stinger', 'setVolumes', 'setMuted', 'setEnclosure', 'update'];
  const frames = [];
  let cur = null, on = false;
  const feet = [], hooves = [], warns = [], shown = [], pending = [];
  let heed = -1;
  const k = () => frames.length - 1;
  const r4 = (v) => (typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : v);
  const copy = (v) => (v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([a, b]) => [a, r4(b)])) : r4(v));

  for (const m of METHODS) {
    const f = A[m].bind(A);
    A[m] = (...a) => {
      if (on && cur) {
        cur.push([m, ...a.map(copy)]);
        if (m === 'play') {
          const id = a[0], o = a[1] || {};
          if (String(id).startsWith('hoof_')) hooves.push({ k: k(), id, x: r4(o.x), z: r4(o.z), vol: r4(o.vol) });
          if (o.warn) warns.push({ k: k(), kind: o.warn, id });
        }
        if (m === 'hoofbeat') cur.beat = (cur.beat || 0) + 1;
      }
      return f(...a);
    };
  }

  const steed = G.steed;
  const onFoot = steed.onFootfall;
  steed.onFootfall = (e) => {
    if (on && cur && e.down) feet.push({ k: k(), foot: e.foot, gait: e.gait, x: r4(e.x), z: r4(e.z), landing: !!e.landing });
    return onFoot(e);
  };

  const show = G.twins.show.bind(G.twins);
  G.twins.show = (kind, x, y, z) => {
    if (on && cur) pending.push({ k: k(), kind });
    return show(kind, x, y, z);
  };

  /** a mark as a player sees it: in the DOM, shown, opaque, its middle inside the window */
  function seen(kind) {
    const el = document.querySelector(`#twins .twin[data-kind="${kind}"]`);
    if (!el) return { on: false, why: 'no mark in the DOM' };
    const cs = getComputedStyle(el);
    const b = el.getBoundingClientRect();
    const cx = b.left + b.width / 2, cy = b.top + b.height / 2;
    const inside = cx >= 0 && cy >= 0 && cx <= window.innerWidth && cy <= window.innerHeight && b.width > 0;
    const op = Number(cs.opacity);
    return { on: cs.display !== 'none' && cs.visibility !== 'hidden' && op > 0.5 && inside, x: Math.round(cx), y: Math.round(cy), opacity: op, why: inside ? '' : 'outside the window' };
  }

  const oldPre = H.pre;
  H.pre = (f) => {
    if (oldPre) oldPre(f);
    if (!on) return;
    cur = [];
    frames.push(cur);
    const J = G.job && G.job.job;
    if (heed < 0 && J && J.mareAttends(steed)) heed = k();
  };
  const oldPost = H.post;
  H.post = (f) => {
    if (on) {
      // the frame is drawn: is each mark put up in it on screen?
      for (const p of pending.splice(0)) shown.push({ ...p, ...seen(p.kind) });
    }
    if (oldPost) oldPost(f);
  };

  window.SOUNDREC = {
    start() {
      on = true;
      return { frame: H.frame };
    },
    stop() {
      on = false;
    },
    /** what the checks need (small) */
    summary() {
      const beats = frames.map((c) => c.beat || 0);
      return { frames: frames.length, feet, hooves, warns, shown, heed, beats };
    },
    /** the engine's log, frames [from, to) */
    log(from = 0, to = frames.length) {
      return { fps: 60, frames: frames.slice(from, to).map((c) => c.slice()) };
    },
  };
})();
