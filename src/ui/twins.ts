// The seen twin of every warning sound (V2-PLAN 8, "The sound": many phones
// are muted). A warning is played by one call (src/play/corner-sound.ts warn),
// and that call puts its mark here in the same frame: a small brass-ringed
// disc with the warning's own glyph, held over its source when the source is
// on screen and at the screen's edge toward it when it is not, with a notch
// that points the way. It stays three seconds and follows the source as the
// camera turns. Nothing else is drawn: the screen stays quiet.
//
// The marks are plain DOM over the canvas, so a test reads them as a player
// sees them: `#twins .twin[data-kind]`, shown while its opacity is above 0.

import type * as THREE from 'three';
import { Vector3 } from 'three';

/** The warnings a mark can stand for. */
export type TwinKind = 'wolf' | 'mare' | 'ewe' | 'blow';

const GLYPH: Record<TwinKind, string> = {
  // a wolf's head from the front: two ears up, the muzzle down
  wolf: '<path d="M5 4.5 9.2 9h5.6L19 4.5 18.6 12.4 12 20 5.4 12.4Z" fill="currentColor"/><path d="M9.6 12.2h.01M14.4 12.2h.01" stroke="#1c1712" stroke-width="2.2" stroke-linecap="round"/>',
  // a horse's head in profile, ears pricked
  mare: '<path d="M8 20.5 8.6 12C8.8 8 11 5.2 13.6 4.2L14.4 1.8 15.5 4.4C18.4 6 20.6 9.6 20.3 13.2H17.4L15.2 11.3 13.6 20.5Z" fill="currentColor"/>',
  // a ewe: a round fleece with a dark face
  // a blow coming (order 4.9, a blow from behind heard first): a blade's curved sweep and its point
  blow: '<path d="M4 18.5C7.5 10 13 5.6 20.5 4 17.6 9.6 12.6 14.6 5.6 19.6Z" fill="currentColor"/><path d="M3.2 20.8 6.4 17.6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  ewe: '<path d="M5.5 12.5a3 3 0 0 1 3-4.2 3.4 3.4 0 0 1 6.4-.3 3 3 0 0 1 3.6 4.5 3 3 0 0 1-3 4 3.4 3.4 0 0 1-6.2.2 3 3 0 0 1-3.8-4.2Z" fill="currentColor"/><path d="M17.2 10.4c1.6-.3 3 .6 3.1 2.2.1 1.4-1 2.6-2.6 2.4" fill="#1c1712"/>',
};

const CSS = `
#twins { position: absolute; inset: 0; pointer-events: none; overflow: hidden; z-index: 5; }
#twins .twin { position: absolute; left: 0; top: 0; width: 38px; height: 38px; margin: -19px 0 0 -19px; will-change: transform, opacity; }
#twins .twin .disc { position: absolute; inset: 0; border-radius: 50%; background: rgba(28, 23, 18, 0.78);
  box-shadow: 0 0 0 1.5px #e9c876, 0 0 0 3px rgba(28, 23, 18, 0.55), 0 2px 8px rgba(0, 0, 0, 0.45); display: grid; place-items: center; }
#twins .twin svg { width: 24px; height: 24px; display: block; }
#twins .twin .notch { position: absolute; left: 50%; top: 50%; width: 0; height: 0; margin-left: -6px;
  border-left: 6px solid transparent; border-right: 6px solid transparent; border-bottom: 8px solid #e9c876; transform-origin: 6px 0; }
#twins .twin[data-kind="wolf"] .disc { color: #f0c49a; }
#twins .twin[data-kind="mare"] .disc { color: #f6efe0; }
#twins .twin[data-kind="ewe"] .disc { color: #f6efe0; }
#twins .twin[data-kind="blow"] .disc { color: #f3b38a; }
`;

/** how long a mark stays, and when it begins to fade, s */
const LIFE = 3;
const FADE = 2.4;
/** how far in from the edge a mark at the edge sits, px; how far above its source one on screen sits */
const EDGE = 30;
const LIFT = 34;

interface Mark {
  kind: TwinKind;
  el: HTMLElement;
  notch: HTMLElement;
  x: number;
  y: number;
  z: number;
  t: number;
  /** the frame it was put up (Twins.frame when shown) */
  frame: number;
}

export class Twins {
  readonly root: HTMLElement;
  private marks = new Map<TwinKind, Mark>();
  private v = new Vector3();
  private camera: THREE.Camera | null = null;
  /** counted by update(): the frame a mark was put up is written on it (data-frame), for tests */
  frame = 0;
  /** every mark put up: its kind and frame (the last 64) */
  readonly shown: Array<{ kind: TwinKind; frame: number }> = [];

  constructor(parent: HTMLElement) {
    if (!document.getElementById('twins-css')) {
      const st = document.createElement('style');
      st.id = 'twins-css';
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    this.root = document.createElement('div');
    this.root.id = 'twins';
    parent.appendChild(this.root);
  }

  /**
   * Kinds never put up (`?warn=body`, a review of the beasts' tells: the wolf's badge hidden, so only its body can
   * say what it is about to do; empty in play).
   */
  readonly hidden = new Set<TwinKind>();

  /** Put up the twin of a warning at its source, now: it is on screen in this frame. */
  show(kind: TwinKind, x: number, y: number, z: number): void {
    if (this.hidden.has(kind)) return;
    let m = this.marks.get(kind);
    if (!m) {
      const el = document.createElement('div');
      el.className = 'twin';
      el.dataset.kind = kind;
      el.innerHTML = `<div class="notch"></div><div class="disc"><svg viewBox="0 0 24 24" aria-hidden="true">${GLYPH[kind]}</svg></div>`;
      this.root.appendChild(el);
      m = { kind, el, notch: el.firstElementChild as HTMLElement, x, y, z, t: 0, frame: this.frame };
      this.marks.set(kind, m);
    }
    m.x = x;
    m.y = y;
    m.z = z;
    m.t = 0;
    m.frame = this.frame;
    m.el.dataset.frame = String(this.frame);
    this.shown.push({ kind, frame: this.frame });
    if (this.shown.length > 64) this.shown.shift();
    this.place(m);
  }

  /** Move a mark's source (it follows a running wolf, a ewe away from the flock). */
  follow(kind: TwinKind, x: number, y: number, z: number): void {
    const m = this.marks.get(kind);
    if (!m || m.t >= LIFE) return;
    m.x = x;
    m.y = y;
    m.z = z;
  }

  /** Once a frame, after the camera is placed: age each mark and set it where its source is on this screen. */
  update(dt: number, camera: THREE.Camera): void {
    this.frame++;
    this.camera = camera;
    for (const m of this.marks.values()) {
      m.t += dt;
      this.place(m);
    }
  }

  private place(m: Mark): void {
    const el = m.el;
    if (m.t >= LIFE || !this.camera) {
      el.style.opacity = m.t >= LIFE ? '0' : '1';
      if (m.t >= LIFE) el.style.display = 'none';
      if (this.camera === null && m.t < LIFE) this.atEdge(m, 0);
      return;
    }
    el.style.display = 'block';
    el.style.opacity = String(m.t < FADE ? 1 : Math.max(0, 1 - (m.t - FADE) / (LIFE - FADE)));
    const w = this.root.clientWidth || window.innerWidth;
    const h = this.root.clientHeight || window.innerHeight;
    const cam = this.camera;
    cam.updateMatrixWorld();
    // where the source is to the camera: in front and inside the frame, the mark stands over it
    const c = this.v.set(m.x, m.y, m.z).applyMatrix4(cam.matrixWorldInverse);
    const ahead = Math.atan2(c.x, -c.z);
    if (c.z < -0.5) {
      const p = this.v.set(m.x, m.y, m.z).project(cam);
      const sx = (p.x * 0.5 + 0.5) * w;
      const sy = (-p.y * 0.5 + 0.5) * h - LIFT;
      if (sx > EDGE && sx < w - EDGE && sy > EDGE && sy < h - EDGE) {
        el.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;
        m.notch.style.transform = 'rotate(180deg) translateY(-27px)';
        return;
      }
    }
    this.atEdge(m, ahead);
  }

  /** At the edge toward the source: straight ahead is the top, behind the bottom, as on a map held the way he looks. */
  private atEdge(m: Mark, a: number): void {
    const w = this.root.clientWidth || window.innerWidth;
    const h = this.root.clientHeight || window.innerHeight;
    const rx = w / 2 - EDGE;
    const ry = h / 2 - EDGE;
    const s = Math.sin(a);
    const c = Math.cos(a);
    // the ellipse's point that way, pushed out to the rectangle's edge
    const k = Math.min(rx / Math.max(1e-6, Math.abs(s)), ry / Math.max(1e-6, Math.abs(c)));
    const x = w / 2 + s * k;
    const y = h / 2 - c * k;
    m.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    m.notch.style.transform = `rotate(${((a * 180) / Math.PI).toFixed(1)}deg) translateY(-27px)`;
  }

  /** Every mark on screen now (for tests and tools). */
  visible(): TwinKind[] {
    const out: TwinKind[] = [];
    for (const m of this.marks.values()) if (m.t < LIFE) out.push(m.kind);
    return out;
  }
}
