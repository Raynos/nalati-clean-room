// The ten riders (order 5.1; V2-PLAN 6, "Other riders"): riders from other camps who share the valley. They come
// in by the four roads, take work from the board, ride the races, sit at the fire, and leave. Each is the one
// human in a coat of his own on the one horse in a coat and marks of its own, so the ten can be told apart at
// 20 m. They answer the player's four gestures, and at a call one of them holds the flank the player leaves.
//
// Words: written as one batch for the words lane (there is none). A line is a few words, said once.

/** The four roads, by their ids in src/world/layout.ts. */
export type RoadId = 'south' | 'north' | 'east' | 'west';
/** The player's four gestures (V2-BUILD 7.16: tap a rider's name, or hold it; G; the pad's Right). */
export type GestureKind = 'greet' | 'thanks' | 'point' | 'whip';
export const GESTURES: GestureKind[] = ['greet', 'thanks', 'point', 'whip'];

export interface RiderHorse {
  name: string;
  /** coat, points (mane, tail and legs) and how much white he carries, 0..1 (horse-body.ts HorseCoat) */
  coat: number;
  points: number;
  white: number;
  /** which white: the same `white` reads as a star, a blaze or socks by this (0..1) */
  seed: number;
  /** what the coat is called, for the board */
  says: string;
}

export interface RiderDef {
  id: string;
  name: string;
  /** his camp, as his name tag's second line */
  title: string;
  road: RoadId;
  /** the built body (public/bodies/<file>.glb) and the cloth of that file he wears (its own when none) */
  body: { file: string; cloth?: string };
  /** V1's figure in his colours, for when he is far, or his body cannot be read */
  look: { coat: number; trim: number; sash: number; hat: 'fur' | 'kalpak'; hatColor: number; hatTrim: number; beard?: number; bulk?: number };
  horse: RiderHorse;
  /** where his work from the board takes him (x, z): open ground by a road */
  work: { x: number; z: number; what: string };
  /** which race of the day he rides (0 the morning's, 1 the afternoon's), or none */
  race: 0 | 1 | null;
  /** the hour he sets out from his camp, beyond the valley's edge */
  out: number;
  /** what he says back to each gesture */
  says: Record<GestureKind, string>;
  /** what he calls as he takes the flank the player is not on, at a call */
  flank: string;
}

export const RIDERS: RiderDef[] = [
  {
    id: 'erzhan', name: 'Erzhan', title: 'of the Kerey, from the river', road: 'south',
    body: { file: 'far-rider' },
    look: { coat: 0x8a2a1e, trim: 0x2a1e18, sash: 0x2a1e18, hat: 'fur', hatColor: 0x6a3a22, hatTrim: 0x8a6a48, beard: 1 },
    horse: { name: 'Qula', coat: 0x9c8468, points: 0x2a2018, white: 0, seed: 0.1, says: 'dun, black points, no white' },
    work: { x: -22, z: 150, what: 'the river meadow' },
    race: 1, out: 4.6,
    says: { greet: 'Peace to you. The water is good here.', thanks: 'It was nothing. Ride well.', point: 'I see it. I will look.', whip: 'Ha! After noon, at the sprint.' },
    flank: 'I will take the far side!',
  },
  {
    id: 'baurzhan', name: 'Baurzhan', title: 'of the Naiman, from the pass', road: 'north',
    body: { file: 'racer' },
    look: { coat: 0x2f4a6e, trim: 0xd8a83a, sash: 0xa8281e, hat: 'fur', hatColor: 0x2f4a6e, hatTrim: 0x6a4a30 },
    horse: { name: 'Aqboz', coat: 0xd8d6d0, points: 0x8a8886, white: 0, seed: 0.3, says: 'grey gone white' },
    work: { x: -4, z: -100, what: 'the Panlong flocks' },
    race: 0, out: 5.2,
    says: { greet: 'Salem! You ride early.', thanks: 'Keep it. You would do the same.', point: 'There? Good eyes.', whip: 'Aqboz has heard you. Tomorrow.' },
    flank: 'The other flank is mine!',
  },
  {
    id: 'serik', name: 'Serik', title: 'of the Argyn, from the Kings Road', road: 'east',
    body: { file: 'racer', cloth: 'coat_white' },
    look: { coat: 0xe8e0cc, trim: 0x8a2a1e, sash: 0x2f4a6e, hat: 'fur', hatColor: 0xe8e0cc, hatTrim: 0x7a5a3a },
    horse: { name: 'Qaraker', coat: 0x1c1a1b, points: 0x0a0909, white: 0.45, seed: 0.62, says: 'black, a star and white socks' },
    work: { x: 118, z: 4, what: 'the caravans on the Kings Road' },
    race: 0, out: 5.0,
    says: { greet: 'Salem. The road was quiet.', thanks: 'Rakhmet to you too.', point: 'Raiders? I will ride that way.', whip: 'Qaraker is black and fast. Come and see.' },
    flank: 'I have this side. Go!',
  },
  {
    id: 'nurbol', name: 'Nurbol', title: 'of the Alban, from the wolf country', road: 'west',
    body: { file: 'kokpar', cloth: 'rider_ochre' },
    look: { coat: 0xc8902a, trim: 0x1a1614, sash: 0x1a1614, hat: 'fur', hatColor: 0x1a1614, hatTrim: 0x6a4a30, beard: 1, bulk: 1.1 },
    horse: { name: 'Jiren', coat: 0x9a5a2c, points: 0x8a5028, white: 0.8, seed: 0.2, says: 'chestnut, a broad blaze' },
    work: { x: -74, z: 100, what: 'the kokpar field' },
    race: 1, out: 5.6,
    says: { greet: 'Ho! Still on that horse?', thanks: 'Pay me in kumis.', point: 'Wolves? Let them come.', whip: 'Any time. Bring your goat.' },
    flank: 'Leave this side to me!',
  },
  {
    id: 'talgat', name: 'Talgat', title: 'of the Suan, from the east', road: 'east',
    body: { file: 'steward', cloth: 'rider_green' },
    look: { coat: 0x2a4a2e, trim: 0xd8c8a0, sash: 0x9a2a1e, hat: 'kalpak', hatColor: 0x1e2a20, hatTrim: 0x2a4a2e },
    horse: { name: 'Torqasqa', coat: 0x7a4526, points: 0x15100d, white: 0.9, seed: 0.85, says: 'bay, a blaze and four white legs' },
    work: { x: 122, z: 50, what: 'the mounds, watching the road' },
    race: 0, out: 5.4,
    says: { greet: 'Peace. The mounds are quiet today.', thanks: 'Good. Remember it.', point: 'I see. I will tell the others.', whip: 'At my age? Ask me again before noon.' },
    flank: 'I hold this flank.',
  },
  {
    id: 'asqar', name: 'Asqar', title: 'of the Kerey, from the lowlands', road: 'south',
    body: { file: 'racer', cloth: 'rider_teal' },
    look: { coat: 0x0f5a5e, trim: 0xece6d6, sash: 0xece6d6, hat: 'fur', hatColor: 0xd8d0c0, hatTrim: 0x0f5a5e },
    horse: { name: 'Sary', coat: 0xd8b878, points: 0xeee2c8, white: 0.5, seed: 0.45, says: 'palomino, pale mane' },
    work: { x: 72, z: 116, what: 'the corral' },
    race: 1, out: 5.8,
    says: { greet: 'Salem! Have you eaten?', thanks: 'For you, any time.', point: 'Where? I am going.', whip: 'Sary says she will win. She lies.' },
    flank: 'This side! I have it!',
  },
  {
    id: 'mukhtar', name: 'Mukhtar', title: 'of the Naiman, from the high road', road: 'north',
    body: { file: 'far-rider', cloth: 'rider_black' },
    look: { coat: 0x1c1a1e, trim: 0xa8a8b0, sash: 0x5a5a64, hat: 'fur', hatColor: 0x0e0c0c, hatTrim: 0x8a8a92, beard: 1 },
    horse: { name: 'Kokbuyra', coat: 0x6a6a6c, points: 0x222224, white: 0.12, seed: 0.05, says: 'iron grey, a small star' },
    work: { x: -60, z: -50, what: 'the mouth of the Snow Lotus valley' },
    race: 0, out: 5.5,
    says: { greet: 'Mm.', thanks: 'Mm. Good.', point: 'I saw it before you.', whip: 'The sprint. Do not be late.' },
    flank: 'Mine.',
  },
  {
    id: 'daulet', name: 'Daulet', title: 'of the Alban, from the far grazing', road: 'west',
    body: { file: 'kokpar', cloth: 'rider_sheep' },
    look: { coat: 0xd8ccb0, trim: 0x5a3a24, sash: 0x5a3a24, hat: 'fur', hatColor: 0x6a4a30, hatTrim: 0xd8ccb0, beard: 1, bulk: 1.12 },
    horse: { name: 'Sarala', coat: 0xc8a46a, points: 0x1c1512, white: 0.2, seed: 0.7, says: 'buckskin, black legs' },
    work: { x: -108, z: 76, what: 'the wolf meadows' },
    race: 1, out: 4.8,
    says: { greet: 'Peace. The grass is high this year.', thanks: 'Rakhmet. Mind the meadows.', point: 'Yes, I saw tracks there.', whip: 'Sarala is old, but she is not slow.' },
    flank: 'I have the far side!',
  },
  {
    id: 'qairat', name: 'Qairat', title: 'of the Shapyrashty, from the south', road: 'south',
    body: { file: 'steward', cloth: 'rider_plum' },
    look: { coat: 0x5a2a4a, trim: 0xd8a83a, sash: 0xd8a83a, hat: 'kalpak', hatColor: 0x2a1a24, hatTrim: 0x5a2a4a },
    horse: { name: 'Shubar', coat: 0xa8a29a, points: 0x4a4644, white: 0.3, seed: 0.33, says: 'flea-bitten grey, dark legs' },
    work: { x: 176, z: -108, what: 'the running ground, with the herd' },
    race: null, out: 5.1,
    says: { greet: 'Peace be with you, son.', thanks: 'Thank your horse, not me.', point: 'My eyes are old. I believe you.', whip: 'I race no one now. Ask the young ones.' },
    flank: 'Go on, son. I hold here.',
  },
  {
    id: 'ermek', name: 'Ermek', title: 'of the Naiman, from the north', road: 'north',
    body: { file: 'racer', cloth: 'rider_rust' },
    look: { coat: 0xb0552a, trim: 0x2a4a7a, sash: 0x2a4a7a, hat: 'fur', hatColor: 0x3a2a22, hatTrim: 0xb0552a },
    horse: { name: 'Kerqula', coat: 0x5c3a28, points: 0xd8c8a0, white: 0.6, seed: 0.55, says: 'liver chestnut, flaxen mane' },
    work: { x: 8, z: -160, what: 'the high road, for strays' },
    race: 1, out: 6.0,
    says: { greet: 'Salem, salem!', thanks: 'Hah, it was nothing.', point: 'That way? I will race you there.', whip: 'Now? Now! To the cairn!' },
    flank: 'Other side! Ride!',
  },
];

export const RIDER_BY_ID: Record<string, RiderDef> = Object.fromEntries(RIDERS.map((r) => [r.id, r]));
