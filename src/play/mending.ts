// How a rider mends (order 5.12a): the flask (7.16) holds the best thing in the bag that heals, kumis and food and
// Apa Gulzhan's draughts. Pure, so the tests read the same choice the game makes (game.ts drink()).

/** The item the flask pours: the bag's consumable that heals most, or '' when nothing in it heals. */
export function flaskPick(bag: ReadonlyArray<{ item: { id: string; kind: string; heal?: number } }>): string {
  let best = '';
  let heal = 0;
  for (const e of bag) {
    if (e.item.kind === 'consumable' && (e.item.heal ?? 0) > heal) {
      heal = e.item.heal ?? 0;
      best = e.item.id;
    }
  }
  return best;
}
