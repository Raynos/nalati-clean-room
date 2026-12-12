// The motion board's slide maths (order 1.6): from a foot track, sampled once
// a frame, find each contact of each foot and how far the foot slides while
// it is down. Pure: no browser, no game. tools/motion/motion.mjs feeds it the
// tracks it reads off the scene; tests/motion-slide.test.ts feeds it a track
// made with a foot slid 6 cm on purpose.
//
// The contact rule. A foot is planted on a frame when both hold:
//   - its sole is within RULE.height (3 cm) of the ground under it, and
//   - it moves over the ground slower than RULE.speedShare (0.8) of the
//     body's own speed that frame, or than RULE.speedFloor (0.25 m/s) when
//     that is more (so a standing body's feet still count).
// Speeds are taken over the frame before (backward difference). A swinging
// foot that skims the ground moves faster than the body, so it is not
// planted; a planted foot that skates moves slower than the body, so its
// skate is measured, not hidden. A contact is a run of at least
// RULE.minFrames (3) planted frames. A run cut by the start or the end of the
// track is left out (its landing point is not known) unless keepEdges is set.
//
// The slide of a contact is the farthest the foot gets, over the ground
// (x and z, metres), from where it was on the contact's first frame: the
// distance from where it landed, as V2-BUILD 7.1 states its check ("every
// planted foot within 2 cm of where it landed").

export type V3 = [number, number, number];

export interface FootSample {
  foot?: string;
  /** world sole point, metres (y up) */
  p: V3;
  /** ground height under the sole, metres */
  ground: number;
  /** the body's own claim that this foot is down, if it makes one */
  down?: boolean;
}

export interface TrackFrame {
  /** body ground point x, z */
  body: [number, number];
  feet: FootSample[];
}

export interface Track {
  /** seconds a frame */
  dt: number;
  /** foot names, in the order of each frame's feet */
  feet: string[];
  frames: TrackFrame[];
}

export interface Rule {
  height: number;
  speedFloor: number;
  speedShare: number;
  minFrames: number;
}

export const RULE: Rule = { height: 0.03, speedFloor: 0.25, speedShare: 0.8, minFrames: 3 };

export interface Contact {
  foot: string;
  /** first and last frame of the contact */
  from: number;
  to: number;
  frames: number;
  /** metres over the ground from the landing point, at most */
  slide: number;
  /** highest the sole is above the ground during the contact, metres */
  maxHeight: number;
}

export interface FootFigures {
  contacts: number;
  /** metres */
  max: number;
  mean: number;
}

export interface SlideReport {
  by: 'rule' | 'stance';
  rule: Rule;
  frames: number;
  feet: Record<string, FootFigures>;
  all: FootFigures;
  /** the highest a sole stands above the ground in any contact, metres */
  maxHeight: number;
  contacts: Contact[];
}

const flat = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2]);

/** the planted flag of foot f on every frame, by the rule or by the body's own claim */
export function plantedFrames(track: Track, f: number, rule: Rule = RULE, by: 'rule' | 'stance' = 'rule'): boolean[] {
  const fr = track.frames;
  const out: boolean[] = new Array(fr.length).fill(false);
  for (let i = 0; i < fr.length; i++) {
    const s = fr[i].feet[f];
    if (by === 'stance') { out[i] = s.down === true; continue; }
    // the first frame has no frame before it: it takes the speed to the next one
    const o = i > 0 ? fr[i - 1] : fr[1];
    const sp = o ? flat(o.feet[f].p, s.p) / track.dt : 0;
    const bodySp = o ? Math.hypot(o.body[0] - fr[i].body[0], o.body[1] - fr[i].body[1]) / track.dt : 0;
    out[i] = s.p[1] - s.ground < rule.height && sp < Math.max(rule.speedFloor, rule.speedShare * bodySp);
  }
  return out;
}

/** every contact of every foot */
export function contacts(track: Track, rule: Rule = RULE, opts: { by?: 'rule' | 'stance'; keepEdges?: boolean } = {}): Contact[] {
  const by = opts.by ?? 'rule';
  const out: Contact[] = [];
  const n = track.frames.length;
  for (let f = 0; f < track.feet.length; f++) {
    const on = plantedFrames(track, f, rule, by);
    let i = 0;
    while (i < n) {
      if (!on[i]) { i++; continue; }
      let j = i;
      while (j + 1 < n && on[j + 1]) j++;
      const len = j - i + 1;
      const cut = i === 0 || j === n - 1;
      if (len >= rule.minFrames && (!cut || opts.keepEdges)) {
        const land = track.frames[i].feet[f].p;
        let slide = 0, maxHeight = -Infinity;
        for (let k = i; k <= j; k++) {
          const s = track.frames[k].feet[f];
          slide = Math.max(slide, flat(s.p, land));
          maxHeight = Math.max(maxHeight, s.p[1] - s.ground);
        }
        out.push({ foot: track.feet[f], from: i, to: j, frames: len, slide, maxHeight });
      }
      i = j + 1;
    }
  }
  return out;
}

function figures(list: Contact[]): FootFigures {
  if (!list.length) return { contacts: 0, max: 0, mean: 0 };
  let max = 0, sum = 0;
  for (const c of list) { max = Math.max(max, c.slide); sum += c.slide; }
  return { contacts: list.length, max, mean: sum / list.length };
}

/** per foot and over all feet: how many contacts, the largest slide and the mean slide */
export function slideReport(track: Track, rule: Rule = RULE, opts: { by?: 'rule' | 'stance'; keepEdges?: boolean } = {}): SlideReport {
  const list = contacts(track, rule, opts);
  const feet: Record<string, FootFigures> = {};
  for (const name of track.feet) feet[name] = figures(list.filter((c) => c.foot === name));
  return {
    by: opts.by ?? 'rule', rule, frames: track.frames.length, feet, all: figures(list),
    maxHeight: list.reduce((m, c) => Math.max(m, c.maxHeight), list.length ? -Infinity : 0), contacts: list,
  };
}
