// The motion board's slide maths (tools/motion/slide.ts, order 1.6): a foot
// track made with one foot slid 6 cm on purpose in every contact measures
// between 5 and 7 cm; a foot that stays put measures under half a centimetre;
// a swinging foot that skims the ground is not taken for a planted one.
// Run: node tests/motion-slide.test.ts

import assert from 'node:assert/strict';
import { RULE, contacts, slideReport, type Track, type TrackFrame, type V3 } from '../tools/motion/slide.ts';

const DT = 1 / 60;
const SPEED = 1.9; // V1's walk, m/s
const STRIDE = 1.7; // m
const PERIOD = Math.round((STRIDE / SPEED) / DT); // frames a stride (54)
const STANCE = Math.round(PERIOD * 0.62); // frames down

/**
 * A walking body and two feet. Each stride a foot lands, stays down for
 * STANCE frames while it slides `slide` metres forward (eased in and out),
 * then swings to its next landing, a stride ahead, `lift` metres up at the
 * top of the swing. The sole sits 4 mm above the ground when down.
 */
function walkTrack(slides: number[], lift: number[], strides = 8): Track {
  const frames: TrackFrame[] = [];
  const n = PERIOD * strides;
  for (let i = 0; i < n; i++) {
    const bx = SPEED * i * DT;
    const feet = slides.map((slide, f) => {
      const off = f * Math.round(PERIOD / 2);
      const k = i + PERIOD - off; // each foot half a stride after the one before
      const s = Math.floor(k / PERIOD), ph = k % PERIOD;
      const land = s * STRIDE; // landing x of this stride
      let x: number, y: number;
      if (ph < STANCE) {
        const u = ph / (STANCE - 1);
        x = land + slide * (u * u * (3 - 2 * u));
        y = 0.004;
      } else {
        // the hoof leaves the ground before it goes forward, and is down again before it stops
        const u = (ph - STANCE + 1) / (PERIOD - STANCE + 1);
        const v = Math.min(1, Math.max(0, (u - 0.15) / 0.7));
        const from = land + slide, to = (s + 1) * STRIDE;
        x = from + (to - from) * (v * v * (3 - 2 * v));
        y = 0.004 + lift[f] * Math.sin(Math.PI * u);
      }
      const p: V3 = [x, y, f * 0.4];
      return { p, ground: 0 };
    });
    frames.push({ body: [bx, 0], feet });
  }
  return { dt: DT, feet: slides.map((_, f) => 'F' + f), frames };
}

// one foot slid 6 cm in every contact, one held still
{
  const t = walkTrack([0.06, 0], [0.1, 0.1]);
  const r = slideReport(t);
  const slid = r.feet.F0, still = r.feet.F1;
  assert.ok(slid.contacts >= 6, 'the slid foot has its contacts: ' + slid.contacts);
  assert.ok(still.contacts >= 6, 'the still foot has its contacts: ' + still.contacts);
  for (const c of r.contacts.filter((c) => c.foot === 'F0')) {
    assert.ok(c.slide >= 0.05 && c.slide <= 0.07, `a 6 cm slide measures between 5 and 7 cm: ${(c.slide * 100).toFixed(2)} cm`);
  }
  assert.ok(slid.max >= 0.05 && slid.max <= 0.07, 'the slid foot max is 5 to 7 cm: ' + (slid.max * 100).toFixed(2));
  assert.ok(slid.mean >= 0.05 && slid.mean <= 0.07, 'the slid foot mean is 5 to 7 cm: ' + (slid.mean * 100).toFixed(2));
  assert.ok(still.max < 0.005, 'the still foot slides under half a centimetre: ' + (still.max * 100).toFixed(2));
  // each contact is one stance, give or take the frames the hoof spends rising and settling
  for (const c of r.contacts) assert.ok(c.frames >= STANCE - 2 && c.frames <= STANCE + 3, `a contact is one stance (${STANCE} frames): ${c.frames}`);
  console.log(`ok: a foot slid 6 cm measures ${(slid.mean * 100).toFixed(2)} cm mean, ${(slid.max * 100).toFixed(2)} cm max over ${slid.contacts} contacts; the still foot ${(still.max * 100).toFixed(2)} cm`);
}

// a foot that skims the ground in its swing (1 cm up) is planted only in its stance
{
  const t = walkTrack([0.06, 0], [0.01, 0.01]);
  const r = slideReport(t);
  const swing = PERIOD - STANCE;
  assert.ok(r.contacts.length >= 12, 'the stances are still found: ' + r.contacts.length);
  for (const c of r.contacts) {
    assert.ok(c.frames < STANCE + swing / 2, `a skimming swing is not counted as planted: ${c.foot} ${c.frames} frames (stance ${STANCE}, swing ${swing})`);
    if (c.foot === 'F1') assert.ok(c.slide < 0.02, 'the still foot, skimming, slides under 2 cm: ' + (c.slide * 100).toFixed(2));
  }
  console.log('ok: a swing skimming the ground at 1 cm is not a contact');
}

// a standing body slid 6 cm as a whole: every foot slides 6 cm (the in-game self-test's shape)
{
  const frames: TrackFrame[] = [];
  for (let i = 0; i < 75; i++) {
    const k = Math.min(1, Math.max(0, (i - 15) / 30));
    const dx = 0.06 * k;
    frames.push({ body: [dx, 0], feet: [0, 1, 2, 3].map((f) => ({ p: [dx + (f % 2) * 0.4, 0.004, f > 1 ? -1.3 : 0] as V3, ground: 0 })) });
  }
  const t: Track = { dt: DT, feet: ['LF', 'RF', 'LH', 'RH'], frames };
  assert.equal(contacts(t).length, 0, 'a contact that runs the whole track is left out by default');
  const r = slideReport(t, RULE, { keepEdges: true });
  assert.equal(r.all.contacts, 4, 'four feet, four contacts');
  assert.ok(r.all.max >= 0.05 && r.all.max <= 0.07 && r.all.mean >= 0.05, 'every foot of a body slid 6 cm measures 5 to 7: ' + (r.all.mean * 100).toFixed(2));
  console.log(`ok: a standing body slid 6 cm measures ${(r.all.mean * 100).toFixed(2)} cm on every foot`);
}

// the body's own stance windows, when it makes a claim
{
  const t = walkTrack([0.06, 0], [0.1, 0.1]);
  for (const fr of t.frames) for (const s of fr.feet) s.down = s.p[1] < 0.005;
  const r = slideReport(t, RULE, { by: 'stance' });
  assert.ok(r.feet.F0.max >= 0.05 && r.feet.F0.max <= 0.07, 'by stance, the slid foot also measures 5 to 7: ' + (r.feet.F0.max * 100).toFixed(2));
  console.log('ok: by the body\'s own stance the same');
}
