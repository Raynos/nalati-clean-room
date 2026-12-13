// The thumbs: a touch backend for the playthrough bot (--touch). Instead of input.press/release,
// input.script and rig.yaw/pitch, every control goes in as a real PointerEvent (pointerType 'touch')
// on the element a finger would land on (document.elementFromPoint):
//   - the left thumb on the floating stick (pushed to the rim to run),
//   - the right thumb dragging open sky to look, closed-loop on the camera, a bounded number of
//     pixels per frame; with a bow drawn the fire thumb itself drags to aim,
//   - pad buttons pressed and held at their centres,
//   - "use" by tapping the prompt pill, the horse button when the pill is not up,
//   - panels, dialogue, the title and the cards by tapping their DOM controls.
// Anything the game does not offer a finger for is logged as a finding, never pressed another way.

const STICK_R = 56; // input.ts stick.r
const LOOK_GAIN = 0.0062; // input.ts settings.touch (radians per CSS px, before the fast-swipe boost)
const MAX_PX = 22; // a thumb moves at most this far in one 60 Hz frame
const MIN_TAP = 44; // Apple's smallest comfortable target, CSS px

const PAD_OF = {
  attack: 'main', fire: 'main', aim: 'aim', block: 'aim', jump: 'jump', dodge: 'dodge', potion: 'potion', swap: 'swap',
  eagle: 'eagle', skill1: 'skill1', skill2: 'skill2', skill3: 'skill3', crouch: 'crouch', whistle: 'horse',
  // in the saddle (order 2.5): the dodge's place is the ease, and the burst has its own
  ease: 'dodge', burst: 'burst',
};
const ID = { stick: 11, look: 12, padBase: 20, tapBase: 60 };

export function makeTouch(g, log) {
  const T = {
    findings: new Map(), // key -> { n, first, detail }
    stats: { taps: 0, scrolls: 0, regrips: 0, lookPx: 0, stickDowns: 0, padPresses: {}, turns: [], aimTimes: [] },
    held: new Map(), // pad id -> { id, x, y, el }
    stick: null, // { x0, y0, el }
    look: null, // { id, x0, y0, x, y, el, idle }
    tapRelease: [], // [padId]
    nextTap: 0,
    turn: null, // a big turn being timed
  };
  const W = () => window.innerWidth;
  const H = () => window.innerHeight;
  const portrait = () => H() > W();

  function finding(kind, what, detail) {
    const k = kind + ':' + what;
    const f = T.findings.get(k);
    if (f) {
      f.n++;
      return;
    }
    T.findings.set(k, { kind, what, n: 1, t: +(window.__bot?.t ?? 0).toFixed(1), step: window.__bot?.cur?.key ?? '-', detail });
    log(`TOUCH ${kind}: ${what}${detail ? ' (' + detail + ')' : ''}`);
  }
  T.finding = finding;

  function pe(type, id, x, y, el) {
    el.dispatchEvent(new PointerEvent(type, {
      pointerId: id, pointerType: 'touch', isPrimary: id === ID.stick, clientX: x, clientY: y, screenX: x, screenY: y,
      bubbles: true, cancelable: true, composed: true, button: 0, buttons: type === 'pointerup' || type === 'pointercancel' ? 0 : 1, width: 30, height: 30, pressure: type === 'pointerup' ? 0 : 0.5,
    }));
  }

  function visible(el) {
    if (!el || !el.isConnected) return false;
    if (el.classList.contains('off')) return false;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  /** Where a finger can land on el: its centre, or another point of it that nothing covers. */
  function landing(el, what) {
    const r = el.getBoundingClientRect();
    if (r.width < MIN_TAP - 0.5 || r.height < MIN_TAP - 0.5) finding('small', what, `${Math.round(r.width)}x${Math.round(r.height)} px`);
    const pts = [[0.5, 0.5], [0.3, 0.5], [0.7, 0.5], [0.5, 0.3], [0.5, 0.7], [0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]];
    let first = null;
    for (let i = 0; i < pts.length; i++) {
      const x = r.left + r.width * pts[i][0];
      const y = r.top + r.height * pts[i][1];
      if (x < 0 || y < 0 || x > W() - 1 || y > H() - 1) continue;
      const hit = document.elementFromPoint(x, y);
      if (!first) first = hit;
      if (hit && (hit === el || el.contains(hit))) {
        if (i > 0) finding('overlapped', what, `centre covered by ${desc(first)}; landed off-centre`);
        return { x, y, hit };
      }
    }
    if (r.bottom < 0 || r.top > H() || r.right < 0 || r.left > W()) finding('offscreen', what, `at ${Math.round(r.left)},${Math.round(r.top)}`);
    else finding('overlapped', what, `covered by ${desc(first)}`);
    return null;
  }
  const desc = (e) => (e ? (e.id ? '#' + e.id : '') + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : e.tagName) : 'nothing');

  /** A tap on a DOM control: down, up and the click a browser makes of them. */
  T.tap = (el, what) => {
    if (!el) {
      finding('missing', what);
      return false;
    }
    // a row below the fold of a scrolling panel: a swipe brings it up first
    const body = el.closest && el.closest('.pn-body');
    if (body) {
      const r = el.getBoundingClientRect();
      const b = body.getBoundingClientRect();
      if (r.top < b.top || r.bottom > b.bottom) {
        body.scrollTop += r.top - b.top - (b.height - r.height) / 2;
        T.stats.scrolls++;
      }
    }
    if (!visible(el)) {
      finding('hidden', what);
      return false;
    }
    const at = landing(el, what);
    if (!at) return false;
    const id = ID.tapBase + (T.nextTap++ % 30);
    pe('pointerdown', id, at.x, at.y, at.hit);
    pe('pointerup', id, at.x, at.y, at.hit);
    at.hit.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: at.x, clientY: at.y }));
    T.stats.taps++;
    return true;
  };

  // ---------------------------------------------------------------- pad buttons

  function padEl(pid) {
    return g.hud.pad[pid] ? g.hud.pad[pid].el : null;
  }
  function padDown(pid, what) {
    if (T.held.has(pid)) return true;
    const el = padEl(pid);
    if (!el) {
      finding('missing', `pad ${pid} for ${what}`);
      return false;
    }
    if (!visible(el)) {
      // a skill the rider has not learned has no button: the bot asked for nothing
      if (pid.startsWith('skill')) T.stats.unlearnedSkill = (T.stats.unlearnedSkill ?? 0) + 1;
      else finding('hidden', `pad ${pid} for ${what}`, stateLine());
      return false;
    }
    const at = landing(el, `pad ${pid}`);
    if (!at) return false;
    const id = ID.padBase + Object.keys(g.hud.pad).indexOf(pid);
    pe('pointerdown', id, at.x, at.y, at.hit);
    T.held.set(pid, { id, x: at.x, y: at.y, x0: at.x, y0: at.y, el: at.hit });
    // the horse button pressed with a prompt or an activity offer in reach: watch what it does
    if (pid === 'horse' && !T.probe) {
      const pr = g.director.prompt;
      const off = g.riding.offer && !g.riding.busy ? g.riding.offer : null;
      if (pr || off) {
        const sd = Math.hypot(g.steed.x - g.player.pos.x, g.steed.z - g.player.pos.z);
        T.probe = { n: 0, pills: T.stats.pillTaps ?? 0, busy: !!g.riding.busy, mounted: g.player.mounted, near: sd < 3.6, what: pr ? `prompt '${pr.text}'` : `${off.kind} offer '${off.name}'`, sends: g.hud.horseBtn };
      }
    }
    T.stats.padPresses[pid] = (T.stats.padPresses[pid] ?? 0) + 1;
    return true;
  }
  function padUp(pid) {
    const h = T.held.get(pid);
    if (!h) return;
    pe('pointerup', h.id, h.x, h.y, h.el);
    T.held.delete(pid);
  }
  const stateLine = () => `mounted ${g.player.mounted}, hand ${g.player.hand}, menu '${g.menus.open}', dialogue ${!!g.director.dialogue}`;

  /** Where "use" goes for a finger: the prompt pill, or the horse button when it says mount / get down. */
  function interactRoute() {
    const pill = g.hud.el.prompt;
    if (pill && pill.classList.contains('on')) return { pill };
    const horse = padEl('horse');
    const hs = g.hud.horseBtn ?? null;
    if (horse && visible(horse) && hs === 'interact') return { pad: 'horse' };
    return null;
  }

  // ---------------------------------------------------------------- one frame of thumbs

  function probeFrame() {
    const P = T.probe;
    if (!P || ++P.n < 20) return;
    T.probe = null;
    const dlg = !!g.director.dialogue;
    // an activity the bot started itself with a tap on the prompt pill in the same moment is not the horse button's
    const ownTap = (T.stats.pillTaps ?? 0) > P.pills;
    const act = P.busy || ownTap ? '' : g.riding.race ? 'a race' : g.riding.kokpar ? 'kokpar' : g.riding.busy ? 'an activity' : '';
    const changed = g.player.mounted !== P.mounted;
    const verb = P.mounted ? 'dismount' : P.near ? 'mount' : 'whistle';
    const bad = dlg || act || ((verb === 'mount' || verb === 'dismount') && !changed);
    const line = `horse button (${P.sends}) to ${verb} beside the ${P.what}: ${changed ? (P.mounted ? 'got down' : 'got up') : 'no change of saddle'}${dlg ? ', OPENED A CONVERSATION' : ''}${act ? ', STARTED ' + act.toUpperCase() : ''}${ownTap ? ` (the prompt pill was tapped too; race ${!!g.riding.race}, kokpar ${!!g.riding.kokpar})` : ''}`;
    const st = (T.stats.horseProbe = T.stats.horseProbe || { ok: 0, bad: 0, lines: [] });
    if (bad) st.bad++;
    else st.ok++;
    if (st.lines.length < 40) st.lines.push(`${(window.__bot?.t ?? 0).toFixed(1)}s ${line}`);
    log(`TOUCH ${bad ? 'HORSE BAD' : 'horse ok'}: ${line}`);
  }

  T.probeFrame = probeFrame;

  T.apply = (C, ctl) => {
    // taps from last frame come up
    for (const pid of T.tapRelease) padUp(pid);
    T.tapRelease = [];
    // which pads the frame wants down
    const want = new Map(); // pid -> 'hold' | 'tap'
    let interact = false;
    for (const [set, how] of [[C.hold, 'hold'], [C.tap, 'tap']]) {
      for (const b of set) {
        if (b === 'sprint') continue;
        if (b === 'interact') {
          interact = true;
          continue;
        }
        const pid = PAD_OF[b];
        if (!pid) {
          finding('no control', b);
          continue;
        }
        if (!want.has(pid) || how === 'hold') want.set(pid, how);
      }
    }
    if (interact) {
      const r = interactRoute();
      if (!r) finding('no control', 'interact with no prompt on screen', `${stateLine()}, horse button ${g.hud.horseBtn}`);
      else if (r.pill) {
        if (!T.pillT || T.pillT < (window.__bot?.frames ?? 0)) {
          T.tap(r.pill, 'prompt pill');
          T.stats.pillTaps = (T.stats.pillTaps ?? 0) + 1;
          if (window.__bot?.opts?.trace) log(`pill tap: '${r.pill.textContent.trim()}' (director prompt ${g.director.prompt ? g.director.prompt.id + ' "' + g.director.prompt.text + '"' : '-'}; hud last '${g.hud.last ? g.hud.last.prompt : '?'}'; pills ${document.querySelectorAll('.h-prompt').length}, same ${g.hud.el.prompt === document.querySelector('.h-prompt')}; offer ${g.riding.offer ? g.riding.offer.name : '-'}, race ${!!g.riding.race}, hidden ${document.querySelector('.hud').classList.contains('hide')})`);
          T.pillT = (window.__bot?.frames ?? 0) + 4;
        }
      } else if (!want.has(r.pad)) want.set(r.pad, 'tap');
    }
    for (const [pid] of T.held) if (!want.has(pid)) padUp(pid);
    for (const [pid, how] of want) {
      if (T.held.has(pid)) continue;
      if (padDown(pid, pid) && how === 'tap') T.tapRelease.push(pid);
    }
    stickFrame(C, ctl);
    lookFrame(C);
  };

  // ---------------------------------------------------------------- the stick

  function stickAnchor() {
    // where the HUD draws the stick at rest
    return portrait() ? [96, H() - 170] : [128, H() - 112];
  }
  function stickFrame(C) {
    let mx = C.mx;
    let my = C.my;
    // the old controls turned the camera first and pushed the stick straight up; a thumb pushes toward
    // the goal on the screen as the camera stands now (riding with a bow up, the stick is the reins)
    const ranged = g.player.hand === 'ranged';
    if (C.yaw !== null && !(g.player.mounted && ranged)) {
      const cy = C.yaw;
      const wx = -Math.sin(cy) * my + Math.cos(cy) * mx;
      const wz = -Math.cos(cy) * my - Math.sin(cy) * mx;
      const a = g.rig.yaw;
      my = -Math.sin(a) * wx - Math.cos(a) * wz;
      mx = Math.cos(a) * wx - Math.sin(a) * wz;
    }
    const m = Math.min(1, Math.hypot(mx, my));
    const sprint = C.hold.has('sprint');
    if (m < 0.02 && !sprint) {
      if (T.stick) {
        pe('pointerup', ID.stick, T.stick.x, T.stick.y, T.stick.el);
        T.stick = null;
      }
      return;
    }
    if (!T.stick) {
      const [x0, y0] = stickAnchor();
      const el = document.elementFromPoint(x0, y0);
      if (!el || el.id !== 'game') {
        finding('overlapped', 'stick zone', `rest point ${Math.round(x0)},${Math.round(y0)} is ${desc(el)}`);
        if (!el) return;
      }
      pe('pointerdown', ID.stick, x0, y0, el);
      T.stick = { x0, y0, x: x0, y: y0, el };
      T.stats.stickDowns++;
    }
    // dead zone 0.14, full walk at 0.86, run past 0.93 (input.ts)
    const d = sprint ? 0.98 : m < 0.02 ? 0 : Math.min(0.9, 0.14 + 0.72 * m);
    const ux = m > 0 ? mx / m : 0;
    const uy = m > 0 ? my / m : 1;
    const x = T.stick.x0 + ux * d * STICK_R;
    const y = T.stick.y0 - uy * d * STICK_R;
    if (Math.abs(x - T.stick.x) > 0.3 || Math.abs(y - T.stick.y) > 0.3) {
      pe('pointermove', ID.stick, x, y, T.stick.el);
      T.stick.x = x;
      T.stick.y = y;
    }
  }

  // ---------------------------------------------------------------- the look thumb

  function lookAnchor() {
    const cands = portrait()
      ? [[0.66, 0.36], [0.6, 0.3], [0.72, 0.44], [0.5, 0.25], [0.8, 0.3]]
      : [[0.6, 0.35], [0.55, 0.25], [0.7, 0.3], [0.5, 0.45]];
    for (const [fx, fy] of cands) {
      const x = W() * fx;
      const y = H() * fy;
      const el = document.elementFromPoint(x, y);
      if (el && el.id === 'game') return { x, y, el };
    }
    finding('overlapped', 'look area', 'no open canvas found at the usual right-thumb spots');
    return null;
  }
  function lookFrame(C) {
    const rig = g.rig;
    const scale = g.input.lookScale || 1;
    let ex = C.yaw !== null ? Math.atan2(Math.sin(C.yaw - rig.yaw), Math.cos(C.yaw - rig.yaw)) : 0;
    let ey = C.pitch !== null ? C.pitch - rig.pitch : 0;
    if (Math.abs(ex) < 0.004) ex = 0;
    if (Math.abs(ey) < 0.006) ey = 0;
    // a big turn: how long the thumb takes to come round
    if (!T.turn && Math.abs(ex) > 2.6) T.turn = { t0: window.__bot.t, from: rig.yaw, err: ex };
    if (T.turn && Math.abs(ex) < 0.1) {
      T.stats.turns.push(+(window.__bot.t - T.turn.t0).toFixed(2));
      T.turn = null;
    }
    // yaw -= dx * gain, pitch += -dy * gain * 0.8 (input.ts drag); the swipe boost is up to 1.55x
    const gain = LOOK_GAIN * scale * 1.3;
    let dx = Math.max(-MAX_PX, Math.min(MAX_PX, (-ex / gain) * 0.75));
    let dy = Math.max(-MAX_PX, Math.min(MAX_PX, (-ey / (gain * 0.8)) * 0.75));
    if (Math.abs(dx) < 0.25) dx = 0;
    if (Math.abs(dy) < 0.25) dy = 0;
    // a drawn bow is aimed by the thumb on the fire button
    const fire = T.held.get('main');
    const aiming = fire && g.player.hand === 'ranged' && (C.hold.has('fire') || C.hold.has('attack'));
    if (aiming) {
      if (T.look) {
        pe('pointerup', T.look.id, T.look.x, T.look.y, T.look.el);
        T.look = null;
      }
      if (dx || dy) {
        fire.x += dx;
        fire.y += dy;
        pe('pointermove', fire.id, fire.x, fire.y, fire.el);
        T.stats.lookPx += Math.hypot(dx, dy);
      }
      return;
    }
    if (!dx && !dy) {
      if (T.look && ++T.look.idle > 20) {
        pe('pointerup', T.look.id, T.look.x, T.look.y, T.look.el);
        T.look = null;
      }
      return;
    }
    if (T.look && (Math.abs(T.look.x - T.look.x0) > 110 || Math.abs(T.look.y - T.look.y0) > 110)) {
      // the thumb has run out of glass: lift and put it down again
      pe('pointerup', T.look.id, T.look.x, T.look.y, T.look.el);
      T.look = null;
      T.stats.regrips++;
    }
    if (!T.look) {
      const a = lookAnchor();
      if (!a) return;
      pe('pointerdown', ID.look, a.x, a.y, a.el);
      T.look = { id: ID.look, x0: a.x, y0: a.y, x: a.x, y: a.y, el: a.el, idle: 0 };
    }
    T.look.idle = 0;
    T.look.x += dx;
    T.look.y += dy;
    pe('pointermove', T.look.id, T.look.x, T.look.y, T.look.el);
    T.stats.lookPx += Math.hypot(dx, dy);
  }

  /** Every finger off the glass. */
  T.release = () => {
    for (const [pid] of T.held) padUp(pid);
    if (T.stick) pe('pointerup', ID.stick, T.stick.x, T.stick.y, T.stick.el);
    if (T.look) pe('pointerup', T.look.id, T.look.x, T.look.y, T.look.el);
    T.stick = null;
    T.look = null;
  };

  T.summary = () => ({
    findings: [...T.findings.values()],
    stats: { ...T.stats, turns: undefined, aimTimes: undefined },
    turns: T.stats.turns,
    aimTimes: T.stats.aimTimes,
  });
  return T;
}
