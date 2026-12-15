// Things that float over the world in screen space: damage numbers and the
// name plates above enemies. Pooled DOM nodes moved with transforms only.

import * as THREE from 'three';

export type FloatStyle = 'hit' | 'crit' | 'head' | 'hurt' | 'heal' | 'xp' | 'miss' | 'block' | 'loot';

const CSS = `
.fl-layer { position: absolute; inset: 0; overflow: hidden; pointer-events: none; contain: strict; }
.fl-num { position: absolute; left: 0; top: 0; will-change: transform, opacity; white-space: nowrap;
  font: 700 22px/1 "Avenir Next Condensed", "Arial Narrow", "Roboto Condensed", system-ui, sans-serif; letter-spacing: 0.02em;
  color: #fff; -webkit-text-stroke: 3px rgba(18, 14, 22, 0.85); paint-order: stroke fill; text-shadow: 0 2px 3px rgba(0,0,0,0.45); }
.fl-num.crit { color: #ffd34a; font-size: 32px; font-style: italic; }
.fl-num.head { color: #ff8a3a; font-size: 34px; font-style: italic; }
.fl-num.hurt { color: #ff5a4a; font-size: 26px; }
.fl-num.heal { color: #7af08a; }
.fl-num.xp { color: #c9a6ff; font-size: 17px; }
.fl-num.miss, .fl-num.block { color: #cfd6e0; font-size: 17px; font-style: italic; }
.fl-num.loot { color: #ffe6a0; font-size: 16px; font-weight: 600; }
.fl-plate { position: absolute; left: 0; top: 0; will-change: transform, opacity; width: 96px; margin-left: -48px; text-align: center;
  font: 600 11px/1.1 "Avenir Next", "Segoe UI", system-ui, sans-serif; color: #f4efe6; text-shadow: 0 1px 2px #000, 0 0 3px rgba(0,0,0,0.7); }
.fl-plate .nm { white-space: nowrap; display: block; margin-bottom: 3px; }
.fl-plate .lv { color: #e8c874; margin-right: 4px; font-weight: 700; }
.fl-plate.bare .nm { display: none; }
.fl-tag.bare .nm, .fl-tag.bare .ti { display: none; }
.fl-plate.tone-grey .nm, .fl-plate.tone-grey .lv { color: #a39d93; }
.fl-plate.tone-green .nm, .fl-plate.tone-green .lv { color: #8fd17a; }
.fl-plate.tone-orange .nm, .fl-plate.tone-orange .lv { color: #f0a040; }
.fl-plate.tone-red .nm, .fl-plate.tone-red .lv { color: #f0604a; }
.fl-plate.rare .nm { color: #7fc4ff; }
.fl-plate.elite .nm { color: #ffb44a; }
.fl-plate .bar { height: 5px; border-radius: 3px; background: rgba(10, 8, 12, 0.72); box-shadow: 0 0 0 1px rgba(0,0,0,0.6), 0 0 0 2px rgba(255,255,255,0.14); overflow: hidden; position: relative; }
.fl-plate .lag, .fl-plate .hp { position: absolute; left: 0; top: 0; bottom: 0; width: 100%; transform-origin: 0 50%; }
.fl-plate .lag { background: #f6e9c8; transition: transform 0.45s 0.18s ease-out; }
.fl-plate .hp { background: linear-gradient(#ff6a55, #c8261e); }
.fl-tag { position: absolute; left: 0; top: 0; will-change: transform, opacity; width: 180px; margin-left: -90px; text-align: center; transition: opacity 0.25s;
  font: 600 12px/1.15 "Avenir Next", "Segoe UI", system-ui, sans-serif; color: #f6f0e2; text-shadow: 0 1px 2px #000, 0 0 4px rgba(0,0,0,0.75); }
.fl-tag .nm { display: block; white-space: nowrap; letter-spacing: 0.02em; }
.fl-tag.near .nm { pointer-events: auto; width: max-content; margin: 0 auto; padding: 6px 8px; touch-action: none; }
.fl-tag .ti { display: block; white-space: nowrap; font-size: 10px; font-weight: 500; color: #e3c987; letter-spacing: 0.06em; }
/* ridden past at a canter or faster a plate is its mark alone (V2-FINISH 9, B21: the names and callings of a camp
   ridden through stood across the middle of the screen, one of them on the rider's head) */
.fl-tag .nm, .fl-tag .ti { transition: opacity 0.35s; }
.fl-layer.ride .fl-tag .nm, .fl-layer.ride .fl-tag .ti { opacity: 0; pointer-events: none; }
.fl-tag .mk { display: block; height: 30px; font: 800 30px/30px Georgia, "Times New Roman", serif; color: #ffd24a; -webkit-text-stroke: 4px rgba(40, 22, 4, 0.9); paint-order: stroke fill;
  text-shadow: 0 0 12px rgba(255, 190, 60, 0.75); animation: fl-bob 1.6s ease-in-out infinite; }
.fl-tag .mk.turn { color: #8ef0a0; text-shadow: 0 0 12px rgba(120, 240, 150, 0.7); -webkit-text-stroke-color: rgba(6, 34, 12, 0.9); }
.fl-tag .mk.wait { color: #c9c4b8; text-shadow: none; }
.fl-tag.item .nm { color: #ffe9a8; font-size: 11px; }
@keyframes fl-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
`;

interface Num {
  el: HTMLDivElement;
  t: number;
  dur: number;
  x: number;
  y: number;
  z: number;
  dx: number;
  rise: number;
  pop: number;
  /** Screen pixels this one starts above its spot: words (coins, experience) stack instead of printing over each other. */
  lift: number;
  wordy: boolean;
  /** Running total and its unit, for gains that add up (experience). */
  sum: number;
  unit: string;
  style: string;
}

interface Plate {
  el: HTMLDivElement;
  nm: HTMLSpanElement;
  hp: HTMLDivElement;
  lag: HTMLDivElement;
  key: number;
  used: boolean;
  frac: number;
  label: string;
  /** Name hidden: another plate already says it right here. */
  bare: boolean;
}

export interface PlateInfo {
  /** Unique per enemy. */
  key: number;
  name: string;
  level: number;
  tier: 'normal' | 'rare' | 'elite' | 'boss';
  /** its level against the rider's: the name's colour (order 5.12; progression.ts levelTone) */
  tone?: 'grey' | 'green' | 'even' | 'orange' | 'red';
  frac: number;
  x: number;
  y: number;
  z: number;
}
export interface TagInfo {
  key: string;
  name: string;
  title: string;
  /** '!' quest to give, '?' quest to hand in, '…' quest in progress, '' none. */
  mark: string;
  x: number;
  y: number;
  z: number;
  /** Hide the words beyond this many metres (the mark stays). */
  near: boolean;
  item?: boolean;
}

interface Tag {
  el: HTMLDivElement;
  mk: HTMLSpanElement;
  nm: HTMLSpanElement;
  ti: HTMLSpanElement;
  key: string;
  used: boolean;
  label: string;
  /** Words hidden: another tag stands in the same spot. */
  bare: boolean;
}

const _v = new THREE.Vector3();

export class Floaters {
  private layer: HTMLDivElement;
  private nums: Num[] = [];
  private plates: Plate[] = [];
  private tags: Tag[] = [];
  /** Plates above this screen line (CSS px) are hidden: the HUD's own bars live there. */
  safeTop = 0;
  /** Plates right of this line and above `cornerBottom` are hidden (minimap and menu column). */
  cornerLeft = 1e9;
  cornerBottom = 0;
  riding = false;
  /** He rides at a canter or faster: the plates are their marks alone until he slows. */
  ride(on: boolean): void {
    if (on === this.riding) return;
    this.riding = on;
    this.layer.classList.toggle('ride', on);
  }
  private readonly boxX = new Float32Array(16);
  private readonly boxY = new Float32Array(16);
  private readonly tagX = new Float32Array(16);
  private readonly tagY = new Float32Array(16);
  private w = 1;
  private h = 1;
  /** A person's name over their head, tapped (V2-BUILD 7.16: a gesture). Their tag's key. */
  onTagTap: ((key: string) => void) | null = null;

  constructor(parent: HTMLElement) {
    if (!document.getElementById('fl-css')) {
      const st = document.createElement('style');
      st.id = 'fl-css';
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    this.layer = document.createElement('div');
    this.layer.className = 'fl-layer';
    parent.appendChild(this.layer);
  }

  number(text: string, x: number, y: number, z: number, style: FloatStyle = 'hit'): void {
    let n = this.nums.find((q) => q.t >= q.dur);
    if (!n) {
      if (this.nums.length >= 28) n = this.nums.reduce((a, b) => (a.t / a.dur > b.t / b.dur ? a : b));
      else {
        const el = document.createElement('div');
        this.layer.appendChild(el);
        n = { el, t: 1, dur: 1, x: 0, y: 0, z: 0, dx: 0, rise: 0, pop: 1, lift: 0, wordy: false, sum: 0, unit: '', style: '' };
        this.nums.push(n);
      }
    }
    // words landing together (two foes down at once: coins, coins, experience) take a line each
    const wordy = style === 'xp' || style === 'loot';
    let stack = 0;
    if (wordy) for (const q of this.nums) if (q !== n && q.style === style && q.t < q.dur && q.t < 0.6) stack++;
    n.wordy = wordy;
    n.lift = stack * 22;
    n.style = style;
    n.unit = '';
    n.sum = 0;
    n.el.className = 'fl-num ' + style;
    n.el.textContent = text;
    n.t = 0;
    n.dur = style === 'crit' || style === 'head' ? 1.05 : style === 'xp' || style === 'loot' ? 1.4 : 0.85;
    n.x = x;
    n.y = y;
    n.z = z;
    n.dx = wordy ? 0 : (Math.random() * 2 - 1) * 26;
    n.rise = style === 'xp' || style === 'loot' ? 70 : 46 + Math.random() * 18;
    n.pop = style === 'crit' || style === 'head' ? 1.9 : style === 'hurt' ? 1.5 : 1.3;
  }

  /** A gain that adds up: several within a moment show as one growing figure ("+90 XP"), not a column of them. */
  gain(amount: number, unit: string, x: number, y: number, z: number, style: FloatStyle): void {
    const live = this.nums.find((q) => q.t < q.dur && q.t < 0.8 && q.unit === unit && q.style === style);
    if (live) {
      live.sum += amount;
      live.el.textContent = `+${live.sum} ${unit}`;
      live.t = Math.min(live.t, live.dur * 0.1);
      return;
    }
    this.number(`+${amount} ${unit}`, x, y, z, style);
    const n = this.nums.find((q) => q.t === 0 && q.style === style && q.unit === '');
    if (n) {
      n.unit = unit;
      n.sum = amount;
    }
  }

  /** Call every frame with the enemies that should show a plate this frame. */
  setPlates(list: readonly PlateInfo[], cam: THREE.Camera): void {
    for (const p of this.plates) p.used = false;
    let placed = 0;
    for (const info of list) {
      let p = this.plates.find((q) => q.key === info.key);
      if (!p) {
        p = this.plates.find((q) => q.key < 0);
        if (!p) {
          if (this.plates.length >= 14) continue;
          const el = document.createElement('div');
          el.innerHTML = '<span class="nm"></span><div class="bar"><div class="lag"></div><div class="hp"></div></div>';
          this.layer.appendChild(el);
          p = { el, nm: el.querySelector('.nm') as HTMLSpanElement, hp: el.querySelector('.hp') as HTMLDivElement, lag: el.querySelector('.lag') as HTMLDivElement, key: -1, used: false, frac: -1, label: '', bare: false };
          this.plates.push(p);
        }
        p.key = info.key;
        p.frac = -1;
        p.lag.style.transition = 'none';
        p.lag.style.transform = `scaleX(${info.frac})`;
        void p.lag.offsetWidth;
        p.lag.style.transition = '';
      }
      p.used = true;
      const label = info.level + '|' + info.name + '|' + info.tier + '|' + (info.tone ?? 'even');
      if (label !== p.label) {
        p.label = label;
        p.el.className = 'fl-plate ' + info.tier + ' tone-' + (info.tone ?? 'even') + (p.bare ? ' bare' : '');
        p.nm.innerHTML = `<span class="lv">${info.level}</span>${info.name}`;
      }
      if (info.frac !== p.frac) {
        p.frac = info.frac;
        const s = `scaleX(${Math.max(0, info.frac).toFixed(3)})`;
        p.hp.style.transform = s;
        p.lag.style.transform = s;
      }
      _v.set(info.x, info.y, info.z).project(cam);
      if (_v.z > 1 || _v.z < -1 || Math.abs(_v.x) > 1.1 || Math.abs(_v.y) > 1.1) {
        p.el.style.opacity = '0';
      } else {
        const sx = (_v.x * 0.5 + 0.5) * this.w;
        let sy = (0.5 - _v.y * 0.5) * this.h - 22;
        if (sy < this.safeTop || (sx + 48 > this.cornerLeft && sy < this.cornerBottom)) {
          // under the HUD's own furniture: say nothing rather than write over it
          p.el.style.opacity = '0';
          continue;
        }
        p.el.style.opacity = '1';
        // a pack on top of itself: one name is enough, and the bars stack instead of merging
        let bare = false;
        for (let k = 0; k < placed; k++) {
          const dx = Math.abs(sx - this.boxX[k]);
          const dy = Math.abs(sy - this.boxY[k]);
          if (dx < 98 && dy < 24) bare = true;
          if (dx < 80 && dy < 9) sy = this.boxY[k] - 10;
        }
        if (placed < 16) {
          this.boxX[placed] = sx;
          this.boxY[placed] = sy;
          placed++;
        }
        if (bare !== p.bare) {
          p.bare = bare;
          p.el.classList.toggle('bare', bare);
        }
        p.el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
      }
    }
    for (const p of this.plates) {
      if (!p.used && p.key >= 0) {
        p.key = -1;
        p.el.style.opacity = '0';
      }
    }
  }

  /** Names and quest marks over people and things. Call every frame. */
  setTags(list: readonly TagInfo[], cam: THREE.Camera): void {
    for (const t of this.tags) t.used = false;
    let placed = 0;
    for (const info of list) {
      _v.set(info.x, info.y, info.z).project(cam);
      if (_v.z > 1 || _v.z < -1 || Math.abs(_v.x) > 1.15 || Math.abs(_v.y) > 1.15) continue;
      let t = this.tags.find((q) => q.key === info.key);
      if (!t) {
        t = this.tags.find((q) => q.key === '');
        if (!t) {
          if (this.tags.length >= 16) continue;
          const el = document.createElement('div');
          el.innerHTML = '<span class="mk"></span><span class="nm"></span><span class="ti"></span>';
          this.layer.appendChild(el);
          const tag: Tag = { el, mk: el.children[0] as HTMLSpanElement, nm: el.children[1] as HTMLSpanElement, ti: el.children[2] as HTMLSpanElement, key: '', used: false, label: '', bare: false };
          tag.nm.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (tag.key) this.onTagTap?.(tag.key);
          });
          t = tag;
          this.tags.push(t);
        }
        t.key = info.key;
        t.label = '';
      }
      t.used = true;
      const label = info.name + '|' + info.title + '|' + info.mark + '|' + (info.near ? 1 : 0);
      if (label !== t.label) {
        t.label = label;
        t.el.className = 'fl-tag' + (info.item ? ' item' : '') + (t.bare ? ' bare' : '') + (info.near && !info.item ? ' near' : '');
        t.mk.textContent = info.mark;
        t.mk.className = 'mk' + (info.mark === '?' ? ' turn' : info.mark === '…' ? ' wait' : '');
        t.mk.style.display = info.mark ? '' : 'none';
        t.nm.textContent = info.near ? info.name : '';
        t.ti.textContent = info.near ? info.title : '';
      }
      t.el.style.opacity = '1';
      const sx = (_v.x * 0.5 + 0.5) * this.w;
      const sy = (0.5 - _v.y * 0.5) * this.h;
      // two people in a line of sight: the one listed first keeps the words
      let bare = false;
      if (info.near) {
        for (let k = 0; k < placed; k++) if (Math.abs(sx - this.tagX[k]) < 120 && Math.abs(sy - this.tagY[k]) < 30) bare = true;
        if (!bare && placed < 16) {
          this.tagX[placed] = sx;
          this.tagY[placed] = sy;
          placed++;
        }
      }
      if (bare !== t.bare) {
        t.bare = bare;
        t.el.classList.toggle('bare', bare);
      }
      t.el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translateY(-100%)`;
    }
    for (const t of this.tags) {
      if (!t.used && t.key !== '') {
        t.key = '';
        t.el.style.opacity = '0';
        // a faded name takes no finger: it is not there to tap
        t.el.classList.remove('near');
        t.label = '';
      }
    }
  }

  update(dt: number, cam: THREE.Camera): void {
    this.w = this.layer.clientWidth || window.innerWidth;
    this.h = this.layer.clientHeight || window.innerHeight;
    for (const n of this.nums) {
      if (n.t >= n.dur) continue;
      n.t += dt;
      if (n.t >= n.dur) {
        n.el.style.opacity = '0';
        continue;
      }
      const f = n.t / n.dur;
      _v.set(n.x, n.y, n.z).project(cam);
      if (_v.z > 1 || _v.z < -1) {
        n.el.style.opacity = '0';
        continue;
      }
      // pop big, settle, drift up and fade
      const pop = f < 0.12 ? 1 + (n.pop - 1) * (f / 0.12) : 1 + (n.pop - 1) * Math.exp(-(f - 0.12) * 9);
      const ease = 1 - (1 - f) * (1 - f);
      const sx = (_v.x * 0.5 + 0.5) * this.w + n.dx * ease;
      const sy = (0.5 - _v.y * 0.5) * this.h - n.rise * ease - n.lift;
      n.el.style.opacity = f > 0.7 ? String(1 - (f - 0.7) / 0.3) : '1';
      n.el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${pop.toFixed(3)})`;
    }
  }
}
