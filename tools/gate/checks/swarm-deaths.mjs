// Order 1.11, appendix A item 1: level-1 deaths. No death before level 3 in a
// quick swarm. The swarm is never run inside the gate (V2-BUILD section 5):
// this check reads the latest quick swarm's summary (tools/swarm/out/quick-*/
// summary.json, `pnpm swarm quick`, order 1.4), of the control in control
// mode and of a snapshot otherwise, from this tree or the main repo, newest
// by its start time, of those with all five runs. Each run's deaths are read from its own folder: the
// bot's log names the level on every line ("[1263.0s mq_khan:1 L15] DIED
// (1) at ..."), and failing a log, its report's steps (deaths in a step begun
// below level 3). With no quick swarm summary, the check fails and says so.
// SWARM_SUMMARY=<file> points it at one summary (its self-test does).
// V1's attack turns are counted per spawn group, the story's wolves and the
// roaming yearlings stand 12.8 m apart, the quest group refills every 25 s
// and the raid can roll at level 1 (src/game/ai/common.ts:302,
// src/game/data/spawns.ts:14,83).
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';

export const name = 'swarm-deaths';
export const item = 'A1';
/** no browser: it reads files, beside the browser checks */
export const browser = false;

const BELOW = 3;
/** runs in a quick swarm (V2-BUILD section 5) */
const QUICK = 5;

/** obs: { summary: path | null, swarm, size, control, runs: [{ id, read, early: [{ level, line }] }], interrupted } */
export function judge(o) {
  if (!o.summary) return { ok: false, line: `no swarm summary: no whole quick swarm${o.control ? ' of the control' : ''} found (pnpm swarm quick${o.control ? ' --control' : ''})${o.looked ? `; ${o.looked}` : ''}` };
  if (!o.runs.length) return { ok: false, line: `swarm ${o.swarm}: no runs in its summary` };
  if (o.runs.length < QUICK) return { ok: false, line: `swarm ${o.swarm}: ${o.runs.length} of ${QUICK} runs, not a whole quick swarm` };
  const blind = o.runs.filter((r) => r.read === 'none');
  if (blind.length) return { ok: false, line: `swarm ${o.swarm}: no log or report to read deaths from for ${blind.map((r) => r.id).join(', ')}` };
  const early = o.runs.filter((r) => r.early.length);
  const n = early.reduce((s, r) => s + r.early.length, 0);
  return n
    ? { ok: false, line: `${n} death${n === 1 ? '' : 's'} before level ${BELOW} in quick swarm ${o.swarm}: ${early.map((r) => `${r.id} ${r.early.map((d) => `L${d.level}${d.line ? ' ' + d.line : ''}`).join(', ')}`).join('; ')}` }
    : { ok: true, line: `no death before level ${BELOW} in quick swarm ${o.swarm} (${o.runs.length} runs${o.interrupted ? ', interrupted: ' + o.interrupted : ''})` };
}

export const selfTest = [
  { what: 'deaths only later', ok: true, obs: { summary: 's.json', swarm: 'quick-x', runs: [1, 2, 3, 4, 5].map((n) => ({ id: 'r00' + n, read: n % 2 ? 'log' : 'report', early: [] })) } },
  { what: 'a death at level 1', ok: false, obs: { summary: 's.json', swarm: 'quick-x', runs: [1, 2, 3, 4, 5].map((n) => ({ id: 'r00' + n, read: 'log', early: n === 2 ? [{ level: 1, line: 'mq_wolves:0 at -62,84 to wolf' }] : [] })) } },
  { what: 'one run is not a quick swarm', ok: false, obs: { summary: 's.json', swarm: 'quick-x', runs: [{ id: 'r001', read: 'log', early: [] }] } },
  { what: 'no summary', ok: false, obs: { summary: null, control: true, runs: [] } },
];

/** the main repo's root, from a worktree or the repo itself */
function mainRoot(root) {
  let d = root;
  for (let i = 0; i < 6; i++) {
    if (existsSync(join(d, '.git')) && statSync(join(d, '.git')).isDirectory()) return d;
    d = dirname(d);
  }
  return root;
}

/** every quick swarm summary under the trees we may read, newest first */
export function findSummaries(root, control) {
  const dirs = [...new Set([join(root, 'tools/swarm/out'), join(mainRoot(root), 'tools/swarm/out')])];
  const found = [];
  for (const d of dirs) {
    if (!existsSync(d)) continue;
    for (const f of readdirSync(d)) {
      const s = join(d, f, 'summary.json');
      if (!f.startsWith('quick') || !existsSync(s)) continue;
      try {
        const j = JSON.parse(readFileSync(s, 'utf8'));
        if (j.size && j.size !== 'quick') continue;
        if (!!j.control !== !!control) continue;
        found.push({ file: s, j, t: Date.parse(j.started || '') || statSync(s).mtimeMs });
      } catch { /* a summary being written */ }
    }
  }
  return { found: found.sort((a, b) => b.t - a.t), looked: dirs.join(', ') };
}

/** one run's deaths below level BELOW: from its log, else its report */
export function earlyDeaths(dir) {
  const log = join(dir, 'log.txt');
  if (existsSync(log)) {
    const early = [];
    for (const l of readFileSync(log, 'utf8').split('\n')) {
      const m = /^\[([\d.]+)s (\S+) L(\d+)\] DIED \(\d+\)(.*)$/.exec(l);
      if (m && Number(m[3]) < BELOW) early.push({ level: Number(m[3]), line: `${m[2]}${m[4]}`.trim() });
    }
    return { read: 'log', early };
  }
  const rep = join(dir, 'report.json');
  if (existsSync(rep)) {
    const r = JSON.parse(readFileSync(rep, 'utf8'));
    const early = (r.steps || []).filter((s) => s.deaths > 0 && s.lvl0 < BELOW).map((s) => ({ level: s.lvl0, line: `${s.key} (${s.deaths} in the step)` }));
    return { read: 'report', early };
  }
  return { read: 'none', early: [] };
}

export function observe(root, control, file = process.env.SWARM_SUMMARY) {
  let pick;
  let looked = '';
  let partial = null;
  if (file) pick = { file, j: JSON.parse(readFileSync(file, 'utf8')) };
  else {
    const f = findSummaries(root, control);
    looked = 'looked in ' + f.looked;
    // a whole quick swarm: the newest with all its runs (a run of a few seeds is a test, not the swarm)
    pick = f.found.find((s) => (s.j.runs || []).length >= QUICK);
    if (!pick && f.found.length) partial = `the newest has ${(f.found[0].j.runs || []).length} of ${QUICK} runs (${f.found[0].file})`;
  }
  if (!pick) return { summary: null, control, runs: [], looked: partial || looked };
  const dir = dirname(pick.file);
  const runs = (pick.j.runs || []).map((r) => ({ id: r.id, ...earlyDeaths(join(dir, r.folder || r.id)) }));
  return { summary: pick.file, swarm: pick.j.swarm || dir, size: pick.j.size, control: !!pick.j.control, runs, interrupted: pick.j.interrupted };
}

export async function run(ctx) {
  const o = observe(ctx.root, ctx.mode === 'control');
  ctx.log?.(JSON.stringify(o));
  return judge(o);
}
