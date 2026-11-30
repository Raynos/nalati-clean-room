# Combat

Weapons, skills, the eagle, every enemy family, rares, elites and the three bosses. Staged: the rider cannot die and the camera is held.

Re-shoot: `node tools/media/shoot.mjs combat/` (see `../README.md`). Captions live in `tools/media/shots.js`; regenerate this file with `node tools/media/readme.mjs`.

## Contents

- [The sabre: a three-cut string](#the-sabre-a-three-cut-string)
- [Skill: Steppe Whirlwind](#skill-steppe-whirlwind)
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

![The sabre: a three-cut string](sabre-string.jpg)

(landscape 874x402)

- **What:** The rider mid-string with the iron kylysh among two Steppe Wolves, a white slash arc, hit sparks and damage numbers.
- **Where:** Wolf Meadows (-130, 70). Staged: wolves spawned, the rider cannot be hurt, the camera held.
- **Why:** Every swing has weight: a three-step string with hit-stop on contact (SWINGS in src/actors/player.ts; hitStop in src/play/game.ts).

## Skill: Steppe Whirlwind

![Skill: Steppe Whirlwind](steppe-whirlwind.jpg)

(landscape 874x402)

- **What:** Steppe Whirlwind: the rider spinning with the sabre out, a ring of cuts round him, three wolves thrown back.
- **Where:** Wolf Meadows. Skill slot 1 with a sabre, from level 2.
- **Why:** Two skills per weapon class beside the attack button (src/game/data/skills.ts; the moves in src/play/skills.ts).

## The spear becomes a lance at the gallop

![The spear becomes a lance at the gallop](lance-at-the-gallop.jpg)

(landscape 874x402)

- **What:** The Courier's Naiza levelled from the saddle at full gallop into raiders at the mouth of Snow Lotus Valley.
- **Where:** Below Snow Lotus Valley (-20, -62), where the courier ride's raiders wait. Staged: raiders spawned.
- **Why:** A spear that becomes a lance at the gallop (ZONE-DESCRIPTION.md, Weapons): mounted hits scale with speed (HitInfo.gallop in src/play/encounter-types.ts). Weak: the horse has not reached the gallop or the thieves yet.

## Skill: Impale

![Skill: Impale](impale.jpg)

(landscape 874x402)

- **What:** Impale: the spear driven through a charging Reed Boar in Heron Marsh.
- **Where:** Heron Marsh (128, 214). Skill slot 1 with a spear, from level 5.
- **Why:** The spear's first skill (sk_impale in src/game/data/skills.ts).

## Skill: Mound-Breaker with the axe

![Skill: Mound-Breaker with the axe](mound-breaker.jpg)

(landscape 874x402)

- **What:** Mound-Breaker: an overhead axe blow splitting stone off a Balbal Warrior at dusk, chips flying.
- **Where:** The Field of Kings (126, 50) at dusk. Bronze Aybalta equipped; skill slot 1 with an axe.
- **Why:** Axes break stone (sk_cleave); the balbals wake at dusk (field_stones in src/game/data/spawns.ts).

## The bow: a shot in first person

![The bow: a shot in first person](bow-shot.jpg)

(landscape 874x402)

- **What:** First person a heartbeat after the loose: the arrow in flight toward a Horse Thief on the Kings Road, the bow arm out, the crosshair on him.
- **Where:** The Kings Road (142, 4).
- **Why:** With a ranged weapon in hand the game goes first person (README.md, Camera); arrows are real projectiles (Encounters.fire in src/play/encounters.ts). Weak: the thief is at the left edge, not under the crosshair.

## Horse archery at the gallop

![Horse archery at the gallop](horse-archer.jpg)

(landscape 874x402)

- **What:** First person from the saddle at a gallop, the bow at full draw on a mounted raider ahead, the horse's ears and mane below and the speed blur at the edges.
- **Where:** The Wolf Road (-40, -2), riding west.
- **Why:** Every weapon works from the saddle: turn and shoot like the old horse archers (ZONE-DESCRIPTION.md, Weapons). Weak: the raider ahead is small and far.

## Skill: Parthian Fan

![Skill: Parthian Fan](parthian-fan.jpg)

(landscape 874x402)

- **What:** Parthian Fan: a fan of arrows loosed at once at three Horse Thieves.
- **Where:** The Kings Road (142, 4). Skill slot 1 with the bow, from level 3.
- **Why:** The bow's first skill (sk_volley in src/game/data/skills.ts).

## Javelins

![Javelins](javelin-throw.jpg)

(landscape 874x402)

- **What:** First person mid-throw with Iron-Tipped Javelins: the arm forward, the javelin leaving the hand toward a Reed Boar in the shallows.
- **Where:** Poplar Shallows (-150, 210). Iron-Tipped Javelins equipped.
- **Why:** Throwing javelins, a committed overhand throw (the javelin branch of Player.ranged in src/actors/player.ts).

## Wolves

![Wolves](wolf-pack.jpg)

(landscape 874x402)

- **What:** A Grey Hunter, a Steppe Wolf and a Yearling Wolf circling the rider in the tall grass, plates up.
- **Where:** Wolf Meadows (-140, 96), levels 1 to 4.
- **Why:** Wolf packs (ZONE-DESCRIPTION.md, Enemies); they circle and dart in rather than queue (the wolf brain in src/game/ai/beasts.ts).

## Boars

![Boars](reed-boar.jpg)

(landscape 874x402)

- **What:** A Reed Boar and an Old Tusker charging across the gravel of Poplar Shallows.
- **Where:** Poplar Shallows (-140, 196), levels 3 to 5, by day.
- **Why:** The river flats' danger: boars charge in a line (the boar brain in src/game/ai/beasts.ts).

## Raiders on horseback

![Raiders on horseback](mounted-raiders.jpg)

(landscape 874x402)

- **What:** Two Barymta Raiders on horseback wheeling round the mounted rider on the Wolf Road.
- **Where:** The Wolf Road (-150, 4), levels 4 to 7, by day.
- **Why:** Enemies worthy of mounted combat (ZONE-DESCRIPTION.md, Features); raider riders are drawn on horses (Actor.mounted in src/game/ai/types.ts; src/game/ai/riders.ts).

## Leopards on the crags

![Leopards on the crags](crag-leopards.jpg)

(landscape 874x402)

- **What:** A Crag Leopard and a Snow Leopard stalking low across the crag shelf toward the rider.
- **Where:** Leopard Crags (-121, -191), levels 6 to 8.
- **Why:** Leopards on the crags (ZONE-DESCRIPTION.md, Enemies; src/game/ai/beasts.ts). Weak: only the Crag Leopard is in frame.

## Stone warriors at dusk

![Stone warriors at dusk](stone-warriors.jpg)

(landscape 874x402)

- **What:** Balbal Warriors and a Balbal Spearman, carved stone men with clubs and a spear, advancing at dusk under a violet sky.
- **Where:** The Field of Kings (132, 58), levels 7 to 9, dusk and night only.
- **Why:** At dusk the stone warriors wake (ZONE-DESCRIPTION.md); by day they stand as balbals (src/game/data/spawns.ts phases). Weak: only one warrior is clear in the dusk.

## Ghost riders at night

![Ghost riders at night](ghost-riders.jpg)

(landscape 874x402)

- **What:** A Rider of the Host and a Lancer of the Host, pale ghosts on pale horses, riding at the rider on the dark ridge.
- **Where:** Ridge of Riders (-150, -62), levels 9 to 11, night only.
- **Why:** At night ghost riders ride the ridges (ZONE-DESCRIPTION.md); they fight mounted, lancers with a couched spear (src/game/ai/riders.ts).

## Wights in the barrow

![Wights in the barrow](barrow-wights.jpg)

(landscape 874x402)

- **What:** A Barrow Wight and a Gilded Wight closing in the Hall of the Forty, a Wight Archer drawing behind them.
- **Where:** Hall of the Forty, in the barrow, levels 12 to 14.
- **Why:** The restless dead (ZONE-DESCRIPTION.md, Enemies); the gilded ones are the deeper rooms' guard (src/game/data/spawns.ts). Weak: the archer is out of frame.

## Rare: Kaban-Ata, Father of the Marsh

![Rare: Kaban-Ata, Father of the Marsh](rare-kaban-ata.jpg)

(landscape 874x402)

- **What:** Kaban-Ata, a huge moss-backed boar, lowering his tusks at the rider in Poplar Shallows.
- **Where:** Poplar Shallows (-128, 182).
- **Why:** The boar family's rare (poplar_kaban in src/game/data/spawns.ts). Weak: the boar is half hidden in the grass.

## Rare: The Rider Without a Face

![Rare: The Rider Without a Face](rare-faceless.jpg)

(landscape 874x402)

- **What:** The Rider Without a Face, a void-dark ghost on a pale horse, charging on the ridge at night.
- **Where:** Ridge of Riders (-214, -86), at night, after the Host's quest.
- **Why:** The ghost riders' rare (ridge_faceless in src/game/data/spawns.ts). Weak: the rare is cut by the right edge.

## Elite: Karabas, Bek of the Stolen Herds

![Elite: Karabas, Bek of the Stolen Herds](elite-karabas.jpg)

(landscape 874x402)

- **What:** Karabas in his wolfskin, the raiders' bek, with an outrider at the west gate.
- **Where:** The Wolf Road gate (-244, 0), by day.
- **Why:** The raiders' elite (karabas_camp in src/game/data/spawns.ts).

## Elite: Ak Bars, the White Leopard

![Elite: Ak Bars, the White Leopard](elite-ak-bars.jpg)

(landscape 874x402)

- **What:** Ak Bars, the white snow leopard, crouched to spring on Lotus Ledge.
- **Where:** Lotus Ledge (-212, -150), high in the west crags; the side quest "The White Leopard".
- **Why:** The leopards' elite (ledge_ak_bars in src/game/data/spawns.ts; sq_ak_bars).

## Elite: the Captain of the Watchers

![Elite: the Captain of the Watchers](elite-captain.jpg)

(landscape 874x402)

- **What:** The Captain of the Watchers, an ember-veined stone giant of a man, striding out of the Circle at dusk.
- **Where:** Circle of the Watchers (190, 138), at the main quest "When the Stones Wake".
- **Why:** The stone warriors' elite, woken by the story (ring_captain in src/game/data/spawns.ts).

## Elite: Kara Bek, Standard-Bearer of the Host

![Elite: Kara Bek, Standard-Bearer of the Host](elite-kara-bek.jpg)

(landscape 874x402)

- **What:** Kara Bek, a black-armoured ghost with the Host's standard, riding down on the rider at night.
- **Where:** Ridge of Riders (-150, -62), at the main quest "The Host on the Ridge".
- **Why:** The ghost riders' elite (ridge_bek in src/game/data/spawns.ts).

## Boss: the Storm Walker

![Boss: the Storm Walker](boss-storm-walker.jpg)

(landscape 874x402)

- **What:** The Storm Walker, a giant of rain and cloud some forty metres high with lightning in his veins, striding across Tengri's Table past the herd; the rider on horseback small below; the boss bar with his title "Who Walks Inside the Weather".
- **Where:** Tengri's Table (190, -184), the main quest "Tengri's Table", level 12.
- **Why:** A giant walks inside some storms, fought only from the saddle (ZONE-DESCRIPTION.md; the giant brain in src/game/ai/bosses.ts).

## Boss: the Guardian of the Vault

![Boss: the Guardian of the Vault](boss-guardian.jpg)

(landscape 874x402)

- **What:** The Guardian of the Vault, a gilded armoured giant, before the gold door; the boss bar reads "Keeper of the Golden Key".
- **Where:** Vault of the Guardian (168, 64), the barrow's last room before the gold door, level 13.
- **Why:** The mini dungeon's boss (b_guardian in src/game/data/spawns.ts; the guardian brain in src/game/ai/bosses.ts).

## Final boss: Altyn Khan in his chamber

![Final boss: Altyn Khan in his chamber](boss-altyn-khan.jpg)

(landscape 874x402)

- **What:** Altyn Khan, the Sleeper in Gold, risen in the Chamber of the Sleeper under the gold disc; the boss bar with three phase pips.
- **Where:** Chamber of the Sleeper (168, 88), the main quest "The Sleeper in Gold", level 15.
- **Why:** The final boss sleeps in gold under the greatest burial mound; the fight bursts out of the tomb onto the steppe and ends at a gallop (ZONE-DESCRIPTION.md, Main quest; the khan brain in src/game/ai/bosses.ts).
