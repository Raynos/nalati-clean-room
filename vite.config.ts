import { execSync } from 'node:child_process';
import { readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { defineConfig } from 'vite';

// The build stamps its commit into the page (the frame log shows it, and the
// ship lane reads it back from the live address): a define for the code, and
// a meta tag that can be read without running the game.
const git = (cmd: string): string => {
  try {
    return execSync('git ' + cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
};
const commit = git('rev-parse --short HEAD') || 'unknown';
const dirty = git('status --porcelain --untracked-files=no') !== '';
/** the build's output folder, for the packed-files step */
let packOut = '';

export default defineConfig({
  base: './',
  // listen.html is the listening page (order 1.10): every sound, by name, playable
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 4000,
    rollupOptions: { input: { main: resolve(import.meta.dirname, 'index.html'), listen: resolve(import.meta.dirname, 'listen.html') } },
  },
  server: { host: true, port: 26183, strictPort: true },
  optimizeDeps: { exclude: ['@dimforge/rapier3d-compat'] },
  define: { __BUILD_COMMIT__: JSON.stringify(commit), __BUILD_DIRTY__: JSON.stringify(dirty) },
  plugins: [
    // The physics' WebAssembly as its own file (the load budget, docs/FEEL.md): the compat package carries it inline as
    // 4.1 MB of base64 in the game's script, which the phone fetched, parsed and decoded before its title. As a file
    // it is 3.1 MB (1.2 MB gzipped against 1.5 MB as base64), fetched beside the script from the page's first moment
    // and compiled as it streams in. The build only: the dev server keeps the inline copy.
    {
      name: 'physics-wasm-file',
      apply: 'build',
      transform(code, id) {
        if (!id.includes('rapier3d-compat') || !id.endsWith('rapier.mjs')) return null;
        const out = code.replace(/module_or_path:[A-Za-z_$][\w$]*\.toByteArray\("[A-Za-z0-9+/=]+"\)(\.buffer)?/, 'module_or_path:new URL("../physics/rapier.wasm",import.meta.url)');
        if (out === code) this.error('physics-wasm-file: the inline WebAssembly was not found in ' + id);
        this.emitFile({ type: 'asset', fileName: 'physics/rapier.wasm', source: readFileSync(resolve(id, '../rapier_wasm3d_bg.wasm')) });
        return { code: out, map: null };
      },
      transformIndexHtml: () => [{ tag: 'link', attrs: { rel: 'preload', href: './physics/rapier.wasm', as: 'fetch', crossorigin: 'anonymous' }, injectTo: 'head-prepend' }],
    },
    // The built files (.glb, .bin: bodies, horse, camp, rocks, trees, bushes) gzipped in place in the output (the load
    // budget, docs/FEEL.md): served as plain bytes they went at full size (4.6 MB fetched before the phone's title,
    // 1.1 MB of it to spare). The game unpacks them as it reads them (src/core/packed.ts); the dev server and public/
    // keep them plain. A file the gzip does not make a tenth smaller is left as it is.
    {
      name: 'packed-files',
      apply: 'build',
      configResolved(c) {
        packOut = resolve(c.root, c.build.outDir);
      },
      closeBundle() {
        const out = packOut;
        if (!out) return;
        const walk = (dir: string): void => {
          for (const e of readdirSync(dir, { withFileTypes: true })) {
            const p = join(dir, e.name);
            if (e.isDirectory()) walk(p);
            else if (/\.(glb|bin)$/.test(e.name)) {
              const raw = readFileSync(p);
              const gz = gzipSync(raw, { level: 9 });
              // a new file in its place (never written through: the output's copy may share public/'s)
              if (gz.length < raw.length * 0.9) {
                writeFileSync(p + '.packing', gz);
                renameSync(p + '.packing', p);
              }
            }
          }
        };
        walk(out);
      },
    },
    {
      name: 'build-stamp',
      transformIndexHtml: () => [
        { tag: 'meta', attrs: { name: 'build-commit', content: commit + (dirty ? '+dirty' : '') }, injectTo: 'head' },
      ],
    },
  ],
});
