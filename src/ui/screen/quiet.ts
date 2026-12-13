// The quiet HUD (order 2.12; V2-PLAN 8, "The screen", and 5, "Thumbs";
// V2-BUILD 7.16). In the saddle on open ground it shows two readouts, the
// way and the horse, and nothing in the middle of the screen. A thing comes
// up when it is needed and goes when it is not: the rider's health when he is
// hurt, the flask beside the badge, the horse's wind as he spends it, the
// tale's lines when they change; in a fight, who it is with. Five things sit
// under the right thumb and each has its word.
//
// One DOM tree and one set of rules for three designs: a design is a skin
// (css.ts) and a table of where the thumb's things sit (GEO below). It is fed
// the same HudState as V1's HUD (src/ui/hud.ts) and answers to the same
// HudApi, so the game does not know which one is up.
//
// What V1's controller has no verb for yet (order 2.11a brings them) is bound
// to the nearest thing V1 has, and said here:
//   burst    holds V1's sprint (the gallop) until ease lets it go
//   ease     lets the gallop go: he comes back to a canter
//   whistle  V1's whistle key: it calls him on foot, and in the saddle V1
//            gets down on it
//   badge    a tap changes which of the weapon's two moves is on the arc
//            (V1's two skills stand for the two stances); held, it changes
//            blade for bow (V1's swap stands for the weapon wheel)
//   dodge    held, it is V1's crouch (stay low)

import type { Btn, Input } from '../../core/input.ts';
import type { Bus } from '../../game/contract.ts';
import { drawMiniMap, rewardLine, type HudApi, type HudState, type Layout } from '../hud.ts';
import { icon } from '../icons.ts';
import { QUIET_BASE, SKIN_BRASS, SKIN_FELT, SKIN_TACK } from './css.ts';
import type { ScreenId } from './layout.ts';

/** right, bottom, size (CSS px) */
type Spot = [number, number, number];
type Verb = 'move' | 'burst' | 'ease' | 'whistle' | 'guard' | 'dodge' | 'jump';

interface Geo {
  strike: Spot;
  /** the four places round the strike, and which way each one's word hangs (brass) */
  slots: [Spot, Spot, Spot, Spot];
  sides: [string, string, string, string];
  badge: Spot;
  flask: Spot;
  /** the prompt's right and bottom */
  prompt: [number, number];
  /** the gait's word and marks: right, bottom */
  gait: [number, number];
  /** the wind's line, in a box of `box` px hung from the bottom right corner */
  box: number;
  wind: string;
}

/** a point on a circle round (pr, pb), measured from the bottom right corner, as a point in the box */
const onArc = (pr: number, pb: number, R: number, deg: number, S: number): string => {
  const a = (deg * Math.PI) / 180;
  return `${(S - (pr + R * Math.cos(a))).toFixed(1)} ${(S - (pb + R * Math.sin(a))).toFixed(1)}`;
};
const arc = (pr: number, pb: number, R: number, a0: number, a1: number, S: number): string => `M${onArc(pr, pb, R, a0, S)}A${R} ${R} 0 0 1 ${onArc(pr, pb, R, a1, S)}`;
/** a place on the strap: `deg` up from the foot of the screen, on a circle of R round a pivot just outside the corner */
const strapSpot = (deg: number, size: number, R = 215, off = -10): Spot => {
  const a = (deg * Math.PI) / 180;
  return [Math.round(R * Math.cos(a) + off - size / 2), Math.round(R * Math.sin(a) + off - size / 2), size];
};

const BOX = 270;
const GEO: Record<1 | 2 | 3, Record<'portrait' | 'landscape', Geo>> = {
  // felt: the strike in the corner and a fan of four round it, a quarter turn
  1: {
    portrait: {
      strike: [14, 46, 82], slots: [[143, 59, 56], [127, 117, 56], [85, 159, 56], [27, 175, 56]], sides: ['', '', '', ''],
      badge: [33, 242, 44], flask: [87, 244, 40], prompt: [138, 247], gait: [112, 14], box: BOX, wind: arc(55, 87, 156, -3, 93, BOX),
    },
    landscape: {
      strike: [18, 24, 82], slots: [[147, 37, 56], [131, 95, 56], [89, 137, 56], [31, 153, 56]], sides: ['', '', '', ''],
      badge: [37, 220, 44], flask: [91, 222, 40], prompt: [142, 225], gait: [116, 4], box: BOX, wind: arc(59, 65, 156, -3, 93, BOX),
    },
  },
  // brass: everything on an edge. Two up the right edge over the strike, two along the foot beside it
  // (the word of the outer one on the foot stands beside it, the inner one's over it, so the two never meet)
  2: {
    portrait: {
      strike: [12, 40, 78], slots: [[102, 24, 50], [162, 24, 50], [27, 124, 48], [27, 178, 48]], sides: ['t', 'l', 'l', 'l'],
      badge: [33, 238, 36], flask: [83, 239, 34], prompt: [132, 238], gait: [12, 10], box: BOX, wind: `M${BOX - 12} ${BOX - 124}L${BOX - 12} ${BOX - 226}`,
    },
    landscape: {
      strike: [16, 32, 78], slots: [[106, 22, 48], [162, 22, 48], [31, 116, 46], [31, 168, 46]], sides: ['t', 'l', 'l', 'l'],
      badge: [36, 226, 36], flask: [86, 227, 34], prompt: [134, 226], gait: [16, 6], box: BOX, wind: `M${BOX - 14} ${BOX - 116}L${BOX - 14} ${BOX - 214}`,
    },
  },
  // tack: five on one strap swung from the corner, the strike in its middle; the badge and the flask in the hollow of it
  3: {
    portrait: {
      strike: strapSpot(45, 76), slots: [strapSpot(11.5, 48), strapSpot(26, 48), strapSpot(64, 48), strapSpot(78.5, 48)], sides: ['', '', '', ''],
      badge: [34, 34, 52], flask: [102, 24, 36], prompt: [12, 250], gait: [12, 8], box: BOX, wind: arc(-10, -10, 252, 6, 84, BOX),
    },
    landscape: {
      strike: strapSpot(45, 76), slots: [strapSpot(11.5, 48), strapSpot(26, 48), strapSpot(64, 48), strapSpot(78.5, 48)], sides: ['', '', '', ''],
      badge: [34, 34, 52], flask: [102, 24, 36], prompt: [12, 250], gait: [12, 8], box: BOX, wind: arc(-10, -10, 252, 6, 84, BOX),
    },
  },
};

/** which verb sits on which of the four places, in the saddle and on foot. The weapon's move keeps its place. */
const PLACES: Record<1 | 2 | 3, { saddle: [Verb, Verb, Verb, Verb]; foot: [Verb, Verb, Verb, Verb] }> = {
  1: { saddle: ['move', 'whistle', 'ease', 'burst'], foot: ['move', 'guard', 'dodge', 'jump'] },
  2: { saddle: ['move', 'whistle', 'ease', 'burst'], foot: ['move', 'dodge', 'guard', 'jump'] },
  3: { saddle: ['whistle', 'move', 'ease', 'burst'], foot: ['dodge', 'move', 'guard', 'jump'] },
};

const VERBS: Record<Verb, { word: string; icon: string; btns: Btn[] }> = {
  move: { word: 'Move', icon: 'star', btns: ['skill1'] },
  burst: { word: 'Burst', icon: 'sprint', btns: [] },
  ease: { word: 'Ease', icon: 'ease', btns: [] },
  whistle: { word: 'Whistle', icon: 'whistle', btns: ['whistle'] },
  guard: { word: 'Guard', icon: 'shield', btns: ['aim', 'block'] },
  dodge: { word: 'Dodge', icon: 'dodge', btns: ['dodge'] },
  jump: { word: 'Jump', icon: 'jump', btns: ['jump'] },
};

/** the move's word: the stance V2 names from each of V1's skills (V2-PLAN 5) */
const STANCE: Record<string, string> = {
  sk_whirl: 'Whirlwind', sk_dash: "Falcon's", sk_impale: "Impaler's", sk_sweep: "Herder's", sk_slam: "Breaker's",
  horn: 'Uran', sk_fan: 'Fan', sk_pierce: "Eagle's", sk_darts: 'Hail', sk_thunder: "Tengri's",
};
const GAIT_WORDS = ['Stand', 'Walk', 'Trot', 'Canter', 'Gallop'];
const HOLD_MS = 420;

/** ease: the reins drawn back (two chevrons toward the rider), the burst's sign turned round */
const EASE_ICON = '<svg class="ic" viewBox="0 0 24 24"><path d="M19 6.500l-5 5.500 5 5.500M12.500 6.500l-5 5.500 5 5.500"/></svg>';
/** the one button's sign: a saddlebag's flap and toggle */
const ico = (name: string): string => (name === 'ease' ? EASE_ICON : icon(name));

interface Key {
  el: HTMLElement;
  ic: HTMLElement;
  cd: HTMLElement;
  lbl: HTMLElement;
  icon: string;
  word: string;
  verb: Verb | 'strike';
}

const set = (el: HTMLElement, key: string, v: string): void => {
  if (el.dataset[key] !== v) el.dataset[key] = v;
};
const esc = (t: string): string => t.replace(/[&<>]/g, (c) => (c === '&' ? '&amp;' : c === '<' ? '&lt;' : '&gt;'));
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

export class QuietHud implements HudApi {
  readonly root: HTMLDivElement;
  layout: Layout = 'portrait';
  onMenu: ((which: 'quests' | 'bag' | 'map' | 'pause') => void) | null = null;
  mapImage: HTMLCanvasElement | null = null;
  readonly screen: 1 | 2 | 3;

  private input: Input;
  private el: Record<string, HTMLElement> = {};
  private keys: Key[] = [];
  private strike!: Key;
  private badge!: Key;
  private flask!: Key;
  private last: Record<string, string | number | boolean> = {};
  private banners: Array<{ kind: string; text: string; sub: string; big: boolean }> = [];
  private bannerT = 0;
  private hurtA = 0;
  private dirA = 0;
  private dirAngle = 0;
  private mapCv: HTMLCanvasElement;
  private mapCtx: CanvasRenderingContext2D;
  private mapT = 0;
  /** which of the weapon's two moves is on the arc */
  private stance = 0;
  /** the gallop is held by the burst until ease lets it go */
  private gallop = false;
  private mode: 'saddle' | 'foot' | '' = '';
  private barMode = '';
  /** seconds the way's lines stay open after the tale changed */
  private wayT = 0;
  private waySig = '';
  private meT = 0;
  private windWas = 1;
  private windT = 0;
  private promptBtn: Btn = 'interact';
  private popT = 0;
  private state: HudState | null = null;

  constructor(parent: HTMLElement, input: Input, bus: Bus, screen: ScreenId) {
    this.input = input;
    this.screen = screen === 2 ? 2 : screen === 3 ? 3 : 1;
    if (!document.getElementById('qh-css')) {
      const st = document.createElement('style');
      st.id = 'qh-css';
      st.textContent = QUIET_BASE + (this.screen === 1 ? SKIN_FELT : this.screen === 2 ? SKIN_BRASS : SKIN_TACK);
      document.head.appendChild(st);
    }
    const root = document.createElement('div');
    root.className = 'qh';
    root.dataset.screen = String(this.screen);
    root.innerHTML = `
      <div class="q-hurt" data-k="hurt"></div>
      <div class="q-dir" data-k="dir"><i></i></div>
      <div class="q-way" data-k="way" data-readout="way">
        <div class="q-rule"><i data-k="dia"></i></div>
        <span class="q-needle"><i data-k="needle"></i></span>
        <div class="q-wt"><b class="q-title" data-k="wtitle"></b><span class="q-dist" data-k="wdist"></span></div>
        <div class="q-lines" data-k="wlines"></div>
      </div>
      <div class="q-horse" data-k="horse" data-readout="horse">
        <svg data-k="windsvg"><path class="sh" pathLength="100"/><path class="tr" pathLength="100"/><path class="fl" pathLength="100" stroke-dasharray="100 100"/></svg>
        <div class="q-gait" data-k="gait"><span data-k="gaitw">Stand</span><span class="q-pips"><i></i><i></i><i></i><i></i></span></div>
        <div class="q-windbar"><i data-k="windbar"></i></div>
      </div>
      <div class="q-me" data-k="me" data-readout="rider"><div class="q-hp"><i data-k="hp"></i></div><div class="q-br" data-k="brw"><i data-k="br"></i></div></div>
      <div class="q-target" data-k="target" data-readout="target">
        <div class="q-th"><b class="q-tn"></b><span class="q-tl"></span></div><span class="q-tt"></span>
        <div class="q-thp"><i class="lag"></i><i class="fill"></i></div><div class="q-ph"></div>
      </div>
      <div class="h-feed" data-k="feed"></div>
      <div class="h-banner" data-k="banner"><div class="kind"></div><div class="text"></div><div class="rule"></div><div class="sub"></div></div>
      <div class="q-cross" data-k="cross">
        <svg viewBox="0 0 44 44"><circle class="bg" cx="22" cy="22" r="19"/><circle class="fg" cx="22" cy="22" r="19" stroke-dasharray="119.4" stroke-dashoffset="119.4"/></svg>
        <i class="tick h"></i><i class="tick h"></i><i class="tick v"></i><i class="tick v"></i><i class="dot"></i>
      </div>
      <div class="q-mark" data-k="mark"><i></i><i></i><i></i><i></i></div>
      <div class="q-map" data-k="map"><canvas></canvas><span class="q-clock" data-k="clock"></span></div>
      <div class="q-bar" data-k="bar"></div>
      <div class="q-stick" data-k="stick"><i></i></div>
      <div class="q-arc" data-k="arc"><svg class="q-strap" data-k="strap"></svg></div>
      <div class="q-prompt" data-k="prompt"><span class="key"></span><span class="txt"></span></div>
      <div class="q-eagle off" data-k="eagle">${icon('eagle')}</div>
      <div class="q-menu" data-k="menu">${icon('bag')}<i class="pip"></i></div>
      <div class="q-pop" data-k="pop">
        <button data-m="map">${icon('map')}Map<kbd>M</kbd></button>
        <button data-m="bag">${icon('bag')}Bag<kbd>B</kbd><i class="pip"></i></button>
        <button data-m="quests">${icon('scroll')}Song<kbd>J</kbd><i class="pip"></i></button>
      </div>`;
    parent.appendChild(root);
    this.root = root;
    root.querySelectorAll<HTMLElement>('[data-k]').forEach((e) => {
      this.el[e.dataset.k as string] = e;
    });
    this.mapCv = root.querySelector('.q-map canvas') as HTMLCanvasElement;
    this.mapCtx = this.mapCv.getContext('2d') as CanvasRenderingContext2D;

    // ---- under the right thumb: the strike, four places, the badge and the flask
    const arcEl = this.el.arc;
    const mk = (cls: string, ic: string, word: string, verb: Key['verb']): Key => {
      const el = document.createElement('div');
      el.className = 'qb ' + cls;
      el.innerHTML = `${ico(ic)}<i class="cd"></i><em class="lbl">${word}</em>`;
      arcEl.appendChild(el);
      return { el, ic: el.querySelector('.ic') as HTMLElement, cd: el.querySelector('.cd') as HTMLElement, lbl: el.querySelector('.lbl') as HTMLElement, icon: ic, word, verb };
    };
    this.strike = mk('strike', 'sabre', 'Strike', 'strike');
    this.bind(this.strike.el, () => ['attack', 'fire']);
    for (let i = 0; i < 4; i++) {
      const k = mk('', 'star', '', 'move');
      this.keys.push(k);
      this.bind(k.el, () => this.press(k), () => this.hold(k));
    }
    this.badge = mk('q-badge', 'sabre', '', 'strike');
    this.badge.lbl.remove();
    this.badge.el.insertAdjacentHTML('beforeend', '<span class="st"><i></i><i></i></span>');
    this.bind(this.badge.el, () => [], () => this.tap('swap'), () => this.nextStance());
    this.flask = mk('q-flask off', 'flask', '', 'strike');
    this.flask.lbl.remove();
    this.flask.el.insertAdjacentHTML('beforeend', '<span class="n"></span>');
    this.bind(this.flask.el, () => ['potion']);
    this.bind(this.el.eagle, () => ['eagle']);

    // ---- the prompt presses what it names
    this.el.prompt.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.input.onGesture?.();
      this.tap(this.promptBtn);
    });

    // ---- the one button: a tap opens map, bag and song; held, it is the pause
    this.bind(this.el.menu, () => [], () => {
      this.el.pop.classList.remove('on');
      this.onMenu?.('pause');
    }, () => {
      const on = this.el.pop.classList.toggle('on');
      this.popT = on ? 5 : 0;
    });
    this.el.pop.querySelectorAll<HTMLButtonElement>('button').forEach((b) => {
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.input.onGesture?.();
        this.el.pop.classList.remove('on');
        this.onMenu?.(b.dataset.m as 'map');
      });
    });
    this.el.map.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.input.onGesture?.();
      this.onMenu?.('map');
    });

    // ---- things the rules announce. A tale that starts or moves opens the way's lines; it does not take the middle of the screen
    bus.on('item:gain', (e) => this.feed(`${e.count > 1 ? e.count + ' × ' : ''}${e.item.name}`, e.item.icon, e.item.rarity));
    bus.on('tenge:change', (e) => {
      if (e.amount > 0) this.feed(`${e.amount} tenge`, 'coin', 'coin');
    });
    bus.on('xp:gain', (e) => this.feed(`${e.amount} experience`, 'star', 'xp'));
    bus.on('quest:started', () => (this.wayT = 7));
    bus.on('quest:step', () => (this.wayT = 7));
    bus.on('quest:progress', () => (this.wayT = Math.max(this.wayT, 4)));
    bus.on('quest:done', (e) => this.banner(e.quest.kind === 'bounty' ? 'Bounty Claimed' : 'Quest Complete', e.quest.title, rewardLine(e.quest), true));
    bus.on('level:up', (e) => this.banner('The steppe remembers you', `Level ${e.level}`, `Health ${e.stats.maxHp} · Stamina ${e.stats.maxStamina}`, true));
    bus.on('toast', (e) => this.feed(e.text, e.tone === 'warn' ? 'skull' : e.tone === 'lore' ? 'scroll' : 'dot', e.tone === 'good' ? 'fine' : e.tone === 'warn' ? 'legendary' : ''));

    window.addEventListener('resize', () => this.relayout());
    window.addEventListener('orientationchange', () => setTimeout(() => this.relayout(), 150));
    this.relayout();
  }

  // ---------------------------------------------------------------- the hands

  /**
   * A button that presses game inputs and lets the same thumb keep aiming
   * (V1's, src/ui/hud.ts). `onHold` fires once if the thumb stays down;
   * `onTap` fires on a lift before that.
   */
  private bind(el: HTMLElement, btns: () => Btn[], onHold?: () => void, onTap?: () => void): void {
    let id = -1;
    let lx = 0;
    let ly = 0;
    let lt = 0;
    let held: Btn[] = [];
    let timer = 0;
    let fired = false;
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (id >= 0) return;
      id = e.pointerId;
      lx = e.clientX;
      ly = e.clientY;
      lt = e.timeStamp;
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
      fired = false;
      if (onHold) {
        timer = window.setTimeout(() => {
          timer = 0;
          fired = true;
          onHold();
        }, HOLD_MS);
      }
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
      if (timer) {
        window.clearTimeout(timer);
        timer = 0;
      }
      if (!fired && e.type === 'pointerup') onTap?.();
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  /** one press of a button, let go a moment later */
  private tap(b: Btn): void {
    this.input.press(b);
    window.setTimeout(() => this.input.release(b), 60);
  }

  /** what a place on the arc presses as the thumb comes down */
  private press(k: Key): Btn[] {
    if (k.verb === 'burst') {
      this.gallop = true;
      return ['sprint'];
    }
    if (k.verb === 'ease') {
      this.gallop = false;
      this.input.release('sprint');
      return [];
    }
    if (k.verb === 'move') return [this.stance === 1 ? 'skill2' : 'skill1'];
    return k.verb === 'strike' ? ['attack', 'fire'] : VERBS[k.verb].btns;
  }

  /** a place held: dodge held is staying low (V1's crouch) */
  private hold(k: Key): void {
    if (k.verb === 'dodge') this.tap('crouch');
  }

  private nextStance(): void {
    const s = this.state;
    if (s && s.skills[0] && s.skills[1]) this.stance = 1 - this.stance;
    else if (s && s.canMelee && s.canRanged) this.tap('swap');
  }

  // ---------------------------------------------------------------- layout

  relayout(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    const phone = Math.min(w, h) < 560 || coarse;
    this.layout = phone ? (w > h ? 'landscape' : 'portrait') : 'desktop';
    set(this.root, 'layout', this.layout);
    set(this.root, 'touch', phone ? '1' : '0');
    if (this.layout !== 'desktop') {
      const g = GEO[this.screen][this.layout];
      const safe = this.layout === 'landscape' ? 'var(--sr)' : '0px';
      const put = (el: HTMLElement, [r, b, s]: Spot): void => {
        const st = el.style;
        st.right = `calc(${safe} + ${r}px)`;
        st.bottom = `calc(var(--sb) + ${b}px)`;
        st.width = st.height = s + 'px';
        st.fontSize = s + 'px';
      };
      put(this.strike.el, g.strike);
      this.keys.forEach((k, i) => {
        put(k.el, g.slots[i]);
        set(k.el, 'side', g.sides[i]);
      });
      put(this.badge.el, g.badge);
      put(this.flask.el, g.flask);
      const ps = this.el.prompt.style;
      ps.right = `calc(${safe} + ${g.prompt[0]}px)`;
      ps.bottom = `calc(var(--sb) + ${g.prompt[1]}px)`;
      ps.left = ps.transform = '';
      const hs = this.el.horse.style;
      hs.right = `calc(${safe})`;
      hs.bottom = 'var(--sb)';
      hs.width = hs.height = g.box + 'px';
      const svg = this.el.windsvg;
      svg.setAttribute('width', String(g.box));
      svg.setAttribute('height', String(g.box));
      svg.setAttribute('viewBox', `0 0 ${g.box} ${g.box}`);
      svg.querySelectorAll('path').forEach((p) => p.setAttribute('d', g.wind));
      const gs = this.el.gait.style;
      gs.right = g.gait[0] + 'px';
      gs.bottom = g.gait[1] + 'px';
      if (this.screen === 3) {
        // the strap: a band of leather swung from the corner, its two seams, a stud at each end
        const S = g.box;
        const st = this.el.strap;
        st.setAttribute('width', String(S));
        st.setAttribute('height', String(S));
        st.setAttribute('viewBox', `0 0 ${S} ${S}`);
        st.style.right = `calc(${safe})`;
        st.style.bottom = 'var(--sb)';
        st.innerHTML = `<path class="edge" stroke-width="63" d="${arc(-10, -10, 215, -3, 93, S)}"/><path class="band" stroke-width="60" d="${arc(-10, -10, 215, -3, 93, S)}"/>`
          + `<path class="seam" d="${arc(-10, -10, 240, -3, 93, S)}"/><path class="seam" d="${arc(-10, -10, 190, -3, 93, S)}"/>`;
      }
    } else {
      for (const k of ['right', 'bottom', 'width', 'height'] as const) this.el.horse.style[k] = '';
      const ps = this.el.prompt.style;
      ps.right = ps.bottom = '';
    }
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.mapCv.width = this.mapCv.height = Math.round(170 * dpr);
    this.last = {};
    this.mode = '';
    this.barMode = '';
  }

  // ---------------------------------------------------------------- one-off events

  feed(text: string, ic: string, cls = ''): void {
    const host = this.el.feed;
    const d = document.createElement('div');
    d.className = cls;
    d.innerHTML = icon(ic) + `<span></span>`;
    (d.lastChild as HTMLElement).textContent = text;
    host.appendChild(d);
    while (host.childElementCount > 4) host.firstElementChild?.remove();
    setTimeout(() => d.remove(), 4300);
  }

  banner(kind: string, text: string, sub = '', big = false): void {
    if (this.banners.length > 4) this.banners.shift();
    this.banners.push({ kind, text, sub, big });
  }

  mark(kind: 'hit' | 'crit' | 'head' | 'kill'): void {
    const m = this.el.mark;
    m.className = 'q-mark ' + kind;
    void m.offsetWidth;
    m.classList.add('go');
  }

  hurt(amountFrac: number, angle: number): void {
    this.hurtA = Math.min(1, this.hurtA + 0.35 + amountFrac * 2.5);
    this.dirA = 1;
    this.dirAngle = angle;
  }

  pip(which: 'quests' | 'bag', on: boolean): void {
    this.el.pop.querySelector(`button[data-m="${which}"]`)?.classList.toggle('new', on);
    this.el.menu.classList.toggle('new', !!this.el.pop.querySelector('button.new'));
  }

  // ---------------------------------------------------------------- per frame

  private put(key: string, v: string | number | boolean): boolean {
    if (this.last[key] === v) return false;
    this.last[key] = v;
    return true;
  }

  private keyLook(k: Key, ic: string, word: string): void {
    if (k.icon !== ic) {
      k.icon = ic;
      const tmp = document.createElement('div');
      tmp.innerHTML = ico(ic);
      k.ic.replaceWith(tmp.firstElementChild as HTMLElement);
      k.ic = k.el.querySelector('.ic') as HTMLElement;
    }
    if (k.word !== word) {
      k.word = word;
      k.lbl.textContent = word;
      k.lbl.classList.toggle('long', word.length > 7);
    }
  }

  private scale(el: HTMLElement, key: string, frac: number): void {
    const q = Math.round(Math.max(0, Math.min(1, frac)) * 500) / 500;
    if (this.put(key, q)) el.style.transform = `scaleX(${q})`;
  }

  update(dt: number, s: HudState): void {
    this.state = s;
    const root = this.root;
    const el = this.el;
    root.classList.toggle('hide', s.hidden);
    const fp = s.firstPerson;
    const desktop = this.layout === 'desktop';
    const fight = s.inCombat || !!s.boss || !!s.target;
    const mode = s.mounted ? 'saddle' : 'foot';
    set(root, 'view', fp ? 'fp' : 'tp');
    set(root, 'mode', mode);
    set(root, 'fight', fight ? '1' : '0');
    // the open ride: in the saddle, nothing turned on the rider
    set(root, 'quiet', s.mounted && !fight ? '1' : '0');

    // ---- the way
    const q = s.quest;
    const sig = q ? q.kind + '|' + q.title + '|' + q.lines.map((l) => l.text + l.have + (l.done ? 'x' : '')).join('|') : '';
    if (sig !== this.waySig) {
      this.waySig = sig;
      el.wtitle.textContent = q ? q.title : '';
      el.wlines.innerHTML = q ? q.lines.map((l) => `<div class="${l.done ? 'done' : ''}">${esc(l.text)}${l.need > 1 ? `<em>${l.have}/${l.need}</em>` : ''}</div>`).join('') : '';
      this.last.wd = -2;
    }
    if (this.wayT > 0) this.wayT -= dt;
    // a desktop keeps the tale's lines open as its tracker wherever it is not an open ride
    const open = this.wayT > 0 || (desktop && !s.mounted && !fight);
    if (this.put('wayOpen', open)) el.way.classList.toggle('open', open);
    const wayOn = !!q && (!fight || desktop);
    if (this.put('wayOn', wayOn)) el.way.classList.toggle('on', wayOn);
    if (q) {
      const m = q.dist < 0 ? -1 : Math.round(q.dist / 5) * 5;
      if (this.put('wd', m)) el.wdist.textContent = m < 0 ? '' : m < 10 ? 'Here' : `${m} m`;
      // where it lies from where the camera looks: 0 ahead, + to the right
      let goal: { x: number; z: number } | null = null;
      for (const mk of s.markers) if (mk.kind === 'quest') goal = mk;
      const rel = goal ? wrap(s.camYaw - Math.atan2(-(goal.x - s.x), -(goal.z - s.z))) : 0;
      const deg = Math.round((rel * 180) / Math.PI / 3) * 3;
      if (this.put('wb', goal ? deg : 999)) {
        el.needle.style.transform = `rotate(${goal ? deg : 0}deg)`;
        el.needle.style.opacity = goal ? '1' : '0.3';
        // on the rule the mark slides with the bearing and stops at the ends when the goal is behind
        const half = el.dia.parentElement ? el.dia.parentElement.clientWidth / 2 : 90;
        const x = goal ? Math.max(-1, Math.min(1, deg / 80)) * (half - 5) : 0;
        el.dia.style.transform = `translateX(${x.toFixed(1)}px) rotate(45deg)`;
        el.dia.style.opacity = goal ? '1' : '0.3';
      }
    }

    // ---- the horse: gait and wind
    if (this.put('horseOn', s.mounted)) el.horse.classList.toggle('on', s.mounted);
    if (s.mounted) {
      const g = s.gait < 0.15 ? 0 : s.gait < 1.5 ? 1 : s.gait < 2.5 ? 2 : s.gait < 3.5 ? 3 : 4;
      if (this.put('gait', g)) {
        el.gaitw.textContent = GAIT_WORDS[g];
        el.gait.querySelectorAll('.q-pips i').forEach((e, i) => e.classList.toggle('on', i < g));
      }
      const wind = Math.max(0, Math.min(1, s.steed));
      const wq = Math.round(wind * 200) / 2;
      if (this.put('wind', wq)) {
        (el.windsvg.querySelector('.fl') as SVGElement).style.strokeDashoffset = String(100 - wq);
        el.windbar.style.transform = `scaleX(${wq / 100})`;
      }
      // spending it brings the line up; it settles back once he has his wind again
      if (wind < this.windWas - 1e-4) this.windT = 2.5;
      else if (this.windT > 0) this.windT -= dt;
      this.windWas = wind;
      const ws = wind < 0.25 ? 'low' : this.windT > 0 || wind < 0.995 ? 'spend' : 'rest';
      set(el.horse, 'wind', ws);
    }

    // ---- the rider: health when hurt or fighting, breath when spent
    const hurt = s.hp < s.maxHp - 0.5;
    if (hurt || fight) this.meT = 3;
    else if (this.meT > 0) this.meT -= dt;
    const meOn = this.meT > 0;
    if (this.put('meOn', meOn)) el.me.classList.toggle('on', meOn);
    this.scale(el.hp, 'hp', s.hp / s.maxHp);
    const low = s.hp < s.maxHp * 0.3;
    if (this.put('low', low)) el.me.classList.toggle('low', low);
    const br = s.stamina / s.maxStamina;
    this.scale(el.br, 'br', br);
    if (this.put('brOn', !s.mounted && br < 0.98)) el.brw.classList.toggle('on', !s.mounted && br < 0.98);

    // ---- who the fight is with
    const b = s.boss;
    const t = b ?? s.target;
    if (this.put('tOn', !!t)) el.target.classList.toggle('on', !!t);
    if (t) {
      const title = t.title;
      if (this.put('tN', t.name + '|' + title + '|' + (b ? b.phases : 0) + '|' + (s.target?.level ?? 0))) {
        (el.target.querySelector('.q-tn') as HTMLElement).textContent = t.name;
        (el.target.querySelector('.q-tt') as HTMLElement).textContent = title;
        (el.target.querySelector('.q-tl') as HTMLElement).textContent = s.target && !b ? String(s.target.level) : '';
        (el.target.querySelector('.q-tl') as HTMLElement).style.display = s.target && !b ? '' : 'none';
        (el.target.querySelector('.q-ph') as HTMLElement).innerHTML = b && b.phases > 1 ? '<i></i>'.repeat(b.phases) : '';
      }
      const f = Math.round(Math.max(0, Math.min(1, t.frac)) * 500) / 500;
      if (this.put('tHp', f)) el.target.querySelectorAll<HTMLElement>('.q-thp i').forEach((e) => (e.style.transform = `scaleX(${f})`));
      if (b && this.put('tP', b.phase)) el.target.querySelectorAll('.q-ph i').forEach((e, i) => e.classList.toggle('on', i < b.phase));
    }

    // ---- the bow's mark
    if (fp) {
      const d = s.draw;
      const gap = 16 - d * 10;
      if (this.put('gap', Math.round(gap * 2))) {
        const tk = el.cross.querySelectorAll<HTMLElement>('.tick');
        tk[0].style.transform = `translate(${-gap - 9}px, 0)`;
        tk[1].style.transform = `translate(${gap}px, 0)`;
        tk[2].style.transform = `translate(0, ${-gap - 9}px)`;
        tk[3].style.transform = `translate(0, ${gap}px)`;
        (el.cross.querySelector('.fg') as SVGElement).style.strokeDashoffset = String(119.4 * (1 - d));
      }
      if (this.put('full', d > 0.97)) el.cross.classList.toggle('full', d > 0.97);
    }

    // ---- the prompt: one thing, named. On foot with the horse out of reach, it is the whistle
    // (not in a fight: there the screen is the fight's)
    let p = s.prompt;
    let pBtn: Btn = 'interact';
    if (!p && !s.mounted && s.canRide && s.horseAction === 'whistle' && !fight) {
      p = { icon: 'whistle', text: s.horseName ? 'Whistle for ' + s.horseName : 'Whistle' };
      pBtn = 'whistle';
    }
    this.promptBtn = pBtn;
    if (this.put('prompt', p ? p.icon + p.text + desktop : '')) {
      el.prompt.classList.toggle('on', !!p);
      if (p) {
        (el.prompt.querySelector('.key') as HTMLElement).innerHTML = desktop ? `<span>${pBtn === 'whistle' ? 'R' : 'E'}</span>` : icon(p.icon);
        (el.prompt.querySelector('.txt') as HTMLElement).textContent = p.text;
      }
    }

    // ---- what is in hand, and which move
    const mainIc = fp || s.hand === 'ranged' ? s.rangedIcon : s.meleeIcon;
    if (!s.skills[this.stance]) this.stance = 0;
    const sk = s.skills[this.stance];
    const flaskOn = s.potions > 0 && s.hp < s.maxHp * 0.995;
    if (this.gallop && !s.mounted) {
      this.gallop = false;
      this.input.release('sprint');
    }
    if (this.gallop && !this.input.held('sprint')) this.input.press('sprint');

    if (!desktop) {
      if (this.mode !== mode) {
        this.mode = mode;
        const verbs = PLACES[this.screen][mode];
        this.keys.forEach((k, i) => (k.verb = verbs[i]));
        this.last.cd = -1;
      }
      this.keyLook(this.strike, mainIc, s.hand === 'ranged' || fp ? 'Loose' : 'Strike');
      for (const k of this.keys) {
        if (k.verb === 'move') {
          this.keyLook(k, sk ? sk.icon : 'star', sk ? STANCE[sk.icon] ?? 'Move' : 'Move');
          k.el.classList.toggle('dim', !sk || (!sk.ok && sk.cd <= 0));
          const deg = sk && sk.max > 0 ? Math.round((sk.cd / sk.max) * 360) : 0;
          if (this.put('cd', deg)) k.cd.style.setProperty('--cd', deg + 'deg');
        } else {
          const v = VERBS[k.verb as Verb];
          this.keyLook(k, k.verb === 'guard' && fp ? 'aim' : v.icon, k.verb === 'guard' && fp ? 'Steady' : v.word);
          k.el.classList.remove('dim');
          if (this.put('cd' + k.verb, 0)) k.cd.style.setProperty('--cd', '0deg');
          k.el.classList.toggle('held', k.verb === 'burst' && this.gallop);
        }
      }
      this.keyLook(this.badge, mainIc, '');
      const two = !!(s.skills[0] && s.skills[1]);
      if (this.put('st', (two ? 2 : 0) + this.stance)) {
        const st = this.badge.el.querySelector('.st') as HTMLElement;
        st.style.display = two ? '' : 'none';
        st.querySelectorAll('i').forEach((e, i) => e.classList.toggle('on', i === this.stance));
      }
      if (this.put('flask', flaskOn)) this.flask.el.classList.toggle('off', !flaskOn);
      if (this.put('pot', s.potions)) (this.flask.el.querySelector('.n') as HTMLElement).textContent = String(s.potions);
      // the stick under the left thumb, while a thumb is on it
      const st = this.input.stick;
      if (this.put('stk', st.active ? `${Math.round(st.ox)},${Math.round(st.oy)},${Math.round(st.x * 40)},${Math.round(st.y * 40)}` : '')) {
        el.stick.classList.toggle('on', st.active);
        if (st.active) {
          el.stick.style.transform = `translate3d(${st.ox}px, ${st.oy}px, 0)`;
          (el.stick.firstElementChild as HTMLElement).style.transform = `translate3d(${st.x * st.r * 0.8}px, ${st.y * st.r * 0.8}px, 0)`;
        }
      }
    } else {
      this.bar(s, mode, mainIc, flaskOn);
    }
    if (this.put('eagle', s.canEagle)) el.eagle.classList.toggle('off', !s.canEagle);
    if (this.popT > 0 && (this.popT -= dt) <= 0) el.pop.classList.remove('on');

    // ---- the large moments, one at a time
    if (this.bannerT > 0) this.bannerT -= dt;
    else if (this.banners.length) {
      const n = this.banners.shift() as { kind: string; text: string; sub: string; big: boolean };
      if (!(n.kind === 'Discovered' && b)) {
        const e = el.banner;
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
    if (this.put('hurt', Math.round(this.hurtA * 40))) el.hurt.style.opacity = String(this.hurtA);
    if (this.put('dir', Math.round(this.dirA * 30) + this.dirAngle)) {
      el.dir.style.opacity = String(this.dirA);
      el.dir.style.transform = `rotate(${this.dirAngle}rad)`;
    }

    // ---- a desktop's minimap, where it shows
    if (desktop && root.dataset.quiet === '0') {
      if (this.put('clock', s.clock)) el.clock.textContent = s.clock;
      this.mapT -= dt;
      if (this.mapT <= 0) {
        this.mapT = 0.05;
        drawMiniMap(this.mapCtx, this.mapCv.width, 80, s, this.mapImage);
      }
    }
  }

  /** A desktop's bar: what the hands have here, each with its key and its word. V1's keys (src/core/input.ts). */
  private bar(s: HudState, mode: string, mainIc: string, flaskOn: boolean): void {
    const fp = s.firstPerson;
    const sig = [mode, mainIc, fp, s.skills[0]?.icon ?? '', s.skills[1]?.icon ?? '', s.canRide, s.canEagle, s.canMelee && s.canRanged, flaskOn, s.potions, s.hand].join('|');
    if (this.barMode !== sig) {
      this.barMode = sig;
      const slot = (key: string, ic: string, word: string, cls = '', n = ''): string =>
        `<div class="slot ${cls}">${ico(ic)}<i class="cd"></i><kbd>${key}</kbd><em class="lbl">${word}</em>${n ? `<span class="n">${n}</span>` : ''}</div>`;
      let h = slot('LMB', mainIc, s.hand === 'ranged' || fp ? 'Loose' : 'Strike', 'strike');
      s.skills.forEach((k, i) => {
        if (k) h += slot(String(i + 1), k.icon, STANCE[k.icon] ?? 'Move', 'sk' + i);
      });
      if (mode === 'saddle') h += slot('Shift', 'sprint', 'Burst', 'gap') + slot('R', 'whistle', 'Whistle');
      else h += slot('RMB', fp ? 'aim' : 'shield', fp ? 'Steady' : 'Guard', 'gap') + slot('Ctrl', 'dodge', 'Dodge') + slot('Space', 'jump', 'Jump');
      let more = '';
      if (s.canMelee && s.canRanged) more += slot('Q', s.hand === 'ranged' ? s.meleeIcon : s.rangedIcon, 'Weapon', more ? '' : 'gap');
      if (flaskOn) more += slot('H', 'flask', 'Mend', more ? '' : 'gap', String(s.potions));
      if (s.canEagle) more += slot('F', 'eagle', 'Eagle', more ? '' : 'gap');
      this.el.bar.innerHTML = h + more;
      this.last.bcd0 = this.last.bcd1 = -1;
    }
    for (let i = 0; i < 2; i++) {
      const k = s.skills[i];
      const e = this.el.bar.querySelector<HTMLElement>('.sk' + i);
      if (!k || !e) continue;
      const deg = k.max > 0 ? Math.round((k.cd / k.max) * 360) : 0;
      if (this.put('bcd' + i, deg)) (e.querySelector('.cd') as HTMLElement).style.setProperty('--cd', deg + 'deg');
      e.classList.toggle('dim', !k.ok && deg === 0);
    }
  }
}
