const params = new URLSearchParams(location.search);

function fail(e: unknown): void {
  console.error(e);
  const pre = document.createElement('pre');
  pre.style.cssText = 'position:fixed;inset:0;color:#fff;padding:20px;white-space:pre-wrap;z-index:99';
  pre.textContent = String((e as Error)?.stack ?? e);
  document.body.appendChild(pre);
}

async function boot(): Promise<void> {
  if (params.has('model') || params.has('cam')) {
    const { bootDebug } = await import('./dev/debug.ts');
    await bootDebug();
  } else {
    const { Game } = await import('./play/game.ts');
    const game = await Game.create(document.getElementById('game') as HTMLCanvasElement);
    game.start();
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
