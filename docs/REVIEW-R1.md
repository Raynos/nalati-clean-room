# Zone review, round 1: Nalati

> Written by: Claude (Opus 5.5 merger lane)

A review of this game as an MMO zone, made 2026-12-01 at commit
`62b9bfe`. Two reviewers played it separately and scored 56 criteria
out of 10 in six groups (G graphics, W zone and content, M a good and
fun MMO, A animation and detail, U UI and HUD, P polish); a third
merged the two. A `?` means nobody had the evidence to score it. Read
"Top ten gaps" and "Fix-first" for what to do next; `BORROW-R1.md`
beside this file is the build brief that follows from it.

**Evidence paths.** `O/` and `C/` are the Opus reviewer's shots and
logs and the Codex reviewer's captures and logs; they are kept outside
this repo. `CS/` and `Z/` are this repo at the commit above, and `M/`
is its `docs/media/`.

## How it was played

- **Opus:** 15 min 18 s by hand at phone portrait 402x874 (the elder,
  the wolf raid, a death, the wolf quest, a side quest, the archery
  range, the bow, two lambs, the climb to the Rim of the Sky, the
  Horse-Master), then panels in portrait, landscape and desktop, a
  buy and a sell. The zone's bot on a fresh save finished the main
  quest, level 1 to 15, all three bosses and the ending card; a
  second bot run from a camp respawn was BLOCKED at the Sky Meadow
  cliff. Elites and bosses seen through the bot only.
- **Codex:** a recorded 15-minute opening by hand on synthetic touch
  at 402x874, then hand fights in every band (yearlings, reed boar,
  horse thieves, crag leopard, balbal, lancers, wights), the Captain
  elite and both phases of Altyn Khan, with the zone's bot doing the
  walks between; landscape 874x402 and desktop 1440x900 checks, a
  verified sell, Escape handling, a reload from the title.
- **Merger:** read both drafts, opened the captures behind every split
  of two or more, and checked three claims in the source at the SHA
  (nameplate colours, right-click aim, the loading page). Captures and
  the rubric settled every split, so the zone was not served again.

## Scores

| Id  | Merged | Opus | Codex | Id  | Merged | Opus | Codex |
|-----|-------:|-----:|------:|-----|-------:|-----:|------:|
| G1  |      6 |    6 |     7 | M11 |      7 |    7 |     8 |
| G2  |      6 |    5 |     7 | M12 |      7 |    6 |     7 |
| G3  |      7 |    7 |     7 | A1  |      5 |    5 |     6 |
| G4  |      6 |    5 |     7 | A2  |      6 |    5 |     7 |
| G5  |      7 |    7 |     8 | A3  |      6 |    6 |     7 |
| G6  |      6 |    6 |     7 | A4  |      6 |    5 |     7 |
| W1  |      6 |    7 |     6 | A5  |      7 |    6 |     7 |
| W2  |      8 |    8 |     8 | A6  |      6 |    5 |     6 |
| W3  |      8 |    8 |     8 | A7  |      5 |    5 |     6 |
| W4  |      8 |    8 |     8 | A8  |      6 |    5 |     7 |
| W5  |      8 |    7 |     8 | U1  |      8 |    8 |     8 |
| W6  |      7 |    7 |     7 | U2  |      0 |    1 |     0 |
| W7  |      7 |    7 |     8 | U3  |      4 |    5 |     4 |
| W8  |      7 |    7 |     7 | U4  |      ? |    6 |     ? |
| W9  |      6 |    7 |     6 | U5  |      6 |    7 |     6 |
| W10 |      6 |    6 |     7 | U6  |      6 |    7 |     6 |
| W11 |      6 |    7 |     6 | U7  |      5 |    6 |     5 |
| W12 |      8 |    8 |     8 | U8  |      5 |    5 |     6 |
| M1  |      5 |    5 |     5 | U9  |      7 |    7 |     7 |
| M2  |      6 |    6 |     6 | U10 |      4 |    4 |     4 |
| M3  |      8 |    8 |     7 | U11 |      4 |    4 |     4 |
| M4  |      6 |    6 |     6 | P1  |      6 |    6 |     7 |
| M5  |      6 |    6 |     7 | P2  |      6 |    6 |     6 |
| M6  |      6 |    7 |     6 | P3  |      6 |    6 |     6 |
| M7  |      5 |    5 |     5 | P4  |      5 |    6 |     5 |
| M8  |      7 |    6 |     7 | P5  |      7 |    8 |     6 |
| M9  |      6 |    6 |     6 | P6  |      ? |    ? |     ? |
| M10 |      8 |    7 |     8 | P7  |      8 |    8 |     8 |

### Category scores

| Category                              | Merged | `?` | Opus | Codex |
|---------------------------------------|-------:|----:|-----:|------:|
| G Graphics                            |   6.33 |   0 | 6.00 |  7.17 |
| W Good zone, good content, good world |   7.08 |   0 | 7.25 |  7.25 |
| M Good and fun MMO                    |   6.42 |   0 | 6.25 |  6.50 |
| A Well animated, well detailed        |   5.88 |   0 | 5.25 |  6.62 |
| U UI and HUD well designed            |   4.90 |   1 | 5.45 |  5.00 |
| P Polished and detailed, no slop      |   6.33 |   1 | 6.67 |  6.33 |
| **Overall**                           |   6.16 |   2 | 6.15 |  6.48 |

A category averages its scored criteria; `?` is left out. The overall
is the mean of the six categories.

## G: Graphics

**G1 Look and feel: 6** (opus 6, codex 7)
Strength: A coherent stylised low-poly steppe with a warm-sun, cool-
shadow grade: the live title shows ribbons, sunlit poplars, the bridge,
snow peaks in haze and the blue-and-gold rider, one identity from the
first frame. It is its own style and never reads as AI concept art.
Weakness: It is clean low-poly more than the living gouache ZONE-
DESCRIPTION asks for: poplars are hexagonal leaf cards, cliffs are flat
painted stripes, and near the camera broad grass cards and simple
anatomy break the finish. Distance and foreground look finished to
different standards, so it is pleasant rather than a wow.
Evidence: `O/shots/p-title.png`, `O/shots/p-02-bridge.png`,
`C/02-title.png`, `C/03-spawn.png`, `C/14-elder-dialogue.png`,
`M/golden/valley-from-the-ford.jpg`.

**G2 Detail of the zone: 6** (opus 5, codex 7)
Strength: The camp is well dressed: yurts with felt seams, roof ropes
and patterned bands, a ribbon pole, cook shelter, carts, wood piles,
smoke, the bounty board, archery butts and a corral with sheep. Grass
height and wildflower patches give the meadows texture at walking pace.
Weakness: Materials are flat colour almost everywhere; cliffs and the
waterfall walls repeat the same striped stone bands, and the barrow is
plain brick tiles, red stripes and square pillars. Outside the camp,
long slopes are bare grass with few props.
Evidence: `O/shots/p-19-stuck-corral.png`, `O/shots/p-34-climb.png`,
`C/04-bridge.png`, `C/13-elder-prompt.png`, `M/zone/barrow-
antechamber.jpg`, `M/golden/hall-of-the-forty.jpg`, `M/zone/leopard-
crags.jpg`, `M/golden/snow-lotus-waterfall.jpg`.

**G3 Light and image: 7** (opus 7, codex 7)
Strength: The 24-minute day cycle is the best thing to look at: golden
hour on tall grass, an orange-to-violet sunset, a blue (not black)
night, cloud shadows and layered blue haze that splits the valley into
planes. Shadows go blue and violet, and dusk and the amber campfire
change how the same props sit.
Weakness: Deep night (23:00 to 02:00) is dark enough on a phone that
vistas and fights read poorly, and the sunset grade is very saturated.
By day, character and dirt shading can look flat, and the hard cliff
markings stay loud through the soft light.
Evidence: `O/shots/p-21-wolves-done.png`, `O/shots/p-29-night-
meadow.png`, `O/shots/p-35-rim.png`, `C/03-spawn.png`, `C/46-camp-
night.png`, `M/golden/camp-dusk-fire.jpg`, `M/golden/storm-over-tengris-
table.jpg`.

**G4 Composition: 6** (opus 5, codex 7)
Strength: The authored frames are composed with care: the first road
uses the poplars and bridge to frame the peaks, the golden shots (valley
from the ford, the herd under the peaks) lead the eye up the valley, and
rim and switchback views keep landmarks readable from above.
Weakness: In play the camera loses it: the dialogue camera sits inside
the hero's hat or quiver, the Rim of the Sky vista (a main-quest beat)
framed a dark slope of grass and an orange telegraph strip, the camera
clipped into a wolf, and after a dismount-to-bow swap at the crag the
view filled with close geometry. The elder's yurt corner and steep faces
can swallow the view.
Evidence: `O/shots/p-35-rim.png`, `O/shots/p-50-after-khan.png`,
`O/shots/p-13-fight2.png`, `C/03-spawn.png`, `C/12-elder-near.png`,
`C/83-crag-aim.png`, `M/golden/rim-looking-down.jpg`.

**G5 Biomes look distinct: 7** (opus 7, codex 8)
Strength: River gravel and poplars, the trodden camp, gold Wolf Meadows
grass, snowy spruce cirques, the Sky Meadow and its herd, the storm on
Tengri's Table, the Snow Lotus waterfall, the burial field and the red-
gold barrow each read at a glance. The plateau and the V-shaped valley
use height to make a small footprint feel larger.
Weakness: Shape language is shared (the same rounded green hills, spruce
and rock bands everywhere), so places differ mainly by tint, and the
slopes between landmarks are hard to place without the quest diamond.
The crags read as a slope from above.
Evidence: `M/golden/ (17 frames)`, `M/zone/leopard-crags.jpg`,
`M/zone/panlong-valley.jpg`, `M/golden/glacier-lake.jpg`,
`M/golden/gold-chamber.jpg`, `O/shots/p-21-wolves-done.png`, `C/05-camp-
road.png`.

**G6 Effects: 6** (opus 6, codex 7)
Strength: Slash arcs, hit sparks and pips, damage numbers, rain streaks
and a moving river fit the palette; the Storm Walker is a forty-metre
column of cloud and lightning, the gold chamber glows, and lost lambs
get a soft beam of light.
Weakness: The enemy charge telegraph is a flat, saturated orange strip
that looks like a debug overlay, water and the waterfall are simple
sheets, and some impact flashes swamp the small figures. Tall grass
often hides both the foe and the attack marking just when the effect
needs to read.
Evidence: `O/shots/p-35-rim.png`, `C/35-yearling-fight.png`,
`C/04-bridge.png`, `M/combat/boss-storm-walker.jpg`, `M/combat/ghost-
riders.jpg`, `M/golden/snow-lotus-waterfall.jpg`, `M/clips/sabre-
against-wolves.mp4`.

## W: Good zone, good content, good world

**W1 First five minutes: 6** (opus 7, codex 6)
Strength: The bridge, the yurts and the first gold diamond are in view
from the first step, and the tracker gives the step and the metres.
Sarybai and the board give the arrival a purpose, and a happening
(Wolves at the Flock) fires by minute 3.
Weakness: Both reviewers died at level 1 inside five minutes: the corral
raid and overlapping yearling packs ask for more combat skill than the
opening teaches. The elder's typed dialogue takes about 40 s before any
play, and the straight road carries you past the camp turn.
Evidence: `O/playlog.txt (t 0-300)`, `O/shots/p-01-start.png`,
`O/shots/p-14-fight3.png`, `C/03-spawn.png`, `C/06-camp-entry.png`,
`C/30-fallen.png`, `C/35-yearling-fight.png`, `C/opening.webm`.

**W2 Zone depth: 8** (opus 8, codex 8)
Strength: 44 named places and eight-plus biomes layer camp, floodplain,
crags, mounted plateau, burial field and a barrow dungeon in one valley,
with levels 1 to 15 banded by region (wolves 1-4, boars and raiders 3-7,
leopards and balbals 6-9, the host 9-11, wights 12-14). Each stop gets
its own verb, from courier riding to eagle scouting and chamber fights.
Weakness: The main line is short for its range (the bot ran it in about
31 game-minutes), and much of the middle steppe is open grass between
places. The dense route hangs on the horse and story unlocks, leaving
thin options at level 1.
Evidence: `O/shots/l-map.png`, `O/bot/fresh.log`, `C/09-map.png`,
`C/bot-a-report.json`, `M/zone/sky-grasslands.jpg`, `M/zone/barrow-
chasm.jpg`.

**W3 Zone quests: 8** (opus 8, codex 8)
Strength: Eleven main chapters of four or five steps (wolves, the bow,
breaking a stallion, a courier ride, the eagle, the stones, the host,
the storm, the barrow, the Khan), written with character and a reason,
teach the bow, horse and eagle and then use them. Thirteen side quests
and thirteen bounties sit beside them, and Sarybai's first quests pay
out in real rewards.
Weakness: Some steps are fetch-and-talk filler ("return to Erbol"), long
tap-to-advance dialogue slows the start, and several side quests put a
new story on the same pick-up or kill shape with no choice at turn-in.
The lambs quest gives no area hint beyond "in the valley".
Evidence: `O/shots/p-quests.png`, `O/shots/p-18-side-accept.png`,
`O/bot/fresh-report.json`, `C/14-elder-dialogue.png`, `C/16-dialogue-
tail.png`, `C/22-quest-log.png`, `CS/src/game/data/quests-side.ts`.

**W4 Zone enemies: 8** (opus 8, codex 8)
Strength: 35 enemy types in seven families (wolves, boars, raiders,
leopards, stone warriors, ghost riders, wights) fill overlapping bands,
with rares (Kaban-Ata, the Rider Without a Face) and elites (Grey
Mother, Karabas, Ak Bars, Captain of the Watchers, Kara Bek). Balbals
wake at dusk and the host rides at night, so time of day changes the
spawns.
Weakness: Elites are not soft gates on the road, and tiers read from
labels more than at grass level. The level-9 night host spawns where a
level-3 player is sent for the horse, and the daylight hunt overlaps two
wolf groups into one wide pull.
Evidence: `M/combat/README.md`, `M/combat/rare-kaban-ata.jpg`,
`O/shots/p-39-ghosts-at-horsemaster.png`, `C/36-yearling-result.png`,
`C/48-wolf-night.png`, `C/105-ghost-exchange.json`,
`CS/src/game/data/spawns.ts`.

**W5 Special bosses: 8** (opus 7, codex 8)
Strength: Three real set pieces, all gated by quest and never met by
accident: the Storm Walker, fought only from the saddle; the Guardian,
whose Golden Key gates the Khan; and Altyn Khan, who wakes in the gold
chamber, breaks out of the mound and is finished at a gallop at sunrise.
Codex fought the Captain and both Khan phases by hand and saw the
mounted kill land.
Weakness: The boss rooms are boxy brick and the Captain and the Khan are
blocky slabs; heavy flashes and huge models fill the portrait camera up
close. The long mounted chase loses the chamber's rhythm, and nearby
packs muddy the approach to named fights.
Evidence: `C/102-captain-fight.png`, `C/106-storm-walker-live.png`,
`C/114-khan-gold-chamber.png`, `C/116-khan-surface-pursuit.png`,
`C/118-khan-saddle-fight.png`, `C/119-khan-completion-state.json`,
`O/bot/fresh.log`, `M/combat/boss-altyn-khan.jpg`, `M/combat/elite-
captain.jpg`.

**W6 Combat activities: 7** (opus 7, codex 7)
Strength: Five happenings (wolf raid, stampede, caravan ambush, storm
front, ghost procession), a board of thirteen named hunts and culls,
kokpar on horseback, a timed courier ride and an ambush that counts
saddle kills. The quest changes travel, gear and technique often enough
that fights have different goals.
Weakness: Most bounties are "kill N", and the first one counts the same
six wolves as the story. Kokpar and most happenings were seen only in
data and stills, and there are no waves or arena fights.
Evidence: `O/shots/p-10-wolves-near.png`, `C/32-bounty-board.png`,
`C/60-hunt-finish-attempt.json`, `C/78-raider-ready.json`,
`M/features/kokpar.jpg`, `M/hud/bounty-board-p.jpg`.

**W7 Non-combat activities: 7** (opus 7, codex 8)
Strength: Breaking the stallion is a real balance game, then naming
Tulpar; three races with medals, the courier ride, an archery range,
lambs to find, eagle scouting, vistas, petroglyphs, rest at the fire and
kokpar give play beyond fights.
Weakness: There are no puzzles or climbing toys, and the signature
activities open only after several required hunts and archery drills;
before the horse the sprint NPC is flavour. The lamb pick-up radius is
about a metre, so finding one is fiddly.
Evidence: `M/features/breaking-the-stallion.jpg`, `M/hud/race-p.jpg`,
`M/clips/kokpar.mp4`, `O/shots/p-26-butts.png`, `O/shots/p-30-lamb.png`,
`C/45-rest-menu.png`, `C/54-valley-sprint-point.png`.

**W8 Exploring pays: 7** (opus 7, codex 7)
Strength: Fifteen raider hoards, eight petroglyphs, five vistas,
"Discovered" XP for 44 places and a completion panel that counts them
make exploring pay from the start. Finds sit on landmarks (ribbons, rock
rubbings, a hoard behind the waterfall), and lost lambs glow with a soft
column of light.
Weakness: Neither reviewer found a hoard or petroglyph by hand in the
first 15 minutes, and the minimap gives no hint toward them. Many finds
end as rows on the same panel, and hints for obscure pickups hide in
optional talk.
Evidence: `O/shots/p-map.png`, `O/shots/l-map.png`,
`O/shots/p-30-lamb.png`, `C/09-map.png`, `M/features/raider-hoard.jpg`,
`M/features/petroglyph.jpg`, `CS/src/play/placements.ts`.

**W9 Density and flow: 6** (opus 7, codex 6)
Strength: Interactions hit the target in both runs (about one a minute:
dialogue, trade, journal, board, archery, turn-ins), and both windows
had two set pieces (the aul reveal or the wolf raid by 3:18, and in one
run the Rim of the Sky vista at 13:55). Both sessions ended on a payoff:
the bow and level 2 or 3.
Weakness: Notices run slow: a 42.9 s mean in Codex's run and 30 to 60 s
in Opus's, against 20 to 40 s. Flow sags in long dialogue, empty grass
runs and about ten minutes of retries after an early death, and the
vista landed at night on a blank frame.
Evidence: `W9 table below`, `O/playlog.txt`, `C/play.log`,
`C/opening.webm`.

**W10 Built well: 6** (opus 6, codex 7)
Strength: Roads lead between places, the river road, bridge and
switchback carry the big climbs, and slopes are open enough to go
straight up to the Rim off-road. Jogging, sprinting and leaving the road
never dropped the hero through the terrain.
Weakness: Opus wedged on the corral fence and a cart for about 10 s; the
zone's own bot wedged among trees and balbal stones and, from a camp
respawn, was BLOCKED for 900 game-s at the cliff foot below the Sky
Meadow. The camp turn and last-metre NPC approaches lack facing cues.
Evidence: `O/shots/p-19-stuck-corral.png`, `O/bot/main.log (BLOCKED)`,
`O/bot/fresh.log (wedged)`, `O/shots/p-42-bot-blocked.png`, `C/06-camp-
entry.png`, `C/11-elder.png`.

**W11 Happenings: 6** (opus 7, codex 6)
Strength: Wolves at the Flock started by itself near camp with a fail
branch ("before they take a lamb") and a timer; Codex arrived with 72 s
left, died, and saw it expire and come back. Timers drive the courier
ride and races, and storms build in sight.
Weakness: No world signal leads to the raid beyond a banner that fades
fast, and the pinned main quest hides the event's time left. Expiry has
little visible consequence, and the stampede and storm front were not
seen live.
Evidence: `O/shots/p-10-wolves-near.png`, `O/shots/l-orbit-0.png`,
`C/24-happening-signal.png`, `C/26-raid-melee.png`, `C/29-raid-
expiry.png`, `C/opening.webm`, `M/golden/storm-over-tengris-table.jpg`.

**W12 Pillars and signature: 8** (opus 8, codex 8)
Strength: Horses are the heart: an eighty-horse herd, the balance-game
taming, naming Tulpar, the whistle, mounted combat, kokpar and a boss
finished at a gallop. The eagle on the arm, the storm giant and the
sleeper in gold add to it, and the Kazakh texture (kalpak, dombra, kurt,
tenge, aqsaqal, the summer aul) is everywhere.
Weakness: The herd and the horse are the blockiest models in the game,
which undercuts the signature up close. The story holds the horse behind
repeated foot hunts, so the central promise arrives late.
Evidence: `M/golden/sky-meadow-herd.jpg`, `M/clips/run-with-the-
herd.mp4`, `M/features/breaking-the-stallion.jpg`,
`O/shots/l-orbit-3.14.png`, `O/shots/p-06-dialogue.png`,
`C/02-title.png`.

## M: Good and fun MMO

**M1 Feels alive: 5** (opus 5, codex 5)
Strength: Thirteen named NPCs with habits (the smith hammering, the
healer stirring, sitting at the fire, herding), sheep, a wild herd,
herons and birds, and happenings and night riders that run without you;
the corral raid began while Codex was shopping.
Weakness: No other adventurers, no chat and no async traces, so nothing
reads as other players, and most people stay at their posts day and
night. The camp feels like a village, not an MMO hub.
Evidence: `O/shots/p-19-stuck-corral.png`, `C/25-camp-raid.png`,
`C/46-camp-night.png`, `M/features/camp-life.jpg`,
`CS/src/play/people.ts`.

**M2 Levels and con colours: 6** (opus 6, codex 6)
Strength: Levels 1 to 15 across named bands, a level on every plate,
blue names for rares and orange for elites, a yellow "!" for givers and
a green "?" for turn-ins; a wolf kill gave 33 XP and the level-up
refilled health.
Weakness: Most XP comes from quests and discoveries (kills give 23 to 44
XP against 160 to 260 per quest step), so levels do not come from kills.
Plates show the level in one gold colour with no con colour relative to
the player, so a level-9 ghost at level 3 does not read as deadly, and
no giver goes grey by level.
Evidence: `O/shots/p-15-camp-wolves.png`, `O/shots/p-39-ghosts-at-
horsemaster.png`, `O/bot/fresh-report.json`, `C/35-yearling-fight.png`,
`C/51-night-hunt-progress.png`, `CS/src/ui/floaters.ts`.

**M3 A hub: 8** (opus 8, codex 7)
Strength: Aq Bulaq has an elder, smith, healer, hunter, bard, trader,
tack maker, shepherd and two children who talk, give quests and sell,
plus a bounty board, archery butts and a fire to rest at. The healer,
tack maker and trader carry distinct wares.
Weakness: The smith's and healer's roles are not obvious from their
plates, and the many returns run through the same small cluster with the
same conversation rhythm at Sarybai or Erbol.
Evidence: `O/shots/p-03-approach-camp.png`, `O/shots/d-shop.png`,
`C/08-camp.png`, `C/18-trader-dialogue.png`, `C/32-bounty-board.png`,
`M/golden/camp-morning.jpg`.

**M4 Quests, chat and shops as systems: 6** (opus 6, codex 6)
Strength: Accept, track, turn in, buy and sell all work and both
reviewers used them: a bounty accepted and tracked, a Felt Shapan bought
for 20, a pelt sold for 2, the old sabre sold back (stack 1 to 0, tenge
3,205 to 3,210).
Weakness: There is no chat at all. Only one tracked entry stays
prominent, nearby people and use-spots can fight for the same prompt
when circling a yurt, and dialogue buttons answer only real pointer
events.
Evidence: `O/shots/d-shop-sel.png`, `O/shots/d-shop-sell.png`,
`C/19-shop-coat.png`, `C/20-shop-sell.png`, `C/128-sell-before.json`,
`C/129-sell-after.json`, `C/22-quest-log.png`.

**M5 Loot and economy: 6** (opus 6, codex 7)
Strength: 102 items with rarity colours, pelts and fangs that sell, food
buffs, consumables, gear slots, tack and medal upgrades, and a quest-
reward weapon per chapter; the 20-tenge Felt Shapan applied its armour
bonus.
Weakness: The sink is weak: 232 tenge by level 3 against 6 to 20 tenge
goods, and 3,205 late in the run. Early spending is only survival (the
bot drank 40 potions), and the coat's stats changed while its look did
not.
Evidence: `O/shots/d-shop.png`, `O/shots/d-bag.png`, `O/bot/fresh-
report.json`, `C/19-shop-coat.png`, `C/21-bag-and-character.png`,
`C/129-sell-after.json`, `CS/src/game/data/items.ts`.

**M6 Core loop: 6** (opus 7, codex 6)
Strength: Fight, level, new weapon (the bow and first-person combat,
then javelins), harder places; both 15-minute sessions ended on a payoff
(level 2 or 3, the Hunter's Recurve, the climb to the Horse-Master).
Later gear and the horse change what the same loop can do.
Weakness: The payoff comes after deaths, a trip to rest and more of the
same pack, and the horse is far off for a short session. Gear upgrades
feel automatic rather than chosen, and the loop leans on quest XP.
Evidence: `O/playlog.txt`, `O/bot/fresh-report.json`, `C/play.log`,
`C/31-revived.png`, `C/64-bow-reward.json`, `C/bot-a-report.json`.

**M7 Combat is fun: 5** (opus 5, codex 5)
Strength: Guard, dodge, sabre, skills and the bow are distinct choices;
attack tokens cap attackers at two on foot (three mounted), wolves show
windup and leap poses, and telegraph lanes, rings and directional damage
exist. Guarding on the windup turned a lost fight, and a mounted swing
staggered a Horse Thief from 123 to 67 HP.
Weakness: Both reviewers died early: to five yearlings at level 1, and
to two level-9 ghosts at the level-3 horse step. Grass hides windups and
attacker direction, there are no off-screen warnings, and the bot's
1,542 main-button presses against 17 skill presses say the fight is
mostly mashing.
Evidence: `O/shots/p-13-fight2.png`, `O/shots/p-39-ghosts-at-
horsemaster.png`, `O/bot/fresh-report.json (padPresses)`,
`C/35-yearling-fight.png`, `C/57-wolf-five.json`, `C/79-mounted-
raider.json`.

**M8 Movement and mounts: 7** (opus 6, codex 7)
Strength: Running is quick (about 7.7 m/s sprinting), the touch stick
steers smoothly with a rim sprint, jumps clear fences and slopes are
climbable. Codex rode the courier route and fought from the saddle: the
horse has its own gaits, stamina and speed, comes to a whistle and balks
or rears at brinks.
Weakness: Saddle curves and slopes take adjustment and the camera needs
extra work after sharp turns; the horse rig is blocky with fixed reins.
Foot travel back through camp and the early hunt has little variety.
Evidence: `C/53-race-post.png`, `C/79-mounted-raider.png`, `C/bot-c-
poll.jsonl`, `O/bot/fresh-report.json (horseProbe 6/6)`,
`M/hud/gallop-d.jpg`, `M/clips/valley-sprint.mp4`.

**M9 Camera controls: 6** (opus 6, codex 6)
Strength: The camera rule (third person, first person while the bow is drawn) is met: third person on foot and with the sabre, first
person the moment the bow is out (Q or the touch swap) with a clear
crosshair and a smooth blend, back to third on holster. Desktop pointer
lock works.
Weakness: On desktop right-click aim is a hold, not a toggle: aim rose
to 0.99 on press and fell to 0.01 on release (src/core/input.ts presses
aim on mousedown and releases it on mouseup). The dialogue camera clips
into the hero, and the dismount-to-bow swap at the crag buried the
crosshair in geometry.
Evidence: `O/shots/p-24-bow-drawn.png`, `O/shots/p-25-bow-aim.png`,
`C/74-desktop-first-person.png`, `C/94-desktop-rmb-down.json`,
`C/95-desktop-rmb-up.json`, `C/83-crag-aim.png`, `CS/src/core/input.ts`.

**M10 Audio (coverage only): 8** (opus 7, codex 8)
Strength: Coverage is broad: a generative score with states for title,
camp, day, dusk, night, combat, boss, dungeon, storm, gallop and victory
on Kazakh instruments (dombra, kobyz, jaw harp, dauyl); 113 SFX
including weapons, hooves and impacts; 17 ambience loops (wind, river,
waterfall, rain, crickets, stampede), with positional water, thunder and
wildlife.
Weakness: Neither reviewer could listen, so mix, impact weight and
iPhone audio unlock are unknown; the media clips are silent and the
trailers render audio offline. The sound itself stays unheard until Jake
listens.
Evidence: `CS/src/audio/music.ts`, `CS/src/audio/audio.ts`,
`O/src/src/audio/synth/sfx.ts`, `O/src/src/audio/synth/loops.ts`,
`M/README.md`.

**M11 World systems and return: 7** (opus 7, codex 8)
Strength: A full day and night cycle changes spawns (balbals at dusk,
the host at night, the wolf groups Codex saw shift after resting to
night), with rain and storm fronts. Reasons to return: bounties, race
medals, kokpar ranks, hoards, petroglyphs and a completion percentage.
Weakness: Nothing resets or rotates on a clock, so once complete there
is little pull back, and the return goals are local checklists. No async
state makes a second visit differ.
Evidence: `O/shots/p-21-wolves-done.png`, `O/shots/p-29-night-
meadow.png`, `O/shots/l-map.png`, `C/45-rest-menu.png`, `C/46-camp-
night.png`, `C/48-wolf-night.png`.

**M12 Verdict: another zone?: 7** (opus 6, codex 7)
Strength: Both reviewers would play another zone: the story, the horse
and the boss chase are a real arc, and the move from a sealed gold
chamber to a mounted fight in the open, then a homecoming with Tulpar
and the ending card, lands.
Weakness: The plain combat and blocky creatures would make a second zone
feel the same (Opus: one more, not ten). The opening's rhythm, the dark
late packs, potion trips and the long chase at phone size argue against
a replay.
Evidence: `O/shots/p-51-ending.png`, `C/114-khan-gold-chamber.png`,
`C/118-khan-saddle-fight.png`, `C/120-zone-complete.png`,
`O/bot/fresh.log`.

## A: Well animated, well detailed

**A1 Main character model: 5** (opus 5, codex 6)
Strength: A readable herder: kalpak with feathers, a long braid, a
patterned chapan, red sash and boots; the bow, quiver and sabre show on
the body when owned, and the bow view has its own hands and sleeves.
Weakness: Low-poly with flat faces and mitt hands, so a close-up does
not hold. Armour does not show: the Felt Shapan is a white coat in the
shop and the bag, but the hero stays in blue (the gear sync shows
weapons only).
Evidence: `O/shots/p-06-dialogue.png`, `O/shots/p-50-after-khan.png`,
`C/03-spawn.png`, `C/21-bag-and-character.png`, `C/23-board-
approach.png`, `CS/src/play/game.ts`.

**A2 Main character motion: 6** (opus 5, codex 7)
Strength: Walk, run, sprint, jump and the mounted gaits each have their
own rhythm, the hero turns to the stick with an eased camera and stays
grounded over the river road and camp slopes, and first-person hands
draw the bow.
Weakness: No foot placement on slopes, visible foot slip in close turns
and small hill contacts, abrupt starts and stops, and no climbing
animation. Quick thumb reversals swing the camera further than expected.
Evidence: `C/opening.webm`, `M/clips/valley-sprint.mp4`, `C/10-elder-
approach.png`, `O/shots/p-02-bridge.png`, `O/shots/p-34-climb.png`.

**A3 Combat animations: 6** (opus 6, codex 7)
Strength: Swings have physical windups, a white arc and sparks, hits
stagger and push the target, there is hit-stop, the bow has its own draw
and release pose, a mounted skill took a large chunk of a raider's HP,
and wolves die and drop loot.
Weakness: Swings read light and blocks are a pose rather than a parry
with weight. Light attacks and reactions repeat through long hunts, and
a hit on a moving wolf is easier to see in the numbers than in the
grass.
Evidence: `O/shots/p-12-fight.png`, `O/shots/p-15-camp-wolves.png`,
`C/35-yearling-fight.png`, `C/79-mounted-raider.json`, `M/combat/sabre-
string.jpg`, `M/clips/sabre-against-wolves.mp4`, `M/clips/horse-
archer.mp4`.

**A4 Enemy models: 6** (opus 5, codex 7)
Strength: Each family is distinct by silhouette and scale: wolves,
boars, mounted raiders, leopards, stone men, translucent ghost riders
(the best) and wights; the named stone and ghost foes read at scene
scale.
Weakness: Wolves and leopards are simple low-poly and lose their form in
upright grass; the Captain is a slab giant and Altyn Khan is boxy gold
armour. Variants within a family lean on colour or the plate.
Evidence: `O/shots/p-12-fight.png`, `C/34-first-yearling.png`,
`M/combat/elite-captain.jpg`, `M/combat/boss-altyn-khan.jpg`,
`M/combat/crag-leopards.jpg`, `M/combat/ghost-riders.jpg`.

**A5 Enemy animations: 7** (opus 6, codex 7)
Strength: A full pose set (sleep, idle, stalk, alert, run, windup, leap,
recover, stagger, charge, aim) drives the telegraphs; raiders stagger
and reposition, creature and weapon attacks use different arcs, and the
balbals have their own wake-up.
Weakness: Sleeping wolves are grey lumps on the road and the stalk loop
looks mechanical. Grass and overlapping attackers hide gait and recoil,
and several wolves playing the same cue at once make it hard to tell who
is attacking.
Evidence: `O/shots/p-10-wolves-near.png`, `O/playlog.txt (foes output)`,
`C/35-yearling-fight.png`, `C/57-wolf-five.json`, `M/clips/stones-wake-
at-dusk.mp4`, `M/clips/barrow-wights.mp4`.

**A6 NPC models: 6** (opus 5, codex 6)
Strength: Each NPC is recognisable by hat and coat: the elder's tall
white kalpak and beard, the shepherd's fur hat, the trader's green coat;
the dialogue framing makes Sarybai recognisable without his name.
Weakness: Faceted low-poly with simple faces, mitt hands and shared body
proportions that look unfinished in close-up. From the road, floating
labels do much of the work for similarly dressed camp NPCs.
Evidence: `O/shots/p-06-dialogue.png`, `O/shots/p-50-after-khan.png`,
`C/14-elder-dialogue.png`, `M/features/camp-life.jpg`,
`M/hud/dialogue-d.jpg`.

**A7 NPC animations: 5** (opus 5, codex 6)
Strength: NPCs turn and gesture in dialogue, sit by the fire, herd, and
hold staged idles at their posts (the smith hammering, the healer
stirring).
Weakness: Talk is a single raised hand, nobody reacts to a fight in
camp, and most people keep the same spot and role day and night, with no
errands or dealings with each other.
Evidence: `O/shots/p-18-side-accept.png`, `C/14-elder-dialogue.png`,
`C/46-camp-night.png`, `M/golden/camp-dusk-fire.jpg`,
`CS/src/play/people.ts`.

**A8 Mounts and creatures: 6** (opus 5, codex 7)
Strength: An eighty-horse herd in many coats moves as a group, Tulpar
has readable gaits, bucking and saddle transitions, and the eagle rides
on the arm; sheep, herons and leopards fill the rest. Herd and mount
matter in traversal, not only in posed shots.
Weakness: The horse is boxy, with a slabby head and reins that do not
follow the hands (the repo's own NEXT.md says so), and the herd reads as
toys up close. The eagle is hard to pick out at the mounted camera
distance.
Evidence: `O/shots/l-orbit-0.png`, `O/shots/l-orbit-3.14.png`,
`M/golden/sky-meadow-herd.jpg`, `M/clips/run-with-the-herd.mp4`,
`M/clips/eagle-strike.mp4`, `C/79-mounted-raider.png`.

## U: UI and HUD well designed

**U1 Title screen: 8** (opus 8, codex 8)
Strength: The title sits over the live scene (the rider at the bridge
under poplars and peaks) in a fitting serif, with the line "A herder, a
horse and an eagle. A king who sleeps in gold under the hill" and one
Ride Out button.
Weakness: In landscape and desktop the bright poplars crowd the type and
hide the rider (the media library's own note); on a narrow screen the
world carries most of the sense of scale.
Evidence: `O/shots/p-loading-1.png`, `O/shots/p-title.png`,
`C/02-title.png`, `M/hud/title-l.jpg`, `M/hud/README.md`.

**U2 Loading screen: 0** (opus 1, codex 0)
Strength: Loading is short on a Mac (a few seconds), and the dark boot
canvas hands straight to the live title.
Weakness: There is no loading screen: index.html paints a navy #0d1420
page and the canvas stays blank, with no art, tip, status or progress.
Evidence: `O/shots/p-load-1.png`, `C/01-loading.png`,
`O/src/index.html`, `CS/src/main.ts`.

**U3 HUD minimal: 4** (opus 5, codex 4)
Strength: Exploring, the middle mostly belongs to the scene; one tracked
quest, a round minimap and hidden locked abilities give a clear start,
and plates appear only near foes.
Weakness: HP and stamina stay up at full health beside the quest, map,
clock and four menu buttons; rewards stack up to five toasts, and big
"Discovered" and "Quest updated" banners sit in the middle third. The
ability pad grows a lot after unlocks.
Evidence: `O/shots/p-01-start.png`, `O/shots/p-16-camp-wolves2.png`,
`O/shots/p-13-fight2.png`, `C/03-spawn.png`, `C/13-elder-prompt.png`,
`CS/src/ui/hud.ts`.

**U4 HUD on the phone: ?** (opus 6, codex ?)
Strength: True portrait and landscape layouts with a floating stick and
fixed right-thumb buttons; the 82 px primary attack sits bottom right in
both. Synthetic touch drove the stick, aim drag, prompts, shop, bags and
combat at 402x874, and the bot found no overlapped controls.
Weakness: Over the action budget: the mounted landscape boss view has
eight pad buttons (nine in Opus's mounted capture), the portrait pad has
eleven once a potion is stocked, and the menu buttons are 36x36 px,
under 44 pt; the courier timer and a happening tracker stack at the top.
Touch feel, thumb reach and safe areas on a real iPhone are unmeasured,
so the score stays ? (the layout alone would be about a 5).
Evidence: `C/117-landscape-pad.json`, `C/121-portrait-pad.json`,
`C/118-khan-saddle-fight.png`, `O/shots/l-explore.png`,
`O/shots/l-orbit-0.png`, `O/bot/fresh-report.json (touch findings)`.

**U5 HUD on desktop: 6** (opus 7, codex 6)
Strength: An MMO action bar with key labels (LMB, RMB, 1-3, H, Q, R, F),
a central HP bar with numbers, an XP strip, a square minimap with the
place name and the tracker under it, and menu keys bottom right; the
centre stays clearer than on a phone.
Weakness: No target frame, buff bar, party or chat panes, so it is a
thin GW2 HUD, and the bar is half empty early. Character, social and map
functions have little room to grow in this layout.
Evidence: `O/shots/d-hud.png`, `C/93-desktop-hud.png`, `C/123-desktop-
map-open.png`, `M/hud/gallop-d.jpg`, `M/hud/combat-d.jpg`.

**U6 Minimap: 6** (opus 7, codex 6)
Strength: Roads and river, north, the heading cone, the clock, the quest
diamond at the rim and enemies as red dots read at a glance, and it
stayed useful as the camera turned.
Weakness: On the phone it is 88 px, with little terrain context or room
to separate close markers. There are no icons for givers, hoards or the
board, so one diamond gives no notice of nearby points of interest.
Evidence: `O/shots/p-13-fight2.png`, `O/shots/d-hud.png`,
`C/03-spawn.png`, `C/66-landscape-explore.png`, `CS/src/ui/hud.ts`.

**U7 World and zone map: 5** (opus 6, codex 5)
Strength: A painted relief map with the river, roads and the four road
approaches, labels for found places, player and quest pins, a legend and
a zone-completion breakdown; it made a wrong turn recoverable.
Weakness: No fog (the whole coloured terrain shows from the start), no
world layer, no custom pins or route plotting; labels overlap ("Horse-
Master's Yurt" over "The Running Ground"), and it is small in landscape.
Evidence: `O/shots/p-map.png`, `O/shots/l-map.png`, `O/shots/d-map.png`,
`C/09-map.png`, `M/hud/map-l.jpg`, `CS/src/ui/menus.ts`.

**U8 Character and inventory: 5** (opus 5, codex 6)
Strength: One Saddlebags panel holds gear slots, a stats line and an
icon grid with counts; a selected-item panel and an upgrade arrow on
better gear allow a quick check mid-play.
Weakness: No paperdoll or character view, small unlabelled icons you
learn by tapping, little side-by-side comparison and mostly empty space;
a bought coat never shows on the hero.
Evidence: `O/shots/p-bag.png`, `O/shots/d-bag.png`, `C/21-bag-and-
character.png`, `M/hud/bag-d.jpg`.

**U9 Quest HUD and log: 7** (opus 7, codex 7)
Strength: The tracker always shows the current step, a count and the
metres to it, and it updated correctly from camp to Sarybai and back
from the hunt; the journal card shows the summary, objective count,
rewards and a Tracking toggle.
Weakness: One tracked objective lets a timed happening vanish behind the
main quest. The log shows one quest at a time early, side steps get no
map pin, and the last metres to an NPC's prompt took several passes.
Evidence: `O/shots/p-quests.png`, `O/shots/d-quests.png`,
`C/08-camp.png`, `C/22-quest-log.png`, `C/13-elder-prompt.png`.

**U10 Chat and shop UI: 4** (opus 4, codex 4)
Strength: The shop is quick: Buy and Sell tabs with price, effect, stack
and affordability on each row; a purchase is select then buy, and a sale
updated both counts.
Weakness: There is no chat UI at all: no icon, badge or social panel.
The trader opens only through dialogue, and selecting before buying adds
a step.
Evidence: `O/shots/d-shop.png`, `O/shots/d-shop-sell.png`, `C/18-trader-
dialogue.png`, `C/19-shop-coat.png`, `C/129-verified-sell.png`.

**U11 Hints once, no dev chrome: 4** (opus 4, codex 4)
Strength: No debug overlays or dev buttons for players; the pause panel
has a key legend and look speed, sound, invert and graphics options.
Weakness: The touch layout teaches nothing: guard, tap-and-drag,
targeting, skills and the role of the grass are learned by trial before
the bow lesson, and the only controls help is a keyboard legend in the
pause panel, shown even on the phone.
Evidence: `O/shots/p-pause.png`, `O/shots/p-01-start.png`, `C/41-pause-
during-hunt.png`, `C/35-yearling-fight.png`.

## P: Polished and detailed, no slop

**P1 No placeholder: 6** (opus 6, codex 7)
Strength: No grids, stencils or grey blocks anywhere on the route: the
terrain is fully surfaced, the settlement has authored props, and signs
and the horse are finished assets.
Weakness: The barrow's walls and pillars (brick tiles and red stripes)
and the boxy giants are near placeholder in form; bare rock faces,
plane-like grass and repeated stone slabs look simplified up close, and
the loading screen is a blank canvas.
Evidence: `M/zone/barrow-antechamber.jpg`, `M/golden/gold-chamber.jpg`,
`M/golden/hall-of-the-forty.jpg`, `C/85-leopard-exchange.png`,
`C/01-loading.png`.

**P2 No slop: 6** (opus 6, codex 6)
Strength: One style holds from the camp to the gold chamber: felt
patterns, gold accents, the shared twilight palette, and a UI that uses
the same motifs as the art.
Weakness: Corners that do not sit right: the orange telegraph strip, the
dialogue camera inside the hero, the night vista and armour that never
shows. Close-ups of the hero and NPCs, flat grass and dark spruce
outlines against near rocks fall below the landscape shots.
Evidence: `O/shots/p-35-rim.png`, `O/shots/p-50-after-khan.png`,
`C/14-elder-dialogue.png`, `C/85-leopard-exchange.png`, `M/golden/gold-
chamber.jpg`.

**P3 Every seen m2 polished: 6** (opus 6, codex 6)
Strength: The camp holds in a four-way orbit (yurts, bunting, shelter
and woodpiles on every side), and reverse views at the bridge still
place river, foothills and props.
Weakness: Away from the hub, slopes are bare grass with painted cliff
stripes; a close turn at a yurt or a look up at the crags shows plain
surfaces and repeated foliage, and the fast dismount-to-bow turn can
bury the view in geometry.
Evidence: `O/shots/p-orbit-*.png`, `O/shots/l-orbit-*.png`, `C/camp-
orbit-board.jpg`, `C/130-camp-orbit-north.png`,
`O/shots/p-34-climb.png`, `C/83-crag-aim.png`.

**P4 Physics: 5** (opus 6, codex 5)
Strength: Collisions with yurts and fences are solid, nothing floated,
the bridge and ground transitions held, arrows fly as projectiles with
drop, mounted hits push foes back, and Tulpar balks or rears at steep
brinks.
Weakness: Opus snagged on a fence and a cart, the camera clipped into a
wolf, and the zone's bot wedged among trees and between stones. At the
crag the camera clipped into geometry after a dismount and bow swap
until the crosshair was buried, and small slope changes can stall the
saddle.
Evidence: `O/shots/p-19-stuck-corral.png`, `O/shots/p-13-fight2.png`,
`O/bot/fresh.log`, `C/83-crag-aim.png`, `C/82-crag-fight.json`, `C/bot-
c-poll.jsonl`.

**P5 Stability: 7** (opus 8, codex 6)
Strength: Two full runs to the ending with no game errors: deaths,
checkpoint and fire respawns, trade, gear changes and the ending all
worked, and a reload from the title kept level 15, Tulpar and the
finished quest.
Weakness: The level-9 night host at the Horse-Master's yurt can kill a
level-3 player on every night return, with respawn 275 m back at camp,
and from that respawn the bot stayed blocked at the cliff for 900
game-s. Escape on desktop does not close panels cleanly (from the map it
reopened Pause; Pause would not close on Escape), and a headless
pointer-lock error appeared while switching viewports.
Evidence: `O/bot/main.log`, `O/shots/p-40-death.png`, `C/124-escape-
reopens-pause.png`, `C/browser-errors.json`, `C/126-reloaded-save.json`,
`C/120-zone-complete.png`.

**P6 Frame rate: ?** (opus ?, codex ?)
Strength: Headless at phone size the camp is steady. Opus at 402x874:
60.2 fps, worst frame 17 ms, 162 draw calls, 2.02 M triangles, 417 MB
heap. Codex: about 60 fps with a 16.8 ms p95, 151 calls and 1.42 M
triangles in portrait, 239 calls and 1.58 M in landscape, heap about 395
MB.
Weakness: 1.4 to 2 M triangles is heavy for a phone, the samples were
short and calm (no sustained route or combat load), and none of it is
the iPhone. Frame pacing and heat on the device stay unmeasured.
Evidence: `C/121-perf-portrait.json`, `C/122-perf-landscape.json`,
its draft P6 (in-session sample)`, `O/shots/p-52-keep-riding.png`.

**P7 Sanity check of done: 8** (opus 8, codex 8)
Strength: Both reached the end from a fresh level-1 save with no forged
state (Opus by the zone's bot on touch, Codex by hand and bot), beat
Altyn Khan from the saddle at level 15 and got the "The steppe is quiet"
card with level, tales, places and keepsakes. Death woke the hero by the
fire, and the title's continue restored the finished save.
Weakness: The final stretch was hard to read and potion-heavy (two
deaths and 40 potions for the bot, two chamber retries for Codex), and a
run from a camp respawn blocked at the cliff below the herd. Late
traversal leaned on the bot in both runs.
Evidence: `O/bot/fresh-report.json`, `O/shots/p-51-ending.png`,
`O/bot/main.log`, `C/119-khan-completion-state.json`, `C/120-zone-
complete.png`, `C/125-title-continue.png`, `C/bot-k-report.json`.

## W9 timings

Two 15-minute windows at phone portrait, timed from Ride Out.

| Measure       | Target   | Opus run              | Codex run           |
|---------------|----------|-----------------------|---------------------|
| Notices       | 20-40 s  | about every 30-60 s   | 21; mean 42.9 s     |
| Interactions  | 1-2 min  | about every 1-1.5 min | 15; mean 60 s       |
| Set pieces    | 5-15 min | 3:10 raid, 13:55 rim  | 0:49 aul, 3:18 raid |
| Longest sag   | none     | dialogue, empty grass | 10+ min, no new one |
| Payoff, 15:00 | a gain   | level 3, Horse-Master | level 2, the bow    |

Opus's timeline (from `O/playlog.txt`):

| t (m:s) | Kind        | What                                          |
|--------:|-------------|-----------------------------------------------|
|    0:00 | start       | Ride Out on the title                         |
|    0:35 | notice      | Quest updated; Temirkhan's stall              |
|    0:55 | notice      | Discovered: Ribbon Pole (+25 XP)              |
|    1:05 | notice      | Discovered: Camp Fire                         |
|    1:15 | interaction | The elder: dialogue, kylysh, kumis, quest     |
|    3:10 | set piece   | Happening: Wolves at the Flock                |
|    4:10 | notice      | Died to a yearling pack; woke by the fire     |
|    5:00 | interaction | Wolves at the flock driven off; level 2       |
|    5:40 | interaction | Side quest: Five Lost Lambs (Marat)           |
|    7:30 | snag        | Wedged on corral fence and cart (~10 s)       |
|    9:20 | interaction | Six wolves done; level 3                      |
|    9:40 | interaction | Turn-in to the elder; next chapter            |
|   10:30 | interaction | Archery butts, first-person bow               |
|   11:40 | interaction | Three wolves with the bow; night falls        |
|   12:40 | notice      | Two lambs found by their light                |
|   13:00 | interaction | Turn-in to Erbol (+260 XP)                    |
|   13:55 | set piece   | Rim of the Sky vista (at night, weak frame)   |
|   15:18 | interaction | Kozhakhmet the Horse-Master                   |

Codex's run (from `C/play.log`): the aul came into view at about 0:49
and the raid was announced by 3:18 and fought soon after; Codex died
in it, rested to night, finished the six wolves and turned in for
level 2 and the Hunter's Recurve. The longest gap between notices was
1:57, during repeated fights and checkpoint recovery.

## Top five strengths

1. Content depth and quest writing (W2, W3): eleven multi-step chapters,
   13 side quests, 13 bounties, 5 happenings, races, kokpar and 44
   places, all reachable from a fresh save to an ending card.
2. Horses as the pillar (W12, M8): an eighty-horse herd, a balance-game
   taming, naming Tulpar, the whistle, courier rides, mounted combat and
   a boss you finish at a gallop.
3. Light and a day cycle that change the world (G3, M11): golden hour,
   violet dusk and blue night change both the look and the spawns.
4. A real hub (M3): Aq Bulaq's talking villagers, specialist shops, a
   bounty board, archery butts, a fire to rest at, and "!" and "?"
   givers.
5. Done is real (P7, W5): a fresh save reaches the Khan by quest,
   through three gated boss set pieces, to a homecoming and an ending
   card, with the camera rule met on the way.

## Top ten gaps (ranked by the W and M they would add)

1. Make the first fights fair and teachable (M7, W1, W4, M6): both
   reviewers died at level 1; split quest wolves from the roaming pack,
   teach guard and dodge on one visible target, add off-screen warnings,
   and give a reason to use more than the main button (1,542 presses
   against 17 skill presses).
2. Move the level-9 night host off the level-3 horse step and keep a
   clear way back up the Sky Meadow cliff from camp (W4, W10, P5).
3. Make it feel like an MMO (M1, M4, U10): no chat, no other
   adventurers, no async traces; give NPCs errands and the camp some
   shared life.
4. Put the horse in the first session (W12, W7, W9, M6): a led ride or
   an early look into the herd before the foot hunt, bow drill, bow hunt
   and climb chain.
5. Keep foes and telegraphs readable through grass and the camera (M7,
   G4, G6, M9): the orange debug-looking strip, the crag clip on the bow
   swap, the dialogue camera inside the hero, the vista framed on grass.
6. Clear the traversal snags (W10, P4): fence and cart wedges at camp,
   tree and stone wedges in fights, facing cues at the camp turn and
   NPCs.
7. Let happenings be seen (W11, M1): a timer and direction chip that
   survives a pinned main quest, a signal across the valley, a visible
   result on success or expiry.
8. Give bounties and purchases their own shape (W6, M5): quarry, moving
   targets or two-stage hunts rather than "kill N"; a real currency
   sink; armour that shows on the hero.
9. Give the creatures, the horse and the barrow real form (A4, A8, W5,
   G2): the signature horse and the herd are the blockiest things in the
   game, the Captain and the Khan are slabs, the barrow is brick boxes.
10. Quiet the HUD and teach touch (U3, U4, U11, U2): permanent bars,
    five stacked toasts and centre banners, a pad over the seven-button
    budget with 36 px buttons, no touch hints, and no loading screen.

## Fix-first

No P criterion scored 0 to 2 (P4 is the lowest at 5). Broken or
near-broken mechanics:

- First person clips into geometry after a dismount and bow draw at the
  crag, burying the crosshair (`C/83-crag-aim.png`).
- Desktop right-click aim is a hold, not the toggle the camera rule asks
  for (`CS/src/core/input.ts` presses aim on mousedown and releases on
  mouseup; `C/94-desktop-rmb-down.json`, `C/95-desktop-rmb-up.json`).
- The level-9 night host spawns at the Horse-Master's yurt where the
  level-3 horse step sends you and kills on a night arrival; respawn is
  275 m back (`O/shots/p-39-ghosts-at-horsemaster.png`).
- From a camp respawn the zone's bot could not climb back to the Sky
  Meadow for 900 game-s (`O/bot/main.log`); check that a thumb player is
  never walled at that cliff.
- Escape across panels: from the map it reopens Pause, and Pause would
  not close on Escape (`C/124-escape-reopens-pause.png`).
- The Felt Shapan shows as a white coat in the shop and bag but the hero
  stays blue; gear sync shows weapons only (`C/21-bag-and-
  character.png`).
- Lost-lamb pick-up needs the hero within about a metre of the lamb.

## Disagreements

Rows where the drafts differ by 3 or more or one is `?`.

| Id | Opus | Codex | Merged | What settled it                       |
|----|-----:|------:|-------:|---------------------------------------|
| U4 |    6 |     ? |      ? | RUBRIC.md: touch feel (U4) stays `?`  |
|    |      |       |        | until Jake plays it, like P6. Both    |
|    |      |       |        | drafts' layout findings are kept: 8-11|
|    |      |       |        | pad buttons, 36 px menu buttons       |
|    |      |       |        | (`C/117`, `C/121` pad JSON). Layout   |
|    |      |       |        | alone would score about 5.            |
| P6 |    ? |     ? |      ? | Both `?`: headless fps is noted, not  |
|    |      |       |        | the phone's (RUBRIC.md).              |

Splits of two, settled from the captures (the brief keeps the score
the evidence supports best):

| Id | Opus | Codex | Merged | Why                                   |
|----|-----:|------:|-------:|---------------------------------------|
| G2 |    5 |     7 |      6 | Camp dense; barrow and slopes flat    |
|    |      |       |        | (`M/zone/barrow-antechamber.jpg`).    |
| G4 |    5 |     7 |      6 | Good golden frames; in play the rim   |
|    |      |       |        | vista, dialogue cam and crag swap     |
|    |      |       |        | all misframe (`O/p-35`, `C/83`).      |
| A2 |    5 |     7 |      6 | Codex's video shows gaits; both saw   |
|    |      |       |        | foot slip and no slope placement.     |
| A4 |    5 |     7 |      6 | Families distinct; captain and Khan   |
|    |      |       |        | are slabs (`M/combat/`).              |
| A8 |    5 |     7 |      6 | Gaits and herd motion good; horse     |
|    |      |       |        | boxy (`O/l-orbit-3.14`).              |
| P5 |    8 |     6 |      7 | Both runs finished clean; night host, |
|    |      |       |        | cliff block and Escape are real.      |

One finding was corrected: Opus read a red level on the level-2
wolves as a con colour. `CS/src/ui/floaters.ts` draws every plate's
level in one gold (`#e8c874`); only rare and elite names change colour.
Codex's "no player-relative con colours" stands (M2). U2 took Codex's
0: `index.html` has no loading screen at all, only a navy page fill.

## Launch

The reviewers played a copy of this repo at `62b9bfe` (`git archive`
into a scratch folder, an install there, then `npx vite` on a free
port), at 402x874 portrait with touch and on desktop.

## Verdict

Nalati is a full, finished single-player zone and close to the bar on
content: an eleven-chapter story that a fresh save finishes from level 1
to a three-phase boss at a gallop, with races, kokpar, happenings,
bounties, a day cycle that changes the spawns and a hub that talks, all
held together by a real horse pillar and a Kazakh identity. Both
reviewers would ride on to another zone. It is not yet a fun MMO zone at
the bar: the first fights kill a level-1 player before teaching
anything, combat is mostly one button with spikes of unfair danger (the
night host on the horse step), nothing makes it feel shared or alive
like an MMO, and the art stops at clean low-poly, with boxy horses, slab
giants and a brick barrow where the brief asked for a living gouache.
Fix the opening fights and the night host, put the horse in the first
session, give the signature horse and the barrow real form, and frame
the set pieces, and it moves from a 6 to a solid 7.

```json
{
 "zone": "Nalati",
 "side": "cleanroom",
 "sha": "62b9bfea7c548ab644e59092f26b5676d31e89f7",
 "author": "merged",
 "scores": {
  "G1": 6,
  "G2": 6,
  "G3": 7,
  "G4": 6,
  "G5": 7,
  "G6": 6,
  "W1": 6,
  "W2": 8,
  "W3": 8,
  "W4": 8,
  "W5": 8,
  "W6": 7,
  "W7": 7,
  "W8": 7,
  "W9": 6,
  "W10": 6,
  "W11": 6,
  "W12": 8,
  "M1": 5,
  "M2": 6,
  "M3": 8,
  "M4": 6,
  "M5": 6,
  "M6": 6,
  "M7": 5,
  "M8": 7,
  "M9": 6,
  "M10": 8,
  "M11": 7,
  "M12": 7,
  "A1": 5,
  "A2": 6,
  "A3": 6,
  "A4": 6,
  "A5": 7,
  "A6": 6,
  "A7": 5,
  "A8": 6,
  "U1": 8,
  "U2": 0,
  "U3": 4,
  "U4": null,
  "U5": 6,
  "U6": 6,
  "U7": 5,
  "U8": 5,
  "U9": 7,
  "U10": 4,
  "U11": 4,
  "P1": 6,
  "P2": 6,
  "P3": 6,
  "P4": 5,
  "P5": 7,
  "P6": null,
  "P7": 8
 },
 "opus": {
  "G1": 6,
  "G2": 5,
  "G3": 7,
  "G4": 5,
  "G5": 7,
  "G6": 6,
  "W1": 7,
  "W2": 8,
  "W3": 8,
  "W4": 8,
  "W5": 7,
  "W6": 7,
  "W7": 7,
  "W8": 7,
  "W9": 7,
  "W10": 6,
  "W11": 7,
  "W12": 8,
  "M1": 5,
  "M2": 6,
  "M3": 8,
  "M4": 6,
  "M5": 6,
  "M6": 7,
  "M7": 5,
  "M8": 6,
  "M9": 6,
  "M10": 7,
  "M11": 7,
  "M12": 6,
  "A1": 5,
  "A2": 5,
  "A3": 6,
  "A4": 5,
  "A5": 6,
  "A6": 5,
  "A7": 5,
  "A8": 5,
  "U1": 8,
  "U2": 1,
  "U3": 5,
  "U4": 6,
  "U5": 7,
  "U6": 7,
  "U7": 6,
  "U8": 5,
  "U9": 7,
  "U10": 4,
  "U11": 4,
  "P1": 6,
  "P2": 6,
  "P3": 6,
  "P4": 6,
  "P5": 8,
  "P6": null,
  "P7": 8
 },
 "codex": {
  "G1": 7,
  "G2": 7,
  "G3": 7,
  "G4": 7,
  "G5": 8,
  "G6": 7,
  "W1": 6,
  "W2": 8,
  "W3": 8,
  "W4": 8,
  "W5": 8,
  "W6": 7,
  "W7": 8,
  "W8": 7,
  "W9": 6,
  "W10": 7,
  "W11": 6,
  "W12": 8,
  "M1": 5,
  "M2": 6,
  "M3": 7,
  "M4": 6,
  "M5": 7,
  "M6": 6,
  "M7": 5,
  "M8": 7,
  "M9": 6,
  "M10": 8,
  "M11": 8,
  "M12": 7,
  "A1": 6,
  "A2": 7,
  "A3": 7,
  "A4": 7,
  "A5": 7,
  "A6": 6,
  "A7": 6,
  "A8": 7,
  "U1": 8,
  "U2": 0,
  "U3": 4,
  "U4": null,
  "U5": 6,
  "U6": 6,
  "U7": 5,
  "U8": 6,
  "U9": 7,
  "U10": 4,
  "U11": 4,
  "P1": 7,
  "P2": 6,
  "P3": 6,
  "P4": 5,
  "P5": 6,
  "P6": null,
  "P7": 8
 },
 "notes": {
  "G1": {
   "s": "A coherent stylised low-poly steppe with a warm-sun, cool-shadow grade: the live title shows ribbons, sunlit poplars, the bridge, snow peaks in haze and the blue-and-gold rider, one identity from the first frame. It is its own style and never reads as AI concept art.",
   "w": "It is clean low-poly more than the living gouache ZONE-DESCRIPTION asks for: poplars are hexagonal leaf cards, cliffs are flat painted stripes, and near the camera broad grass cards and simple anatomy break the finish. Distance and foreground look finished to different standards, so it is pleasant rather than a wow.",
   "e": "O/shots/p-title.png, O/shots/p-02-bridge.png, C/02-title.png, C/03-spawn.png, C/14-elder-dialogue.png, M/golden/valley-from-the-ford.jpg"
  },
  "G2": {
   "s": "The camp is well dressed: yurts with felt seams, roof ropes and patterned bands, a ribbon pole, cook shelter, carts, wood piles, smoke, the bounty board, archery butts and a corral with sheep. Grass height and wildflower patches give the meadows texture at walking pace.",
   "w": "Materials are flat colour almost everywhere; cliffs and the waterfall walls repeat the same striped stone bands, and the barrow is plain brick tiles, red stripes and square pillars. Outside the camp, long slopes are bare grass with few props.",
   "e": "O/shots/p-19-stuck-corral.png, O/shots/p-34-climb.png, C/04-bridge.png, C/13-elder-prompt.png, M/zone/barrow-antechamber.jpg, M/golden/hall-of-the-forty.jpg, M/zone/leopard-crags.jpg, M/golden/snow-lotus-waterfall.jpg"
  },
  "G3": {
   "s": "The 24-minute day cycle is the best thing to look at: golden hour on tall grass, an orange-to-violet sunset, a blue (not black) night, cloud shadows and layered blue haze that splits the valley into planes. Shadows go blue and violet, and dusk and the amber campfire change how the same props sit.",
   "w": "Deep night (23:00 to 02:00) is dark enough on a phone that vistas and fights read poorly, and the sunset grade is very saturated. By day, character and dirt shading can look flat, and the hard cliff markings stay loud through the soft light.",
   "e": "O/shots/p-21-wolves-done.png, O/shots/p-29-night-meadow.png, O/shots/p-35-rim.png, C/03-spawn.png, C/46-camp-night.png, M/golden/camp-dusk-fire.jpg, M/golden/storm-over-tengris-table.jpg"
  },
  "G4": {
   "s": "The authored frames are composed with care: the first road uses the poplars and bridge to frame the peaks, the golden shots (valley from the ford, the herd under the peaks) lead the eye up the valley, and rim and switchback views keep landmarks readable from above.",
   "w": "In play the camera loses it: the dialogue camera sits inside the hero's hat or quiver, the Rim of the Sky vista (a main-quest beat) framed a dark slope of grass and an orange telegraph strip, the camera clipped into a wolf, and after a dismount-to-bow swap at the crag the view filled with close geometry. The elder's yurt corner and steep faces can swallow the view.",
   "e": "O/shots/p-35-rim.png, O/shots/p-50-after-khan.png, O/shots/p-13-fight2.png, C/03-spawn.png, C/12-elder-near.png, C/83-crag-aim.png, M/golden/rim-looking-down.jpg"
  },
  "G5": {
   "s": "River gravel and poplars, the trodden camp, gold Wolf Meadows grass, snowy spruce cirques, the Sky Meadow and its herd, the storm on Tengri's Table, the Snow Lotus waterfall, the burial field and the red-gold barrow each read at a glance. The plateau and the V-shaped valley use height to make a small footprint feel larger.",
   "w": "Shape language is shared (the same rounded green hills, spruce and rock bands everywhere), so places differ mainly by tint, and the slopes between landmarks are hard to place without the quest diamond. The crags read as a slope from above.",
   "e": "M/golden/ (17 frames), M/zone/leopard-crags.jpg, M/zone/panlong-valley.jpg, M/golden/glacier-lake.jpg, M/golden/gold-chamber.jpg, O/shots/p-21-wolves-done.png, C/05-camp-road.png"
  },
  "G6": {
   "s": "Slash arcs, hit sparks and pips, damage numbers, rain streaks and a moving river fit the palette; the Storm Walker is a forty-metre column of cloud and lightning, the gold chamber glows, and lost lambs get a soft beam of light.",
   "w": "The enemy charge telegraph is a flat, saturated orange strip that looks like a debug overlay, water and the waterfall are simple sheets, and some impact flashes swamp the small figures. Tall grass often hides both the foe and the attack marking just when the effect needs to read.",
   "e": "O/shots/p-35-rim.png, C/35-yearling-fight.png, C/04-bridge.png, M/combat/boss-storm-walker.jpg, M/combat/ghost-riders.jpg, M/golden/snow-lotus-waterfall.jpg, M/clips/sabre-against-wolves.mp4"
  },
  "W1": {
   "s": "The bridge, the yurts and the first gold diamond are in view from the first step, and the tracker gives the step and the metres. Sarybai and the board give the arrival a purpose, and a happening (Wolves at the Flock) fires by minute 3.",
   "w": "Both reviewers died at level 1 inside five minutes: the corral raid and overlapping yearling packs ask for more combat skill than the opening teaches. The elder's typed dialogue takes about 40 s before any play, and the straight road carries you past the camp turn.",
   "e": "O/playlog.txt (t 0-300), O/shots/p-01-start.png, O/shots/p-14-fight3.png, C/03-spawn.png, C/06-camp-entry.png, C/30-fallen.png, C/35-yearling-fight.png, C/opening.webm"
  },
  "W2": {
   "s": "44 named places and eight-plus biomes layer camp, floodplain, crags, mounted plateau, burial field and a barrow dungeon in one valley, with levels 1 to 15 banded by region (wolves 1-4, boars and raiders 3-7, leopards and balbals 6-9, the host 9-11, wights 12-14). Each stop gets its own verb, from courier riding to eagle scouting and chamber fights.",
   "w": "The main line is short for its range (the bot ran it in about 31 game-minutes), and much of the middle steppe is open grass between places. The dense route hangs on the horse and story unlocks, leaving thin options at level 1.",
   "e": "O/shots/l-map.png, O/bot/fresh.log, C/09-map.png, C/bot-a-report.json, M/zone/sky-grasslands.jpg, M/zone/barrow-chasm.jpg"
  },
  "W3": {
   "s": "Eleven main chapters of four or five steps (wolves, the bow, breaking a stallion, a courier ride, the eagle, the stones, the host, the storm, the barrow, the Khan), written with character and a reason, teach the bow, horse and eagle and then use them. Thirteen side quests and thirteen bounties sit beside them, and Sarybai's first quests pay out in real rewards.",
   "w": "Some steps are fetch-and-talk filler (\"return to Erbol\"), long tap-to-advance dialogue slows the start, and several side quests put a new story on the same pick-up or kill shape with no choice at turn-in. The lambs quest gives no area hint beyond \"in the valley\".",
   "e": "O/shots/p-quests.png, O/shots/p-18-side-accept.png, O/bot/fresh-report.json, C/14-elder-dialogue.png, C/16-dialogue-tail.png, C/22-quest-log.png, CS/src/game/data/quests-side.ts"
  },
  "W4": {
   "s": "35 enemy types in seven families (wolves, boars, raiders, leopards, stone warriors, ghost riders, wights) fill overlapping bands, with rares (Kaban-Ata, the Rider Without a Face) and elites (Grey Mother, Karabas, Ak Bars, Captain of the Watchers, Kara Bek). Balbals wake at dusk and the host rides at night, so time of day changes the spawns.",
   "w": "Elites are not soft gates on the road, and tiers read from labels more than at grass level. The level-9 night host spawns where a level-3 player is sent for the horse, and the daylight hunt overlaps two wolf groups into one wide pull.",
   "e": "M/combat/README.md, M/combat/rare-kaban-ata.jpg, O/shots/p-39-ghosts-at-horsemaster.png, C/36-yearling-result.png, C/48-wolf-night.png, C/105-ghost-exchange.json, CS/src/game/data/spawns.ts"
  },
  "W5": {
   "s": "Three real set pieces, all gated by quest and never met by accident: the Storm Walker, fought only from the saddle; the Guardian, whose Golden Key gates the Khan; and Altyn Khan, who wakes in the gold chamber, breaks out of the mound and is finished at a gallop at sunrise. Codex fought the Captain and both Khan phases by hand and saw the mounted kill land.",
   "w": "The boss rooms are boxy brick and the Captain and the Khan are blocky slabs; heavy flashes and huge models fill the portrait camera up close. The long mounted chase loses the chamber's rhythm, and nearby packs muddy the approach to named fights.",
   "e": "C/102-captain-fight.png, C/106-storm-walker-live.png, C/114-khan-gold-chamber.png, C/116-khan-surface-pursuit.png, C/118-khan-saddle-fight.png, C/119-khan-completion-state.json, O/bot/fresh.log, M/combat/boss-altyn-khan.jpg, M/combat/elite-captain.jpg"
  },
  "W6": {
   "s": "Five happenings (wolf raid, stampede, caravan ambush, storm front, ghost procession), a board of thirteen named hunts and culls, kokpar on horseback, a timed courier ride and an ambush that counts saddle kills. The quest changes travel, gear and technique often enough that fights have different goals.",
   "w": "Most bounties are \"kill N\", and the first one counts the same six wolves as the story. Kokpar and most happenings were seen only in data and stills, and there are no waves or arena fights.",
   "e": "O/shots/p-10-wolves-near.png, C/32-bounty-board.png, C/60-hunt-finish-attempt.json, C/78-raider-ready.json, M/features/kokpar.jpg, M/hud/bounty-board-p.jpg"
  },
  "W7": {
   "s": "Breaking the stallion is a real balance game, then naming Tulpar; three races with medals, the courier ride, an archery range, lambs to find, eagle scouting, vistas, petroglyphs, rest at the fire and kokpar give play beyond fights.",
   "w": "There are no puzzles or climbing toys, and the signature activities open only after several required hunts and archery drills; before the horse the sprint NPC is flavour. The lamb pick-up radius is about a metre, so finding one is fiddly.",
   "e": "M/features/breaking-the-stallion.jpg, M/hud/race-p.jpg, M/clips/kokpar.mp4, O/shots/p-26-butts.png, O/shots/p-30-lamb.png, C/45-rest-menu.png, C/54-valley-sprint-point.png"
  },
  "W8": {
   "s": "Fifteen raider hoards, eight petroglyphs, five vistas, \"Discovered\" XP for 44 places and a completion panel that counts them make exploring pay from the start. Finds sit on landmarks (ribbons, rock rubbings, a hoard behind the waterfall), and lost lambs glow with a soft column of light.",
   "w": "Neither reviewer found a hoard or petroglyph by hand in the first 15 minutes, and the minimap gives no hint toward them. Many finds end as rows on the same panel, and hints for obscure pickups hide in optional talk.",
   "e": "O/shots/p-map.png, O/shots/l-map.png, O/shots/p-30-lamb.png, C/09-map.png, M/features/raider-hoard.jpg, M/features/petroglyph.jpg, CS/src/play/placements.ts"
  },
  "W9": {
   "s": "Interactions hit the target in both runs (about one a minute: dialogue, trade, journal, board, archery, turn-ins), and both windows had two set pieces (the aul reveal or the wolf raid by 3:18, and in one run the Rim of the Sky vista at 13:55). Both sessions ended on a payoff: the bow and level 2 or 3.",
   "w": "Notices run slow: a 42.9 s mean in Codex's run and 30 to 60 s in Opus's, against 20 to 40 s. Flow sags in long dialogue, empty grass runs and about ten minutes of retries after an early death, and the vista landed at night on a blank frame.",
   "e": "W9 table below, O/playlog.txt, C/play.log, C/opening.webm"
  },
  "W10": {
   "s": "Roads lead between places, the river road, bridge and switchback carry the big climbs, and slopes are open enough to go straight up to the Rim off-road. Jogging, sprinting and leaving the road never dropped the hero through the terrain.",
   "w": "Opus wedged on the corral fence and a cart for about 10 s; the zone's own bot wedged among trees and balbal stones and, from a camp respawn, was BLOCKED for 900 game-s at the cliff foot below the Sky Meadow. The camp turn and last-metre NPC approaches lack facing cues.",
   "e": "O/shots/p-19-stuck-corral.png, O/bot/main.log (BLOCKED), O/bot/fresh.log (wedged), O/shots/p-42-bot-blocked.png, C/06-camp-entry.png, C/11-elder.png"
  },
  "W11": {
   "s": "Wolves at the Flock started by itself near camp with a fail branch (\"before they take a lamb\") and a timer; Codex arrived with 72 s left, died, and saw it expire and come back. Timers drive the courier ride and races, and storms build in sight.",
   "w": "No world signal leads to the raid beyond a banner that fades fast, and the pinned main quest hides the event's time left. Expiry has little visible consequence, and the stampede and storm front were not seen live.",
   "e": "O/shots/p-10-wolves-near.png, O/shots/l-orbit-0.png, C/24-happening-signal.png, C/26-raid-melee.png, C/29-raid-expiry.png, C/opening.webm, M/golden/storm-over-tengris-table.jpg"
  },
  "W12": {
   "s": "Horses are the heart: an eighty-horse herd, the balance-game taming, naming Tulpar, the whistle, mounted combat, kokpar and a boss finished at a gallop. The eagle on the arm, the storm giant and the sleeper in gold add to it, and the Kazakh texture (kalpak, dombra, kurt, tenge, aqsaqal, the summer aul) is everywhere.",
   "w": "The herd and the horse are the blockiest models in the game, which undercuts the signature up close. The story holds the horse behind repeated foot hunts, so the central promise arrives late.",
   "e": "M/golden/sky-meadow-herd.jpg, M/clips/run-with-the-herd.mp4, M/features/breaking-the-stallion.jpg, O/shots/l-orbit-3.14.png, O/shots/p-06-dialogue.png, C/02-title.png"
  },
  "M1": {
   "s": "Thirteen named NPCs with habits (the smith hammering, the healer stirring, sitting at the fire, herding), sheep, a wild herd, herons and birds, and happenings and night riders that run without you; the corral raid began while Codex was shopping.",
   "w": "No other adventurers, no chat and no async traces, so nothing reads as other players, and most people stay at their posts day and night. The camp feels like a village, not an MMO hub.",
   "e": "O/shots/p-19-stuck-corral.png, C/25-camp-raid.png, C/46-camp-night.png, M/features/camp-life.jpg, CS/src/play/people.ts"
  },
  "M2": {
   "s": "Levels 1 to 15 across named bands, a level on every plate, blue names for rares and orange for elites, a yellow \"!\" for givers and a green \"?\" for turn-ins; a wolf kill gave 33 XP and the level-up refilled health.",
   "w": "Most XP comes from quests and discoveries (kills give 23 to 44 XP against 160 to 260 per quest step), so levels do not come from kills. Plates show the level in one gold colour with no con colour relative to the player, so a level-9 ghost at level 3 does not read as deadly, and no giver goes grey by level.",
   "e": "O/shots/p-15-camp-wolves.png, O/shots/p-39-ghosts-at-horsemaster.png, O/bot/fresh-report.json, C/35-yearling-fight.png, C/51-night-hunt-progress.png, CS/src/ui/floaters.ts"
  },
  "M3": {
   "s": "Aq Bulaq has an elder, smith, healer, hunter, bard, trader, tack maker, shepherd and two children who talk, give quests and sell, plus a bounty board, archery butts and a fire to rest at. The healer, tack maker and trader carry distinct wares.",
   "w": "The smith's and healer's roles are not obvious from their plates, and the many returns run through the same small cluster with the same conversation rhythm at Sarybai or Erbol.",
   "e": "O/shots/p-03-approach-camp.png, O/shots/d-shop.png, C/08-camp.png, C/18-trader-dialogue.png, C/32-bounty-board.png, M/golden/camp-morning.jpg"
  },
  "M4": {
   "s": "Accept, track, turn in, buy and sell all work and both reviewers used them: a bounty accepted and tracked, a Felt Shapan bought for 20, a pelt sold for 2, the old sabre sold back (stack 1 to 0, tenge 3,205 to 3,210).",
   "w": "There is no chat at all. Only one tracked entry stays prominent, nearby people and use-spots can fight for the same prompt when circling a yurt, and dialogue buttons answer only real pointer events.",
   "e": "O/shots/d-shop-sel.png, O/shots/d-shop-sell.png, C/19-shop-coat.png, C/20-shop-sell.png, C/128-sell-before.json, C/129-sell-after.json, C/22-quest-log.png"
  },
  "M5": {
   "s": "102 items with rarity colours, pelts and fangs that sell, food buffs, consumables, gear slots, tack and medal upgrades, and a quest-reward weapon per chapter; the 20-tenge Felt Shapan applied its armour bonus.",
   "w": "The sink is weak: 232 tenge by level 3 against 6 to 20 tenge goods, and 3,205 late in the run. Early spending is only survival (the bot drank 40 potions), and the coat's stats changed while its look did not.",
   "e": "O/shots/d-shop.png, O/shots/d-bag.png, O/bot/fresh-report.json, C/19-shop-coat.png, C/21-bag-and-character.png, C/129-sell-after.json, CS/src/game/data/items.ts"
  },
  "M6": {
   "s": "Fight, level, new weapon (the bow and first-person combat, then javelins), harder places; both 15-minute sessions ended on a payoff (level 2 or 3, the Hunter's Recurve, the climb to the Horse-Master). Later gear and the horse change what the same loop can do.",
   "w": "The payoff comes after deaths, a trip to rest and more of the same pack, and the horse is far off for a short session. Gear upgrades feel automatic rather than chosen, and the loop leans on quest XP.",
   "e": "O/playlog.txt, O/bot/fresh-report.json, C/play.log, C/31-revived.png, C/64-bow-reward.json, C/bot-a-report.json"
  },
  "M7": {
   "s": "Guard, dodge, sabre, skills and the bow are distinct choices; attack tokens cap attackers at two on foot (three mounted), wolves show windup and leap poses, and telegraph lanes, rings and directional damage exist. Guarding on the windup turned a lost fight, and a mounted swing staggered a Horse Thief from 123 to 67 HP.",
   "w": "Both reviewers died early: to five yearlings at level 1, and to two level-9 ghosts at the level-3 horse step. Grass hides windups and attacker direction, there are no off-screen warnings, and the bot's 1,542 main-button presses against 17 skill presses say the fight is mostly mashing.",
   "e": "O/shots/p-13-fight2.png, O/shots/p-39-ghosts-at-horsemaster.png, O/bot/fresh-report.json (padPresses), C/35-yearling-fight.png, C/57-wolf-five.json, C/79-mounted-raider.json"
  },
  "M8": {
   "s": "Running is quick (about 7.7 m/s sprinting), the touch stick steers smoothly with a rim sprint, jumps clear fences and slopes are climbable. Codex rode the courier route and fought from the saddle: the horse has its own gaits, stamina and speed, comes to a whistle and balks or rears at brinks.",
   "w": "Saddle curves and slopes take adjustment and the camera needs extra work after sharp turns; the horse rig is blocky with fixed reins. Foot travel back through camp and the early hunt has little variety.",
   "e": "C/53-race-post.png, C/79-mounted-raider.png, C/bot-c-poll.jsonl, O/bot/fresh-report.json (horseProbe 6/6), M/hud/gallop-d.jpg, M/clips/valley-sprint.mp4"
  },
  "M9": {
   "s": "The camera rule (third person, first person while the bow is drawn) is met: third person on foot and with the sabre, first person the moment the bow is out (Q or the touch swap) with a clear crosshair and a smooth blend, back to third on holster. Desktop pointer lock works.",
   "w": "On desktop right-click aim is a hold, not a toggle: aim rose to 0.99 on press and fell to 0.01 on release (src/core/input.ts presses aim on mousedown and releases it on mouseup). The dialogue camera clips into the hero, and the dismount-to-bow swap at the crag buried the crosshair in geometry.",
   "e": "O/shots/p-24-bow-drawn.png, O/shots/p-25-bow-aim.png, C/74-desktop-first-person.png, C/94-desktop-rmb-down.json, C/95-desktop-rmb-up.json, C/83-crag-aim.png, CS/src/core/input.ts"
  },
  "M10": {
   "s": "Coverage is broad: a generative score with states for title, camp, day, dusk, night, combat, boss, dungeon, storm, gallop and victory on Kazakh instruments (dombra, kobyz, jaw harp, dauyl); 113 SFX including weapons, hooves and impacts; 17 ambience loops (wind, river, waterfall, rain, crickets, stampede), with positional water, thunder and wildlife.",
   "w": "Neither reviewer could listen, so mix, impact weight and iPhone audio unlock are unknown; the media clips are silent and the trailers render audio offline. The sound itself stays unheard until Jake listens.",
   "e": "CS/src/audio/music.ts, CS/src/audio/audio.ts, O/src/src/audio/synth/sfx.ts, O/src/src/audio/synth/loops.ts, M/README.md"
  },
  "M11": {
   "s": "A full day and night cycle changes spawns (balbals at dusk, the host at night, the wolf groups Codex saw shift after resting to night), with rain and storm fronts. Reasons to return: bounties, race medals, kokpar ranks, hoards, petroglyphs and a completion percentage.",
   "w": "Nothing resets or rotates on a clock, so once complete there is little pull back, and the return goals are local checklists. No async state makes a second visit differ.",
   "e": "O/shots/p-21-wolves-done.png, O/shots/p-29-night-meadow.png, O/shots/l-map.png, C/45-rest-menu.png, C/46-camp-night.png, C/48-wolf-night.png"
  },
  "M12": {
   "s": "Both reviewers would play another zone: the story, the horse and the boss chase are a real arc, and the move from a sealed gold chamber to a mounted fight in the open, then a homecoming with Tulpar and the ending card, lands.",
   "w": "The plain combat and blocky creatures would make a second zone feel the same (Opus: one more, not ten). The opening's rhythm, the dark late packs, potion trips and the long chase at phone size argue against a replay.",
   "e": "O/shots/p-51-ending.png, C/114-khan-gold-chamber.png, C/118-khan-saddle-fight.png, C/120-zone-complete.png, O/bot/fresh.log"
  },
  "A1": {
   "s": "A readable herder: kalpak with feathers, a long braid, a patterned chapan, red sash and boots; the bow, quiver and sabre show on the body when owned, and the bow view has its own hands and sleeves.",
   "w": "Low-poly with flat faces and mitt hands, so a close-up does not hold. Armour does not show: the Felt Shapan is a white coat in the shop and the bag, but the hero stays in blue (the gear sync shows weapons only).",
   "e": "O/shots/p-06-dialogue.png, O/shots/p-50-after-khan.png, C/03-spawn.png, C/21-bag-and-character.png, C/23-board-approach.png, CS/src/play/game.ts"
  },
  "A2": {
   "s": "Walk, run, sprint, jump and the mounted gaits each have their own rhythm, the hero turns to the stick with an eased camera and stays grounded over the river road and camp slopes, and first-person hands draw the bow.",
   "w": "No foot placement on slopes, visible foot slip in close turns and small hill contacts, abrupt starts and stops, and no climbing animation. Quick thumb reversals swing the camera further than expected.",
   "e": "C/opening.webm, M/clips/valley-sprint.mp4, C/10-elder-approach.png, O/shots/p-02-bridge.png, O/shots/p-34-climb.png"
  },
  "A3": {
   "s": "Swings have physical windups, a white arc and sparks, hits stagger and push the target, there is hit-stop, the bow has its own draw and release pose, a mounted skill took a large chunk of a raider's HP, and wolves die and drop loot.",
   "w": "Swings read light and blocks are a pose rather than a parry with weight. Light attacks and reactions repeat through long hunts, and a hit on a moving wolf is easier to see in the numbers than in the grass.",
   "e": "O/shots/p-12-fight.png, O/shots/p-15-camp-wolves.png, C/35-yearling-fight.png, C/79-mounted-raider.json, M/combat/sabre-string.jpg, M/clips/sabre-against-wolves.mp4, M/clips/horse-archer.mp4"
  },
  "A4": {
   "s": "Each family is distinct by silhouette and scale: wolves, boars, mounted raiders, leopards, stone men, translucent ghost riders (the best) and wights; the named stone and ghost foes read at scene scale.",
   "w": "Wolves and leopards are simple low-poly and lose their form in upright grass; the Captain is a slab giant and Altyn Khan is boxy gold armour. Variants within a family lean on colour or the plate.",
   "e": "O/shots/p-12-fight.png, C/34-first-yearling.png, M/combat/elite-captain.jpg, M/combat/boss-altyn-khan.jpg, M/combat/crag-leopards.jpg, M/combat/ghost-riders.jpg"
  },
  "A5": {
   "s": "A full pose set (sleep, idle, stalk, alert, run, windup, leap, recover, stagger, charge, aim) drives the telegraphs; raiders stagger and reposition, creature and weapon attacks use different arcs, and the balbals have their own wake-up.",
   "w": "Sleeping wolves are grey lumps on the road and the stalk loop looks mechanical. Grass and overlapping attackers hide gait and recoil, and several wolves playing the same cue at once make it hard to tell who is attacking.",
   "e": "O/shots/p-10-wolves-near.png, O/playlog.txt (foes output), C/35-yearling-fight.png, C/57-wolf-five.json, M/clips/stones-wake-at-dusk.mp4, M/clips/barrow-wights.mp4"
  },
  "A6": {
   "s": "Each NPC is recognisable by hat and coat: the elder's tall white kalpak and beard, the shepherd's fur hat, the trader's green coat; the dialogue framing makes Sarybai recognisable without his name.",
   "w": "Faceted low-poly with simple faces, mitt hands and shared body proportions that look unfinished in close-up. From the road, floating labels do much of the work for similarly dressed camp NPCs.",
   "e": "O/shots/p-06-dialogue.png, O/shots/p-50-after-khan.png, C/14-elder-dialogue.png, M/features/camp-life.jpg, M/hud/dialogue-d.jpg"
  },
  "A7": {
   "s": "NPCs turn and gesture in dialogue, sit by the fire, herd, and hold staged idles at their posts (the smith hammering, the healer stirring).",
   "w": "Talk is a single raised hand, nobody reacts to a fight in camp, and most people keep the same spot and role day and night, with no errands or dealings with each other.",
   "e": "O/shots/p-18-side-accept.png, C/14-elder-dialogue.png, C/46-camp-night.png, M/golden/camp-dusk-fire.jpg, CS/src/play/people.ts"
  },
  "A8": {
   "s": "An eighty-horse herd in many coats moves as a group, Tulpar has readable gaits, bucking and saddle transitions, and the eagle rides on the arm; sheep, herons and leopards fill the rest. Herd and mount matter in traversal, not only in posed shots.",
   "w": "The horse is boxy, with a slabby head and reins that do not follow the hands (the repo's own NEXT.md says so), and the herd reads as toys up close. The eagle is hard to pick out at the mounted camera distance.",
   "e": "O/shots/l-orbit-0.png, O/shots/l-orbit-3.14.png, M/golden/sky-meadow-herd.jpg, M/clips/run-with-the-herd.mp4, M/clips/eagle-strike.mp4, C/79-mounted-raider.png"
  },
  "U1": {
   "s": "The title sits over the live scene (the rider at the bridge under poplars and peaks) in a fitting serif, with the line \"A herder, a horse and an eagle. A king who sleeps in gold under the hill\" and one Ride Out button.",
   "w": "In landscape and desktop the bright poplars crowd the type and hide the rider (the media library's own note); on a narrow screen the world carries most of the sense of scale.",
   "e": "O/shots/p-loading-1.png, O/shots/p-title.png, C/02-title.png, M/hud/title-l.jpg, M/hud/README.md"
  },
  "U2": {
   "s": "Loading is short on a Mac (a few seconds), and the dark boot canvas hands straight to the live title.",
   "w": "There is no loading screen: index.html paints a navy #0d1420 page and the canvas stays blank, with no art, tip, status or progress.",
   "e": "O/shots/p-load-1.png, C/01-loading.png, O/src/index.html, CS/src/main.ts"
  },
  "U3": {
   "s": "Exploring, the middle mostly belongs to the scene; one tracked quest, a round minimap and hidden locked abilities give a clear start, and plates appear only near foes.",
   "w": "HP and stamina stay up at full health beside the quest, map, clock and four menu buttons; rewards stack up to five toasts, and big \"Discovered\" and \"Quest updated\" banners sit in the middle third. The ability pad grows a lot after unlocks.",
   "e": "O/shots/p-01-start.png, O/shots/p-16-camp-wolves2.png, O/shots/p-13-fight2.png, C/03-spawn.png, C/13-elder-prompt.png, CS/src/ui/hud.ts"
  },
  "U4": {
   "s": "True portrait and landscape layouts with a floating stick and fixed right-thumb buttons; the 82 px primary attack sits bottom right in both. Synthetic touch drove the stick, aim drag, prompts, shop, bags and combat at 402x874, and the bot found no overlapped controls.",
   "w": "Over the action budget: the mounted landscape boss view has eight pad buttons (nine in Opus's mounted capture), the portrait pad has eleven once a potion is stocked, and the menu buttons are 36x36 px, under 44 pt; the courier timer and a happening tracker stack at the top. Touch feel, thumb reach and safe areas on a real iPhone are unmeasured, so the score stays ? (the layout alone would be about a 5).",
   "e": "C/117-landscape-pad.json, C/121-portrait-pad.json, C/118-khan-saddle-fight.png, O/shots/l-explore.png, O/shots/l-orbit-0.png, O/bot/fresh-report.json (touch findings)"
  },
  "U5": {
   "s": "An MMO action bar with key labels (LMB, RMB, 1-3, H, Q, R, F), a central HP bar with numbers, an XP strip, a square minimap with the place name and the tracker under it, and menu keys bottom right; the centre stays clearer than on a phone.",
   "w": "No target frame, buff bar, party or chat panes, so it is a thin GW2 HUD, and the bar is half empty early. Character, social and map functions have little room to grow in this layout.",
   "e": "O/shots/d-hud.png, C/93-desktop-hud.png, C/123-desktop-map-open.png, M/hud/gallop-d.jpg, M/hud/combat-d.jpg"
  },
  "U6": {
   "s": "Roads and river, north, the heading cone, the clock, the quest diamond at the rim and enemies as red dots read at a glance, and it stayed useful as the camera turned.",
   "w": "On the phone it is 88 px, with little terrain context or room to separate close markers. There are no icons for givers, hoards or the board, so one diamond gives no notice of nearby points of interest.",
   "e": "O/shots/p-13-fight2.png, O/shots/d-hud.png, C/03-spawn.png, C/66-landscape-explore.png, CS/src/ui/hud.ts"
  },
  "U7": {
   "s": "A painted relief map with the river, roads and the four road approaches, labels for found places, player and quest pins, a legend and a zone-completion breakdown; it made a wrong turn recoverable.",
   "w": "No fog (the whole coloured terrain shows from the start), no world layer, no custom pins or route plotting; labels overlap (\"Horse-Master's Yurt\" over \"The Running Ground\"), and it is small in landscape.",
   "e": "O/shots/p-map.png, O/shots/l-map.png, O/shots/d-map.png, C/09-map.png, M/hud/map-l.jpg, CS/src/ui/menus.ts"
  },
  "U8": {
   "s": "One Saddlebags panel holds gear slots, a stats line and an icon grid with counts; a selected-item panel and an upgrade arrow on better gear allow a quick check mid-play.",
   "w": "No paperdoll or character view, small unlabelled icons you learn by tapping, little side-by-side comparison and mostly empty space; a bought coat never shows on the hero.",
   "e": "O/shots/p-bag.png, O/shots/d-bag.png, C/21-bag-and-character.png, M/hud/bag-d.jpg"
  },
  "U9": {
   "s": "The tracker always shows the current step, a count and the metres to it, and it updated correctly from camp to Sarybai and back from the hunt; the journal card shows the summary, objective count, rewards and a Tracking toggle.",
   "w": "One tracked objective lets a timed happening vanish behind the main quest. The log shows one quest at a time early, side steps get no map pin, and the last metres to an NPC's prompt took several passes.",
   "e": "O/shots/p-quests.png, O/shots/d-quests.png, C/08-camp.png, C/22-quest-log.png, C/13-elder-prompt.png"
  },
  "U10": {
   "s": "The shop is quick: Buy and Sell tabs with price, effect, stack and affordability on each row; a purchase is select then buy, and a sale updated both counts.",
   "w": "There is no chat UI at all: no icon, badge or social panel. The trader opens only through dialogue, and selecting before buying adds a step.",
   "e": "O/shots/d-shop.png, O/shots/d-shop-sell.png, C/18-trader-dialogue.png, C/19-shop-coat.png, C/129-verified-sell.png"
  },
  "U11": {
   "s": "No debug overlays or dev buttons for players; the pause panel has a key legend and look speed, sound, invert and graphics options.",
   "w": "The touch layout teaches nothing: guard, tap-and-drag, targeting, skills and the role of the grass are learned by trial before the bow lesson, and the only controls help is a keyboard legend in the pause panel, shown even on the phone.",
   "e": "O/shots/p-pause.png, O/shots/p-01-start.png, C/41-pause-during-hunt.png, C/35-yearling-fight.png"
  },
  "P1": {
   "s": "No grids, stencils or grey blocks anywhere on the route: the terrain is fully surfaced, the settlement has authored props, and signs and the horse are finished assets.",
   "w": "The barrow's walls and pillars (brick tiles and red stripes) and the boxy giants are near placeholder in form; bare rock faces, plane-like grass and repeated stone slabs look simplified up close, and the loading screen is a blank canvas.",
   "e": "M/zone/barrow-antechamber.jpg, M/golden/gold-chamber.jpg, M/golden/hall-of-the-forty.jpg, C/85-leopard-exchange.png, C/01-loading.png"
  },
  "P2": {
   "s": "One style holds from the camp to the gold chamber: felt patterns, gold accents, the shared twilight palette, and a UI that uses the same motifs as the art.",
   "w": "Corners that do not sit right: the orange telegraph strip, the dialogue camera inside the hero, the night vista and armour that never shows. Close-ups of the hero and NPCs, flat grass and dark spruce outlines against near rocks fall below the landscape shots.",
   "e": "O/shots/p-35-rim.png, O/shots/p-50-after-khan.png, C/14-elder-dialogue.png, C/85-leopard-exchange.png, M/golden/gold-chamber.jpg"
  },
  "P3": {
   "s": "The camp holds in a four-way orbit (yurts, bunting, shelter and woodpiles on every side), and reverse views at the bridge still place river, foothills and props.",
   "w": "Away from the hub, slopes are bare grass with painted cliff stripes; a close turn at a yurt or a look up at the crags shows plain surfaces and repeated foliage, and the fast dismount-to-bow turn can bury the view in geometry.",
   "e": "O/shots/p-orbit-*.png, O/shots/l-orbit-*.png, C/camp-orbit-board.jpg, C/130-camp-orbit-north.png, O/shots/p-34-climb.png, C/83-crag-aim.png"
  },
  "P4": {
   "s": "Collisions with yurts and fences are solid, nothing floated, the bridge and ground transitions held, arrows fly as projectiles with drop, mounted hits push foes back, and Tulpar balks or rears at steep brinks.",
   "w": "Opus snagged on a fence and a cart, the camera clipped into a wolf, and the zone's bot wedged among trees and between stones. At the crag the camera clipped into geometry after a dismount and bow swap until the crosshair was buried, and small slope changes can stall the saddle.",
   "e": "O/shots/p-19-stuck-corral.png, O/shots/p-13-fight2.png, O/bot/fresh.log, C/83-crag-aim.png, C/82-crag-fight.json, C/bot-c-poll.jsonl"
  },
  "P5": {
   "s": "Two full runs to the ending with no game errors: deaths, checkpoint and fire respawns, trade, gear changes and the ending all worked, and a reload from the title kept level 15, Tulpar and the finished quest.",
   "w": "The level-9 night host at the Horse-Master's yurt can kill a level-3 player on every night return, with respawn 275 m back at camp, and from that respawn the bot stayed blocked at the cliff for 900 game-s. Escape on desktop does not close panels cleanly (from the map it reopened Pause; Pause would not close on Escape), and a headless pointer-lock error appeared while switching viewports.",
   "e": "O/bot/main.log, O/shots/p-40-death.png, C/124-escape-reopens-pause.png, C/browser-errors.json, C/126-reloaded-save.json, C/120-zone-complete.png"
  },
  "P6": {
   "s": "Headless at phone size the camp is steady. Opus at 402x874: 60.2 fps, worst frame 17 ms, 162 draw calls, 2.02 M triangles, 417 MB heap. Codex: about 60 fps with a 16.8 ms p95, 151 calls and 1.42 M triangles in portrait, 239 calls and 1.58 M in landscape, heap about 395 MB.",
   "w": "1.4 to 2 M triangles is heavy for a phone, the samples were short and calm (no sustained route or combat load), and none of it is the iPhone. Frame pacing and heat on the device stay unmeasured.",
   "e": "C/121-perf-portrait.json, C/122-perf-landscape.json, its draft P6 (in-session sample), O/shots/p-52-keep-riding.png"
  },
  "P7": {
   "s": "Both reached the end from a fresh level-1 save with no forged state (Opus by the zone's bot on touch, Codex by hand and bot), beat Altyn Khan from the saddle at level 15 and got the \"The steppe is quiet\" card with level, tales, places and keepsakes. Death woke the hero by the fire, and the title's continue restored the finished save.",
   "w": "The final stretch was hard to read and potion-heavy (two deaths and 40 potions for the bot, two chamber retries for Codex), and a run from a camp respawn blocked at the cliff below the herd. Late traversal leaned on the bot in both runs.",
   "e": "O/bot/fresh-report.json, O/shots/p-51-ending.png, O/bot/main.log, C/119-khan-completion-state.json, C/120-zone-complete.png, C/125-title-continue.png, C/bot-k-report.json"
  }
 },
 "verdict": "Nalati is a full, finished single-player zone and close to the bar on content: an eleven-chapter story that a fresh save finishes from level 1 to a three-phase boss at a gallop, with races, kokpar, happenings, bounties, a day cycle that changes the spawns and a hub that talks, all held together by a real horse pillar and a Kazakh identity. Both reviewers would ride on to another zone. It is not yet a fun MMO zone at the bar: the first fights kill a level-1 player before teaching anything, combat is mostly one button with spikes of unfair danger (the night host on the horse step), nothing makes it feel shared or alive like an MMO, and the art stops at clean low-poly, with boxy horses, slab giants and a brick barrow where the brief asked for a living gouache. Fix the opening fights and the night host, put the horse in the first session, give the signature horse and the barrow real form, and frame the set pieces, and it moves from a 6 to a solid 7.",
 "top_strengths": [
  "Content depth and quest writing (W2, W3): eleven multi-step chapters, 13 side quests, 13 bounties, 5 happenings, races, kokpar and 44 places, all reachable from a fresh save to an ending card.",
  "Horses as the pillar (W12, M8): an eighty-horse herd, a balance-game taming, naming Tulpar, the whistle, courier rides, mounted combat and a boss you finish at a gallop.",
  "Light and a day cycle that change the world (G3, M11): golden hour, violet dusk and blue night change both the look and the spawns.",
  "A real hub (M3): Aq Bulaq's talking villagers, specialist shops, a bounty board, archery butts, a fire to rest at, and \"!\" and \"?\" givers.",
  "Done is real (P7, W5): a fresh save reaches the Khan by quest, through three gated boss set pieces, to a homecoming and an ending card, with the camera rule met on the way."
 ],
 "top_gaps": [
  "Make the first fights fair and teachable (M7, W1, W4, M6): both reviewers died at level 1; split quest wolves from the roaming pack, teach guard and dodge on one visible target, add off-screen warnings, and give a reason to use more than the main button (1,542 presses against 17 skill presses).",
  "Move the level-9 night host off the level-3 horse step and keep a clear way back up the Sky Meadow cliff from camp (W4, W10, P5).",
  "Make it feel like an MMO (M1, M4, U10): no chat, no other adventurers, no async traces; give NPCs errands and the camp some shared life.",
  "Put the horse in the first session (W12, W7, W9, M6): a led ride or an early look into the herd before the foot hunt, bow drill, bow hunt and climb chain.",
  "Keep foes and telegraphs readable through grass and the camera (M7, G4, G6, M9): the orange debug-looking strip, the crag clip on the bow swap, the dialogue camera inside the hero, the vista framed on grass.",
  "Clear the traversal snags (W10, P4): fence and cart wedges at camp, tree and stone wedges in fights, facing cues at the camp turn and NPCs.",
  "Let happenings be seen (W11, M1): a timer and direction chip that survives a pinned main quest, a signal across the valley, a visible result on success or expiry.",
  "Give bounties and purchases their own shape (W6, M5): quarry, moving targets or two-stage hunts rather than \"kill N\"; a real currency sink; armour that shows on the hero.",
  "Give the creatures, the horse and the barrow real form (A4, A8, W5, G2): the signature horse and the herd are the blockiest things in the game, the Captain and the Khan are slabs, the barrow is brick boxes.",
  "Quiet the HUD and teach touch (U3, U4, U11, U2): permanent bars, five stacked toasts and centre banners, a pad over the seven-button budget with 36 px buttons, no touch hints, and no loading screen."
 ],
 "fix_first": [
  "First person clips into geometry after a dismount and bow draw at the crag, burying the crosshair (C/83-crag-aim.png).",
  "Desktop right-click aim is a hold, not the toggle the camera rule asks for (CS/src/core/input.ts presses aim on mousedown and releases on mouseup; C/94-desktop-rmb-down.json, C/95-desktop-rmb-up.json).",
  "The level-9 night host spawns at the Horse-Master's yurt where the level-3 horse step sends you and kills on a night arrival; respawn is 275 m back (O/shots/p-39-ghosts-at-horsemaster.png).",
  "From a camp respawn the zone's bot could not climb back to the Sky Meadow for 900 game-s (O/bot/main.log); check that a thumb player is never walled at that cliff.",
  "Escape across panels: from the map it reopens Pause, and Pause would not close on Escape (C/124-escape-reopens-pause.png).",
  "The Felt Shapan shows as a white coat in the shop and bag but the hero stays blue; gear sync shows weapons only (C/21-bag-and-character.png).",
  "Lost-lamb pick-up needs the hero within about a metre of the lamb."
 ]
}
```
