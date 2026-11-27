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

boot().catch(fail);
