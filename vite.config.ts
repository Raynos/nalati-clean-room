import { execSync } from 'node:child_process';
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
    {
      name: 'build-stamp',
      transformIndexHtml: () => [
        { tag: 'meta', attrs: { name: 'build-commit', content: commit + (dirty ? '+dirty' : '') }, injectTo: 'head' },
      ],
    },
  ],
});
