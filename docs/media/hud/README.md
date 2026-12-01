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

- **What:** The rider on foot at Aq Bulaq: level badge, health and stamina bars top left, the main quest tracker under them, the round minimap with the clock top right and the menu column below it; NPC name plates over the camp. On a phone, the floating stick bottom left and the action pad bottom right; on a desktop, a hotbar of keys at the bottom instead.
- **Where:** Aq Bulaq, the rider at (30, 120); mid-story (level 6, "When the Stones Wake").
- **Why:** One DOM tree, three layouts chosen from the window and (pointer: coarse) (Hud.relayout in src/ui/hud.ts); landscape follows Genshin Impact, desktop the big PC MMOs (README.md, Platforms).

## At a gallop

<a href="gallop-p.jpg"><img src="gallop-p.jpg" height="180" alt="At a gallop, portrait 402x874"></a> <a href="gallop-l.jpg"><img src="gallop-l.jpg" height="180" alt="At a gallop, landscape 874x402"></a> <a href="gallop-d.jpg"><img src="gallop-d.jpg" height="180" alt="At a gallop, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The rider at full gallop on the Wolf Road: the horse's stamina bar (blue) joins the rider's under the health bar, the horse's name beside it, a wider field of view and a radial speed blur at the edges; the pad swaps to mounted actions.
- **Where:** The Wolf Road west of the crossroads, from (-30, -2) heading west.
- **Why:** A land lived on horseback: the gallop widens the lens and streaks the edges (tpFov in src/core/camera.ts; fx.speed in src/play/game.ts); the horse bar is in src/ui/hud.ts.

## The bow drawn, first person

<a href="bow-aim-p.jpg"><img src="bow-aim-p.jpg" height="180" alt="The bow drawn, first person, portrait 402x874"></a> <a href="bow-aim-l.jpg"><img src="bow-aim-l.jpg" height="180" alt="The bow drawn, first person, landscape 874x402"></a> <a href="bow-aim-d.jpg"><img src="bow-aim-d.jpg" height="180" alt="The bow drawn, first person, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** First person with the recurve drawn at the camp's straw butts: the bow and the drawing hand in the foreground, the crosshair ring closing as the draw fills, the HUD stripped back to bars, minimap and the fire and aim buttons.
- **Where:** The shooting line at Aq Bulaq (22, 96), aiming at the middle butt (8.8, 90.6).
- **Why:** With a ranged weapon in hand the game goes first person, like PUBG Mobile (README.md, Camera); the switch is one eased move (CameraRig.fp in src/core/camera.ts), the view model is src/actors/viewmodel.ts.

## In a fight

<a href="combat-p.jpg"><img src="combat-p.jpg" height="180" alt="In a fight, portrait 402x874"></a> <a href="combat-l.jpg"><img src="combat-l.jpg" height="180" alt="In a fight, landscape 874x402"></a> <a href="combat-d.jpg"><img src="combat-d.jpg" height="180" alt="In a fight, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Three Steppe Wolves round the rider mid-swing: red name plates with level and health over each wolf, damage numbers, the attack and skill buttons lit.
- **Where:** Wolf Meadows, the rider at (-130, 70). Staged: three level 2 wolves spawned; the rider cannot be hurt.
- **Why:** Enemy plates keep out from under the minimap and the menu column (floaters.safeTop in src/play/game.ts; src/ui/floaters.ts).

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

- **What:** The bag: gear slots for weapons, clothes and tack, the stacked inventory with rarity colours, and the selected item's card.
- **Where:** The bag button in the menu column, or I/B on a keyboard.
- **Why:** Gear, tack and consumables, sorted by kind and rarity (Logic.list in src/game/logic.ts; the panel in src/ui/menus.ts).

## The quest log

<a href="quests-p.jpg"><img src="quests-p.jpg" height="180" alt="The quest log, portrait 402x874"></a> <a href="quests-l.jpg"><img src="quests-l.jpg" height="180" alt="The quest log, landscape 874x402"></a> <a href="quests-d.jpg"><img src="quests-d.jpg" height="180" alt="The quest log, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The quest log: the main quest and side quests with their steps, the tracked one marked.
- **Where:** The scroll button in the menu column, or J/L on a keyboard.
- **Why:** An epic quest line in many steps plus side quests, bounties and happenings (ZONE-DESCRIPTION.md, Quests; src/game/data/quests-main.ts).

## The map

<a href="map-p.jpg"><img src="map-p.jpg" height="180" alt="The map, portrait 402x874"></a> <a href="map-l.jpg"><img src="map-l.jpg" height="180" alt="The map, landscape 874x402"></a> <a href="map-d.jpg"><img src="map-d.jpg" height="180" alt="The map, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The zone map: the painted terrain with roads, rivers and lakes, discovered places named, the rider's arrow and the quest marker.
- **Where:** The map button in the menu column, or M on a keyboard.
- **Why:** The whole 500 x 500 m zone on one page (paintMap in src/ui/mappaint.ts).

## The pause panel

<a href="pause-p.jpg"><img src="pause-p.jpg" height="180" alt="The pause panel, portrait 402x874"></a> <a href="pause-l.jpg"><img src="pause-l.jpg" height="180" alt="The pause panel, landscape 874x402"></a> <a href="pause-d.jpg"><img src="pause-d.jpg" height="180" alt="The pause panel, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The pause panel: volume, look sensitivity, invert, the Graphics tier and the new-game button.
- **Where:** The cog in the menu column, or Esc/P on a keyboard.
- **Why:** Settings sized for a thumb; the Graphics tier picks sharpness, shadows and glow (QUALITIES in src/core/engine.ts).

## Trading with the smith

<a href="shop-p.jpg"><img src="shop-p.jpg" height="180" alt="Trading with the smith, portrait 402x874"></a> <a href="shop-l.jpg"><img src="shop-l.jpg" height="180" alt="Trading with the smith, landscape 874x402"></a> <a href="shop-d.jpg"><img src="shop-d.jpg" height="180" alt="Trading with the smith, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Temirkhan's shop: Buy and Sell tabs, his stock with prices in tenge, the purse at the top.
- **Where:** Tack & Blades (26, 112) in Aq Bulaq: talk to the smith and pick Trade.
- **Why:** Tenge from fights and quests buys gear and tack (Logic.buy in src/game/logic.ts; npcs.ts vendor lists).

## The bounty board

<a href="bounty-board-p.jpg"><img src="bounty-board-p.jpg" height="180" alt="The bounty board, portrait 402x874"></a> <a href="bounty-board-l.jpg"><img src="bounty-board-l.jpg" height="180" alt="The bounty board, landscape 874x402"></a> <a href="bounty-board-d.jpg"><img src="bounty-board-d.jpg" height="180" alt="The bounty board, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The bounty board: three bounties posted with their targets, levels and rewards, and Accept buttons.
- **Where:** The Bounty Board (20, 90) at the west edge of Aq Bulaq.
- **Why:** A bounty board (ZONE-DESCRIPTION.md, Quests); three at a time, active ones stay (Logic.bountyBoard in src/game/logic.ts).

## The title card

<a href="title-p.jpg"><img src="title-p.jpg" height="180" alt="The title card, portrait 402x874"></a> <a href="title-l.jpg"><img src="title-l.jpg" height="180" alt="The title card, landscape 874x402"></a> <a href="title-d.jpg"><img src="title-d.jpg" height="180" alt="The title card, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The title card: "Nalati Grasslands" over the rider and the valley in a slow drift, the line "A herder, a horse and an eagle. A king who sleeps in gold under the hill.", the Ride Out button. Weak: in landscape and desktop the camp poplars hide most of the rider.
- **Where:** The first screen of every session.
- **Why:** The card lifts and the camera settles behind the rider with no cut (Front.showTitle in src/ui/front.ts; the title camera in src/play/game.ts).

## Naming the stallion

<a href="name-the-horse-p.jpg"><img src="name-the-horse-p.jpg" height="180" alt="Naming the stallion, portrait 402x874"></a> <a href="name-the-horse-l.jpg"><img src="name-the-horse-l.jpg" height="180" alt="Naming the stallion, landscape 874x402"></a> <a href="name-the-horse-d.jpg"><img src="name-the-horse-d.jpg" height="180" alt="Naming the stallion, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The naming panel: "Name your stallion", a line about what a name means, the name field and three suggestions.
- **Where:** After breaking the stallion on the Running Ground, back at the Horse-Master's Yurt (the quest "A Horse Is the Wind", step 4).
- **Why:** Break a wild stallion and name him; whistle and he comes (ZONE-DESCRIPTION.md, In the zone; Menus.askName in src/ui/menus.ts).

## Falling in battle

<a href="fallen-p.jpg"><img src="fallen-p.jpg" height="180" alt="Falling in battle, portrait 402x874"></a> <a href="fallen-l.jpg"><img src="fallen-l.jpg" height="180" alt="Falling in battle, landscape 874x402"></a> <a href="fallen-d.jpg"><img src="fallen-d.jpg" height="180" alt="Falling in battle, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The fall: the screen drained to grey and darkened over the fallen rider, wolves standing over him, the death card.
- **Where:** Any fight lost; here Wolf Meadows.
- **Why:** Falling in battle is a breath of grey, then you wake by the camp fire (deadT in src/play/game.ts; Front.death in src/ui/front.ts).

## Low health

<a href="low-health-p.jpg"><img src="low-health-p.jpg" height="180" alt="Low health, portrait 402x874"></a> <a href="low-health-l.jpg"><img src="low-health-l.jpg" height="180" alt="Low health, landscape 874x402"></a> <a href="low-health-d.jpg"><img src="low-health-d.jpg" height="180" alt="Low health, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Under a fifth of health: the health bar short and pulsing red, a Grey Hunter closing on the right, and the "Discovered: Wolf Meadows" banner from riding into the meadows.
- **Where:** Wolf Meadows (-130, 70). Staged: health set to a fifth, two Grey Hunters spawned (one is hidden in the grass).
- **Why:** Low health is felt as well as read: a pulsing bar, a red edge and a heartbeat loop (hp.low in src/ui/style.ts; heartbeat_low in src/play/game.ts).

## A place discovered

<a href="discovered-p.jpg"><img src="discovered-p.jpg" height="180" alt="A place discovered, portrait 402x874"></a> <a href="discovered-l.jpg"><img src="discovered-l.jpg" height="180" alt="A place discovered, landscape 874x402"></a> <a href="discovered-d.jpg"><img src="discovered-d.jpg" height="180" alt="A place discovered, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The "Discovered" banner across the middle: "The Wishing Elm" over the tree.
- **Where:** Riding into a place not yet found; here the Wishing Elm (-128, 44). Staged: the discover event raised by script.
- **Why:** Secrets, vistas and places all over, each announced once (ZONE-DESCRIPTION.md; the discover handler in src/play/game.ts).

## Level up

<a href="level-up-p.jpg"><img src="level-up-p.jpg" height="180" alt="Level up, portrait 402x874"></a> <a href="level-up-l.jpg"><img src="level-up-l.jpg" height="180" alt="Level up, landscape 874x402"></a> <a href="level-up-d.jpg"><img src="level-up-d.jpg" height="180" alt="Level up, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Level 7 reached: the badge turns to 7, +2000 XP rises over the rider and lands in the feed, and the level's new bow skill is announced across the middle: "New skill: Eagle's Eye" with its one-line how-to.
- **Where:** Any time XP crosses a level; here at Aq Bulaq. Staged: XP added by script.
- **Why:** Levels 1 to 15, levelled by fighting (ZONE-DESCRIPTION.md); each new skill is told the moment it unlocks (unlockLevel in src/game/data/skills.ts).

## In the barrow

<a href="underground-p.jpg"><img src="underground-p.jpg" height="180" alt="In the barrow, portrait 402x874"></a> <a href="underground-l.jpg"><img src="underground-l.jpg" height="180" alt="In the barrow, landscape 874x402"></a> <a href="underground-d.jpg"><img src="underground-d.jpg" height="180" alt="In the barrow, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** In the Hall of the Forty with a Barrow Wight and a Wight Archer closing: torchlit stone, their plates, the HUD unchanged.
- **Where:** Hall of the Forty, in the barrow (133, 44). Staged: two wights spawned.
- **Why:** Under the mounds the steppe falls silent and the light is torch only (src/play/game.ts); the barrow is levels 12 to 14 (src/game/data/spawns.ts).

## In a race

<a href="race-p.jpg"><img src="race-p.jpg" height="180" alt="In a race, portrait 402x874"></a> <a href="race-l.jpg"><img src="race-l.jpg" height="180" alt="In a race, landscape 874x402"></a> <a href="race-d.jpg"><img src="race-d.jpg" height="180" alt="In a race, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Valley Sprint under way: the race timer and checkpoint count, the next ring ahead on the course, rival riders.
- **Where:** The Valley Sprint, from the post at (-9, 62).
- **Why:** Horse racing is a required feature (ZONE-DESCRIPTION.md, Features); the race HUD is in src/play/ridingviews.ts.

## The ending card

<a href="ending-p.jpg"><img src="ending-p.jpg" height="180" alt="The ending card, portrait 402x874"></a> <a href="ending-l.jpg"><img src="ending-l.jpg" height="180" alt="The ending card, landscape 874x402"></a> <a href="ending-d.jpg"><img src="ending-d.jpg" height="180" alt="The ending card, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The last card after the final quest: the tale's end with a tally of level, tales told, places found and keepsakes.
- **Where:** After the elder's last words once Altyn Khan has fallen.
- **Why:** Done when you can play from level 1 to beating the final boss (README.md); Front.showEnd in src/ui/front.ts.
