// Every item in the zone: weapons for all five classes, coats and charms, horse
// tack, kumis and food, materials, quest relics and trophies.

import type { ItemDef } from '../contract.ts';

type Def = Omit<ItemDef, 'id'>;

const weapons: Record<string, Def> = {
  // ---------------------------------------------------------------- sabres
  sabre_iron: {
    name: 'Iron Kylysh', kind: 'weapon', rarity: 'common', slot: 'melee', weaponClass: 'sabre', level: 1, damage: 10,
    mountedBonus: 0.2, value: 20, icon: 'sabre', look: 'sabre_iron',
    desc: 'A herder\'s blade, curved for the saddle. Honed so often the edge shines like a new moon.',
  },
  sabre_steppe: {
    name: 'Steppe Kylysh', kind: 'weapon', rarity: 'fine', slot: 'melee', weaponClass: 'sabre', level: 5, damage: 22,
    mountedBonus: 0.25, value: 105, icon: 'sabre', look: 'sabre_steel',
    desc: 'Good steel from the river towns, with a grip wrapped in red horsehide.',
  },
  sabre_damask: {
    name: 'Damascened Sabre', kind: 'weapon', rarity: 'rare', slot: 'melee', weaponClass: 'sabre', level: 9, damage: 36,
    mountedBonus: 0.25, bonus: { crit: 0.03 }, value: 320, icon: 'sabre', look: 'sabre_damask',
    desc: 'The blade ripples like water under wind. Traded south to north for nine good horses.',
  },
  sabre_moon: {
    name: 'Crescent of the Batyr', kind: 'weapon', rarity: 'epic', slot: 'melee', weaponClass: 'sabre', level: 13, damage: 50,
    mountedBonus: 0.3, bonus: { crit: 0.05 }, value: 750, icon: 'sabre', look: 'sabre_silver',
    desc: 'A hero\'s sabre, silver at the guard. Its last owner sang that it never missed at a gallop.',
  },
  sabre_barrow: {
    name: 'Barrow-Blade', kind: 'weapon', rarity: 'rare', slot: 'melee', weaponClass: 'sabre', level: 17, damage: 61,
    mountedBonus: 0.25, value: 660, icon: 'sabre', look: 'sabre_bronze',
    desc: 'Bronze that should have rotted long ago. It is cold to hold, and colder to be cut by.',
  },
  sabre_dawn: {
    name: 'Tan Shyrak, Blade of Dawn', kind: 'weapon', rarity: 'legendary', slot: 'melee', weaponClass: 'sabre', level: 20, damage: 83,
    mountedBonus: 0.35, bonus: { crit: 0.08, attack: 5 }, value: 2600, icon: 'sabre', look: 'sabre_dawn',
    desc: 'Kept wrapped in felt in the elder\'s chest for sixty summers, for the rider who would end the Sleeper.',
  },

  // ---------------------------------------------------------------- spears
  spear_boar: {
    name: 'Boar Spear', kind: 'weapon', rarity: 'common', slot: 'melee', weaponClass: 'spear', level: 2, damage: 12,
    mountedBonus: 0.6, value: 30, icon: 'spear', look: 'spear_iron',
    desc: 'A broad leaf of iron with a crossbar, so the beast cannot run up the shaft.',
  },
  spear_courier: {
    name: 'Courier\'s Naiza', kind: 'weapon', rarity: 'fine', slot: 'melee', weaponClass: 'spear', level: 6, damage: 25,
    mountedBonus: 1.0, value: 160, icon: 'spear', look: 'spear_ash',
    desc: 'On foot, a spear. At the gallop, a lance that can lift a raider clean out of his saddle.',
  },
  spear_red: {
    name: 'Red-Tasseled Naiza', kind: 'weapon', rarity: 'rare', slot: 'melee', weaponClass: 'spear', level: 9, damage: 35,
    mountedBonus: 1.1, value: 350, icon: 'spear', look: 'spear_red',
    desc: 'The red horsetail under the blade is there so your friends can find you in the dust.',
  },
  spear_bek: {
    name: 'Kara Bek\'s Pale Lance', kind: 'weapon', rarity: 'epic', slot: 'melee', weaponClass: 'spear', level: 13, damage: 50,
    mountedBonus: 1.3, bonus: { horseSpeed: 0.03 }, value: 925, icon: 'spear', look: 'spear_ghost',
    desc: 'It carried the standard of the dead host for a thousand nights. Moonlight gathers on the point.',
  },
  spear_forty: {
    name: 'Lance of the Forty', kind: 'weapon', rarity: 'epic', slot: 'melee', weaponClass: 'spear', level: 19, damage: 71,
    mountedBonus: 1.3, value: 1250, icon: 'spear', look: 'spear_gold',
    desc: 'Gold wire binds the socket. One of the Forty who rode into the grave with their khan.',
  },

  // ---------------------------------------------------------------- axes
  axe_wood: {
    name: 'Woodcutter\'s Aybalta', kind: 'weapon', rarity: 'common', slot: 'melee', weaponClass: 'axe', level: 2, damage: 15,
    mountedBonus: 0.15, value: 25, icon: 'axe', look: 'axe_wood',
    desc: 'For splitting poplar for the yurt lattice. It splits other things just as well.',
  },
  axe_bronze: {
    name: 'Bronze Aybalta', kind: 'weapon', rarity: 'fine', slot: 'melee', weaponClass: 'axe', level: 6, damage: 31,
    mountedBonus: 0.15, value: 150, icon: 'axe', look: 'axe_bronze',
    desc: 'A long-hafted battle axe with a hook on the back, for dragging riders down.',
  },
  axe_sagaris: {
    name: 'Saka Sagaris', kind: 'weapon', rarity: 'rare', slot: 'melee', weaponClass: 'axe', level: 10, damage: 45,
    mountedBonus: 0.2, value: 410, icon: 'axe', look: 'axe_saka',
    desc: 'A pick on one side, a blade on the other. The old riders carried these into every grave.',
  },
  axe_watcher: {
    name: 'Axe of the Watchers', kind: 'weapon', rarity: 'epic', slot: 'melee', weaponClass: 'axe', level: 11, damage: 53,
    mountedBonus: 0.2, bonus: { defense: 0.03 }, value: 825, icon: 'axe', look: 'axe_stone',
    desc: 'Carved from the same grey stone as its captain. It hums when the sun goes down.',
  },
  axe_kings: {
    name: 'Axe of the Barrow Kings', kind: 'weapon', rarity: 'epic', slot: 'melee', weaponClass: 'axe', level: 17, damage: 74,
    mountedBonus: 0.2, bonus: { attack: 4 }, value: 1140, icon: 'axe', look: 'axe_gold',
    desc: 'Deer and griffins chase each other along the gilded haft, forever.',
  },

  // ---------------------------------------------------------------- bows
  bow_recurve: {
    name: 'Hunter\'s Recurve', kind: 'weapon', rarity: 'common', slot: 'ranged', weaponClass: 'bow', level: 2, damage: 11,
    mountedBonus: 0.15, value: 30, icon: 'bow', look: 'bow_horn',
    desc: 'Short enough to swing over a horse\'s neck. Erbol says it pulls a little to the left.',
  },
  bow_sinew: {
    name: 'Horn-and-Sinew Bow', kind: 'weapon', rarity: 'fine', slot: 'ranged', weaponClass: 'bow', level: 6, damage: 24,
    mountedBonus: 0.2, value: 160, icon: 'bow', look: 'bow_sinew',
    desc: 'Ibex horn, birch and sinew, glued with fish skin and patience. A winter\'s work.',
  },
  bow_birch: {
    name: 'Birch-Bark Bow', kind: 'weapon', rarity: 'rare', slot: 'ranged', weaponClass: 'bow', level: 10, damage: 37,
    mountedBonus: 0.2, value: 395, icon: 'bow', look: 'bow_birch',
    desc: 'Wrapped in white bark against the rain. It sings when loosed, a high clean note.',
  },
  bow_eagle: {
    name: 'Eagle-Feather Bow', kind: 'weapon', rarity: 'epic', slot: 'ranged', weaponClass: 'bow', level: 13, damage: 50,
    mountedBonus: 0.25, bonus: { crit: 0.05 }, value: 815, icon: 'bow', look: 'bow_eagle',
    desc: 'Fletched and blessed by the berkutchi. Arrows from it fly as if they know the way.',
  },
  bow_forty: {
    name: 'Bow of the Forty', kind: 'weapon', rarity: 'legendary', slot: 'ranged', weaponClass: 'bow', level: 19, damage: 72,
    mountedBonus: 0.3, bonus: { crit: 0.06 }, value: 2100, icon: 'bow', look: 'bow_forty',
    desc: 'Taken from the Guardian of the Vault. Gold leaf on black horn; the string never slackens.',
  },

  // ---------------------------------------------------------------- javelins
  jav_reed: {
    name: 'Reed Javelins', kind: 'weapon', rarity: 'common', slot: 'ranged', weaponClass: 'javelin', level: 3, damage: 14,
    mountedBonus: 0.2, value: 30, icon: 'javelin', look: 'jav_reed',
    desc: 'A quiver of light darts with fire-hardened points. Good for marmots and worse.',
  },
  jav_iron: {
    name: 'Iron-Tipped Javelins', kind: 'weapon', rarity: 'fine', slot: 'ranged', weaponClass: 'javelin', level: 7, damage: 29,
    mountedBonus: 0.25, value: 180, icon: 'javelin', look: 'jav_iron',
    desc: 'Heavy at the head, thrown overhand from the saddle. They punch through felt armour.',
  },
  jav_ash: {
    name: 'Ash Sulitsa', kind: 'weapon', rarity: 'rare', slot: 'ranged', weaponClass: 'javelin', level: 11, damage: 44,
    mountedBonus: 0.25, value: 450, icon: 'javelin', look: 'jav_ash',
    desc: 'Three ash javelins in a leather case. The case is older than the aul.',
  },
  jav_thunder: {
    name: 'Thunder-Tongue', kind: 'weapon', rarity: 'legendary', slot: 'ranged', weaponClass: 'javelin', level: 16, damage: 67,
    mountedBonus: 0.3, bonus: { attack: 4 }, value: 1930, icon: 'javelin', look: 'jav_thunder',
    desc: 'Cut from the Storm Walker\'s spear-shaft. Where they land, the grass smells of rain.',
  },
  // the javelins' last step (order 8.8): Zhebe's, from the chasm (the look is Thunder-Tongue's until the graphics lane
  // gives it its own)
  jav_forty: {
    name: 'Darts of the Forty', kind: 'weapon', rarity: 'legendary', slot: 'ranged', weaponClass: 'javelin', level: 19, damage: 76,
    mountedBonus: 0.3, bonus: { crit: 0.05 }, value: 2100, icon: 'javelin', look: 'jav_thunder',
    desc: 'Bronze heads on shafts of black birch, each with a gold band. They were thrown last a thousand years ago.',
  },
};

const armour: Record<string, Def> = {
  // ---------------------------------------------------------------- coats
  coat_felt: {
    name: 'Felt Shapan', kind: 'armor', rarity: 'common', slot: 'coat', level: 1, bonus: { hp: 10, defense: 0.03 },
    value: 20, icon: 'coat', look: 'coat_white', desc: 'A long white felt coat. Keeps off wind, rain and the odd tooth.',
  },
  coat_quilted: {
    name: 'Quilted Shapan', kind: 'armor', rarity: 'fine', slot: 'coat', level: 5, bonus: { hp: 30, defense: 0.06 },
    value: 130, icon: 'coat', look: 'coat_blue', desc: 'Blue cotton quilted over wool, stitched with rams\' horns at the cuffs.',
  },
  coat_lamellar: {
    name: 'Lamellar Coat', kind: 'armor', rarity: 'rare', slot: 'coat', level: 9, bonus: { hp: 55, defense: 0.1 },
    value: 365, icon: 'coat', look: 'coat_brown', desc: 'Small plates of boiled leather laced in rows. It rattles like hail when you ride.',
  },
  coat_akbars: {
    name: 'Mantle of Ak Bars', kind: 'armor', rarity: 'epic', slot: 'coat', level: 10, bonus: { hp: 75, defense: 0.12, crit: 0.03 },
    value: 840, icon: 'coat', look: 'coat_snow', desc: 'The White Leopard\'s pelt over a riding coat. Wolves will not meet your eye.',
  },
  coat_scale: {
    name: 'Bronze Scale Coat', kind: 'armor', rarity: 'epic', slot: 'coat', level: 16, bonus: { hp: 120, defense: 0.16 },
    value: 1095, icon: 'coat', look: 'coat_bronze', desc: 'Grave armour of the Forty, each scale stamped with a running deer.',
  },
  coat_golden: {
    name: 'Coat of a Thousand Plaques', kind: 'armor', rarity: 'legendary', slot: 'coat', level: 20,
    bonus: { hp: 185, defense: 0.22, attack: 5 }, value: 3100, icon: 'coat', look: 'coat_gold',
    desc: 'The Sleeper\'s own coat, sewn with golden plaques. In the sun it is too bright to look at.',
  },
  // ---------------------------------------------------------------- hats
  hat_kalpak: {
    name: 'White Kalpak', kind: 'armor', rarity: 'common', slot: 'hat', level: 1, bonus: { hp: 6 },
    value: 15, icon: 'hat', look: 'hat_kalpak', desc: 'A tall felt hat with the brim turned up. Every herder owns one.',
  },
  hat_fox: {
    name: 'Fox-Fur Tymak', kind: 'armor', rarity: 'fine', slot: 'hat', level: 6, bonus: { hp: 20, defense: 0.03 },
    value: 135, icon: 'hat', look: 'hat_fox', desc: 'Ear flaps of red fox. Warm enough for a night on the ridge.',
  },
  hat_wolf: {
    name: 'Grey Wolf Hood', kind: 'armor', rarity: 'rare', slot: 'hat', level: 7, bonus: { hp: 28, defense: 0.05, crit: 0.02 },
    value: 295, icon: 'hat', look: 'hat_wolf', desc: 'The wearer smells like a wolf. The wolves are not fooled, but they hesitate.',
  },
  hat_iron: {
    name: 'Pointed Iron Helm', kind: 'armor', rarity: 'rare', slot: 'hat', level: 13, bonus: { hp: 50, defense: 0.08 },
    value: 525, icon: 'hat', look: 'hat_iron', desc: 'A tall riveted helm with a mail aventail that chimes at the trot.',
  },
  // the hats' step between the iron helm and the Golden Man's (order 8.8): Tolagai's (the iron helm's look for now)
  hat_forty: {
    name: 'Helm of the Forty', kind: 'armor', rarity: 'epic', slot: 'hat', level: 18, bonus: { hp: 70, defense: 0.09, crit: 0.03 },
    value: 1150, icon: 'hat', look: 'hat_iron', desc: 'Bronze, gilded at the brow with a running deer. It sat on a skull for a thousand years.',
  },
  hat_golden: {
    name: 'Diadem of the Golden Man', kind: 'armor', rarity: 'legendary', slot: 'hat', level: 20,
    bonus: { hp: 90, defense: 0.1, crit: 0.05 }, value: 2850, icon: 'hat', look: 'hat_gold',
    desc: 'A tall cap of arrows and snow leopards beaten in gold. It is lighter than it should be.',
  },
  // ---------------------------------------------------------------- boots
  boots_felt: {
    name: 'Felt-Lined Boots', kind: 'armor', rarity: 'common', slot: 'boots', level: 1, bonus: { stamina: 6 },
    value: 15, icon: 'boots', look: 'boots_felt', desc: 'Soft boots with felt stockings. Quiet in the grass.',
  },
  boots_riding: {
    name: 'Riding Boots', kind: 'armor', rarity: 'fine', slot: 'boots', level: 6, bonus: { stamina: 15, defense: 0.02 },
    value: 125, icon: 'boots', look: 'boots_red', desc: 'Red leather with a raised heel that bites the stirrup.',
  },
  boots_ibex: {
    name: 'Ibex-Hide Boots', kind: 'armor', rarity: 'rare', slot: 'boots', level: 10, bonus: { stamina: 25, defense: 0.04 },
    value: 360, icon: 'boots', look: 'boots_ibex', desc: 'Made for the crags. Grips wet stone like a goat.',
  },
  boots_host: {
    name: 'Boots of the Night Host', kind: 'armor', rarity: 'epic', slot: 'boots', level: 14,
    bonus: { stamina: 35, defense: 0.06, horseStamina: 0.05 }, value: 925, icon: 'boots', look: 'boots_ghost',
    desc: 'Black boots that leave frost in the stirrups. They never quite warm up.',
  },
  // the boots' last step (order 8.8): the Vanguard of the Host's (the night host's boots' look for now)
  boots_forty: {
    name: 'Grave-Rider\'s Boots', kind: 'armor', rarity: 'epic', slot: 'boots', level: 17,
    bonus: { stamina: 45, defense: 0.07, horseStamina: 0.05 }, value: 1150, icon: 'boots', look: 'boots_ghost',
    desc: 'Soft black leather, gold at the heel. Whoever wore them last rode out of a mound.',
  },
  // ---------------------------------------------------------------- charms
  charm_tumar: {
    name: 'Grandmother\'s Tumar', kind: 'armor', rarity: 'fine', slot: 'charm', level: 1, bonus: { xp: 0.05, hp: 5 },
    value: 40, icon: 'charm', look: 'charm_tumar', desc: 'A triangle of felt with a prayer sewn inside. Do not open it.',
  },
  charm_fang: {
    name: 'Grey Mother\'s Fang', kind: 'armor', rarity: 'rare', slot: 'charm', level: 4, bonus: { attack: 4, crit: 0.04 },
    value: 240, icon: 'fang', look: 'charm_fang', desc: 'Hung on a red thread. The pack will remember who wears it.',
  },
  charm_owl: {
    name: 'Owl-Feather Tumar', kind: 'armor', rarity: 'fine', slot: 'charm', level: 7, bonus: { crit: 0.05, hp: 10 },
    value: 180, icon: 'feather', look: 'charm_owl', desc: 'Eagle-owl feathers ward off the evil eye. Old Bakyt swears by it.',
  },
  charm_kamshy: {
    name: 'Braided Kamshy', kind: 'armor', rarity: 'fine', slot: 'charm', level: 3, bonus: { horseSpeed: 0.04, stamina: 5 },
    value: 120, icon: 'charm', look: 'charm_whip', desc: 'A riding whip braided from eight strands. Kokpar riders never part with theirs.',
  },
  charm_storm: {
    name: 'Stormglass Tumar', kind: 'armor', rarity: 'epic', slot: 'charm', level: 16, bonus: { attack: 10, hp: 40 },
    value: 1155, icon: 'stone', look: 'charm_storm', desc: 'Sand the lightning turned to glass. It crackles when clouds gather.',
  },
  charm_sun: {
    name: 'Sun Disc of the Saka', kind: 'armor', rarity: 'epic', slot: 'charm', level: 17, bonus: { crit: 0.08, attack: 8 },
    value: 1265, icon: 'gold', look: 'charm_sun', desc: 'A gold disc with a stag curled inside it. Warm, even underground.',
  },
};

// Tack (order 5.11; V2-PLAN P3, "Dressing him"): three slots, and each piece changes one number of the ride by no
// more than one part in twenty: a saddle his wind (how long he gallops), a bridle his speed, a blanket how fast his
// wind comes back. The look changes a lot (the bodies are the Fable lane's: notes-for-fable.md, "Tack").
const tack: Record<string, Def> = {
  // ---------------------------------------------------------------- saddles
  saddle_plain: {
    name: 'Herder\'s Saddle', kind: 'tack', rarity: 'common', slot: 'saddle', level: 1, bonus: { horseStamina: 0.02 },
    value: 40, icon: 'saddle', look: 'saddle_plain', desc: 'Wooden tree, felt pad, iron stirrups. Your first saddle. Oil it.',
  },
  saddle_red: {
    name: 'Red Lacquered Saddle', kind: 'tack', rarity: 'fine', slot: 'saddle', level: 1, bonus: { horseStamina: 0.03 },
    value: 200, icon: 'saddle', look: 'saddle_red', desc: 'The Valley Sprint\'s gold prize. Bright as a poppy, light as a cradle.',
  },
  saddle_silver: {
    name: 'Silver-Bossed Saddle', kind: 'tack', rarity: 'rare', slot: 'saddle', level: 1, bonus: { horseStamina: 0.04 },
    value: 480, icon: 'saddle', look: 'saddle_silver', desc: 'Silver bosses on the pommel, each one a little sun. Made in Turkistan.',
  },
  saddle_sky: {
    name: 'Saddle of the Sky Circuit', kind: 'tack', rarity: 'epic', slot: 'saddle', level: 1, bonus: { horseStamina: 0.05 },
    value: 1100, icon: 'saddle', look: 'saddle_gold', desc: 'Only one rider a summer wins it. Clouds are embroidered under the flaps.',
  },
  // ---------------------------------------------------------------- bridles
  bridle_rope: {
    name: 'Horsehair Bridle', kind: 'tack', rarity: 'common', slot: 'bridle', level: 1, bonus: { horseSpeed: 0.02 },
    value: 30, icon: 'bridle', look: 'bridle_rope', desc: 'Plaited from the tail of a good mare. It will not break.',
  },
  bridle_studded: {
    name: 'Studded Bridle', kind: 'tack', rarity: 'fine', slot: 'bridle', level: 1, bonus: { horseSpeed: 0.03 },
    value: 160, icon: 'bridle', look: 'bridle_brass', desc: 'Brass studs on red leather. Your horse holds its head higher in it.',
  },
  bridle_kokpar: {
    name: 'Kokpar Rider\'s Bridle', kind: 'tack', rarity: 'rare', slot: 'bridle', level: 1, bonus: { horseSpeed: 0.035 },
    value: 380, icon: 'bridle', look: 'bridle_black', desc: 'Short reins for a horse that turns on a coin. Earned in the scrum.',
  },
  bridle_silver: {
    name: 'Silver Bridle', kind: 'tack', rarity: 'rare', slot: 'bridle', level: 1, bonus: { horseSpeed: 0.04 },
    value: 450, icon: 'bridle', look: 'bridle_silver', desc: 'Prize of the Coiling Dragon Run. The bit is engraved with a dragon\'s tail.',
  },
  bridle_wind: {
    name: 'Bridle of the Wind Horse', kind: 'tack', rarity: 'epic', slot: 'bridle', level: 1, bonus: { horseSpeed: 0.05 },
    value: 1000, icon: 'bridle', look: 'bridle_wind', desc: 'Blue silk tassels. The old men say a horse in it hears the wind before it comes.',
  },
  // ---------------------------------------------------------------- blankets
  blanket_felt: {
    name: 'Felt Saddle Blanket', kind: 'tack', rarity: 'common', slot: 'blanket', level: 1, bonus: { horseRecover: 0.02 },
    value: 30, icon: 'blanket', look: 'blanket_felt', desc: 'Plain grey felt. Keeps the saddle from galling on long rides.',
  },
  blanket_red: {
    name: 'Red Tekemet', kind: 'tack', rarity: 'fine', slot: 'blanket', level: 1, bonus: { horseRecover: 0.03 },
    value: 180, icon: 'blanket', look: 'blanket_red', desc: 'Pressed felt in red and gold, rams\' horns chasing round the border.',
  },
  blanket_stitched: {
    name: 'Embroidered Blanket', kind: 'tack', rarity: 'rare', slot: 'blanket', level: 1, bonus: { horseRecover: 0.04 },
    value: 420, icon: 'blanket', look: 'blanket_blue', desc: 'A bride\'s work, blue on cream. Too fine for mud, and you will ride it through mud.',
  },
  blanket_snow: {
    name: 'Snow Leopard Blanket', kind: 'tack', rarity: 'epic', slot: 'blanket', level: 1, bonus: { horseRecover: 0.05 },
    value: 1000, icon: 'blanket', look: 'blanket_snow', desc: 'Kokpar champions ride under it. Horses carrying it do not tire on the climb.',
  },
};

const consumables: Record<string, Def> = {
  kumis: {
    name: 'Flask of Kumis', kind: 'consumable', rarity: 'common', heal: 0.35, value: 8, icon: 'flask',
    desc: 'Mare\'s milk, fermented and sour. Restores a third of your health.',
  },
  kumis_old: {
    name: 'Old Mare\'s Kumis', kind: 'consumable', rarity: 'fine', heal: 0.6, value: 25, icon: 'flask',
    desc: 'From the healer\'s own skin bag, three days ripened. Restores most of your health.',
  },
  draught: {
    name: 'Healer\'s Draught', kind: 'consumable', rarity: 'rare', heal: 1, value: 60, icon: 'herb',
    desc: 'Snow lotus steeped in kumis. Bitter as a winter. Restores all of your health.',
  },
  baursak: {
    name: 'Baursak', kind: 'consumable', rarity: 'common', heal: 0.2, buff: { stat: 'speed', amount: 0.08, seconds: 120 }, value: 6, icon: 'food',
    desc: 'Puffed fried dough, still warm. A little health and quicker feet for a while.',
  },
  kazy: {
    name: 'Horse-Meat Kazy', kind: 'consumable', rarity: 'fine', buff: { stat: 'attack', amount: 6, seconds: 300 }, value: 20, icon: 'food',
    desc: 'Smoked sausage for long rides. Attack up for five minutes.',
  },
  kurt: {
    name: 'Salted Kurt', kind: 'consumable', rarity: 'common', buff: { stat: 'defense', amount: 0.08, seconds: 300 }, value: 12, icon: 'food',
    desc: 'Hard balls of dried curd. Chewing one takes an hour. Defence up for five minutes.',
  },
  honey: {
    name: 'Wild Mountain Honey', kind: 'consumable', rarity: 'fine', heal: 0.15, buff: { stat: 'speed', amount: 0.12, seconds: 180 }, value: 18, icon: 'food',
    desc: 'Dark honey from the spruce slopes. Run like a colt for three minutes.',
  },
  beshbarmak: {
    name: 'Beshbarmak', kind: 'consumable', rarity: 'rare', heal: 0.5, buff: { stat: 'attack', amount: 12, seconds: 600 }, value: 50, icon: 'food',
    desc: 'Five-finger feast: noodles, mutton and broth. Attack well up for ten minutes.',
  },
};

const materials: Record<string, Def> = {
  wolf_pelt: { name: 'Wolf Pelt', kind: 'material', rarity: 'common', value: 8, icon: 'pelt', desc: 'Grey summer fur. The smith pays for it, the healer wants it for winter.' },
  wolf_fang: { name: 'Wolf Fang', kind: 'material', rarity: 'common', value: 4, icon: 'fang', desc: 'Children wear them for luck.' },
  blue_mane: { name: 'Blue-Grey Mane', kind: 'material', rarity: 'rare', value: 60, icon: 'pelt', desc: 'A ruff of fur from Kokzhal\'s neck, blue in the shade.' },
  boar_hide: { name: 'Boar Hide', kind: 'material', rarity: 'common', value: 9, icon: 'pelt', desc: 'Thick enough for a shield, if you can scrape the marsh off it.' },
  boar_tusk: { name: 'Boar Tusk', kind: 'material', rarity: 'common', value: 7, icon: 'fang', desc: 'Curved yellow ivory. Good for knife handles.' },
  leopard_pelt: { name: 'Leopard Pelt', kind: 'material', rarity: 'fine', value: 30, icon: 'pelt', desc: 'Smoke-grey with dark rosettes. Worth a horse in the river towns.' },
  leopard_claw: { name: 'Leopard Claw', kind: 'material', rarity: 'common', value: 10, icon: 'fang', desc: 'Hooked like a sickle moon.' },
  stolen_silver: { name: 'Stolen Silver', kind: 'material', rarity: 'common', value: 14, icon: 'coin', desc: 'Earrings, a bridle boss, a child\'s bracelet. Someone will want these back.' },
  arrowhead: { name: 'Bronze Arrowhead', kind: 'material', rarity: 'common', value: 5, icon: 'stone', desc: 'Three-bladed and very old. The raiders dig them out of the mounds.' },
  stone_shard: { name: 'Balbal Shard', kind: 'material', rarity: 'common', value: 9, icon: 'stone', desc: 'A chip of a stone warrior. There is still a little warmth in it.' },
  watcher_eye: { name: 'Watcher\'s Eye-Stone', kind: 'material', rarity: 'rare', value: 80, icon: 'stone', desc: 'A smooth dark pebble that was set in a stone face. It seems to follow you.' },
  pale_hair: { name: 'Pale Horsehair', kind: 'material', rarity: 'fine', value: 22, icon: 'ribbon', desc: 'From a ghost horse\'s tail. Cold, and it does not move in the wind.' },
  grave_gold: { name: 'Grave Gold', kind: 'material', rarity: 'fine', value: 40, icon: 'gold', desc: 'A little plaque of a curled stag, beaten thin. It belongs to the dead.' },
  bone_charm: { name: 'Bone Toggle', kind: 'material', rarity: 'common', value: 12, icon: 'relic', desc: 'Carved bone from a wight\'s belt, polished by a thousand years of nothing.' },
  fulgurite: { name: 'Fulgurite', kind: 'material', rarity: 'rare', value: 90, icon: 'stone', desc: 'A root of glass where lightning went into the ground.' },
  edelweiss: { name: 'Edelweiss', kind: 'material', rarity: 'common', value: 6, icon: 'herb', desc: 'Woolly white stars from the high meadows. The healer uses them for coughs.' },
  // gathered from the saddle (order 5.12a, data/gathering.ts): Apa Gulzhan makes draughts of them
  herb_wormwood: { name: 'Wormwood', kind: 'material', rarity: 'common', value: 4, icon: 'herb', desc: 'Grey, bitter and everywhere on the steppe. The healer steeps it against fever.' },
  herb_thyme: { name: 'Wild Thyme', kind: 'material', rarity: 'common', value: 5, icon: 'herb', desc: 'Purple cushions on the dry slopes. Its smoke clears a yurt.' },
  berry_buckthorn: { name: 'Sea-Buckthorn', kind: 'material', rarity: 'common', value: 6, icon: 'food', desc: 'Orange berries packed on thorny stems, sour enough to wake the dead.' },
  berry_currant: { name: 'Black Currant', kind: 'material', rarity: 'common', value: 6, icon: 'food', desc: 'From the bushes along the streams. Sweet when the summer is long.' },
  eagle_feather: { name: 'Eagle Feather', kind: 'material', rarity: 'fine', value: 20, icon: 'feather', desc: 'A golden eagle\'s flight feather, long as a forearm.' },
};

const questItems: Record<string, Def> = {
  seal_watchers: { name: 'Seal of the Watchers', kind: 'quest', rarity: 'epic', value: 0, icon: 'relic', desc: 'A stone seal the Captain wore. On it, forty riders around one sleeping king.' },
  horn_host: { name: 'Horn of the Host', kind: 'quest', rarity: 'epic', value: 0, icon: 'horn', desc: 'Kara Bek\'s war horn. Blow it and the dead remember they have a khan.' },
  storm_heart: { name: 'Heart of the Storm', kind: 'quest', rarity: 'epic', value: 0, icon: 'heart', desc: 'A knot of blue fire from the Storm Walker\'s chest. Your hair stands up near it.' },
  golden_key: { name: 'Golden Key', kind: 'quest', rarity: 'legendary', value: 0, icon: 'key', desc: 'A key shaped like a coiled leopard. It opens the last door under the Golden Mound.' },
};

const trophies: Record<string, Def> = {
  trophy_grey_mother: { name: 'Pelt of the Grey Mother', kind: 'trophy', rarity: 'rare', value: 160, icon: 'pelt', desc: 'Silver along the spine. She raised nine litters in the tall grass.' },
  trophy_kokzhal: { name: 'Kokzhal\'s Tail', kind: 'trophy', rarity: 'rare', value: 120, icon: 'pelt', desc: 'Long and blue-grey. Hang it from a saddle and the herders will nod.' },
  trophy_ak_bars: { name: 'Ak Bars\' Skull', kind: 'trophy', rarity: 'epic', value: 300, icon: 'relic', desc: 'The White Leopard\'s skull, small and fierce. Old Bakyt will want to see it.' },
  trophy_captain: { name: 'Captain\'s Stone Face', kind: 'trophy', rarity: 'epic', value: 320, icon: 'stone', desc: 'A carved face with a drooping moustache, holding a cup to its chest.' },
  trophy_bek: { name: 'Kara Bek\'s Standard', kind: 'trophy', rarity: 'epic', value: 360, icon: 'ribbon', desc: 'Black horsetails on a pole. A tug: once it led a thousand riders.' },
  trophy_storm: { name: 'Eye of the Storm Walker', kind: 'trophy', rarity: 'legendary', value: 600, icon: 'stone', desc: 'A ball of grey crystal with weather moving inside it.' },
  trophy_guardian: { name: 'Guardian\'s Gilded Mask', kind: 'trophy', rarity: 'legendary', value: 650, icon: 'gold', desc: 'A face of gold leaf over felt. Its eyes are closed.' },
  trophy_khan: { name: 'Torque of Altyn Khan', kind: 'trophy', rarity: 'legendary', value: 1200, icon: 'gold', desc: 'A heavy gold neck-ring with lions at its ends. The Sleeper will not need it now.' },
  trophy_raider_bek: { name: 'Karabas\' Brand', kind: 'trophy', rarity: 'rare', value: 150, icon: 'relic', desc: 'The iron he used to burn his mark over yours on stolen horses.' },
  trophy_boar: { name: 'Kaban-Ata\'s Tusks', kind: 'trophy', rarity: 'rare', value: 110, icon: 'fang', desc: 'A pair of tusks long as a forearm, yellow and cracked.' },
  trophy_smoke: { name: 'Smoke Leopard\'s Pelt', kind: 'trophy', rarity: 'rare', value: 140, icon: 'pelt', desc: 'Almost no spots at all, like a rock under mist.' },
  trophy_moss: { name: 'Moss-Beard\'s Cup', kind: 'trophy', rarity: 'rare', value: 150, icon: 'relic', desc: 'A stone cup from the hands of the oldest balbal. Rainwater never dries in it.' },
  trophy_faceless: { name: 'Faceless Rider\'s Bridle', kind: 'trophy', rarity: 'rare', value: 170, icon: 'bridle', desc: 'Silver gone black. Somewhere a horse is waiting for it.' },
  trophy_forty: { name: 'Name-Plaque of the Forty', kind: 'trophy', rarity: 'rare', value: 180, icon: 'gold', desc: 'A gold plaque with a name no one can read any more.' },
};

const all: Record<string, Def> = { ...weapons, ...armour, ...tack, ...consumables, ...materials, ...questItems, ...trophies };

export const ITEMS: Record<string, ItemDef> = Object.fromEntries(
  Object.entries(all).map(([id, d]) => [id, { id, ...d }]),
);

/** Max stack for an item: gear and quest relics 1, everything else 99. */
export function stackOf(def: ItemDef): number {
  if (def.stack) return def.stack;
  return def.kind === 'consumable' || def.kind === 'material' || def.kind === 'trophy' ? 99 : 1;
}
