// The loading screen's painted still (order 2.12): the valley at one hour,
// drawn in code as flat shapes, so it is on the page before the game exists
// and costs the first load a few kilobytes. A still, not a filter: sky in
// steps, a snow range in two values, two ridges, the valley floor and its
// river, the aul, and one rider on the near crest, the darkest and crispest
// mark in the frame.
//
// It is a stand-in for form and place, kept behind one function: when the
// painted hand is chosen in the engine (docs/look/hand), the still is re-shot
// there and this file is what changes. No picture is shipped and nothing here
// draws from Math.random (the game's seeded stream is left as it was).

export type StillHour = 'morning' | 'noon' | 'dusk';

interface Pal {
  light: string; shadow: string; skyTop: string; skyLow: string; haze: string; grass: string; hollow: string; accent: string;
  /** sun: x, y, r in the 1000 x 1000 picture; side the light comes from (-1 left, 1 right) */
  sun: [number, number, number]; side: number;
}

const PAL: Record<StillHour, Pal> = {
  morning: { light: '#FFF1D0', shadow: '#5E79B4', skyTop: '#5F8FD0', skyLow: '#DCE6EA', haze: '#A7BCCB', grass: '#7DA644', hollow: '#2D5C52', accent: '#F3D24A', sun: [690, 300, 30], side: 1 },
  noon: { light: '#FFFAEC', shadow: '#7080BA', skyTop: '#3F72B8', skyLow: '#A8C4E4', haze: '#8AA3B5', grass: '#86A23A', hollow: '#3E6C44', accent: '#C8463C', sun: [520, 90, 0], side: -1 },
  dusk: { light: '#FFCF8E', shadow: '#5C4F92', skyTop: '#50579C', skyLow: '#F4B878', haze: '#BF98A6', grass: '#A99E3E', hollow: '#2F5059', accent: '#F3B9A6', sun: [330, 418, 44], side: -1 },
};

const hex = (c: string): [number, number, number] => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
/** a to b by t, as a hex colour */
function mix(a: string, b: string, t: number): string {
  const A = hex(a), B = hex(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
/** a number in 0..1 from an integer: the picture's own dice */
function dice(n: number): number {
  let t = (n * 0x9e3779b1) | 0;
  t = Math.imul(t ^ (t >>> 15), 0x2c1b3c6d);
  t = Math.imul(t ^ (t >>> 12), 0x297a2d39);
  return ((t ^ (t >>> 15)) >>> 0) / 4294967296;
}
const f1 = (v: number): string => v.toFixed(1);

/** a ridge line across the picture: rolling land, a stroke wide and a little broken */
function ridge(base: number, amp: number, seed: number, step = 14): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  const p1 = dice(seed) * 6.3, p2 = dice(seed + 1) * 6.3, p3 = dice(seed + 2) * 6.3;
  for (let x = -20, i = 0; x <= 1020; x += step, i++) {
    const y = base - amp * (0.55 * Math.sin(x * 0.0052 + p1) + 0.3 * Math.sin(x * 0.0131 + p2) + 0.15 * Math.sin(x * 0.031 + p3)) + (dice(seed * 31 + i) - 0.5) * amp * 0.1;
    pts.push([x, y]);
  }
  return pts;
}
/** a snow range: peaks, each a sharp turn */
function peaks(base: number, amp: number, seed: number): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  let x = -40;
  for (let i = 0; x < 1040; i++) {
    const up = i % 2 === 1;
    const h = up ? amp * (0.45 + 0.55 * dice(seed + i)) : amp * 0.16 * dice(seed + i);
    pts.push([x, base - h]);
    x += 34 + dice(seed + 100 + i) * 46;
  }
  return pts;
}
const land = (pts: Array<[number, number]>, fill: string): string =>
  `<path fill="${fill}" d="M${pts.map(([x, y]) => f1(x) + ' ' + f1(y)).join('L')}L1020 1010L-20 1010Z"/>`;
function heightAt(pts: Array<[number, number]>, x: number): number {
  for (let i = 1; i < pts.length; i++) {
    if (pts[i][0] >= x) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      return y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
    }
  }
  return pts[pts.length - 1][1];
}

/** a cloud in two values: a lit top over its own shade */
function cloud(x: number, y: number, s: number, lit: string, shade: string, seed: number): string {
  let top = '', under = '';
  for (let i = 0; i < 5; i++) {
    const cx = x + (i - 2) * 34 * s + (dice(seed + i) - 0.5) * 12 * s;
    const rx = (30 + dice(seed + 10 + i) * 22) * s;
    const ry = (13 + dice(seed + 20 + i) * 10) * s * (i === 2 ? 1.5 : 1);
    top += `<ellipse cx="${f1(cx)}" cy="${f1(y - ry * 0.3)}" rx="${f1(rx)}" ry="${f1(ry)}"/>`;
    under += `<ellipse cx="${f1(cx + 4 * s)}" cy="${f1(y + 7 * s)}" rx="${f1(rx * 0.96)}" ry="${f1(ry * 0.6)}"/>`;
  }
  return `<g fill="${shade}">${under}</g><g fill="${lit}">${top}</g>`;
}

/** a yurt: a lit felt wall and roof, its shade side, a door, a crown */
function yurt(x: number, y: number, s: number, p: Pal, door: string): string {
  const w = 30 * s, wall = 17 * s, roof = 17 * s;
  const lit = p.light, shade = mix(p.light, p.shadow, 0.55);
  const body = `M${f1(x - w)} ${f1(y)}L${f1(x - w)} ${f1(y - wall)}Q${f1(x - w * 0.5)} ${f1(y - wall - roof)} ${f1(x - 5 * s)} ${f1(y - wall - roof)}L${f1(x + 5 * s)} ${f1(y - wall - roof)}Q${f1(x + w * 0.5)} ${f1(y - wall - roof)} ${f1(x + w)} ${f1(y - wall)}L${f1(x + w)} ${f1(y)}Z`;
  const sd = p.side;
  const dark = `M${f1(x - sd * 2 * s)} ${f1(y)}L${f1(x - sd * 2 * s)} ${f1(y - wall - roof)}L${f1(x - sd * 5 * s)} ${f1(y - wall - roof)}Q${f1(x - sd * w * 0.5)} ${f1(y - wall - roof)} ${f1(x - sd * w)} ${f1(y - wall)}L${f1(x - sd * w)} ${f1(y)}Z`;
  return `<path fill="${lit}" d="${body}"/><path fill="${shade}" d="${dark}"/>`
    + `<path fill="none" stroke="${door}" stroke-width="${f1(2.2 * s)}" d="M${f1(x - w)} ${f1(y - wall)}L${f1(x + w)} ${f1(y - wall)}"/>`
    + `<rect x="${f1(x + sd * 9 * s - 4.5 * s)}" y="${f1(y - 13 * s)}" width="${f1(9 * s)}" height="${f1(13 * s)}" fill="${door}"/>`
    + `<rect x="${f1(x - 6 * s)}" y="${f1(y - wall - roof - 2.5 * s)}" width="${f1(12 * s)}" height="${f1(3 * s)}" fill="${mix(p.hollow, p.shadow, 0.5)}"/>`;
}

/** the rider on his horse, side on, facing left; 100 units tall, feet at (0, 0) */
const HORSE = 'M8 44L13 35L17 30L19 25L21 31L38 40L70 40L78 44L80 47L85 58L86 72L82 71L80 58L77 53L76 58L78 72L76 90L78 96L72 96L72 74L68 62L62 64L44 64L40 62L41 78L42 96L36 96L35 78L34 62L28 56L26 48L18 46L12 50Z'
  + 'M30 60L30 96L26 96L26 58ZM66 62L64 78L66 96L61 96L60 76L62 62Z';
const RIDER = 'M47 44L46 28L50 22L57 23L60 30L59 44ZM50 44L47 66L44 68L44 71L52 70L55 46ZM56 28L44 37L40 39L41 42L46 41L58 33Z'
  + 'M45.500 16.500L47 15L52.500 4.500L58 15L59.500 16.500Z';

/** The picture, as an SVG that fills its box (it is cropped to cover, the middle kept). */
export function paintedStill(hour: StillHour): string {
  const p = PAL[hour];
  const skyMid = mix(p.skyTop, p.skyLow, 0.55);
  const snowShade = mix(p.shadow, p.skyLow, 0.38);
  const range = peaks(486, 150, 7);
  const foot = ridge(492, 16, 11, 22);
  const far = ridge(548, 34, 23);
  const mid = ridge(598, 30, 41);
  const floorY = 640;
  const near = ridge(735, 78, 67, 16).map(([x, y]): [number, number] => [x, y + (x < 520 ? (520 - x) * 0.22 : -(x - 520) * 0.16)]);
  const fore = ridge(905, 26, 91, 10);
  const dark = mix(p.hollow, p.shadow, 0.35);
  const ink = mix(mix(p.hollow, p.shadow, 0.5), '#0b0d1c', 0.62);

  let out = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" aria-hidden="true">`;
  // ---- sky, in three steps, each edge a little broken
  out += `<rect width="1000" height="1000" fill="${p.skyTop}"/>`;
  out += land(ridge(215, 26, 3, 40), skyMid) + land(ridge(372, 22, 5, 40), p.skyLow);
  if (p.sun[2] > 0) out += `<circle cx="${p.sun[0]}" cy="${p.sun[1]}" r="${p.sun[2] * 1.9}" fill="${mix(p.skyLow, p.light, 0.5)}"/><circle cx="${p.sun[0]}" cy="${p.sun[1]}" r="${p.sun[2]}" fill="${p.light}"/>`;
  const cl = mix(p.light, p.skyLow, 0.15), cs = mix(p.shadow, p.skyLow, 0.55);
  out += cloud(250, 150, 1.5, cl, cs, 201) + cloud(760, 215, 1.15, cl, cs, 301) + cloud(560, 318, 0.8, cl, cs, 401) + cloud(120, 330, 0.7, cl, cs, 501);

  // ---- the snow range: shade, then the faces the sun finds, then the haze at its foot
  out += land(range, snowShade);
  let lit = '';
  for (let i = 1; i < range.length - 1; i += 2) {
    const [px, py] = range[i];
    const [sx, sy] = range[i + p.side];
    const h = sy - py;
    lit += `M${f1(px)} ${f1(py)}L${f1(sx)} ${f1(sy)}L${f1(px + (sx - px) * 0.62)} ${f1(sy + 4)}L${f1(px + (sx - px) * 0.3)} ${f1(py + h * 0.82)}L${f1(px + (sx - px) * 0.12)} ${f1(py + h * 0.5)}L${f1(px - p.side * 5)} ${f1(py + h * 0.3)}Z`;
  }
  out += `<path fill="${p.light}" d="${lit}"/>`;
  out += land(foot, mix(p.haze, p.skyLow, 0.3));

  // ---- two ridges in the haze, the far one with its belt of firs
  out += land(far, p.haze);
  let firs = '';
  for (let i = 0; i < far.length - 1; i++) {
    if (dice(700 + i) < 0.42) continue;
    const [x, y] = far[i];
    const w = 9 + dice(720 + i) * 6, h = 10 + dice(740 + i) * 12;
    firs += `M${f1(x)} ${f1(y + 3)}L${f1(x + w * 0.5)} ${f1(y - h)}L${f1(x + w)} ${f1(y + 3)}Z`;
  }
  out += `<path fill="${mix(p.hollow, p.haze, 0.38)}" d="${firs}"/>`;
  out += land(mid, mix(p.grass, p.haze, 0.42));

  // ---- the valley floor, the river and the aul
  out += `<rect x="-20" y="${floorY}" width="1040" height="400" fill="${p.grass}"/>`;
  out += land(ridge(floorY + 4, 5, 55, 30).map(([x, y]): [number, number] => [x, y]), p.grass);
  out += `<path fill="${mix(p.skyLow, p.light, 0.25)}" d="M560 ${floorY + 2}C520 ${floorY + 16} 600 ${floorY + 30} 470 ${floorY + 46}C330 ${floorY + 64} 250 ${floorY + 96} 40 ${floorY + 150}L-20 ${floorY + 210}C240 ${floorY + 118} 380 ${floorY + 86} 520 ${floorY + 58}C640 ${floorY + 34} 560 ${floorY + 18} 590 ${floorY + 2}Z"/>`;
  out += `<path fill="${mix(p.grass, p.hollow, 0.5)}" d="M0 ${floorY + 26}L1000 ${floorY + 12}L1000 ${floorY + 22}L0 ${floorY + 40}Z" opacity="0.5"/>`;
  const smoke = mix(p.light, p.haze, 0.45);
  out += `<g fill="${smoke}" opacity="0.8"><ellipse cx="467" cy="${floorY - 22}" rx="6" ry="9"/><ellipse cx="473" cy="${floorY - 44}" rx="9" ry="13"/><ellipse cx="484" cy="${floorY - 72}" rx="13" ry="17"/><ellipse cx="501" cy="${floorY - 104}" rx="18" ry="20"/></g>`;
  out += yurt(392, floorY + 40, 0.95, p, '#C8463C') + yurt(466, floorY + 34, 1.25, p, '#C8463C') + yurt(540, floorY + 44, 0.85, p, '#3F72B8');
  // the flock, as dabs: a pale one over a dark one
  let flock = '', shade = '';
  for (let i = 0; i < 14; i++) {
    const x = 560 + dice(900 + i) * 120, y = floorY + 30 + dice(920 + i) * 30;
    flock += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="4.6" ry="2.800"/>`;
    shade += `<ellipse cx="${f1(x + 1)}" cy="${f1(y + 2.4)}" rx="4.4" ry="1.800"/>`;
  }
  out += `<g fill="${dark}">${shade}</g><g fill="${p.light}">${flock}</g>`;

  // ---- the near crest in shade, and the rider on it
  out += land(near, p.hollow);
  const rx = 520, ry = heightAt(near, rx + 56) + 3;
  out += `<g transform="translate(${rx} ${f1(ry - 108)}) scale(1.12)" fill="${ink}"><path d="${HORSE}"/><path d="${RIDER}"/><circle cx="52.500" cy="18.500" r="4.400"/>`
    + `<path d="M63 0L61.400 50" stroke="${ink}" stroke-width="1.500" fill="none"/><path fill="${p.accent}" d="M63 2L74 6L63 11Z"/></g>`;
  // rim of the hour's light along the crest, on the sun side of each rise
  let rim = '';
  for (let i = 1; i < near.length; i++) {
    const [x0, y0] = near[i - 1], [x1, y1] = near[i];
    if ((y1 - y0) * p.side > 0.4 || dice(1100 + i) < 0.35) continue;
    rim += `M${f1(x0)} ${f1(y0)}L${f1(x1)} ${f1(y1)}L${f1(x1)} ${f1(y1 + 4)}L${f1(x0)} ${f1(y0 + 5)}Z`;
  }
  out += `<path fill="${mix(p.grass, p.light, 0.35)}" d="${rim}"/>`;

  // ---- the foreground: the darkest ground, grass breaking its edge, the hour's one loud note kept small
  out += land(fore, dark);
  let tufts = '', flowers = '';
  for (let i = 0; i < fore.length; i++) {
    const [x, y] = fore[i];
    const h = 10 + dice(1300 + i) * 22, lean = (dice(1400 + i) - 0.5) * 12;
    tufts += `M${f1(x - 5)} ${f1(y + 4)}L${f1(x + lean)} ${f1(y - h)}L${f1(x + 5)} ${f1(y + 4)}Z`;
    if (dice(1500 + i) > 0.9) flowers += `<circle cx="${f1(x + lean * 0.6)}" cy="${f1(y + 16 + dice(1600 + i) * 50)}" r="3.200"/>`;
  }
  out += `<path fill="${dark}" d="${tufts}"/><g fill="${p.accent}">${flowers}</g>`;
  return out + '</svg>';
}
