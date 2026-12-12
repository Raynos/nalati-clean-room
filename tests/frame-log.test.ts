// The frame log's ring (src/core/frame-log.ts): it wraps, it reaches back ten
// minutes and no further, and its percentiles read the slow frames.
// Run: node tests/frame-log.test.ts

import assert from 'node:assert/strict';
import { FrameLog, LOG_CAPACITY, LOG_SPAN_MS } from '../src/core/frame-log.ts';

// empty
const empty = new FrameLog();
assert.equal(empty.count(), 0, 'an empty log has no frames');
assert.equal(empty.summary().p99, 0, 'an empty log has no percentiles');

// ten minutes at 144 Hz fit
assert.ok(LOG_CAPACITY * (1000 / 144) >= LOG_SPAN_MS, 'the ring holds ten minutes at 144 Hz');

// a minute at 60 Hz: all of it is in the log
const a = new FrameLog();
for (let i = 0; i < 3600; i++) a.push(1000 / 60);
assert.equal(a.count(), 3600, 'a minute at 60 Hz is all kept');
assert.equal(a.total, 3600);

// twelve minutes at 60 Hz: only the last ten count
const b = new FrameLog();
for (let i = 0; i < 12 * 3600; i++) b.push(1000 / 60);
const n = b.count();
assert.ok(n >= 35999 && n <= 36000, 'twelve minutes keep ten: ' + n);
assert.equal(b.total, 12 * 3600);

// a small ring wraps and keeps the newest frames, oldest first
const c = new FrameLog(4, 1e9);
for (const ms of [1, 2, 3, 4, 5, 6]) c.push(ms);
const seen: number[] = [];
c.forEach((ms) => seen.push(ms));
assert.deepEqual(seen, [3, 4, 5, 6], 'the ring keeps the newest frames in order');

// percentiles: 98 frames at 16.7 ms and two at 100 ms
const d = new FrameLog();
for (let i = 0; i < 98; i++) d.push(16.7);
d.push(100);
d.push(100);
const s = d.summary();
assert.equal(s.frames, 100);
assert.ok(s.p50 >= 16.7 && s.p50 <= 17, 'p50 ' + s.p50);
assert.ok(s.p95 <= 17, 'p95 ' + s.p95);
assert.equal(s.p99, 100, 'p99 reads the slow frames');
assert.equal(s.max, 100);
assert.equal(s.over33, 2);

console.log('ok frame-log');
