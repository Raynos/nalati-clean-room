// What the HUD is fed and what it answers to. The game fills a plain state
// object every frame (src/play/game.ts) and hands it to the HUD, which is the
// quiet one in brass (src/ui/screen, order 2.12; V1's own HUD was retired
// with it). The minimap's drawing and the reward line are shared here.

import type { QuestDef } from '../game/contract.ts';
import type { ObjectiveLine } from '../game/logic.ts';

export type Layout = 'portrait' | 'landscape' | 'desktop';

export interface MapMarker {
  x: number;
  z: number;
  kind: 'quest' | 'enemy' | 'horse' | 'poi' | 'npc' | 'herd' | 'pin';
}

export interface HudState {
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  level: number;
  /** 0..1 into the level. */
  xp: number;
  mounted: boolean;
  /** 0..1 */
  steed: number;
  horseName: string;
  firstPerson: boolean;
  /** Bow draw 0..1. */
  draw: number;
  hand: 'melee' | 'ranged' | 'none';
  meleeIcon: string;
  rangedIcon: string;
  canMelee: boolean;
  canRanged: boolean;
  canRide: boolean;
  canEagle: boolean;
  /** What the horse button does right now. */
  horseAction: 'mount' | 'dismount' | 'whistle';
  potions: number;
  boss: { name: string; title: string; frac: number; phase: number; phases: number } | null;
  quest: { kind: string; title: string; lines: ObjectiveLine[]; dist: number } | null;
  /** Bump when `quest` content changed. */
  questRev: number;
  clock: string;
  zone: string;
  /** `btn: 'block'`: the prompt is pressed by the hold (block, Ctrl, LT), not by use (kokpar's shoulder and brace, 5.6) */
  prompt: { icon: string; text: string; btn?: 'block' } | null;
  x: number;
  z: number;
  /** Camera yaw (0 = north, + = left) and body yaw (model). */
  camYaw: number;
  bodyYaw: number;
  markers: MapMarker[];
  /** Hide everything (cutscenes, photo mode). */
  hidden: boolean;
  /** Skills on the three slots: icon, cooldown left / total, usable. */
  skills: Array<{ icon: string; cd: number; max: number; ok: boolean } | null>;
  inCombat: boolean;
  /** The horse's gait under the rider: 0 a stand, 1 a walk, 2 a trot, 3 a canter, 4 a gallop (the gait model's number). */
  gait: number;
  /** Who the fight is with: the nearest enemy that has turned on the rider. */
  target: { name: string; level: number; frac: number; title: string } | null;
  /** He holds the gallop (order 2.5): kept with the thumb relaxed until he is eased. */
  holding: boolean;
  /** Will the horse under the rider gallop: Marat's lent mare will not. */
  gallops: boolean;
  /** Which of the weapon's two moves is on the arc (the badge's tap, order 2.11a): 0 or 1. */
  stance: number;
}

/** What the game asks of a HUD: V1's (this file) and the quiet one (src/ui/screen/quiet.ts) both answer to it. */
export interface HudApi {
  readonly root: HTMLDivElement;
  layout: Layout;
  onMenu: ((which: 'quests' | 'bag' | 'map' | 'pause' | 'sheet') => void) | null;
  mapImage: HTMLCanvasElement | null;
  relayout(): void;
  /** The touch buttons' scale and the left-handed mirror (order 4.7a). */
  setHands?(scale: number, lefty: boolean): void;
  feed(text: string, ic: string, cls?: string): void;
  banner(kind: string, text: string, sub?: string, big?: boolean): void;
  mark(kind: 'hit' | 'crit' | 'head' | 'kill'): void;
  hurt(amountFrac: number, angle: number): void;
  pip(which: 'quests' | 'bag', on: boolean): void;
  /** The weapon wheel (order 4.7): the weapons round a ring, one lit; null puts it away. */
  wheel(list: Array<{ id: string; icon: string; name: string; cur: boolean }> | null, lit: number): void;
  /** a slice of the wheel tapped */
  onWheel: ((i: number) => void) | null;
  /** the pointer come over a slice of the wheel: it is lit, to be taken when the hold ends */
  onWheelAim?: ((i: number) => void) | null;
  /** A line of chat (order 4.7): who said it and what. A desktop keeps the last few by its minimap. */
  say(who: string, text: string): void;
  update(dt: number, s: HudState): void;
}

export const newHudState = (): HudState => ({
  hp: 100, maxHp: 100, stamina: 100, maxStamina: 100, level: 1, xp: 0, mounted: false, steed: 1, horseName: '', firstPerson: false, draw: 0,
  hand: 'melee', meleeIcon: 'sabre', rangedIcon: 'bow', canMelee: true, canRanged: false, canRide: false, canEagle: false, horseAction: 'whistle', potions: 0,
  boss: null, quest: null, questRev: 0, clock: '', zone: '', prompt: null, x: 0, z: 0, camYaw: 0, bodyYaw: 0, markers: [], hidden: false,
  skills: [null, null, null], inCombat: false, gait: 0, target: null, holding: false, gallops: true, stance: 0,
});


/** The minimap: the painted map under the rider, the markers, where the camera looks, the rider's arrow. `range` is metres from centre to edge. */
export function drawMiniMap(ctx: CanvasRenderingContext2D, W: number, range: number, s: HudState, img: HTMLCanvasElement | null): void {
  const k = W / (range * 2);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#26352c';
  ctx.fillRect(0, 0, W, W);
  if (img) {
    const px = img.width / 500;
    const sx = (s.x + 250 - range) * px;
    const sy = (s.z + 250 - range) * px;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(img, sx, sy, range * 2 * px, range * 2 * px, 0, 0, W, W);
    // past the painted map's edge the land runs on in the colours of its last row, under a thin veil (the game begins
    // 14 m from the zone's south edge, and the lower third of the first minimap a player sees was a flat dark slab)
    const x0 = Math.ceil((range - 250 - s.x) * k), x1 = Math.floor((range + 250 - s.x) * k);
    const y0 = Math.ceil((range - 250 - s.z) * k), y1 = Math.floor((range + 250 - s.z) * k);
    if (x0 > 0 || y0 > 0 || x1 < W || y1 < W) {
      const cv = ctx.canvas;
      if (y0 > 0 && y0 < W) ctx.drawImage(cv, 0, y0 + 1, W, 1, 0, 0, W, y0 + 1);
      if (y1 < W && y1 > 0) ctx.drawImage(cv, 0, y1 - 2, W, 1, 0, y1 - 1, W, W - y1 + 1);
      if (x0 > 0 && x0 < W) ctx.drawImage(cv, x0 + 1, 0, 1, W, 0, 0, x0 + 1, W);
      if (x1 < W && x1 > 0) ctx.drawImage(cv, x1 - 2, 0, 1, W, x1 - 1, 0, W - x1 + 1, W);
      ctx.fillStyle = 'rgba(19, 25, 53, 0.3)';
      if (y0 > 0) ctx.fillRect(0, 0, W, Math.min(W, y0));
      if (y1 < W) ctx.fillRect(0, Math.max(0, y1), W, W - Math.max(0, y1));
      const ya = Math.max(0, y0), yb = Math.min(W, y1);
      if (x0 > 0) ctx.fillRect(0, ya, Math.min(W, x0), yb - ya);
      if (x1 < W) ctx.fillRect(Math.max(0, x1), ya, W - Math.max(0, x1), yb - ya);
    }
  }
  const u = W / 88;
  const at = (x: number, z: number): [number, number, boolean] => {
    let dx = (x - s.x) * k;
    let dy = (z - s.z) * k;
    const d = Math.hypot(dx, dy);
    const lim = W * 0.5 - 7 * u;
    const out = d > lim;
    if (out) {
      dx *= lim / d;
      dy *= lim / d;
    }
    return [W * 0.5 + dx, W * 0.5 + dy, out];
  };
  for (const m of s.markers) {
    const [x, y, out] = at(m.x, m.z);
    // a shape beside every colour (order 4.7a): an enemy is a red triangle, a person a round dot, the herd a square,
    // the horse a ringed dot, the way a diamond
    if (m.kind === 'enemy') {
      if (out) continue;
      ctx.fillStyle = '#ff4a38';
      ctx.strokeStyle = 'rgba(30,0,0,0.8)';
      ctx.lineWidth = u;
      ctx.beginPath();
      ctx.moveTo(x, y - 3.4 * u);
      ctx.lineTo(x + 3.1 * u, y + 2.4 * u);
      ctx.lineTo(x - 3.1 * u, y + 2.4 * u);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (m.kind === 'quest') {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#ffd766';
      ctx.strokeStyle = '#3a2408';
      ctx.lineWidth = 1.3 * u;
      const r = (out ? 3.2 : 4.2) * u;
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.strokeRect(-r, -r, r * 2, r * 2);
      ctx.restore();
    } else if (m.kind === 'pin') {
      // the map's pin: a brass diamond on a dark stem, kept on the rim when it is past the edge
      ctx.save();
      ctx.translate(x, y);
      ctx.strokeStyle = 'rgba(19, 25, 53, 0.95)';
      ctx.lineWidth = 3 * u;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -6 * u); ctx.stroke();
      ctx.strokeStyle = '#e6c780';
      ctx.lineWidth = 1.2 * u;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -6 * u); ctx.stroke();
      ctx.translate(0, -9 * u);
      ctx.rotate(Math.PI / 4);
      const r = (out ? 2.6 : 3.4) * u;
      ctx.fillStyle = '#e6c780';
      ctx.strokeStyle = 'rgba(19, 25, 53, 0.95)';
      ctx.lineWidth = 1.2 * u;
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.strokeRect(-r, -r, r * 2, r * 2);
      ctx.restore();
    } else if (m.kind === 'horse') {
      ctx.fillStyle = '#7fd4ff';
      ctx.strokeStyle = '#06283a';
      ctx.lineWidth = u;
      ctx.beginPath();
      ctx.arc(x, y, (out ? 2.4 : 3.2) * u, 0, 6.283);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#06283a';
      ctx.beginPath();
      ctx.arc(x, y, 1.1 * u, 0, 6.283);
      ctx.fill();
    } else if (!out && m.kind === 'herd') {
      ctx.fillStyle = '#e8d2a0';
      ctx.strokeStyle = 'rgba(20,14,8,0.85)';
      ctx.lineWidth = u;
      ctx.fillRect(x - 2.2 * u, y - 2.2 * u, 4.4 * u, 4.4 * u);
      ctx.strokeRect(x - 2.2 * u, y - 2.2 * u, 4.4 * u, 4.4 * u);
    } else if (!out) {
      ctx.fillStyle = m.kind === 'npc' ? '#8af09a' : m.kind === 'herd' ? '#e8d2a0' : '#fff6e0';
      ctx.strokeStyle = 'rgba(20,14,8,0.85)';
      ctx.lineWidth = u;
      ctx.beginPath();
      ctx.arc(x, y, (m.kind === 'poi' ? 2.2 : 2.6) * u, 0, 6.283);
      ctx.fill();
      ctx.stroke();
    }
  }
  // where the camera looks, then the rider's arrow
  const c = W * 0.5;
  ctx.save();
  ctx.translate(c, c);
  ctx.rotate(-s.camYaw);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 30 * u);
  g.addColorStop(0, 'rgba(255,250,225,0.42)');
  g.addColorStop(1, 'rgba(255,250,225,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, 30 * u, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.translate(c, c);
  ctx.rotate(Math.PI - s.bodyYaw);
  ctx.fillStyle = '#fffaf0';
  ctx.strokeStyle = '#201408';
  ctx.lineWidth = 1.2 * u;
  ctx.beginPath();
  ctx.moveTo(0, -6.5 * u);
  ctx.lineTo(4.6 * u, 5 * u);
  ctx.lineTo(0, 2.4 * u);
  ctx.lineTo(-4.6 * u, 5 * u);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}


function kindName(q: QuestDef): string {
  return q.kind === 'main' ? 'Main Quest' : q.kind === 'bounty' ? 'Bounty' : q.kind === 'happening' ? 'Happening' : 'New Quest';
}

/** What a quest pays: `xp` what it paid (a call pays side work's share, as the job card shows), else its full reward. */
export function rewardLine(q: QuestDef, xp = q.reward.xp): string {
  const r = q.reward;
  const parts: string[] = [];
  if (xp) parts.push(`${xp} experience`);
  if (r.tenge) parts.push(`${r.tenge} tenge`);
  return parts.join(' · ');
}
