#!/usr/bin/env node
// The motion boards (order 1.6): a body's motion at each gait cut into a strip
// of frames, and how far each planted foot slides, in centimetres.
//
//   node tools/motion/motion.mjs                    V1's horse on the control, four gaits
//   node tools/motion/motion.mjs --build head       on our build
//   --body <name>       a body file in tools/turntable/bodies/ (default v1-horse)
//   --build <b>         control | head | <folder> (default: the body's home)
//   --variant <x>       which of a body's variants (horse-body: bare, or sole)
//   --session <name>    the browser session to use (default: one of its own)
//   --gaits walk,trot,canter,gallop
//   --strides 10        strides measured a gait
//   --frames 12         frames in a strip (cut evenly through one stride)
//   --out <dir>         default docs/look/motion/<body>
//   --self-test         only the self-test
//
// For each gait it writes <gait>.png, the strip: side-on from his right, 5 m
// off at 0.9 m, the lens moving with him, one stride in even steps of his own
// stride phase, each sole marked (filled: planted by the contact rule;
// hollow: not). And it measures: steady at the gait on the feel machines'
// lane (120 m due east from (100, 0), flat to 1.1 m), every foot's sole read
// off the scene every frame for the strides asked (the body file says how a
// body's soles are found), each contact found by the rule in
// tools/motion/slide.ts, and its slide taken. motion.json holds every figure
// and contact; README.md shows the strips and the table.
//
// Before anything is measured the machine tests itself on the same scene: the
// body stands, every foot planted, and is moved 6 cm over half a second. Each
// foot must measure between 5 and 7 cm, or the run stops (exit 1).
//
// Exit 0 when the self-test passes and every gait is measured, 1 when the
// self-test fails, 2 on a failure to run.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { ROOT } from '../feel/lib.mjs';
import { HOME, ensureDir, ffmpeg, openStage, parseArgs, serveBuild } from '../turntable/lib.mjs';
import { RULE, slideReport } from './slide.ts';

const say = (s) => process.stdout.write(s + '\n');
const a = parseArgs(process.argv.slice(2));
const body = a.body || 'v1-horse';
const build = a.build || HOME[body] || 'head';
const gaits = String(a.gaits || 'walk,trot,canter,gallop').split(',');
const strides = Number(a.strides || 10);
const nFrames = Number(a.frames || 12);
const out = a['self-test'] ? null : ensureDir(a.out || join(ROOT, 'docs/look/motion', body));
const CELL = [400, 320, 1];
const cm = (m) => +(m * 100).toFixed(2);

/** the figures of a report in centimetres, for the json and the table */
function figs(r) {
  const feet = {};
  for (const [k, v] of Object.entries(r.feet)) feet[k] = { contacts: v.contacts, maxCm: cm(v.max), meanCm: cm(v.mean) };
  return { by: r.by, frames: r.frames, contacts: r.all.contacts, maxCm: cm(r.all.max), meanCm: cm(r.all.mean), maxHeightCm: cm(r.maxHeight), feet,
    list: r.contacts.map((c) => ({ foot: c.foot, from: c.from, to: c.to, frames: c.frames, slideCm: cm(c.slide), maxHeightCm: cm(c.maxHeight) })) };
}

let srv = null, G = null;
let code = 0;
const tmp = mkdtempSync(join(tmpdir(), 'nalati-motion-'));
try {
  srv = await serveBuild(build, say);
  say(`motion: ${body} on ${build} (${srv.rev}) at ${srv.url}; rule: down within ${RULE.height * 100} cm of the ground, slower than ${RULE.speedShare} of the body or ${RULE.speedFloor} m/s, ${RULE.minFrames}+ frames`);
  G = await openStage(srv.url, { body, size: CELL, rule: RULE, session: a.session, variant: a.variant });
  say(`session ${G.session}; soles ${JSON.stringify(G.setup.facts.soles?.map((s) => s.foot + ' ' + s.rest.join(',')) ?? [])}`);

  // ---- the self-test, on the scene
  const st = await G.shoot('slide', { cm: 6, secs: 0.5 });
  const sr = slideReport(st, RULE, { keepEdges: true });
  const each = st.feet.map((f) => sr.feet[f]);
  const pass = each.every((v) => v.contacts === 1 && v.max >= 0.05 && v.max <= 0.07);
  const selfTest = { slidCm: 6, pass, feet: Object.fromEntries(st.feet.map((f) => [f, cm(sr.feet[f].max)])) };
  say(`self-test: ${body} standing, moved 6 cm: ${st.feet.map((f) => `${f} ${cm(sr.feet[f].max).toFixed(2)} cm`).join(', ')}: ${pass ? 'PASS (each 5 to 7)' : 'FAIL'}`);
  if (!pass) { code = 1; throw new Error('the self-test failed: the board cannot be trusted'); }
  if (!out) { say('motion: self-test only, done'); }
  else {
    const results = [];
    for (const gait of gaits) {
      // the strip
      const dir = ensureDir(join(tmp, gait));
      const t0 = Date.now();
      const board = await G.shoot('board', { gait, n: nFrames }, async (cap) => {
        await G.P.eval(`STAGE.overlay(${JSON.stringify(`${body} ${gait} ${cap.k + 1}/${cap.n}  phase {phase}`)}); 0`);
        writeFileSync(join(dir, String(cap.k).padStart(2, '0') + '.png'), await G.grab('png'));
      });
      await G.P.eval('STAGE.clearOverlay(); 0');
      ffmpeg(['-i', join(dir, '%02d.png'), '-vf', `tile=${nFrames}x1:padding=2:color=white`, '-frames:v', '1', join(out, gait + '.png')]);
      // the measure
      const tr = await G.shoot('track', { gait, strides });
      // every frame should be one 60th of a second of the game: the ground he makes a frame says so
      let lo = Infinity, hi = 0;
      for (let i = 1; i < tr.frames.length; i++) {
        const b0 = tr.frames[i - 1].body, b1 = tr.frames[i].body;
        const k = Math.hypot(b1[0] - b0[0], b1[1] - b0[1]) / (tr.speed / 60);
        lo = Math.min(lo, k); hi = Math.max(hi, k);
      }
      const steady = hi - lo < 0.01;
      if (!steady) say(`  ${gait}: frames are not even: ground a frame ${lo.toFixed(3)} to ${hi.toFixed(3)} of speed / 60`);
      const rule = slideReport(tr, RULE);
      const hasStance = tr.frames[0].feet.every((f) => typeof f.down === 'boolean');
      const stance = hasStance ? slideReport(tr, RULE, { by: 'stance' }) : null;
      const r = { gait, speed: tr.speed, strides, frames: tr.frames.length, evenFrames: steady, groundPerFrame: [+lo.toFixed(4), +hi.toFixed(4)], strip: gait + '.png', board, rule: figs(rule), stance: stance && figs(stance) };
      results.push(r);
      say(`${gait}: ${tr.frames.length} frames (${strides} strides at ${tr.speed} m/s): by the rule ${rule.all.contacts} contacts, slide max ${cm(rule.all.max)} cm, mean ${cm(rule.all.mean)} cm` +
        (stance ? `; over the body's own stance ${stance.all.contacts}, max ${cm(stance.all.max)} cm, mean ${cm(stance.all.mean)} cm, sole up to ${cm(stance.maxHeight)} cm off the ground` : '') + ` (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
    }
    if (G.errors.length) say('page errors: ' + G.errors.slice(0, 3).join(' | '));
    const meta = { body, label: G.setup.body.label, build, rev: srv.rev, rule: RULE, strides, frames: nFrames, cell: CELL, selfTest, soles: G.setup.facts.soles, date: new Date().toISOString().slice(0, 10), gaits: results };
    writeFileSync(join(out, 'motion.json'), JSON.stringify(meta, null, 1) + '\n');
    writeFileSync(join(out, 'README.md'), readme(meta));
    say(`motion: done, ${results.length} gaits in ${relative(ROOT, out)}`);
  }
} catch (e) {
  say('motion: could not run: ' + String(e?.message || e).split('\n')[0]);
  if (!code) code = 2;
} finally {
  await G?.close();
  srv?.stop();
  rmSync(tmp, { recursive: true, force: true });
}
process.exit(code);

function readme(m) {
  const L = [];
  const f = (v) => v.toFixed(1).padStart(5);
  L.push(`# ${m.body} on the motion board`, '');
  L.push(`${m.label}. Made by \`node tools/motion/motion.mjs --body ${m.body} --build ${m.build}${a.out ? ' --out ' + relative(ROOT, out) : ''}\``);
  L.push(`on ${m.date}, on ${m.build === 'control' ? 'the control (untouched V1, `.control/dist`)' : m.build === 'head' ? 'our build (this checkout)' : 'the build at ' + m.build}, REV ${m.rev}.`, '');
  L.push('Each strip is one stride cut into ' + m.frames + ' even steps of his own stride');
  L.push('phase, side-on from his right, the lens 5 m off at 0.9 m and moving with');
  L.push('him. Dots mark the soles: red LF, yellow RF, blue LH, green RH;');
  L.push('filled when the contact rule calls the foot planted, hollow when not.', '');
  L.push(`The slide: steady at each gait for ${m.strides} strides on flat ground, every`);
  L.push('sole read off the scene every frame (60 Hz). The contact rule');
  L.push(`(tools/motion/slide.ts): the sole within ${m.rule.height * 100} cm of the ground under it,`);
  L.push(`and moving over the ground slower than ${m.rule.speedShare} of the body's speed or`);
  L.push(`${m.rule.speedFloor} m/s, for ${m.rule.minFrames} frames or more. A contact's slide is the farthest`);
  L.push('the sole gets, over the ground, from where it landed. "Stance" is the');
  L.push('same measure over the windows in which the body itself holds the foot');
  L.push('down (for V1, the shader\'s own stance; from order 2.4 on our build, the gait');
  L.push('model\'s feet, which it holds where they landed), with the highest the sole rose');
  L.push('off the ground in them.', '');
  L.push(`Self-test, on the same scene: standing, moved 6 cm: ${Object.entries(m.selfTest.feet).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', ')} cm (${m.selfTest.pass ? 'pass' : 'FAIL'}).`, '');
  L.push('Slide in cm. Rule: contacts by the rule. Stance: the body\'s own.', '');
  L.push('| Gait   | m/s  | Rule n |   Max |  Mean | Stance n |   Max |  Mean |   Up |');
  L.push('|--------|------|--------|-------|-------|----------|-------|-------|------|');
  for (const g of m.gaits) {
    const r = g.rule, s = g.stance;
    L.push(`| ${g.gait.padEnd(6)} | ${g.speed.toFixed(1).padStart(4)} | ${String(r.contacts).padStart(6)} | ${f(r.maxCm)} | ${f(r.meanCm)} | ${s ? String(s.contacts).padStart(8) : '       -'} | ${s ? f(s.maxCm) : '    -'} | ${s ? f(s.meanCm) : '    -'} | ${s ? s.maxHeightCm.toFixed(1).padStart(4) : '   -'} |`);
  }
  L.push('', '"Up": the highest a sole stood off the ground in a stance window, cm.', '');
  L.push('Per foot, by the rule: max / mean slide, cm (contacts in motion.json).', '');
  L.push('| Gait   | LF          | RF          | LH          | RH          |');
  L.push('|--------|-------------|-------------|-------------|-------------|');
  for (const g of m.gaits) {
    const cell = (k) => { const v = g.rule.feet[k]; return (v && v.contacts ? `${v.maxCm.toFixed(1)} / ${v.meanCm.toFixed(1)}` : '-').padEnd(11); };
    L.push(`| ${g.gait.padEnd(6)} | ${cell('LF')} | ${cell('RF')} | ${cell('LH')} | ${cell('RH')} |`);
  }
  L.push('');
  for (const g of m.gaits) L.push(`## ${g.gait}`, '', `![${g.gait}](${g.strip})`, '');
  return L.join('\n');
}
