// The planted faults (order 0.3; V2-BUILD.md section 8, "The controls").
// Page side. Each puts one known thing wrong into V1's horse, from outside,
// through window.__game, on the frame it is called. The picture is never
// touched: the game draws the fault itself, and its shadow pass draws it too.
//
//   sink    the horse 5 cm lower than V1 puts him (hooves 5 cm into the ground)
//   hoof    the left fore hoof's plant moved 6 cm forward along its stride
//   shadow  the horse casts no shadow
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
