// The frame log: the last ten minutes of frame times, kept in one ring.
//
// The game loop calls `push(ms)` once a frame. That is a store and an index
// bump into a Float32Array made once at load: nothing is allocated per frame.
// The ring holds ten minutes at 144 Hz; at a slower rate it holds more, and
// readers walk back from the newest frame only as far as ten minutes go.
//
// Reading (`window` and `summary`) is for the frame page (src/dev/frames.ts),
// a second or so apart, never per frame.

/** how far back the log reaches, in ms */
export const LOG_SPAN_MS = 10 * 60 * 1000;
/** ten minutes at 144 Hz */
export const LOG_CAPACITY = 144 * 600;

/** histogram bins for percentiles: 0.25 ms wide up to 250 ms, then one overflow bin */
const BIN_MS = 0.25;
const BINS = 1000;

export interface FrameSummary {
  /** frames in the last ten minutes */
  frames: number;
  /** frames since the page loaded */
  total: number;
  /** ms the frames in the window cover */
  spanMs: number;
  p50: number;
  p95: number;
  p99: number;
  max: number;
  mean: number;
  /** frames slower than 1/30 s */
  over33: number;
}

export class FrameLog {
  readonly capacity: number;
  readonly spanMs: number;
  private readonly buf: Float32Array;
  /** where the next frame is written */
  private head = 0;
  /** frames held in the ring (up to capacity) */
  private held = 0;
  /** frames pushed since load */
  total = 0;
  private hist: Uint32Array | null = null;

  constructor(capacity = LOG_CAPACITY, spanMs = LOG_SPAN_MS) {
    this.capacity = capacity;
    this.spanMs = spanMs;
    this.buf = new Float32Array(capacity);
  }

  /** one frame's time in ms; called by the game loop */
  push(ms: number): void {
    this.buf[this.head] = ms;
    this.head = this.head + 1 === this.capacity ? 0 : this.head + 1;
    if (this.held < this.capacity) this.held++;
    this.total++;
  }

  /** how many of the newest frames fall inside the ten-minute span */
  count(): number {
    let n = 0;
    let t = 0;
    let i = this.head;
    while (n < this.held) {
      i = i === 0 ? this.capacity - 1 : i - 1;
      t += this.buf[i];
      if (t > this.spanMs) break;
      n++;
    }
    return n;
  }

  /** the frames inside the span, oldest first, through `each(ms, k)` */
  forEach(each: (ms: number, k: number) => void, n = this.count()): void {
    let i = this.head - n;
    if (i < 0) i += this.capacity;
    for (let k = 0; k < n; k++) {
      each(this.buf[i], k);
      i = i + 1 === this.capacity ? 0 : i + 1;
    }
  }

  summary(): FrameSummary {
    const n = this.count();
    const hist = (this.hist ??= new Uint32Array(BINS + 1));
    hist.fill(0);
    let sum = 0;
    let max = 0;
    let over33 = 0;
    this.forEach((ms) => {
      sum += ms;
      if (ms > max) max = ms;
      if (ms > 1000 / 30) over33++;
      const b = Math.floor(ms / BIN_MS);
      hist[b < BINS ? (b < 0 ? 0 : b) : BINS]++;
    }, n);
    const pct = (p: number): number => {
      if (n === 0) return 0;
      const want = Math.ceil(p * n);
      let seen = 0;
      for (let b = 0; b <= BINS; b++) {
        seen += hist[b];
        // a bin reads as its upper edge, so a percentile never flatters the frame
        if (seen >= want) return b === BINS ? max : Math.min(max, (b + 1) * BIN_MS);
      }
      return max;
    };
    return { frames: n, total: this.total, spanMs: sum, p50: pct(0.5), p95: pct(0.95), p99: pct(0.99), max, mean: n ? sum / n : 0, over33 };
  }
}

/** the game's one log */
export const frameLog = new FrameLog();
