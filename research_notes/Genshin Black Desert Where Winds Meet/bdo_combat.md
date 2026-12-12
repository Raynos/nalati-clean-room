# Black Desert Online and Black Desert Mobile: how the action combat is built

Research date: 12 December 2026. Scope: combat only (inputs, chaining,
protection, crowd control, packs and bosses, hit feel, class feel, mounted
combat, touch and pad adaptation, criticism), plus what transfers to a small
solo action RPG on desktop and phone.

Labels used on every finding:
- PRIMARY = published by Pearl Abyss (official Adventurer's Guide wiki for
  PC/NA-EU, console wiki, Korean Black Desert Mobile wiki, official store
  text, official patch notes as reported verbatim).
- SECONDARY = press, community guides, player reports.
- INFERENCE = my own reasoning; never a fact.

Method note for the report writer (important): the session-wide web search
budget ran out after the first query of this task. Everything below comes
from direct fetches of known pages (official wikis on three platforms, Black
Desert Foundry guides, Inven Global patch coverage, Pocket Gamer, Wikipedia).
Most press reviews (GameSpot, IGN, PC Gamer, RPS, Push Square, TouchArcade),
Garmoth, Namu Wiki, Reddit and Massively OP refused fetches (403 or blocked).
So: developer interviews on combat feel, animation-cancel frame data, hit-stop
values and long-form critic quotes are thin or missing; each such hole is
listed under Gaps. Section 1 of `game_feel.md` (hit-stop formulas, shake
trauma model, God of War tokens and magnetism, buffer windows, roll i-frames)
is not repeated here; this file only adds what Black Desert does differently.

Context numbers on the game itself (all from Wikipedia unless noted):
- PC release Korea 14 July 2015 (open beta 17 Dec 2014 per Korean Wikipedia),
  NA/EU 3 March 2016; Xbox One 4 March 2019; PS4 22 August 2019; native
  PS5 / Xbox Series 26 June 2025 — SECONDARY
  [Wikipedia](https://en.wikipedia.org/wiki/Black_Desert_Online);
  [ko.wikipedia](https://ko.wikipedia.org/wiki/검은사막)
- Metacritic PC 73, Xbox One 75, PS4 61; GameSpot 7/10, IGN 7.0/10;
  40 million players and USD 1.7 billion gross by September 2020 — SECONDARY
  [Wikipedia](https://en.wikipedia.org/wiki/Black_Desert_Online)
- Steam (English): 72 % positive of 36,155 reviews overall; 81 % of 294 in
  the last 30 days (fetched 12 Dec 2026) — PRIMARY store data
  [Steam](https://store.steampowered.com/app/582660/Black_Desert/)
- Official store pitch: "Non-Target & Fast-Paced Combat ... The need for
  quick reactions and precise control will keep you enthralled" — PRIMARY
  [Steam](https://store.steampowered.com/app/582660/Black_Desert/)
- 32 classes are listed on the official class page in December 2026 (the
  newest is "Agent") — PRIMARY
  [Class list](https://www.naeu.playblackdesert.com/en-US/GameInfo/Class/Main)
- Black Desert Mobile: Korea 28 Feb 2018, Taiwan 29 Aug 2018, Japan Q1 2019,
  global December 2019; over 5 million Korean pre-registrations — SECONDARY
  [ko.wikipedia BDM](https://ko.wikipedia.org/wiki/검은사막_모바일);
  [Wikipedia](https://en.wikipedia.org/wiki/Black_Desert_Online)
- Crimson Desert (same studio, single-player, BlackSpace Engine, upgraded
  from the Black Desert engine) released 19 March 2026; Metacritic 77;
  2 million sold in 24 hours, over 6 million in under three months —
  SECONDARY [Wikipedia](https://en.wikipedia.org/wiki/Crimson_Desert)

---

## 1. How skills are triggered and chained (commands, combos, cancels, cooldowns, resources, quick slots, tutorials)

### Takeaway
Black Desert has no required numbered bar: almost every skill is a
"command", a movement key or modifier (W/S/A/D, Shift, Space, Q, E, F) held
together with LMB/RMB, so a combo is a sequence of hand positions while you
keep moving. Commands are officially rewarded over quick slots (some skills
"activate faster by command" and cost slightly less resource), chained skills
are shown live in an on-screen "Action Combo Guide", and quick slots exist
mainly for long-cooldown skills and for skills that are deliberately locked
out of the command map. A class carries dozens of skills but the guides'
minimum hotbar is only 8-11 slots, with damage skills on roughly 5-25 s
cooldowns and a per-class resource (stamina, MP or WP) as the real limiter.

### Cited Findings
Inputs (PC)
- Default combat keys: LMB main attack, RMB secondary attack; Shift sprints
  "and in combat stance may trigger a class-specific special action"; Q
  "may trigger a class-specific special action or skill" in combat stance;
  E and F do nothing out of combat and are skills for most classes; Tab
  draws/stows the weapon (switches default and combat stance); C draws the
  awakening weapon and changes stance; Space jumps; Z absorbs Black Spirit's
  Rage; V is Emergency Escape — PRIMARY
  [Game Controls, wikiNo 303](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=303)
- "Active skills are used via hotkeys or commands. Some can't go in a quick
  slot and must be used by command." — PRIMARY
  [Skills, wikiNo 50](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=50)
- Commands are "the more dynamic option": "some skills activate faster by
  command, and using commands instead of quick slots slightly reduces
  resource consumption (WP, MP, SP)"; no numbers published — PRIMARY
  [Skills, wikiNo 50](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=50)
- "Commands let you chain skills into combos. Combo-capable skills appear in
  the Action Combo Guide beside your character", toggled in Edit UI — PRIMARY
  [Skills, wikiNo 50](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=50)
- Awakening/succession Rabam skills are bound to Shift+X (Lv 56) and Shift+Z
  (Lv 57); the Lv 58 Rabam is quick-slot only — SECONDARY
  [BDF Warrior guide](https://www.blackdesertfoundry.com/warrior-class-guide);
  [BDF Guardian guide](https://www.blackdesertfoundry.com/guardian-class-guide/)
- Skills can be "locked" from the skill window (K) so their command no
  longer fires; guides lock 6-8 skills per spec (e.g. Warrior awakening locks
  Evasion, Absolute: Kick, Shield Push, Shield Strike, Charging Slash, Flow:
  Knee Kick, optionally Pulverize) to stop accidental triggers inside
  combos. Example hazard: "after Shield Tide, pressing LMB can accidentally
  trigger a Rabam" — SECONDARY
  [BDF Warrior guide](https://www.blackdesertfoundry.com/warrior-class-guide)

How many skills are used
- Warrior "minimum recommended" hotbar: 11 slots for awakening, 8 for
  succession; Guardian minimum hotbar: 5 awakening skills, 2 succession —
  the rest are played by command — SECONDARY
  [BDF Warrior](https://www.blackdesertfoundry.com/warrior-class-guide);
  [BDF Guardian](https://www.blackdesertfoundry.com/guardian-class-guide/)
- A full build spends about 1,005 skill points (Warrior awakening; 1,002
  succession; same totals for Guardian). Monsters and dummies give at most
  3,000 skill points — SECONDARY / PRIMARY
  [BDF Guardian](https://www.blackdesertfoundry.com/guardian-class-guide/);
  [Skills, wikiNo 50](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=50)
- Total skill count per class: NOT PUBLISHED in any page I could reach
  (BDO Codex's skill table did not load).

Skill families named in guides (definitions inferred from names, see Gaps)
- "Core" skills: one chosen skill gets an extra property. Warrior options:
  Solar Flare (super armor during skill), Frenzied Strikes / Merciless /
  Balance Strike (forward guard during skill), Grave Digging (bound on smash
  hits), Pulverize (knockdown on last hits). Guardian options: Glorious
  Advance and Scornful Slash (forward guard), Searing Fang and God
  Incinerator (bound), Cleansing Flame (floating), Dragon's Maw (knockdown);
  most pick Cleansing Flame for PvP, Glorious Advance for PvE — SECONDARY
  [BDF Warrior](https://www.blackdesertfoundry.com/warrior-class-guide);
  [BDF Guardian](https://www.blackdesertfoundry.com/guardian-class-guide/)
- "Flow:" skills (e.g. Flow: Overwhelm, Flow: Armor Break, Flow: Reckless
  Blow) and "Chain:" skills (Chain: Heaven's Cleave) appear in the Warrior
  kit; their add-on buffs last 5-7 s — SECONDARY
  [BDF Warrior](https://www.blackdesertfoundry.com/warrior-class-guide)

Cooldowns and using a skill on cooldown
- Add-on tiers are defined by cooldown: Tier 1 "5 seconds or less"; Tier 2
  "over 5 but under 13 seconds, or 13+ seconds if the skill can be used
  during cooldown"; Tier 3 "13 seconds or more". This confirms officially
  that some skills can be cast while on cooldown — PRIMARY
  [Skill Add-ons, wikiNo 187](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=187)
- Player-reported cooldowns: Warrior primary damage skills 8-10 s; Mystic
  Crouching Wolf 5 s; Ranger awakening Wailing Wind/Tempest 18 s, Nature's
  Tremble 21 s, Regeneration 25 s (2018) — SECONDARY
  [Inven Global, 4-week patch](https://www.invenglobal.com/articles/5139/kr-players-reactions-after-the-4-week-balance-patch-everyone-is-still-confused);
  [Inven Global, May 2018](https://www.invenglobal.com/blackdesertonline/articles/5189/kr-reactions-to-defense-and-cc-effect-changes-players-unhappy)
- Up to 6 skill add-ons (unlocked at levels 50, 52, 54, 56, 58, 60), each
  adds two on-hit effects such as "Extra AP vs monsters +20 for 7 sec" —
  PRIMARY [wikiNo 187](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=187);
  [PvE Basics, wikiNo 261](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=261)

Resources
- Warrior spends WP, "replenished by landing normal attacks or by blocking
  enemy attacks" — PRIMARY
  [Warrior, wikiNo 188](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=188)
- Stamina gates movement skills: Kunoichi Ghost Step 200 stamina; a Valkyrie
  with 1,980 stamina is drained by three Promptness uses; Musa Counter
  Assassination 150 stamina per hit; players grinding at 232-247 AP reported
  "stamina problems" after a 2018 patch — SECONDARY
  [Inven Global](https://www.invenglobal.com/articles/5139/kr-players-reactions-after-the-4-week-balance-patch-everyone-is-still-confused);
  [Inven Global](https://www.invenglobal.com/blackdesertonline/articles/5189/kr-reactions-to-defense-and-cc-effect-changes-players-unhappy)
- Some add-ons restore resource per hit (Guardian Boulder Crush: 20
  MP/WP/SP per hit) — SECONDARY
  [BDF Guardian](https://www.blackdesertfoundry.com/guardian-class-guide/)
- Black Spirit's Rage (from Lv 35): a gauge to 100 % (200 % with gear);
  rage skills get stronger at 10/25/50/100/200 %; at 100 % Z grants a class
  buff or attack/cast speed; rage skills also "injure" (cap HP recovery) by
  10-100 % of damage — PRIMARY
  [Black Spirit's Rage, wikiNo 52](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=52)
- Attack, cast and move speed cap at 150 %; debuffs can cut them by up to
  50 % — PRIMARY
  [wikiNo 256](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=256)

Quick slots and cooldown display
- Hotbar slots are labelled QS#, and separate "CD#" cooldown slots show
  timers for skills you play by command; enabled under Quality of Life /
  skill window "Skill Cooldown Slot" — SECONDARY
  [BDF UI guide](https://www.blackdesertfoundry.com/ui-and-controls-guide/);
  PRIMARY mention [wikiNo 50](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=50)
- Skill presets: PC load cooldown 1 minute (Old Moon book, anywhere);
  console wiki (2019) lists 10 minutes at an instructor and 1 hour with the
  book — PRIMARY
  [wikiNo 50](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=50);
  [Console Skill](https://blackdesert.pearlabyss.com/Console/en-US/Game/Wiki?_masterWikiNo=306)

### Inferences
- The design idea: the move set is a map from (movement state, modifier,
  button) to a skill, so skill use happens while steering, and the next
  skill is chosen by where your hands already are. Rewarding commands over
  slots (faster start, lower cost) is how the designers keep players on the
  map instead of a bar.
- Locking skills shows the cost of this map: with ~20+ commands per class,
  collisions are frequent. A small game should have far fewer commands and
  no overlaps, so no lock feature is needed.
- "Usable during cooldown" (with some penalty, see Gaps) removes the dead
  moment where a key press does nothing, the main cause of one-button play.
- Transfer (desktop): per weapon, 1 basic chain (LMB) + 4 commands:
  RMB, Shift+LMB, S+RMB (or Shift+RMB), Q/E. Total 4 skills x 3 weapons =
  12, all reachable without leaving WASD. Bot check: every skill has a
  unique (state, key) pair; zero collisions in the input table.
- Transfer (cooldowns): copy BDO's spread, not the target game's 7-30 s.
  Per weapon: 2 skills at 3-5 s (Tier-1 style fillers), 1 at 8-12 s, 1 at
  18-25 s. Bot checks over a scripted 3-minute fight vs 3 packs: skill uses
  per minute >= 12; basic attacks <= 60 % of all attack inputs (target game
  measured 1,542 basics vs 17 skills, about 99 %).
- Transfer (resource): a single stamina-like bar that refills on basic hits
  (Warrior WP model) so the basic attack feeds skills instead of replacing
  them. Bot check: 5 consecutive basic hits refill enough for 1 filler skill.
- Transfer (teaching): a 3-line on-screen combo hint that shows only the
  next valid follow-ups of the move in progress (Action Combo Guide model);
  hideable. Bot check: the hint updates within 1 frame of a skill starting.

### Gaps
- Exact definitions and introduction dates of Core skills, Flow skills,
  Prime/Absolute skills, and the penalty for casting on cooldown (commonly
  reported in the community as higher resource cost and lower damage) were
  not verified; Garmoth and the patch-notes archive were unreachable.
- Animation cancelling: I found no reachable source with cancel windows or
  frame data. The community widely discusses canceling recovery frames with
  a block (Q) or dodge (Shift/Space+direction); treat as unverified.
- Number of skills per class and typical PvE rotation length: not found.
- The "Action Combo Guide" and the in-game combo tutorial videos are
  described only in one sentence on the official wiki.

---

## 2. Protection and control (i-frames, super armor, front guard, grabs, CC types and limits)

### Takeaway
Every BDO skill carries a visible protection tag (Invincible, Super Armor,
Forward Guard, or none) and many carry a CC tag; reading the opponent's tag
is the core of the fight. Super armor still takes damage (with 10-25 %
reduction), forward guard blocks a 180-degree front arc until a guard gauge
breaks, invincibility blocks everything, and grabs beat super armor and
front guard. CC durations are short and capped by a "CC count" that grants
5 s of immunity after 2 points. Against monsters, dodges give a generous 1 s
of invincibility, and monster CC on the player is capped at 2 in a row.

### Cited Findings
Definitions (official)
- Invincibility: "Target takes no damage, effects, buffs, or heals from
  enemies or allies." Super Armor: takes damage but no CC; "grabs and
  debuffs still apply". Forward Guard: blocks all damage and effects from
  the front, grabs still apply, vulnerable from behind, has a breakable
  Guard Gauge (size not published). S-block: some classes get Forward Guard
  while walking backward. Class guard skill on Q — PRIMARY
  [wikiNo 256](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=256);
  [wikiNo 50](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=50)
- Forward Guard arc is 180 degrees; block meter drains per hit and must
  regenerate after reaching zero — SECONDARY
  [BDF CC guide](https://www.blackdesertfoundry.com/cc-and-combos/)
- Super armor damage reduction: default 10 %; class values 15 %, 20 % or
  25 % (Striker and Mystic 25 %; Shai, Scholar, Seraph 20 %; Warrior 15 %
  succession / 20 % awakening; Valkyrie 20 % succession / 15 % awakening) —
  PRIMARY
  [wikiNo 225](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=225)
- Icons above characters show active protection; settings include "Display
  defense icons" and "Show CC text" — PRIMARY
  [wikiNo 225](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=225);
  [Game Settings, wikiNo 14](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=14)
- Emergency Escape (V): 5 s invulnerability, 5-minute cooldown, not usable
  while knocked down — PRIMARY
  [wikiNo 303](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=303);
  [wikiNo 256](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=256)

PvE dodge invincibility (the number that matters most for a solo game)
- Warrior Evasion, Prime: Evasion and Head Chase, and Guardian Evasion,
  Foretold Encounter, Sturdy Step, Fierce Disdain "give 1 second of
  invincibility against monsters only, even when spammed" — SECONDARY
  [BDF Warrior](https://www.blackdesertfoundry.com/warrior-class-guide);
  [BDF Guardian](https://www.blackdesertfoundry.com/guardian-class-guide/)

CC types, durations and counts
- Official CC list and counts: Stun 1, Stiffness 0.7 ("shorter than a
  stun"), Freezing 1 (reduced damage taken, knocks down at end), Knockdown
  1, Bound 1 (falls in place, shorter than knockdown), Grab 1 (held for the
  grabber's whole motion, then the skill's second CC), Knockback 0.7,
  Floating 1; Air Smash and Down Smash count 0. "At a CC count of 2 or
  more, the target is immune to CC for 5 seconds." — PRIMARY
  [wikiNo 256](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=256)
- Community durations (official page gives none):

| CC          | Duration | Count | Note                          |
|-------------|----------|-------|-------------------------------|
| Stiffness   | 1.5 s    | 0.7   | standing, cannot act          |
| Stun        | 3 s      | 1     | standing, cannot act          |
| Knockdown   | 4 s      | 1     | on back, then rolls up        |
| Bound       | 2 s      | 1     | instant fall, no roll         |
| Floating    | 3 s      | 1     | launched, ends as bound       |
| Knockback   | 2 s      | 0.7   | pushed, stiffness at end      |
| Down Smash  | 2 s      | 0     | re-binds a downed target      |

  Source — SECONDARY
  [BDF CC guide, updated 14 Dec 2023](https://www.blackdesertfoundry.com/cc-and-combos/)
- Count resets after 5 s without CC; blocked CC does not count; stiffness,
  stun and knockback only land on a standing target; the same CC twice in a
  row fails; Down Smash has a 30 % base chance; Air Smash 100 % on a
  floating target. Example chains: Stiffness > Bound > Grab > Down Smash;
  Knockback > Stiffness > Floating > Air Smash — SECONDARY
  [BDF CC guide](https://www.blackdesertfoundry.com/cc-and-combos/)
- Resistances: base debuff resistance 20 %; PvP max 80 %; resisted effects
  still deal damage. BDF (2023) says resistances now apply only in PvE —
  PRIMARY [wikiNo 256](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=256);
  SECONDARY [BDF](https://www.blackdesertfoundry.com/cc-and-combos/)

Damage modifiers that reward positioning and CC
- Critical 200 %; Back Attack 150 % (120 % PvP); Down Attack 150 % (120 %
  PvP); Air Attack 200 % (170 % PvP); Speed Attack 150 % and Counter Attack
  200 % PvE only — PRIMARY
  [wikiNo 50](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=50)

The 2018 protection rework (design rationale on record)
- May 2018 KR patch: each class keeps 3-4 awakening skills with defense
  effects; charging skills keep SA/FG only while charging; stance swaps grant
  Forward Guard to everyone; monster CC (Knockdown, Bound, Floating,
  Knockback, Stun) applies "up to 2 times. After that, no CC applies for 5
  seconds. Each CC grants 1 second of immunity to the same CC." Planned: one
  skill cannot have both CC and a defense effect. Stated reasons: some
  classes "could maintain defense effects almost constantly", conditions
  differed per class so they were hard to read, and the aim was "to make
  combat decisions faster and more intuitive, and to make it easier to read
  an opponent's state" — PRIMARY (patch notes as reported)
  [Inven Global](https://www.invenglobal.com/blackdesertonline/articles/4996/bdo-kr-patch-notes-may-10th-the-defense-effect-change-updated-may-11th)
- Players said removing defenses hurt PvE more than PvP ("The removal of
  defense effects was a bigger nerf in PvE than in PvP"); trash loot per
  hour roughly halved for some classes; monsters that inflict CC (Sherekhan)
  became hard to grind — SECONDARY
  [Inven Global](https://www.invenglobal.com/articles/5139/kr-players-reactions-after-the-4-week-balance-patch-everyone-is-still-confused)

Black Desert Mobile's version
- Mobile defines Invincible, Super armor, Front guard, and "Damage
  reduction: reduces all damage taken by an extra 90 % while active"; CC
  follow-up table: Stun -> knockdown/bound/launch; Stiffness -> stun, freeze,
  knockdown, bound, knockback, launch; Knockback -> knockdown/launch; Freeze
  -> knockdown, bound, knockback, launch. Diminishing returns: stiffness
  level 1, stun 2, knockback 3; for 1 s after a CC ends, a same-or-lower CC
  is cut by up to 1 s, and if it would be under 1 s the target is immune —
  PRIMARY
  [BDM Skills, wikiNo 3014](https://www.blackdesertm.com/Ocean/Wiki?wikiNo=3014)

### Inferences
- The protection tag is the game's "readability contract": one glance at
  an icon or animation tells you whether to hit, grab, flank or wait. The
  2018 rework explicitly chose fewer, clearer protections over more.
- For PvE the generous part is the 1 s monster-only i-frame on every dodge
  and the 2-CC-then-5-s-immunity cap on the player. Both make crowd fights
  forgiving without slowing them.
- Transfer (protection rule for each move): every hero move gets exactly one
  tag from {none, super armor, front guard, invincible}, shown by a rim
  colour or icon. Suggested: dodge = invincible 0.4-0.6 s (BDO's 1 s is for
  an MMO with lag; Elden-Ring-scale values are in `game_feel.md`); gap-
  closers and lance charge = super armor with 10-20 % damage reduction;
  sabre parry/shield-style skill = front guard 180 degrees with a gauge of
  3 normal enemy hits; basic attacks = none. Bot check: each skill record
  has one non-null protection field; i-frame window measured in frames is
  within the band.
- Transfer (player-side CC cap): the hero can be CC'd at most 2 times in
  any 5 s window, and the same CC never twice within 1 s. Bot check: log
  CC events on the hero over 10 minutes in a 6-wolf fight; max 2 per
  rolling 5 s.
- Transfer (enemy-side CC): let trash enemies be CC'd freely (they die in
  the combo), apply the 2-count/5-s immunity only to elites and bosses so a
  boss cannot be perma-locked. Bot check: boss is in a CC state <= 60 % of
  any 10 s window.
- Transfer (positional damage): back attack x1.5, down attack x1.5, air
  attack x2.0 give the player a reason to knock down, launch and flank;
  shown as text ("BACK", "DOWN") as BDO's "attack decision" text does.

### Gaps
- Guard gauge size, super armor durations per skill and exact i-frame
  start/end frames are not published anywhere I could reach.
- Whether resistances still apply in PvP on today's live servers: the
  official page and BDF disagree (official page lists an 80 % PvP cap; BDF
  2023 says PvP no longer uses them).

---

## 3. Fighting many enemies; grinding design; bosses, world bosses and solo boss modes

### Takeaway
BDO's main loop is hours of solo "grinding" in a fixed zone: dense, fast-
respawning monster packs cleared with AoE skills in a looping route, with
pets vacuuming loot, a daily "Agris" loot-doubling budget, and AP/DP gear
brackets deciding which zone you can clear. Bosses are a separate layer:
world bosses on a timetable with readable pattern tells, and a solo boss
mode (Black Shrine) ranked by clear time. Pack sizes, respawn timers and
time-to-kill are not published by the developer.

### Cited Findings
Grinding structure
- Typical progression spots by level: Velia outskirts (1-15), Moretti
  Plantation (15-21), Glish Swamp (21-25), Bloody Monastery (25-30), Red
  Orc Camp (30-35) ... Helms Post / Manes Hideout at 80 AP / 120 DP (52-56),
  Polly Forest 160/200, Gahaz 140/230, Shultz Guard 240/270 (3-player),
  Taphtar Plain 175/220, Gyfin Rhasia Underground 300/380 (end-game EXP) —
  SECONDARY
  [BDF Leveling 1-61](https://www.blackdesertfoundry.com/leveling-1-60-guide/)
- Party EXP split: solo 100 %, two players 60 % each, three to five 50 %
  each — SECONDARY
  [BDF Leveling](https://www.blackdesertfoundry.com/leveling-1-60-guide/)
- AP brackets: bonus AP grows in steps (e.g. 245-248 AP gives +48,
  261-264 gives +101, 301-304 gives +188, 449+ gives +297); DP brackets
  give up to 30 % damage-reduction rate at 401+ DP. Only sheet AP/DP counts
  — SECONDARY
  [BDF AP/DP brackets](https://www.blackdesertfoundry.com/ap-and-dp-brackets-guide/)
- Official Monster Zone Info window compares each zone's required AP/DP
  with yours, filters by party-suited zones, and lists drops — PRIMARY
  [wikiNo 327](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=327)
- Agris Fever (Lv 56+): 50,000-100,000 point pool, 15,000-20,000 restored
  per day; each kill costs 2 points (early Mediah) up to 600 (Ancient
  Trolls); doubles (later +150 %) junk-loot drops — PRIMARY
  [Agris Fever, wikiNo 145](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=145)
- Pets: up to 5 out at once; "Fetch" toggles auto-loot; Cautious / Normal /
  Agile behaviour trades pickup speed for hunger; higher tier (max 5) picks
  up faster; at 0 % hunger they stop looting. Pet talents include "Taunt
  Monster" (draws a monster to you) and "Finds Rare Monsters" — PRIMARY
  [Pets, wikiNo 148](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=148)
- Players measured the 2018 defense/CC rework as roughly halving trash loot
  per hour in Hystria and Aakman, i.e. the hourly kill rate is the felt
  metric of combat quality in PvE — SECONDARY
  [Inven Global](https://www.invenglobal.com/articles/5139/kr-players-reactions-after-the-4-week-balance-patch-everyone-is-still-confused)
- Mobile: "Harmony zones" respawn monsters instantly and have no elites;
  each kill costs 1 "Adventure Fervor" point of a 60,000 daily cap — PRIMARY
  [BDM Hunting Guide, wikiNo 2410](https://www.blackdesertm.com/Ocean/Wiki?wikiNo=2410)

Bosses
- World bosses: fixed locations, open to all, vanish after 30 minutes (Quint
  and Muraka 15); loot by damage rank (top 20, top 50, top 90 %, all).
  Pattern tells are written as player instructions: Kzarka "becomes immune
  to all attacks" before a breath, so hide behind a column; Nouver's "head
  tilts back" before fire breath, dodge sideways; Karanda: stand inside her
  circle on take-off, outside on landing; Quint and Muraka get faster and
  stronger as HP drops; attacking Muraka's legs drops him to his knees;
  Offin: legs first, then a second form with clones — PRIMARY
  [World Bosses, wikiNo 83](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=83)
- Black Shrine: Donghae (solo): 10 bosses, Calamity 1-9 difficulty (boss
  level 60-73), minimum AP 300 at Calamity 1 rising to 420-430 at 9; 5
  weekly clears per family; ranked by clear time per class; defeats and
  forfeits cost nothing — PRIMARY
  [Black Shrine, wikiNo 339](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=339)
- Mobile Boss Blitz (May 2026): Normal mode has a 3-minute limit "by
  exploiting its weaknesses and attack patterns"; Advanced mode disables
  on-screen skill guidance; seasonal ranking — SECONDARY
  [Pocket Gamer](https://www.pocketgamer.com/black-desert-mobile/boss-blitz-battle-mode/)

### Inferences
- What sustains hours of pack-clearing in BDO is not challenge per pack but
  throughput: the reward signal is kills and loot per hour, which is why any
  change to AoE, protection or stamina is felt as a loot-per-hour change.
  Satisfaction comes from wide AoE skills hitting many bodies at once (with
  Down/Back attack multipliers), zero loot friction (pets), and visible gear
  thresholds that make the same zone clear faster.
- Bosses differ by being pattern-reading tests with a clock (Black Shrine
  ranks by clear time; Boss Blitz has a 3-minute limit), not damage sponges.
- Transfer (pack sizes, INFERENCE, BDO publishes none): level 1-3 packs of
  3 wolves or 2 bandits + 1 archer; level 4-8 packs of 4-6; one "big pull"
  of 8-10 weak enemies late in the zone for an AoE payoff. Cap simultaneous
  attackers with the token rule from `game_feel.md` (1 at level 1-3, 2
  later). Bot checks: no pack above 3 enemies within 60 m of spawn; any
  level-1 pack cleared by a scripted bot using skills in <= 20 s; the bot
  never takes more than 35 % HP from one level-1 pack.
- Transfer (throughput): time-to-kill for a trash enemy with 1 skill + 2
  basics <= 3 s at matching level; a pack-clear AoE skill hits >= 3 targets
  in >= 70 % of uses in a 5-wolf pack. Loot auto-collects within 6 m with no
  key press (pet model), so a pack clear has no pickup pause. Respawn a
  cleared pack after 90-180 s so a 3-pack loop of about 3 minutes stays fed.
- Transfer (bosses): every boss attack has a tell readable in silhouette
  (head tilt, immunity flash) at least 600 ms ahead; a solo boss has a
  visible target clear time (e.g. 3 minutes) and a rank, no penalty for
  defeat. Bot check: every boss attack id maps to a tell animation with
  lead time >= 600 ms.

### Gaps
- Monster counts per pack, respawn timers, and solo time-to-kill in BDO
  grind zones: not published; Garmoth's grind-spot tables (the usual player
  source of trash/hour figures) refused fetches.
- How monsters approach (aggro radius, attack tokens): no source found.

---

## 4. How hits are made to feel heavy and fast (animation, hit-stop, camera, effects, reactions, sound, vibration)

### Takeaway
Pearl Abyss's own material sells "satisfying hit feedback" (타격감) but
publishes no hit-stop, shake or animation-speed numbers. What is on record
is the knob set: an "Overall Camera Effect" master slider, separate
screen-shake ("Vibration"), motion blur, action camera angle and action
camera zoom, a "focus effect during combat", blink-on-hit, blood splatter,
damage-type text, combat-SFX volume and a "combat sound clarity" setting.
The official wiki says 100 % makes play "more fun and lively", while the main
community UI guide recommends setting the camera effect to 0 and skill
effect opacity to 70-80 % to keep fights readable.

### Cited Findings
- Settings with combat-feel effect: "Overall Camera Effect" (sets all
  camera effects at once), "Vibration" (screen shake), "Motion Blur
  Effect", "Camera Angle (Action)", "Camera Zoom (Action)", "Intensity of
  focus effect during combat", "Blink effect when attacked", "Monster blood
  splatter effects", "Bloodstains", "Attack decision effects" (text such as
  down attack and back attack), "Attack/block miss effects", "Opacity of
  effects", "Remove effects from other Adventurers", "Remove faraway
  effects", combat sound effects volume and "combat sound effects clarity",
  a toggle for combat music. The wiki says screen shake and afterimages can
  be too much and that at 100 % the experience is "more fun and lively".
  No numeric defaults published (gamma 0-50 % is the only range given) —
  PRIMARY
  [Game Settings, wikiNo 14](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=14)
- Community recommendation: Overall Camera Effect 0 "to disable camera
  shake when attacking"; skill effect opacity about 70-80 % so effects stay
  visible in PvP; "Mortal Danger" red flash below 40 % HP is toggleable —
  SECONDARY
  [BDF UI guide](https://www.blackdesertfoundry.com/ui-and-controls-guide/)
- The game has a gamepad vibration option (strength not documented) —
  PRIMARY [wikiNo 14](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=14)
- Mobile official site pitch: "Each class has distinctive weapons and
  satisfying hit feedback ... the essence of non-targeting action" (Korean:
  짜릿한 타격감, 논타겟팅 액션의 진수) — PRIMARY
  [blackdesertm.com](https://www.blackdesertm.com/)
- Mobile settings have an "Effects" group for "camera and vibration
  effects" (values only in screenshots) — PRIMARY
  [BDM Settings, wikiNo 3001](https://www.blackdesertm.com/Ocean/Wiki?wikiNo=3001)
- Mobile 2026 remaster raised the cap to 120 fps ("double what we had") and
  press reported "smoother combat"; the July 2026 combat overhaul added
  visual effects described as "easier to understand and flashier" —
  SECONDARY
  [Pocket Gamer remaster](https://www.pocketgamer.com/black-desert-mobile/remastered-update-live/);
  [Pocket Gamer overhaul](https://www.pocketgamer.com/black-desert-mobile/combat-skill-overhaul-2026/)
- Enemy reactions are the CC states in section 2 (stiffness, knockback,
  knockdown with roll-up, bound, floating then bound, air smash and down
  smash re-launch), so reactions double as combo state — PRIMARY
  [wikiNo 256](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=256)

### Inferences
- Two lessons that conflict on purpose: the developer tunes effects for
  spectacle at 100 %, and experienced players turn shake to 0 and fade
  effects to stay readable. A small game should ship readable defaults and
  let spectacle be opt-in, not the reverse.
- Making the reaction a game state (knocked down = 1.5x damage window,
  floating = 2x) is a weight cue that costs no effects budget: the enemy's
  body tells the player the hit mattered.
- Transfer (settings a bot can check): expose "Camera effects" master
  0-100 % (default 60 %), "Screen shake" 0-100 % (default 50 %), "Motion
  blur" on/off (default off on phone), "Effect opacity" 40-100 % (default
  85 %), "Hit text" on/off. Bot check: at shake 0 the camera transform has
  zero noise offset during a 10-hit combo; at default, peak shake rotation
  <= 2 deg.
- Transfer (readability budget, INFERENCE): additive hit-flash and particle
  coverage <= 15 % of screen pixels on any frame during a 6-enemy fight at
  default settings; the hero silhouette is never fully covered for more
  than 2 consecutive frames. Measure by frame capture with effects masked.
- Transfer (reaction ladder): basic hit = stiffness flinch 0.3-0.5 s;
  heavy hit = knockback 1-2 m; finisher = knockdown with roll-up after
  1.5-2.5 s (BDO's 4 s is a PvP-scale lock; shorten for solo pace). Bot
  check: every finisher-tagged skill produces a down state on trash.

### Gaps
- No Pearl Abyss GDC talk, animator interview or developer statement on
  hit-stop, animation speed, camera shake curves or sound design was
  reachable (search budget exhausted; GameSpot, IGN, PC Gamer, RPS blocked).
- Whether BDO uses hit-stop at all, and its frame counts: not found.
- Crimson Desert developer statements on combat feel: not found.

---

## 5. Class feel; awakening and succession

### Takeaway
At level 56 every BDO class chooses between Awakening (a second weapon and a
new skill tree, usually higher mobility and damage) and Succession (deeper
versions of the original weapon's skills, usually tankier with more
protections). Class identity is carried by weapon, protection profile (e.g.
higher super-armor reduction on bruisers) and resource; mobile adds per-
class proc traits. Praise for specific classes' feel could not be sourced.

### Cited Findings
- Level 56+: Awakening skills use a different weapon; Succession enhances
  existing skills; each is gated by its own quest — PRIMARY
  [wikiNo 50](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=50)
- Warrior (sword and shield; awakening great sword): Awakening = "stronger
  mobility, high damage, and an aggressive style", good 1v1, weaker in large
  fights; Succession = tankier (extra damage reduction, stronger block, more
  protections), better large-scale, less CC; PvE speed "roughly equal".
  30 % of awakening AP applies to succession skills — SECONDARY
  [BDF Warrior](https://www.blackdesertfoundry.com/warrior-class-guide)
- Warrior official blurb: "a balanced mix of offense and defense", WP from
  normal attacks or blocking, grapples and CC — PRIMARY
  [wikiNo 188](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=188)
- Guardian awakening rated poor in PvP for "long animations and slow speed,
  though it's easy to learn" — SECONDARY
  [BDF Guardian](https://www.blackdesertfoundry.com/guardian-class-guide/)
- Archer (crossbow; awakening greatbow): built around evasion and
  mobility; switches weapons from the start; "the longest range of all
  Black Desert classes" — PRIMARY
  [Archer, wikiNo 204](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=204)
- Combat types and groups: each class is Melee, Ranged or Magic by main
  weapon; three groups (Vanguard, Pulverizer, Skirmisher) each deal +5 % to
  one other in a rock-paper-scissors loop — PRIMARY
  [wikiNo 225](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=225)
- Mobile class traits are procs with cooldowns, e.g. Ranger/Archer "Spirit
  Bind" (attacker who hits you gets -40 % attack and move speed for 5 s,
  30 s CD); "Hunter's Instinct" (after 3 evasions, resets evasion cooldown
  and +20 % damage for 5 s); Grappler/Mystic "Swift Strike" (every skill cuts
  evasion and dash cooldowns by 0.5 s); "Iron Resolve" (10 s grab immunity
  and +20 % skill damage, then 15 s of +40 % damage taken, 120 s CD) —
  PRIMARY [BDM Class Traits](https://www.blackdesertm.com/Ocean/Wiki?wikiNo=1001075)
- Mobile 2026: Awakening and Ascension merged into "Transcendent" classes;
  each class picks one of two weapons, which changes traits and skills —
  SECONDARY / PRIMARY
  [Pocket Gamer](https://www.pocketgamer.com/black-desert-mobile/combat-skill-overhaul-2026/);
  [BDM Skills](https://www.blackdesertm.com/Ocean/Wiki?wikiNo=3014)

### Inferences
- The awakening/succession split is a "same body, two verbs" choice: speed
  and reach versus protection and control. A three-weapon hero can carry
  that contrast inside one character by giving each weapon a protection
  profile instead of different stats.
- Transfer (INFERENCE): sabre = fast, low protection, 2 i-frame dash
  skills, stiffness and back-attack bonus; lance = super armor on charges
  (15-20 % damage reduction), knockback and knockdown; bow = mobility and
  range, evasion procs (Hunter's Instinct style: 3 dodges -> reset dodge
  cooldown), floating/air-attack bonus. Bot check: each weapon's skill list
  contains at least one skill of a protection type no other weapon has.

### Gaps
- Which classes are most praised for feel and why (Musa/Maehwa, Lahn,
  Valkyrie lance, Drakania, Seraph, Wukong are commonly cited by players)
  could not be sourced; Reddit and Garmoth were unreachable.
- Lance-style awakening (Valkyrie's lancia) details were not fetched.

---

## 6. Mounted combat

### Takeaway
BDO supports fighting from horseback, but it is a side system: horses need
stirrups to use most active skills while mounted, horse skills are mainly
movement (sprint, instant acceleration, drift) plus a few attacks (Hind
Kick, Fore Chop) that can fail and throw you off until mastered. No rating
of mounted combat was found.

### Cited Findings
- "Most active skills also work on horseback, but you need stirrups
  equipped on your horse." — PRIMARY
  [wikiNo 50](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=50);
  [Mounts, wikiNo 41](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=41)
- Horse movement skills (sprint, instant acceleration, drift) are "highly
  valued"; attack skills "such as Hind Kick or Fore Chop"; a failed skill
  activation makes you fall off and costs more stamina; mastered skills no
  longer fail; horses level to 100, learn skills to 30; "Monsters below a
  horse's level will not attack it"; tiers rise to T10, then mythical
  horses (speeds not published) — PRIMARY
  [wikiNo 41](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=41)
- Wikipedia notes mounted combat is supported and mounts can be killed —
  SECONDARY [Wikipedia](https://en.wikipedia.org/wiki/Black_Desert_Online)
- Mobile's touch UI has a separate "mount skill UI" layout editable like
  the combat layout — PRIMARY
  [BDM UI Remaster, wikiNo 10000125](https://www.blackdesertm.com/Ocean/Wiki?wikiNo=10000125)
- Mobile "Bond Enhancement" trait: after 5 skill uses, the Beastmaster's
  mount skills fire automatically for 10 s with +10 % mount damage —
  PRIMARY [BDM Class Traits](https://www.blackdesertm.com/Ocean/Wiki?wikiNo=1001075)
- Crimson Desert (2026) features horseback fighting and large bosses —
  SECONDARY [Wikipedia](https://en.wikipedia.org/wiki/Crimson_Desert)

### Inferences
- BDO treats the horse as a traversal skill set more than a weapon; its
  mounted fighting is the character's normal skills cast from the saddle.
  For a game where the saddle is central, BDO is a weak model; use it only
  for the idea of a separate mounted skill layout (mobile) and skill
  failure as a learning curve (probably wrong for a short solo game).
- Transfer: give the mounted state its own 3-4 command set (lance couch on
  Shift+LMB at gallop, sabre side-cut on LMB, bow on RMB) and a separate
  touch layout swap on mount, as BDM does. Bot check: mounting swaps the
  touch layout within 1 frame and every mounted skill is reachable without
  dismounting.

### Gaps
- Mounted combat ratings, mounted damage values and mounted-skill lists
  (e.g. war-horse charges, elephant siege mounts) were not found.

---

## 7. Black Desert Mobile's touch adaptation, and the console pad mapping

### Takeaway
Mobile replaced commands with equipped skill buttons: a basic-attack
button, an evade button, and up to 10 equipped skills (8 plus 2 on the pad
map, with an "8-key mode"), with combos kept as officially defined "linked
skills" that can be previewed. Auto-battle unlocks early (level 13 in a 2020
guide) and an offline "Black Spirit Mode" banks 0.3 x your time away (cap 4
h) as idle hunting. Every touch widget can be moved and resized. The PC
console port keeps PC-style commands mapped to pad buttons plus four radial
"Ring Menus" holding 64 actions.

### Cited Findings
Mobile skills and buttons
- Pad mapping (official): basic attack RB/R1; evasion RT; equipped skills
  1-4 on face buttons, 5-8 on LB/L1 + face, 9-10 on LT/L2 + A/X and Y/△;
  LB switches skill page "only when the 8-key mode is off"; target lock on
  right-stick click; special skill LT+RB; Black Spirit skills on the D-pad —
  PRIMARY
  [BDM Controller guide, wikiNo 3071](https://www.blackdesertm.com/Ocean/Wiki?wikiNo=3071)
- "Skills are the most important element in combat"; the number of usable
  skills grows with level; each class chooses one of two weapons; skills
  are equipped by tapping a skill then a slot; "Links are viewable per
  skill ... The play button shows the character performing that link" —
  PRIMARY
  [BDM Skills, wikiNo 3014](https://www.blackdesertm.com/Ocean/Wiki?wikiNo=3014)
- "Instant cast makes the skill fire immediately, even if it isn't a linked
  (combo) skill" (a vision effect), implying linked skills normally get a
  faster start after their partner — PRIMARY
  [BDM Skill Vision](https://www.blackdesertm.com/Ocean/Wiki?wikiNo=1000000623)
- Skill visions: up to 3 per skill; series bonuses such as +10 % skill
  damage or +1 target hit count; cooldown reductions both flat (-0.2 s) and
  percentage (-10 %) — PRIMARY
  [BDM Skill Vision](https://www.blackdesertm.com/Ocean/Wiki?wikiNo=1000000623)
- UI edit mode: every icon has opacity, width, height and position; icons
  snap to neighbours; separate A-type, B-type and combat-type skill layout
  guides; separate mount-skill layout — PRIMARY
  [BDM UI Remaster](https://www.blackdesertm.com/Ocean/Wiki?wikiNo=10000125)
- Rabam skills on mobile (level 70): two per class, both usable together,
  with a player-only "illusion" of the character on cast — SECONDARY
  [Pocket Gamer](https://www.pocketgamer.com/black-desert-mobile/rabam-skills-update/)
- July 2026 overhaul: skills levelled to 20; Skill Sigils add effects;
  tested since April — SECONDARY
  [Pocket Gamer](https://www.pocketgamer.com/black-desert-mobile/combat-skill-overhaul-2026/)

Automation
- Auto-battle unlocks at level 13; skills placed together on the action bar
  trigger "even when auto-battling"; auto-battle can miss loot; pet auto-
  collect cooldown "too long to rely on" (BlueStacks guide, about 2020) —
  SECONDARY
  [BlueStacks](https://www.bluestacks.com/blog/game-guides/black-desert-mobile/bdm-combat-guide-en.html)
- Black Spirit Mode: offline time accrues at 60 s per 200 s away (0.3x),
  capped at 4 h (8 h paid); each minute costs 200 Adventure Fervor; daily
  Fervor cap 60,000, 1 per normal kill — PRIMARY
  [BDM Hunting Guide](https://www.blackdesertm.com/Ocean/Wiki?wikiNo=2410)
- Boss Blitz Advanced removes on-screen skill guidance, i.e. Normal mode
  prompts the player which skill to use against a pattern — SECONDARY
  [Pocket Gamer](https://www.pocketgamer.com/black-desert-mobile/boss-blitz-battle-mode/)

Console (BDO on Xbox/PlayStation)
- Combat stance pad: LB/L1 block ("Combat Action 2"), RB/R1 main attack,
  RT/R2 secondary attack, LT/L2 sprint, B/○ kick ("Combat Action 1"), X/□
  grapple, A jump, Y interact, R3 stow — PRIMARY
  [Console Basic controls](https://blackdesert.pearlabyss.com/Console/en-US/Game/Wiki?_masterWikiNo=302)
- Ring Menu: D-pad or LT + D-pad opens one of the rings; each holds up to 8
  actions, 64 total; a ring with one action is an instant quick slot; "some
  skills can only be activated through the ring menu" (page last edited
  August 2019) — PRIMARY
  [Console Ring Menu](https://blackdesert.pearlabyss.com/Console/en-US/Game/Wiki?_masterWikiNo=303)

### Inferences
- The mobile translation rule: one command = one button, and the combo
  survives as a "link" (skill B starts faster, or is highlighted, right
  after skill A). The console rule: keep the PC grammar (modifier + attack
  button) because a pad has enough buttons, and push the rest to radials.
- Auto-battle and offline hunting are where touch BDO stops being an action
  game; for a solo browser game with no idle economy, do not copy them.
- Transfer (touch layout): bottom-right cluster of 1 large attack button
  (>= 18 mm), 1 dodge, 4 skill buttons for the current weapon (>= 11 mm)
  arranged in an arc, 1 weapon-swap button; a skill that is linked to the
  move in progress pulses for its link window. Every widget movable and
  resizable with opacity, as BDM does. Bot checks: all skills of the
  equipped weapon reachable with <= 6 on-screen buttons plus attack and
  dodge; link window highlight appears within 1 frame of the parent
  skill's hit frame; layout survives a reload.
- Transfer (targeting on touch): soft target with a lock toggle (BDM puts
  lock on a button); magnetism values are in `game_feel.md`.
- Transfer (parity): the same 4 skills per weapon on desktop (commands) and
  phone (buttons), so balance numbers are shared. Bot check: input table
  maps each skill id to one desktop command and one touch button.

### Gaps
- Exact on-screen touch layout (button count in the default layout,
  whether combos are swipes or taps), auto-targeting rules and player
  opinion of auto mode: press reviews (TouchArcade, Pocket Gamer review)
  refused fetches; the BlueStacks guide is old and PC-emulator oriented.
- Console "combo" mapping per class (which button sequences replace Shift
  and S modifiers) was not documented in the reachable console wiki.

---

## 8. What critics and players fault

### Takeaway
Reachable criticism is mostly about the systems around combat: a long
grind measured in loot per hour, frequent and opaque balance changes to
protections and CC (2018 patches drew "everyone is still confused"), heavy
spending on mobile, effects and shake that players turn down, and in the
sister game Crimson Desert, overloaded controls and fights that drag with
too many enemies. Review scores sit at 61-75 on Metacritic.

### Cited Findings
- Metacritic PC 73, Xbox One 75, PS4 61; reviewers 7/10 (GameSpot,
  IGN) — SECONDARY [Wikipedia](https://en.wikipedia.org/wiki/Black_Desert_Online)
- 2018 KR balance patches: players unsure why damage fell; reports of
  undocumented changes; "I think it's time for me to quit BDO"; "Berserker
  practically ruined"; also praise when super armor was added ("so freaking
  happy") — SECONDARY
  [Inven Global, 4-week patch](https://www.invenglobal.com/articles/5139/kr-players-reactions-after-the-4-week-balance-patch-everyone-is-still-confused);
  [Inven Global, May 30 2018](https://www.invenglobal.com/blackdesertonline/articles/5189/kr-reactions-to-defense-and-cc-effect-changes-players-unhappy)
- The developer itself said protections were too constant and too varied
  to read (2018 rationale, section 2) — PRIMARY
  [Inven Global](https://www.invenglobal.com/blackdesertonline/articles/4996/bdo-kr-patch-notes-may-10th-the-defense-effect-change-updated-may-11th)
- Grind length: Infinite potions take "hours and hours"; the leveling
  guide's fastest route to 56 is about 2 hours only when power-levelled with
  every buff; AFK dummy training costs 1 million silver per hour — SECONDARY
  [BDF New Player](https://www.blackdesertfoundry.com/new-player-guide/);
  [BDF Leveling](https://www.blackdesertfoundry.com/leveling-1-60-guide/)
- Visual noise: official wiki warns shake and afterimages "can be too
  much"; the community recommends shake 0 and 70-80 % effect opacity; the
  game offers "Remove effects from other Adventurers" and "Hide other
  Adventurers" for crowded areas — PRIMARY / SECONDARY
  [wikiNo 14](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=14);
  [BDF UI guide](https://www.blackdesertfoundry.com/ui-and-controls-guide/)
- Mobile: Korean Wikipedia describes progression as requiring heavy
  spending — SECONDARY
  [ko.wikipedia BDM](https://ko.wikipedia.org/wiki/검은사막_모바일)
- Crimson Desert (2026): IGN said fights "dragged on with too many
  enemies"; several critics called the controls "wonky", "overloaded" or
  "clunky"; Eurogamer praised "killer combat" except the lock-on —
  SECONDARY [Wikipedia](https://en.wikipedia.org/wiki/Crimson_Desert)

### Inferences
- The same input richness that is praised becomes "overloaded" when every
  button has several meanings (Crimson Desert) or when skills collide (BDO's
  lock feature). A small game wins by being rich per button but not
  ambiguous.
- Mindless-mob criticism and loot-per-hour design are the same thing seen
  from two sides: trash that never threatens makes rotation optional.
- Transfer: (a) an enemy in every pack that forces a non-basic answer
  (a shield bandit that front-guards basics, an archer that must be closed
  on); bot check: a basic-only bot clears a mixed pack >= 40 % slower than
  a skill-using bot. (b) Never more than 1 meaning per input in a given
  state; bot check: input table has no duplicate (state, key) pairs.
  (c) Fights end: a level-matched trash pack dies in <= 20 s.

### Gaps
- Direct quotes from the major PC, console and mobile reviews on combat
  feel and "mindless" grinding were not retrievable (sites blocked).
- Player criticism of mobile auto-play was not retrievable.

---

## 9. What follows for a small solo game with one hero and three weapons (synthesis)

### Takeaway
Take BDO's grammar, not its size: a short command map per weapon played
while moving, linked skills that start faster when chained, one visible
protection tag per move, capped CC both ways, positional damage
multipliers, fast throughput against small packs, and readable effect
defaults. All numbers below are INFERENCE built on the cited BDO values.

### Cited Findings
- Anchors from BDO used below: commands faster and cheaper than slots
  (PRIMARY, wikiNo 50); add-on cooldown tiers <= 5 s, 5-13 s, >= 13 s and
  usable-on-cooldown skills (PRIMARY, wikiNo 187); 1 s PvE dodge i-frames
  (SECONDARY, BDF); CC count 0.7/1 with 5 s immunity at 2 (PRIMARY, wikiNo
  256); monster CC on player capped at 2 then 5 s (PRIMARY, 2018 notes);
  super armor 10-25 % damage reduction (PRIMARY, wikiNo 225); back/down 150 %
  and air 200 % in PvE (PRIMARY, wikiNo 50); Overall Camera Effect slider
  and community default of 0 (PRIMARY wikiNo 14; SECONDARY BDF); mobile
  linked skills, 10 slots and movable widgets (PRIMARY, BDM wiki) —
  [wikiNo 50](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=50);
  [wikiNo 187](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=187);
  [wikiNo 256](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=256);
  [wikiNo 225](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=225);
  [wikiNo 14](https://www.naeu.playblackdesert.com/en-US/Wiki?wikiNo=14);
  [BDM wikiNo 3014](https://www.blackdesertm.com/Ocean/Wiki?wikiNo=3014)

### Inferences
Skill count and triggers
- 4 skills per weapon + basic chain + dodge; 12 skills total; 1 extra
  "finisher" per weapon only after a link (not on its own key).
- Desktop commands (one meaning each): LMB basic chain; RMB skill A;
  Shift+LMB skill B (gap-closer); S+RMB skill C (defensive/front guard);
  E skill D (long cooldown); Space+direction dodge; 1/2/3 or wheel weapon
  swap. Works mounted with a parallel mounted set.
- Touch: attack, dodge, 4 skill buttons, swap, mount; finisher appears in
  the linked skill's button during its window.

Chaining rule
- Each skill lists 1-2 "link" successors. Pressing a successor inside the
  link window (from the parent's hit frame to 250 ms after recovery ends)
  starts it with its windup cut by 30-40 % and cancels the parent's
  remaining recovery. Dodge cancels any recovery. Weapon swap during a
  link window performs the swap-skill (the BDO stance-swap idea, which also
  grants a short front guard). Bot checks: linked start-up measured at
  <= 0.7 x unlinked; a successor pressed 300 ms after recovery runs
  unlinked.

Cooldowns and casting on cooldown
- Per weapon: 2 skills at 3-5 s, 1 at 8-12 s, 1 at 18-25 s. A skill pressed
  on cooldown still fires a weaker version for double resource (BDO-style
  "usable during cooldown"), so no press is ever dead. Bot checks: zero
  "nothing happened" inputs in a 3-minute log; skill share >= 40 % of
  attack inputs; >= 12 skill uses per minute in combat.

Protection rule
- One tag per move: dodge invincible 0.4-0.6 s; gap-closer and lance charge
  super armor with 15 % damage reduction; defensive skill front guard 180
  degrees with a 3-hit gauge; basics none; weapon-swap skill front guard
  0.3 s. Tag shown as a rim tint. Bot check: protection field present on
  100 % of skills; frame-measured windows inside the stated bands.

CC and damage modifiers
- Hero suffers at most 2 CCs per rolling 5 s. Elites and bosses use the
  0.7/1 CC count and 5 s immunity at 2; trash has no cap. Back x1.5, down
  x1.5, air x2.0. Bot check: hero CC log never exceeds 2 per 5 s.

Pack sizes and fairness at low level
- Levels 1-3: packs of 3, at most 1 attacking at once, no ranged enemy
  until the hero has a gap-closer; levels 4-8: packs of 4-6, 2 attackers;
  one optional 8-10 weak-enemy pull per zone for AoE payoff. Trash TTK <= 3 s
  with a skill; pack clear <= 20 s; respawn 90-180 s; loot auto-collect
  6 m. Bot checks: scripted skill-using bot finishes each level-1 pack with
  >= 65 % HP in 100 % of 50 runs; a basic-only bot is >= 40 % slower on mixed
  packs.

Effect settings that keep the screen readable
- Defaults: camera effects 60 %, shake 50 % (peak 2 deg), motion blur off on
  phone, effect opacity 85 %, hit text on, damage-flash <= 15 % of pixels per
  frame, hero silhouette never fully occluded more than 2 frames. Sliders
  0-100 % for all. Bot check: frame captures at default and at 0 % verify
  the bounds.

### Gaps
- Without BDO hit-stop or animation-speed data, the feel numbers above lean
  on `game_feel.md` section 1 rather than on Pearl Abyss.
- No BDO measurement of skill uses per minute in PvE exists in reachable
  sources; the >= 12 per minute target is an inference from cooldown
  spreads (2 skills at 3-5 s alone give 24-40 casts per minute if spammed).
