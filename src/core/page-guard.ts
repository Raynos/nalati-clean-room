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
