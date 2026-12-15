// The quiet HUD (order 2.12; V2-PLAN 8, "The screen", and 5, "Thumbs";
// V2-BUILD 7.16). In the saddle on open ground it shows two readouts, the
// way and the horse, and nothing in the middle of the screen. A thing comes
// up when it is needed and goes when it is not: the rider's health when he is
// hurt, the flask beside the badge, the horse's wind as he spends it, the
// tale's lines when they change; in a fight, who it is with. Five things sit
// under the right thumb and each has its word.
//
// Its look is brass (css.ts), the design the reviewers and Jake chose, and
// where the thumb's things sit is a table (GEO below). It is fed the
// HudState the game fills (src/ui/hud.ts) and answers to its HudApi.
//
// Burst and ease are the rider's own verbs (order 2.5, src/actors/player.ts):
// burst asks for the gallop, and at the gallop is the surge his wind pays
// for; ease brings him back one gait. The burst's place is lit while he
// holds the gallop, and dim on a horse that will not gallop.
//
// The hands (order 2.11a; V2-BUILD 7.16's table): every verb has one place,
// and a phone's places press the same buttons as keys and a pad (src/core/
// input.ts), so the game reads one verb however it came:
//   the arc   strike (held and dragged, a drawn bow); the weapon's move;
//             on foot guard, dodge (held: stay low), jump; in the saddle
//             whistle, ease (held at a stand: get down), burst
//   badge     a tap is the stance ('stance': which of V1's two skills is the
//             weapon's move, until order 3.4's stances); held, the weapon
//             wheel (V1's swap of blade for bow stands for it until 4.7)
//   flask     by the badge, while he is hurt and has one: mend
//   prompt    above the arc: what the world asks, named; on foot with the
//             horse out of reach, the whistle
//   her badge the eagle (order 6.3 casts her and marks)
//   a name    tapped over a person's head, a gesture (order 5.1's riders)
//   a flick   of the looking thumb, the next enemy (src/core/input.ts)
//   the one button, top corner: a tap, map, bag and song; held, the pause
// The holds that are the rider's own (the ease at a stand, the dodge) are
// timed in his body (src/actors/player.ts), the same on all three.

import type { Btn, Input } from '../../core/input.ts';
import type { Bus } from '../../game/contract.ts';
import { drawMiniMap, rewardLine, type HudApi, type HudState, type Layout } from '../hud.ts';
import { icon } from '../icons.ts';
import { QUIET_CSS } from './css.ts';

/** right, bottom, size (CSS px) */
type Spot = [number, number, number];
type Verb = 'move' | 'burst' | 'ease' | 'whistle' | 'guard' | 'dodge' | 'jump';

interface Geo {
  strike: Spot;
  /** the four places round the strike, and which way each one's word hangs */
  slots: [Spot, Spot, Spot, Spot];
  sides: [string, string, string, string];
  badge: Spot;
  flask: Spot;
  /** the prompt's right and bottom */
  prompt: [number, number];
  /** the gait's word and marks: right, bottom */
  gait: [number, number];
  /** the wind's line up the right edge, in a box of `box` px hung from the bottom right corner */
  box: number;
  wind: string;
}

/** (Gate 4, B17) the same words are not said again within this, by anybody, s; a line that came in a fight waits this long */
export const SAY_AGAIN = 300;
export const SAY_HOLD = 8;

const BOX = 270;
// everything on an edge. Two up the right edge over the strike, two along the foot beside it
// (the word of the outer one on the foot stands beside it, the inner one's over it, so the two never meet)
const GEO: Record<'portrait' | 'landscape', Geo> = {
  portrait: {
    strike: [12, 40, 78], slots: [[102, 24, 50], [162, 24, 50], [27, 124, 48], [27, 178, 48]], sides: ['t', 'l', 'l', 'l'],
    badge: [33, 238, 36], flask: [83, 239, 34], prompt: [132, 238], gait: [12, 10], box: BOX, wind: `M${BOX - 12} ${BOX - 124}L${BOX - 12} ${BOX - 226}`,
  },
  landscape: {
    // on its side the outer one on the foot rises a little and its word stands over it, so no word
    // reaches the middle third when a phone's side insets (62 px) move the whole arc in
    strike: [16, 32, 78], slots: [[106, 22, 48], [162, 36, 48], [31, 116, 46], [31, 168, 46]], sides: ['t', 't', 'l', 'l'],
    badge: [36, 226, 36], flask: [86, 227, 34], prompt: [134, 226], gait: [16, 6], box: BOX, wind: `M${BOX - 14} ${BOX - 116}L${BOX - 14} ${BOX - 214}`,
  },
};

/** which verb sits on which of the four places, in the saddle and on foot. The weapon's move keeps its place. */
const PLACES: { saddle: [Verb, Verb, Verb, Verb]; foot: [Verb, Verb, Verb, Verb] } = { saddle: ['move', 'whistle', 'ease', 'burst'], foot: ['move', 'dodge', 'guard', 'jump'] };

const VERBS: Record<Verb, { word: string; icon: string; btns: Btn[] }> = {
  move: { word: 'Move', icon: 'star', btns: ['move'] },
  burst: { word: 'Burst', icon: 'sprint', btns: ['burst'] },
  ease: { word: 'Ease', icon: 'ease', btns: ['ease'] },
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
/** a key's place on a pad (V2-BUILD 7.16): Shift the burst and Space the jump are A; Ctrl the ease and the dodge are B */
const PAD_NAMES: Record<string, string> = { LMB: 'RT', RMB: 'LT', '1': 'RB', Shift: 'A', Space: 'A', Ctrl: 'B', R: 'down', Q: 'Y', H: 'left', F: 'up', E: 'X' };
/**
 * The pad's own glyphs (order 4.7a): the four faces as round buttons, each with its colour and its letter (the letter
 * is the shape beside the colour), the shoulders and triggers as their own tabs, the cross's arms as arrows in a cross.
 */
export function padGlyph(name: string): string {
  if (name === 'A' || name === 'B' || name === 'X' || name === 'Y') return `<b class="pg pg-face pg-${name.toLowerCase()}">${name}</b>`;
  if (name === 'LB' || name === 'RB') return `<b class="pg pg-bumper">${name}</b>`;
  if (name === 'LT' || name === 'RT') return `<b class="pg pg-trigger">${name}</b>`;
  const arm = ({ up: 'M12 3l4 6h-8z', down: 'M12 21l-4-6h8z', left: 'M3 12l6-4v8z', right: 'M21 12l-6 4v-8z' } as Record<string, string>)[name];
  if (arm) return `<b class="pg pg-dpad"><svg viewBox="0 0 24 24"><path class="pg-cross" d="M9 2h6v7h7v6h-7v7H9v-7H2V9h7z"/><path class="pg-arm" d="${arm}"/></svg></b>`;
  return name;
}
/** the bar's key word to the thing it is bound to, so a changed key shows (order 4.7a) */
const BAR_BIND: Record<string, string> = { '1': 'move', Shift: 'run', Ctrl: 'dodge', R: 'whistle', Space: 'jump', Q: 'stance', H: 'mend', F: 'eagle', E: 'use' };
/**
 * A phone's places played with keys and a mouse (Gate 4, B20: a narrow window showed the thumbs' buttons and no
 * keys): each place's key as the bar names it, by its first key's word (BAR_BIND and PAD_NAMES read it).
 */
export const PLACE_KEY: Record<Verb | 'strike' | 'badge' | 'flask', string> = {
  strike: 'LMB', move: '1', burst: 'Shift', ease: 'Ctrl', whistle: 'R', guard: 'RMB', dodge: 'Ctrl', jump: 'Space', badge: 'Q', flask: 'H',
};
/** a step's thing to do, by the bindable id the logic names on its line (logic.ts ObjectiveLine.verb) */
const STEP_BIND: Record<string, string> = { use: 'E', eagle: 'F', target: 'Tab', dodge: 'Ctrl' };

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
  onMenu: ((which: 'quests' | 'bag' | 'map' | 'pause' | 'sheet') => void) | null = null;
  mapImage: HTMLCanvasElement | null = null;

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
  private mode: 'saddle' | 'foot' | '' = '';
  private barMode = '';
  /** seconds the way's lines stay open after the tale changed */
  private wayT = 0;
  private waySig = '';
  private meT = 0;
  private hpWas = Infinity;
  private windWas = 1;
  private windT = 0;
  private promptBtn: Btn = 'interact';
  private popT = 0;
  /** places bound so far: each with a hold is its own source of the input's */
  private places = 0;
  /** a key has been pressed since the last touch */
  private keyed = false;
  private coarse = false;

  constructor(parent: HTMLElement, input: Input, bus: Bus) {
    this.input = input;
    if (!document.getElementById('qh-css')) {
      const st = document.createElement('style');
      st.id = 'qh-css';
      st.textContent = QUIET_CSS;
      document.head.appendChild(st);
    }
    const root = document.createElement('div');
    root.className = 'qh';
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
      <div class="q-me" data-k="me" data-readout="rider"><div class="q-mh"><b class="q-mn">Rider of Aq Bulaq</b><span class="q-mv" data-k="hpv"></span></div><div class="q-hp"><i data-k="hp"></i></div><div class="q-br" data-k="brw"><i data-k="br"></i></div></div>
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
      <div class="q-arc" data-k="arc"></div>
      <div class="q-prompt" data-k="prompt"><span class="key"></span><span class="txt"></span></div>
      <div class="q-eagle off" data-k="eagle">${icon('eagle')}</div>
      <div class="q-menu" data-k="menu">${icon('bag')}<i class="pip"></i></div>
      <div class="q-wheel" data-k="wheel"></div>
      <div class="q-chat" data-k="chat"></div>
      <div class="q-pop" data-k="pop">
        <button data-m="map">${icon('map')}Map<kbd>M</kbd></button>
        <button data-m="bag">${icon('bag')}Bag<kbd>B</kbd><i class="pip"></i></button>
        <button data-m="quests">${icon('scroll')}Song<kbd>J</kbd><i class="pip"></i></button>
        <button data-m="sheet">${icon('horse')}Rider<kbd>K</kbd></button>
        <button data-m="pause">${icon('pause')}Rest<kbd>Esc</kbd></button>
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
      el.innerHTML = `${ico(ic)}<i class="cd"></i><em class="lbl">${word}</em><kbd class="k"></kbd>`;
      arcEl.appendChild(el);
      return { el, ic: el.querySelector('.ic') as HTMLElement, cd: el.querySelector('.cd') as HTMLElement, lbl: el.querySelector('.lbl') as HTMLElement, icon: ic, word, verb };
    };
    this.strike = mk('strike', 'sabre', 'Strike', 'strike');
    this.bind(this.strike.el, () => ['attack', 'fire']);
    for (let i = 0; i < 4; i++) {
      const k = mk('', 'star', '', 'move');
      this.keys.push(k);
      this.bind(k.el, () => this.press(k));
    }
    this.badge = mk('q-badge', 'sabre', '', 'strike');
    this.badge.lbl.remove();
    this.badge.el.insertAdjacentHTML('beforeend', '<span class="st"><i></i><i></i></span>');
    this.bind(this.badge.el, () => [], () => this.input.tap('swap'), () => this.input.tap('stance'));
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
      this.input.tap(this.promptBtn);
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
    // a side job or a bounty handed in has its own card (src/ui/menus.ts, the job card); the tale keeps the banner
    bus.on('quest:done', (e) => {
      if (e.quest.kind !== 'side' && e.quest.kind !== 'bounty') this.banner('Quest Complete', e.quest.title, rewardLine(e.quest, e.xp), true);
    });
    bus.on('level:up', (e) => this.banner('The steppe remembers you', `Level ${e.level}`, `Health ${e.stats.maxHp} · Stamina ${e.stats.maxStamina}`, true));
    bus.on('toast', (e) => this.feed(e.text, e.tone === 'warn' ? 'skull' : e.tone === 'lore' ? 'scroll' : 'dot', e.tone === 'good' ? 'fine' : e.tone === 'warn' ? 'legendary' : ''));

    // a key pressed on a touch screen's page (a keyboard cover, a narrow desktop window) puts the keys on the places;
    // a finger takes them off again (input.touch is the input's own word for the last device)
    window.addEventListener('keydown', () => (this.keyed = true));
    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse') this.keyed = false;
    }, { capture: true });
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
    // a place with a hold is a tap-and-hold source of the input's, timed as Q and Y are (src/core/input.ts)
    const src = 'hud' + ++this.places;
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
      if (onHold) this.input.holdDown(src, () => onTap?.(), onHold);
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
      if (onHold) this.input.holdUp(src, e.type !== 'pointerup');
      else if (e.type === 'pointerup') onTap?.();
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  /** what a place on the arc presses, and holds while the thumb stays down */
  private press(k: Key): Btn[] {
    return k.verb === 'strike' ? ['attack', 'fire'] : VERBS[k.verb].btns;
  }

  // ---------------------------------------------------------------- layout

  private probe: HTMLElement | null = null;
  /** the page's safe-area insets in px, as the phone's browser gives them to env() */
  private insets(): { top: number; right: number; bottom: number; left: number } {
    if (!this.probe) {
      const d = document.createElement('div');
      d.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;'
        + 'padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
      this.root.appendChild(d);
      this.probe = d;
    }
    const c = getComputedStyle(this.probe);
    const n = (v: string): number => parseFloat(v) || 0;
    return { top: n(c.paddingTop), right: n(c.paddingRight), bottom: n(c.paddingBottom), left: n(c.paddingLeft) };
  }

  /** The touch buttons' scale and the left-handed mirror (order 4.7a). */
  private hands = { scale: 1, lefty: false };
  setHands(scale: number, lefty: boolean): void {
    this.hands = { scale: Number.isFinite(scale) ? Math.min(1.6, Math.max(0.6, scale)) : 1, lefty };
    set(this.root, 'lefty', lefty ? '1' : '0');
    this.relayout();
  }

  relayout(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    const phone = Math.min(w, h) < 560 || coarse;
    this.coarse = coarse;
    this.layout = phone ? (w > h ? 'landscape' : 'portrait') : 'desktop';
    set(this.root, 'layout', this.layout);
    set(this.root, 'touch', phone ? '1' : '0');
    if (this.layout !== 'desktop') {
      const g = GEO[this.layout];
      // A phone's insets eat the table's own margin first (the gait's word, the lowest and outermost
      // thing, ends up on the inset's edge), and the rest lifts. Upright, the column over the strike
      // is then drawn a little smaller if it would reach the middle third: nothing is there on a ride.
      const ins = this.insets();
      const lr = Math.max(0, ins.right - g.gait[0]);
      const lb = Math.max(0, ins.bottom - g.gait[1]);
      const top = g.badge[1] + g.badge[2] * 1.21; // the badge is a turned square: its corner stands a fifth higher
      const sc = this.hands.scale;
      const k = (this.layout === 'portrait' ? Math.min(1, (h / 3 - 4 - lb) / (top * sc)) : 1) * sc;
      const px = (n: number): string => Math.round(n * 10) / 10 + 'px';
      // left-handed, the buttons stand in the bottom-left corner as they would in the right, mirrored
      const R = this.hands.lefty ? 'left' : 'right', O = this.hands.lefty ? 'right' : 'left';
      const put = (el: HTMLElement, [r, b, s]: Spot): void => {
        const st = el.style;
        st[O] = '';
        st[R] = px(lr + r * k);
        st.bottom = px(lb + b * k);
        st.width = st.height = px(s * k);
        st.fontSize = px(s * k);
      };
      put(this.strike.el, g.strike);
      this.keys.forEach((k, i) => {
        put(k.el, g.slots[i]);
        set(k.el, 'side', this.hands.lefty && g.sides[i] === 'l' ? 'r' : g.sides[i]);
      });
      put(this.badge.el, g.badge);
      put(this.flask.el, g.flask);
      const ps = this.el.prompt.style;
      ps.left = ps.right = ps.transform = '';
      ps[R] = px(lr + g.prompt[0] * k);
      ps.bottom = px(lb + g.prompt[1] * k);
      const hs = this.el.horse.style;
      hs[O] = '';
      hs[R] = px(lr);
      hs.bottom = px(lb);
      hs.width = hs.height = g.box + 'px';
      const svg = this.el.windsvg;
      svg.setAttribute('width', String(g.box));
      svg.setAttribute('height', String(g.box));
      svg.setAttribute('viewBox', `0 0 ${g.box} ${g.box}`);
      // the wind's line runs beside the column, so it is drawn to the column's scale
      const wind = k === 1 ? g.wind : g.wind.replace(/(\d+(?:\.\d+)?) (\d+(?:\.\d+)?)/g, (_, x, y) => `${x} ${(g.box - (g.box - Number(y)) * k).toFixed(1)}`);
      svg.querySelectorAll('path').forEach((p) => p.setAttribute('d', wind));
      const gs = this.el.gait.style;
      gs[O] = '';
      gs[R] = g.gait[0] + 'px';
      gs.bottom = g.gait[1] + 'px';
    } else {
      for (const k of ['left', 'right', 'bottom', 'width', 'height'] as const) this.el.horse.style[k] = '';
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

  private chatLines: Array<{ who: string; text: string; t: number }> = [];
  /**
   * A line of chat (order 4.7): the riders' answers and greetings, and what the valley says to the rider. A desktop
   * keeps the last six over its minimap, fading when nothing has been said for a while; a phone shows the newest
   * one for a moment in the feed's place.
   */
  say(who: string, text: string): void {
    // (Gate 4, B17) no line is said in a fight or a bout: it waits a moment for the fight to end, and goes unsaid if it
    // does not; and the same words are not said twice within SAY_AGAIN, by anybody
    const now = this.clock;
    if (this.fightNow || this.boutNow()) {
      this.held = this.held.filter((h) => now - h.at < SAY_HOLD && h.text !== text);
      this.held.push({ who, text, at: now });
      return;
    }
    for (const [t, at] of this.saidAt) if (now - at >= SAY_AGAIN) this.saidAt.delete(t);
    if (this.saidAt.has(text)) return;
    this.saidAt.set(text, now);
    this.chatLines.push({ who, text, t: 0 });
    if (this.chatLines.length > 6) this.chatLines.shift();
    const el = this.el.chat;
    el.innerHTML = this.chatLines.map((l) => `<div class="ln"><b>${esc(l.who)}</b> ${esc(l.text)}</div>`).join('');
    el.classList.add('on');
    this.chatT = 12;
    this.stackT = 0;
  }
  private chatT = 0;
  /** seconds the HUD has run (update's dt), the clock the lines are held and spent by */
  private clock = 0;
  private fightNow = false;
  /** lines that came in a fight, said when it ends if it ends soon enough */
  private held: Array<{ who: string; text: string; at: number }> = [];
  /** the words said, and when, by anybody (SAY_AGAIN) */
  private saidAt = new Map<string, number>();
  /** a race or kokpar is being ridden: its readout is up (src/play/ridingviews.ts) */
  private boutNow(): boolean {
    return !!document.querySelector('.rd-top.on');
  }

  /** a slice of the weapon wheel tapped: its place in the list */
  onWheel: ((i: number) => void) | null = null;
  /** the pointer come over a slice: its place in the list (lit, taken when the hold ends) */
  onWheelAim: ((i: number) => void) | null = null;
  private wheelKey = '';
  /**
   * The weapon wheel (order 4.7): every weapon the rider carries round a ring at the middle of the screen, the
   * one lit to be taken when the hold ends (its name under the ring), the one in hand ringed. null puts it away.
   */
  wheel(list: Array<{ id: string; icon: string; name: string; cur: boolean }> | null, lit: number): void {
    const el = this.el.wheel;
    if (!list) {
      if (this.wheelKey) {
        this.wheelKey = '';
        el.classList.remove('on');
      }
      return;
    }
    const key = list.map((w) => w.id + (w.cur ? '*' : '')).join(',');
    if (key !== this.wheelKey) {
      this.wheelKey = key;
      const n = list.length;
      el.innerHTML = list.map((w, i) => {
        const a = (i / n) * Math.PI * 2 - Math.PI / 2;
        return `<button class="wh-s${w.cur ? ' cur' : ''}" data-i="${i}" data-id="${w.id}" style="left:calc(50% + ${(Math.cos(a) * 92).toFixed(1)}px);top:calc(50% + ${(Math.sin(a) * 92).toFixed(1)}px)">${w.icon}</button>`;
      }).join('') + '<div class="wh-n"><b></b><i></i></div>';
      el.querySelectorAll<HTMLElement>('.wh-s').forEach((b) => b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.onWheel?.(Number(b.dataset.i));
      }));
      // a mouse's pointer over a slice lights it (Gate 4, Codex B12: the pointer crossed the icons and nothing lit)
      el.querySelectorAll<HTMLElement>('.wh-s').forEach((b) => b.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'mouse') this.onWheelAim?.(Number(b.dataset.i));
      }));
    }
    el.classList.add('on');
    el.querySelectorAll('.wh-s').forEach((b, i) => b.classList.toggle('lit', i === lit));
    const w = list[lit];
    (el.querySelector('.wh-n b') as HTMLElement).textContent = w ? w.name : '';
    (el.querySelector('.wh-n i') as HTMLElement).textContent = w ? (w.cur ? 'In hand' : 'Let go to take it') : '';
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
    this.clock += dt;
    if (this.chatT > 0 && (this.chatT -= dt) <= 0) this.el.chat.classList.remove('on');
    if (this.held.length && !(s.inCombat || s.boss || s.target) && !this.boutNow()) {
      const held = this.held.filter((h) => this.clock - h.at < SAY_HOLD);
      this.held = [];
      this.fightNow = false;
      for (const h of held) this.say(h.who, h.text);
    }
    const root = this.root;
    const el = this.el;
    root.classList.toggle('hide', s.hidden);
    const fp = s.firstPerson;
    const desktop = this.layout === 'desktop';
    const fight = s.inCombat || !!s.boss || !!s.target;
    this.fightNow = fight;
    // a fight that begins takes the line being read off the screen (Gate 4, B17: no chat in a fight)
    if (fight && this.chatT > 0) {
      this.chatT = 0;
      this.el.chat.classList.remove('on');
    }
    const mode = s.mounted ? 'saddle' : 'foot';
    const pad = this.input.padLast;
    // a phone's places played with keys or a pad name them, as the bar does (Gate 4, B20)
    const keysOn = !desktop && (pad || (!this.input.touch && (!this.coarse || this.keyed)));
    set(root, 'keys', keysOn ? '1' : '0');
    // a step that asks for a thing names its key where keys are played (Gate 4, B20: Tab was found in the pause panel)
    const stepKeys = !pad && (desktop || keysOn);
    set(root, 'view', fp ? 'fp' : 'tp');
    set(root, 'mode', mode);
    set(root, 'fight', fight ? '1' : '0');
    // the open ride: in the saddle, nothing turned on the rider
    set(root, 'quiet', s.mounted && !fight ? '1' : '0');
    // (in the saddle at all: a desk's fight bar stands aside of the horse, css.ts)
    set(root, 'mounted', s.mounted ? '1' : '0');

    // ---- the way
    const q = s.quest;
    const sig = q ? q.kind + '|' + q.title + '|' + q.lines.map((l) => l.text + l.have + (l.done ? 'x' : '')).join('|') + stepKeys + this.input.bindsRev : '';
    if (sig !== this.waySig) {
      // the step's words are new (a load, or a move's or a drive's own line, which no quest event tells): they are
      // opened as a new step is (Gate 4, Codex move-down: the compass said "Here" for five minutes and the line that
      // said to rope the loads was never shown)
      const words = (v: string): string => v.replace(/\d+/g, '');
      if (q && words(sig) !== words(this.waySig)) this.wayT = Math.max(this.wayT, 7);
      this.waySig = sig;
      el.wtitle.textContent = q ? q.title : '';
      const kb = (l: { verb?: string; done: boolean }): string => {
        const k = stepKeys && !l.done && l.verb ? this.input.keyFor(l.verb) || STEP_BIND[l.verb] : '';
        return k ? `<kbd>${esc(k)}</kbd>` : '';
      };
      el.wlines.innerHTML = q ? q.lines.map((l) => `<div class="${l.done ? 'done' : ''}">${esc(l.text)}${l.need > 1 ? `<em>${l.have}/${l.need}</em>` : ''}${kb(l)}</div>`).join('') : '';
      this.last.wd = -2;
    }
    // (not spent while the HUD is hidden: under the title card at a load, in a talk, in a menu)
    if (this.wayT > 0 && !s.hidden) this.wayT -= dt;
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
    // on an open ride the screen has two readouts, the way and the horse (Gate 4, B21): his own plate comes up as he
    // is hit, and stays while he is low, but a ride with a scratch on him does not carry it
    const hit = s.hp < this.hpWas - 0.5;
    this.hpWas = s.hp;
    if (fight || (s.mounted ? hit || s.hp < s.maxHp * 0.3 : hurt)) this.meT = 3;
    else if (this.meT > 0) this.meT -= dt;
    const meOn = this.meT > 0;
    if (this.put('meOn', meOn)) el.me.classList.toggle('on', meOn);
    this.scale(el.hp, 'hp', s.hp / s.maxHp);
    // his own numbers as V1's frame writes them (src/ui/hud.ts), beside his name: the plate says whose it is
    const hpv = `${Math.ceil(s.hp)} / ${Math.round(s.maxHp)}`;
    if (this.put('hpv', hpv)) el.hpv.textContent = hpv;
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
    let pBtn: Btn = p?.btn ?? 'interact';
    if (!p && !s.mounted && s.canRide && s.horseAction === 'whistle' && !fight) {
      p = { icon: 'whistle', text: s.horseName ? 'Whistle for ' + s.horseName : 'Whistle' };
      pBtn = 'whistle';
    }
    this.promptBtn = pBtn;
    // its key on a desktop, or the pad's button when a pad is being played (Down for the whistle, LT for the hold,
    // X for the rest)
    if (this.put('prompt', p ? p.icon + p.text + pBtn + desktop + pad + keysOn : '')) {
      el.prompt.classList.toggle('on', !!p);
      if (p) {
        const hold = pBtn === 'block';
        (el.prompt.querySelector('.key') as HTMLElement).innerHTML = pad ? padGlyph(pBtn === 'whistle' ? 'down' : hold ? 'LT' : 'X')
          : desktop || keysOn ? `<span>${hold ? this.input.keyFor('dodge') || 'Ctrl' : this.input.keyFor(pBtn === 'whistle' ? 'whistle' : 'use') || (pBtn === 'whistle' ? 'R' : 'E')}</span>` : icon(p.icon);
        (el.prompt.querySelector('.txt') as HTMLElement).textContent = p.text;
      }
    }

    // ---- what is in hand, and which move
    const mainIc = fp || s.hand === 'ranged' ? s.rangedIcon : s.meleeIcon;
    const stance = s.skills[s.stance] ? s.stance : 0;
    const sk = s.skills[stance];
    const flaskOn = s.potions > 0 && s.hp < s.maxHp * 0.995;

    if (!desktop) {
      if (this.mode !== mode) {
        this.mode = mode;
        const verbs = PLACES[mode];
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
          k.el.classList.toggle('dim', k.verb === 'burst' && !s.gallops);
          if (this.put('cd' + k.verb, 0)) k.cd.style.setProperty('--cd', '0deg');
          k.el.classList.toggle('held', k.verb === 'burst' && s.holding);
        }
      }
      this.keyLook(this.badge, mainIc, '');
      const two = !!(s.skills[0] && s.skills[1]);
      if (this.put('st', (two ? 2 : 0) + stance)) {
        const st = this.badge.el.querySelector('.st') as HTMLElement;
        st.style.display = two ? '' : 'none';
        st.querySelectorAll('i').forEach((e, i) => e.classList.toggle('on', i === stance));
      }
      if (keysOn && this.put('kbd', mode + pad + this.input.bindsRev + this.keys.map((k) => k.verb).join())) {
        const K = (key: string): string => (pad ? padGlyph(PAD_NAMES[key] ?? key) : esc(BAR_BIND[key] ? this.input.keyFor(BAR_BIND[key]) || key : key));
        const cap = (k: Key, place: keyof typeof PLACE_KEY): void => {
          (k.el.querySelector('kbd.k') as HTMLElement).innerHTML = K(PLACE_KEY[place]);
        };
        cap(this.strike, 'strike');
        for (const k of this.keys) cap(k, k.verb as Verb);
        cap(this.badge, 'badge');
        cap(this.flask, 'flask');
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

    // ---- the large moments, one at a time; while the HUD is hidden (the title card, a talk, a menu, a fade) they wait
    // their turn instead of being taken off unseen (every banner said at a load was lost under the title)
    if (this.bannerT > 0) this.bannerT -= dt;
    else if (this.banners.length && !s.hidden) {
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
        // (its slot in the top's stack at once, not at the stack's next look)
        this.stackT = 0;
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

    // ---- the minimap, where it shows: a desktop's, and a phone's smaller one at camp (order 4.7), never on an open ride
    if (root.dataset.quiet === '0' && (desktop || root.dataset.fight === '0')) {
      if (this.put('clock', s.clock)) el.clock.textContent = s.clock;
      this.mapT -= dt;
      if (this.mapT <= 0) {
        this.mapT = 0.05;
        drawMiniMap(this.mapCtx, this.mapCv.width, 80, s, this.mapImage);
      }
    }

    // ---- the top's one stack
    if ((this.stackT -= dt) <= 0) {
      this.stackT = 0.1;
      this.stack();
    }
  }

  private stackT = 0;
  /**
   * What shows under the way at the top is one stack, laid out ten times a second: the rider's own plate (a phone's,
   * out of a fight), the feed's lines, the newest chat (a phone's), a job's card, and the large moment's banner, in
   * that order, each in its own slot under the one before. One that would run under the minimap or the target frame
   * goes below it. Nothing is drawn over anything (Gate 4, B21: speaker lines and "Wolves slain 5/6" were printed
   * over his name and health). Upright, the stack stays in the top third: what would reach the middle third is
   * left out, the feed first, then the chat (B21: a ride's middle third is clear). A desktop's top stands side by
   * side, each thing pushed down only by what is over its own columns, and its chat over the minimap sheds its
   * history before it reaches the way or the feed (8.10 Gate 4).
   * A race's or kokpar's readout (src/play/ridingviews.ts) is the way while it is ridden: the way gives it its place.
   */
  private stack(): void {
    const root = this.root, el = this.el, desktop = this.layout === 'desktop';
    const box = (e: Element | null): DOMRect | null => {
      if (!e) return null;
      const cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden') return null;
      const r = e.getBoundingClientRect();
      return r.width > 1 && r.height > 1 ? r : null;
    };
    const R = root.getBoundingClientRect();
    const meets = (a: DOMRect, b: DOMRect): boolean => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
    // the target frame has the top in a fight: the way gives it its place (its box is measured hidden or not)
    const tgt = el.target.classList.contains('on') ? box(el.target) : null;
    const bout = box(document.querySelector('.rd-top.on'));
    el.way.classList.toggle('yield', !!bout || (!!tgt && meets(tgt, el.way.getBoundingClientRect())));
    const way = el.way.classList.contains('yield') ? bout : box(el.way);
    let top0 = way ? way.bottom + 10 : R.top + 16;
    // his plate is first under the way where the stylesheet puts it at the top (a phone's, out of a fight)
    const meTop = !desktop && root.dataset.fight !== '1';
    if (!meTop) el.me.style.top = '';
    let me: DOMRect | null = null;
    if (meTop && el.me.classList.contains('on')) {
      el.me.style.top = `${Math.round(top0 - R.top)}px`;
      me = el.me.getBoundingClientRect();
      top0 += el.me.offsetHeight + 8;
    }
    // a phone's minimap stands under the way, and under his plate, when they reach down to it
    // (a desktop's minimap and chat stand where the stylesheet puts them: a phone's places are not kept when the page widens)
    if (desktop) el.map.style.top = el.chat.style.top = '';
    else {
      el.map.style.top = '';
      const m = el.map.getBoundingClientRect();
      const over = [way, me].filter((b): b is DOMRect => !!b && meets(m, b));
      if (over.length) el.map.style.top = `${Math.round(Math.max(...over.map((b) => b.bottom)) + 8 - R.top)}px`;
    }
    const blocks = [Number(getComputedStyle(el.map).opacity) > 0.05 ? box(el.map) : null, el.target.classList.contains('on') ? box(el.target) : null].filter((b): b is DOMRect => !!b);
    const job = document.querySelector<HTMLElement>('.mn .job.on');
    const items: HTMLElement[] = [];
    if (el.feed.childElementCount) items.push(el.feed);
    if (!desktop && el.chat.classList.contains('on')) items.push(el.chat);
    if (job) items.push(job);
    // (the banner's slot is kept while its own animation runs, on the page's clock)
    if (this.bannerT > 0 || el.banner.getAnimations().some((an) => an.playState === 'running')) items.push(el.banner);
    // upright, the top third is the stack's; the feed goes first, then the chat
    const limit = this.layout === 'portrait' ? R.top + R.height / 3 : Infinity;
    const out = new Set<HTMLElement>();
    // A desktop's top stands side by side: the way and the feed at the left, the target frame, a job's card and the
    // banner in the middle. Each is pushed down only by what stands over its own columns (the banner was stacked
    // under the feed's lines at the far left and so stood in the middle third in a fight: 8.10 Gate 4, "THE SHEPHERDS
    // RAMP"). One that would still reach the middle third starts again at the very top, under what is over it there.
    if (desktop) {
      const third = R.top + R.height / 3;
      const placed = [way, me].filter((b): b is DOMRect => !!b);
      for (const e of items) {
        const parent = (e.offsetParent ?? root).getBoundingClientRect();
        e.style.top = `${Math.round(top0 - parent.top)}px`;
        const r = e.getBoundingClientRect(), h = e.offsetHeight;
        const fit = (from: number): number => {
          let y = from;
          for (let moved = true; moved;) {
            moved = false;
            for (const b of [...blocks, ...placed]) {
              if (r.left < b.right && r.right > b.left && y < b.bottom && y + h > b.top) {
                y = b.bottom + 8;
                moved = true;
              }
            }
          }
          return y;
        };
        let y = fit(top0);
        if (y + h > third) y = Math.min(y, fit(R.top + 16));
        e.style.top = `${Math.round(y - parent.top)}px`;
        placed.push(new DOMRect(r.left, y, r.width, h));
      }
    }
    for (let pass = 0; pass < 3 && !desktop; pass++) {
      let y = top0;
      for (const e of items) {
        if (out.has(e)) continue;
        const parent = (e.offsetParent ?? root).getBoundingClientRect();
        e.style.top = `${Math.round(y - parent.top)}px`;
        let r = e.getBoundingClientRect();
        // (a fading-in banner or card is moved by its own transform: its slot is its laid-out box)
        const top = y, h = (e as HTMLElement).offsetHeight;
        for (const b of blocks) {
          if (r.left < b.right && r.right > b.left && top < b.bottom && top + h > b.top) {
            y = b.bottom + 8;
            e.style.top = `${Math.round(y - parent.top)}px`;
            r = e.getBoundingClientRect();
          }
        }
        y += h + 8;
      }
      if (y - 8 <= limit) break;
      const drop = [el.feed, el.chat].find((e) => items.includes(e) && !out.has(e));
      if (!drop) break;
      out.add(drop);
    }
    // a desktop's chat stands over its minimap and grows up from it: on a short window its six lines ran up over the
    // way and the feed (8.10 Gate 4: below about 600 px). Its history goes first, the oldest line first; the newest
    // line stays while there is room for it between them and the map, and none is shown when there is not
    if (desktop) {
      const lines = Array.from(el.chat.children) as HTMLElement[];
      for (const l of lines) if (l.style.display) l.style.display = '';
      if (el.chat.classList.contains('on')) {
        const near = [way, box(el.feed), job ? box(job) : null, items.includes(el.banner) ? box(el.banner) : null, box(el.map)]
          .filter((b): b is DOMRect => !!b);
        const clash = (): boolean => {
          const c = el.chat.getBoundingClientRect();
          return near.some((b) => meets(c, b));
        };
        for (let n = 0; n < lines.length - 1 && clash(); n++) lines[n].style.display = 'none';
        if (clash()) out.add(el.chat);
      }
    }
    for (const e of [el.feed, el.chat]) {
      const v = out.has(e) ? 'hidden' : '';
      if (e.style.visibility !== v) e.style.visibility = v;
    }
  }

  /** A desktop's bar: what the hands have here, each with its key and its word. V1's keys (src/core/input.ts). */
  private bar(s: HudState, mode: string, mainIc: string, flaskOn: boolean): void {
    const fp = s.firstPerson;
    const pad = this.input.padLast;
    const sig = [mode, mainIc, fp, s.skills[0]?.icon ?? '', s.skills[1]?.icon ?? '', s.stance, s.canRide, s.canEagle, s.canMelee && s.canRanged, flaskOn, s.potions, s.hand, pad, this.input.bindsRev].join('|');
    if (this.barMode !== sig) {
      this.barMode = sig;
      // with a pad in hand each place names its button (7.16's names; order 4.7a draws the pad's own glyphs)
      const K = (key: string): string => (pad ? padGlyph(PAD_NAMES[key] ?? key) : BAR_BIND[key] ? this.input.keyFor(BAR_BIND[key]) || key : key);
      const slot = (key: string, ic: string, word: string, cls = '', n = ''): string =>
        `<div class="slot ${cls}">${ico(ic)}<i class="cd"></i><kbd>${K(key)}</kbd><em class="lbl">${word}</em>${n ? `<span class="n">${n}</span>` : ''}</div>`;
      let h = slot('LMB', mainIc, s.hand === 'ranged' || fp ? 'Loose' : 'Strike', 'strike');
      // 1 is the weapon's move, the stance's (7.16); Q puts the other one there
      const st = s.skills[s.stance] ? s.stance : 0;
      const k = s.skills[st];
      if (k) h += slot('1', k.icon, STANCE[k.icon] ?? 'Move', 'sk' + st);
      if (mode === 'saddle') h += slot('Shift', 'sprint', 'Burst', 'gap') + slot('Ctrl', 'ease', 'Ease') + slot('R', 'whistle', 'Whistle');
      else h += slot('RMB', fp ? 'aim' : 'shield', fp ? 'Steady' : 'Guard', 'gap') + slot('Ctrl', 'dodge', 'Dodge') + slot('Space', 'jump', 'Jump');
      let more = '';
      const other = s.skills[1 - st];
      if (s.skills[0] && s.skills[1] && other) more += slot('Q', other.icon, 'Stance', more ? '' : 'gap');
      else if (s.canMelee && s.canRanged) more += slot('Q', s.hand === 'ranged' ? s.meleeIcon : s.rangedIcon, 'Weapon', more ? '' : 'gap');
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
