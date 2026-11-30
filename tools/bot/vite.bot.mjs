// Bundles the bot (tools/bot/bot.js and what it imports from the game's
// source) into tools/bot/out/dist/bot/bot.js, beside a static build of the
// game, so a run can go against `vite preview` instead of the dev server.
// The game modules come from the snapshot in tools/bot/out/snap (see
// snapshot.sh), so the bot's tables match the build it plays.
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const snap = here('./out/snap/');

export default defineConfig({
  publicDir: false,
  resolve: { alias: [{ find: /^\/src\//, replacement: snap + 'src/' }] },
  build: {
    outDir: here('./out/dist/bot'),
    emptyOutDir: true,
    target: 'es2022',
    minify: false,
    lib: { entry: here('./bot.js'), formats: ['es'], fileName: () => 'bot.js' },
  },
});
