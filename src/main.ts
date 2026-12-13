import { loading } from './ui/screen/loading.ts';

const params = new URLSearchParams(location.search);
// the loading screen is up before the game's own code is fetched (appendix A, item 12)
loading.start();

function fail(e: unknown): void {
  console.error(e);
  loading.drop();
  const pre = document.createElement('pre');
  pre.style.cssText = 'position:fixed;inset:0;color:#fff;padding:20px;white-space:pre-wrap;z-index:99';
  pre.textContent = String((e as Error)?.stack ?? e);
  document.body.appendChild(pre);
}

async function boot(): Promise<void> {
  if (params.has('model') || params.has('cam')) {
    const { bootDebug } = await import('./dev/debug.ts');
    loading.drop();
    await bootDebug();
  } else {
    const { Game } = await import('./play/game.ts');
    loading.set(0.3);
    const game = await Game.create(document.getElementById('game') as HTMLCanvasElement, (f) => loading.set(0.3 + f * 0.65));
    // the player's body is the rider built in Blender, from its own file: fetched beside the game, not before it
    // (the game's own figure is drawn until it is read, and stays if it cannot be)
    void game.cast.wear(game);
    game.start();
    // the screen lifts once the game has drawn a frame under it
    requestAnimationFrame(() => requestAnimationFrame(() => loading.done()));
  }
}

// The frame page (src/dev/frames.ts): ?frames at load, or #frames added to a
// running game's address, which shows that session's log without a reload.
let closeFrames: (() => void) | undefined;
function showFrames(): void {
  const want = params.has('frames') || location.hash === '#frames';
  if (want && !closeFrames) {
    closeFrames = () => {};
    import('./dev/frames.ts').then(({ mountFrames }) => (closeFrames = mountFrames())).catch(fail);
  } else if (!want && closeFrames) {
    closeFrames();
    closeFrames = undefined;
  }
}
window.addEventListener('hashchange', showFrames);
showFrames();

boot().catch(fail);
