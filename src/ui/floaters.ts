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
.fl-plate.rare .nm { color: #7fc4ff; }
.fl-plate.elite .nm { color: #ffb44a; }
.fl-plate .bar { height: 5px; border-radius: 3px; background: rgba(10, 8, 12, 0.72); box-shadow: 0 0 0 1px rgba(0,0,0,0.6), 0 0 0 2px rgba(255,255,255,0.14); overflow: hidden; position: relative; }
.fl-plate .lag, .fl-plate .hp { position: absolute; left: 0; top: 0; bottom: 0; width: 100%; transform-origin: 0 50%; }
.fl-plate .lag { background: #f6e9c8; transition: transform 0.45s 0.18s ease-out; }
.fl-plate .hp { background: linear-gradient(#ff6a55, #c8261e); }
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
}

export interface PlateInfo {
  /** Unique per enemy. */
  key: number;
  name: string;
  level: number;
  tier: 'normal' | 'rare' | 'elite' | 'boss';
  frac: number;
  x: number;
  y: number;
  z: number;
}

const _v = new THREE.Vector3();

export class Floaters {
  private layer: HTMLDivElement;
  private nums: Num[] = [];
  private plates: Plate[] = [];
  private w = 1;
  private h = 1;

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
        n = { el, t: 1, dur: 1, x: 0, y: 0, z: 0, dx: 0, rise: 0, pop: 1 };
        this.nums.push(n);
      }
    }
    n.el.className = 'fl-num ' + style;
    n.el.textContent = text;
    n.t = 0;
    n.dur = style === 'crit' || style === 'head' ? 1.05 : style === 'xp' || style === 'loot' ? 1.4 : 0.85;
    n.x = x;
    n.y = y;
    n.z = z;
    n.dx = (Math.random() * 2 - 1) * 26;
    n.rise = style === 'xp' || style === 'loot' ? 70 : 46 + Math.random() * 18;
    n.pop = style === 'crit' || style === 'head' ? 1.9 : style === 'hurt' ? 1.5 : 1.3;
  }

  /** Call every frame with the enemies that should show a plate this frame. */
  setPlates(list: readonly PlateInfo[], cam: THREE.Camera): void {
    for (const p of this.plates) p.used = false;
    for (const info of list) {
      let p = this.plates.find((q) => q.key === info.key);
      if (!p) {
        p = this.plates.find((q) => q.key < 0);
        if (!p) {
          if (this.plates.length >= 14) continue;
          const el = document.createElement('div');
          el.innerHTML = '<span class="nm"></span><div class="bar"><div class="lag"></div><div class="hp"></div></div>';
          this.layer.appendChild(el);
          p = { el, nm: el.querySelector('.nm') as HTMLSpanElement, hp: el.querySelector('.hp') as HTMLDivElement, lag: el.querySelector('.lag') as HTMLDivElement, key: -1, used: false, frac: -1, label: '' };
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
      const label = info.level + '|' + info.name + '|' + info.tier;
      if (label !== p.label) {
        p.label = label;
        p.el.className = 'fl-plate ' + info.tier;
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
        p.el.style.opacity = '1';
        p.el.style.transform = `translate3d(${((_v.x * 0.5 + 0.5) * this.w).toFixed(1)}px, ${((0.5 - _v.y * 0.5) * this.h - 22).toFixed(1)}px, 0)`;
      }
    }
    for (const p of this.plates) {
      if (!p.used && p.key >= 0) {
        p.key = -1;
        p.el.style.opacity = '0';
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
      const sy = (0.5 - _v.y * 0.5) * this.h - n.rise * ease;
      n.el.style.opacity = f > 0.7 ? String(1 - (f - 0.7) / 0.3) : '1';
      n.el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${pop.toFixed(3)})`;
    }
  }
}
