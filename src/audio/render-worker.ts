// Background renderer: synthesises asset keys off the main thread and
// transfers the PCM back. Highest priority first; new requests can bump
// queued ones.
import { renderKey } from './synth/render.ts';

interface Job {
  key: string;
  sr: number;
  prio: number;
  seq: number;
}

interface WorkerScope {
  onmessage: ((e: MessageEvent) => void) | null;
  postMessage(msg: unknown, transfer: Transferable[]): void;
}

const scope = self as unknown as WorkerScope;
const queue = new Map<string, Job>();
let seq = 0;
let scheduled = false;

function pump(): void {
  if (scheduled || queue.size === 0) return;
  scheduled = true;
  setTimeout(run, 0);
}

function run(): void {
  scheduled = false;
  let best: Job | null = null;
  for (const j of queue.values()) if (!best || j.prio > best.prio || (j.prio === best.prio && j.seq < best.seq)) best = j;
  if (!best) return;
  queue.delete(best.key);
  try {
    const r = renderKey(best.key, best.sr);
    scope.postMessage({ key: r.key, sr: r.sr, ch: r.ch }, r.ch.map((c) => c.buffer as ArrayBuffer));
  } catch (err) {
    scope.postMessage({ key: best.key, error: String(err) }, []);
  }
  pump();
}

scope.onmessage = (e: MessageEvent) => {
  const m = e.data as { jobs: { key: string; sr: number; prio: number }[] };
  for (const j of m.jobs) {
    const q = queue.get(j.key);
    if (q) q.prio = Math.max(q.prio, j.prio);
    else queue.set(j.key, { ...j, seq: seq++ });
  }
  pump();
};
