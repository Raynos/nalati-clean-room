// Things to find (order 5.9; V2-PLAN P6, "Finding things"). Every one of V1's finds keeps its place and is given
// its meaning and at least two ways to be found; two new kinds join them: things for the wall of your yurt, and
// tunes Saule does not know yet. Data only: the ways are made true in src/play/finds.ts (the horse notices, the
// eagle shows, the snatch, the saddle's height, the low sun) and src/play/director.ts (what is shown when).

/**
 * How a find can be found.
 * - walk: walked up to on foot and taken at the prompt (V1's way)
 * - snatch: picked up from the saddle at a canter, by kokpar's snatch (riding.ts canSnatch)
 * - horse: the horse turns his head to it when the rider passes within his notice (FIND_SENSE.horseR)
 * - eagle: the eagle, soaring, marks it on the map (skylife.ts world marks)
 * - saddle: one of these is seen only from the height of a saddle (FINDS_SADDLE)
 * - sun: one of these is readable only when the low sun rakes the rock, at dawn and dusk (FINDS_LOW_SUN)
 * - climb: it lies at the top of a climb
 */
export type FindWay = 'walk' | 'snatch' | 'horse' | 'eagle' | 'saddle' | 'sun' | 'climb';

export interface FindKind {
  /** what it is called when it is found */
  name: string;
  /** what it means: the line the find says when it is taken */
  meaning: string;
  ways: FindWay[];
}

/** Each kind of find: V1's six and the vistas, and the two new kinds (wall, tune). */
export const FIND_KINDS: Record<string, FindKind> = {
  cache: {
    name: 'Grave gold',
    meaning: 'Gold the riders in red took from a mound. It can be put back, and the dead it was taken from rest.',
    ways: ['walk', 'horse', 'eagle'],
  },
  ribbon: {
    name: 'A wish-ribbon',
    meaning: 'A ribbon the wind took from the pole. Each was tied for someone; tied again, the wish holds.',
    ways: ['walk', 'snatch'],
  },
  petroglyph: {
    name: 'A line of the old song',
    meaning: 'A line of the old song cut in the rock, older than the mounds. Saule knows the tune it goes to.',
    ways: ['walk', 'sun', 'eagle'],
  },
  lamb: {
    name: 'A lost lamb',
    meaning: 'One of Marat\'s lambs, scattered by the wolves at dawn. It is someone\'s whole year.',
    ways: ['walk', 'snatch', 'horse'],
  },
  feather: {
    name: 'An eagle\'s feather',
    meaning: 'A moulted flight feather from the high rocks. A hunter\'s cap carries one for each eagle flown.',
    ways: ['snatch', 'eagle', 'climb'],
  },
  snow_lotus: {
    name: 'Snow lotus',
    meaning: 'The flower of the snow line. Apa Gulzhan makes her strongest draught of it.',
    ways: ['walk', 'climb'],
  },
  vista: {
    name: 'A view',
    meaning: 'The valley as the old riders saw it from here.',
    ways: ['climb', 'saddle'],
  },
  wall: {
    name: 'A thing for your wall',
    meaning: 'Something the valley left in the grass, good enough to hang on the wall of your yurt.',
    ways: ['snatch', 'horse', 'saddle'],
  },
  tune: {
    name: 'A tune',
    meaning: 'A herder\'s tune Saule does not know yet. Bring it home in your head and she will learn it.',
    ways: ['walk', 'horse'],
  },
};

/** What the horse notices, and how near (m); one turn of his head a find. */
export const FIND_SENSE = { horseR: 30, kinds: ['cache', 'lamb', 'wall', 'tune'] } as const;

/** The kinds the snatch takes from the saddle (5.6's snatch; 5.12a's herbs and berries, data/gathering.ts). */
export const SNATCH_KINDS: readonly string[] = ['lamb', 'ribbon', 'feather', 'wall', 'wormwood', 'thyme', 'buckthorn', 'currant'];

/** The kinds the eagle marks when it soars over them. */
export const EAGLE_KINDS: readonly string[] = ['cache', 'petroglyph', 'feather'];

/** Finds seen only from the height of a saddle: hidden from a rider on foot. */
export const FINDS_SADDLE: ReadonlySet<string> = new Set(['wall_2', 'wall_5', 'wall_7']);

/** Petroglyphs readable only when the low sun rakes the rock: dawn and dusk (sky hours LOW_SUN). */
export const FINDS_LOW_SUN: ReadonlySet<string> = new Set(['petroglyph_3', 'petroglyph_6', 'petroglyph_8']);
/** The low sun's hours: from sunrise into the morning, and the evening into sunset. */
export const LOW_SUN: ReadonlyArray<[number, number]> = [[5, 8.5], [17, 20.5]];
export const lowSun = (hour: number): boolean => LOW_SUN.some(([a, b]) => hour >= a && hour < b);
