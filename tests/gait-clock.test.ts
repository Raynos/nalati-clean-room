// One stride clock for a horse (docs/V2-BUILD.md 7.1, order 2.4): a search of
// src/ finds no second one. The horse's stride is src/actors/gait.ts. This
// test reads the source and fails when:
//   - the horse has a stride table or one of V1's hoof timers again;
//   - a horse is drawn as one of V1's quadrupeds, or by a body the model did
//     not pose (the steed's body, and herds of it: src/actors/horse-body.ts,
//     horse-herd.ts), or the herd's shader works a stride out for itself;
//   - the posed path of the shader works a stride out for itself;
//   - any line in src/ advances a stride-like clock and is not on the list
//     below of the clocks that are not a horse's (or a listed one is gone:
//     the list is kept true);
//   - a reader of the stride (hoof sound, dust, the hands' bob, the music's
//     beat, the rider's seat) stops reading the model.
// Run: node tests/gait-clock.test.ts

import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'src');

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (name.endsWith('.ts')) out.push(p);
  }
  return out;
}
const files = walk(src).map((p) => ({ path: relative(root, p).split('\\').join('/'), text: readFileSync(p, 'utf8') }));
const file = (path: string): string => {
  const f = files.find((x) => x.path === path);
  assert.ok(f, `${path} is not in src/`);
  return f.text;
};
const MODEL = 'src/actors/gait.ts';
const others = files.filter((f) => f.path !== MODEL);
/** Every line outside the model that matches, as "path:line: text". */
function grep(re: RegExp, among = others): string[] {
  const hits: string[] = [];
  for (const f of among) f.text.split('\n').forEach((line, i) => { if (re.test(line)) hits.push(`${f.path}:${i + 1}: ${line.trim()}`); });
  return hits;
}
const none = (re: RegExp, what: string): void => {
  const hits = grep(re);
  assert.equal(hits.length, 0, `${what}:\n  ${hits.join('\n  ')}`);
};

assert.ok(files.length > 50, 'src/ was read');
file(MODEL);

// ---------------------------------------------------------------- the horse has no stride of V1's

const quad = file('src/actors/quadruped.ts');
{
  const at = quad.indexOf('export const HORSE: QuadBody = {');
  assert.ok(at >= 0, 'HORSE is a QuadBody: a body with no stride table, so the type checker keeps strideLength off it');
  const horse = quad.slice(at, quad.indexOf('\n};', at));
  assert.ok(!/\bstride\b/.test(horse), 'HORSE has a stride table again');
  const body = quad.slice(quad.indexOf('export interface QuadBody {'), quad.indexOf('export interface QuadSpec extends QuadBody'));
  assert.ok(body.length > 0 && !/\bstride\b/.test(body), 'QuadBody has a stride');
  assert.ok(/export function strideLength\(spec: QuadSpec,/.test(quad), 'strideLength takes a body with a stride table (not the horse)');
}
none(/strideLength\(\s*HORSE|HORSE(_RIG)?\.stride\b|spec:\s*HORSE\b/, 'a horse on V1\'s stride clock');
none(/1\.7,\s*2\.6,\s*3\.5,\s*5\.4/, 'V1\'s stride lengths for the horse');
none(/\b(legDown|gaitOffset|gaitParam)\b/, 'V1\'s hoof timers (a second word on when a foot is down)');
none(/gaitForSpeed\([^)]*1\.9,\s*4\.4/, 'a horse\'s gait picked outside the model');
console.log('ok   the horse has no stride table and none of V1\'s hoof timers');

// ---------------------------------------------------------------- every horse is drawn from the model's pose

{
  // from order 2.7 a horse is his own body (src/actors/horse-body.ts): the steed's, and herds of it
  none(/new QuadMesh\(HORSE\b/, 'a horse drawn as one of V1\'s quadrupeds');
  const made = grep(/new (HorseBody|HorseHerd)\(/).filter((l) => !l.startsWith('src/actors/horse-body.ts:') && !l.startsWith('src/actors/horse-herd.ts:'));
  assert.ok(made.length >= 5, `the horses' bodies were found (${made.length})`);
  const makers = [...new Set(made.map((l) => l.split(':')[0]))].sort();
  // (the moves' far horses on the phone are the herd's body: move-job.ts, move-up-view.ts; f163337; the Forty's pale horse: forty-view.ts, c22323f)
  assert.deepEqual(makers, ['src/actors/steed.ts', 'src/dev/debug.ts', 'src/play/actorviews.ts', 'src/play/forty-view.ts', 'src/play/mares-view.ts', 'src/play/meadow-view.ts', 'src/play/move-job.ts', 'src/play/move-up-view.ts', 'src/play/ridingviews.ts', 'src/play/valley-riders-view.ts'], 'where horses are drawn');
  for (const path of makers) {
    const t = file(path);
    // the move's far herd is handed each horse's own gait model, which the cast made on his body's rig and steps (cast.ts)
    if (path === 'src/play/move-job.ts') {
      assert.ok(/const g = m\.gait;/.test(t) && /\.setStride\(k, g, /.test(t), `${path}: the far herd is not posed by each horse's own gait model`);
      assert.ok(/new G\(body\.rig\)/.test(file('src/play/cast.ts')) && /m\.gait\.step\(|\.gait\.step\(/.test(file('src/play/cast.ts')), 'the cast makes and steps each horse\'s gait model');
      continue;
    }
    assert.ok(/new Gait\((horseRig\(\)|this\.body\.rig)/.test(t), `${path} draws a horse and makes no gait model on the body's rig for it`);
    assert.ok(/\.step\(\{/.test(t) && /\.setStride\(\w+, \w+, |body\.pose\(m, /.test(t), `${path} draws a horse and does not step the model or hand it to the body`);
  }
  // the herd's shader works out no stride: its bones are rows of a table of poses, or a row solved from the model
  const herd = file('src/actors/horse-herd.ts');
  const skin = herd.slice(herd.indexOf('const HERD_SKIN'), herd.indexOf('const HERD_FRAG'));
  assert.ok(skin.includes('texelFetch(t, at, 0)') && skin.includes('poseRow(uTable, aRows.x, bone)') && skin.includes('poseRow(uSolved, aRows.x, bone)'), 'the herd\'s shader reads its bones from the table of poses');
  for (const word of ['sin(', 'cos(', 'uTime', 'fract(']) assert.ok(!skin.slice(0, skin.indexOf('const HERD_VERT')).includes(word), `the herd's skinning works something out by ${word}: a stride on the GPU`);
  assert.ok(/else cyc\(trackOf\(g\.gait, g\.lead\), g\.phase, 0\);/.test(herd), 'a looked-up horse\'s rows are the model\'s gait, lead and phase');
  assert.ok(/new Gait\(b\.rig\)/.test(herd), 'the table of poses is baked by the gait model itself');
  // nothing else makes a gait model's rig or a pose
  const rigs = grep(/\bmakeRig\(/).map((l) => l.split(':')[0]);
  assert.deepEqual([...new Set(rigs)].sort(), ['src/actors/horse-body.ts', 'src/actors/quadruped.ts'], 'a rig is made only beside a horse\'s body: V1\'s, and the body of order 2.7');
  console.log(`ok   ${made.length} horse bodies and herds in ${makers.length} files, each posed by a gait model; the herd's shader reads a table the model baked`);
}

// ---------------------------------------------------------------- the posed path of the shader keeps no stride

{
  const a = quad.indexOf('const QUAD_VERT_CORE');
  const core = quad.slice(a, quad.indexOf('`;', a));
  // the shader as a posed body compiles it: the QUAD_POSED side of each #ifdef, and nothing of the other side
  const lines = core.split('\n');
  const posed: string[] = [];
  let side: 'both' | 'posed' | 'plain' = 'both';
  for (const line of lines) {
    const t = line.trim();
    if (t === '#ifdef QUAD_POSED') { assert.equal(side, 'both'); side = 'posed'; continue; }
    if (t === '#ifndef QUAD_POSED') { assert.equal(side, 'both'); side = 'plain'; continue; }
    if (t === '#else') { side = side === 'posed' ? 'plain' : 'posed'; continue; }
    if (t === '#endif') { side = 'both'; continue; }
    if (side !== 'plain') posed.push(line);
  }
  const body = posed.join('\n');
  const animate = body.slice(body.indexOf('void quadAnimate'));
  assert.ok(animate.includes('texelFetch(uPose'), 'the posed path reads the pose');
  for (const word of ['legAng(', 'gaitOff(', 'gaitPar(']) assert.ok(!animate.includes(word), `the posed path of the shader calls ${word}: a stride worked out on the GPU`);
  // the stride phase the other animals' shader runs on is declared and then never used
  assert.equal((animate.match(/\bp2\b/g) ?? []).length, 1, 'the posed path of the shader uses the shader\'s own stride phase (p2)');
  assert.equal((animate.match(/\bph\b/g) ?? []).length, 2, 'the posed path of the shader uses the shader\'s own stride phase (ph)');
  console.log('ok   the shader\'s posed path works out no stride: legs and trunk are the pose it is handed');
}

// ---------------------------------------------------------------- the clocks that are left are not a horse's

// A line that advances a clock something strides, flaps or bobs by. Each is listed with what it moves.
const CLOCK = /\b(phase|bob|cycle|stepDist|stridePhase|gaitPhase)\w*(\[[^\]]*\])?\s*[+-]=/;
const NOT_A_HORSE: Array<{ path: string; has: string; moves: string }> = [
  { path: 'src/actors/animator.ts', has: 'this.phase += (dt * sp) / stride;', moves: 'a person\'s walk' },
  { path: 'src/actors/player.ts', has: 'this.stepDist += sp * dt;', moves: 'the player\'s footsteps on foot' },
  { path: 'src/actors/viewmodel.ts', has: 'else this.bob += dt *', moves: 'the hands\' bob on foot (mounted, the line above it reads the horse\'s stride)' },
  { path: 'src/play/actorviews.ts', has: 'an.phase += (dt * s) / strideLength(k.spec,', moves: 'wolves, leopards and boars' },
  { path: 'src/play/skyviews.ts', has: 'this.phase[i] += (dt * sp) / (K.spec.stride[', moves: 'sheep, deer, ibex and marmots' },
  { path: 'src/play/herons.ts', has: 'h.phase += dt * flap', moves: 'a heron\'s wings' },
  { path: 'src/actors/beast-body.ts', has: 'if (moving) this.phase += dist / stride;', moves: 'the sheep and the wolf of order 2.9' },
  { path: 'src/dev/debug.ts', has: 'else an.phase += (dt * [0, 1.4, 3, 6, 9]', moves: 'the beasts of the debug line (wolf, leopard, boar)' },
];
{
  const hits = grep(CLOCK);
  const used = new Set<number>();
  for (const hit of hits) {
    const k = NOT_A_HORSE.findIndex((e) => hit.startsWith(e.path + ':') && hit.includes(e.has));
    assert.ok(k >= 0, `a stride clock outside the gait model that is not on the list of other animals' clocks:\n  ${hit}`);
    used.add(k);
  }
  NOT_A_HORSE.forEach((e, k) => assert.ok(used.has(k), `the list names a clock that is gone: ${e.path}: ${e.has}`));
  // the beasts that keep V1's clock are not horses
  assert.ok(/wolf: \{ spec: WOLF,/.test(file('src/play/actorviews.ts')) && !/spec: HORSE/.test(file('src/play/actorviews.ts')));
  console.log(`ok   ${hits.length} other clocks in src/, each on the list: ${NOT_A_HORSE.map((e) => e.moves).join('; ')}`);
}

// ---------------------------------------------------------------- the readers read the model

{
  const steed = file('src/actors/steed.ts');
  assert.ok(/for \(const e of m\.events\)/.test(steed) && /this\.beat = Math\.max\(this\.beat, e\.landing/.test(steed), 'the steed\'s hoof beat is made from the model\'s footfalls');
  assert.ok(/a\.phase = m\.ridePhase;/.test(steed) && /a\.gait = m\.number;/.test(steed), 'the rider\'s seat reads the model\'s phase and gait');
  assert.ok(/body\.pose\(m, \{/.test(steed) && /this\.body\.seat\(pos, quat\);/.test(steed), 'the saddle rides the back the model posed');
  const views = file('src/play/actorviews.ts');
  assert.ok(/for \(const e of stride\.events\) if \(e\.down && e\.foot < 2 && e\.gait >= 2\) this\.onStep\?\.\(a, e\.x, e\.y, e\.z,/.test(views), 'a foe\'s horse raises its sound and dust from the model\'s footfalls, where the hoof came down');
  const game = file('src/play/game.ts');
  // order 2.11: each hoof is played from its own footfall event, where that foot came down (src/play/corner-sound.ts)
  assert.ok(/this\.steed\.onFootfall = \(e\) => this\.hoofbeats\.footfall\(e,/.test(game), 'the hoof sound is played from the model\'s footfall');
  assert.ok(/const o: PlayOpts = \{ x: e\.x, y: e\.y, z: e\.z,/.test(file('src/play/corner-sound.ts')), 'the hoof sound is placed at the hoof');
  assert.ok(/stride: steed\.stride\.phase,/.test(game), 'the hands\' bob is handed the stride phase');
  assert.ok(/audio\.setStride\(player\.mounted \? steed\.strideRate : 0\);/.test(game), 'the music is handed the stride\'s beat');
  assert.ok(/steed\.onFootfall/.test(game), 'the pressed grass has its hook');
  assert.ok(/if \(s\.mounted\) this\.bob = s\.stride \* Math\.PI \* 2;/.test(file('src/actors/viewmodel.ts')), 'mounted, the hands bob on the stride');
  assert.ok(/bpm: \(I, stride\) => \(stride > 0 \?/.test(file('src/audio/music.ts')), 'the gallop tune takes its beat from the stride');
  console.log('ok   the hoof sound, the dust, the hands\' bob, the music\'s beat and the seat read the gait model; the pressed grass has its hook');
}
