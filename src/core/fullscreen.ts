// The game's own full screen (Jake, 2026-12-15: "the camera felt fucked because i couldnt acquire mouse lock"). A
// browser's full screen, taken by the browser's own key or menu, gives Escape to the browser: one press drops the
// mouse and the full screen together. Taken by the game (its key, Y as it begins, or the pause's button) it asks the
// browser for Escape as well (navigator.keyboard.lock, Chrome and Edge), so Escape pauses the game and the mouse and
// the full screen stay; Escape held down two seconds still leaves it, as the browser says on entering. A browser with
// no keyboard lock (Safari, Firefox) has its full screen and its Escape as before.

type Doc = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => Promise<void> | void; webkitFullscreenEnabled?: boolean };
type El = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };
type Kb = { lock?: (codes?: string[]) => Promise<void>; unlock?: () => void };

function doc(): Doc | null {
  return typeof document === 'undefined' ? null : (document as Doc);
}
function keyboard(): Kb | null {
  return typeof navigator === 'undefined' ? null : ((navigator as Navigator & { keyboard?: Kb }).keyboard ?? null);
}

/** The page is full screen now (by the game or by the browser's own key). */
export function fullscreenOn(): boolean {
  const d = doc();
  return !!d && !!(d.fullscreenElement ?? d.webkitFullscreenElement);
}

/** The browser lets a page take the full screen (not an iPhone's Safari, not a frame that is not allowed it). */
export function canFullscreen(): boolean {
  const d = doc();
  return !!d && !!(d.fullscreenEnabled ?? d.webkitFullscreenEnabled);
}

/** Escape is the game's while it is full screen (the keyboard lock held). */
export let escHeld = false;

function lockEsc(): void {
  const kb = keyboard();
  if (!kb?.lock) return;
  kb.lock(['Escape']).then(() => (escHeld = true), () => (escHeld = false));
}
function unlockEsc(): void {
  escHeld = false;
  try {
    keyboard()?.unlock?.();
  } catch {
    // (nothing held)
  }
}

let watching = false;
/** Hold Escape while the page is full screen and let it go when it is not, however the full screen came or went. */
export function watchFullscreen(onChange?: (on: boolean) => void): void {
  const d = doc();
  if (!d || watching) return;
  watching = true;
  const changed = (): void => {
    const on = fullscreenOn();
    if (on) lockEsc();
    else unlockEsc();
    onChange?.(on);
  };
  d.addEventListener('fullscreenchange', changed);
  d.addEventListener('webkitfullscreenchange', changed);
}

/**
 * Take the full screen, or leave it. Called from the key's or the button's own event (the browser grants it only to a
 * press it has just seen). The whole page goes full screen, so the HUD and the panels stay over the picture.
 */
export function toggleFullscreen(): void {
  const d = doc();
  if (!d) return;
  if (fullscreenOn()) {
    unlockEsc();
    const exit = d.exitFullscreen?.bind(d) ?? d.webkitExitFullscreen?.bind(d);
    Promise.resolve(exit?.()).catch(() => {});
    return;
  }
  if (!canFullscreen()) return;
  const el = d.documentElement as El;
  const ask = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : el.webkitRequestFullscreen?.();
  // (the keyboard lock is asked for again as the full screen arrives, in watchFullscreen; asked here too, at once,
  // for a browser that sends its change late)
  Promise.resolve(ask).then(() => lockEsc(), () => {});
}
