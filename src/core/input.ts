// One input state for keyboard + mouse, touch and gamepad-less phones.
//
// Touch: a floating stick under the left thumb, look-drag under the right
// thumb, and HUD buttons that call press()/release(). A finger that goes down
// on a HUD button can keep dragging to aim (PUBG style): the button forwards
// its pointer moves to drag().

export type Btn =
  | 'attack' | 'fire' | 'aim' | 'jump' | 'dodge' | 'interact' | 'swap' | 'sprint' | 'crouch'
  | 'skill1' | 'skill2' | 'skill3' | 'whistle' | 'eagle' | 'potion' | 'map' | 'bag' | 'quests' | 'pause' | 'block'
  // in the saddle (order 2.5): the burst, and easing him back a gait
  | 'burst' | 'ease';

/**
 * A key presses one thing, or the thing it is on foot and the thing it is in the saddle (V2-BUILD 7.16): Shift is
 * the run on foot and the burst in the saddle, Ctrl the dodge on foot and the ease in the saddle. The rider's
 * body takes the one that is his now and never reads the other.
 */
const KEYS: Record<string, Btn | Btn[]> = {
  Space: 'jump', ShiftLeft: ['sprint', 'burst'], ShiftRight: ['sprint', 'burst'], KeyC: 'crouch', ControlLeft: ['dodge', 'ease'], AltLeft: 'dodge', KeyV: 'dodge',
  KeyE: 'interact', KeyQ: 'swap', KeyR: 'whistle', KeyF: 'eagle', KeyH: 'potion',
  Digit1: 'skill1', Digit2: 'skill2', Digit3: 'skill3', KeyM: 'map', KeyI: 'bag', KeyB: 'bag', KeyJ: 'quests', KeyL: 'quests', Escape: 'pause', KeyP: 'pause',
};

/** Arrows and WASD: read every frame in update(), not through KEYS. */
const MOVE_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
/** Bound keys that never count as a keyboard taking over: a Bluetooth keyboard's lone modifier. */
const MODIFIERS = new Set(['ShiftLeft', 'ShiftRight', 'ControlLeft', 'AltLeft']);
/**
 * Keys whose press means a keyboard is being played on, so prompts become key
 * names: the movement keys and every key the game binds except the modifiers.
 * Anything else (volume, media, a lone modifier, a key the game does not bind)
 * leaves the last device as it was. Appendix A item 14.
 */
export const PLAY_KEYS: ReadonlySet<string> = new Set([...MOVE_KEYS, ...Object.keys(KEYS).filter((k) => !MODIFIERS.has(k))]);

export interface InputSettings {
  /** Mouse radians per pixel. */
  mouse: number;
  /** Touch radians per CSS pixel at slow speeds. */
  touch: number;
  /** Extra turn rate for fast swipes (0 = linear). */
  touchAccel: number;
  invertY: boolean;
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
  readonly settings: InputSettings = { mouse: 0.0023, touch: 0.0062, touchAccel: 0.55, invertY: false };
  /** Stick state for the HUD to draw. */
  readonly stick = { active: false, ox: 0, oy: 0, x: 0, y: 0, r: 56 };
  /** Called on any first gesture (audio unlock). */
  onGesture: (() => void) | null = null;
  /** Test hook: forces movement and held buttons. */
  script: { moveX?: number; moveY?: number; hold?: Btn[] } | null = null;
  /** The rider is in the saddle (the rider's body sets it): a pad's A and B are the burst and the ease there. */
  saddle = false;
  /** A pad was read this frame with its stick off centre or a button down. */
  pad = false;

  private keys = new Set<string>();
  private padDown = new Map<number, Btn>();
  private rim = false;
  private stickId = -1;
  private lookId = -1;
  private lastX = 0;
  private lastY = 0;
  private lastT = 0;
  private el: HTMLElement;

  constructor(el: HTMLElement) {
    this.el = el;
    window.addEventListener('keydown', (e) => this.key(e, true));
    window.addEventListener('keyup', (e) => this.key(e, false));
    window.addEventListener('blur', () => this.clear());
    document.addEventListener('visibilitychange', () => this.clear());
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === el;
    });
    el.addEventListener('pointerdown', (e) => this.pdown(e));
    el.addEventListener('pointermove', (e) => this.pmove(e));
    el.addEventListener('pointerup', (e) => this.pup(e));
    el.addEventListener('pointercancel', (e) => this.pup(e));
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('wheel', (e) => {
      this.wheel += Math.sign(e.deltaY);
    }, { passive: true });
  }
  /** Scroll steps this frame (camera distance). */
  wheel = 0;

  private key(e: KeyboardEvent, down: boolean): void {
    if (e.repeat) return;
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
    if (down && PLAY_KEYS.has(e.code)) this.touch = false;
    if (down) this.onGesture?.();
    if (down) this.keys.add(e.code);
    else this.keys.delete(e.code);
    const b = KEYS[e.code];
    if (b) {
      for (const one of typeof b === 'string' ? [b] : b) {
        if (down) this.press(one);
        else this.release(one);
      }
      if (e.code === 'Space' || e.code === 'AltLeft') e.preventDefault();
    }
  }

  private pdown(e: PointerEvent): void {
    this.onGesture?.();
    if (e.pointerType === 'mouse') {
      this.touch = false;
      if (this.blocked) return;
      if (!this.locked) {
        this.el.requestPointerLock?.();
        return;
      }
      if (e.button === 0) this.press('attack'), this.press('fire');
      else if (e.button === 2) this.press('aim'), this.press('block');
      return;
    }
    this.touch = true;
    if (this.blocked) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const portrait = h > w;
    // left thumb zone: lower-left quarter in portrait, left 40% in landscape
    const inStick = portrait ? e.clientX < w * 0.5 && e.clientY > h * 0.45 : e.clientX < w * 0.4;
    if (inStick && this.stickId < 0) {
      this.stickId = e.pointerId;
      const s = this.stick;
      s.active = true;
      s.ox = e.clientX;
      s.oy = e.clientY;
      s.x = s.y = 0;
    } else if (this.lookId < 0) {
      this.lookId = e.pointerId;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      this.lastT = e.timeStamp;
    }
    try {
      this.el.setPointerCapture?.(e.pointerId);
    } catch {
      /* the finger has already lifted */
    }
  }

  private pmove(e: PointerEvent): void {
    if (e.pointerType === 'mouse') {
      if (this.locked && !this.blocked) {
        this.lookX += e.movementX * this.settings.mouse * this.lookScale;
        this.lookY -= e.movementY * this.settings.mouse * this.lookScale * (this.settings.invertY ? -1 : 1);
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
      else if (e.button === 2) this.release('aim'), this.release('block');
      return;
    }
    if (e.pointerId === this.stickId) {
      this.stickId = -1;
      this.stick.active = false;
      this.stick.x = this.stick.y = 0;
    } else if (e.pointerId === this.lookId) {
      this.lookId = -1;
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
    if (this.blocked && b !== 'pause' && b !== 'map' && b !== 'bag' && b !== 'quests') return;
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
    for (const b of this.down) this.released.add(b);
    this.down.clear();
    this.stickId = this.lookId = -1;
    this.stick.active = false;
    this.stick.x = this.stick.y = 0;
  }

  /** Call at the start of the frame, before reading. */
  update(): void {
    const k = this.keys;
    let x = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    let y = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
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
   * A pad, as far as order 2.5 needs one: the left stick gives the line (its full tilt is a canter), and A and B
   * are the burst and the ease in the saddle, the jump and the dodge on foot (V2-BUILD 7.16). The rest of the
   * pad's table is order 2.11a's. Returns the stick, or null with no pad.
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
    if (!gp) {
      for (const b of this.padDown.values()) this.release(b);
      this.padDown.clear();
      return null;
    }
    for (const [i, foot, saddle] of [[0, 'jump', 'burst'], [1, 'dodge', 'ease']] as Array<[number, Btn, Btn]>) {
      const on = !!gp.buttons[i]?.pressed;
      const was = this.padDown.get(i);
      if (on) this.pad = true;
      if (on && !was) {
        const b = this.saddle ? saddle : foot;
        this.padDown.set(i, b);
        this.onGesture?.();
        this.press(b);
      } else if (!on && was) {
        this.padDown.delete(i);
        this.release(was);
      }
    }
    const sx = gp.axes[0] ?? 0;
    const sy = -(gp.axes[1] ?? 0);
    const d = Math.hypot(sx, sy);
    // a dead zone, then straight to the edge
    const m = d < 0.18 ? 0 : Math.min(1, (d - 0.18) / 0.74);
    if (m > 0) this.pad = true;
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
