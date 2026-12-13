// Which screen design is up (order 2.12). Three candidate designs, each one
// whole across the HUD, the things under the right thumb, the title and the
// loading screen, are switched by ?layout=1|2|3. With no ?layout the game
// keeps V1's HUD and title until the reviewers have chosen; the loading
// screen is new in every case (V1 had none: appendix A, item 12).
//
// Nothing here knows the painted hand (docs/look/hand): each design's colours
// and materials are its own tokens in css.ts, title.ts and loading.ts.

export type ScreenId = 0 | 1 | 2 | 3;

function read(): ScreenId {
  try {
    const v = new URLSearchParams(location.search).get('layout');
    return v === '1' ? 1 : v === '2' ? 2 : v === '3' ? 3 : 0;
  } catch {
    return 0;
  }
}

/** 0 keeps V1's screens; 1, 2 and 3 are the candidates. */
export const SCREEN: ScreenId = read();

/** One word a design, for the boards and the report. */
export const SCREEN_NAMES = ['V1', 'Felt', 'Brass', 'Tack'] as const;
