# The HUD

The HUD in its contexts and every panel, in portrait, landscape and desktop (src/ui/hud.ts, src/ui/menus.ts, src/ui/front.ts).

Re-shoot: `node tools/media/shoot.mjs hud/` (see `../README.md`). Captions live in `tools/media/shots.js`; regenerate this file with `node tools/media/readme.mjs`.

## Contents

- [Exploring on foot](#exploring-on-foot)
- [At a gallop](#at-a-gallop)
- [The bow drawn, first person](#the-bow-drawn-first-person)
- [In a fight](#in-a-fight)
- [A boss fight](#a-boss-fight)
- [A conversation](#a-conversation)
- [The bag](#the-bag)
- [The quest log](#the-quest-log)
- [The map](#the-map)
- [The pause panel](#the-pause-panel)
- [Trading with the smith](#trading-with-the-smith)
- [The bounty board](#the-bounty-board)
- [The title card](#the-title-card)
- [Naming the stallion](#naming-the-stallion)
- [Falling in battle](#falling-in-battle)
- [Low health](#low-health)
- [A place discovered](#a-place-discovered)
- [Level up](#level-up)
- [In the barrow](#in-the-barrow)
- [In a race](#in-a-race)
- [The ending card](#the-ending-card)

## Exploring on foot

<a href="explore-p.jpg"><img src="explore-p.jpg" height="180" alt="Exploring on foot, portrait 402x874"></a> <a href="explore-l.jpg"><img src="explore-l.jpg" height="180" alt="Exploring on foot, landscape 874x402"></a> <a href="explore-d.jpg"><img src="explore-d.jpg" height="180" alt="Exploring on foot, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The rider on foot at Aq Bulaq in the quiet brass HUD: the tale's way at the top (the quest, the distance and the step), the minimap with the clock, and five actions under the right thumb, each with its word (strike, whirlwind, guard, dodge, jump); quest-givers marked over the camp. On a desktop the actions are a hotbar along the bottom with their keys, and the minimap sits bottom left.
- **Where:** Aq Bulaq, the rider at (30, 120); mid-story (level 10, "When the Stones Wake").
- **Why:** The HUD shows what is needed and goes when it is not; five things sit under the right thumb and each has its word (src/ui/screen/quiet.ts, fed by src/ui/hud.ts; the brass look in src/ui/screen/css.ts).

## At a gallop

<a href="gallop-p.jpg"><img src="gallop-p.jpg" height="180" alt="At a gallop, portrait 402x874"></a> <a href="gallop-l.jpg"><img src="gallop-l.jpg" height="180" alt="At a gallop, landscape 874x402"></a> <a href="gallop-d.jpg"><img src="gallop-d.jpg" height="180" alt="At a gallop, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** At full gallop on the Wolf Road: the HUD down to the way at the top and the horse's pace bottom right (GALLOP and its marks), the minimap gone, the thumb's actions turned to burst, ease and whistle; the lens widens and the edges streak.
- **Where:** The Wolf Road west of the crossroads, from (-30, -2) heading west.
- **Why:** In the saddle on open ground the quiet HUD shows two readouts, the way and the horse (src/ui/screen/quiet.ts); the gallop widens the lens (tpFov in src/core/camera.ts).

## The bow drawn, first person

<a href="bow-aim-p.jpg"><img src="bow-aim-p.jpg" height="180" alt="The bow drawn, first person, portrait 402x874"></a> <a href="bow-aim-l.jpg"><img src="bow-aim-l.jpg" height="180" alt="The bow drawn, first person, landscape 874x402"></a> <a href="bow-aim-d.jpg"><img src="bow-aim-d.jpg" height="180" alt="The bow drawn, first person, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** First person with the recurve drawn at the camp's straw butts: the bow and the drawing hand in the foreground, the crosshair on the middle butt, the thumb's actions turned to loose, steady, the volley, jump and dodge.
- **Where:** The shooting line at Aq Bulaq (22, 96), aiming at the middle butt (8.8, 90.6).
- **Why:** With a ranged weapon in hand the game goes first person (README.md, Camera); the switch is one eased move (src/core/camera.ts), the view model is src/actors/viewmodel.ts.

## In a fight

<a href="combat-p.jpg"><img src="combat-p.jpg" height="180" alt="In a fight, portrait 402x874"></a> <a href="combat-l.jpg"><img src="combat-l.jpg" height="180" alt="In a fight, landscape 874x402"></a> <a href="combat-d.jpg"><img src="combat-d.jpg" height="180" alt="In a fight, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Steppe Wolves round the rider in the meadow grass: the wolf's name, level and bar across the top, a plate over each wolf, the rider's own health under his name at the left.
- **Where:** Wolf Meadows, the rider at (-130, 70). Staged: three level 2 wolves spawned; the rider cannot be hurt.
- **Why:** In a fight the HUD shows who it is with (src/ui/screen/quiet.ts; the plates in src/ui/floaters.ts).

## A boss fight

<a href="boss-p.jpg"><img src="boss-p.jpg" height="180" alt="A boss fight, portrait 402x874"></a> <a href="boss-l.jpg"><img src="boss-l.jpg" height="180" alt="A boss fight, landscape 874x402"></a> <a href="boss-d.jpg"><img src="boss-d.jpg" height="180" alt="A boss fight, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Storm Walker, a giant of rain and cloud with lightning in his veins, striding across Tengri's Table; the boss bar across the top with his name, title and phase pips, the rider on horseback watching from 66 m.
- **Where:** Tengri's Table (196, -186), at the main quest "Tengri's Table". Staged: the walker spawned, the lens held behind the rider.
- **Why:** A giant walks inside some storms, fought only from the saddle (ZONE-DESCRIPTION.md, In the zone); the boss bar takes the top of the screen and plates step down under it (src/ui/hud.ts, src/play/game.ts).

## A conversation

<a href="dialogue-p.jpg"><img src="dialogue-p.jpg" height="180" alt="A conversation, portrait 402x874"></a> <a href="dialogue-l.jpg"><img src="dialogue-l.jpg" height="180" alt="A conversation, landscape 874x402"></a> <a href="dialogue-d.jpg"><img src="dialogue-d.jpg" height="180" alt="A conversation, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Talking to Grandfather Sarybai: the camera frames him over the rider's shoulder, his name and title and the typed line in the panel at the bottom, the rest of the HUD hidden.
- **Where:** The Elder's Yurt (46, 80) in Aq Bulaq.
- **Why:** A conversation frames the speaker over the rider's shoulder (talkCam in src/play/game.ts); the panel is src/ui/menus.ts.

## The bag

<a href="bag-p.jpg"><img src="bag-p.jpg" height="180" alt="The bag, portrait 402x874"></a> <a href="bag-l.jpg"><img src="bag-l.jpg" height="180" alt="The bag, landscape 874x402"></a> <a href="bag-d.jpg"><img src="bag-d.jpg" height="180" alt="The bag, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The saddlebags: the purse at the top, gear slots for weapons, clothes and tack, the rider's level, health, stamina, attack, armour and crit, then what he carries with counts; "Choose something to look at it" at the bottom.
- **Where:** The bag button at the top of the screen, or B on a keyboard.
- **Why:** Gear, tack and consumables, sorted by kind and rarity (src/game/logic.ts; the panel in src/ui/menus.ts).

## The quest log

<a href="quests-p.jpg"><img src="quests-p.jpg" height="180" alt="The quest log, portrait 402x874"></a> <a href="quests-l.jpg"><img src="quests-l.jpg" height="180" alt="The quest log, landscape 874x402"></a> <a href="quests-d.jpg"><img src="quests-d.jpg" height="180" alt="The quest log, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The journal: Tales, Song and Lessons; the main quest (level 10, "When the Stones Wake") with its step, rewards and the Tracking button, then the beats heard on the way, each with its chapter.
- **Where:** The journal, from the pause panel, or J on a keyboard.
- **Why:** An epic quest line in many chapters plus side quests, bounties and calls (ZONE-DESCRIPTION.md, Quests; src/game/data/quests-main.ts).

## The map

<a href="map-p.jpg"><img src="map-p.jpg" height="180" alt="The map, portrait 402x874"></a> <a href="map-l.jpg"><img src="map-l.jpg" height="180" alt="The map, landscape 874x402"></a> <a href="map-d.jpg"><img src="map-d.jpg" height="180" alt="The map, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The zone map: the painted valley with roads, river and lakes, the places found named, the rider's arrow, "Tap the map to set a pin", and the zone's completion beside it: story, side quests, places, vistas, hoards, petroglyphs and medals.
- **Where:** The minimap, tapped, or M on a keyboard.
- **Why:** The whole 500 x 500 m zone on one page (paintMap in src/ui/mappaint.ts).

## The pause panel

<a href="pause-p.jpg"><img src="pause-p.jpg" height="180" alt="The pause panel, portrait 402x874"></a> <a href="pause-l.jpg"><img src="pause-l.jpg" height="180" alt="The pause panel, landscape 874x402"></a> <a href="pause-d.jpg"><img src="pause-d.jpg" height="180" alt="The pause panel, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Rest a moment: Ride On, Save Now, Unstuck and Photo Mode, then the settings: look speeds for touch, mouse and pad, invert, music, sound, voices and the world, and the Graphics choice (Auto, Light, Smooth, Balanced, Rich). On a desktop the rider's title, his tale and his horse stand in a column on the left.
- **Where:** The button at the top of the screen, or Esc on a keyboard.
- **Why:** Settings sized for a thumb; the Graphics choice picks sharpness, shadows and glow (QUALITIES in src/core/engine.ts).

## Trading with the smith

<a href="shop-p.jpg"><img src="shop-p.jpg" height="180" alt="Trading with the smith, portrait 402x874"></a> <a href="shop-l.jpg"><img src="shop-l.jpg" height="180" alt="Trading with the smith, landscape 874x402"></a> <a href="shop-d.jpg"><img src="shop-d.jpg" height="180" alt="Trading with the smith, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Temirkhan's shop: Buy and Sell, his blades, spears, bows, javelins and clothes with their damage or armour and level, prices in tenge, the purse at the top.
- **Where:** Tack & Blades (26, 112) in Aq Bulaq: talk to the smith and pick Trade.
- **Why:** Tenge from fights and quests buys gear and tack (src/game/logic.ts; the vendor lists in src/game/data/npcs.ts).

## The bounty board

<a href="bounty-board-p.jpg"><img src="bounty-board-p.jpg" height="180" alt="The bounty board, portrait 402x874"></a> <a href="bounty-board-l.jpg"><img src="bounty-board-l.jpg" height="180" alt="The bounty board, landscape 874x402"></a> <a href="bounty-board-d.jpg"><img src="bounty-board-d.jpg" height="180" alt="The bounty board, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The bounty board: three bounties, each with its level, a line about the quarry, the XP and tenge it pays and a Take It button.
- **Where:** The Bounty Board (20, 90) at the west edge of Aq Bulaq.
- **Why:** A bounty board (ZONE-DESCRIPTION.md, Quests); three at a time, the taken ones stay (src/game/logic.ts).

## The title card

<a href="title-p.jpg"><img src="title-p.jpg" height="180" alt="The title card, portrait 402x874"></a> <a href="title-l.jpg"><img src="title-l.jpg" height="180" alt="The title card, landscape 874x402"></a> <a href="title-d.jpg"><img src="title-d.jpg" height="180" alt="The title card, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The title card: "Nalati Grasslands, a tale of the high steppe", the line "A herder, a horse and an eagle. A king who sleeps in gold under the hill.", Ride Out, a sound hint and Credits, over the rider and his horse at the edge of the camp.
- **Where:** The first screen of every session.
- **Why:** The card lifts and the camera settles behind the rider with no cut (src/ui/screen/title.ts; the title camera in src/play/game.ts).

## Naming the stallion

<a href="name-the-horse-p.jpg"><img src="name-the-horse-p.jpg" height="180" alt="Naming the stallion, portrait 402x874"></a> <a href="name-the-horse-l.jpg"><img src="name-the-horse-l.jpg" height="180" alt="Naming the stallion, landscape 874x402"></a> <a href="name-the-horse-d.jpg"><img src="name-the-horse-d.jpg" height="180" alt="Naming the stallion, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The naming panel over a blurred meadow: "Name your stallion", a line about what a name means, the name field and three suggestions, "This is his name".
- **Where:** After breaking the stallion on the Running Ground, back at the Horse-Master's Yurt (the quest "A Horse Is the Wind", step 4).
- **Why:** Break a wild stallion and name him; whistle and he comes (ZONE-DESCRIPTION.md, In the zone; Menus.askName in src/ui/menus.ts).

## Falling in battle

<a href="fallen-p.jpg"><img src="fallen-p.jpg" height="180" alt="Falling in battle, portrait 402x874"></a> <a href="fallen-l.jpg"><img src="fallen-l.jpg" height="180" alt="Falling in battle, landscape 874x402"></a> <a href="fallen-d.jpg"><img src="fallen-d.jpg" height="180" alt="Falling in battle, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The fall: the screen drained to dark grey over the fallen rider in the grass, "The steppe takes: You have fallen" and its line.
- **Where:** Any fight lost; here Wolf Meadows.
- **Why:** Falling in battle is a breath of grey, then you wake by the camp fire (deadT in src/play/game.ts; src/ui/front.ts).

## Low health

<a href="low-health-p.jpg"><img src="low-health-p.jpg" height="180" alt="Low health, portrait 402x874"></a> <a href="low-health-l.jpg"><img src="low-health-l.jpg" height="180" alt="Low health, landscape 874x402"></a> <a href="low-health-d.jpg"><img src="low-health-d.jpg" height="180" alt="Low health, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Under a fifth of health: the rider's bar short and red at the left, a Grey Hunter's name and bar across the top and two wolves closing, the "Discovered: Wolf Meadows" banner fading.
- **Where:** Wolf Meadows (-130, 70). Staged: health set to a fifth, two Grey Hunters spawned.
- **Why:** The rider's health comes up when he is hurt and goes when he is not (src/ui/screen/quiet.ts); heartbeat_low in src/play/game.ts.

## A place discovered

<a href="discovered-p.jpg"><img src="discovered-p.jpg" height="180" alt="A place discovered, portrait 402x874"></a> <a href="discovered-l.jpg"><img src="discovered-l.jpg" height="180" alt="A place discovered, landscape 874x402"></a> <a href="discovered-d.jpg"><img src="discovered-d.jpg" height="180" alt="A place discovered, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The "Discovered" line over the tree: "The Wishing Elm", the rider and his horse below it.
- **Where:** Riding into a place not yet found; here the Wishing Elm (-128, 44). Staged: the discover event raised by script.
- **Why:** Secrets, vistas and places all over, each announced once (ZONE-DESCRIPTION.md; the discover handler in src/play/game.ts).

## Level up

<a href="level-up-p.jpg"><img src="level-up-p.jpg" height="180" alt="Level up, portrait 402x874"></a> <a href="level-up-l.jpg"><img src="level-up-l.jpg" height="180" alt="Level up, landscape 874x402"></a> <a href="level-up-d.jpg"><img src="level-up-d.jpg" height="180" alt="Level up, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Level 10 reached: "The steppe remembers: Level 10" with the new health and stamina across the middle, +3200 XP rising over the rider and the experience line at the top left.
- **Where:** Any time XP crosses a level; here at Aq Bulaq. Staged: XP added by script.
- **Why:** Levels 1 to 15, levelled by fighting (ZONE-DESCRIPTION.md); each level is told the moment it comes (src/game/logic.ts).

## In the barrow

<a href="underground-p.jpg"><img src="underground-p.jpg" height="180" alt="In the barrow, portrait 402x874"></a> <a href="underground-l.jpg"><img src="underground-l.jpg" height="180" alt="In the barrow, landscape 874x402"></a> <a href="underground-d.jpg"><img src="underground-d.jpg" height="180" alt="In the barrow, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** In the Hall of the Forty with a Barrow Wight and a Wight Archer closing: torchlit stone and red columns, the archer's shot a red line on the floor, their plates, the tale's way reading "The Barrow of the Forty".
- **Where:** Hall of the Forty, in the barrow (133, 44). Staged: two wights spawned.
- **Why:** Under the mounds the steppe falls silent and the light is torch only (src/play/game.ts); the barrow is levels 12 to 14 (src/game/data/spawns.ts).

## In a race

<a href="race-p.jpg"><img src="race-p.jpg" height="180" alt="In a race, portrait 402x874"></a> <a href="race-l.jpg"><img src="race-l.jpg" height="180" alt="In a race, landscape 874x402"></a> <a href="race-d.jpg"><img src="race-d.jpg" height="180" alt="In a race, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Valley Sprint under way: the race clock and gate count with the medal times at the top, the next gate a ring of light ahead on the road, rivals alongside.
- **Where:** The Valley Sprint, from the post at (-9, 62).
- **Why:** Horse racing is a required feature (ZONE-DESCRIPTION.md, Features); the race in src/play/riding.ts.

## The ending card

<a href="ending-p.jpg"><img src="ending-p.jpg" height="180" alt="The ending card, portrait 402x874"></a> <a href="ending-l.jpg"><img src="ending-l.jpg" height="180" alt="The ending card, landscape 874x402"></a> <a href="ending-d.jpg"><img src="ending-d.jpg" height="180" alt="The ending card, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The ending card over the dimmed camp: "The Sleeper is broken: The steppe is quiet", a line about the herder and his horse, the tally (level, tales told, places found, keepsakes, his name and riders at the horn) and Keep Riding.
- **Where:** After the final boss and every quest; here at Aq Bulaq. Staged: the whole story finished by script.
- **Why:** The game ends and the steppe stays open (ZONE-DESCRIPTION.md, Main quest; src/ui/front.ts).
