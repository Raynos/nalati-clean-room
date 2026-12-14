// The page's memory, sampled once a minute into a bot run's log (tools/bot/run.mjs) and a swarm run's
// (tools/swarm/swarm.mjs), so a run whose browser dies ("target crashed", swarm 3ea8a13 r004) can be read for
// growth: the script heap (performance.memory, Chrome's), the renderer's live geometries and textures, its
// programs, and the fight's actors. Light: one evaluate a minute, no heap snapshot.
export const MEM_EVERY = 60000;

/** A page expression: one line, `heap 412/4096 MB, geometries 1830, textures 211, programs 96, actors 14`. */
export const MEM = `(() => {
  const m = performance.memory;
  const g = window.__game;
  const i = g && g.engine && g.engine.renderer ? g.engine.renderer.info : null;
  const mb = (v) => Math.round(v / 1048576);
  return [
    m ? 'heap ' + mb(m.usedJSHeapSize) + '/' + mb(m.jsHeapSizeLimit) + ' MB' : 'heap n/a',
    i ? 'geometries ' + i.memory.geometries + ', textures ' + i.memory.textures + ', programs ' + (i.programs ? i.programs.length : 0) : 'renderer n/a',
    g && g.combat && g.combat.enc ? 'actors ' + g.combat.enc.actors.length : '',
  ].filter(Boolean).join(', ');
})()`;
