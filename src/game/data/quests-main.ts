// The main quest: "The Sleeper in Gold". Eleven quests chained by `requires`.
// Each main quest is auto-accepted when the previous one completes, so its
// intro is spoken by whoever the player was just talking to.

import type { QuestDef } from '../contract.ts';

export const MAIN_QUESTS: QuestDef[] = [
  {
    id: 'mq_arrival', title: 'The Summer Road', kind: 'main', level: 1, giver: 'elder',
    summary: 'Grandfather Sarybai has sent for a rider. Marat the shepherd waits on the south bank with a hurt ewe: bring his flock up to the summer camp of Aq Bulaq.',
    intro: [
      { who: 'player', text: 'The Künes runs loud with snowmelt. Up the road, smoke rises from the yurts of Aq Bulaq.' },
      { who: 'player', text: 'Grandfather Sarybai sent for a rider. Mother sent me. I hope that is the same thing.' },
    ],
    // order 4.2 (V2-BUILD 10, chapter 1): Marat's ewe and his lent mare, the drive up to the corral, Sarybai's
    // welcome and the sabre handed up, the wolves at the flock fought from the mare. Marat's lines are stand-ins for
    // the words lane (section 4, rule 7), as few as the beats need.
    steps: [
      {
        text: 'Speak with Marat on the south bank', objectives: [{ type: 'talk', npc: 'shepherd' }], marker: 'start',
        setOnDone: ['lent:mare'],
        outro: [
          { who: 'shepherd', text: 'You are Sarybai\'s rider? Good. This one put her foot in a marmot hole, and I will not leave her.' },
          { who: 'shepherd', text: 'Take my old mare. She is saddled, she knows the road, and she will not gallop for anyone.' },
          { who: 'shepherd', text: 'My twelve are on the bank. Over the ford, through my fold and up the road to the corral at camp. Ride up behind them and they will go.' },
        ],
      },
      { text: 'Mount Marat\'s old mare', objectives: [{ type: 'mount', text: 'In the saddle' }], marker: 'start' },
      {
        text: 'Drive the twelve over the ford, through Marat\'s fold and up the road into the corral',
        objectives: [{ type: 'flag', flag: 'drive:corral', text: 'Nine or more in the corral' }], marker: 'corral',
      },
      {
        text: 'Grandfather Sarybai has watched you bring them in', objectives: [{ type: 'talk', npc: 'elder' }], marker: 'corral',
        give: [{ item: 'sabre_iron' }],
        outro: [
          { who: 'elder', text: 'So. Kenzhe\'s child. You have your mother\'s chin and, I hope, your father\'s seat on a horse.' },
          { who: 'player', text: 'Grandfather. Something in the grass, by the corral.' },
          { who: 'elder', text: 'Take this kylysh. It is plain, but it is honest. The steppe is not so honest this year.' },
        ],
      },
      {
        text: 'A wolf at the flock: ride him down', objectives: [{ type: 'kill', group: 'ch1_wolf', count: 1, mounted: true, text: 'Wolf cut down from the saddle' }], marker: 'ch1_wolf',
      },
      {
        text: 'Two more come out of the grass', objectives: [{ type: 'kill', group: 'ch1_pair', count: 2, mounted: true, text: 'Wolves cut down from the saddle' }], marker: 'ch1_pair',
      },
    ],
    reward: { xp: 320, tenge: 20, items: [{ item: 'kumis', count: 3 }] },
  },
  {
    id: 'mq_wolves', title: 'Grass Taller Than a Saddle', kind: 'main', level: 2, giver: 'elder', requires: ['mq_arrival'],
    summary: 'Wolves are raiding the flock in broad daylight. Thin them in the tall grass west of camp.',
    intro: [
      { who: 'elder', text: 'The wolves come to the flock in daylight now. Wolves are bold when they are hungry, or when they are afraid.' },
      { who: 'elder', text: 'West of camp the grass grows over a man\'s head. They lie up in it. Go and thin them. Four will teach the rest.' },
      { who: 'elder', text: 'Stay low in the tall grass and keep the wind in your face. Let them come to you.' },
    ],
    // order 4.3 (V2-BUILD 10, chapter 2): down from the mare at the grass's edge, one wolf then three on foot, one
    // at a time (ai/common.ts attackLimit below level 4), Whirlwind shown; Marat takes his mare back
    steps: [
      {
        text: 'Ride west to the edge of the Wolf Meadows and get down', objectives: [{ type: 'flag', flag: 'wolves:down', text: 'On foot at the grass' }], marker: 'q_wolves_one',
        outro: [{ who: 'player', text: 'Down, and on foot. A horse in tall grass tells every wolf where I am.' }],
      },
      {
        text: 'On foot in the tall grass: one wolf', objectives: [{ type: 'kill', group: 'q_wolves_one', count: 1, foot: true, text: 'Wolf slain on foot' }], marker: 'q_wolves_one',
      },
      {
        text: 'Three more, one at a time', objectives: [{ type: 'kill', group: 'q_wolves', count: 3, foot: true, text: 'Wolves slain on foot' }], marker: 'q_wolves',
        setOnStart: ['show:whirlwind'],
      },
      {
        text: 'Return to Grandfather Sarybai', objectives: [{ type: 'talk', npc: 'elder' }], marker: 'elder_yurt',
        setOnDone: ['lent:back'],
        outro: [
          { who: 'elder', text: 'Four, and you are still in one piece. Your father would have brought back five, but he liked to be admired.' },
          { who: 'elder', text: 'What frightens a wolf in summer? That is the question I keep asking the fire.' },
          { who: 'shepherd', text: 'My ewe is on her feet again. I will have my mare back now: the high pasture wants her.' },
          { who: 'player', text: 'I have no horse, Grandfather.' },
          { who: 'elder', text: 'Then you have a long summer ahead. Good. Long summers make riders.' },
          { who: 'elder', text: 'And still on your own two feet. Go and see Erbol. He knows where the wild herd runs.' },
        ],
      },
    ],
    reward: { xp: 350, tenge: 30 },
  },
  {
    id: 'mq_horse', title: 'A Horse Is the Wind', kind: 'main', level: 3, giver: 'hunter', requires: ['mq_wolves'],
    summary: 'Climb the Coiling Dragon road to the Sky Meadow and break a stallion from the wild herd.',
    intro: [
      { who: 'hunter', text: 'Sarybai would say this with more proverbs, so I will say it plainly: you need a horse.' },
      { who: 'hunter', text: 'The wild herd runs on the Sky Meadow. Climb the Coiling Dragon road to the rim. Kozhakhmet keeps the herd.' },
      { who: 'hunter', text: 'On foot it is a long climb. Good. You will want the horse more by the top.' },
    ],
    steps: [
      {
        text: 'Climb the Coiling Dragon road on foot to the Rim of the Sky', objectives: [{ type: 'reach', poi: 'sky_rim' }], marker: 'sky_rim',
        outro: [{ who: 'player', text: 'The whole valley below, the camp a scatter of white stones. And ahead, grass all the way to the clouds.' }],
      },
      {
        text: 'Find the Horse-Master\'s yurt on the Sky Meadow', objectives: [{ type: 'talk', npc: 'horsemaster' }], marker: 'herd_yurt',
        outro: [
          { who: 'horsemaster', text: 'Erbol\'s runner? You walked. Good. Now you know what a horse is for.' },
          { who: 'horsemaster', text: 'The herd is on the running ground. Ride into them, choose the one who looks back at you, and hold on.' },
          { who: 'horsemaster', text: 'He will throw you. Get up. He will throw you again. Get up. That is the whole secret.' },
        ],
      },
      {
        text: 'Run with the wild herd and break a stallion', objectives: [{ type: 'tame', text: 'Stallion broken' }], marker: 'herd_range',
        setOnDone: ['unlock:horse'],
        outro: [{ who: 'horsemaster', text: 'Ha! He stopped. Look at him, sweating and proud. He has decided you are his problem now.' }],
      },
      {
        text: 'Give your stallion a name', objectives: [{ type: 'name_horse', text: 'Name chosen' }], marker: 'herd_yurt',
        outro: [
          { who: 'horsemaster', text: 'A good name. Say it to him every morning and he will come when you whistle.' },
          { who: 'horsemaster', text: 'Take this saddle. It was my son\'s, and he rides a better one now.' },
          { who: 'horsemaster', text: 'And tell Sarybai from me: the storm on Tengri\'s Table has been walking against the wind.' },
          { who: 'horsemaster', text: 'Now get down and walk away from him. Far. Then whistle, and take him as he comes. Do not stop him.' },
        ],
      },
      {
        // order 4.4: his first, he comes to the whistle; heard, then seen, then taken on the run
        text: 'Walk away from him, whistle, and swing up as he comes', objectives: [{ type: 'mount', run: true, text: 'Taken on the run' }], marker: 'herd_yurt',
        setOnDone: ['first:whistle'],
        outro: [
          { who: 'player', text: 'Hoofbeats before I saw him, then the line of him over the grass, and I was up and we were away.' },
          { who: 'horsemaster', text: 'He comes to the whistle now. Remember it the day you are on foot in the tall grass.' },
        ],
      },
    ],
    reward: { xp: 800, tenge: 50, items: [{ item: 'saddle_plain' }], unlock: ['unlock:horse'] },
  },
  {
    id: 'mq_bow', title: 'The Still Moment', kind: 'main', level: 4, giver: 'horsemaster', requires: ['mq_horse'],
    summary: 'Erbol the hunter will teach you the horse bow: first the butts, then the meadow.',
    intro: [
      { who: 'horsemaster', text: 'Now ride him down to camp. Erbol wants you at the butts: a rider who cannot shoot is only a herder.' },
    ],
    steps: [
      {
        text: 'Find Erbol the hunter in camp', objectives: [{ type: 'talk', npc: 'hunter' }], marker: 'camp',
        give: [{ item: 'bow_recurve' }], setOnDone: ['unlock:bow'],
        outro: [
          { who: 'hunter', text: 'Here. My first horse bow. It pulls a little to the left, like its owner. Take it.' },
          { who: 'hunter', text: 'Five arrows in the felt butts, then we talk about wolves. Breathe out, then loose.' },
        ],
      },
      {
        text: 'Put five arrows into the camp butts', objectives: [{ type: 'hit_target', count: 5, text: 'Arrows in the butts' }], marker: 'camp',
        setOnDone: ['lesson:reins'],
        outro: [
          { who: 'hunter', text: 'Not bad. You snatch at the release, but not bad. Now get up on that horse.' },
          { who: 'hunter', text: 'Ask him for a canter or the gallop, put up the bow, and let the reins lie. See if he holds his line.' },
        ],
      },
      {
        text: 'At the gallop, put up the bow and let the reins lie: he holds his line', objectives: [{ type: 'reins', text: 'Held his line, reins dropped' }],
        setOnDone: ['first:reins'],
        outro: [
          { who: 'hunter', text: 'He held it. Nothing in his mouth and he held it. That is his first, and yours.' },
          { who: 'hunter', text: 'The marks are up along the long lane by the cairn. Five hits, at the gallop. On the beat or off it.' },
          { who: 'hunter', text: 'When all four of his feet leave the ground the world holds still. Loose then: the arrow flies hard and true.' },
        ],
      },
      {
        text: 'Five hits on the marks along the long lane, at the gallop', objectives: [{ type: 'hit_lane', count: 5, gallop: true, text: 'Marks hit at the gallop' }],
        marker: 'crossroads',
        outro: [
          { who: 'hunter', text: 'Five. Did you feel it, the still moment? Then go and find something that moves.' },
        ],
      },
      {
        text: 'Bring down three wolves with the bow, from the saddle', objectives: [{ type: 'kill', archetype: 'wolf', weaponClass: 'bow', mounted: true, count: 3, text: 'Wolves shot from the saddle' }],
        marker: 'wolf_meadows',
      },
      {
        text: 'Return to Erbol', objectives: [{ type: 'talk', npc: 'hunter' }], marker: 'camp',
        outro: [
          { who: 'hunter', text: 'Three with the bow. Now you can say you hunt.' },
          { who: 'hunter', text: 'Take these reed javelins too. When a wolf gets close, the bow is slow and a dart in the face is fast.' },
        ],
      },
    ],
    reward: { xp: 50, tenge: 40, items: [{ item: 'jav_reed' }] },
  },
  {
    id: 'mq_courier', title: 'The Lotus Ride', kind: 'main', level: 5, giver: 'hunter', requires: ['mq_bow'],
    summary: 'Carry the elder\'s word up Snow Lotus Valley to Old Bakyt the eagle hunter, as fast as your horse will run.',
    intro: [
      { who: 'hunter', text: 'Sarybai has been asking after you. Go to his yurt; he will have work for a rider. He always does.' },
    ],
    steps: [
      {
        text: 'Report to Grandfather Sarybai at his yurt', objectives: [{ type: 'talk', npc: 'elder' }], marker: 'elder_yurt',
        outro: [
          { who: 'elder', text: 'A horse! And a fine bay. No, do not tell me his name. I will guess it at the fire.' },
          { who: 'elder', text: 'Listen. The balbals in the Field of Kings have turned their faces. Every one, toward the Golden Mound.' },
          { who: 'elder', text: 'Old Bakyt the eagle hunter must hear this. Carry my knot up Snow Lotus Valley. Ride hard: a courier\'s ride.' },
        ],
      },
      {
        text: 'Carry the elder\'s knot to the eagle hunter\'s hut: ride hard', objectives: [{ type: 'activity', activity: 'courier_lotus', text: 'Knot delivered' }],
        marker: 'eagle_hut',
        // his first (order 6.2; play/firsts.ts): on the ride up the valley he takes the stream and the steep path
        setOnDone: ['first:water'],
        outro: [
          { who: 'player', text: 'He checked at the stream and went in, and checked once on the steep path, and not again. He takes water now.' },
          { who: 'player', text: 'Hoofbeats behind me. Riders in red, coming up the valley fast. They followed me from the crossroads.' },
        ],
      },
      {
        text: 'Ride down the raiders at the mouth of Snow Lotus Valley',
        objectives: [{ type: 'kill', group: 'q_courier_raiders', count: 4, mounted: true, text: 'Raiders cut down from the saddle' }],
        marker: 'q_courier_raiders',
      },
      {
        text: 'Give the elder\'s knot to Old Bakyt', objectives: [{ type: 'talk', npc: 'eagle_hunter' }], marker: 'eagle_hut',
        outro: [
          { who: 'eagle_hunter', text: 'Raiders in the valley, and you rode through them to bring me a piece of string. Sarybai chooses well.' },
          { who: 'eagle_hunter', text: 'Faces toward the Golden Mound... So he is counting the days. So am I.' },
          { who: 'eagle_hunter', text: 'You fight from the saddle like a herder with a stick. Here, a naiza. At the gallop, let the horse drive it.' },
        ],
      },
    ],
    reward: { xp: 2000, tenge: 70, items: [{ item: 'spear_courier' }] },
  },
  {
    id: 'mq_eagle', title: 'Wings Over the Field', kind: 'main', level: 7, giver: 'eagle_hunter', requires: ['mq_courier'],
    summary: 'Win the trust of a golden eagle on the Leopard Crags, then scout the Field of Kings from the sky.',
    intro: [
      { who: 'eagle_hunter', text: 'You need eyes that see further than a horse can run. You need an eagle.' },
      { who: 'eagle_hunter', text: 'My eyrie is on the Leopard Crags. This summer the leopards are hunting her chicks. Something has stirred them.' },
      { who: 'eagle_hunter', text: 'Climb up and drive them off. Then we will see if she will have you.' },
    ],
    steps: [
      // the climb (order 6.1, src/game/data/climbs.ts): standing on top of the eyrie's crag sets climb:eyrie
      { text: 'Climb to the eyrie on the Leopard Crags', objectives: [{ type: 'flag', flag: 'climb:eyrie', text: 'Up the eyrie\'s ledges' }], marker: 'leopard_crags' },
      {
        text: 'Drive off the leopards stalking the eyrie', objectives: [{ type: 'kill', archetype: 'leopard', count: 4, text: 'Leopards driven off' }],
        marker: 'leopard_crags',
        outro: [{ who: 'player', text: 'On the ledge above, a golden eagle on her nest. She studies me with one eye, then the other.' }],
      },
      {
        text: 'Return to Old Bakyt', objectives: [{ type: 'talk', npc: 'eagle_hunter' }], marker: 'eagle_hut', setOnDone: ['unlock:eagle'],
        outro: [
          { who: 'eagle_hunter', text: 'She followed you down. See her, on the spruce? She has chosen. I did not think she would.' },
          { who: 'eagle_hunter', text: 'Her name is Aqqanat, White Wing. Raise your arm and she comes. Cast her up and you will see as she sees.' },
          { who: 'eagle_hunter', text: 'Now go east to the Field of Kings. Send her up and mark the stones that have turned. Three will tell us enough.' },
        ],
      },
      {
        text: 'Cast Aqqanat over the Field of Kings and mark three waking stones',
        objectives: [{ type: 'eagle_mark', tag: 'waking_stones', count: 3, text: 'Waking stones marked' }], marker: 'kurgan_field',
        outro: [{ who: 'player', text: 'From the sky: stone warriors in rings, every face toward the Golden Mound. And their shadows fall the wrong way.' }],
      },
      {
        text: 'Tell Grandfather Sarybai what the eagle saw', objectives: [{ type: 'talk', npc: 'elder' }], marker: 'elder_yurt',
        outro: [
          { who: 'elder', text: 'Shadows the wrong way. Then the old songs are true, and I am too old for true songs.' },
          { who: 'elder', text: 'Under the Golden Mound sleeps Altyn Khan, buried with his gold and forty riders. And he is waking.' },
        ],
      },
    ],
    reward: { xp: 1550, tenge: 90, items: [{ item: 'charm_owl' }, { item: 'kumis_old', count: 2 }], unlock: ['unlock:eagle'] },
  },
  {
    id: 'mq_stones', title: 'When the Stones Wake', kind: 'main', level: 10, giver: 'elder', requires: ['ch7_mares'],
    summary: 'At dusk the balbal stone warriors rise in the Field of Kings. Break them and their captain.',
    intro: [
      { who: 'elder', text: 'My grandfather set those stones straight after a flood. Now they stand up by themselves.' },
      { who: 'elder', text: 'At dusk they wake. Break them, and find the one who leads them.' },
      { who: 'elder', text: 'A sabre only rings on stone. Go to Temirkhan before the light goes; he has been at his anvil since the eagle came back.' },
    ],
    steps: [
      // order 6.7 (V2-BUILD 10, chapter 8): Temirkhan gives the axe before dusk
      {
        text: 'Go to Temirkhan before dusk', objectives: [{ type: 'talk', npc: 'smith', text: 'The axe from Temirkhan' }], marker: 'smith',
        give: [{ item: 'axe_bronze' }],
        outro: [
          { who: 'smith', text: 'An aybalta. Stone does not care how fast you ride at it. It cares how much iron comes down on it, and where.' },
          { who: 'smith', text: 'Do not ride at them. A balbal is a wall that walks. Ride past close and slow, and let the axe fall as you go by.' },
        ],
      },
      // the circle is a puzzle of shadows at dusk (order 6.1a's circle, src/game/puzzles.ts): it opens as the sun goes down
      {
        text: 'Turn the three Watchers in the circle so their hands\' shadows meet as the sun goes down',
        objectives: [{ type: 'flag', flag: 'puzzle:circle', text: 'The circle opens at dusk' }], marker: 'stone_ring',
        outro: [{ who: 'player', text: 'Three shadows on the mound stone. The Watchers step back, and out in the Field the stones stand up.' }],
      },
      {
        text: 'Break the balbal warriors waking in the Field of Kings, from the saddle or on foot',
        objectives: [{ type: 'kill', archetype: 'stone', count: 5, text: 'Balbals broken' }], marker: 'kurgan_field',
      },
      {
        // on foot: the horse will not go in among the Watchers (src/play/stones.ts)
        text: 'Go into the circle on foot, and break the Captain of the Watchers', objectives: [{ type: 'kill', enemy: 'stone_captain', count: 1 }], marker: 'stone_ring',
        outro: [{ who: 'player', text: 'The Captain falls to pieces. In the rubble lies a stone seal: forty riders around a sleeping king.' }],
      },
      {
        text: 'Bring the Seal of the Watchers to the elder', objectives: [{ type: 'talk', npc: 'elder' }], marker: 'elder_yurt',
        outro: [
          { who: 'elder', text: 'The Watchers were set there to keep him asleep. They were guarding a door, not a grave.' },
          { who: 'elder', text: 'Keep the seal. I think it is a key, and keys should be carried by those who can run.' },
          { who: 'elder', text: 'And we will not sleep under the Field with that door unlatched. Strike the yurts. We go up to the high camp tonight, and you ride on point.' },
        ],
      },
      // the move up (order 6.6, src/play/move-up-job.ts) is the chapter's last beat, and then your own yurt
      {
        text: 'Take the camp up the Coiling Dragon road to the high camp, on point', objectives: [{ type: 'flag', flag: 'move:up', text: 'The camp at the high camp' }],
        marker: 'sky_grasslands',
      },
      {
        text: 'Pitch your yurt at the high camp', objectives: [{ type: 'flag', flag: 'yurt:high', text: 'Your yurt pitched' }], marker: 'camp',
        outro: [{ who: 'elder', text: 'Higher than the Field, and nearer the sky. Sleep. Tomorrow my knots go out by the four roads.' }],
      },
    ],
    reward: { xp: 1350, tenge: 120, items: [{ item: 'seal_watchers' }, { item: 'kurt', count: 3 }] },
  },
  {
    id: 'mq_riders', title: 'The Host on the Ridge', kind: 'main', level: 12, giver: 'elder', requires: ['ch9_feast'],
    summary: 'A ghost host rides the Ridge of Riders by night. Meet it from the saddle and take its standard-bearer\'s horn.',
    intro: [
      { who: 'elder', text: 'The children hear hooves at night, up on the Ridge of Riders, where no herd grazes.' },
      { who: 'elder', text: 'They are not wrong. The Host rides again: the Forty who went into the ground with him, and all who followed.' },
      { who: 'elder', text: 'Go at night. Do not stand on the skyline. Ride through it.' },
    ],
    steps: [
      { text: 'Wait for nightfall', objectives: [{ type: 'phase', phase: 'night', text: 'Night falls' }], marker: 'campfire' },
      {
        text: 'Ride up onto the Ridge of Riders', objectives: [{ type: 'reach', poi: 'riders_ridge', mounted: true, text: 'On the ridge, in the saddle' }],
        marker: 'riders_ridge',
      },
      {
        // order 7.2 (play/host-ridge.ts): the Host rides past along the ridge and does not turn on you; his first, before
        // the fight (play/firsts.ts): he shies from the dead, and then he stands
        text: 'The Host rides past along the ridge: hold him beside it', objectives: [{ type: 'flag', flag: 'riders:beside', text: 'He stands while the dead ride past' }],
        marker: 'riders_ridge',
        setOnDone: ['first:dead'],
        outro: [{ who: 'player', text: 'He shied at the first of them, and at the second. By the last he stood, and let them go by at a hand\'s length.' }],
      },
      {
        text: 'The Host turns: meet it from the saddle, in passes at a gallop', objectives: [{ type: 'kill', archetype: 'ghostRider', mounted: true, count: 5, text: 'Ghost riders unhorsed' }],
        marker: 'riders_ridge',
      },
      {
        text: 'Bring down Kara Bek, the Host\'s standard-bearer', objectives: [{ type: 'kill', enemy: 'ghost_bek', count: 1 }], marker: 'ridge_bek',
        outro: [{ who: 'player', text: 'The pale bek falls without a sound. His horn rolls in the grass, still ringing.' }],
      },
      {
        text: 'Ask Saule the akyn what the Horn of the Host means', objectives: [{ type: 'talk', npc: 'bard' }], marker: 'campfire',
        outro: [
          { who: 'bard', text: 'The Horn of the Host. In the song, Kara Bek blew it once, and forty riders followed their khan into the dark.' },
          { who: 'bard', text: 'There is a last verse no one sings. The khan asked Tengri for a storm to stand over his grave forever.' },
          // (her line that sends you to Tengri's Table is at chapter 11's end now: order 7.3, quests-chapters.ts)
        ],
      },
    ],
    reward: { xp: 1700, tenge: 160, items: [{ item: 'horn_host' }, { item: 'kumis_old', count: 3 }] },
  },
  {
    id: 'mq_storm', title: 'Tengri\'s Table', kind: 'main', level: 15, giver: 'bard', requires: ['ch11_verse'],
    summary: 'A giant walks inside the storm on the Sky Meadow. Bring it down, and only from the saddle.',
    intro: [
      { who: 'bard', text: 'I will sing you the storm verse: "He walks in the rain, his spear is the lightning, his feet are the thunder."' },
      { who: 'bard', text: 'It is a terrible verse. I think it is also a true one.' },
    ],
    steps: [
      // order 7.7 (src/play/table.ts): the move down opens the chapter. The elder asks the way over the river, and the
      // camp comes down to the road camp in the storm (src/game/move.ts); his first is on the way
      {
        text: 'The storm is coming down off the Table onto the high camp: go to the elder', objectives: [{ type: 'talk', npc: 'elder' }], marker: 'elder_yurt',
        outro: [
          { who: 'elder', text: 'It has come down off the Table. We cannot sit up here under it. The camp goes down tonight, all of it, to the road.' },
          { who: 'elder', text: 'The river will be up by the time we reach it. The bridge is slow, one beast at a time, and keeps the felts dry.' },
          { who: 'elder', text: 'The ford is quick, and everything goes in wet.' },
          { who: 'elder', text: 'You have the young eyes. Which way?' },
        ],
      },
      {
        text: 'Tell the elder the way over the river, and bring the camp down to the road camp',
        objectives: [{ type: 'flag', flag: 'move:down', text: 'The camp at the road camp' }], marker: 'elder_yurt',
        setOnDone: ['first:thunder'],
        outro: [
          { who: 'elder', text: 'Down. What the storm took, it took. We will count it in the morning.' },
          { who: 'elder', text: 'Kozhakhmet would not come. He is up there with his horses, under that thing.' },
          { who: 'elder', text: 'Ride back up to him, and go alone: nobody else is going near the Table tonight.' },
        ],
      },
      {
        text: 'Ride back up alone to the Sky Meadow and find Kozhakhmet', objectives: [{ type: 'talk', npc: 'horsemaster' }], marker: 'herd_yurt',
        outro: [
          { who: 'horsemaster', text: 'So it has come to this. Look at the Table. That cloud has sat there for nine days.' },
          { who: 'horsemaster', text: 'It has legs of rain and a spear of fire. Only a horse is fast enough to stay out of its way.' },
          { who: 'horsemaster', text: 'Do not fight it on foot. Ride in, strike, ride away. Your horse is braver than you think.' },
          // order 7.7: the strokes are shown before they fall, and the pass goes in under him between them
          { who: 'horsemaster', text: 'Watch the grass. Where the fire will fall, the ground shows it first.' },
          { who: 'horsemaster', text: 'Go in under him between the strokes, at a gallop, and out the other side.' },
        ],
      },
      {
        text: 'Ride out onto Tengri\'s Table and face the storm', objectives: [{ type: 'reach', poi: 'storm_ground' }], marker: 'storm_ground',
        setOnStart: ['storm:summon'],
      },
      {
        // order 7.7 (src/play/table.ts WALKER): only a pass at a canter or more tells on him; one struck under him tells most
        text: 'Bring down the Storm Walker in passes: ride in under him between the strokes',
        objectives: [{ type: 'kill', enemy: 'storm_walker', mounted: true, count: 1, text: 'Storm Walker brought down' }], marker: 'q_storm_walker',
        // (his first, not to shy at thunder, is on the move down now: order 7.7)
        setOnDone: ['storm:broken'],
        outro: [{ who: 'player', text: 'The giant comes apart into rain. In the wet grass something blue still beats, like a heart.' }],
      },
      {
        text: 'Carry the Heart of the Storm home to Aq Bulaq', objectives: [{ type: 'talk', npc: 'elder' }], marker: 'elder_yurt',
        outro: [
          { who: 'elder', text: 'A seal, a horn, a heart. The three things the song says sealed him in. And you have brought them all out.' },
          { who: 'elder', text: 'No, do not look like that. They were already broken. You only carried them home.' },
          // order 8.1: chapter 13 follows, the gold bought back from the riders in red
          { who: 'elder', text: 'Now the gold. You saw it in the red camp. Whatever it costs us, it goes back into the mound.' },
        ],
      },
    ],
    reward: { xp: 300, tenge: 220, items: [{ item: 'storm_heart' }, { item: 'draught', count: 2 }] },
  },
  {
    id: 'mq_barrow', title: 'The Barrow of the Forty', kind: 'main', level: 18, giver: 'elder', requires: ['ch14_meadow'],
    summary: 'Open the Barrow of the Forty with the Seal of the Watchers and take the Golden Key from its guardian.',
    intro: [
      { who: 'elder', text: 'Take kumis, take a torch, and take your courage. Your eagle cannot follow you under the earth.' },
      { who: 'elder', text: 'Forty riders were buried with Altyn Khan to guard him forever. They take their duty very seriously.' },
    ],
    steps: [
      {
        text: 'Open the Barrow of the Forty with the Seal of the Watchers', objectives: [{ type: 'interact', target: 'barrow_door', text: 'Seal set in the door' }],
        marker: 'barrow_door', setOnDone: ['barrow:open'],
        outro: [{ who: 'player', text: 'The seal fits. Stone grinds on stone. Cold air breathes out of the mound, smelling of horse and old smoke.' }],
      },
      // order 8.3: every room asks its own: the hall a pack, the ossuary a puzzle, the chasm archers on a ledge and the jump
      {
        text: 'The Forty\'s hounds hold the Hall: stand against the pack and cross it',
        objectives: [
          { type: 'kill', enemy: 'grave_hound', count: 4, text: 'Hounds of the Forty laid down' },
          { type: 'flag', flag: 'barrow:hall', text: 'Hall of the Forty crossed' },
        ],
        marker: 'b_hall',
      },
      {
        text: 'A grille bars the chasm stair: cover the Forty\'s marks in the ossuary',
        objectives: [{ type: 'flag', flag: 'puzzle:barrow', text: 'Two stones on the marks' }],
        marker: 'b_ossuary',
        outro: [{ who: 'player', text: 'Behind the wall a weight drops. Back in the hall the grille over the chasm stair grinds up into the roof.' }],
      },
      {
        text: 'Jump the chasm under the archers\' bows, and lay them down on the far ledge',
        objectives: [
          { type: 'flag', flag: 'barrow:chasm', text: 'Chasm crossed' },
          { type: 'kill', group: 'b_chasm', count: 3, text: 'Archers on the ledge laid down' },
        ],
        marker: 'b_chasm',
      },
      {
        text: 'Defeat the Guardian of the Vault', objectives: [{ type: 'kill', enemy: 'tomb_guardian', count: 1 }], marker: 'b_guardian',
        setOnDone: ['barrow:guardian'],
        outro: [{ who: 'player', text: 'The Guardian kneels and its gold mask falls. Round its neck, on a thong, hangs a key shaped like a coiled leopard.' }],
      },
    ],
    reward: { xp: 6600, tenge: 300, items: [{ item: 'golden_key' }, { item: 'draught', count: 2 }] },
  },
  {
    id: 'mq_khan', title: 'The Sleeper in Gold', kind: 'main', level: 20, giver: 'elder', requires: ['mq_barrow'],
    summary: 'Open the gold door beneath the Golden Mound and end Altyn Khan, at a gallop, at sunrise.',
    intro: [
      { who: 'player', text: 'Beyond the vault, a door of beaten gold. Behind it something breathes, slow, like a sleeper about to turn over.' },
      { who: 'player', text: 'My horse waits at the barrow mouth. Aqqanat circles far above. I take out the leopard key.' },
    ],
    steps: [
      {
        text: 'Open the Gold Door with the Golden Key', objectives: [{ type: 'interact', target: 'gold_door', text: 'Gold door opened' }], marker: 'b_khan',
        setOnDone: ['khan:wake'],
        outro: [{ who: 'altyn_khan', text: 'Who rides on my grass? Who drinks from my river? Kneel, herder. All under this sky is gold, and gold is mine.' }],
      },
      {
        text: 'Withstand the Sleeper\'s wrath in the gold chamber', objectives: [{ type: 'flag', flag: 'khan:phase2', text: 'The Sleeper roused' }], marker: 'b_khan',
        outro: [{ who: 'player', text: 'The ceiling breaks: light, earth, gold. He bursts up through the mound and out onto the steppe.' }],
      },
      {
        text: 'He has broken out of the mound! Whistle for your horse and ride after him',
        objectives: [{ type: 'flag', flag: 'khan:phase3', text: 'Riding him down' }], marker: 'great_mound',
        outro: [{ who: 'altyn_khan', text: 'On horseback, then, as kings should die. Ride with me, herder, if you can keep up.' }],
      },
      {
        text: 'Break Altyn Khan at the gallop as the sun rises',
        objectives: [{ type: 'kill', enemy: 'altyn_khan', mounted: true, count: 1, text: 'The Sleeper broken' }], marker: 'great_mound',
        setOnDone: ['khan:fallen'],
        outro: [{ who: 'player', text: 'The sun clears the snow range. The gold on him turns to light, then to dust, then to nothing. The steppe is quiet.' }],
      },
      {
        text: 'Ride home to Aq Bulaq', objectives: [{ type: 'talk', npc: 'elder' }], marker: 'elder_yurt', setOnDone: ['game:complete'],
        outro: [
          { who: 'elder', text: 'The whole camp saw the light over the Field. Saule is already making the song. She says it needs more horses.' },
          { who: 'elder', text: 'Kenzhe\'s child. You came up the road on foot, with no horse and a short temper. Look at you now.' },
          { who: 'elder', text: 'This blade waited in my chest sixty summers. Tan Shyrak, Blade of Dawn: for the one who ended him. It is yours.' },
          { who: 'elder', text: 'Stay the summer. The grass is still tall, the herd still runs, and there is always another hill.' },
        ],
      },
    ],
    reward: { xp: 5000, tenge: 500, items: [{ item: 'sabre_dawn' }], unlock: ['game:complete'] },
  },
];
