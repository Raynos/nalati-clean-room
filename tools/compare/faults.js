// The planted faults (order 0.3; V2-BUILD.md section 8, "The controls").
// Page side. Each puts one known thing wrong into V1, from outside, through
// window.__game, on the frame it is called. The picture is never touched: the
// game draws the fault itself, and its shadow pass draws it too.
//
//   sink    the horse 5 cm lower than V1 puts him (hooves 5 cm into the ground)
//   hoof    the left fore hoof's plant moved 6 cm forward along its stride
//   shadow  the horse casts no shadow
//   windup  (0.9, ledger B6) the beasts' windups taken out: a beast that
//           winds up to strike strikes on the next step, with no warning pose
//   getdown (0.9, ledger B12) the phone's horse button (get down, get up,
//           whistle) moved off the right thumb's arc, to the top of the screen
//
// window.COMPARE_FAULTS.plant(name, game) plants one; .list names them.
window.COMPARE_FAULTS = (() => {
  const SINK = 0.05;
  const PLANT = 0.06;

  /** both of the horse's bodies (tacked and bare); the fault holds whichever is drawn */
  const bodies = (s) => [s.quad, s.bare];

  const faults = {
    sink(g) {
      // Steed.update places the mesh at y (+ air); lower y for that call only,
      // so the horse is drawn 5 cm down and nothing else (physics, the rider's
      // seat, the camera) moves
      const s = g.steed;
      const update = Object.getPrototypeOf(s).update;
      s.update = function (dt, grazing) {
        this.y -= SINK;
        try { return update.call(this, dt, grazing); } finally { this.y += SINK; }
      };
      return `horse drawn ${SINK * 100} cm low`;
    },

    hoof(g) {
      // V1 poses the legs in the vertex shader from one shared phase
      // (src/actors/quadruped.ts, legAng). Turning the left fore leg (leg 0)
      // at the hip by 6 cm over the hip's height moves that hoof 6 cm forward
      // through its whole stride, so it plants 6 cm ahead of where V1 plants
      // it. Patched into both the colour and the shadow shaders.
      const s = g.steed;
      const F = s.quad.spec.front;
      const ang = PLANT / (F.hip[0] - F.hoof[0]);
      const needle = 'vec3 ang = legAng(off, ph, gp, hind);';
      const patch = `${needle}\n    if (li == 0) ang.x += ${ang.toFixed(5)};`;
      let n = 0;
      const mats = new Set();
      for (const q of bodies(s)) {
        mats.add(q.material);
        for (const p of g.engine.proxies || []) if (p.src === q.mesh) mats.add(p.proxy.material);
      }
      for (const m of mats) {
        if (!m.vertexShader.includes(needle)) continue;
        m.vertexShader = m.vertexShader.replace(needle, patch);
        m.needsUpdate = true;
        n++;
      }
      if (n < 2) throw new Error(`hoof: patched ${n} shaders, wanted the colour and shadow shaders`);
      return `left fore hoof ${PLANT * 100} cm forward (${n} shaders, ${ang.toFixed(4)} rad at the hip)`;
    },

    windup(g) {
      // V1's brains hold a beast in its 'windup' pose for poseDur seconds
      // before the blow (src/game/ai/beasts.ts); a windup whose clock is run
      // out before each step ends on that step, so the blow comes unwarned
      const enc = g.combat.enc;
      const update = Object.getPrototypeOf(enc).update;
      let n = 0;
      enc.update = function (dt, time, phase) {
        for (const a of this.actors) if (a.pose === 'windup' && a.poseT < a.poseDur) { a.poseT = a.poseDur; n++; }
        window.__compareWindups = n;
        return update.call(this, dt, time, phase);
      };
      // and the one frame drawn between the step a windup begins and the step it is run out on shows the beast as it
      // was (src/play/actorviews.ts draws a wolf's windup as its stare, Gate 4 B6): no stare, not for one frame
      const views = g.combat.views;
      const beast = Object.getPrototypeOf(views).beast;
      views.beast = function (v, dt, turn) {
        const a = v.a;
        if (a.pose !== 'windup') return beast.call(this, v, dt, turn);
        a.pose = 'stalk';
        try { return beast.call(this, v, dt, turn); } finally { a.pose = 'windup'; }
      };
      return 'every windup taken out (the blow comes on the next step)';
    },

    getdown(g) {
      // the pad's horse button, set by V1's layout from its PAD table
      // (src/ui/hud.ts relayout), moved to the top middle of the screen; the
      // move holds until the next relayout (a resize)
      const b = g.hud.pad && g.hud.pad.horse;
      if (!b) throw new Error('getdown: no horse button on this layout (a phone view, --view p, is needed)');
      const st = b.el.style;
      st.right = 'calc(50% - ' + parseFloat(st.width || '56') / 2 + 'px)';
      st.bottom = 'calc(var(--sb) + ' + Math.round(window.innerHeight * 0.62) + 'px)';
      return 'the horse button moved off the thumb arc, to the top middle';
    },

    shadow(g) {
      const s = g.steed;
      for (const q of bodies(s)) g.engine.removeShadow(q.mesh);
      return 'horse casts no shadow';
    },
  };

  return {
    list: Object.keys(faults),
    plant(name, g) {
      const f = faults[name];
      if (!f) throw new Error(`no fault '${name}' (have ${Object.keys(faults).join(', ')})`);
      window.__compareFault = f(g);
      return window.__compareFault;
    },
  };
})();
