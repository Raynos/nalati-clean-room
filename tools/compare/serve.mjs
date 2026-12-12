#!/usr/bin/env node
// Serves a comparison page folder on 127.0.0.1, with byte ranges, which a
// video needs to seek: the page's frame slider and step buttons set
// currentTime, and a server without ranges (python's http.server, the media
// kit's serve.mjs) sends every seek back to the first frame.
//
//   node tools/compare/serve.mjs <review>        docs/look/gates/<review>/page
//   node tools/compare/serve.mjs --dir <folder>  any folder
//   [--port <n>]  default: the first free port above 26184
//
// Prints the address, then serves until stopped.
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer as netServer } from 'node:net';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v; };
const dirOpt = opt('dir');
const portOpt = Number(opt('port', 0));
const dir = resolve(dirOpt || join(ROOT, 'docs/look/gates', args[0] || '', 'page'));
if (!existsSync(join(dir, 'index.html'))) { console.error(`no page at ${dir} (usage: serve.mjs <review> | --dir <folder>)`); process.exit(2); }
const TYPES = { '.html': 'text/html; charset=utf-8', '.mp4': 'video/mp4', '.webm': 'video/webm', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.css': 'text/css', '.js': 'text/javascript' };

async function freePort(from = 26185) {
  for (let p = from; p < from + 200; p++) {
    const ok = await new Promise((r) => { const s = netServer().once('error', () => r(false)).once('listening', () => s.close(() => r(true))); s.listen(p, '127.0.0.1'); });
    if (ok) return p;
  }
  throw new Error('no free port above ' + from);
}

const server = createServer((req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  let file = join(dir, path);
  if (!file.startsWith(dir)) { res.writeHead(403).end(); return; }
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!existsSync(file)) { res.writeHead(404).end('not found'); return; }
  const size = statSync(file).size;
  const head = { 'Content-Type': TYPES[extname(file).toLowerCase()] || 'application/octet-stream', 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store' };
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (m) {
    const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
    const end = m[1] && m[2] ? Math.min(size - 1, Number(m[2])) : size - 1;
    if (start > end || start >= size) { res.writeHead(416, { 'Content-Range': `bytes */${size}` }).end(); return; }
    res.writeHead(206, { ...head, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': end - start + 1 });
    if (req.method === 'HEAD') { res.end(); return; }
    createReadStream(file, { start, end }).pipe(res);
    return;
  }
  res.writeHead(200, { ...head, 'Content-Length': size });
  if (req.method === 'HEAD') { res.end(); return; }
  createReadStream(file).pipe(res);
});
const port = portOpt || (await freePort());
server.listen(port, '127.0.0.1', () => console.log(`serving ${dir} at http://127.0.0.1:${port}/`));
