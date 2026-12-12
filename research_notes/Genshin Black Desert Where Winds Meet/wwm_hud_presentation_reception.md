# Where Winds Meet: presentation on desktop and phone, HUD, menus, first hours, camera, graphics, reception

Scope: how Where Winds Meet (WWM; Everstone Studio / NetEase; PC and PS5 on
14 Nov 2025, iOS/Android on 12 Dec 2025, Xbox on 7 Jun 2026) presents one open
world on a desktop and on a phone. Combat design, world activities and social
systems are covered by another researcher and are left out here.

Labels used on every finding:
- [P] primary: said or published by the developers or their store listings
- [S] secondary: press, critics, wikis, players
- [M] measured by me from an image (pixel positions read off real
  screenshots; fractions are of screen width W and height H)
- [I] my inference

Method note, read first. The shared web-search budget for this session ran
out after my first search. Everything below comes from direct fetches of
known URLs (official site, Steam, Apple's lookup API, Fextralife wiki,
OpenCritic, Wikipedia, PocketGamer, review pages already cited in
`ui_hud.md`) plus my own measurements of 1 PC menu screenshot (1920x1080),
3 PC combat captures, 9 official Steam screenshots and 7 official App Store
screenshots. IGN, Rock Paper Shotgun, Reddit, Metacritic pages and Steam
review text refused fetches. Gaps are marked where this matters.

What `ui_hud.md` already says (not repeated): GamingOnPhone scored mobile
"Controls and UI" 7.5, its lowest category; Sportskeeda called the mobile UI
the biggest drawback, with rewards in nested menus and chat; App Store
reviewers called it maze-like; GameRant said even the least busy HUD setting
still over-directs. This file verifies, measures and extends that.

---

## 1. Desktop display: what is on screen, where, and what can be hidden

### Takeaway
The PC HUD is sparse and thin-lined at rest: a round minimap at top-left, a
two-to-three-line quest tracker under it, thin vitals bars at bottom-centre
(health about 17% of screen width, under 1% of height), diamond skill icons
at bottom-right and a row of four or five small shortcut icons at top-right.
Everything else, about two dozen systems, sits behind one Esc panel that
covers the right 37% of the screen. The clutter critics complain about lies
in the menus, prompts and notices, not in the resting HUD.

### Cited Findings

Measured layout, PC (all [M])

| Element             | Position (centre)  | Size             |
|---------------------|--------------------|------------------|
| Minimap (round)     | 0.07 W, 0.17 H     | dia. 0.076 W     |
| Quest tracker       | left 0.013 W,      | 2-3 lines, up to |
|                     | 0.29-0.33 H        | 0.20 W wide      |
| Health bar          | 0.50 W, 0.92 H     | 0.174 W x 0.007 H|
| Qi bar (under it)   | 0.50 W, 0.935 H    | 0.086 W, thinner |
| Chat button         | 0.02 W, 0.95 H     | one small icon   |
| Shortcut icons      | 0.86-0.97 W, 0.03 H| 4 icons          |
| Skill diamonds      | 0.72-0.98 W, >0.9 H| 4-6 icons        |
| Boss bar            | 0.32-0.68 W,0.05 H | 0.37 W wide      |

- Source of the minimap, tracker, vitals and chat rows: a 1920x1080 PC
  capture (Early Access build, Nov 2025). Minimap circle about 145 px
  across; tracker text cap height about 15 px (0.014 H); health bar about
  334 px wide; Qi bar about 166 px; two small pips sit to the left of the
  bars. — [M] [Fextralife main-menu capture](https://static0.fextralifeimages.com/file/wherewindsmeet/e/e4/Main-menu-labeled-menu-navigation-wwm-wiki-guide-version-3-min.png)
- The bars, top to bottom: Health ("the biggest bar in the bottom section of
  the screen"), Qi under it (blocking and dashing), and an Insight Points
  bar under Qi, split in sections, one spent per Assist Deflection. Medicine
  shows "to the left of your Art Skills, in a small box". Spirit for Mystic
  Skills is "a white circle displayed in the middle of your Mystic Skills
  HUD"; up to four Mystic Skills are active. — [S] [Fextralife: Combat](https://wherewindsmeet.wiki.fextralife.com/Combat)
- The three-bar stack: a long pale health bar, a cyan bar half its width,
  and a grey bar under it. — [M] [Fextralife health-bar crop](https://static0.fextralifeimages.com/file/wherewindsmeet/0/0f/Health-bar-where-winds-meet-wiki-guide.png)
- Skill icons are cream diamonds with a dark glyph; the key or button label
  sits in a small dark rounded square beside the diamond (an "L2" prompt in
  the wiki's controller capture). — [M] [Fextralife Art Skills HUD](https://static0.fextralifeimages.com/file/wherewindsmeet/4/49/Art-skills-hud-where-winds-meet-wiki-guide.png)
- PC combat capture (cropped to 600x316): minimap top-left (about 0.09 W
  across in this crop), tracker below it ("Win the Competition", "182 m",
  "Defeat Fury Stockade Bandit" with a [Track] key), a world-space objective
  diamond with distance in mid-screen, floating red enemy bars with a
  diamond level badge over each head, four shortcut icons top-right, context
  prompts ("Switch Hotbar Alt", "Shoot") on the right edge at about 0.55 H,
  medicine, weapon and bow icons along the bottom-right, and a bow reticle
  at centre. — [M] [Fextralife Combat-3](https://static0.fextralifeimages.com/file/wherewindsmeet/2/20/Combat-3-combat-wwm-wiki-guide-min.png)
- Boss frame: a thin red bar across the top centre with the name ("The Horse
  Dancer") above it and a diamond icon on its left; the resting HUD has no
  player portrait or party frames in solo play. — [M] [Fextralife Combat-1](https://static0.fextralifeimages.com/file/wherewindsmeet/a/aa/Combat-1-combat-wwm-wiki-guide-min.png)
- The wiki's map capture, labelled "mobile", shows keyboard prompts (Q, E,
  R "POI Filter", V "Material Tracking") and a notice toast "Medicine Chest
  can be upgraded" at left, so it is really a PC capture. Map tabs: Solo /
  Multiplayer; right rail of 4 tabs (Challenge 80/80 and three icons). — [M] [Fextralife map capture](https://static0.fextralifeimages.com/file/wherewindsmeet/3/39/Where-winds-meet-mobile-world-map-where-winds-meet-wiki-guide.png)
- PC keys for screen state: Ctrl shows/hides the mouse; F6 Immersive Mode;
  F7 Snapshot; F8 Photo; T Notification Center; N Quest Tracking; J Quest
  menu; M map; middle mouse Lock. Ten function keys (F1-F10) carry system
  screens. — [S] [Fextralife: Controls](https://wherewindsmeet.wiki.fextralife.com/Controls)
- Exploration guidance has several levels: "It has multiple options for
  exploration guidance and combat difficulty." — [S] [Wikipedia](https://en.wikipedia.org/wiki/Where_Winds_Meet)
- "even choosing the hardest difficulty and least busy UI doesn't stop the
  game from over-directing and over-explaining"; "objectives and map markers
  all but spell out how to complete" puzzles; con: "Bloated menus and
  crowded UI". — [S] [GameRant review, 7/10](https://gamerant.com/where-winds-meet-review/)
- 2026 options added (developer patch notes): a "[HUD Chat Hyperlink Click]"
  toggle; "Standardized the size of mouse and keyboard keybind icons on PC";
  "[Settings - Game - Semi-Transparent VFX in Competitive Modes]"; a
  "Trigger Slow Motion on Monster Exhaustion" toggle; "Climbing Entry
  Conditions" on PC (all 9 Dec 2026). — [P] [v2.5 patch notes](https://www.wherewindsmeetgame.com/news/official/BlossomsinBloomPatchNotes.html)
- January 2026: "reduced" system-message density in chat. — [P] [v1.2 fixes](https://www.wherewindsmeetgame.com/news/official/JAN8.html)

### Inferences
- [I] At rest the desktop HUD occupies well under 5% of the screen area: a
  0.076 W circle, two text lines, two hairline bars and small icon rows. The
  "too much" verdict comes from guidance (world markers, distances, track
  prompts, toasts) and menus, not from resting widgets.
- [I] Thin bars at bottom-centre (under 1% of H) read as elegant in stills
  but are easy to miss in a fight; WWM leans on telegraphs (red and gold
  glows on enemies) rather than on the bar.
- Transfers (bot-checkable rules) [I]:
  - Desktop resting HUD has at most 6 always-on elements: minimap or
    compass, tracker (max 3 lines), health, one resource bar, skill row,
    one menu button. Assert by counting visible HUD nodes with no input
    for 10 s and no enemy within aggro range.
  - Health bar width 0.15-0.25 W and height at least 0.010 H on desktop
    (thicker than WWM's 0.007 H). Assert from computed CSS boxes.
  - Every key label on a skill icon is drawn inside the icon's box or
    touching it (WWM's chip beside the diamond pattern). Assert that the
    label box intersects or abuts the icon box.
  - One key toggles all HUD off (WWM's F6) and one opens photo mode. Assert
    that after the key no HUD node is visible.
  - A guidance setting with at least 3 levels, whose lowest level shows no
    world-space objective markers or distances. Assert marker count = 0.

### Gaps
- No HUD scale, opacity or element-move option for PC was found in any
  fetched source; I could not confirm whether they exist.
- No clean, uncropped in-combat 16:9 PC capture was available; the combat
  rows come from a 600x316 crop, so their fractions are approximate.
- Status-effect icon placement, target frame for normal enemies (beyond the
  floating bars) and notification toast placement were not measurable.

---

## 2. Phone display: landscape layout, buttons, assists, and Genshin

### Takeaway
On an iPhone-shaped screen (2.17:1) the phone HUD keeps the desktop's
skeleton (round minimap top-left, mode icon top-centre, shortcut icons
top-right) but adds a nine-control right-thumb cluster with one large attack
button about 0.10 H across, two utility buttons on the left edge, and a
floating stick. At launch the layout could not be customised; that arrived
on 8 January 2026, with a choice of fixed or floating stick. Assist
Deflection is on by default for new phone characters.

### Cited Findings

Measured layout, official iOS store screenshots, 1400x644 (all [M])

| Element                | Position (centre)  | Size           |
|------------------------|--------------------|----------------|
| Minimap (round)        | 0.077 W, 0.15 H    | dia. 0.10 W /  |
|                        |                    | 0.22 H         |
| Waypoint flag icon     | 0.02 W, 0.07 H     | small          |
| Mode icon in bracket   | 0.50 W, 0.04 H     | 0.064 W wide   |
| Shortcut icons (5)     | 0.75-0.985 W,0.06 H| each 0.047 H   |
| Wind Sense (ear)       | 0.03 W, 0.71 H     | dia. 0.065 H   |
| Call horse             | 0.03 W, 0.83 H     | dia. 0.065 H   |
| Main attack            | 0.91 W, 0.83 H     | dia. 0.10 H    |
| 7 skill/move buttons   | 0.82-0.985 W,      | dia. ~0.065 H  |
|                        | 0.64-0.95 H        |                |
| Small target button    | 0.96 W, 0.93 H     | dia. 0.035 H   |

- The right-thumb cluster holds 9 controls in a block about 0.16 W x 0.36 H:
  one large slash (main attack), a skill with four charge pips, a skill in a
  dashed cooldown ring with four direction arrows, a dash/run figure, a
  jump/lightness figure, a crouch-like figure in a hexagonal wedge, a boot
  icon in a tall hexagonal panel, a circular-arrow skill and a small
  crosshair-x. Two hexagonal wedges suggest press-and-slide buttons [I].
  — [M] [App Store shot 3](https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/1f/70/ad/1f70ad71-ec20-a53b-75bf-8d6c88210ad0/3.jpg/1400x0w.jpg); [App Store shot 4](https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/bf/9d/f8/bf9df8f3-dc41-63a8-d7d9-6fb7bd40f76b/4.jpg/1400x0w.jpg)
- One of the top-right icons carries a red diamond badge (the "red dot"
  notice). No vitals bars, quest tracker or chat show in these store shots;
  they are marketing frames with slogans over them, so the HUD may have been
  tidied. No stick is drawn, which fits a stick that appears on touch [I].
  — [M] same App Store shots
- At my measured sizes on an iPhone held in landscape whose short side is
  393 pt, the main attack is about 39 pt and the other buttons about 26 pt,
  both under Apple's 44 pt guideline for frequent controls [I, arithmetic:
  0.10 x 393 and 0.065 x 393].
- Mobile launch FAQ (9 Dec 2025): "Mobile skill key layouts are currently
  not customizable"; "Custom key settings will be unlocked in a future
  update"; "Assist Deflection" is "turned on by default for new mobile
  characters" and can be turned off; new phone characters can pick only
  "Story or Recommended" difficulty until Expert unlocks at Lv. 30; Legend
  characters made on PC keep that status on phones. — [P] [Mobile Launch FAQ](https://www.wherewindsmeetgame.com/news/official/MobileFAQ.html)
- 8 Jan 2026: players can reposition buttons "such as Fixed Stick,
  Wayfinder, and Assist"; stick mode choice of "Motion Sensor and Fixed
  Position"; a "Vivid" interface style for several mobile menus; "The team
  action bar collapses when combat starts in team or co-op mode". — [P] [v1.2 fixes](https://www.wherewindsmeetgame.com/news/official/JAN8.html)
- 9 Dec 2026: the Outfit Plan wheel on phones is a "shortcut button in the
  bottom-left corner"; holding "[Summon Mount]" opens a new Mount Wheel. —
  [P] [v2.5 patch notes](https://www.wherewindsmeetgame.com/news/official/BlossomsinBloomPatchNotes.html)
- PocketGamer (Jun 2026): "a fully adaptable UI that lets you arrange
  buttons, transparency and other features according to your preferences";
  combat is "a simple rock-paper-scissors switch between your various
  fighting styles as you dodge or parry", compared with Genshin. — [S] [PocketGamer](https://www.pocketgamer.com/where-winds-meet/why-you-should-play-it-on-mobile/)
- GamingOnPhone: touch controls "accurate and responsive"; "the UI itself
  can feel cluttered"; menus "overwhelming, especially for new players";
  "Cause I did get lost a lot." No device, button count or layout given.
  — [S] [GamingOnPhone](https://gamingonphone.com/reviews/where-winds-meet-game-review/)
- Steam lists full controller support on PC. — [P] [Steam appdetails API](https://store.steampowered.com/api/appdetails?appids=3564740&l=english)
- Genshin's phone layout, for comparison (from the earlier notes, not
  re-fetched): stick, Normal Attack, Elemental Skill, Elemental Burst,
  Jump/Glide, Sprint, plus top menu shortcuts. — [S] [TouchTapPlay](https://www.touchtapplay.com/genshin-impact-mobile-controls-and-settings/)

### Inferences
- [I] WWM's right cluster (9) is nearly double Genshin's core action set
  (5: attack, skill, burst, jump, sprint). Its two left-edge buttons (Wind
  Sense, horse) and five top-right icons push total on-screen touch targets
  to about 17 before chat, tracker and vitals, against roughly 12-14 for
  Genshin [I; Genshin count from the list above].
- [I] Shipping phone controls without layout editing, then adding it four
  weeks later, is consistent with "clutter" complaints peaking at launch.
- Transfers (bot-checkable rules) [I]:
  - Phone landscape: at most 5 action buttons in the right-thumb arc plus
    one context button that appears only when relevant (mount, interact).
    Assert visible button count <= 6 when not in a dialogue.
  - Main attack button >= 64 pt; other frequent buttons >= 44 pt; menu
    icons >= 28 pt. Assert from CSS px divided by devicePixelRatio-free
    CSS units (CSS px = pt on iOS Safari).
  - Floating stick by default, fixed as an option; no stick drawn until
    touch. Assert stick node hidden with no active touch.
  - Every HUD node stays inside env(safe-area-inset-*). Assert with
    getBoundingClientRect against the insets.
  - Phone layout editor from day one: drag and opacity per button, saved
    per orientation. Assert a saved layout reloads identically.
  - Portrait is not used by WWM or Genshin for action play; if a portrait
    mode exists, it must cut the cluster to <= 3 buttons. Assert per mode.

### Gaps
- No phone gameplay capture with vitals, tracker and chat visible was
  available; button labels are read from glyphs, not documented names.
- Auto-targeting rules, camera sensitivity defaults and gyro options on
  phones were not found.
- Whether controller support exists on iOS today is unconfirmed; the earlier
  notes cite one App Store review saying it was removed (Dec 2025).

---

## 3. Menus, currencies, progression systems, notices, text

### Takeaway
The PC main menu (Esc) lists 24 numbered destinations plus a search box, in
four labelled groups (Character, Story, Mode, Social) and a right rail of
seven icons; the live global build adds a Shop group (Shop, Events, Draw,
Battle Pass). A wiki lists 18 currencies. Critics and players fault the
menus as bloated and the systems as poorly explained. The developers answered
mostly by adding search, filters, a "Clear All Red Dots" button and
streamlined early-game red-dot rules, while each patch adds more interfaces.

### Cited Findings
- Main menu: 24 entries: Mode Switch, Warrior's Journey, Profile, World
  Breakthrough, Inventory, Character Development, Cosmetic Appearance,
  Careers, Exploration Journal, Quest Log, Compendium, Wandering Paths,
  Sects, Social, Guild, Mailbox, Time Shift, Camera, Emotes, Settings,
  Feedback, Exit, Map (click minimap), Chat; plus Menu Search ("type a menu
  name to open it"). — [S] [Fextralife: Menu Navigation](https://wherewindsmeet.wiki.fextralife.com/Menu_Navigation)
- The Esc panel covers x 1200-1920 of 1920 (0.375 W): profile block, a
  "Solo Mode / Upgrade" bar, search, 13 tiles in a 4-column grid under
  group labels, 7 rail icons on the far right, 2 icons on top. Tiles with
  hotkeys show them in a corner chip (B Bag, H Develop, J Quest). — [M] [Fextralife main-menu capture](https://static0.fextralifeimages.com/file/wherewindsmeet/e/e4/Main-menu-labeled-menu-navigation-wwm-wiki-guide-version-3-min.png)
- A later capture shows the same panel with a "Shop" group (Shop, Events,
  Draw, Battle Pass) between Character and Story, and "Lv.1: Beginner" on
  the mode bar. — [M] [Fextralife menus capture](https://static0.fextralifeimages.com/file/wherewindsmeet/8/88/Where-winds-meet-menus-where-winds-meet-wiki-guide.png)
- 18 currencies listed (Adventure Slip, Battle Pass Token, Coin, Commerce
  Coin, Cosmetic Chest, Echo Bead, Echo Jade, Essence of Earth, Essence of
  Heaven, Fourfold Coin, Harmonic Core, Harmony Charm, Jade Fish, Lingering
  Melody, Reputation, Resonating Melody, Sound Jade, Echoed Jade); Coin has
  a separate version per region. — [S] [Fextralife: Currencies](https://wherewindsmeet.wiki.fextralife.com/Currencies)
- EOG (Jun 2026): "overloaded UI" and "more than a dozen currencies" the
  game explains poorly; Mental Energy (a stamina resource) gates gear runs;
  English subtitles and menu labels "uneven". Its lowest sub-score is
  polish & localization, 8.3. — [S] [EOG review](https://eog.gg/games/where-winds-meet/review/)
- Worth Playing (launch): too many systems and activities that can
  overwhelm, with little explanation. — [S] [MeinMMO roundup](https://mein-mmo.de/en/where-winds-meet-metacritic,1536684/)
- GameRant: customisation and skill advancement lead to "menu bloat"; the
  inventory shows "exactly how to obtain or craft an item just by looking
  at it". — [S] [GameRant](https://gamerant.com/where-winds-meet-review/)
- Developer letter, 23 Nov 2025: "we've revised many translations to make
  them more idiomatic and easier to understand"; "we've improved the
  beginner tutorial". — [P] [Hearts Unite letter](https://www.wherewindsmeetgame.com/news/official/official/251123.html)
- 8 Jan 2026: "Introduced [Search] in the Bag, Achievements, and Map
  interfaces"; Bag split into Common Items and Development Materials with
  filters; dialogue Pause and Text Log; cutscene Pause; a lingering
  notification red dot fixed. — [P] [v1.2 fixes](https://www.wherewindsmeetgame.com/news/official/JAN8.html)
- 16 Apr 2026: "Streamlined the new player tutorial process"; "optimized the
  notification (red dot) rules during the early game"; "Added a Clear All
  Red Dots function"; subtitle/audio desync fixed in several cutscenes. —
  [P] [16 Apr fixes](https://www.wherewindsmeetgame.com/news/official/416update.html)
- 9 Dec 2026: clearing notification badges in private messages; and a long
  list of new interface features (Match History, Mount Wheel, nameplate
  search, Elegance Score sidebar, Co-op History, Gallery nav entry, etc.).
  — [P] [v2.5 patch notes](https://www.wherewindsmeetgame.com/news/official/BlossomsinBloomPatchNotes.html)
- Interface text is in 12 languages; full audio only in English and Chinese
  (Simplified, Traditional). — [P] [Steam store](https://store.steampowered.com/app/3564740/Where_Winds_Meet/)

### Inferences
- [I] Step counts: opening the map, bag or quests is one key on PC (M, B,
  J); anything not hotkeyed is Esc plus one tile (2 steps), and the sub-menu
  contents add a third. The complaint is less about depth than about
  breadth: 24 doors in one panel, plus nested reward claims (Sportskeeda).
- [I] The 2026 response treated symptoms (search, filters, clear-all) rather
  than cutting systems; no currency or menu was removed in any patch I read.
- Transfers (bot-checkable rules) [I]:
  - Menu destinations <= 8 at the top level; no panel with more than 8
    tiles. Assert from the menu config.
  - Currencies <= 2 (one earned coin, one rare material); progression
    tracks <= 3 (level, gear, skills). Assert from the data schema.
  - Notice badges only on items with an action the player can take now;
    at most 1 badge visible on the resting HUD; one "clear all". Assert by
    counting badge nodes.
  - No modal pop-up during free movement; toasts last <= 4 s and stack <= 2.
    Assert in a scripted 10-minute walk.
  - Every string fits its box at 1x and 1.3x text scale on a 375 pt phone.
    Assert no overflow (scrollWidth <= clientWidth).

### Gaps
- No count of distinct progression systems published by the developers;
  a precise figure needs a menu-by-menu audit.
- No player survey or official statement on pop-up frequency.

---

## 4. The first hours

### Takeaway
The game opens with a cinematic prologue (QTEs, a quick mini-boss) that
teaches bow, light attacks and martial skills by prompt, then a time skip
and character creation, then a long first chapter in Qinghe that layers
archery, Mystic Arts, double jump, air dash, the map and journal, Tai Chi,
Qi and sparring (with an offer to switch on Deflection Assist), and talents.
Free travel opens after the first chapter quest, but hand-holding is
heaviest in these hours and players report getting lost in menus.

### Cited Findings
- Prologue (Qinghe): a cinematic of Jiang carrying an infant; bow, basic
  attacks and martial arts skills taught "through on-screen prompts"; time
  skip; character creation; a choice of two aspiration talents. — [S] [Fextralife: Walkthrough](https://wherewindsmeet.wiki.fextralife.com/Walkthrough)
- Chapter 1, quest 1 "Another New Wing": archery, Mystic Arts, double
  jumps, air dashes (a broken bridge teaches the mid-air dash), the Still
  Waters archery technique, the World Map and Wulin Journal, Tai Chi
  against a bear, Qi and sparring at the Shrine with an offer to enable
  Deflection Assist, then talents, skills and attributes. After it the
  player may explore and travel; the main quest "can be followed or
  ignored". Quest 2 is "very long" (puzzles, a second Mystic Skill,
  Fellowship, Wind Sense, two bosses). — [S] [Fextralife: Walkthrough](https://wherewindsmeet.wiki.fextralife.com/Walkthrough)
- The prologue has little play: "some QTEs and a quick mini-boss fight";
  puzzle hand-holding is "most prevalent in the first few hours". — [S] [GameRant](https://gamerant.com/where-winds-meet-review/)
- New players: dismounting "is not as straightforward as it sounds" (L2 +
  Square/X; Q or Tab on PC). — [S] [Fextralife: New Player Help](https://wherewindsmeet.wiki.fextralife.com/New_Player_Help)
- Phone characters start at Story or Recommended difficulty, with Assist
  Deflection on. — [P] [Mobile Launch FAQ](https://www.wherewindsmeetgame.com/news/official/MobileFAQ.html)
- Tutorial revised twice: "improved the beginner tutorial" (Nov 2025) and
  "Streamlined the new player tutorial process" plus early-game red-dot
  rules (Apr 2026). — [P] [Nov 2025 letter](https://www.wherewindsmeetgame.com/news/official/official/251123.html); [16 Apr 2026](https://www.wherewindsmeetgame.com/news/official/416update.html)
- A commenter who played the Chinese version says the activities and menus
  were explained and not overwhelming there (one personal account). — [S] [MeinMMO comments](https://mein-mmo.de/en/where-winds-meet-metacritic,1536684/)

### Inferences
- [I] Order of introduction: attack and bow (prologue), then movement
  verbs, then map and journal, then a defensive assist, then build systems
  (talents, attributes). Menus arrive before the player has a reason to
  open most of them, which matches the "overwhelming" reports.
- Transfers (bot-checkable rules) [I]:
  - First 60 s: move, look, one attack. No menu, no currency, no pop-up.
    Assert no menu node opened and no toast shown before 60 s.
  - First 15 min: at most 4 verbs taught (move, attack, dodge or block,
    mount), one prompt at a time, each prompt cleared by doing the action.
  - The open zone is reachable within 10 minutes; nothing else gates it.
  - One new system per 20 minutes after that; no more than 3 systems
    introduced in the first hour. Assert from a tutorial-event log.
  - Mount and dismount share one key on desktop and one button on phone.

### Gaps
- When the player first owns a horse was not found.
- No timed account of the first 15 minutes or two hours from a reviewer
  was fetchable; durations above are not published.
- Steam and Reddit new-player threads could not be fetched.

---

## 5. Camera

### Takeaway
Third person, with lock-on on middle mouse, an Immersive Mode that hides the
HUD, and a photo mode with Easy and Pro dials that grew through 2026 (finer
camera parameters, drag character, tilt-shift). Default distance, field of
view and mounted camera values are not published.

### Cited Findings
- "It is played from a third-person perspective." — [S] [Wikipedia](https://en.wikipedia.org/wiki/Where_Winds_Meet)
- Lock: middle mouse; Immersive Mode F6; Snapshot F7; Photo F8; Face Mode
  F5; build mode uses scroll for camera angle and Q/E for free camera. —
  [S] [Fextralife: Controls](https://wherewindsmeet.wiki.fextralife.com/Controls)
- Photo mode on phones: a semicircular dial at the right with "Easy" and
  "Pro" halves and a shutter in the middle; a left column of four icons
  (camera, action pose, stand, add person); a top-right row of six icons. —
  [M] [App Store shot 6](https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/1e/fc/5f/1efc5fd1-5fb8-e1dc-6a29-88b045f259d7/6.jpg/1400x0w.jpg); [App Store shot 7](https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/97/5e/b7/975eb7b9-e547-cf28-3999-5799bed50281/7.jpg/1400x0w.jpg)
- Jan 2026: umbrella weapon camera "adjusted when locking onto enemies";
  Photo Studio "Finer adjustment of camera parameters and functions", Drag
  Character, Tilt-Shift Mode. — [P] [v1.2 fixes](https://www.wherewindsmeetgame.com/news/official/JAN8.html)
- Dec 2026: slow motion on monster exhaustion becomes a toggle; Photo Mode
  templates can apply visuals only. — [P] [v2.5 patch notes](https://www.wherewindsmeetgame.com/news/official/BlossomsinBloomPatchNotes.html)
- Assist Deflection: "time will slow down, and the game will activate a
  quick time event". — [S] [Fextralife: Combat](https://wherewindsmeet.wiki.fextralife.com/Combat)
- Framing: in an official on-foot shot the player spans about 0.50 H,
  centred low; in the PC menu capture about 0.49 H; in a PC combat capture
  about 0.3 H with the boss. Camera pitch looks 25-40 degrees down in
  exploration shots. — [M] [Steam shot 5](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3564740/4198704b3e41eda2f9612c39517269f74e69eb13/ss_4198704b3e41eda2f9612c39517269f74e69eb13.1920x1080.jpg); [menu capture](https://static0.fextralifeimages.com/file/wherewindsmeet/e/e4/Main-menu-labeled-menu-navigation-wwm-wiki-guide-version-3-min.png); [Combat-1](https://static0.fextralifeimages.com/file/wherewindsmeet/a/aa/Combat-1-combat-wwm-wiki-guide-min.png)

### Inferences
- [I] A close camera (player near half the screen height) suits the
  martial-arts focus but hides grassland scale; marketing shots of open
  fields pull out further.
- Transfers (bot-checkable rules) [I]:
  - Default on-foot framing puts the player at 0.25-0.35 H; mounted framing
    0.18-0.28 H with a wider FOV (+5 to +10 degrees). Assert by projecting
    the character's bounding box each frame.
  - FOV slider 60-90 degrees on desktop; phone default 5 degrees wider than
    desktop in landscape. Assert settings range.
  - Lock-on is one key / one tap and never auto-engages outside combat.
  - Photo mode hides all HUD and pauses time in solo play.

### Gaps
- No published default camera distance, FOV values, FOV slider, camera
  shake setting or mounted camera behaviour.

---

## 6. Graphics and performance

### Takeaway
Built on NetEase's in-house Messiah engine, WWM is praised for art
direction: dense tall grass that leans in wind, mist, rain and reflective
water. No developer or analyst description of how its grass, wind or
weather are made was found. The PC build asks for 130-200 GB and a GTX 1060
minimum; the phone package is about 4 GB on iOS 15+, and at launch some
real-time cutscenes were swapped for video on phones while optimisation was
"not yet perfect". No measured phone frame rates or heat figures were found.

### Cited Findings
- Engine: Messiah (NetEase in-house); development began November 2019. —
  [S] [Wikipedia](https://en.wikipedia.org/wiki/Where_Winds_Meet); [zh.wikipedia](https://zh.wikipedia.org/wiki/燕云十六声)
- PC requirements: minimum i7-7700K / Ryzen 5 1600, 16 GB RAM, GTX 1060 6 GB
  / RX 480 8 GB, 130 GB; recommended i7-10700 / Ryzen 7 3700X, 32 GB, RTX
  2070 Super / RX 6700 XT / Arc A750, 200 GB; SSD recommended; DirectX 12.
  — [P] [Steam store](https://store.steampowered.com/app/3564740/Where_Winds_Meet/)
- iOS: version 1.0.30 (10 Dec 2026), minimum iOS 15.0, store package
  4,008,698,880 bytes (about 4.0 GB). — [P] [Apple lookup API](https://itunes.apple.com/lookup?id=6472396866&country=us)
- Pre-launch size quoted as 3.7 GB. — [S] [Fextralife: Mobile](https://wherewindsmeet.wiki.fextralife.com/Where_Winds_Meet_on_Mobile)
- Phone cuts: "performance optimization for the portable mobile version is
  still ongoing and not yet perfect"; "we have temporarily replaced some
  real-time rendered cutscenes with video playback". — [P] [Mobile Launch FAQ](https://www.wherewindsmeetgame.com/news/official/MobileFAQ.html)
- "I won't pretend that Where Winds Meet looks as good on mobile as it does
  on PC or console", blamed on screen size and "technical limitations". —
  [S] [PocketGamer](https://www.pocketgamer.com/where-winds-meet/why-you-should-play-it-on-mobile/)
- Phone: "runs smoothly on even mid-range hardware"; "Frame rates are stable
  for the most part"; Game Optimization 8.5/10; no device or numbers. —
  [S] [GamingOnPhone](https://gamingonphone.com/reviews/where-winds-meet-game-review/)
- PC/PS5: graphics "manage to run on surprisingly modest specs" (GameRant);
  IGN France cited technical problems that break immersion; launch-era
  clipping, crashes and unresponsive inputs (EOG). PS5: "we're working hard
  to enhance frame rates, stability, and visual quality" (Nov 2025). — [S] [GameRant](https://gamerant.com/where-winds-meet-review/); [MeinMMO](https://mein-mmo.de/en/where-winds-meet-metacritic,1536684/); [EOG](https://eog.gg/games/where-winds-meet/review/); [P] [Nov 2025 letter](https://www.wherewindsmeetgame.com/news/official/official/251123.html)
- Rock Paper Shotgun published a launch PC-performance and best-settings
  piece that Wikipedia cites for launch problems (not fetchable here). —
  [S] [RPS](https://www.rockpapershotgun.com/where-winds-meet-pc-performance-best-settings)
- 2026 settings: XeSS frame generation added; "Scenario Graphics Settings"
  for scene and texture quality (Dec 2026); load times on hard drives
  improved (Jan 2026); a wardrobe "Boost Wind Power" preview to see clothes
  under preset wind (Jan 2026). — [P] [v2.5](https://www.wherewindsmeetgame.com/news/official/BlossomsinBloomPatchNotes.html); [v1.2](https://www.wherewindsmeetgame.com/news/official/JAN8.html)
- Grass and wind in official images: a field of waist-high bright green
  blades all leaning one way with white pampas plumes and streaks of flying
  leaves in a mounted fight; a near-camera shot with grass blades distinct
  to the horizon; grassland on rolling hills behind a river crossing. —
  [M] [App Store shot 4](https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/bf/9d/f8/bf9df8f3-dc41-63a8-d7d9-6fb7bd40f76b/4.jpg/1400x0w.jpg); [Steam shot 5](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3564740/4198704b3e41eda2f9612c39517269f74e69eb13/ss_4198704b3e41eda2f9612c39517269f74e69eb13.1920x1080.jpg); [Steam shot 7](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3564740/316bba97987bbbf02467b099c3520c799ee555ca/ss_316bba97987bbbf02467b099c3520c799ee555ca.1920x1080.jpg)
- Weather and sky in official images: low mist over a mountain town, fog
  over still water with mirror reflections, night rain with a heavy cloud
  deck, a warm low sun with long wall shadows. — [M] [Steam screenshots via API](https://store.steampowered.com/api/appdetails?appids=3564740&l=english)
- Horse: dark horse with a long loose mane and a tooled leather saddle in
  the store shot; mounts list 17 standard horses, 6 shop mounts (incl. a
  goose) and 1 boat; wild horses tamed at Stallion Ranches; mounts carry
  skills (Swift, High Speed, Water Affinity, Treasure Seeking...); the best
  mounts are sold in the shop. — [M] [App Store shot 4](https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/bf/9d/f8/bf9df8f3-dc41-63a8-d7d9-6fb7bd40f76b/4.jpg/1400x0w.jpg); [S] [Fextralife: Mounts](https://wherewindsmeet.wiki.fextralife.com/Mounts)
- Graphics praise: "a feast for the senses" (GameRant); art & sound 9.7
  (EOG); "a stunning-looking game" (PocketGamer on the mobile award). — [S] [GameRant](https://gamerant.com/where-winds-meet-review/); [EOG](https://eog.gg/games/where-winds-meet/review/); [PocketGamer](https://www.pocketgamer.com/where-winds-meet/the-game-awards-best-mobile-game/)
- Faults: mouths often do not move in speech, idle animations look
  unnatural, worn items clip. — [S] [GameRant](https://gamerant.com/where-winds-meet-review/)

### Inferences
- [I] The grass reads as one coherent wind field (all blades lean the same
  way, plumes and leaves streak in that direction), which is the effect
  worth copying; the store shots are marketing frames and may be PC
  captures even on the App Store.
- [I] Swapping cutscenes for video is a cheap, honest phone cut: it saves
  GPU and memory at the cost of download size.
- Transfers (bot-checkable rules) [I]:
  - One global wind vector drives grass sway, cloth, mane, particles and
    cloud drift; assert all wind consumers read the same uniform.
  - iPhone: 30 fps floor in grass at the default tier, 60 fps on desktop at
    the default tier; assert in a scripted ride through the densest grass.
  - Phone tier cuts grass density and draw distance first, never wind
    motion; assert sway amplitude is equal across tiers.
  - Initial download <= 50 MB before first play, streaming the rest; assert
    transferred bytes before the first frame.
  - Lip sync or a covering camera on every spoken line; idle animations on
    the horse (ear flick, head bob) so it never stands rigid.

### Gaps
- No developer or Digital Foundry-style analysis of grass, wind, weather,
  sky or water techniques was reachable.
- No measured phone frame rates, resolution scale, thermal throttling or
  battery figures; no named phone quality presets; no list of PC presets.
- No source on the horse's gait, animation or riding feel.

---

## 7. Reception

### Takeaway
Critics landed in the low 70s (Metacritic PC 72, PS5 74; OpenCritic 73,
52% recommend), praising combat, world and art, and faulting bloat, menus,
explanation, translation and launch polish. Players were warmer (Steam 86%
positive all-time, 88% recent; App Store 4.4), and the phone version ended
the year with Gamescom's and The Game Awards' Best Mobile Game. Opinion
improved over the year as patches landed, without the menu complaint ever
being fixed at the root.

### Cited Findings
- Metacritic: PS5 74 (15 critics), PC 72 (23 critics); early snapshot 71
  from 12 on 12 Nov 2025 (PC 68, PS5 75). — [S] [Metacritic via search snippet](https://legacy.prod.metacritic.com/game/pc/where-winds-meet); [MeinMMO](https://mein-mmo.de/en/where-winds-meet-metacritic,1536684/)
- OpenCritic: top critic average 73, 52% recommend, 33 reviews; GameRant 7,
  GamesRadar+ 3.5/5 ("Goofier than other open-world games, often in a
  winning way"), Hardcore Gamer 3.5/5 ("incredible highs and extreme lows"),
  Shacknews 6, PlayStation Universe 7 (F2P makes progression grindy),
  Wccftech 8.5 ("exceptional open-world experience"), COGconnected 78,
  MMORPG.com 6. — [S] [OpenCritic](https://opencritic.com/game/19677/where-winds-meet)
- IGN 6/10, faulting "kitchen-sink design" and the rough launch. — [S] [EOG summary](https://eog.gg/games/where-winds-meet/review/)
- Steam (fetched 12 Dec 2026): 86% positive of 66,166 English reviews;
  recent 88% of 2,321. — [S] [Steam store](https://store.steampowered.com/app/3564740/Where_Winds_Meet/)
- App Store 4.42 from 3,530 US ratings. — [P] [Apple lookup API](https://itunes.apple.com/lookup?id=6472396866&country=us)
- Players: Steam peak over 250,000 concurrent in week two; 15 million global
  players by Dec 2025; 100 million worldwide by Aug 2026. — [S] [Wikipedia](https://en.wikipedia.org/wiki/Where_Winds_Meet); [P via PocketGamer.biz](https://www.pocketgamer.biz/where-winds-meet-surpasses-100m-players-worldwide/)
- Awards: Steam Awards 2025 "Best Game You Suck At" nominee; D.I.C.E. Mobile
  Game of the Year nominee; Gamescom Award 2026 Best Mobile Game (won); The
  Game Awards 2026 Best Mobile Game (won, 10 Dec 2026, over Arknights:
  Endfield, Monster Hunter Outlanders, Neverness to Everness, Pokemon
  Champions). — [S] [Wikipedia](https://en.wikipedia.org/wiki/Where_Winds_Meet); [PocketGamer](https://www.pocketgamer.com/where-winds-meet/the-game-awards-best-mobile-game/)
- Best sentences went to combat and freedom: Vandal on "nearly endless
  things to do" with a Wuxia identity; Wccftech "engaging story, solid
  combat, and a lively city"; EOG "widely called the finest martial-arts
  fighting in a modern game" and "nothing you can buy changes a fight". —
  [S] [MeinMMO](https://mein-mmo.de/en/where-winds-meet-metacritic,1536684/); [OpenCritic](https://opencritic.com/game/19677/where-winds-meet); [EOG](https://eog.gg/games/where-winds-meet/review/)
- Points lost to scope and presentation: "It tries to do everything"
  (EOG); "struggles under its own grandeur" (GameRant); Worth Playing on
  unexplained systems; IGN France on polish; GameRant on bloated menus,
  crowded UI, over-direction, animation and clipping. — [S] [EOG](https://eog.gg/games/where-winds-meet/review/); [OpenCritic](https://opencritic.com/game/19677/where-winds-meet); [MeinMMO](https://mein-mmo.de/en/where-winds-meet-metacritic,1536684/); [GameRant](https://gamerant.com/where-winds-meet-review/)
- A mid-2026 re-review gave 9.5; its readers voted the verdict "Too harsh"
  150 times against "Too kind" 60. — [S] [EOG](https://eog.gg/games/where-winds-meet/review/)
- 2026 content cadence: v1.2 (Jan), Hexi chapters (Mar-Apr), Xbox (7 Jun),
  Hidden Mountain (Jul-Sep), Qingzhou (Oct), Hutuo anniversary (Nov),
  v2.5 (Dec), Jiangnan announced for 25 Dec. — [S] [Wikipedia](https://en.wikipedia.org/wiki/Where_Winds_Meet); [P] [official news](https://www.wherewindsmeetgame.com/news/)

### Inferences
- [I] The critic/player gap (73 vs 86-88%) follows the free-to-play
  pattern: critics weigh first-hours friction and bloat; players who stay
  past it reward combat and content.
- [I] The UI faults never sank the game, but they are the most consistent
  negative across critics, phone reviewers and the developers' own patch
  list.
- Transfers (bot-checkable rules) [I]:
  - Review-facing checklist: every system is explained in under 2
    sentences where it first appears; zero untranslated or overflowing
    strings; no clipping of worn items in the 10 most common poses.

### Gaps
- Metacritic user scores, Google Play's current rating and month-by-month
  Steam review trends were not fetchable.
- No aggregate exists for the phone, Xbox or console re-releases.

---

## 8. What follows for a browser game on desktop and iPhone

### Takeaway
Keep WWM's quiet resting HUD and its corner grammar (map top-left, icons
top-right, vitals bottom-centre, skills bottom-right), but give the bars
more weight, cap the phone cluster at Genshin-like size, ship layout editing
and HUD hiding on day one, and avoid WWM's breadth: two dozen menu doors, 18
currencies and red dots everywhere. Copy its single coherent wind field
across grass, cloth and mane; avoid shipping phone performance "not yet
perfect".

### Cited Findings
- WWM's own fixes point the way: search, filters, clear-all red dots,
  streamlined tutorial, fewer early red dots, phone layout editing and stick
  choice, collapsing team bar in combat. — [P] [v1.2](https://www.wherewindsmeetgame.com/news/official/JAN8.html); [16 Apr 2026](https://www.wherewindsmeetgame.com/news/official/416update.html)
- Measured element counts: desktop resting HUD about 9 groups; phone about
  17 touch targets plus minimap; Esc menu 24 doors. — [M] see sections 1-3

### Inferences
One design, two densities (all [I]):

| Element            | Desktop (resting) | Phone landscape   |
|--------------------|-------------------|-------------------|
| Compass or minimap | top-left, 0.08 W  | top-left, 0.18 H  |
| Tracker            | 1-3 lines, left   | 1 line, collapsible|
| Health + 1 bar     | bottom-centre     | top-left under map|
| Action buttons     | 4 keyed icons     | 5 + 1 context     |
| Menu button        | 1 (Esc)           | 1 (top-right)     |
| Map / photo        | keys M, P         | inside menu       |
| Total visible      | <= 6 groups       | <= 9 targets      |

Limits a bot can check:
- Menus: <= 8 top-level destinations, <= 2 levels deep, every common job
  (map, bag, quest, settings) <= 2 inputs on desktop and <= 2 taps on phone.
- Currencies <= 2; progression systems <= 3; resting badges <= 1.
- No pop-up or toast during the first 60 s; toasts <= 4 s, <= 2 stacked.
- Phone: no touch target under 44 pt except menu icons (>= 28 pt); main
  attack >= 64 pt; all inside safe areas; layout editor saves per
  orientation.
- HUD auto-fades to <= 3 groups after 5 s without combat; any input brings
  it back. Assert opacity per node over time.

Order for introducing systems:
1. Move, look (0-1 min). 2. Attack and dodge (1-5 min). 3. Call and ride
the horse (5-10 min, open zone reachable). 4. Map and tracker (10-15 min).
5. Gear (about 30 min). 6. Skills or talents (about 45-60 min). 7. Weather
and storm danger (first storm after 20 minutes of play). One new system per
20 minutes after that.

Copy from WWM: dense tall grass leaning to a shared wind vector; plumes and
leaves streaking with the gusts; mist and rain that change the light; photo
mode and an F6-style clean screen; a mount wheel for several horses.
Avoid: thin 0.007 H bars, 9-button phone clusters, guidance that cannot be
fully turned off, launch without phone layout editing, menus whose count
grows each patch, and unsynced lips on spoken lines.

### Gaps
- No direct evidence on how WWM decides HUD fade; the fade rule above is a
  recommendation, not a WWM feature.
- Phone frame-rate targets above are design targets, not measured from WWM.
