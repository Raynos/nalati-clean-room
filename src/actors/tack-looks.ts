// The tack your horse wears (order 5.11): what each saddle, bridle and blanket in items.ts looks like on him. The
// horse's own tack is one piece of his body (horse-body.ts), so a look is paint, by slot: the saddle's leather and its
// bosses, the bridle's leather and its studs, the blanket's felt, its border and the pattern under the saddle's skirt.
// A slot with no look is the body's own baked tack (brown leather on red felt with a gold border). Colours are hex.

export interface TackLook {
  /** the saddle's leather, and its bosses (their metal and how much of them, 0 to 1) */
  saddle?: { leather: number; metal?: number; bosses?: number };
  /** the bridle's leather (and the reins'), and its studs */
  bridle?: { leather: number; metal?: number; studs?: number };
  /** the blanket: its field, its border and its pattern (0 plain, 1 ram's horns, 2 diamonds, 3 a snow leopard's spots) */
  blanket?: { field: number; trim: number; pattern: 0 | 1 | 2 | 3 };
}

const SILVER = 0xd6d8dc, GOLD = 0xe2a83a, BRASS = 0xd09a3c;

const SADDLES: Record<string, TackLook['saddle']> = {
  // (saddle_plain is the body's own)
  saddle_red: { leather: 0xb02a1c },
  saddle_silver: { leather: 0x3c2516, metal: SILVER, bosses: 1 },
  saddle_gold: { leather: 0x234f96, metal: GOLD, bosses: 1 },
};
const BRIDLES: Record<string, TackLook['bridle']> = {
  bridle_rope: { leather: 0xb39a68 },
  bridle_brass: { leather: 0x9a2a1c, metal: BRASS, studs: 1 },
  bridle_black: { leather: 0x14110e, metal: 0x8a8a8c, studs: 0.5 },
  bridle_silver: { leather: 0x3c2516, metal: SILVER, studs: 1 },
  bridle_wind: { leather: 0x2c6ec8, metal: SILVER, studs: 1 },
};
const BLANKETS: Record<string, TackLook['blanket']> = {
  blanket_felt: { field: 0xb5a88f, trim: 0x6e5c46, pattern: 0 },
  blanket_red: { field: 0xa8231a, trim: 0xead9ae, pattern: 1 },
  blanket_blue: { field: 0xe8dec2, trim: 0x25509a, pattern: 2 },
  blanket_snow: { field: 0xdedbd0, trim: 0x8b8880, pattern: 3 },
};

/** The look of these three `look` ids (items.ts); an id with no look here leaves its slot as the body has it. */
export function tackLook(saddle?: string, bridle?: string, blanket?: string): TackLook {
  return { saddle: SADDLES[saddle ?? ''], bridle: BRIDLES[bridle ?? ''], blanket: BLANKETS[blanket ?? ''] };
}
