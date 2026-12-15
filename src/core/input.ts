// One input state for keyboard + mouse, touch and a pad (V2-BUILD 7.16, the
// table of the hands; order 2.11a).
//
// Touch: a floating stick under the left thumb, look-drag under the right
// thumb, and HUD buttons that call press()/release(). A finger that goes down
// on a HUD button can keep dragging to aim (PUBG style): the button forwards
// its pointer moves to drag(). A quick flick of the looking thumb is the next
// enemy.
//
// Keys: V1's, kept wherever V1 had the verb, and 7.16's where it had none
// (G a gesture, Tab the next enemy). Q is a tap and a hold: a tap is the
// stance, a hold the weapon wheel.
//
// A pad: the standard mapping, read every frame (readPad below).

export type Btn =
  | 'attack' | 'fire' | 'aim' | 'jump' | 'dodge' | 'interact' | 'swap' | 'sprint' | 'crouch'
  | 'skill1' | 'skill2' | 'skill3' | 'whistle' | 'eagle' | 'potion' | 'map' | 'bag' | 'quests' | 'pause' | 'block'
  // in the saddle (order 2.5): the burst, and easing him back a gait
  | 'burst' | 'ease'
  // order 2.11a: the weapon's move of the stance on the arc, the stance (the badge's tap), a gesture, the next enemy
  | 'move' | 'stance' | 'gesture' | 'target'
  // order 4.7: the sheet of rider and horse
  | 'sheet'
  // the one button, as a pad has it (View): map, then bag, then song, then shut
  | 'menu'
  // the game's own full screen, which holds Escape for the pause (src/core/fullscreen.ts)
  | 'full';

/** What a tap or a hold does: a button pressed once, or a thing done (the HUD's one button opens its list). */
export type Act = Btn | (() => void);

/** How long a press must last to be a hold (the badge, the ease at a stand, the dodge), seconds. */
export const HOLD_S = 0.42;

/**
 * A key presses one thing, or the thing it is on foot and the thing it is in the saddle (V2-BUILD 7.16): Shift is
 * the run on foot and the burst in the saddle, Ctrl the dodge on foot and the ease in the saddle. The rider's
 * body takes the one that is his now and never reads the other.
 */
/**
 * A Mac's keyboard (Jake, 2026-12-15: "emoji keyboard keeps going up"): the corner key under Shift is the Globe key,
 * which opens the emoji picker and which no page can take, and Control beside it makes the system's own chords
 * (Control and Space, Control and an arrow). So on a Mac the dodge begins on V, with Option as its second key, and
 * Control begins on nothing (a player can still put a thing on it).
 */
export const MAC = typeof navigator !== 'undefined' && /Macintosh|Mac OS X/.test(navigator.userAgent ?? '');
const DODGE_KEY = MAC ? 'KeyV' : 'ControlLeft';
const KEYS: Record<string, Btn | Btn[]> = {
  Space: 'jump', ShiftLeft: ['sprint', 'burst'], ShiftRight: ['sprint', 'burst'], KeyC: 'crouch', [DODGE_KEY]: ['dodge', 'ease'], AltLeft: MAC ? ['dodge', 'ease'] : 'dodge', ...(MAC ? {} : { KeyV: 'dodge' as Btn }),
  KeyE: 'interact', KeyR: 'whistle', KeyF: 'eagle', KeyH: 'potion', KeyG: 'gesture', Tab: 'target',
  // 1 is the weapon's move: the stance's on the arc (V1's first skill until the stance is changed); 2 and 3 stay V1's
  Digit1: 'move', Digit2: 'skill2', Digit3: 'skill3', KeyM: 'map', KeyI: 'bag', KeyB: 'bag', KeyJ: 'quests', KeyL: 'quests', KeyK: 'sheet', Escape: 'pause', KeyP: 'pause',
  // (F, the usual key for it, is the eagle's)
  KeyY: 'full',
};
/** Keys that are a tap and a hold: a tap presses one thing as the key comes up, a hold the other once it has lasted HOLD_S. */
const TAP_HOLD: Record<string, [Btn, Btn]> = { KeyQ: ['stance', 'swap'] };

/**
 * The keys a player can change (order 4.7a), each a thing done and the key it is on to begin with. The four ways
 * are read every frame; the rest press what KEYS has for their first key. A key given to one is taken from any
 * other that had it, and from the second keys (the arrows, Alt and V, I, L, P, the right Shift) too.
 */
export const BINDABLE: ReadonlyArray<{ id: string; word: string; key: string }> = [
  { id: 'up', word: 'Ahead', key: 'KeyW' }, { id: 'down', word: 'Back', key: 'KeyS' },
  { id: 'left', word: 'Left', key: 'KeyA' }, { id: 'right', word: 'Right', key: 'KeyD' },
  { id: 'jump', word: 'Jump', key: 'Space' }, { id: 'run', word: 'Run; burst', key: 'ShiftLeft' },
  { id: 'dodge', word: 'Dodge; ease', key: DODGE_KEY }, { id: 'low', word: 'Stay low', key: 'KeyC' },
  { id: 'use', word: 'What the world asks', key: 'KeyE' }, { id: 'move', word: "The weapon's move", key: 'Digit1' },
  { id: 'stance', word: 'Stance; weapon wheel', key: 'KeyQ' }, { id: 'whistle', word: 'Whistle', key: 'KeyR' },
  { id: 'eagle', word: 'Cast the eagle', key: 'KeyF' }, { id: 'mend', word: 'Mend', key: 'KeyH' },
  { id: 'gesture', word: 'A gesture', key: 'KeyG' }, { id: 'target', word: 'Next enemy', key: 'Tab' },
  { id: 'map', word: 'Map', key: 'KeyM' }, { id: 'bag', word: 'Bag', key: 'KeyB' },
  { id: 'song', word: 'Song', key: 'KeyJ' }, { id: 'sheet', word: 'Rider and horse', key: 'KeyK' },
  { id: 'full', word: 'Full screen', key: 'KeyY' },
  { id: 'pause', word: 'Pause', key: 'Escape' },
];
const WAYS = ['up', 'down', 'left', 'right'] as const;
/** the second keys of the ways: the arrows */
const WAY_KEYS: Record<(typeof WAYS)[number], string> = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
/** Escape always pauses and closes, whatever else is changed (a player must never lock himself out) */
const FIXED = new Set(['Escape']);

/** A key's name as a player reads it: KeyQ is Q, Digit1 is 1, ShiftLeft is Shift. */
export function keyName(code: string): string {
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return 'Num ' + code.slice(6);
  if (code.startsWith('Arrow')) return code.slice(5);
  const short: Record<string, string> = { ShiftLeft: 'Shift', ShiftRight: 'R Shift', ControlLeft: 'Ctrl', ControlRight: 'R Ctrl', AltLeft: MAC ? 'Option' : 'Alt', AltRight: MAC ? 'R Option' : 'R Alt', Escape: 'Esc', Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\', CapsLock: 'Caps', MetaLeft: 'Cmd', MetaRight: 'R Cmd' };
  return short[code] ?? code;
}

/** A flick of the looking thumb (the next enemy): down and up inside `ms`, `px` or more apart. */
const FLICK = { ms: 250, px: 60 };
/** px: one mouse event moves the look this far at most (a jump of the cursor is not a look) */
const MOUSE_JUMP = 120;

/**
 * Keys the page never answers, bound or not: the browser's own use of them (a scroll, the focus moved, Firefox's
 * quick find on ' and /, Backspace as "back", Alt opening a menu bar) is stopped on the way down and on the way up.
 * Escape is left alone: it is the browser's way out of a taken mouse and of full screen.
 */
const QUIET = new Set(['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Quote', 'Slash', 'Backspace', 'AltLeft', 'AltRight']);
/** ms: the mouse is not asked for twice inside this (an ask still in the browser's hands) */
const LOCK_ASK_MS = 300;
/** Refusals before a browser that has never once given the mouse is taken for one that never will (the drag looks). */
const LOCK_REFUSALS = 3;

/** Arrows and WASD: read every frame in update(), not through KEYS. */
const MOVE_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
/** Bound keys that never count as a keyboard taking over: a Bluetooth keyboard's lone modifier, and Tab (a keyboard cover's focus key). */
const MODIFIERS = new Set(['ShiftLeft', 'ShiftRight', 'ControlLeft', 'AltLeft', 'Tab']);
/**
 * Keys whose press means a keyboard is being played on, so prompts become key
 * names: the movement keys and every key the game binds except the modifiers.
 * Anything else (volume, media, a lone modifier, a key the game does not bind)
 * leaves the last device as it was. Appendix A item 14.
 */
export const PLAY_KEYS: ReadonlySet<string> = new Set([...MOVE_KEYS, ...[...Object.keys(KEYS), ...Object.keys(TAP_HOLD)].filter((k) => !MODIFIERS.has(k))]);

/**
 * A pad, by the standard mapping's button numbers (V2-BUILD 7.16). A and B are two things each: the burst and
 * the ease in the saddle, the jump and the dodge on foot. Y is a tap and a hold (the stance; the weapon wheel).
 */
const PAD: Array<[number, Btn[], Btn[]]> = [
  [0, ['jump'], ['burst']], // A
  [1, ['dodge'], ['ease']], // B
  [2, ['interact'], ['interact']], // X: what the world asks
  [5, ['move'], ['move']], // RB: the weapon's move
  [6, ['aim', 'block'], ['aim', 'block']], // LT: guard, or draw
  [7, ['attack', 'fire'], ['attack', 'fire']], // RT: strike
  [8, ['menu'], ['menu']], // View: map, bag, song, one after the other
  [9, ['pause'], ['pause']], // Menu
  [11, ['target'], ['target']], // RS: the next enemy
  [12, ['eagle'], ['eagle']], // Up
  [13, ['whistle'], ['whistle']], // Down
  [14, ['potion'], ['potion']], // Left: mend
  [15, ['gesture'], ['gesture']], // Right
];
const PAD_Y = 3;
/** the right stick's look, radians a second at full tilt (across, up and down) */
const PAD_LOOK = [2.6, 1.6];

export interface InputSettings {
  /** Mouse radians per pixel. */
  mouse: number;
  /** Touch radians per CSS pixel at slow speeds. */
  touch: number;
  /** Extra turn rate for fast swipes (0 = linear). */
  touchAccel: number;
  invertY: boolean;
  /** Right-click aims and lets go on alternate clicks, rather than while held (Appendix A item 8). The guard on the same button stays a hold. */
  aimToggle: boolean;
  /** The pad's right stick: a multiplier on its look (order 4.7a). */
  pad: number;
  /** The stick under the right thumb and the looking under the left (order 4.7a; the HUD mirrors to match). */
  leftHanded: boolean;
}

export class Input {
  moveX = 0; // + right
  moveY = 0; // + forward
  /** Look deltas accumulated this frame, radians (+x turns right, +y looks up). */
  lookX = 0;
  lookY = 0;
  /** Multiplier on look speed (aim zoom slows it down). */
  lookScale = 1;
  readonly down = new Set<Btn>();
  readonly pressed = new Set<Btn>();
  readonly released = new Set<Btn>();
  /** The last device used was a touch screen. */
  touch = false;
  /** Game-play input is ignored while a menu is open. */
  blocked = false;
  /** Mouse is captured (desktop). */
  locked = false;
  /**
   * The browser will not give the mouse: it has refused LOCK_REFUSALS times and never once given it (a frame that is
   * not allowed the lock). The mouse then looks by dragging and its buttons still strike; every click still asks.
   */
  noLock = false;
  /** The mouse has been given at least once (so a refusal is the browser's wait after an Escape, not a browser that never locks). */
  everLocked = false;
  /** Refusals since the mouse was last given. */
  refusals = 0;
  /** The game let the mouse go itself (a panel opened): the loss that follows is not the player's (onLockLost is not called). */
  scriptUnlock = false;
  /** The mouse was taken away and the game did not ask for it: Escape, another window, the browser's own doing. */
  onLockLost: (() => void) | null = null;
  private lockAskedAt = -1e9;
  /** mouse moves to drop after the mouse is given (the browser's own jump as it takes the cursor) */
  private skipMove = 0;
  readonly settings: InputSettings = { mouse: 0.0023, touch: 0.0062, touchAccel: 0.55, invertY: false, aimToggle: false, pad: 1, leftHanded: false };
  /** The keys as they are now (order 4.7a): a code to what it presses, the tap-and-holds, and the four ways' keys. */
  private keyMap: Record<string, Btn | Btn[]> = { ...KEYS };
  private holdMap: Record<string, [Btn, Btn]> = { ...TAP_HOLD };
  private ways: Record<(typeof WAYS)[number], string[]> = { up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'] };
  /** the codes that mean a keyboard is played on (PLAY_KEYS, for the keys as they are now) */
  private playKeys: Set<string> = new Set(PLAY_KEYS);
  /** Each bindable thing's key now (BINDABLE's ids). */
  readonly binds: Record<string, string> = Object.fromEntries(BINDABLE.map((b) => [b.id, b.key]));
  /**
   * Change keys (order 4.7a): the ids given take the codes given, any other bindable thing or second key on the same
   * code loses it, and every id not given keeps its own. Unknown ids and codes that are not keys are left out.
   */
  bindKeys(changes: Record<string, string>): void {
    for (const [id, code] of Object.entries(changes)) {
      const b = BINDABLE.find((x) => x.id === id);
      if (!b || typeof code !== 'string' || !code || (FIXED.has(b.key) && code !== b.key) || (FIXED.has(code) && b.key !== code)) continue;
      for (const o of BINDABLE) if (o.id !== id && this.binds[o.id] === code) this.binds[o.id] = '';
      this.binds[id] = code;
    }
    this.bindsRev++;
    this.rebuildKeys();
  }
  /** Counts each change of the keys, so what shows them knows to draw them again. */
  bindsRev = 0;
  /** The key a bindable thing is on now, as a player reads it ('' when it has none). */
  keyFor(id: string): string {
    const c = this.binds[id];
    return c ? keyName(c) : '';
  }
  private rebuildKeys(): void {
    const taken = new Set(Object.values(this.binds).filter(Boolean));
    const firstOf = (code: string): Btn | Btn[] | undefined => KEYS[code];
    const map: Record<string, Btn | Btn[]> = {};
    // the second keys stay where nothing bound has taken them
    const seconds: Record<string, Btn | Btn[]> = { ShiftRight: KEYS.ShiftRight, AltLeft: KEYS.AltLeft, KeyV: KEYS.KeyV, KeyI: KEYS.KeyI, KeyL: KEYS.KeyL, KeyP: KEYS.KeyP, Digit2: KEYS.Digit2, Digit3: KEYS.Digit3 };
    for (const [c, b] of Object.entries(seconds)) if (!taken.has(c)) map[c] = b;
    const hold: Record<string, [Btn, Btn]> = {};
    for (const b of BINDABLE) {
      const code = this.binds[b.id];
      if (!code || (WAYS as readonly string[]).includes(b.id)) continue;
      if (TAP_HOLD[b.key]) hold[code] = TAP_HOLD[b.key];
      else {
        const what = firstOf(b.key);
        if (what) map[code] = what;
      }
    }
    for (const w of WAYS) {
      const second = WAY_KEYS[w];
      this.ways[w] = [this.binds[w], taken.has(second) ? '' : second].filter(Boolean);
    }
    this.keyMap = map;
    this.holdMap = hold;
    this.playKeys = new Set([...WAYS.flatMap((w) => this.ways[w]), ...[...Object.keys(map), ...Object.keys(hold)].filter((k) => !MODIFIERS.has(k))]);
  }
  /** Stick state for the HUD to draw. */
  readonly stick = { active: false, ox: 0, oy: 0, x: 0, y: 0, r: 56 };
  /** Called on any first gesture (audio unlock). */
  onGesture: (() => void) | null = null;
  /** The full screen's key went down (in its own event: src/core/fullscreen.ts toggleFullscreen). */
  onFull: (() => void) | null = null;
  /** Test hook: forces movement and held buttons. */
  script: { moveX?: number; moveY?: number; hold?: Btn[] } | null = null;
  /** The rider is in the saddle (the rider's body sets it): a pad's A and B are the burst and the ease there. */
  saddle = false;
  /** A pad was read this frame with its stick off centre or a button down. */
  pad = false;
  /** The last thing played on was a pad (prompts name its buttons); a key, the mouse or a touch clears it. */
  padLast = false;
  /** The clock tap-and-hold is timed on, seconds (a test may set it). */
  clock: () => number = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;

  private keys = new Set<string>();
  private padDown = new Map<number, Btn[]>();
  /**
   * tap-and-hold sources held down now (a key's code, 'pad3', or a place on the HUD): when it went down, what its
   * tap and its hold do (a button pressed once, or a thing done), and whether its hold has fired
   */
  private tapHold = new Map<string, { t: number; tap: Act; hold: Act; fired: boolean }>();
  private padRim = false;
  private padT = -1;
  private rim = false;
  private stickId = -1;
  private lookId = -1;
  private lastX = 0;
  private lastY = 0;
  private lastT = 0;
  /** the looking thumb's touch: where and when it came down, to tell a flick */
  private lookX0 = 0;
  private lookY0 = 0;
  private lookT0 = 0;
  private el: HTMLElement;

  constructor(el: HTMLElement) {
    this.el = el;
    window.addEventListener('keydown', (e) => this.key(e, true));
    window.addEventListener('keyup', (e) => this.key(e, false));
    window.addEventListener('blur', () => this.clear());
    window.addEventListener('pagehide', () => this.clear());
    document.addEventListener('visibilitychange', () => this.clear());
    document.addEventListener('pointerlockchange', () => {
      const was = this.locked;
      this.locked = document.pointerLockElement === el;
      if (this.locked) {
        this.noLock = false;
        this.everLocked = true;
        this.refusals = 0;
        this.skipMove = 1;
      } else if (was) {
        // what the mouse held is let go with it (a strike or a guard held as the lock went would stay held)
        for (const b of ['attack', 'fire', 'aim', 'block'] as Btn[]) this.release(b);
        const own = this.scriptUnlock;
        this.scriptUnlock = false;
        if (!own) this.onLockLost?.();
      }
    });
    // a refused ask. The browser refuses for a second or so after the player's own Escape, and when the window is
    // not in front: neither is a browser that never locks, so one refusal ends nothing and the next click asks again
    // (Jake, 2026-12-15: one refusal turned the mouse's look off until the page was loaded again). Only a browser
    // that has never given the mouse and has refused LOCK_REFUSALS times is played by dragging (pmove).
    document.addEventListener('pointerlockerror', () => this.refused());
    el.addEventListener('pointerdown', (e) => this.pdown(e));
    el.addEventListener('pointermove', (e) => this.pmove(e));
    el.addEventListener('pointerup', (e) => this.pup(e));
    el.addEventListener('pointercancel', (e) => this.pup(e));
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('wheel', (e) => {
      // (a trackpad's pinch comes as a wheel with Control down: it is the page's zoom, stopped in src/core/page-guard.ts,
      // and never the lens's distance)
      if (e.ctrlKey) return;
      this.wheel += Math.sign(e.deltaY);
    }, { passive: true });
  }
  /** Scroll steps this frame (camera distance). */
  wheel = 0;

  private key(e: KeyboardEvent, down: boolean): void {
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
    // Command is the browser's and the system's (reload, close, the next window): a key pressed with it is not the
    // game's. macOS sends no keyup for a key let go while Command is down, so as Command comes up every key is let go
    // (a way held through Command and Tab kept the rider walking).
    if (e.code === 'MetaLeft' || e.code === 'MetaRight') {
      if (!down) this.clear();
      return;
    }
    if (e.metaKey) return;
    // the browser's own answer to a key the game plays on, each time it repeats and as it comes up too
    if (e.code !== 'Escape' && (QUIET.has(e.code) || this.playKeys.has(e.code) || !!this.keyMap[e.code] || !!this.holdMap[e.code])) e.preventDefault();
    if (e.repeat) return;
    if (down && this.playKeys.has(e.code)) this.touch = false;
    if (down && (this.playKeys.has(e.code) || MODIFIERS.has(e.code))) this.padLast = false;
    if (down) this.onGesture?.();
    if (down) this.keys.add(e.code);
    else this.keys.delete(e.code);
    const th = this.holdMap[e.code];
    if (th) {
      if (down) this.holdDown(e.code, th[0], th[1]);
      else this.holdUp(e.code);
      return;
    }
    const b = this.keyMap[e.code];
    // the full screen is taken in the key's own event, the one the browser grants it to, and in a panel as well
    if (down && b === 'full') {
      this.onFull?.();
      return;
    }
    if (b) {
      for (const one of typeof b === 'string' ? [b] : b) {
        if (down) this.press(one);
        else this.release(one);
      }
    }
  }

  /**
   * A tap-and-hold source goes down (a key, a pad's button, a place under the thumb): nothing is done yet. Held
   * HOLD_S it is a hold, done at the start of that frame, before the game reads its buttons; let up before, a tap.
   */
  holdDown(src: string, tap: Act, hold: Act): void {
    if (!this.tapHold.has(src)) this.tapHold.set(src, { t: this.clock(), tap, hold, fired: false });
  }
  /** Is a tap-and-hold source still down after its hold fired (the weapon wheel stays open while it is)? */
  holding(): boolean {
    for (const h of this.tapHold.values()) if (h.fired) return true;
    return false;
  }
  /** it comes up: a tap, unless its hold has fired already (`cancel`: nothing) */
  holdUp(src: string, cancel = false): void {
    const h = this.tapHold.get(src);
    if (!h) return;
    this.tapHold.delete(src);
    if (!h.fired && !cancel) this.act(h.tap);
  }
  private act(a: Act): void {
    if (typeof a === 'function') a();
    else this.tap(a);
  }
  /** one press, let go at once: it is hit() on the next frame the game reads */
  tap(b: Btn): void {
    this.press(b);
    this.release(b);
  }

  /**
   * Take the mouse back as a panel or a card closes (Gate 4 B12: after the map, and after the title's "Ride on", the
   * mouse turned nothing until the canvas was clicked again). The browser grants it only on a fresh click or key; a
   * refused ask is quiet, and the next click on the canvas takes it as before. Never on a touch screen or a pad.
   */
  relock(): void {
    if (this.locked || this.touch || this.padLast || document.pointerLockElement) return;
    // asked only with a fresh gesture in hand (the click or key that shut the panel): an ask the browser must refuse
    // would be taken for a browser that never locks (pointerlockerror)
    const ua = (navigator as Navigator & { userActivation?: { isActive: boolean } }).userActivation;
    if (!ua?.isActive) return;
    this.lock();
  }

  /**
   * Ask the browser for the mouse. A refusal is counted (refused) and ends nothing: the next click asks again. Not
   * asked twice inside LOCK_ASK_MS, so an ask still in the browser's hands is not doubled.
   */
  lock(): void {
    if (this.locked || document.pointerLockElement) return;
    const now = performance.now();
    if (now - this.lockAskedAt < LOCK_ASK_MS) return;
    this.lockAskedAt = now;
    try {
      // (a browser that answers with a promise rejects it and sends pointerlockerror as well: the error counts the
      // refusal once, and the rejection is only kept from the console)
      const p = this.el.requestPointerLock?.() as unknown as Promise<void> | undefined;
      p?.catch?.(() => {});
    } catch {
      this.refused();
    }
  }
  private refused(): void {
    this.refusals++;
    if (!this.everLocked && this.refusals >= LOCK_REFUSALS) this.noLock = true;
  }
  /** The mouse is the game's to take and it does not have it: a click on the picture takes it (the HUD says so). */
  get wantsLock(): boolean {
    return !this.locked && !this.noLock && !this.touch && !this.padLast && !this.blocked && (this.everLocked || this.refusals > 0);
  }

  private pdown(e: PointerEvent): void {
    this.onGesture?.();
    this.padLast = false;
    if (e.pointerType === 'mouse') {
      this.touch = false;
      // (the middle button's own scroll-by-dragging is not the game's)
      if (e.button === 1) e.preventDefault?.();
      if (this.blocked) return;
      if (!this.locked) {
        // the click that takes the mouse is not a strike; where the browser never gives it, the click is both
        this.lock();
        if (!this.noLock) return;
      }
      if (e.button === 0) this.press('attack'), this.press('fire');
      else if (e.button === 2) {
        if (!this.settings.aimToggle) this.press('aim');
        else if (this.down.has('aim')) this.release('aim');
        else this.press('aim');
        this.press('block');
      }
      return;
    }
    this.touch = true;
    if (this.blocked) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const portrait = h > w;
    // left thumb zone: lower-left quarter in portrait, left 40% in landscape
    // a left-handed layout (order 4.7a) puts the stick under the right thumb and the looking under the left
    const cx = this.settings.leftHanded ? w - e.clientX : e.clientX;
    const inStick = portrait ? cx < w * 0.5 && e.clientY > h * 0.45 : cx < w * 0.4;
    if (inStick && this.stickId < 0) {
      this.stickId = e.pointerId;
      const s = this.stick;
      s.active = true;
      s.ox = e.clientX;
      s.oy = e.clientY;
      s.x = s.y = 0;
    } else if (this.lookId < 0) {
      this.lookId = e.pointerId;
      this.lastX = this.lookX0 = e.clientX;
      this.lastY = this.lookY0 = e.clientY;
      this.lastT = this.lookT0 = e.timeStamp;
    }
    try {
      this.el.setPointerCapture?.(e.pointerId);
    } catch {
      /* the finger has already lifted */
    }
  }

  private pmove(e: PointerEvent): void {
    if (e.pointerType === 'mouse') {
      // relative motion under pointer lock, so the mouse never runs off the window's edge; without the lock, the
      // same relative motion while a button is held (a drag). One event's jump is capped: a cursor
      // carried across the window to a button (or the browser's own spike as the lock is taken) is not a look that
      // throws the lens at the sky (Gate 4, ctl-3: after each lock the picture tipped up until it was mostly sky)
      if (this.skipMove > 0 && this.locked) {
        this.skipMove--;
        return;
      }
      // (without the lock a held button drags the look, whether the browser never locks or has only not yet)
      if ((this.locked || e.buttons) && !this.blocked) {
        const mx = Math.max(-MOUSE_JUMP, Math.min(MOUSE_JUMP, e.movementX));
        const my = Math.max(-MOUSE_JUMP, Math.min(MOUSE_JUMP, e.movementY));
        this.lookX += mx * this.settings.mouse * this.lookScale;
        this.lookY -= my * this.settings.mouse * this.lookScale * (this.settings.invertY ? -1 : 1);
      }
      return;
    }
    if (e.pointerId === this.stickId) {
      const s = this.stick;
      let dx = e.clientX - s.ox;
      let dy = e.clientY - s.oy;
      const d = Math.hypot(dx, dy);
      if (d > s.r) {
        // the stick base follows a thumb that drags past the rim
        s.ox += (dx / d) * (d - s.r);
        s.oy += (dy / d) * (d - s.r);
        dx = (dx / d) * s.r;
        dy = (dy / d) * s.r;
      }
      s.x = dx / s.r;
      s.y = dy / s.r;
    } else if (e.pointerId === this.lookId) {
      this.drag(e.clientX - this.lastX, e.clientY - this.lastY, e.timeStamp - this.lastT);
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      this.lastT = e.timeStamp;
    }
  }

  private pup(e: PointerEvent): void {
    if (e.pointerType === 'mouse') {
      if (e.button === 0) this.release('attack'), this.release('fire');
      else if (e.button === 2) {
        if (!this.settings.aimToggle) this.release('aim');
        this.release('block');
      }
      return;
    }
    if (e.pointerId === this.stickId) {
      this.stickId = -1;
      this.stick.active = false;
      this.stick.x = this.stick.y = 0;
    } else if (e.pointerId === this.lookId) {
      this.lookId = -1;
      // a flick: the looking thumb down and off again inside a quarter second, having swept 60 px or more
      if (e.type === 'pointerup' && !this.blocked && e.timeStamp - this.lookT0 < FLICK.ms && Math.hypot(e.clientX - this.lookX0, e.clientY - this.lookY0) >= FLICK.px) this.tap('target');
    }
  }

  /** Touch look: pixels moved over dt ms. Slow drags are precise, flicks turn far. */
  drag(dx: number, dy: number, dtMs: number): void {
    if (this.blocked) return;
    const s = this.settings;
    const speed = Math.hypot(dx, dy) / Math.max(4, dtMs); // px per ms
    const gain = s.touch * (1 + s.touchAccel * Math.min(1, speed / 1.6)) * this.lookScale;
    this.lookX += dx * gain;
    this.lookY -= dy * gain * 0.8 * (s.invertY ? -1 : 1);
  }

  press(b: Btn): void {
    if (this.blocked && b !== 'pause' && b !== 'map' && b !== 'bag' && b !== 'quests' && b !== 'menu') return;
    if (!this.down.has(b)) this.pressed.add(b);
    this.down.add(b);
  }
  release(b: Btn): void {
    if (this.down.delete(b)) this.released.add(b);
  }
  /** True once per press. */
  hit(b: Btn): boolean {
    return this.pressed.has(b);
  }
  held(b: Btn): boolean {
    return this.down.has(b);
  }

  private clear(): void {
    this.keys.clear();
    this.tapHold.clear();
    for (const b of this.down) this.released.add(b);
    this.down.clear();
    this.stickId = this.lookId = -1;
    this.stick.active = false;
    this.stick.x = this.stick.y = 0;
  }

  /** Call at the start of the frame, before reading. */
  update(): void {
    const k = this.keys;
    const on = (w: (typeof WAYS)[number]): number => (this.ways[w].some((c) => k.has(c)) ? 1 : 0);
    let x = on('right') - on('left');
    let y = on('up') - on('down');
    if (x && y) {
      x *= 0.7071;
      y *= 0.7071;
    }
    if (this.stick.active) {
      // dead zone, then a curve so a half-tilt is a walk
      const sx = this.stick.x;
      const sy = -this.stick.y;
      const d = Math.hypot(sx, sy);
      const m = d < 0.14 ? 0 : Math.min(1, (d - 0.14) / 0.72);
      x = d > 0 ? (sx / d) * m : 0;
      y = d > 0 ? (sy / d) * m : 0;
      // a thumb pushed to the rim means: run
      if (d > 0.93 && !this.rim) this.press('sprint');
      else if (d <= 0.93 && this.rim) this.release('sprint');
      this.rim = d > 0.93;
    } else if (this.rim) {
      this.release('sprint');
      this.rim = false;
    }
    const pad = this.readPad();
    if (pad && Math.hypot(pad.x, pad.y) > Math.hypot(x, y)) {
      x = pad.x;
      y = pad.y;
    }
    // a tap-and-hold source held this long is a hold
    if (this.tapHold.size) {
      const now = this.clock();
      for (const h of this.tapHold.values()) {
        if (!h.fired && now - h.t >= HOLD_S) {
          h.fired = true;
          this.act(h.hold);
        }
      }
    }
    if (this.script) {
      x = this.script.moveX ?? x;
      y = this.script.moveY ?? y;
      for (const b of this.script.hold ?? []) this.press(b);
    }
    if (this.blocked) x = y = 0;
    this.moveX = x;
    this.moveY = y;
  }

  /**
   * The first pad, by the standard mapping (V2-BUILD 7.16; the PAD table above). The left stick gives the line;
   * in the saddle its full tilt is a canter (the burst asks for the gallop, order 2.5), on foot its edge is a run.
   * The right stick looks. A button's verbs are taken as it goes down, so A pressed on foot stays the jump until
   * it comes up. Returns the left stick, or null with no pad.
   */
  private readPad(): { x: number; y: number } | null {
    const nav = typeof navigator === 'undefined' ? null : (navigator as Navigator & { getGamepads?: () => (Gamepad | null)[] });
    let gp: Gamepad | null = null;
    try {
      for (const g of nav?.getGamepads?.() ?? []) if (g && g.connected !== false && g.buttons.length >= 2) { gp = g; break; }
    } catch {
      /* no pads here */
    }
    this.pad = false;
    const now = this.clock();
    const dt = this.padT < 0 ? 0 : Math.min(0.1, Math.max(0, now - this.padT));
    this.padT = now;
    if (!gp) {
      for (const bs of this.padDown.values()) for (const b of bs) this.release(b);
      this.padDown.clear();
      if (this.padRim) this.release('sprint');
      this.padRim = false;
      this.tapHold.delete('pad' + PAD_Y);
      return null;
    }
    const on = (i: number): boolean => {
      const b = gp.buttons[i];
      return !!b && (b.pressed || (b.value ?? 0) > 0.3);
    };
    for (const [i, foot, saddle] of PAD) {
      const down = on(i);
      const was = this.padDown.get(i);
      if (down) this.pad = true;
      if (down && !was) {
        const bs = this.saddle ? saddle : foot;
        this.padDown.set(i, bs);
        this.onGesture?.();
        for (const b of bs) this.press(b);
      } else if (!down && was) {
        this.padDown.delete(i);
        for (const b of was) this.release(b);
      }
    }
    const y = on(PAD_Y);
    if (y) {
      this.pad = true;
      if (!this.tapHold.has('pad' + PAD_Y)) this.onGesture?.();
      this.holdDown('pad' + PAD_Y, 'stance', 'swap');
    } else this.holdUp('pad' + PAD_Y);
    const sx = gp.axes[0] ?? 0;
    const sy = -(gp.axes[1] ?? 0);
    const d = Math.hypot(sx, sy);
    // a dead zone, then straight to the edge
    const m = d < 0.18 ? 0 : Math.min(1, (d - 0.18) / 0.74);
    if (m > 0) this.pad = true;
    // on foot the stick's edge is a run, as the thumb's rim is on a phone; in the saddle it is not the rim (order 2.5)
    const rim = !this.saddle && d > 0.93;
    if (rim && !this.padRim) this.press('sprint');
    else if (!rim && this.padRim) this.release('sprint');
    this.padRim = rim;
    // the right stick looks
    const lx = gp.axes[2] ?? 0;
    const ly = gp.axes[3] ?? 0;
    const ld = Math.hypot(lx, ly);
    if (ld > 0.16 && !this.blocked) {
      this.pad = true;
      const k = (Math.min(1, (ld - 0.16) / 0.76) / ld) * dt * this.lookScale;
      this.lookX += lx * k * PAD_LOOK[0] * this.settings.pad;
      this.lookY -= ly * k * PAD_LOOK[1] * this.settings.pad * (this.settings.invertY ? -1 : 1);
    }
    if (this.pad) {
      this.padLast = true;
      this.touch = false;
    }
    return { x: d > 0 ? (sx / d) * m : 0, y: d > 0 ? (sy / d) * m : 0 };
  }

  /** Call at the end of the frame. */
  endFrame(): void {
    this.pressed.clear();
    this.released.clear();
    this.lookX = this.lookY = 0;
    this.wheel = 0;
  }
}
