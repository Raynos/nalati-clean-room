// The people of Aq Bulaq summer camp and the high country.

import type { NpcDef } from '../contract.ts';

const list: NpcDef[] = [
  {
    id: 'elder', name: 'Grandfather Sarybai', title: 'Aqsaqal of Aq Bulaq', poi: 'elder_yurt', look: 'elder',
    barks: [
      'Sit, sit. The tea is never so hot that it cannot wait for a guest.',
      'My grandfather said the mounds were only hills. My grandfather was a hopeful man.',
      'Tengri sees the whole steppe at once. We have to ride it one hill at a time.',
      'When the grass is this tall in summer, the winter will ask for it back.',
    ],
  },
  {
    id: 'smith', name: 'Temirkhan', title: 'Smith and Tack-Maker', poi: 'smith', look: 'smith',
    barks: [
      'A sabre is half the steel and half the hand. I can only sell you the steel.',
      'Bring me pelts and tusks. I turn the steppe into saddles.',
      'Hear that? Good iron rings. Bad iron argues.',
      'Your stirrup leathers are too long. No, do not argue. Too long.',
    ],
    vendor: [
      { item: 'sabre_steppe' }, { item: 'spear_boar' }, { item: 'spear_red', stock: 1 }, { item: 'axe_wood' },
      { item: 'axe_bronze' }, { item: 'bow_sinew' }, { item: 'jav_iron' }, { item: 'coat_quilted' },
      { item: 'hat_fox' }, { item: 'boots_riding' }, { item: 'saddle_plain' }, { item: 'bridle_rope' },
      { item: 'blanket_felt' }, { item: 'bridle_studded', stock: 1 },
      // the levels to 20 (order 8.8): the forge's next steps come out as the camp names you, for the bands they serve
      { item: 'sabre_damask', stock: 1, flag: 'name:2' }, { item: 'coat_lamellar', flag: 'name:2' },
      { item: 'boots_ibex', flag: 'name:2' }, { item: 'bow_birch', stock: 1, flag: 'name:2' },
      { item: 'hat_iron', flag: 'name:3' }, { item: 'sabre_moon', stock: 1, flag: 'name:3' },
      { item: 'coat_scale', stock: 1, flag: 'name:3' },
      // the smith's best, under the cloth until the camp calls you Storm-Rider (order 5.8)
      { item: 'saddle_silver', stock: 1, flag: 'name:3' },
    ],
  },
  {
    id: 'healer', name: 'Apa Gulzhan', title: 'Healer', poi: 'healer_yurt', look: 'healer',
    barks: [
      'Drink. No, all of it. Kumis does not work if you sip it like a guest.',
      'The snow lotus only opens for those who climb. That is the medicine.',
      'You are bleeding on my felt. Sit down before you fall down.',
      'Juniper smoke for the bad dreams. Everyone in the camp is asking for it this summer.',
    ],
    vendor: [
      { item: 'kumis' }, { item: 'kumis_old' }, { item: 'draught', stock: 3 }, { item: 'kurt' },
      { item: 'baursak' }, { item: 'kazy' }, { item: 'honey' },
    ],
  },
  {
    id: 'hunter', name: 'Erbol', title: 'Hunter of the Aul', poi: 'camp', look: 'hunter',
    barks: [
      'Breathe out, then loose. The arrow leaves on the quiet part.',
      'Wolves watch the wind. Keep it in your face and the grass will hide you.',
      'A horse archer shoots when all four hooves are off the ground. That is the still moment.',
      'Leopards do not chase. They wait. Look up when the rocks get quiet.',
    ],
  },
  {
    id: 'bard', name: 'Saule', title: 'Akyn of the Dombra', poi: 'campfire', look: 'bard',
    barks: [
      'Every mound out there is a song somebody stopped singing. I am trying to remember them.',
      'Two strings, a hundred horses. That is all a dombra needs.',
      'Sit by the fire. The night is long and I know all of its stories.',
      'The kui of the running horse goes like this. No, faster. Faster.',
    ],
  },
  {
    id: 'trader', name: 'Dauren', title: 'Travelling Trader', poi: 'ribbon_pole', look: 'trader',
    barks: [
      'Silk from the south, salt from the west, and from the north, rumours. All for sale.',
      'The Kings Road is not safe this summer. I raise my prices to be brave.',
      'A good trader knows the price of everything and the worth of tea.',
      'Buy a ribbon for the pole. Tie a wish in it. Tengri reads them all, eventually.',
    ],
    vendor: [
      { item: 'kumis' }, { item: 'baursak' }, { item: 'kazy' }, { item: 'beshbarmak', stock: 4 },
      { item: 'charm_tumar', stock: 1 }, { item: 'charm_owl', stock: 1 }, { item: 'hat_kalpak' }, { item: 'coat_felt' },
      { item: 'boots_felt' }, { item: 'blanket_red', stock: 1 }, { item: 'jav_reed' },
    ],
  },
  {
    id: 'shepherd', name: 'Marat', title: 'Shepherd', poi: 'corral', look: 'herder',
    barks: [
      'Four hundred sheep and every one of them thinks it is the clever one.',
      'Heard the wolves again last night. Closer than last week.',
      'The dogs are good dogs. But they are only dogs.',
      'If you see a lamb on its own, it is mine. They are all mine.',
    ],
  },
  {
    id: 'child_aruzhan', name: 'Aruzhan', title: 'Herder\'s Daughter', poi: 'ribbon_pole', look: 'child',
    barks: [
      'Can your horse jump the river? Erbol\'s horse can. Nearly.',
      'I tied a ribbon for a white foal. Do you think Tengri got it?',
      'Grandfather says not to go near the mounds. So I only look at them.',
      'When I am big I will have an eagle. A bigger one than yours.',
    ],
  },
  {
    id: 'child_timur', name: 'Timur', title: 'Herder\'s Son', poi: 'corral', look: 'child',
    barks: [
      'I can play asyk better than anyone. Anyone under eight.',
      'The stone men moved. I saw it. Nobody believes me.',
      'Are you going to ride in the kokpar? Can I hold your whip?',
      'Saule says the ghost riders have no faces. How do they see?',
    ],
  },
  {
    id: 'kokpar_master', name: 'Batyr Nurlan', title: 'Master of the Kokpar', poi: 'kokpar_field', look: 'kokpar',
    barks: [
      'Kokpar is not a game. It is a game that teaches you not to fall off.',
      'Lean low, grab the goat, and let your horse do the thinking.',
      'The goal is the kazan. Everything between you and it is a negotiation.',
      'I have broken eleven bones and three whips. The whips I miss.',
    ],
  },
  {
    id: 'race_steward', name: 'Zhanibek', title: 'Steward of the Baiga', poi: 'race_valley', look: 'steward',
    barks: [
      'In the baiga, the horse wins. The rider only gets to keep the prize.',
      'Three courses, three prizes. The Sky Circuit has broken better riders than you.',
      'Keep his head straight on the downhill and he will thank you at the finish.',
      'I time every race with this stick and the sun. I have never been wrong.',
    ],
  },
  {
    id: 'horsemaster', name: 'Kozhakhmet', title: 'Horse-Master of the Sky Meadow', poi: 'herd_yurt', look: 'horsemaster',
    barks: [
      'A horse is the wind with a heart in it.',
      'Up here the herd belongs to nobody, and to Tengri. You only borrow one.',
      'The storms walk this summer. I have counted lightning that did not come from cloud.',
      'Never stand behind a stallion and never stand in front of a storm.',
    ],
  },
  {
    id: 'eagle_hunter', name: 'Old Bakyt', title: 'Berkutchi, the Eagle Hunter', poi: 'eagle_hut', look: 'berkutchi',
    barks: [
      'An eagle is never yours. She allows you, for a few winters, then you let her go.',
      'From up there she sees a fox blink at a thousand paces.',
      'Feed her from your hand, speak low, and never look away first.',
      'The valley is listening tonight. So am I.',
    ],
  },
];

export const NPCS: Record<string, NpcDef> = Object.fromEntries(list.map((n) => [n.id, n]));
