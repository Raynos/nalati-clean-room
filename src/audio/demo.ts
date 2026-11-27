// Audition bench + automated self-test for the procedural audio engine.
// Load at /src/audio/demo.html via the Vite dev server.
import { createAudio, audioDebug, SFX_IDS, LOOP_IDS, MUSIC_STATES, STINGER_IDS } from './audio.ts';
import type { SfxId, LoopId, MusicState } from './audio.ts';

const audio = createAudio();
const dbg = audioDebug(audio);
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

let intensity = 0.5;
let state: MusicState = 'none';
let muted = false;

function btn(parent: HTMLElement, label: string, fn: () => void, cls = ''): HTMLButtonElement {
  const b = document.createElement('button');
  b.textContent = label;
  if (cls) b.className = cls;
  b.addEventListener('click', () => {
    audio.unlock();
    fn();
  });
  parent.appendChild(b);
  return b;
}

// ---- controls
$('unlock').addEventListener('click', () => audio.unlock());
$('mute').addEventListener('click', (e) => {
  muted = !muted;
  audio.setMuted(muted);
  (e.target as HTMLElement).classList.toggle('on', muted);
});
for (const [id, key] of [['v-master', 'master'], ['v-music', 'music'], ['v-sfx', 'sfx'], ['v-amb', 'ambience']] as const) {
  $<HTMLInputElement>(id).addEventListener('input', (e) => audio.setVolumes({ [key]: +(e.target as HTMLInputElement).value }));
}
$<HTMLInputElement>('enclosure').addEventListener('input', (e) => audio.setEnclosure(+(e.target as HTMLInputElement).value));
$<HTMLInputElement>('intensity').addEventListener('input', (e) => {
  intensity = +(e.target as HTMLInputElement).value;
  audio.setMusic(state, intensity);
});

const musicBtns = new Map<MusicState, HTMLButtonElement>();
for (const s of MUSIC_STATES) {
  musicBtns.set(s, btn($('music'), s, () => setState(s), 'state'));
}
function setState(s: MusicState): void {
  state = s;
  audio.setMusic(s, intensity);
  for (const [k, b] of musicBtns) b.classList.toggle('on', k === s);
}
for (const s of STINGER_IDS) btn($('stingers'), s, () => audio.stinger(s));

const loopVol = new Map<LoopId, number>();
const loopPitch = new Map<LoopId, number>();
for (const id of LOOP_IDS) {
  const wrap = document.createElement('span');
  wrap.className = 'loop';
  const b = btn(wrap, id, () => {
    const on = !(loopVol.get(id)! > 0);
    loopVol.set(id, on ? +vol.value || 0.8 : 0);
    b.classList.toggle('on', on);
  });
  const vol = document.createElement('input');
  vol.type = 'range';
  vol.min = '0';
  vol.max = '1';
  vol.step = '0.01';
  vol.value = '0.8';
  vol.addEventListener('input', () => {
    if (loopVol.get(id)! > 0) loopVol.set(id, +vol.value);
  });
  const pitch = document.createElement('input');
  pitch.type = 'range';
  pitch.min = '0';
  pitch.max = '1.5';
  pitch.step = '0.01';
  pitch.value = '1';
  pitch.addEventListener('input', () => loopPitch.set(id, +pitch.value));
  wrap.append(vol, pitch);
  $('loops').appendChild(wrap);
  loopVol.set(id, 0);
  loopPitch.set(id, 1);
}

// one-shots grouped by family
const groups: [string, RegExp][] = [
  ['feet & hooves', /^(step|hoof|jump|land|dodge|cloth)/],
  ['horse', /^(neigh|snort|whinny|horse|tack|whistle)/],
  ['melee', /^(swing|hit_|parry|crit|kill|lance)/],
  ['ranged', /^(bow|arrow|javelin|headshot)/],
  ['creatures', /^(wolf|leopard|boar|sheep|deer|marmot|eagle)/],
  ['uncanny', /^(stone|wight|ghost|giant|khan|gold|mound|spirit)/],
  ['weather', /^(thunder|lightning)/],
  ['ui', /^(ui_|quest_tick|xp_tick|heartbeat|low_stamina)/],
  ['activities', /^(horn|checkpoint|finish|countdown|kokpar|crowd)/],
  ['world', /./],
];
const placed = new Set<string>();
for (const [name, re] of groups) {
  const ids = SFX_IDS.filter((id) => !placed.has(id) && re.test(id));
  if (!ids.length) continue;
  const h = document.createElement('h2');
  h.textContent = name;
  const g = document.createElement('div');
  g.className = 'grid';
  for (const id of ids) {
    placed.add(id);
    const b = btn(g, id, () => audio.play(id));
    b.dataset.sfx = id;
  }
  $('sfx').append(h, g);
}
const sel = $<HTMLSelectElement>('pad-sfx');
for (const id of SFX_IDS) {
  const o = document.createElement('option');
  o.value = o.textContent = id;
  sel.appendChild(o);
}
sel.value = 'hit_flesh';
$('pad').addEventListener('pointerdown', (e) => {
  audio.unlock();
  const r = $('pad').getBoundingClientRect();
  const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
  const ny = ((e.clientY - r.top) / r.height) * 2 - 1;
  audio.play(sel.value as SfxId, { x: nx * 80, y: 0, z: ny * 80 });
});
audio.setListener(0, 0, 0, 0, -1);

// ---- frame loop + meter
const master = dbg?.tap();
const tbuf = new Float32Array(4096);
let last = performance.now();
let lastTick = 0;
let maxUpdateMs = 0;
function tick(): void {
  const now = performance.now();
  const dt = (now - last) / 1000;
  last = now;
  lastTick = now;
  for (const id of LOOP_IDS) audio.loop(id, loopVol.get(id)!, loopPitch.get(id)!);
  const u0 = performance.now();
  audio.update(dt);
  maxUpdateMs = Math.max(maxUpdateMs, performance.now() - u0);
  if (master && dbg) {
    master.getFloatTimeDomainData(tbuf);
    let p = 0;
    for (const v of tbuf) p = Math.max(p, Math.abs(v));
    ($('meter').firstElementChild as HTMLElement).style.width = `${Math.min(100, p * 100)}%`;
    const a = dbg.assets();
    $('stats').textContent =
      `${dbg.ctx.state} · voices ${dbg.voices()} · music ${dbg.musicVoices()} · loops ${dbg.loops()} · assets ${a.ready} (+${a.pending}) ${(a.bytes / 1e6).toFixed(1)}MB${a.worker ? '' : ' [main-thread]'} · GR ${dbg.limiterReduction().toFixed(1)}dB`;
  }
}
function raf(): void {
  tick();
  requestAnimationFrame(raf);
}
requestAnimationFrame(raf);
setInterval(() => {
  if (performance.now() - lastTick > 80) tick();
}, 40);

// ---- self-test ---------------------------------------------------------

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
async function waitFor(fn: () => boolean, ms: number): Promise<boolean> {
  const t0 = performance.now();
  while (!fn()) {
    if (performance.now() - t0 > ms) return false;
    await sleep(25);
  }
  return true;
}
function levels(a: AnalyserNode): { rms: number; peak: number } {
  const b = new Float32Array(a.fftSize);
  a.getFloatTimeDomainData(b);
  let s = 0;
  let p = 0;
  for (const v of b) {
    s += v * v;
    p = Math.max(p, Math.abs(v));
  }
  return { rms: Math.sqrt(s / b.length), peak: p };
}
const db = (x: number) => (x > 0 ? 20 * Math.log10(x) : -200);

interface TestReport {
  ok: boolean;
  assetsMs: number;
  sfx: { id: string; voiceDb: number; masterDb: number; peakDb: number }[];
  silent: string[];
  stack: { peak: number; peakDb: number; prePeakDb: number; maxGR: number; voices: number; dropped: number };
  pan: { rightOverLeftDb: number; nearOverFarDb: number };
  loops: { id: string; db: number }[];
  loopsReleased: boolean;
  music: { state: string; db: number; voices: number }[];
  stingers: { id: string; db: number }[];
  mix: { medianSfxDb: number; medianMusicDb: number };
  normalPlay: { peakDb: number; maxGR: number };
  memoryMB: number;
  mainThread: { maxUpdateMs: number; burst20Ms: number };
  errors: string[];
}

async function selfTest(): Promise<TestReport> {
  if (!dbg) throw new Error('no engine');
  const out = $('result');
  const log = (s: string) => {
    out.textContent = s;
  };
  const errors: string[] = [];
  audio.unlock();
  await waitFor(() => audio.ready, 5000);
  const ctx = dbg.ctx;
  const tap = dbg.tap();
  const pre = dbg.tapPre();
  const mus = dbg.tapMusic();
  const [tl, tr] = dbg.tapStereo();
  audio.setMusic('none');
  for (const id of LOOP_IDS) loopVol.set(id, 0);
  maxUpdateMs = 0;
  // 1. assets
  log('rendering assets…');
  const t0 = performance.now();
  for (const id of SFX_IDS) dbg.want(`s:${id}:0`, 10);
  await waitFor(() => SFX_IDS.every((id) => dbg.has(`s:${id}:0`)), 60000);
  const assetsMs = performance.now() - t0;

  // 2. every sfx: isolated voice tap + master tap
  let cur: AnalyserNode[] = [];
  dbg.onVoice((_id, node) => {
    const a = ctx.createAnalyser();
    a.fftSize = 2048;
    node.connect(a);
    cur.push(a);
  });
  const sfx: TestReport['sfx'] = [];
  let normalPeak = 0;
  let normalGR = 0;
  for (const id of SFX_IDS) {
    log(`sfx ${id}`);
    cur = [];
    audio.play(id);
    let v = 0;
    let m = 0;
    let p = 0;
    const tEnd = performance.now() + 650;
    while (performance.now() < tEnd) {
      await sleep(15);
      for (const a of cur) v = Math.max(v, levels(a).rms);
      const l = levels(tap);
      m = Math.max(m, l.rms);
      p = Math.max(p, l.peak);
      normalGR = Math.min(normalGR, dbg.limiterReduction());
    }
    normalPeak = Math.max(normalPeak, p);
    for (const a of cur) a.disconnect();
    sfx.push({ id, voiceDb: +db(v).toFixed(1), masterDb: +db(m).toFixed(1), peakDb: +db(p).toFixed(1) });
    await sleep(60);
  }
  dbg.onVoice(null);
  const silent = sfx.filter((s) => s.voiceDb < -50 || s.masterDb < -50).map((s) => s.id);

  // 3. panning & distance (wait for the previous tails to die away)
  await waitFor(() => levels(tap).rms < 0.001, 8000);
  audio.setListener(0, 0, 0, 0, -1);
  const lr = async (o: { x: number; z: number }) => {
    audio.play('hit_wood', { ...o, spread: 0 });
    let l = 0;
    let r = 0;
    let m = 0;
    const tEnd = performance.now() + 350;
    while (performance.now() < tEnd) {
      await sleep(15);
      l = Math.max(l, levels(tl).rms);
      r = Math.max(r, levels(tr).rms);
      m = Math.max(m, levels(tap).rms);
    }
    await waitFor(() => levels(tap).rms < 0.001, 4000);
    return { l, r, m };
  };
  const right = await lr({ x: 8, z: 0 });
  const near = await lr({ x: 0, z: -4 });
  const far = await lr({ x: 0, z: -60 });
  const pan = { rightOverLeftDb: +(db(right.r) - db(right.l)).toFixed(1), nearOverFarDb: +(db(near.m) - db(far.m)).toFixed(1) };

  // 4. loops
  const loops: TestReport['loops'] = [];
  for (const id of LOOP_IDS) dbg.want(`l:${id}`, 9);
  await waitFor(() => LOOP_IDS.every((id) => dbg.has(`l:${id}`)), 30000);
  for (const id of LOOP_IDS) {
    log(`loop ${id}`);
    loopVol.set(id, 1);
    let m = 0;
    const tEnd = performance.now() + 1400;
    while (performance.now() < tEnd) {
      await sleep(30);
      if (performance.now() > tEnd - 700) m = Math.max(m, levels(tap).rms);
    }
    loopVol.set(id, 0);
    loops.push({ id, db: +db(m).toFixed(1) });
  }
  const loopsReleased = await waitFor(() => dbg.loops() === 0, 4000);

  // 5. music states
  const music: TestReport['music'] = [];
  for (const s of MUSIC_STATES) if (s !== 'none') {
    log(`music ${s}`);
    setState(s);
    let m = 0;
    let vmax = 0;
    await sleep(1500);
    const tEnd = performance.now() + 3500;
    while (performance.now() < tEnd) {
      await sleep(30);
      m = Math.max(m, levels(mus).rms);
      vmax = Math.max(vmax, dbg.musicVoices());
    }
    music.push({ state: s, db: +db(m).toFixed(1), voices: vmax });
  }
  setState('none');
  await sleep(2800);

  // 6. stingers
  const stingers: TestReport['stingers'] = [];
  for (const s of STINGER_IDS) {
    log(`stinger ${s}`);
    audio.stinger(s);
    let m = 0;
    const tEnd = performance.now() + 1800;
    while (performance.now() < tEnd) {
      await sleep(30);
      m = Math.max(m, levels(tap).rms);
    }
    stingers.push({ id: s, db: +db(m).toFixed(1) });
    await sleep(300);
  }

  // 7. worst case stack: 20 heavy sounds at once over combat music + loud loops
  log('stack test');
  setState('combat');
  audio.setMusic('combat', 1);
  loopVol.set('stampede', 1);
  loopVol.set('storm_rumble', 1);
  loopVol.set('rain', 1);
  await sleep(2500);
  const heavy: SfxId[] = ['kill', 'lance_impact', 'mound_burst', 'giant_slam', 'thunder_near', 'stone_slam', 'khan_roar', 'giant_roar',
    'hit_flesh_heavy', 'parry', 'hit_armor', 'lightning_crack', 'gold_shatter', 'land_heavy', 'horse_rear', 'kokpar_score', 'horn_start',
    'javelin_hit', 'neigh', 'stone_wake'];
  const dropped0 = dbg.stats.dropped;
  const b0 = performance.now();
  for (const id of heavy) audio.play(id, { vol: 1.5 });
  const burst20Ms = performance.now() - b0;
  let peak = 0;
  let prePeak = 0;
  let maxGR = 0;
  let vmax = 0;
  const tEnd = performance.now() + 3000;
  while (performance.now() < tEnd) {
    await sleep(10);
    peak = Math.max(peak, levels(tap).peak);
    prePeak = Math.max(prePeak, levels(pre).peak);
    maxGR = Math.min(maxGR, dbg.limiterReduction());
    vmax = Math.max(vmax, dbg.voices());
  }
  loopVol.set('stampede', 0);
  loopVol.set('storm_rumble', 0);
  loopVol.set('rain', 0);
  setState('none');

  const med = (a: number[]) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
  const rep: TestReport = {
    ok: false,
    assetsMs: Math.round(assetsMs),
    sfx,
    silent,
    stack: {
      peak: +peak.toFixed(4), peakDb: +db(peak).toFixed(2), prePeakDb: +db(prePeak).toFixed(2), maxGR: +maxGR.toFixed(1),
      voices: vmax, dropped: dbg.stats.dropped - dropped0,
    },
    pan,
    loops,
    loopsReleased,
    music,
    stingers,
    mix: { medianSfxDb: med(sfx.map((s) => s.masterDb)), medianMusicDb: med(music.map((m) => m.db)) },
    normalPlay: { peakDb: +db(normalPeak).toFixed(1), maxGR: +normalGR.toFixed(1) },
    memoryMB: +(dbg.assets().bytes / 1e6).toFixed(1),
    mainThread: { maxUpdateMs: +maxUpdateMs.toFixed(2), burst20Ms: +burst20Ms.toFixed(2) },
    errors,
  };
  rep.ok = silent.length === 0 && peak <= 1 && loops.every((l) => l.db > -60) && music.every((m) => m.db > -60 && m.voices > 0) &&
    stingers.every((s) => s.db > -60) && pan.rightOverLeftDb > 3 && pan.nearOverFarDb > 6 && loopsReleased;
  out.textContent = JSON.stringify(rep, null, 1);
  return rep;
}

$('selftest').addEventListener('click', () => {
  audio.unlock();
  void selfTest().catch((e) => {
    $('result').textContent = 'self-test failed: ' + String(e);
  });
});
(window as unknown as { __selfTest: typeof selfTest; __audio: typeof audio }).__selfTest = selfTest;
(window as unknown as { __audio: typeof audio }).__audio = audio;
(window as unknown as { __dbg: typeof dbg }).__dbg = dbg;
