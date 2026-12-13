// Whose health is whose (order 2.12, the fault the reviewers named in brass:
// the rider's own health was an unlabelled thin bar stacked under the
// enemy's at the top centre, and read as the enemy's). In a fight the screen
// shows two health bars, the rider's and the enemy's. Each must be named by
// a label of its own, nearer its own bar than the other bar, and the two bars
// must stand apart: at least APART px between their boxes, so neither reads
// as a second line of the other's plate.
//
// obs (tools/screen/page.js SCR.whose()):
//   { me: { bar: [l, t, r, b] | null, label: string, labelBox: [..] | null },
//     foe: { bar, label, labelBox } }

export const APART = 48;

/** the gap between two boxes, 0 when they touch or overlap */
export function gap(a, b) {
  const dx = Math.max(0, a[0] - b[2], b[0] - a[2]);
  const dy = Math.max(0, a[1] - b[3], b[1] - a[3]);
  return Math.hypot(dx, dy);
}

export function judgeWhose(o) {
  const why = [];
  if (!o || !o.me?.bar) return { ok: false, line: "the rider's own health is not on the screen in the fight" };
  if (!o.foe?.bar) return { ok: false, line: "the enemy's health is not on the screen in the fight" };
  const g = gap(o.me.bar, o.foe.bar);
  for (const [who, own, other] of [["the rider's", o.me, o.foe], ["the enemy's", o.foe, o.me]]) {
    if (!own.label || !own.labelBox) why.push(`${who} health has no label`);
    else if (gap(own.labelBox, own.bar) >= gap(own.labelBox, other.bar)) why.push(`${who} label "${own.label}" stands nearer the other bar than its own`);
  }
  if (g < APART) why.push(`the two bars are ${Math.round(g)} px apart, under ${APART}`);
  const at = (b) => `${Math.round(b[0])},${Math.round(b[1])}`;
  return why.length
    ? { ok: false, line: `whose health is whose: ${why.join('; ')}` }
    : { ok: true, line: `whose health is whose: the rider's under "${o.me.label}" at ${at(o.me.bar)}, the enemy's under "${o.foe.label}" at ${at(o.foe.bar)}, ${Math.round(g)} px apart` };
}
