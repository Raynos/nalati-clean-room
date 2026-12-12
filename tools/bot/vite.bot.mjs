// Bundles the bot (tools/bot/bot.js and what it imports from the game's
// source) into tools/bot/out/dist/bot/bot.js, beside a static build of the
// game, so a run can go against `vite preview` instead of the dev server.
// The game modules come from the snapshot in tools/bot/out/snap (see
// snapshot.sh), so the bot's tables match the build it plays.
//   BOT_OUT=<dir>   snap/ and dist/ are there, not in tools/bot/out (snapshot.sh)
//   BOT_SRC=<dir>   the game's source tree to take the tables from (a tree with
//                   src/ in it, e.g. .control/src), instead of <out>/snap
//   BOT_DIST=<dir>  the bundle goes to <dir>/bot/bot.js, instead of <out>/dist
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const env = process.env;
const out = env.BOT_OUT ? resolve(env.BOT_OUT) + '/' : here('./out/');
const snap = env.BOT_SRC ? resolve(env.BOT_SRC) + '/' : out + 'snap/';
const dist = env.BOT_DIST ? resolve(env.BOT_DIST) : out + 'dist';

export default defineConfig({
  publicDir: false,
  resolve: { alias: [{ find: /^\/src\//, replacement: snap + 'src/' }] },
  build: {
    outDir: dist + '/bot',
    emptyOutDir: true,
    target: 'es2022',
    minify: false,
    lib: { entry: here('./bot.js'), formats: ['es'], fileName: () => 'bot.js' },
  },
});
