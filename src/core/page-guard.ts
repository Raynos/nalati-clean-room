// A game and not a web page (Jake, 2026-12-15: "all the standard web shit we need to turn off"). The page's styles
// (index.html) stop what a style can: scrolling and its bounce, selecting, the long-press menu, the tap's flash, a
// touch's zoom. This stops the rest, each by the event the browser sends first:
//  - the trackpad's pinch, which arrives as a wheel with Control down, and Control or Command with the wheel;
//  - Command or Control with +, - and 0, the page's own zoom;
//  - Safari's gesture events (its pinch and its turn);
//  - a double click's selecting, a drag's ghost of the picture, the right button's menu;
//  - the middle button's scroll-by-dragging.
// A place to type (the name's box) keeps its own selecting and its own menu.
//
// What no page can stop is not here: the Globe key's emoji picker on a Mac (so the dodge is off Control there,
// src/core/input.ts MAC), Command and W, the browser's "hold Escape to leave full screen", and the dark strip macOS
// draws beside the camera's notch on a full screen.

const ZOOM_KEYS = new Set(['Equal', 'Minus', 'Digit0', 'NumpadAdd', 'NumpadSubtract', 'Numpad0']);

function typing(t: EventTarget | null): boolean {
  const el = t as Element | null;
  return !!el?.closest?.('input, textarea');
}

let guarded = false;

/** Stop the browser's own answers to the hands, once for the page. `canvas`: the picture. */
export function guardPage(canvas: HTMLElement): void {
  if (guarded || typeof document === 'undefined') return;
  guarded = true;
  const stop = (e: Event): void => {
    if (e.cancelable) e.preventDefault();
  };
  const loud = { passive: false } as const;
  for (const t of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(t, stop, loud);
  document.addEventListener('dragstart', stop);
  for (const t of ['contextmenu', 'selectstart', 'dblclick']) {
    document.addEventListener(t, (e) => {
      if (!typing(e.target)) stop(e);
    });
  }
  // (a panel's list still scrolls by the wheel: only the zoom is stopped, and any wheel over the picture itself)
  document.addEventListener('wheel', (e) => {
    if (e.ctrlKey || e.metaKey || e.target === canvas) stop(e);
  }, { passive: false, capture: true });
  window.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && ZOOM_KEYS.has(e.code)) stop(e);
  }, { capture: true });
  for (const t of ['mousedown', 'auxclick']) {
    document.addEventListener(t, (e) => {
      if ((e as MouseEvent).button === 1) stop(e);
    });
  }
}

/** ms after the browser's own reload key (Command or Control and R, F5) in which a leaving is the player's reload */
const RELOAD_MS = 1500;
const BACK_MARK = 'nalatiBack';

/** What the leave and back guards ask of the game. */
export interface LeaveWatch {
  /** He is in the world with nothing over it (not the title, a panel, a card or the fade). */
  inPlay(): boolean;
  /** The browser's back (its button, a swipe) was turned away in play: the game pauses. */
  onBack(): void;
}

/** The state the guards keep, for a test to read. */
export const leaveState = { keyboard: false, pointerOut: false, reloadAt: -1e9, turned: 0 };

/** The leave guard is armed: a close of the tab, a quit or a slip of the hand to another page asks first. */
export function leaveArmed(w: LeaveWatch, now: number): boolean {
  return leaveState.keyboard && !leaveState.pointerOut && w.inPlay() && now - leaveState.reloadAt > RELOAD_MS;
}

let leaveGuarded = false;
/**
 * The leave and back guards (as the sibling games' engine has them). Command and W, Command and Q, Control and W are
 * the browser's: the page never sees them, and the tab went with the ride. What a page can do is ask: a cancelled
 * beforeunload has the browser put up its own "Leave site?". It asks only in play, only once a key has been pressed in
 * the page (a phone never), never with the pointer out of the page (a reload or a close from the toolbar or the tab
 * strip is meant), and never for the player's own reload key. What was done is kept anyway (the save on pagehide).
 * The browser's back in play (its button, a trackpad's two-finger swipe) stays in the world and pauses it.
 */
export function guardLeave(w: LeaveWatch): void {
  if (leaveGuarded || typeof window === 'undefined') return;
  leaveGuarded = true;
  window.addEventListener('keydown', (e) => {
    if (e.code === 'F5' || ((e.metaKey || e.ctrlKey) && e.code === 'KeyR')) leaveState.reloadAt = performance.now();
    if (e.isTrusted && e.code !== '' && !e.isComposing && !typing(e.target)) leaveState.keyboard = true;
  }, { capture: true });
  document.addEventListener('mouseout', (e) => {
    if ((e as MouseEvent).relatedTarget === null) leaveState.pointerOut = true;
  });
  document.addEventListener('mouseover', () => (leaveState.pointerOut = false));
  window.addEventListener('beforeunload', (e) => {
    if (!leaveArmed(w, performance.now())) return;
    e.preventDefault();
    // (an older browser asks only with a returnValue set)
    e.returnValue = '';
  });
  // the back: one entry of this same page pushed over the first; a back lands on the first (a popstate, no load), and
  // in play the entry is pushed again and the game pauses. Out of play the back goes on as the player meant it.
  const marked = (s: unknown): boolean => !!s && typeof s === 'object' && (s as Record<string, unknown>)[BACK_MARK] === true;
  if (marked(history.state)) history.replaceState(null, '', location.href);
  history.pushState({ [BACK_MARK]: true }, '', location.href);
  window.addEventListener('popstate', () => {
    if (marked(history.state)) return;
    if (w.inPlay()) {
      leaveState.turned++;
      history.pushState({ [BACK_MARK]: true }, '', location.href);
      w.onBack();
    } else history.back();
  });
}
