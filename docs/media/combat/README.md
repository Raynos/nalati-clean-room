# Combat

Weapons, skills, the eagle, every enemy family, rares, elites and the three bosses. Staged: the rider cannot die and the camera is held.

Re-shoot: `node tools/media/shoot.mjs combat/` (see `../README.md`). Captions live in `tools/media/shots.js`; regenerate this file with `node tools/media/readme.mjs`.

## Contents

- [The sabre: a three-cut string](#the-sabre-a-three-cut-string)
- [Skill: Steppe Whirlwind](#skill-steppe-whirlwind)
- [Skill: Falcon's Riposte](#skill-falcons-riposte)
- [The spear becomes a lance at the gallop](#the-spear-becomes-a-lance-at-the-gallop)
- [Skill: Impale](#skill-impale)
- [Skill: Mound-Breaker with the axe](#skill-mound-breaker-with-the-axe)
- [The bow: a shot in first person](#the-bow-a-shot-in-first-person)
- [Horse archery at the gallop](#horse-archery-at-the-gallop)
- [Skill: Parthian Fan](#skill-parthian-fan)
- [Javelins](#javelins)
- [Wolves](#wolves)
- [Boars](#boars)
- [Raiders on horseback](#raiders-on-horseback)
- [Leopards on the crags](#leopards-on-the-crags)
- [Stone warriors at dusk](#stone-warriors-at-dusk)
- [Ghost riders at night](#ghost-riders-at-night)
- [Wights in the barrow](#wights-in-the-barrow)
- [Rare: Kaban-Ata, Father of the Marsh](#rare-kaban-ata-father-of-the-marsh)
- [Rare: The Rider Without a Face](#rare-the-rider-without-a-face)
- [Elite: Karabas, Bek of the Stolen Herds](#elite-karabas-bek-of-the-stolen-herds)
- [Elite: Ak Bars, the White Leopard](#elite-ak-bars-the-white-leopard)
- [Elite: the Captain of the Watchers](#elite-the-captain-of-the-watchers)
- [Elite: Kara Bek, Standard-Bearer of the Host](#elite-kara-bek-standard-bearer-of-the-host)
- [Boss: the Storm Walker](#boss-the-storm-walker)
- [Boss: the Guardian of the Vault](#boss-the-guardian-of-the-vault)
- [Final boss: Altyn Khan in his chamber](#final-boss-altyn-khan-in-his-chamber)

## The sabre: a three-cut string

<a href="sabre-string-p.jpg"><img src="sabre-string-p.jpg" height="180" alt="The sabre: a three-cut string, portrait 402x874"></a> <a href="sabre-string-l.jpg"><img src="sabre-string-l.jpg" height="180" alt="The sabre: a three-cut string, landscape 874x402"></a> <a href="sabre-string-d.jpg"><img src="sabre-string-d.jpg" height="180" alt="The sabre: a three-cut string, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The rider mid-string with the iron kylysh among two Steppe Wolves, a white slash arc, hit sparks and damage numbers.
- **Where:** Wolf Meadows (-130, 70). Staged: wolves spawned, the rider cannot be hurt, the camera held.
- **Why:** Every swing has weight: a three-step string with hit-stop on contact (COMBO in src/actors/player.ts; hitStop in src/play/game.ts).

## Skill: Steppe Whirlwind

<a href="steppe-whirlwind-p.jpg"><img src="steppe-whirlwind-p.jpg" height="180" alt="Skill: Steppe Whirlwind, portrait 402x874"></a> <a href="steppe-whirlwind-l.jpg"><img src="steppe-whirlwind-l.jpg" height="180" alt="Skill: Steppe Whirlwind, landscape 874x402"></a> <a href="steppe-whirlwind-d.jpg"><img src="steppe-whirlwind-d.jpg" height="180" alt="Skill: Steppe Whirlwind, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Steppe Whirlwind: the rider spinning with the sabre out, a ring of cuts round him, three wolves thrown back.
- **Where:** Wolf Meadows. Skill slot 1 with a sabre, from level 2.
- **Why:** Two skills per weapon class beside the attack button (src/game/data/skills.ts; the moves in src/play/skills.ts).

## Skill: Falcon's Riposte

<a href="falcons-riposte-p.jpg"><img src="falcons-riposte-p.jpg" height="180" alt="Skill: Falcon's Riposte, portrait 402x874"></a> <a href="falcons-riposte-l.jpg"><img src="falcons-riposte-l.jpg" height="180" alt="Skill: Falcon's Riposte, landscape 874x402"></a> <a href="falcons-riposte-d.jpg"><img src="falcons-riposte-d.jpg" height="180" alt="Skill: Falcon's Riposte, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Falcon's Riposte: the rider dashed through a Horse Thief on the Kings Road, the sabre's cut trailing, a big damage number over the thief.
- **Where:** The Kings Road (142, 8). Skill slot 2 with a sabre, from level 7. Staged: the thief spawned.
- **Why:** The sabre's second skill: dash through and cut as you pass, a strike from behind counts as a backstab (sk_riposte in src/game/data/skills.ts). Shot again at V2: at V1 the foe was hidden in tall grass.

## The spear becomes a lance at the gallop

<a href="lance-at-the-gallop-p.jpg"><img src="lance-at-the-gallop-p.jpg" height="180" alt="The spear becomes a lance at the gallop, portrait 402x874"></a> <a href="lance-at-the-gallop-l.jpg"><img src="lance-at-the-gallop-l.jpg" height="180" alt="The spear becomes a lance at the gallop, landscape 874x402"></a> <a href="lance-at-the-gallop-d.jpg"><img src="lance-at-the-gallop-d.jpg" height="180" alt="The spear becomes a lance at the gallop, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Courier's Naiza levelled from the saddle at full gallop: one Horse Thief and his horse down in the grass with 230 over them, the second riding ahead, his name and bar across the top.
- **Where:** Below Snow Lotus Valley (-20, -62), where the courier ride's raiders wait. Staged: raiders spawned.
- **Why:** A spear that becomes a lance at the gallop (ZONE-DESCRIPTION.md, Weapons): mounted hits scale with speed (HitInfo.gallop in src/play/encounter-types.ts).

## Skill: Impale

<a href="impale-p.jpg"><img src="impale-p.jpg" height="180" alt="Skill: Impale, portrait 402x874"></a> <a href="impale-l.jpg"><img src="impale-l.jpg" height="180" alt="Skill: Impale, landscape 874x402"></a> <a href="impale-d.jpg"><img src="impale-d.jpg" height="180" alt="Skill: Impale, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Impale: the spear driven through a charging Reed Boar in Heron Marsh.
- **Where:** Heron Marsh (128, 214). Skill slot 1 with a spear, from level 5.
- **Why:** The spear's first skill (sk_impale in src/game/data/skills.ts).

## Skill: Mound-Breaker with the axe

<a href="mound-breaker-p.jpg"><img src="mound-breaker-p.jpg" height="180" alt="Skill: Mound-Breaker with the axe, portrait 402x874"></a> <a href="mound-breaker-l.jpg"><img src="mound-breaker-l.jpg" height="180" alt="Skill: Mound-Breaker with the axe, landscape 874x402"></a> <a href="mound-breaker-d.jpg"><img src="mound-breaker-d.jpg" height="180" alt="Skill: Mound-Breaker with the axe, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Mound-Breaker: an overhead axe blow splitting stone off a Balbal Warrior at dusk, chips flying.
- **Where:** The Field of Kings (126, 50) at dusk. Bronze Aybalta equipped; skill slot 1 with an axe.
- **Why:** Axes break stone (sk_cleave); the balbals wake at dusk (field_stones in src/game/data/spawns.ts).

## The bow: a shot in first person

<a href="bow-shot-p.jpg"><img src="bow-shot-p.jpg" height="180" alt="The bow: a shot in first person, portrait 402x874"></a> <a href="bow-shot-l.jpg"><img src="bow-shot-l.jpg" height="180" alt="The bow: a shot in first person, landscape 874x402"></a> <a href="bow-shot-d.jpg"><img src="bow-shot-d.jpg" height="180" alt="The bow: a shot in first person, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** First person a heartbeat after the loose: the arrow in flight toward a Horse Thief on the Kings Road, the bow arm out, the crosshair on him.
- **Where:** The Kings Road (142, 4).
- **Why:** With a ranged weapon in hand the game goes first person (README.md, Camera); arrows are real projectiles (Encounters.fire in src/play/encounters.ts). Weak: the thief is at the left edge, not under the crosshair.

## Horse archery at the gallop

<a href="horse-archer-p.jpg"><img src="horse-archer-p.jpg" height="180" alt="Horse archery at the gallop, portrait 402x874"></a> <a href="horse-archer-l.jpg"><img src="horse-archer-l.jpg" height="180" alt="Horse archery at the gallop, landscape 874x402"></a> <a href="horse-archer-d.jpg"><img src="horse-archer-d.jpg" height="180" alt="Horse archery at the gallop, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** From behind the rider at a gallop on the Wolf Road, the bow drawn on a mounted raider far ahead, the horse's pace bottom right.
- **Where:** The Wolf Road (-40, -2), riding west.
- **Why:** Every weapon works from the saddle: turn and shoot like the old horse archers (ZONE-DESCRIPTION.md, Weapons). Weak: the raider ahead is small and far, and from the saddle the bow stays third person.

## Skill: Parthian Fan

<a href="parthian-fan-p.jpg"><img src="parthian-fan-p.jpg" height="180" alt="Skill: Parthian Fan, portrait 402x874"></a> <a href="parthian-fan-l.jpg"><img src="parthian-fan-l.jpg" height="180" alt="Skill: Parthian Fan, landscape 874x402"></a> <a href="parthian-fan-d.jpg"><img src="parthian-fan-d.jpg" height="180" alt="Skill: Parthian Fan, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Parthian Fan: a fan of arrows loosed at once at three Horse Thieves.
- **Where:** The Kings Road (142, 4). Skill slot 1 with the bow, from level 3.
- **Why:** The bow's first skill (sk_volley in src/game/data/skills.ts). Weak: only one or two of the three thieves are in frame, and the arrows are hard to see against the grass.

## Javelins

<a href="javelin-throw-p.jpg"><img src="javelin-throw-p.jpg" height="180" alt="Javelins, portrait 402x874"></a> <a href="javelin-throw-l.jpg"><img src="javelin-throw-l.jpg" height="180" alt="Javelins, landscape 874x402"></a> <a href="javelin-throw-d.jpg"><img src="javelin-throw-d.jpg" height="180" alt="Javelins, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** First person a moment after the throw with Iron-Tipped Javelins: the javelin in flight over the shallows toward a Reed Boar on the far gravel, the crosshair on it.
- **Where:** Poplar Shallows (-150, 210). Iron-Tipped Javelins equipped.
- **Why:** Throwing javelins, a committed overhand throw (the javelin branch of Player.ranged in src/actors/player.ts).

## Wolves

<a href="wolf-pack-p.jpg"><img src="wolf-pack-p.jpg" height="180" alt="Wolves, portrait 402x874"></a> <a href="wolf-pack-l.jpg"><img src="wolf-pack-l.jpg" height="180" alt="Wolves, landscape 874x402"></a> <a href="wolf-pack-d.jpg"><img src="wolf-pack-d.jpg" height="180" alt="Wolves, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A Grey Hunter, a Steppe Wolf and a Yearling Wolf circling the rider in the tall grass, plates up.
- **Where:** Wolf Meadows (-140, 96), levels 1 to 4.
- **Why:** Wolf packs (ZONE-DESCRIPTION.md, Enemies); they circle and dart in rather than queue (the wolf brain in src/game/ai/beasts.ts).

## Boars

<a href="reed-boar-p.jpg"><img src="reed-boar-p.jpg" height="180" alt="Boars, portrait 402x874"></a> <a href="reed-boar-l.jpg"><img src="reed-boar-l.jpg" height="180" alt="Boars, landscape 874x402"></a> <a href="reed-boar-d.jpg"><img src="reed-boar-d.jpg" height="180" alt="Boars, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A Reed Boar and an Old Tusker charging across the gravel of Poplar Shallows.
- **Where:** Poplar Shallows (-140, 196), levels 3 to 5, by day.
- **Why:** The river flats' danger: boars charge in a line (the boar brain in src/game/ai/beasts.ts).

## Raiders on horseback

<a href="mounted-raiders-p.jpg"><img src="mounted-raiders-p.jpg" height="180" alt="Raiders on horseback, portrait 402x874"></a> <a href="mounted-raiders-l.jpg"><img src="mounted-raiders-l.jpg" height="180" alt="Raiders on horseback, landscape 874x402"></a> <a href="mounted-raiders-d.jpg"><img src="mounted-raiders-d.jpg" height="180" alt="Raiders on horseback, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Two Barymta Raiders on horseback wheeling round the mounted rider on the Wolf Road.
- **Where:** The Wolf Road (-150, 4), levels 4 to 7, by day.
- **Why:** Enemies worthy of mounted combat (ZONE-DESCRIPTION.md, Features); raider riders are drawn on horses (Actor.mounted in src/game/ai/types.ts; src/game/ai/riders.ts).

## Leopards on the crags

<a href="crag-leopards-p.jpg"><img src="crag-leopards-p.jpg" height="180" alt="Leopards on the crags, portrait 402x874"></a> <a href="crag-leopards-l.jpg"><img src="crag-leopards-l.jpg" height="180" alt="Leopards on the crags, landscape 874x402"></a> <a href="crag-leopards-d.jpg"><img src="crag-leopards-d.jpg" height="180" alt="Leopards on the crags, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A Crag Leopard and a Snow Leopard stalking low across the crag shelf toward the rider.
- **Where:** Leopard Crags (-121, -191), levels 6 to 8.
- **Why:** Leopards on the crags (ZONE-DESCRIPTION.md, Enemies; src/game/ai/beasts.ts). Weak: only the Crag Leopard is in frame.

## Stone warriors at dusk

<a href="stone-warriors-p.jpg"><img src="stone-warriors-p.jpg" height="180" alt="Stone warriors at dusk, portrait 402x874"></a> <a href="stone-warriors-l.jpg"><img src="stone-warriors-l.jpg" height="180" alt="Stone warriors at dusk, landscape 874x402"></a> <a href="stone-warriors-d.jpg"><img src="stone-warriors-d.jpg" height="180" alt="Stone warriors at dusk, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Balbal Warriors and a Balbal Spearman, carved stone men with clubs and a spear, advancing at dusk under a violet sky.
- **Where:** The Field of Kings (132, 58), levels 7 to 9, dusk and night only.
- **Why:** At dusk the stone warriors wake (ZONE-DESCRIPTION.md); by day they stand as balbals (src/game/data/spawns.ts phases). Weak: only one warrior is clear in the dusk.

## Ghost riders at night

<a href="ghost-riders-p.jpg"><img src="ghost-riders-p.jpg" height="180" alt="Ghost riders at night, portrait 402x874"></a> <a href="ghost-riders-l.jpg"><img src="ghost-riders-l.jpg" height="180" alt="Ghost riders at night, landscape 874x402"></a> <a href="ghost-riders-d.jpg"><img src="ghost-riders-d.jpg" height="180" alt="Ghost riders at night, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A Rider of the Host and a Lancer of the Host, pale ghosts on pale horses, riding at the rider on the dark ridge.
- **Where:** Ridge of Riders (-150, -62), levels 9 to 11, night only.
- **Why:** At night ghost riders ride the ridges (ZONE-DESCRIPTION.md); they fight mounted, lancers with a couched spear (src/game/ai/riders.ts).

## Wights in the barrow

<a href="barrow-wights-p.jpg"><img src="barrow-wights-p.jpg" height="180" alt="Wights in the barrow, portrait 402x874"></a> <a href="barrow-wights-l.jpg"><img src="barrow-wights-l.jpg" height="180" alt="Wights in the barrow, landscape 874x402"></a> <a href="barrow-wights-d.jpg"><img src="barrow-wights-d.jpg" height="180" alt="Wights in the barrow, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** A Barrow Wight and a Gilded Wight closing in the Hall of the Forty, a Wight Archer drawing behind them.
- **Where:** Hall of the Forty, in the barrow, levels 12 to 14.
- **Why:** The restless dead (ZONE-DESCRIPTION.md, Enemies); the gilded ones are the deeper rooms' guard (src/game/data/spawns.ts). Weak: the archer is out of frame.

## Rare: Kaban-Ata, Father of the Marsh

<a href="rare-kaban-ata-p.jpg"><img src="rare-kaban-ata-p.jpg" height="180" alt="Rare: Kaban-Ata, Father of the Marsh, portrait 402x874"></a> <a href="rare-kaban-ata-l.jpg"><img src="rare-kaban-ata-l.jpg" height="180" alt="Rare: Kaban-Ata, Father of the Marsh, landscape 874x402"></a> <a href="rare-kaban-ata-d.jpg"><img src="rare-kaban-ata-d.jpg" height="180" alt="Rare: Kaban-Ata, Father of the Marsh, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Kaban-Ata, a huge moss-backed boar, lowering his tusks at the rider in Poplar Shallows.
- **Where:** Poplar Shallows (-128, 182).
- **Why:** The boar family's rare (poplar_kaban in src/game/data/spawns.ts). Weak: the boar is half hidden in the grass.

## Rare: The Rider Without a Face

<a href="rare-faceless-p.jpg"><img src="rare-faceless-p.jpg" height="180" alt="Rare: The Rider Without a Face, portrait 402x874"></a> <a href="rare-faceless-l.jpg"><img src="rare-faceless-l.jpg" height="180" alt="Rare: The Rider Without a Face, landscape 874x402"></a> <a href="rare-faceless-d.jpg"><img src="rare-faceless-d.jpg" height="180" alt="Rare: The Rider Without a Face, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Rider Without a Face, a void-dark ghost on a pale horse, charging on the ridge at night.
- **Where:** Ridge of Riders (-214, -86), at night, after the Host's quest.
- **Why:** The ghost riders' rare (ridge_faceless in src/game/data/spawns.ts).

## Elite: Karabas, Bek of the Stolen Herds

<a href="elite-karabas-p.jpg"><img src="elite-karabas-p.jpg" height="180" alt="Elite: Karabas, Bek of the Stolen Herds, portrait 402x874"></a> <a href="elite-karabas-l.jpg"><img src="elite-karabas-l.jpg" height="180" alt="Elite: Karabas, Bek of the Stolen Herds, landscape 874x402"></a> <a href="elite-karabas-d.jpg"><img src="elite-karabas-d.jpg" height="180" alt="Elite: Karabas, Bek of the Stolen Herds, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Karabas in his wolfskin, the raiders' bek, on foot at the red camp by night.
- **Where:** The red camp (180, -12), chapter 7 "Riders in Red".
- **Why:** The raiders' elite, met in chapter 7 (mares_karabas in src/game/data/spawns.ts).

## Elite: Ak Bars, the White Leopard

<a href="elite-ak-bars-p.jpg"><img src="elite-ak-bars-p.jpg" height="180" alt="Elite: Ak Bars, the White Leopard, portrait 402x874"></a> <a href="elite-ak-bars-l.jpg"><img src="elite-ak-bars-l.jpg" height="180" alt="Elite: Ak Bars, the White Leopard, landscape 874x402"></a> <a href="elite-ak-bars-d.jpg"><img src="elite-ak-bars-d.jpg" height="180" alt="Elite: Ak Bars, the White Leopard, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Ak Bars, the white snow leopard, on Lotus Ledge among the rocks, his name and bar across the top, the rider in the foreground.
- **Where:** Lotus Ledge (-212, -150), high in the west crags; the side quest "The White Leopard".
- **Why:** The leopards' elite (ledge_ak_bars in src/game/data/spawns.ts; sq_ak_bars). Weak: the leopard is small behind the rider, pale against pale rock.

## Elite: the Captain of the Watchers

<a href="elite-captain-p.jpg"><img src="elite-captain-p.jpg" height="180" alt="Elite: the Captain of the Watchers, portrait 402x874"></a> <a href="elite-captain-l.jpg"><img src="elite-captain-l.jpg" height="180" alt="Elite: the Captain of the Watchers, landscape 874x402"></a> <a href="elite-captain-d.jpg"><img src="elite-captain-d.jpg" height="180" alt="Elite: the Captain of the Watchers, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Captain of the Watchers, an ember-veined stone giant of a man, striding out of the Circle at dusk.
- **Where:** Circle of the Watchers (190, 138), at the main quest "When the Stones Wake".
- **Why:** The stone warriors' elite, woken by the story (ring_captain in src/game/data/spawns.ts).

## Elite: Kara Bek, Standard-Bearer of the Host

<a href="elite-kara-bek-p.jpg"><img src="elite-kara-bek-p.jpg" height="180" alt="Elite: Kara Bek, Standard-Bearer of the Host, portrait 402x874"></a> <a href="elite-kara-bek-l.jpg"><img src="elite-kara-bek-l.jpg" height="180" alt="Elite: Kara Bek, Standard-Bearer of the Host, landscape 874x402"></a> <a href="elite-kara-bek-d.jpg"><img src="elite-kara-bek-d.jpg" height="180" alt="Elite: Kara Bek, Standard-Bearer of the Host, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Kara Bek, a black-armoured ghost with the Host's standard, riding down on the rider at night.
- **Where:** Ridge of Riders (-150, -62), at the main quest "The Host on the Ridge".
- **Why:** The ghost riders' elite (ridge_bek in src/game/data/spawns.ts).

## Boss: the Storm Walker

<a href="boss-storm-walker-p.jpg"><img src="boss-storm-walker-p.jpg" height="180" alt="Boss: the Storm Walker, portrait 402x874"></a> <a href="boss-storm-walker-l.jpg"><img src="boss-storm-walker-l.jpg" height="180" alt="Boss: the Storm Walker, landscape 874x402"></a> <a href="boss-storm-walker-d.jpg"><img src="boss-storm-walker-d.jpg" height="180" alt="Boss: the Storm Walker, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Storm Walker, a giant of rain and cloud some forty metres high with lightning in his veins, striding across Tengri's Table past the herd; the rider on horseback small below; the boss bar with his title "Who Walks Inside the Weather".
- **Where:** Tengri's Table (190, -184), the main quest "Tengri's Table", level 12.
- **Why:** A giant walks inside some storms, fought only from the saddle (ZONE-DESCRIPTION.md; the giant brain in src/game/ai/bosses.ts).

## Boss: the Guardian of the Vault

<a href="boss-guardian-p.jpg"><img src="boss-guardian-p.jpg" height="180" alt="Boss: the Guardian of the Vault, portrait 402x874"></a> <a href="boss-guardian-l.jpg"><img src="boss-guardian-l.jpg" height="180" alt="Boss: the Guardian of the Vault, landscape 874x402"></a> <a href="boss-guardian-d.jpg"><img src="boss-guardian-d.jpg" height="180" alt="Boss: the Guardian of the Vault, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** The Guardian of the Vault, a gilded armoured giant, before the gold door; the boss bar reads "Keeper of the Golden Key".
- **Where:** Vault of the Guardian (168, 64), the barrow's last room before the gold door, level 13.
- **Why:** The mini dungeon's boss (b_guardian in src/game/data/spawns.ts; the guardian brain in src/game/ai/bosses.ts).

## Final boss: Altyn Khan in his chamber

<a href="boss-altyn-khan-p.jpg"><img src="boss-altyn-khan-p.jpg" height="180" alt="Final boss: Altyn Khan in his chamber, portrait 402x874"></a> <a href="boss-altyn-khan-l.jpg"><img src="boss-altyn-khan-l.jpg" height="180" alt="Final boss: Altyn Khan in his chamber, landscape 874x402"></a> <a href="boss-altyn-khan-d.jpg"><img src="boss-altyn-khan-d.jpg" height="180" alt="Final boss: Altyn Khan in his chamber, desktop 1440x900"></a>

(portrait 402x874; landscape 874x402; desktop 1440x900)

- **What:** Altyn Khan, the Sleeper in Gold, risen in the Chamber of the Sleeper under the gold disc; the boss bar with three phase pips.
- **Where:** Chamber of the Sleeper (168, 88), the main quest "The Sleeper in Gold", level 15.
- **Why:** The final boss sleeps in gold under the greatest burial mound; the fight bursts out of the tomb onto the steppe and ends at a gallop (ZONE-DESCRIPTION.md, Main quest; the khan brain in src/game/ai/bosses.ts).
