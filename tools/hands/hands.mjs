#!/usr/bin/env node
// The hands (order 2.11a; V2-BUILD 7.16): the replay that does every line of
// 7.16's table on a phone, on keys and on a pad, in the running game, and the
// clip and board of the three.
//
//   node tools/hands/hands.mjs replay [--means phone,keys,pad]
//   node tools/hands/hands.mjs clip
//   node tools/hands/hands.mjs board
//   node tools/hands/hands.mjs replay --other   (order 4.7a: every setting the
//          other way, src/ui/settings.ts OTHER_WAY: the keys moved, left-handed,
//          large buttons, larger text, inverted, no shake; each key line sends
//          the key the thing is bound to now)
//
// Options: --dist <dir> (the built game; default dist/), --url <address>,
// --port <n>, --session <name> (default nalati-media-31), --out <dir>
// (default docs/look/hands).
//
// replay: one page a means, under ?media (seeded, fixed 60 Hz clock), the
// story brought to the courier's ride as the screens' replay brings it
// (tools/screen/page.js), and the test rider given what each line needs
// (tools/hands/page.js: two sabre moves, a bow, kumis, the eagle). For each
// line the rider is put where it can be done, the input is sent as a person
// sends it, and what the game did is read:
//   phone  a phone upright (402 by 874, touch): touches through the DevTools
//          Input domain on the place the HUD draws for the verb, found where
//          it is drawn; a hold is a touch kept down, a flick a quick sweep of
//          the looking thumb, the run the stick's thumb at its rim
//   keys   a desktop (1440 by 900): key events and mouse buttons through the
//          Input domain. The mouse's buttons are read by the game only with
//          the pointer locked, and a headless browser grants no lock: the
//          game's own flag (input.locked) is set, as the lock would set it
//   pad    a desktop with a pad as navigator.getGamepads hands one over, by
//          the standard mapping (no pad is to hand: order 2.5's way)
// A line passes when the game does its verb: a swing starts, a move's
// cooldown starts, the guard is up, the bow drawn, a roll, he stays low, he
// leaves the ground, the gallop held, eased, he gets down, a whistle heard,
// the horse called, the stance or the weapon changed, the prompt's thing done,
// a flask drunk, the next enemy picked, the panel open, the run. The lines
// that are not the corner's are passed by their place: the button the game
// reads for the verb reaches it from the means (the eagle, order 6.3; a
// gesture, 5.1). Prints a line a means and a last line; exits 0 when every
// line passed on all three.
//
// clip: <out>/clip-p.mp4, ten seconds upright on a phone (402 by 874, 30
// fps): the gate's set by hand (V2-BUILD 7.16's check): a fight, a flask, the
// mount from the prompt, the burst and the ease, getting down on the ease
// held at a stand, the whistle from the prompt. Each touch is drawn where it
// lands. Frames are stepped on the fixed clock, as the screens' clip is.
//
// board: <out>/board.jpg: a phone in the saddle and on foot, keys and a pad
// on a desktop, and the replay's table, a line a verb and a column a means.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { closeSession } from '../media/cdp.mjs';
import { serveDist } from '../replay/replay.mjs';
import { openGame, VIEWS } from '../gate/probes/page.mjs';
import { BINDABLE } from '../../src/core/input.ts';
import { OTHER_WAY, prefsJson } from '../../src/ui/settings.ts';

/** order 4.7a: the settings the other way (--other) */
let OTHER = false;
/** a key as the game has it bound: with --other, the key the thing it begins on is moved to */
const bound = (code) => {
  if (!OTHER) return code;
  const b = BINDABLE.find((x) => x.key === code);
  return (b && OTHER_WAY.keys[b.id]) || code;
};

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MEANS = { phone: 'p', keys: 'd', pad: 'd' };

/** key code -> what the Input domain needs */
const KEY = {
  Digit1: ['1', 49], ControlLeft: ['Control', 17], KeyC: ['c', 67], Space: [' ', 32], ShiftLeft: ['Shift', 16], KeyR: ['r', 82], KeyQ: ['q', 81],
  KeyE: ['e', 69], KeyH: ['h', 72], KeyF: ['f', 70], KeyG: ['g', 71], Tab: ['Tab', 9], KeyM: ['m', 77], KeyB: ['b', 66], KeyJ: ['j', 74], Escape: ['Escape', 27], KeyW: ['w', 87],
};
// every other letter, for keys moved by --other
for (let c = 65; c <= 90; c++) KEY['Key' + String.fromCharCode(c)] ??= [String.fromCharCode(c + 32), c];

// ------------------------------------------------------------ the table
// Each line: what it is (7.16's words), whether the corner has it (and else the order that brings it), the state the
// rider is put in, what each means does, and the judge of before / during (a hold) / after.
//   phone: ['tap', place] | ['hold', place, secs] | ['drag', place, secs] | ['menu', item] | ['flick'] | ['rim', secs]
//   keys:  ['key', code] | ['hold', code, secs] | ['mouse', 'left'|'right', secs] | ['keys', [codes], secs]
//   pad:   ['btn', i] | ['hold', i, secs] | ['btns', i, n] | ['stick', [axes], secs]
const LINES = [
  { id: 'strike', what: 'Strike', state: 'foot', phone: ['tap', 'strike'], keys: ['mouse', 'left', 0], pad: ['btn', 7], ok: (b, d, a) => a.act, says: 'a swing starts' },
  { id: 'move', what: "The weapon's move", state: 'foot', phone: ['tap', 'move'], keys: ['key', 'Digit1'], pad: ['btn', 5], ok: (b, d, a) => a.cd[0] > 0 && !(b.cd[0] > 0), says: "the stance's move fires (its cooldown starts)" },
  { id: 'guard', what: 'Guard', state: 'foot', phone: ['hold', 'guard', 0.5], keys: ['mouse', 'right', 0.5], pad: ['hold', 6, 0.5], ok: (b, d) => d.blocking, says: 'the guard is up while held' },
  { id: 'draw', what: 'Draw a bow', state: 'bow', phone: ['drag', 'strike', 0.7], keys: ['mouse', 'left', 0.7], pad: ['hold', 7, 0.7], ok: (b, d) => b.hand === 'ranged' && d.draw > 0.2, says: 'the bow is drawn while held' },
  { id: 'dodge', what: 'Dodge', state: 'foot', phone: ['tap', 'dodge'], keys: ['key', 'ControlLeft'], pad: ['btn', 1], ok: (b, d, a) => a.dash, says: 'a roll' },
  { id: 'low', what: 'Stay low', state: 'foot', phone: ['hold', 'dodge', 0.7], keys: ['key', 'KeyC'], pad: ['hold', 1, 0.7], ok: (b, d, a) => a.crouching && !b.crouching, says: 'he stays low' },
  { id: 'jump', what: 'Jump', state: 'foot', phone: ['tap', 'jump'], keys: ['key', 'Space'], pad: ['btn', 0], ok: (b, d, a) => a.vy > 0.5 || !a.grounded, says: 'he leaves the ground' },
  { id: 'burst', what: 'Burst', state: 'canter', phone: ['tap', 'burst'], keys: ['key', 'ShiftLeft'], pad: ['btn', 0], ok: (b, d, a) => !b.holding && a.holding, says: 'under the gallop it asks for it, and he holds it' },
  { id: 'ease', what: 'Ease', state: 'gallop', phone: ['tap', 'ease'], keys: ['key', 'ControlLeft'], pad: ['btn', 1], ok: (b, d, a) => b.holding && !a.holding && a.mounted, says: 'he is eased out of the gallop' },
  { id: 'getdown', what: 'Get down', state: 'stand', phone: ['hold', 'ease', 0.8], keys: ['hold', 'ControlLeft', 0.8], pad: ['hold', 1, 0.8], ok: (b, d, a) => b.mounted && !a.mounted, says: 'the ease held at a stand: he gets down' },
  { id: 'whistle', what: 'Whistle (in the saddle)', state: 'stand', phone: ['tap', 'whistle'], keys: ['key', 'KeyR'], pad: ['btn', 13], ok: (b, d, a) => a.whistled > b.whistled && a.mounted, says: 'a whistle is heard; he stays up' },
  { id: 'whistle-far', what: 'Whistle (the prompt)', state: 'far', phone: ['tap', 'prompt'], keys: ['key', 'KeyR'], pad: ['btn', 13], ok: (b, d, a) => /^Whistle/.test(b.prompt || '') && a.calling > 0, says: 'the prompt names the whistle; he is called' },
  { id: 'stance', what: 'Stance', state: 'foot', phone: ['tap', 'badge'], keys: ['key', 'KeyQ'], pad: ['btn', 3], ok: (b, d, a) => a.stance !== b.stance, says: "the weapon's other move is on the arc", by: '3.4 brings the stances; V1\'s two moves stand in' },
  { id: 'wheel', what: 'Weapon wheel', state: 'foot', phone: ['hold', 'badge', 0.7], keys: ['hold', 'KeyQ', 0.7], pad: ['hold', 3, 0.7], ok: (b, d, a) => a.hand !== b.hand, says: 'blade for bow', by: '4.7 brings the wheel; V1\'s swap stands in' },
  { id: 'mount', what: 'What the world asks: mount', state: 'beside', phone: ['tap', 'prompt'], keys: ['key', 'KeyE'], pad: ['btn', 2], ok: (b, d, a) => /^Mount/.test(b.prompt || '') && a.mounted, says: 'the prompt names the mount; he swings up' },
  { id: 'getdown-prompt', what: 'What the world asks: get down', state: 'stand', phone: ['tap', 'prompt'], keys: ['key', 'KeyE'], pad: ['btn', 2], ok: (b, d, a) => b.prompt === 'Get down' && !a.mounted, says: 'the prompt names the getting down; he gets down' },
  { id: 'mend', what: 'Mend', state: 'hurt', phone: ['tap', 'flask'], keys: ['key', 'KeyH'], pad: ['btn', 14], ok: (b, d, a) => a.kumis < b.kumis && a.hp > b.hp, says: 'a flask drunk, health back' },
  { id: 'eagle', what: 'Cast the eagle', corner: false, by: '6.3', state: 'foot', phone: ['tap', 'eagle'], keys: ['key', 'KeyF'], pad: ['btn', 12], ok: (b, d, a) => a.log.includes('eagle'), says: 'placed: the eagle button reaches the game' },
  { id: 'gesture', what: 'A gesture', corner: false, by: '5.1', state: 'person', phone: ['tap', 'name'], keys: ['key', 'KeyG'], pad: ['btn', 15], ok: (b, d, a) => a.log.includes('gesture'), says: "placed: a person's name, G and Right reach the game" },
  { id: 'target', what: 'Next enemy', state: 'fight', phone: ['flick'], keys: ['key', 'Tab'], pad: ['btn', 11], ok: (b, d, a) => a.foes >= 2 && !b.focus && !!a.focus, says: 'the next enemy is picked (the plate names it)' },
  { id: 'map', what: 'Map', state: 'foot', phone: ['menu', 'map'], keys: ['key', 'KeyM'], pad: ['btns', 8, 1], ok: (b, d, a) => a.menu === 'map', says: 'the map opens' },
  { id: 'bag', what: 'Bag', state: 'foot', phone: ['menu', 'bag'], keys: ['key', 'KeyB'], pad: ['btns', 8, 2], ok: (b, d, a) => a.menu === 'bag', says: 'the bag opens' },
  { id: 'song', what: 'Song', state: 'foot', phone: ['menu', 'quests'], keys: ['key', 'KeyJ'], pad: ['btns', 8, 3], ok: (b, d, a) => a.menu === 'quests', says: 'the song opens' },
  { id: 'pause', what: 'Pause', state: 'foot', phone: ['hold', 'menu', 0.7], keys: ['key', 'Escape'], pad: ['btn', 9], ok: (b, d, a) => a.menu === 'pause', says: 'the pause opens' },
  { id: 'run', what: 'Run (the stick at its edge)', state: 'foot', phone: ['rim', 1], keys: ['keys', ['KeyW', 'ShiftLeft'], 1], pad: ['stick', [0, -1, 0, 0], 1], ok: (b, d) => d.sprinting, says: 'he runs while held' },
];

// ------------------------------------------------------------ one page a means

async function open(base, means, session) {
  const view = VIEWS[MEANS[means]];
  const page = await openGame(base, { session, view, touch: means === 'phone', query: 'fresh&title&hour=10.5' });
  const { P } = page;
  if (means === 'phone') await P.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await P.eval(readFileSync(join(ROOT, 'tools/screen/page.js'), 'utf8') + '\n;0');
  await P.eval(readFileSync(join(HERE, 'page.js'), 'utf8') + '\n;0');
  await page.ev('SCR.stage()', 180000);
  // the title is let go and left, as a player leaves it
  await P.eval(`(() => { if (window.__loading) { window.__loading.set(1, true); window.__loading.release(); } return 0; })()`);
  await page.ev('PROBE.secs(1.2)');
  const b = await P.eval('SCR.rideButton()');
  if (b) await click(P, b.x, b.y);
  await page.ev('PROBE.frames(10)');
  const open = await P.eval('window.__game.front.open');
  if (open) throw new Error('the title was not left: front.open is "' + open + '"');
  await page.ev('HANDS.setup()');
  if (OTHER) {
    // every setting the other way, kept as a player's would be, and put into the game (the graphics level too)
    await P.eval(`(() => { const m = window.__game.menus; m.prefs = ${JSON.stringify(OTHER_WAY)}; localStorage.setItem('nalati.settings', ${JSON.stringify(JSON.stringify(prefsJson(OTHER_WAY)))}); m.applySettings(); return 0; })()`);
    await page.ev('PROBE.frames(4)');
  }
  if (means === 'keys') await P.eval('window.__game.input.locked = true; 0');
  if (means === 'pad') await P.eval('HANDS.padOn(true); 0');
  return page;
}

async function click(P, x, y) {
  await P.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  await P.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await P.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
}

/** the hands of one means on one page: the verbs as a person does them */
function hands(page, means) {
  const { P } = page;
  const [w, h] = page.view;
  const step = (n) => page.ev(`SCR.step(${n})`, 60000);
  const secsF = (s) => Math.max(1, Math.round(s * 60));
  const touch = (type, x, y, id = 1) => P.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id, radiusX: 8, radiusY: 8, force: 1 }] });
  const finger = (x, y, on) => P.eval(`HANDS.finger && HANDS.finger(${x}, ${y}, ${on}); 0`);
  const key = async (want, type) => {
    const code = bound(want);
    const [k, vk] = KEY[code];
    await P.send('Input.dispatchKeyEvent', { type: type === 'down' ? 'rawKeyDown' : 'keyUp', code, key: k, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
  };
  const mouse = (type, button) => P.send('Input.dispatchMouseEvent', { type, x: Math.round(w / 2), y: Math.round(h * 0.4), button, buttons: type === 'mousePressed' ? (button === 'left' ? 1 : 2) : 0, clickCount: 1 });
  const at = async (place) => {
    const r = await P.eval(`HANDS.at(${JSON.stringify(place)})`);
    if (!r || !r.shown) throw new Error(`the ${place} place is not drawn`);
    if (!r.hit) throw new Error(`a finger on the ${place} place lands on something else`);
    return r;
  };
  return {
    /** do one line's means; returns the during read for a hold (or null) */
    async act(spec) {
      const [kind, a1, a2] = spec;
      let during = null;
      if (means === 'phone') {
        if (kind === 'tap' || kind === 'hold' || kind === 'drag') {
          const r = await at(a1);
          await finger(r.x, r.y, true);
          await touch('touchStart', r.x, r.y);
          if (kind === 'tap') await step(2);
          else {
            if (kind === 'drag') for (let i = 1; i <= 4; i++) { await touch('touchMove', r.x - i * 6, r.y - i * 4); await step(2); }
            await step(secsF(a2));
            during = await P.eval('HANDS.read()');
          }
          await touch('touchEnd', r.x, r.y);
          await finger(r.x, r.y, false);
        } else if (kind === 'menu') {
          const m = await at('menu');
          await touch('touchStart', m.x, m.y);
          await step(2);
          await touch('touchEnd', m.x, m.y);
          await step(4);
          const it = await at('pop:' + a1);
          await touch('touchStart', it.x, it.y);
          await step(2);
          await touch('touchEnd', it.x, it.y);
        } else if (kind === 'flick') {
          // the looking thumb: down in the open sky, swept 120 px and off inside a tenth of a second
          const x = Math.round(w * 0.62), y = Math.round(h * 0.28);
          await touch('touchStart', x, y, 2);
          await touch('touchMove', x + 60, y, 2);
          await touch('touchMove', x + 120, y, 2);
          await touch('touchEnd', x + 120, y, 2);
        } else if (kind === 'rim') {
          // the stick's thumb, low on its side (the right when left-handed), pushed to the stick's rim straight up
          const x = Math.round(w * (OTHER && OTHER_WAY.leftHanded ? 0.78 : 0.22)), y = Math.round(h * 0.8);
          await touch('touchStart', x, y, 3);
          await step(2);
          for (let i = 1; i <= 4; i++) { await touch('touchMove', x, y - i * 18, 3); await step(1); }
          await step(secsF(a1));
          during = await P.eval('HANDS.read()');
          await touch('touchEnd', x, y - 72, 3);
        }
      } else if (means === 'keys') {
        if (kind === 'key') { await key(a1, 'down'); await step(1); await key(a1, 'up'); }
        else if (kind === 'hold') { await key(a1, 'down'); await step(secsF(a2)); during = await P.eval('HANDS.read()'); await key(a1, 'up'); }
        else if (kind === 'keys') { for (const c of a1) await key(c, 'down'); await step(secsF(a2)); during = await P.eval('HANDS.read()'); for (const c of a1) await key(c, 'up'); }
        else if (kind === 'mouse') {
          await mouse('mousePressed', a1);
          await step(a2 ? secsF(a2) : 1);
          if (a2) during = await P.eval('HANDS.read()');
          await mouse('mouseReleased', a1);
        }
      } else {
        const pad = (i, on) => P.eval(`HANDS.pad(${i}, ${on}); 0`);
        if (kind === 'btn') { await pad(a1, true); await step(2); await pad(a1, false); }
        else if (kind === 'hold') { await pad(a1, true); await step(secsF(a2)); during = await P.eval('HANDS.read()'); await pad(a1, false); }
        else if (kind === 'btns') { for (let i = 0; i < a2; i++) { await pad(a1, true); await step(2); await pad(a1, false); await step(4); } }
        else if (kind === 'stick') { await P.eval(`HANDS.axes(${JSON.stringify(a1)}); 0`); await step(secsF(a2)); during = await P.eval('HANDS.read()'); await P.eval('HANDS.axes([0, 0, 0, 0]); 0'); }
      }
      return during;
    },
  };
}

/** the table on one means: { means, ok, lines: [{ id, ok, why }] } */
async function runMeans(base, means, session, out, shots) {
  const r = { means, ok: false, lines: [], faults: [] };
  const page = await open(base, means, session);
  const { P } = page;
  const H = hands(page, means);
  const [w, h] = page.view;
  try {
    await P.eval('window.__media.freeze(); 0');
    for (const L of LINES) {
      const line = { id: L.id, what: L.what, ok: false, corner: L.corner !== false, by: L.by || '' };
      try {
        await page.ev(`HANDS.state(${JSON.stringify(L.state)})`, 60000);
        await P.eval('window.__media.freeze(); 0');
        const before = await P.eval('HANDS.read()');
        const during = await H.act(L[means]);
        await page.ev('SCR.step(6)', 60000);
        const after = await P.eval('HANDS.read()');
        line.ok = !!L.ok(before, during || after, after);
        line.why = line.ok ? L.says : `not done: before ${brief(before)}; ${during ? 'during ' + brief(during) + '; ' : ''}after ${brief(after)}`;
      } catch (e) {
        line.why = String(e?.message || e).split('\n')[0];
      }
      r.lines.push(line);
      await P.eval('window.__game.menus.close(); 0');
    }
    if (shots) {
      // the stills for the board: in the saddle at a stand (the arc's saddle verbs, the prompt), and on foot hurt in a fight
      mkdirSync(out, { recursive: true });
      await page.ev('HANDS.state("stand")', 60000);
      await page.ev('SCR.step(20)', 60000);
      await P.eval('window.__game.combat.floaters && 0; 0');
      writeFileSync(join(out, `${means}-saddle.jpg`), await P.shot(w, h, 1, 88));
      await page.ev('HANDS.state("fight")', 60000);
      await P.eval('window.__game.player.hp = window.__game.player.maxHp * 0.55; 0');
      await page.ev('SCR.step(20)', 60000);
      writeFileSync(join(out, `${means}-foot.jpg`), await P.shot(w, h, 1, 88));
    }
    if (page.errors.length) r.faults.push('page error: ' + page.errors[0]);
  } catch (e) {
    r.faults.push(String(e?.message || e).split('\n')[0]);
  } finally {
    await page.close();
  }
  r.ok = r.faults.length === 0 && r.lines.length === LINES.length && r.lines.every((l) => l.ok);
  return r;
}

const brief = (o) => `mounted ${o.mounted}, hand ${o.hand}, act ${o.act}, dash ${o.dash}, low ${o.crouching}, guard ${o.blocking}, draw ${o.draw}, vy ${o.vy}, speed ${o.speed}, holding ${o.holding}, cd ${o.cd.join('/')}, stance ${o.stance}, kumis ${o.kumis}, hp ${o.hp}, prompt ${o.prompt}, menu "${o.menu}", focus ${o.focus}, foes ${o.foes}, whistled ${o.whistled}, calling ${o.calling}, run ${o.sprinting}, log ${o.log.join(',')}, down ${o.down}`;

// ------------------------------------------------------------ the clip

async function clip(base, session, out) {
  const r = { ok: false, faults: [], marks: {} };
  const page = await open(base, 'phone', session);
  const { P } = page;
  const [w, h] = page.view;
  const fps = 30, secs = 10, per = 2;
  const frames = join(out, 'clip-frames');
  rmSync(frames, { recursive: true, force: true });
  mkdirSync(frames, { recursive: true });
  let i = 0;
  const touch = (type, x, y) => P.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1, radiusX: 8, radiusY: 8, force: 1 }] });
  const shoot = async (n) => {
    for (let k = 0; k < n && i < fps * secs; k++, i++) {
      await P.eval('SCR.css(); 0');
      writeFileSync(join(frames, String(i).padStart(4, '0') + '.jpg'), await P.shot(w, h, 0.5, 90));
      await page.ev(`SCR.step(${per})`, 60000);
    }
  };
  const tapAt = async (place, hold = 0) => {
    const p = await P.eval(`HANDS.at(${JSON.stringify(place)})`);
    if (!p || !p.shown) { r.faults.push(`${place} not drawn at ${(i / fps).toFixed(1)} s`); return; }
    await P.eval(`HANDS.finger(${p.x}, ${p.y}, true); 0`);
    await touch('touchStart', p.x, p.y);
    await shoot(hold ? Math.round(hold * fps) : 3);
    await touch('touchEnd', p.x, p.y);
    await P.eval(`HANDS.finger(${p.x}, ${p.y}, false); 0`);
  };
  try {
    await P.eval('window.__media.freeze(); 0');
    // a fight on foot: two strikes and a roll
    await page.ev('HANDS.state("fight")', 60000);
    await P.eval('window.__game.rig.pitch = -0.2; 0');
    r.marks.fight = i / fps;
    await shoot(6);
    await tapAt('strike');
    await shoot(6);
    await tapAt('strike');
    await shoot(5);
    await tapAt('dodge');
    await shoot(8);
    // hurt: the flask by the badge
    await P.eval('window.__game.player.hp = window.__game.player.maxHp * 0.45; 0');
    await shoot(8);
    r.marks.mend = i / fps;
    await tapAt('flask');
    await shoot(14);
    // beside him: the prompt mounts
    await page.ev('HANDS.state("beside")', 60000);
    await shoot(10);
    r.marks.mount = i / fps;
    await tapAt('prompt');
    await shoot(12);
    // away up the valley: the burst, then the ease
    await P.eval('MEDIA_ADAPTER.stick({ moveY: 1 }); 0');
    await shoot(26);
    r.marks.burst = i / fps;
    await tapAt('burst');
    await shoot(30);
    await tapAt('ease');
    await shoot(14);
    // the reins let go: he comes to a stand, and the ease held there gets down
    await P.eval('MEDIA_ADAPTER.stick(null); 0');
    for (let k = 0; k < 60 && (await P.eval('Math.abs(window.__game.steed.speed)')) > 0.35; k++) await shoot(2);
    r.marks.getdown = i / fps;
    await tapAt('ease', 0.75);
    await shoot(10);
    // he wanders off; the prompt whistles him back
    await P.eval('(() => { const G = window.__game, p = G.player, s = G.steed; Object.assign(s, { x: p.pos.x + 22, z: p.pos.z + 18, y: G.world.ground(p.pos.x + 22, p.pos.z + 18), speed: 0 }); return 0; })()');
    await shoot(8);
    r.marks.whistle = i / fps;
    await tapAt('prompt');
    await shoot(fps * secs - i);
    r.end = await P.eval('HANDS.read()');
    if (page.errors.length) r.faults.push('page error: ' + page.errors[0]);
  } catch (e) {
    r.faults.push(String(e?.message || e).split('\n')[0]);
  } finally {
    await page.close();
  }
  const file = join(out, 'clip-p.mp4');
  try {
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', join(frames, '%04d.jpg'), '-vf', `scale=${w}:${h},format=yuv420p`,
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '24', '-g', String(fps), '-an', '-movflags', '+faststart', file]);
    const j = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-count_frames', '-show_entries', 'stream=width,height,nb_read_frames:format=duration', '-of', 'json', file], { encoding: 'utf8' }));
    r.probe = { duration: Number(j.format.duration), frames: Number(j.streams[0].nb_read_frames), size: j.streams[0].width + 'x' + j.streams[0].height };
    if (Math.abs(r.probe.duration - secs) > 0.05) r.faults.push(`${r.probe.duration.toFixed(2)} s long, not ${secs} s`);
  } catch (e) {
    r.faults.push('ffmpeg: ' + String(e?.message || e).split('\n')[0]);
  }
  rmSync(frames, { recursive: true, force: true });
  r.file = relative(ROOT, file);
  r.ok = r.faults.length === 0;
  return r;
}

// ------------------------------------------------------------ the board

const magick = (...a) => execFileSync('magick', a, { stdio: ['ignore', 'pipe', 'pipe'] });
const BG = '#131935';
const FONT = ['/System/Library/Fonts/Supplemental/Arial.ttf', '/System/Library/Fonts/Helvetica.ttc'].find((f) => existsSync(f));
const MONO = ['/System/Library/Fonts/Menlo.ttc', '/System/Library/Fonts/Supplemental/Courier New.ttf'].find((f) => existsSync(f));

function board(out) {
  const res = JSON.parse(readFileSync(join(HERE, 'out', 'replay.json'), 'utf8'));
  const tmp = join(out, '.board-tmp');
  rmSync(tmp, { recursive: true, force: true });
  mkdirSync(tmp, { recursive: true });
  const cell = (src, text, cw, i, crop = null) => {
    const f = join(tmp, `c${i}.png`);
    magick(src, ...(crop ? ['-gravity', 'south', '-crop', crop, '+repage'] : []), '-resize', `${cw}x`, '-background', BG, '-gravity', 'north', '-splice', '0x34', '-fill', '#e9d9a6', '-font', FONT, '-pointsize', '19', '-annotate', '+0+7', text, f);
    return f;
  };
  let k = 0;
  const pics = [];
  // a desktop is cut to the middle of its foot, where the bar and the prompt are
  for (const [m, label, cw] of [['phone', 'a phone', 330], ['keys', 'keys and a mouse', 760], ['pad', 'a pad', 760]]) {
    for (const s of ['saddle', 'foot']) {
      const f = join(out, `${m}-${s}.jpg`);
      if (existsSync(f)) pics.push(cell(f, `${label}: ${s === 'saddle' ? 'in the saddle, at a stand' : 'on foot, hurt, in a fight'}`, cw, k++, m === 'phone' ? null : '960x300+0+0'));
    }
  }
  // the phone's two beside the table; under them, keys a row and the pad a row
  const desk = join(tmp, 'desk.png');
  magick(...pics.slice(2), '-background', BG, '-gravity', 'center', '-smush', '14', desk);
  // the table: a line a verb, a column a means
  const by = Object.fromEntries(res.map((r) => [r.means, Object.fromEntries(r.lines.map((l) => [l.id, l]))]));
  const pad = (s, n) => (s.length > n ? s.slice(0, n - 1) + '.' : s + ' '.repeat(n - s.length));
  const rows = [pad('7.16, a line a verb', 30) + pad('phone', 7) + pad('keys', 7) + pad('pad', 7) + 'when', ''];
  for (const L of LINES) {
    const mark = (m) => { const l = by[m]?.[L.id]; return l ? (l.ok ? 'pass' : 'FAIL') : '-'; };
    rows.push(pad(L.what.replace('What the world asks', 'The prompt'), 30) + pad(mark('phone'), 7) + pad(mark('keys'), 7) + pad(mark('pad'), 7) + (L.corner === false ? 'placed; ' + L.by + ' passes it' : L.by ? 'now; ' + L.by.split(';')[0] : 'now'));
  }
  const table = join(tmp, 'table.png');
  magick('-size', '880x', '-background', BG, '-fill', '#f1e6c4', '-font', MONO, '-pointsize', '17', 'label:' + rows.join('\n'), '-bordercolor', BG, '-border', '20', table);
  const top = join(tmp, 'top.png');
  magick(...pics.slice(0, 2), table, '-background', BG, '-gravity', 'north', '+smush', '14', top);
  const file = join(out, 'board.jpg');
  const parts = [top, desk];
  magick(...parts, '-background', BG, '-gravity', 'center', '-smush', '16', '-bordercolor', BG, '-border', '18', '-gravity', 'north', '-splice', '0x46', '-fill', '#ffffff', '-font', FONT, '-pointsize', '25',
    '-annotate', '+0+12', 'Nalati, the hands (order 2.11a): 7.16 on a phone, on keys and on a pad, in brass', '-quality', '88', file);
  rmSync(tmp, { recursive: true, force: true });
  return relative(ROOT, file);
}

// ------------------------------------------------------------ main

async function main() {
  const args = process.argv.slice(2);
  const cmd = args[0] && !args[0].startsWith('--') ? args[0] : 'replay';
  const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
  OTHER = args.includes('--other');
  const say = (s) => console.log('hands: ' + s);
  const out = resolve(opt('out', join(ROOT, 'docs/look/hands')));
  mkdirSync(out, { recursive: true });
  const session = opt('session', 'nalati-media-31');
  if (cmd === 'board') { say('PASS board: ' + board(out)); return 0; }
  const dist = resolve(opt('dist', join(ROOT, 'dist')));
  if (!opt('url') && !existsSync(join(dist, 'index.html'))) { say('FAIL no built game at ' + dist); return 2; }
  let server = null;
  let code = 1;
  for (const sig of ['SIGINT', 'SIGTERM']) process.once(sig, async () => { await closeSession(session); server?.stop(); process.exit(130); });
  try {
    let base = opt('url');
    if (!base) { server = await serveDist(dist, Number(opt('port', 0))); base = server.url; }
    mkdirSync(join(HERE, 'out'), { recursive: true });
    if (cmd === 'clip') {
      const r = await clip(base, session, out);
      writeFileSync(join(HERE, 'out', 'clip.json'), JSON.stringify(r, null, 1) + '\n');
      say(`${r.ok ? 'PASS' : 'FAIL'} clip: ${r.probe ? `${r.probe.duration.toFixed(2)} s, ${r.probe.frames} frames, ${r.probe.size}` : 'not cut'}; ` + Object.entries(r.marks).map(([k, v]) => `${k} ${v.toFixed(1)} s`).join(', ') + `; ${r.file}` + (r.ok ? '' : ' -- ' + r.faults.join('; ')));
      return r.ok ? 0 : 1;
    }
    const results = [];
    for (const m of opt('means', 'phone,keys,pad').split(',')) {
      const r = await runMeans(base, m, session, out, !args.includes('--no-shots'));
      results.push(r);
      const pass = r.lines.filter((l) => l.ok).length;
      say(`${r.ok ? 'pass' : 'FAIL'} ${m}: ${pass} of ${LINES.length} lines` + (r.ok ? '' : ' -- ' + [...r.faults, ...r.lines.filter((l) => !l.ok).map((l) => `${l.id}: ${l.why}`)].join('; ')));
    }
    writeFileSync(join(HERE, 'out', 'replay.json'), JSON.stringify(results, null, 1) + '\n');
    const passed = results.filter((r) => r.ok).length;
    const corner = LINES.filter((l) => l.corner !== false).length;
    say(`${passed === results.length ? 'PASS' : 'FAIL'} ${passed} of ${results.length} means: every line of 7.16 done on each (${corner} the corner's, done; ${LINES.length - corner} placed, passed by their orders: ${LINES.filter((l) => l.corner === false).map((l) => l.what.toLowerCase() + ' ' + l.by).join(', ')})`);
    code = passed === results.length ? 0 : 1;
  } catch (e) {
    say('FAIL ' + String(e?.message || e).split('\n')[0]);
  } finally {
    await closeSession(session);
    server?.stop();
  }
  return code;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().then((c) => process.exit(c));
