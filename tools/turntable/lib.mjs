// The node side shared by the turntable and the motion boards (order 1.6):
// serve the build a body is drawn by, open it in a browser of its own, load
// the stage and the body, and run a shot, screenshotting each frame the shot
// freezes on.
//
// The build: 'control' is untouched V1 (<main repo>/.control/dist), reached
// from outside as every machine reaches it; 'head' is our build, built fresh
// from this checkout into dist/ (as the gate builds it); any other value is a
// folder holding a built game. Served by `vite preview` on the first free port
// above 26184 (tools/feel/lib.mjs).
//
// The browser: an agent-browser session nalati-media-<pid>-<n>, under the
// media kit's ?media mode (fresh save, seeded Math.random, fixed 60 Hz clock),
// in a view of the caller's size. It is closed however the run ends.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, openGame, serveControl, serveDist } from '../feel/lib.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** the build each body is drawn by when none is named: V1's horse on the control */
export const HOME = { 'v1-horse': 'control' };

export async function serveBuild(build, say = () => {}) {
  if (build === 'control') return serveControl();
  if (build === 'head') {
    say('building this checkout into dist/ ...');
    execFileSync(join(ROOT, 'node_modules/.bin/vite'), ['build', '--logLevel', 'warn'], { cwd: ROOT, stdio: 'inherit' });
    const rev = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim();
    const dirty = execFileSync('git', ['status', '--porcelain', '--', 'src', 'index.html', 'public'], { cwd: ROOT, encoding: 'utf8' }).trim() ? '+' : '';
    writeFileSync(join(ROOT, 'dist/REV'), rev + dirty + '\n');
    return serveDist(join(ROOT, 'dist'));
  }
  if (!existsSync(join(build, 'index.html'))) throw new Error('no built game at ' + build);
  return serveDist(build);
}

let sessions = 0;
/**
 * Open the build with the stage and the body loaded and set up.
 * size: [w, h, dpr] of the view. Returns the feel lib's handle plus setup, shoot.
 */
export async function openStage(url, { body, size, rule, session: named, variant }) {
  // a session of its own, or the one it is told to use (a lane that is given a set of session names)
  const session = named || `nalati-media-${process.pid}-${++sessions}`;
  const pages = ['tools/feel/page.js', 'tools/turntable/stage.js', `tools/turntable/bodies/${body}.js`];
  if (!existsSync(join(ROOT, pages[2]))) throw new Error('no body file ' + pages[2]);
  const G = await openGame(url, { session, pages, noSetup: true });
  try {
    if (size) {
      await G.P.viewport(size[0], size[1], size[2]);
      await G.P.eval(`MEDIA_ADAPTER.layout('d'); 0`);
    }
    G.setup = await G.eval(`STAGE.setup(${JSON.stringify(body)}, ${JSON.stringify(rule || null)}, ${JSON.stringify(variant || null)})`, 180000);
    G.size = size;
    /**
     * Run a shot: STAGE.start(kind, opts); for each frame it freezes on, call
     * onCap(cap, i) (which screenshots), then thaw. Resolves the shot's result.
     */
    G.shoot = async (kind, opts, onCap, { ms = 900000 } = {}) => {
      await G.P.eval(`STAGE.start(${JSON.stringify(kind)}, ${JSON.stringify(opts)})`);
      const t0 = Date.now();
      let n = 0;
      for (;;) {
        const s = await G.P.eval('STAGE.poll()', 20000);
        if (s.cap) {
          if (!s.frozen) throw new Error('a capture came without the clock frozen');
          if (onCap) await onCap(s.cap, n);
          n++;
          await G.P.eval('STAGE.ack()', 20000);
          continue;
        }
        if (s.done) {
          if (s.err) throw new Error('page: ' + s.err.split('\n').slice(0, 3).join(' | '));
          return G.P.eval('STAGE.take()', 60000);
        }
        if (Date.now() - t0 > ms) throw new Error(`${kind} timed out after ${ms / 1000} s`);
        await sleep(5);
      }
    };
    /** a screenshot of the whole view, as a Buffer: jpeg (quality) or png */
    G.grab = async (format = 'jpeg', quality = 90) => {
      const [w, h] = size;
      const r = await G.P.send('Page.captureScreenshot', { format, ...(format === 'jpeg' ? { quality } : {}), clip: { x: 0, y: 0, width: w, height: h, scale: 1 }, captureBeyondViewport: false });
      return Buffer.from(r.data, 'base64');
    };
    return G;
  } catch (e) {
    await G.close();
    throw e;
  }
}

export function ffmpeg(args) {
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: ['ignore', 'ignore', 'inherit'] });
}

export function ensureDir(d) { mkdirSync(d, { recursive: true }); return d; }

/** the arguments: --name value pairs and bare flags */
export function parseArgs(argv) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const k = a.slice(2);
      if (i + 1 < argv.length && !argv[i + 1].startsWith('--')) o[k] = argv[++i];
      else o[k] = true;
    } else o._.push(a);
  }
  return o;
}
