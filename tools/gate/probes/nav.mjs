// The bot's navigation (tools/bot/nav.js), bundled for a page that has no dev
// server (order 1.11's A3 and A4): the route the game's own bot would walk,
// over a cost grid built from the live game (its ground, water, colliders,
// trees and the horse's brink rule). nav.js imports the dungeon plan from the
// game's source, so the bundle is built against the source of the build being
// probed: this tree's src/ on the branch, the control's at .control/src.
//
// navSource(srcRoot) returns the bundle's text, built once a source tree and
// kept in tools/gate/out/nav/. In the page:
//   const nav = await import(URL.createObjectURL(new Blob([text], { type: 'text/javascript' })));
//   const grid = nav.buildSurface(window.__game);
//   grid.path(x0, z0, x1, z1)   // [{x, z, jump}], smoothed, or null
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../../..');

/** the source tree the probed build was made from: { root, src } */
export function srcFor(ctx) {
  if (ctx.mode !== 'control') return ROOT;
  // the main repo's .control/src: the v1-control worktree
  let dir = ROOT;
  for (let i = 0; i < 6 && !existsSync(join(dir, '.control/src/src')); i++) dir = dirname(dir);
  const s = join(dir, '.control/src');
  if (!existsSync(join(s, 'src'))) throw new Error('no control source at .control/src');
  return s;
}

export async function navSource(srcRoot) {
  const nav = join(ROOT, 'tools/bot/nav.js');
  const plan = join(srcRoot, 'src/play/dungeon-plan.ts');
  const key = createHash('sha1').update(readFileSync(nav)).update(readFileSync(plan)).update(srcRoot).digest('hex').slice(0, 12);
  const outDir = join(ROOT, 'tools/gate/out/nav', key);
  const file = join(outDir, 'nav.js');
  if (existsSync(file) && statSync(file).size > 0) return readFileSync(file, 'utf8');
  mkdirSync(outDir, { recursive: true });
  const { build } = await import(pathToFileURL(join(ROOT, 'node_modules/vite/dist/node/index.js')).href);
  await build({
    configFile: false,
    logLevel: 'warn',
    publicDir: false,
    root: ROOT,
    resolve: { alias: [{ find: /^\/src\//, replacement: join(srcRoot, 'src') + '/' }] },
    build: {
      outDir,
      emptyOutDir: true,
      target: 'es2022',
      minify: false,
      write: true,
      lib: { entry: nav, formats: ['es'], fileName: () => 'nav.js' },
    },
  });
  return readFileSync(file, 'utf8');
}
