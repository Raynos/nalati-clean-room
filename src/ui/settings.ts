// The player's settings (order 4.7a): what is kept, how an older build's settings are read, and how they are put
// into the game. Pure but for applyPrefs(), which reaches the input, the sound, the lens and the page's root.
//
// Kept in localStorage under nalati.settings (docs/SAVES.md: never touched by a new game). An older build on the
// same origin reads look, inv, aim, vol and gfx from the same blob, so those are still written beside the new ones.

import { BINDABLE, type Input } from '../core/input.ts';

export type Gfx = 'auto' | 'phone' | 'low' | 'medium' | 'high';
export type Size = 'small' | 'normal' | 'large';
export type TextSize = 'normal' | 'large' | 'larger';

export interface Prefs {
  /** the four volumes, 0 to 1 */
  music: number;
  sound: number;
  voices: number;
  world: number;
  /** look speeds, a multiplier on each device's own (0.4 to 2.2) */
  lookTouch: number;
  lookMouse: number;
  lookPad: number;
  invert: boolean;
  /** right-click aims and lets go on alternate clicks (Appendix A item 8) */
  aimToggle: boolean;
  /** the touch buttons' size */
  buttons: Size;
  /** the stick on the right, the buttons on the left */
  leftHanded: boolean;
  text: TextSize;
  /** the lens shakes at a blow and a fall */
  shake: boolean;
  /** keys changed from where they begin: a bindable thing's id to a key's code (src/core/input.ts BINDABLE) */
  keys: Record<string, string>;
  gfx: Gfx;
}

export const SETTINGS_KEY = 'nalati.settings';

export const DEFAULT_PREFS: Readonly<Prefs> = {
  music: 1, sound: 1, voices: 1, world: 1,
  lookTouch: 1, lookMouse: 1, lookPad: 1,
  invert: false, aimToggle: false,
  buttons: 'normal', leftHanded: false, text: 'normal', shake: true,
  keys: {}, gfx: 'auto',
};

/**
 * Every setting the other way from where it begins (order 4.7a's check: chapter 1 replays again with these). The
 * keys move the four ways to I, J, K and L and everything those held elsewhere.
 */
export const OTHER_WAY: Readonly<Prefs> = {
  music: 0.3, sound: 0.4, voices: 0.5, world: 0.6,
  lookTouch: 1.8, lookMouse: 0.6, lookPad: 1.7,
  invert: true, aimToggle: true,
  buttons: 'large', leftHanded: true, text: 'larger', shake: false,
  keys: { up: 'KeyI', left: 'KeyJ', down: 'KeyK', right: 'KeyL', song: 'KeyU', sheet: 'KeyO', jump: 'KeyX', use: 'KeyT', run: 'KeyZ', dodge: 'KeyV' },
  gfx: 'low',
};

/** the buttons' and the text's scale on the page */
export const BUTTON_SCALE: Record<Size, number> = { small: 0.85, normal: 1, large: 1.2 };
export const TEXT_SCALE: Record<TextSize, number> = { normal: 1, large: 1.15, larger: 1.3 };

const GFX: readonly Gfx[] = ['auto', 'phone', 'low', 'medium', 'high'];
const num = (v: unknown, lo: number, hi: number, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
const pick = <T extends string>(v: unknown, of: readonly T[], d: T): T => (of.includes(v as T) ? (v as T) : d);

/**
 * Read settings from what is stored: this build's, an older build's (look, inv, aim, vol, gfx), or nothing (the
 * defaults). Anything out of range or of the wrong kind is its default; nothing here throws.
 */
export function readPrefs(raw: unknown): Prefs {
  const s = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const d = DEFAULT_PREFS;
  // an older build's one look speed and one volume
  const look = num(s.look, 0.4, 2.2, 1);
  const vol = num(s.vol, 0, 1, 1);
  const keys: Record<string, string> = {};
  if (s.keys && typeof s.keys === 'object') for (const [k, v] of Object.entries(s.keys as Record<string, unknown>)) if (typeof v === 'string' && /^[A-Za-z0-9]+$/.test(v)) keys[k] = v;
  return {
    music: num(s.music, 0, 1, vol),
    sound: num(s.sound, 0, 1, vol),
    voices: num(s.voices, 0, 1, vol),
    world: num(s.world, 0, 1, vol),
    lookTouch: num(s.lookTouch, 0.4, 2.2, look),
    lookMouse: num(s.lookMouse, 0.4, 2.2, look),
    lookPad: num(s.lookPad, 0.4, 2.2, d.lookPad),
    invert: typeof s.invert === 'boolean' ? s.invert : !!s.inv,
    aimToggle: typeof s.aimToggle === 'boolean' ? s.aimToggle : !!s.aim,
    buttons: pick(s.buttons, ['small', 'normal', 'large'] as const, d.buttons),
    leftHanded: !!s.leftHanded,
    text: pick(s.text, ['normal', 'large', 'larger'] as const, d.text),
    shake: typeof s.shake === 'boolean' ? s.shake : d.shake,
    keys,
    gfx: pick(s.gfx, GFX, d.gfx),
  };
}

/** What is stored: the settings, and the older build's names for those it knows. */
export function prefsJson(p: Prefs): Record<string, unknown> {
  return { ...p, look: p.lookTouch, inv: p.invert, aim: p.aimToggle, vol: p.sound };
}

interface Store {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
}

export function loadPrefs(store: Store | null): Prefs {
  try {
    return readPrefs(JSON.parse(store?.getItem(SETTINGS_KEY) ?? 'null'));
  } catch {
    return readPrefs(null);
  }
}

export function savePrefs(store: Store | null, p: Prefs): boolean {
  try {
    store?.setItem(SETTINGS_KEY, JSON.stringify(prefsJson(p)));
    return !!store;
  } catch {
    // storage unavailable: the settings last for the session
    return false;
  }
}

export interface PrefsTargets {
  input: Input;
  /** the four volumes (src/audio/audio.ts setVolumes) */
  volumes?(v: { music: number; sfx: number; voice: number; ambience: number }): void;
  /** the lens's shake on or off (src/core/camera.ts) */
  shake?(on: boolean): void;
  /** the page's root, for the buttons' and the text's scale and the left-handed mirror (the HUD's CSS reads them) */
  root?: HTMLElement | null;
}

/** Put settings into the game. The graphics level is the menus' to set (it rebuilds the frame). */
export function applyPrefs(p: Prefs, t: PrefsTargets): void {
  const s = t.input.settings;
  s.touch = 0.0062 * p.lookTouch;
  s.mouse = 0.0023 * p.lookMouse;
  s.pad = p.lookPad;
  s.invertY = p.invert;
  s.aimToggle = p.aimToggle;
  s.leftHanded = p.leftHanded;
  // every key back where it begins, then the changed ones
  t.input.bindKeys(Object.fromEntries(BINDABLE.map((b) => [b.id, b.key])));
  t.input.bindKeys(p.keys);
  t.volumes?.({ music: p.music, sfx: p.sound, voice: p.voices, ambience: p.world });
  t.shake?.(p.shake);
  const r = t.root;
  if (r) {
    r.style.setProperty('--btn-scale', String(BUTTON_SCALE[p.buttons]));
    r.style.setProperty('--text-scale', String(TEXT_SCALE[p.text]));
    r.classList.toggle('lefty', p.leftHanded);
  }
}
