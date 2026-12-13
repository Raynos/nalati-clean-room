import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { resolve } from 'node:path';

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
    {
      name: 'build-stamp',
      transformIndexHtml: () => [
        { tag: 'meta', attrs: { name: 'build-commit', content: commit + (dirty ? '+dirty' : '') }, injectTo: 'head' },
      ],
    },
  ],
});
