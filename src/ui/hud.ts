// The heads-up display. One DOM tree, three layouts (portrait phone,
// landscape phone, desktop), fed a plain state object every frame. Nothing
// here touches three.js; values are written to the DOM only when they change.

import type { Btn, Input } from '../core/input.ts';
import type { Bus, QuestDef } from '../game/contract.ts';
import type { ObjectiveLine } from '../game/logic.ts';
import { HUD_CSS } from './style.ts';
import { icon } from './icons.ts';

export type Layout = 'portrait' | 'landscape' | 'desktop';

export interface MapMarker {
  x: number;
  z: number;
  kind: 'quest' | 'enemy' | 'horse' | 'poi' | 'npc' | 'herd';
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
  prompt: { icon: string; text: string } | null;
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
}

/** What the game asks of a HUD: V1's (this file) and the quiet one (src/ui/screen/quiet.ts) both answer to it. */
export interface HudApi {
  readonly root: HTMLDivElement;
  layout: Layout;
  onMenu: ((which: 'quests' | 'bag' | 'map' | 'pause') => void) | null;
  mapImage: HTMLCanvasElement | null;
  relayout(): void;
  feed(text: string, ic: string, cls?: string): void;
  banner(kind: string, text: string, sub?: string, big?: boolean): void;
  mark(kind: 'hit' | 'crit' | 'head' | 'kill'): void;
  hurt(amountFrac: number, angle: number): void;
  pip(which: 'quests' | 'bag', on: boolean): void;
  update(dt: number, s: HudState): void;
}

export const newHudState = (): HudState => ({
  hp: 100, maxHp: 100, stamina: 100, maxStamina: 100, level: 1, xp: 0, mounted: false, steed: 1, horseName: '', firstPerson: false, draw: 0,
  hand: 'melee', meleeIcon: 'sabre', rangedIcon: 'bow', canMelee: true, canRanged: false, canRide: false, canEagle: false, horseAction: 'whistle', potions: 0,
  boss: null, quest: null, questRev: 0, clock: '', zone: '', prompt: null, x: 0, z: 0, camYaw: 0, bodyYaw: 0, markers: [], hidden: false,
  skills: [null, null, null], inCombat: false, gait: 0, target: null, holding: false, gallops: true,
});

/** right, bottom, size (CSS px) for each pad button, per phone layout. */
type PadSpot = [number, number, number];
const PAD: Record<'portrait' | 'landscape', Record<string, PadSpot>> = {
  portrait: {
    main: [14, 46, 82], dodge: [122, 46, 56], skill1: [100, 121, 52], jump: [30, 155, 56],
    potion: [192, 96, 48], skill3: [171, 150, 48], skill2: [132, 193, 48], swap: [58, 226, 50],
    horse: [12, 292, 48], eagle: [12, 348, 44], aim: [76, 292, 48], burst: [190, 40, 48],
  },
  landscape: {
    main: [18, 24, 82], dodge: [126, 22, 56], skill1: [104, 98, 52], jump: [34, 132, 56],
    potion: [196, 70, 46], skill3: [175, 126, 46], skill2: [136, 170, 46], swap: [62, 204, 48],
    horse: [16, 268, 46], eagle: [128, 236, 44], aim: [190, 190, 46], burst: [194, 16, 46],
  },
};
/** left, bottom, size for the buttons under the left thumb. */
const PADL: Record<'portrait' | 'landscape', Record<string, PadSpot>> = {
  portrait: { fire2: [18, 268, 58], crouch: [20, 208, 44] },
  landscape: { fire2: [26, 214, 56], crouch: [112, 232, 44] },
};

interface PadBtn {
  el: HTMLDivElement;
  ic: HTMLElement;
  cd: HTMLElement;
  n: HTMLElement;
  icon: string;
  btns: Btn[];
}

const set = (el: HTMLElement, key: string, v: string): void => {
  if (el.dataset[key] !== v) el.dataset[key] = v;
};

export class Hud implements HudApi {
  readonly root: HTMLDivElement;
  layout: Layout = 'portrait';
  /** Menu buttons: 'quests' | 'bag' | 'map' | 'pause'. */
  onMenu: ((which: 'quests' | 'bag' | 'map' | 'pause') => void) | null = null;
  /** Map image (set once painted). */
  mapImage: HTMLCanvasElement | null = null;

  private input: Input;
  private el: Record<string, HTMLElement> = {};
  private pad: Record<string, PadBtn> = {};
  private slots: Record<string, PadBtn> = {};
  private last: Record<string, string | number | boolean> = {};
  private mapCtx: CanvasRenderingContext2D;
  private mapCv: HTMLCanvasElement;
  private mapT = 0;
  private banners: Array<{ kind: string; text: string; sub: string; big: boolean }> = [];
  private bannerT = 0;
  private hurtA = 0;
  private dirA = 0;
  private dirAngle = 0;
  private questRev = -1;
  private horseBtn: Btn = 'whistle';
  private feedN = 0;

  constructor(parent: HTMLElement, input: Input, bus: Bus) {
    this.input = input;
    if (!document.getElementById('hud-css')) {
      const st = document.createElement('style');
      st.id = 'hud-css';
      st.textContent = HUD_CSS;
      document.head.appendChild(st);
    }
    const root = document.createElement('div');
    root.className = 'hud';
    root.innerHTML = `
      <div class="h-hurt" data-k="hurt"></div>
      <div class="h-dir" data-k="dir"><i></i></div>
      <div class="h-frame">
        <div class="h-lvl"><span data-k="lvl">1</span></div>
        <div class="h-bars">
          <div class="h-who"><div class="nm" data-k="who">Rider of Aq Bulaq</div><div class="sub" data-k="whosub"></div></div>
          <div class="bar hp" data-k="hp"><i class="lag"></i><i class="fill"></i><b></b></div>
          <div class="bar stam" data-k="st"><i class="fill"></i></div>
          <div class="bar steed" data-k="sd"><i class="fill"></i></div>
          <div class="h-buffs" data-k="buffs"></div>
        </div>
      </div>
      <div class="h-zone sh" data-k="zone"></div>
      <div class="h-map" data-k="map"><span class="north">N</span><canvas></canvas><span class="h-clock" data-k="clock"></span></div>
      <div class="h-quest sh" data-k="quest"></div>
      <div class="h-menu" data-k="menu">
        <button data-m="quests">${icon('scroll')}<kbd>J</kbd><i class="pip"></i></button>
        <button data-m="bag">${icon('bag')}<kbd>I</kbd><i class="pip"></i></button>
        <button data-m="map">${icon('map')}<kbd>M</kbd></button>
        <button data-m="pause">${icon('gear')}<kbd>Esc</kbd></button>
      </div>
      <div class="h-boss sh" data-k="boss"><div class="b-name"></div><div class="b-title"></div><div class="bar"><i class="lag"></i><i class="fill"></i></div><div class="pips"></div></div>
      <div class="h-cross" data-k="cross">
        <svg class="ring" viewBox="0 0 44 44"><circle class="bg" cx="22" cy="22" r="19"/><circle class="fg" cx="22" cy="22" r="19" stroke-dasharray="119.4" stroke-dashoffset="119.4"/></svg>
        <i class="tick h" data-t="l"></i><i class="tick h" data-t="r"></i><i class="tick v" data-t="u"></i><i class="tick v" data-t="d"></i><i class="dot"></i>
      </div>
      <div class="h-mark" data-k="mark"><i></i><i></i><i></i><i></i></div>
      <div class="h-prompt" data-k="prompt"><span class="key"></span><span class="txt"></span></div>
      <div class="h-feed" data-k="feed"></div>
      <div class="h-banner" data-k="banner"><div class="kind"></div><div class="text"></div><div class="rule"></div><div class="sub"></div></div>
      <div class="h-stick" data-k="stick"><i></i></div>
      <div class="h-padl" data-k="padl"></div>
      <div class="h-pad" data-k="pad"></div>
      <div class="h-bar" data-k="bar">
        <div class="vitals">
          <div class="bar steed" data-k="sd2"><i class="fill"></i></div>
          <div class="bar hp" data-k="hp2"><i class="lag"></i><i class="fill"></i><b></b></div>
          <div class="bar stam" data-k="st2"><i class="fill"></i></div>
        </div>
        <div class="slots" data-k="slots"></div>
      </div>
      <div class="h-xp" data-k="xp"><i></i></div>`;
    parent.appendChild(root);
    this.root = root;
    root.querySelectorAll<HTMLElement>('[data-k]').forEach((e) => {
      this.el[e.dataset.k as string] = e;
    });
    this.mapCv = root.querySelector('.h-map canvas') as HTMLCanvasElement;
    this.mapCtx = this.mapCv.getContext('2d') as CanvasRenderingContext2D;

    // ---- menu buttons
    root.querySelectorAll<HTMLButtonElement>('.h-menu button').forEach((b) => {
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.input.onGesture?.();
        this.onMenu?.(b.dataset.m as 'quests');
      });
    });
    this.el.map.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.input.onGesture?.();
      this.onMenu?.('map');
    });
    this.el.prompt.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.input.onGesture?.();
      this.input.press('interact');
      setTimeout(() => this.input.release('interact'), 60);
    });

    // ---- touch pad
    const mk = (host: HTMLElement, id: string, ic: string, btns: Btn[], cls = ''): PadBtn => {
      const el = document.createElement('div');
      el.className = 'pb ' + cls;
      el.innerHTML = `${icon(ic)}<i class="cd"></i><span class="n" style="display:none"></span>`;
      host.appendChild(el);
      const b: PadBtn = { el, ic: el.querySelector('.ic') as HTMLElement, cd: el.querySelector('.cd') as HTMLElement, n: el.querySelector('.n') as HTMLElement, icon: ic, btns };
      this.bind(el, () => (id === 'horse' ? [this.horseBtn] : b.btns));
      this.pad[id] = b;
      return b;
    };
    const padR = this.el.pad;
    mk(padR, 'main', 'sabre', ['attack', 'fire'], 'main');
    // the dodge on foot; in the saddle the same place is the ease (order 2.5). The body takes the one that is his now
    mk(padR, 'dodge', 'dodge', ['dodge', 'ease']);
    // in the saddle only: the burst
    mk(padR, 'burst', 'sprint', ['burst']);
    mk(padR, 'jump', 'jump', ['jump']);
    mk(padR, 'skill1', 'star', ['skill1']);
    mk(padR, 'skill2', 'star', ['skill2']);
    mk(padR, 'skill3', 'star', ['skill3']);
    mk(padR, 'potion', 'flask', ['potion']);
    mk(padR, 'swap', 'bow', ['swap']);
    mk(padR, 'horse', 'horse', ['whistle']);
    mk(padR, 'eagle', 'eagle', ['eagle']);
    // one button under the thumb: steadies the aim with a bow up, raises a guard with a blade out
    mk(padR, 'aim', 'aim', ['aim', 'block']);
    mk(this.el.padl, 'fire2', 'bow', ['fire'], 'main');
    mk(this.el.padl, 'crouch', 'crouch', ['crouch']);

    // ---- desktop action bar
    const slot = (id: string, key: string, ic: string, gap = false): void => {
      const el = document.createElement('div');
      el.className = 'slot' + (gap ? ' gap' : '');
      el.innerHTML = `${icon(ic)}<i class="cd"></i><kbd>${key}</kbd><span class="n"></span>`;
      this.el.slots.appendChild(el);
      this.slots[id] = { el, ic: el.querySelector('.ic') as HTMLElement, cd: el.querySelector('.cd') as HTMLElement, n: el.querySelector('.n') as HTMLElement, icon: ic, btns: [] };
    };
    slot('main', 'LMB', 'sabre');
    slot('alt', 'RMB', 'shield');
    slot('skill1', '1', 'star', true);
    slot('skill2', '2', 'star');
    slot('skill3', '3', 'star');
    slot('potion', 'H', 'flask', true);
    slot('swap', 'Q', 'bow');
    slot('horse', 'R', 'horse');
    slot('eagle', 'F', 'eagle');

    // ---- things the rules announce
    bus.on('item:gain', (e) => this.feed(`${e.count > 1 ? e.count + ' × ' : ''}${e.item.name}`, e.item.icon, e.item.rarity));
    bus.on('tenge:change', (e) => {
      if (e.amount > 0) this.feed(`${e.amount} tenge`, 'coin', 'coin');
    });
    bus.on('xp:gain', (e) => this.feed(`${e.amount} experience`, 'star', 'xp'));
    bus.on('quest:started', (e) => this.banner(kindName(e.quest) , e.quest.title, e.quest.summary));
    bus.on('quest:step', (e) => this.banner('Quest Updated', e.quest.title, e.quest.steps[e.step]?.text ?? ''));
    bus.on('quest:done', (e) => this.banner(e.quest.kind === 'bounty' ? 'Bounty Claimed' : 'Quest Complete', e.quest.title, rewardLine(e.quest), true));
    bus.on('level:up', (e) => this.banner('The steppe remembers you', `Level ${e.level}`, `Health ${e.stats.maxHp} · Stamina ${e.stats.maxStamina}`, true));
    bus.on('toast', (e) => this.feed(e.text, e.tone === 'warn' ? 'skull' : e.tone === 'lore' ? 'scroll' : 'dot', e.tone === 'good' ? 'fine' : e.tone === 'warn' ? 'legendary' : ''));

    window.addEventListener('resize', () => this.relayout());
    window.addEventListener('orientationchange', () => setTimeout(() => this.relayout(), 150));
    this.relayout();
  }

  /** A button that presses game inputs and lets the same thumb keep aiming. */
  private bind(el: HTMLElement, btns: () => Btn[]): void {
    let id = -1;
    let lx = 0;
    let ly = 0;
    let lt = 0;
    let held: Btn[] = [];
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (id >= 0) return;
      id = e.pointerId;
      lx = e.clientX;
      ly = e.clientY;
      lt = e.timeStamp;
      // (capture can be refused when the finger has already lifted: the button must still take the press)
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        /* not captured: moves still arrive while the finger stays on the button */
      }
      el.classList.add('on');
      this.input.touch = e.pointerType !== 'mouse';
      this.input.onGesture?.();
      held = btns();
      for (const b of held) this.input.press(b);
    });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id) return;
      this.input.drag(e.clientX - lx, e.clientY - ly, e.timeStamp - lt);
      lx = e.clientX;
      ly = e.clientY;
      lt = e.timeStamp;
    });
    const up = (e: PointerEvent): void => {
      if (e.pointerId !== id) return;
      id = -1;
      el.classList.remove('on');
      for (const b of held) this.input.release(b);
      held = [];
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  relayout(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    const phone = Math.min(w, h) < 560 || coarse;
    this.layout = phone ? (w > h ? 'landscape' : 'portrait') : 'desktop';
    set(this.root, 'layout', this.layout);
    set(this.root, 'touch', phone ? '1' : '0');
    if (this.layout !== 'desktop') {
      const spots = PAD[this.layout];
      const safe = this.layout === 'landscape' ? 'var(--sr)' : '0px';
      for (const id in spots) {
        const [r, b, s] = spots[id];
        const st = this.pad[id].el.style;
        st.right = `calc(${safe} + ${r}px)`;
        st.bottom = `calc(var(--sb) + ${b}px)`;
        st.width = st.height = s + 'px';
        st.fontSize = s + 'px';
      }
      const left = PADL[this.layout];
      for (const id in left) {
        const [l, b, s] = left[id];
        const st = this.pad[id].el.style;
        st.left = `calc(var(--sl) + ${l}px)`;
        st.bottom = `calc(var(--sb) + ${b}px)`;
        st.width = st.height = s + 'px';
        st.fontSize = s + 'px';
      }
    }
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const size = this.layout === 'desktop' ? 196 : 88;
    this.mapCv.width = this.mapCv.height = Math.round(size * dpr);
    this.last = {};
  }

  // ---------------------------------------------------------------- one-off events

  feed(text: string, ic: string, cls = ''): void {
    const host = this.el.feed;
    const d = document.createElement('div');
    d.className = cls;
    d.innerHTML = icon(ic) + `<span></span>`;
    (d.lastChild as HTMLElement).textContent = text;
    host.appendChild(d);
    this.feedN++;
    while (host.childElementCount > 5) host.firstElementChild?.remove();
    setTimeout(() => d.remove(), 4300);
  }

  banner(kind: string, text: string, sub = '', big = false): void {
    if (this.banners.length > 4) this.banners.shift();
    this.banners.push({ kind, text, sub, big });
  }

  /** Flash a hit marker on the crosshair. */
  mark(kind: 'hit' | 'crit' | 'head' | 'kill'): void {
    const m = this.el.mark;
    m.className = 'h-mark ' + kind;
    void m.offsetWidth;
    m.classList.add('go');
  }

  /** The player was hurt from `angle` radians clockwise of where the camera looks. */
  hurt(amountFrac: number, angle: number): void {
    this.hurtA = Math.min(1, this.hurtA + 0.35 + amountFrac * 2.5);
    this.dirA = 1;
    this.dirAngle = angle;
  }

  /** Mark a menu button as having something new. */
  pip(which: 'quests' | 'bag', on: boolean): void {
    this.root.querySelector(`.h-menu button[data-m="${which}"]`)?.classList.toggle('new', on);
  }

  // ---------------------------------------------------------------- per frame

  private put(key: string, v: string | number | boolean): boolean {
    if (this.last[key] === v) return false;
    this.last[key] = v;
    return true;
  }

  private barTo(el: HTMLElement, key: string, frac: number, label?: string): void {
    const f = Math.max(0, Math.min(1, frac));
    const q = Math.round(f * 500) / 500;
    if (this.put(key, q)) {
      const s = `scaleX(${q})`;
      (el.querySelector('.fill') as HTMLElement).style.transform = s;
      const lag = el.querySelector('.lag') as HTMLElement | null;
      if (lag) lag.style.transform = s;
    }
    if (label !== undefined && this.put(key + 'L', label)) (el.querySelector('b') as HTMLElement).textContent = label;
  }

  private padIcon(b: PadBtn, ic: string): void {
    if (b.icon === ic) return;
    b.icon = ic;
    const tmp = document.createElement('div');
    tmp.innerHTML = icon(ic);
    b.ic.replaceWith(tmp.firstElementChild as HTMLElement);
    b.ic = b.el.querySelector('.ic') as HTMLElement;
  }

  private show(b: PadBtn, on: boolean): void {
    b.el.classList.toggle('off', !on);
  }

  update(dt: number, s: HudState): void {
    const root = this.root;
    root.classList.toggle('hide', s.hidden);
    set(root, 'view', s.firstPerson ? 'fp' : 'tp');
    set(root, 'mounted', s.mounted ? '1' : '0');
    const desktop = this.layout === 'desktop';

    // ---- vitals
    const hpL = `${Math.ceil(s.hp)} / ${Math.round(s.maxHp)}`;
    this.barTo(this.el.hp, 'hp', s.hp / s.maxHp, desktop ? undefined : '');
    this.barTo(this.el.hp2, 'hp2', s.hp / s.maxHp, hpL);
    this.barTo(this.el.st, 'st', s.stamina / s.maxStamina);
    this.barTo(this.el.st2, 'st2', s.stamina / s.maxStamina);
    this.barTo(this.el.sd, 'sd', s.steed);
    this.barTo(this.el.sd2, 'sd2', s.steed);
    const low = s.hp < s.maxHp * 0.3;
    if (this.put('low', low)) {
      this.el.hp.classList.toggle('low', low);
      this.el.hp2.classList.toggle('low', low);
    }
    if (this.put('lvl', s.level)) {
      this.el.lvl.textContent = String(s.level);
      this.el.whosub.textContent = s.horseName ? `Level ${s.level} · Rider of ${s.horseName}` : `Level ${s.level}`;
    }
    if (this.put('horse', s.horseName)) this.el.whosub.textContent = s.horseName ? `Level ${s.level} · Rider of ${s.horseName}` : `Level ${s.level}`;
    if (this.put('xp', Math.round(s.xp * 400))) (this.el.xp.firstElementChild as HTMLElement).style.transform = `scaleX(${s.xp})`;
    if (this.put('clock', s.clock)) this.el.clock.textContent = s.clock;
    if (this.put('zone', s.zone)) this.el.zone.textContent = s.zone;

    // ---- quest tracker
    if (this.questRev !== s.questRev) {
      this.questRev = s.questRev;
      const q = s.quest;
      if (!q) this.el.quest.innerHTML = '';
      else {
        const lines = q.lines.map((l) => `<div class="q-line${l.done ? ' done' : ''}"><span>${esc(l.text)}${l.need > 1 ? `<em>${l.have}/${l.need}</em>` : ''}</span></div>`).join('');
        this.el.quest.innerHTML = `<div class="q-kind">${esc(q.kind)}</div><div class="q-title">${esc(q.title)}</div>${lines}<div class="q-dist"></div>`;
      }
      this.last.qd = -1;
    }
    if (s.quest) {
      const m = s.quest.dist < 0 ? -1 : Math.round(s.quest.dist / 5) * 5;
      if (this.put('qd', m)) {
        const e = this.el.quest.querySelector('.q-dist') as HTMLElement | null;
        if (e) e.textContent = m < 0 ? '' : m < 10 ? 'Here' : `${m} m`;
      }
    }

    // ---- boss
    const b = s.boss;
    if (this.put('bossOn', !!b)) {
      this.el.boss.classList.toggle('on', !!b);
      // banners step down out of the boss bar's way
      this.root.toggleAttribute('data-boss', !!b);
    }
    if (b) {
      if (this.put('bossN', b.name + b.title + b.phases)) {
        (this.el.boss.querySelector('.b-name') as HTMLElement).textContent = b.name;
        (this.el.boss.querySelector('.b-title') as HTMLElement).textContent = b.title;
        (this.el.boss.querySelector('.pips') as HTMLElement).innerHTML = b.phases > 1 ? '<i></i>'.repeat(b.phases) : '';
      }
      this.barTo(this.el.boss.querySelector('.bar') as HTMLElement, 'bossHp', b.frac);
      if (this.put('bossP', b.phase)) this.el.boss.querySelectorAll('.pips i').forEach((e, i) => e.classList.toggle('on', i < b.phase));
    }

    // ---- crosshair: the ticks close as the string comes back
    if (s.firstPerson) {
      const d = s.draw;
      const gap = 16 - d * 10;
      if (this.put('gap', Math.round(gap * 2))) {
        const t = this.el.cross.querySelectorAll<HTMLElement>('.tick');
        t[0].style.transform = `translate(${-gap - 9}px, 0)`;
        t[1].style.transform = `translate(${gap}px, 0)`;
        t[2].style.transform = `translate(0, ${-gap - 9}px)`;
        t[3].style.transform = `translate(0, ${gap}px)`;
        (this.el.cross.querySelector('.fg') as SVGElement).style.strokeDashoffset = String(119.4 * (1 - d));
      }
      if (this.put('full', d > 0.97)) this.el.cross.classList.toggle('full', d > 0.97);
    }

    // ---- prompt
    const p = s.prompt;
    if (this.put('prompt', p ? p.icon + p.text : '')) {
      this.el.prompt.classList.toggle('on', !!p);
      if (p) {
        (this.el.prompt.querySelector('.key') as HTMLElement).innerHTML = desktop ? 'E' : icon(p.icon);
        (this.el.prompt.querySelector('.txt') as HTMLElement).textContent = p.text;
      }
    }

    // ---- pad and bar: icons follow what is in hand
    const fp = s.firstPerson;
    const mainIc = fp || s.hand === 'ranged' ? s.rangedIcon : s.meleeIcon;
    const swapIc = s.hand === 'ranged' ? s.meleeIcon : s.rangedIcon;
    const horseIc = s.horseAction === 'whistle' ? 'whistle' : 'horse';
    // always the whistle: beside the horse or in the saddle the game turns it into mount / dismount after prompts
    // and offers have had their say. Sent as 'interact' it went to whoever stood nearest instead (Old Bakyt talked
    // for three minutes and the rider never mounted; getting down by the race steward started the race)
    this.horseBtn = 'whistle';
    if (!desktop) {
      const P = this.pad;
      this.padIcon(P.main, mainIc);
      this.padIcon(P.swap, swapIc);
      this.padIcon(P.fire2, s.rangedIcon);
      this.padIcon(P.horse, horseIc);
      this.show(P.swap, s.canRanged && s.canMelee);
      this.show(P.horse, s.canRide);
      this.show(P.eagle, s.canEagle);
      this.padIcon(P.aim, fp ? 'aim' : 'shield');
      this.show(P.aim, true);
      this.show(P.fire2, fp);
      this.show(P.crouch, !s.mounted && !fp);
      this.padIcon(P.dodge, s.mounted ? 'ease' : 'dodge');
      this.show(P.dodge, true);
      this.show(P.burst, s.mounted);
      P.burst.el.classList.toggle('dim', !s.gallops);
      this.show(P.potion, s.potions > 0);
      if (this.put('pot', s.potions)) {
        P.potion.n.style.display = '';
        P.potion.n.textContent = String(s.potions);
      }
      for (let i = 0; i < 3; i++) {
        const sk = s.skills[i];
        const pb = P['skill' + (i + 1)];
        this.show(pb, !!sk);
        if (sk) {
          this.padIcon(pb, sk.icon);
          const deg = sk.max > 0 ? Math.round((sk.cd / sk.max) * 360) : 0;
          if (this.put('cd' + i, deg)) pb.cd.style.setProperty('--cd', deg + 'deg');
          pb.el.classList.toggle('dim', !sk.ok && deg === 0);
        }
      }
      // the stick under the left thumb
      const st = this.input.stick;
      const e = this.el.stick;
      const rest = this.layout === 'portrait' ? [96, window.innerHeight - 170] : [128, window.innerHeight - 112];
      const ox = st.active ? st.ox : rest[0];
      const oy = st.active ? st.oy : rest[1];
      if (this.put('stk', `${Math.round(ox)},${Math.round(oy)},${Math.round(st.x * 40)},${Math.round(st.y * 40)}`)) {
        e.style.transform = `translate3d(${ox}px, ${oy}px, 0)`;
        (e.firstElementChild as HTMLElement).style.transform = `translate3d(${st.x * st.r * 0.8}px, ${st.y * st.r * 0.8}px, 0)`;
        e.classList.toggle('on', st.active);
      }
    } else {
      const S = this.slots;
      this.padIcon(S.main, mainIc);
      this.padIcon(S.alt, fp ? 'aim' : 'shield');
      this.padIcon(S.swap, swapIc);
      this.padIcon(S.horse, horseIc);
      S.swap.el.classList.toggle('dim', !(s.canRanged && s.canMelee));
      S.horse.el.classList.toggle('dim', !s.canRide);
      S.eagle.el.classList.toggle('dim', !s.canEagle);
      S.potion.el.classList.toggle('dim', s.potions <= 0);
      if (this.put('pot', s.potions)) S.potion.n.textContent = s.potions > 0 ? String(s.potions) : '';
      for (let i = 0; i < 3; i++) {
        const sk = s.skills[i];
        const sl = S['skill' + (i + 1)];
        sl.el.classList.toggle('dim', !sk || !sk.ok);
        if (sk) {
          this.padIcon(sl, sk.icon);
          const deg = sk.max > 0 ? Math.round((sk.cd / sk.max) * 360) : 0;
          if (this.put('cd' + i, deg)) sl.cd.style.setProperty('--cd', deg + 'deg');
        }
      }
      const I = this.input;
      S.main.el.classList.toggle('on', I.held('attack'));
      S.alt.el.classList.toggle('on', I.held('aim'));
    }

    // ---- banners, one at a time
    if (this.bannerT > 0) this.bannerT -= dt;
    else if (this.banners.length) {
      const n = this.banners.shift() as { kind: string; text: string; sub: string; big: boolean };
      // a place card that waited in the queue until a boss rode out is dropped: nothing talks over his name
      if (!(n.kind === 'Discovered' && this.root.hasAttribute('data-boss'))) {
        const e = this.el.banner;
        (e.querySelector('.kind') as HTMLElement).textContent = n.kind;
        (e.querySelector('.text') as HTMLElement).textContent = n.text;
        (e.querySelector('.sub') as HTMLElement).textContent = n.sub;
        e.className = 'h-banner' + (n.big ? ' big' : '');
        void e.offsetWidth;
        e.classList.add('go');
        this.bannerT = 3.5;
      }
    }

    // ---- pain
    this.hurtA = Math.max(low ? 0.35 : 0, this.hurtA - dt * 1.4);
    this.dirA = Math.max(0, this.dirA - dt * 1.1);
    if (this.put('hurt', Math.round(this.hurtA * 40))) this.el.hurt.style.opacity = String(this.hurtA);
    if (this.put('dir', Math.round(this.dirA * 30) + this.dirAngle)) {
      const st = this.el.dir.style;
      st.opacity = String(this.dirA);
      st.transform = `rotate(${this.dirAngle}rad)`;
    }

    // ---- minimap
    this.mapT -= dt;
    if (this.mapT <= 0) {
      this.mapT = 0.05;
      this.drawMap(s);
    }
  }

  private drawMap(s: HudState): void {
    drawMiniMap(this.mapCtx, this.mapCv.width, this.layout === 'desktop' ? 95 : 62, s, this.mapImage);
  }
}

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
    if (m.kind === 'enemy') {
      if (out) continue;
      ctx.fillStyle = '#ff4a38';
      ctx.strokeStyle = 'rgba(30,0,0,0.8)';
      ctx.lineWidth = u;
      ctx.beginPath();
      ctx.arc(x, y, 2.6 * u, 0, 6.283);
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
    } else if (m.kind === 'horse') {
      ctx.fillStyle = '#7fd4ff';
      ctx.strokeStyle = '#06283a';
      ctx.lineWidth = u;
      ctx.beginPath();
      ctx.arc(x, y, (out ? 2.4 : 3.2) * u, 0, 6.283);
      ctx.fill();
      ctx.stroke();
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

const esc = (t: string): string => t.replace(/[&<>]/g, (c) => (c === '&' ? '&amp;' : c === '<' ? '&lt;' : '&gt;'));

function kindName(q: QuestDef): string {
  return q.kind === 'main' ? 'Main Quest' : q.kind === 'bounty' ? 'Bounty' : q.kind === 'happening' ? 'Happening' : 'New Quest';
}

export function rewardLine(q: QuestDef): string {
  const r = q.reward;
  const parts: string[] = [];
  if (r.xp) parts.push(`${r.xp} experience`);
  if (r.tenge) parts.push(`${r.tenge} tenge`);
  return parts.join(' · ');
}
