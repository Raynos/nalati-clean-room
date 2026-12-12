# Genshin Impact on phones: HUD, touch controls, menus, map, onboarding, loading (state at Version 7.2, December 2026)

Labels used on every line:
- [P] primary: HoYoverse material. That covers the App Store listing and its
  official screenshots, and patch notes as transcribed on the community wiki.
  The wiki's version pages copy the official "Other Adjustments and
  Optimizations" notes word for word, so treat them as primary-via-transcript.
- [S] secondary: press, guides, the community wiki's own descriptions,
  players.
- [M] measured by me from an image. Each measurement gives the image. I laid a
  1%/2%/5% grid over the frame. Accuracy is about +/-1% of the screen axis.
- [R] recalled from memory and not verified. These lines never appear under
  "Cited Findings".
- [I] my inference.

Research conditions. The shared web-search budget for this session ran out
before my first query. Everything below therefore comes from direct fetches of
known pages and images:
- the App Store listing and its 9 official screenshots;
- the Google Play listing (the same images);
- the Genshin, ZZZ and HSR community wikis, through the MediaWiki API, which
  gave every version page from 1.1 to 7.2;
- Interface In Game's 2020 Genshin mobile captures;
- Game8;
- GamesRadar.
I could not reach Reddit, critics' sites found only by search, or interface
critiques I could not name in advance. Where that leaves a hole, the Gaps
lines say so.

Versions and dates [P] ([App Store version history](https://apps.apple.com/us/app/genshin-impact/id1517783697)):
- 7.2 "Hour of Ruin": 3 Nov 2026 (the current version).
- 7.1: 22 Sep 2026.
- 7.0 "Everwinter Without Mercy": 11 Aug 2026. It added Snezhnaya and a
  "Third-Person Shooter" mode.
- 6.7 (named "Luna VIII"): 30 Jun 2026.
- 6.x was released as "Luna I" to "Luna VIII", starting at 6.0 in September
  2025.

Viewport used for the transfers: iPhone 17 Pro class, landscape 874 x 402 CSS
pt (insets L/R 62, bottom 21) and portrait 402 x 874 (insets top 62,
bottom 34). These numbers come from the earlier notes in ui_hud.md section 6.

---

## 1. What is on the phone screen in each state, and where

### Takeaway
The current phone HUD is sparse and stays the same across states. In the
corners:
- top-left: Paimon menu button, a round minimap 24% of screen height across,
  then Elemental Sight and Co-Op icons;
- top-right: a row of 5 to 7 small menu icons;
- bottom-centre: a thin HP bar;
- bottom-right: 5 round action buttons in a right-thumb arc. The Normal Attack
  button is about 17% of screen height across. Skill is about 12.5%. Burst,
  Jump and Sprint are about 11%, which is 44 pt on an iPhone in landscape.

No movement stick is drawn at rest, in either the 2020 or the 2026 captures.
The centre of the screen holds only:
- the pick-up list, right of centre;
- subtitles, low in the centre;
- the stamina wheel, which appears beside the character only while stamina is
  spent or refilling.

### Cited Findings

Measured layout, current build. Source: official App Store iPhone screenshots
(captures framed in art, inner game frame 1532 x 715 px, aspect 2.14:1) — [App Store listing](https://apps.apple.com/us/app/genshin-impact/id1517783697).
The three screenshots are captioned "The Harbor of Stone and Contracts"
(Liyue, at rest), "The City of Wind and Song" (combat) and "An Elysium of
Moonlight" (Nod-Krai, 6.x). Fractions are of the full game frame: x from the
left, y from the top.

| Element (2025-26) [M] | centre x | centre y | size        |
|-----------------------|----------|----------|-------------|
| Paimon menu button    | 2.7%     | 5%       | ~8% H       |
| Minimap disc          | 9.3%     | 15%      | 24% H diam. |
| Elemental Sight icon  | 15%      | 5.5%     | ~6% H       |
| Co-Op icon            | 19.3%    | 5.5%     | ~6% H       |
| Quest banner "!"      | 2.6%     | 23%      | ~6% H       |
| Top-right icon row    | 71-96%   | 5.5%     | ~5.6% H ea. |
| Ping readout          | 95%      | 10%      | ~3% H       |
| Chat bubble           | 6%       | 93%      | ~6% H       |
| HP bar (+ "Lv.")      | 42-58%   | 92-94%   | 16% W, ~1% H|
| Normal Attack         | 82.8%    | 76.7%    | 17% H diam. |
| Elemental Skill       | 75%      | 85-86%   | 12.5% H     |
| Elemental Burst       | 67.6%    | 89%      | ~11% H      |
| Jump                  | 91%      | 66-67%   | ~11% H      |
| Sprint / dash         | 91%      | 86%      | ~11% H      |

- [M] The Normal Attack button spans x 78.7% to 86.8% (8.1% of width), which
  is about 124 px out of a 715 px tall frame (17.3% of height). Its centre is
  17.2% of width from the right edge and 23.3% of height from the bottom.
  The same shot on a 16:9 screen (2020, below) gives 15.3% of height. Buttons
  therefore scale with screen height, not width.
- [M] Spacing in the cluster:
  - Jump and Sprint sit in a column at x about 91%, about 20% of height
    apart;
  - Attack sits between that column and Skill;
  - Skill and Burst run down-left along the bottom edge.

  The cluster is an arc around the Attack button. Its rightmost edge is about
  94% of width and its lowest edge about 95% of height.
- [M] The top-right row in a 7.x capture (the iPad screenshot "Sacred City of
  Ice and Pale Star") reads, left to right:
  1. Popular Miliastra Wonderlands
  2. Events (compass)
  3. Battle Pass
  4. Wish
  5. Adventurer Handbook
  6. Inventory
  7. Character

  The icons are identified by matching the 7.2 Paimon Menu tile art below.
  Older 6.x iPhone captures show 5 or 6 icons. The row has no Co-Op or Shop
  icon. Co-Op sits top-left next to the minimap, and Shop is only in the Paimon
  Menu.
- [M] None of the 9 official screenshots shows the party list. It is the
  column of four character portraits that normally sits on the right edge.
  None shows a movement stick either, and none shows the quick-use gadget
  button. These are marketing captures, so the party list was probably
  removed [I]. Do not read its absence as a design change.

Measured layout, launch build (2020, 1920 x 1080, Android v1.1, during the
"Wind-Riding Knight" quest, about 15 minutes in) — [Interface In Game: loot](https://interfaceingame.com/screenshots/genshin-impact-mobile-loot/)
- [M] Top-left:
  - Paimon at (3.7%, 5%);
  - minimap disc 23% of height across, spanning x 4.5% to 17.5%;
  - Elemental Sight at (18%, 5%);
  - quest banner at (3.7%, 23.5%).
- [M] The quest tracker is a single line, "Go to the location designated by
  Amber", at y 30.5% running from x 3% to 35%. Its text is about 2.5% of
  height. A second line, "Up 100m", gives the height difference and distance
  at y 34%.
- [M] Only 2 top-right icons are present (Inventory at 89%, Character at
  95.5%). The other menu icons had not yet been unlocked at Adventure Rank 1
  (see section 4).
- [M] One party slot is shown at the right edge, at x 88% to 99% and y 28% to
  36%: name and HP bar on the left, portrait on the right. Each slot is about
  8% of height.
- [M] Pick-up list: 3 rows stacked right of centre, at x 58% to 79% and row
  centres y 41.5%, 50% and 58.5%. Each row is a rounded pill about 7% of
  height tall and 21% of width wide, holding an item icon and a coloured name.
- [M] An "Obtained: Mora x300" toast appears on the left at x 8% to 20% and
  y 47% to 53%.
- [M] An ambient subtitle (speaker name plus 2 lines) appears bottom-centre at
  y 71% to 81%, spanning x 33% to 67%.
- [M] Action cluster with a bow character:
  - Attack at (82.8%, 76%), 15.3% of height across;
  - Jump at (92%, 65%);
  - Sprint at (92%, 86%);
  - Skill at (74%, 86%);
  - Burst, dimmed because it is not charged, at (64.5%, 89%);
  - an extra aim button with a crosshair glyph at (69.5%, 75%), about 6% of
    height.
- [M] HP bar with "Lv. 1" at x 37% to 60%, y 92%. The UID text sits at the
  bottom-right at y 98%.
- [M] No movement stick is drawn even while the character stands in the
  world.

State-by-state facts
- Stamina [S]: it is a yellow wheel to the right of the character in the
  centre of the screen. It is shown only while depleting or recharging and
  hides when full. It regenerates at 25/s after 1.5 s without stamina use.
  The base pool is 100 and the maximum is 240. — [Wiki: Stamina](https://genshin-impact.fandom.com/wiki/Stamina)
- Aiming a bow [S]: hold Normal Attack or tap the Aiming Mode button. A full
  charge takes 1.5 s. — [Wiki: Bow](https://genshin-impact.fandom.com/wiki/Bow)
  Game8 describes the touch flow: "tap the aim icon and drag the camera with
  your finger. Then tap the Attack icon to shoot." — [Game8](https://game8.co/games/Genshin-Impact/archives/297508)
- Aiming [P] 2.0: "Optimizes UI display on mobile devices upon entering Aiming
  Mode when using touchscreen controls: The 'Abandon Challenge' button is
  hidden and the text transparency of the challenge objectives is reduced."
  — [Wiki: Version 2.0](https://genshin-impact.fandom.com/wiki/Version/2.0)
- Gliding [S]: press Jump in mid-air to open the glider and press Jump again
  to close it. Skills can be cast in mid-air. — [Wiki: Gliding](https://genshin-impact.fandom.com/wiki/Gliding)
- Climbing and swimming [S]: push the stick into a wall to climb, and tap the
  lower-right button to swim faster, which costs stamina. — [Game8](https://game8.co/games/Genshin-Impact/archives/297508)
  The App Store screenshot "The Court of Water and Justice" shows underwater
  diving. The 5-button arc changes to a dive set of at least 3 visible
  buttons, and the minimap and top row are unchanged. [M]
- Talking [S]: the Paimon Menu is the pause menu. In single player it
  "pauses all simulation"; in co-op and in the Serenitea Pot it does not
  pause. — [Wiki: Paimon Menu](https://genshin-impact.fandom.com/wiki/Paimon_Menu)
- Domains [S]: the Paimon Menu "cannot be opened when in Domains, Spiral
  Abyss, and Special Story Mode". — [Wiki: Paimon Menu](https://genshin-impact.fandom.com/wiki/Paimon_Menu)
- Co-op [S]:
  - up to 4 players;
  - 2 players each field 2 characters;
  - with 3 players the host fields 2 and the others 1;
  - the Paimon Menu does not pause.

  — [Wiki: Co-Op Mode](https://genshin-impact.fandom.com/wiki/Co-Op_Mode)
- Elemental Sight [S]: toggled by "the Elemental Sight button next to the
  Minimap". It "automatically deactivates after moving a short distance". —
  [Wiki: Elemental Sight](https://genshin-impact.fandom.com/wiki/Elemental_Sight)
- The tutorial button [P], Luna II (Oct 2025): "the tutorial button will be
  permanently displayed on the right side of the mini-map on mobile devices".
  Before this it took "Paimon Menu - Archive - Tutorials". — [Wiki: Version Luna II](https://genshin-impact.fandom.com/wiki/Version/Luna_II)
  This conflicts with my measurement. The 7.x capture shows only Elemental
  Sight and Co-Op right of the minimap [M]. The button may show only when an
  unread tutorial exists, or the screenshot predates the change. Not resolved.
- Party switching [S]: the switch cooldown is 1 s. Holding a portrait opens
  Party Setup. — [Wiki: Party](https://genshin-impact.fandom.com/wiki/Party)
  [P] 2.6 added that shortcut: "tap and hold the avatar of any character to
  quickly access the Party Setup Screen". — [Wiki: Version 2.6](https://genshin-impact.fandom.com/wiki/Version/2.6)
- The only layout setting [P], 1.5: "On mobile, UI Border Offset setting has
  been added to Settings > Controls". This is a safe-area margin, not a
  layout editor. — [Wiki: Version 1.5](https://genshin-impact.fandom.com/wiki/Version/1.5)
- Hide UI [S]: Settings > Other has a "Hide UI" toggle, and Photo Mode has its
  own hide. — [Wiki: Settings](https://genshin-impact.fandom.com/wiki/Settings)

### Inferences
- [I] Element counts from the measurements:
  - exploring: 5 thumb buttons, plus 1 more for bow and catalyst-aim
    characters, plus the party column (4 tappable slots);
  - top: about 12 small tappables (Paimon, minimap, 2 icons, quest banner,
    5 to 7 menu icons);
  - bottom-left: 1 chat bubble.

  In a fight the right thumb can reach 5 or 6 buttons plus 4 party slots,
  which is up to 10 targets.
- [I] Checked against the reviewers' middle-zone rule (nothing in 30% to 70%
  of width and 22% to 75% of height), Genshin's persistent HUD complies. The
  only intruders are allowed transients:
  - the pick-up list (58% to 79% of width);
  - subtitles (y 71% to 81%);
  - the stamina wheel;
  - the quest-tracker line, which ends at 35% of width.

  The Burst button (64.5% to 68% of width) sits below 75% of height.
- [I] Recalled, unverified, use with care:
  - party slots: 4 portraits stacked on the right edge, roughly y 28% to 62%;
  - the quick-use gadget button appears above-left of the cluster once a
    gadget is equipped;
  - the floating stick ring is about 20% to 25% of height across;
  - boss HP bar at top centre with the boss name above it;
  - domain timer and objectives on the left under the minimap;
  - co-op adds player numbers and colours on the party slots and a
    text/emoji chat feed.
- Transfer, landscape (874 x 402 pt). Bot rules:
  1. The primary button's diameter is between 0.16 and 0.18 of viewport
     height (64 to 72 pt). Genshin measures 17%.
  2. Each secondary thumb button is between 0.11 and 0.125 of height, never
     under 44 pt.
  3. The primary button's centre is at x = W - (0.15 to 0.18) x W and y = H -
     (0.22 to 0.25) x H. Measure from the safe-area edge, not the glass.
  4. No drawn stick at rest. The stick appears where the touch lands in the
     left 45% of width.
  5. Minimap diameter is between 0.22 and 0.25 of height, centred within
     0.10 x W of the left safe edge and 0.15 x H of the top.
  6. The HP bar is at most 0.18 x W long, centred horizontally, with its
     centre at y >= 0.92 x H.
  7. Pick-up and interaction rows sit at x 0.58 to 0.80 of width, with at
     most 3 visible rows.
  8. Stamina is a ring next to the character, visible only while it is not
     full.
- Transfer, portrait (402 x 874). Bot rules:
  1. Keep Genshin's grammar of minimap top-left, menus top-right and buttons
     bottom-right.
  2. Scale buttons by physical size, not by height. Primary 64 to 72 pt,
     secondary at least 44 pt.
  3. All thumb buttons go in the bottom 25% of height above the 34 pt inset.
  4. Shrink the minimap to 0.22 to 0.24 of width (about 90 to 96 pt), or
     replace it with a compass strip.

### Gaps
- No in-game capture of the current (6.x/7.x) build that shows the party
  column, the stick or a boss bar. The official captures omit them, and the
  only non-marketing capture is from 2020. Interface In Game and Game UI
  Database may have newer sets, but I could not search for them.
- No stick size, dead zone or touch-area bounds from any source. The wiki
  says only that walk or run depends on "your finger's position relative to
  the center of the touchpad".
- The size of the top-icon hit areas is unknown. Glyphs are about 5.6% of
  height (about 22 pt on a 402 pt tall screen), so the visible art is below
  Apple's 28 pt menu minimum. The hit pads may be larger.

---

## 2. How the touch controls behave, and what changed over the years

### Takeaway
Genshin's touch scheme has barely changed since 2020. HoYoverse has added
camera options instead:
- split sensitivities;
- a 1 to 8 aim range;
- aim acceleration;
- gyro;
- combat auto-camera;
- default camera distance.

It has also added controller support: iOS in 1.3, Android in 5.5. Small fixes
for accidental touches followed. As of 7.2 there is still no way to move,
resize or fade the touch buttons, and no text-size option.

### Cited Findings
Camera and aim settings [S, from the Settings page] — [Wiki: Settings](https://genshin-impact.fandom.com/wiki/Settings)
- Horizontal and vertical camera sensitivity: 1 to 5.
- Aimed Shot Mode horizontal and vertical sensitivity: 1 to 8 on touch, 1 to 5
  on keyboard or controller.
- Gyro Aiming (mobile only): On or Off.
- "Mode: Walk" (mobile only): either "Use the button to switch" or Default.
- "Camera Y-Axis Resets Automatically": On or Off.
- "Combat Camera Settings": with On, "the camera will pan around automatically
  during combat to give the best cinematic view".
- "Default Camera Distance": 4.5 to 6.0, used "after combat and after
  teleporting".
- "Automatic Boat Camera Angle Correction": Yes, No, or "only active when not
  in combat".
- Mini-Map: Rotating or Fixed.
- Auto-Play Story.
- Hide UI.

Other touch behaviour
- Walk mode [S]: by default, walking or running depends on how far the finger
  sits from the centre of the touchpad. "Use button" instead "adds a small
  button on the lower right side of the screen, right above your UID". —
  [Wiki: Controls](https://genshin-impact.fandom.com/wiki/Controls)
- Gyro [S]: affects Aimed Shot Mode only. "On: You can tilt your phone to move
  the camera." — [Wiki: Controls](https://genshin-impact.fandom.com/wiki/Controls)
- Camera [S]: drag "on an empty part of the screen" to rotate; "pinching the
  screen with 2 fingers" zooms. — [Game8](https://game8.co/games/Genshin-Impact/archives/297508)
- Sprint [S]: one press is a dash, which costs 18 stamina. Holding sprints at
  18 stamina per second. Two dashes in quick succession trigger a short
  cooldown. — [Wiki: Sprinting](https://genshin-impact.fandom.com/wiki/Sprinting)
- Charged attacks [S]: performed by holding Normal Attack. — [Wiki: Normal Attack](https://genshin-impact.fandom.com/wiki/Normal_Attack)
  Skills come in tap and hold variants. The first combat quest teaches "Tap...
  to unleash Elemental Skill", then "Hold Elemental Skill". — [Wiki: Unexpected Power](https://genshin-impact.fandom.com/wiki/Unexpected_Power)
- Interact and pick up [S]: prompts appear near interactables. "Simply move
  close to an item, and tap the icon to pick it up." — [Game8](https://game8.co/games/Genshin-Impact/archives/297508)
- Lock-on [P]: an internal lock-on exists. 2.1 "optimizes the characters'
  skill to lock-on and attack the Ruin Sentinels after the Perpetual
  Mechanical Array splits". — [Wiki: Version 2.1](https://genshin-impact.fandom.com/wiki/Version/2.1)

Timeline of touch and phone changes [P, all from wiki transcripts of patch notes]
- 1.1 (Nov 2020): Combat Camera Settings and Default Camera Distance added. —
  [Version 1.1](https://genshin-impact.fandom.com/wiki/Version/1.1)
- 1.3 (Feb 2021): controller support on iOS 14+ (Xbox, DualShock 4,
  MFi pads). — [Version 1.3](https://genshin-impact.fandom.com/wiki/Version/1.3)
- 1.5 (Apr 2021):
  - mobile "UI Border Offset";
  - aimed sensitivity widened from 1-5 to 1-8, with the old 1-5 becoming the
    new 4-8;
  - "Acceleration Slider (Aimed Mode)": "the camera movement speed will change
    dynamically with the speed of your finger".

  — [Version 1.5](https://genshin-impact.fandom.com/wiki/Version/1.5)
- 1.6: "Optimizes the touch feedback of multiple UI buttons". Camera settings
  moved to Settings > Controls. — [Version 1.6](https://genshin-impact.fandom.com/wiki/Version/1.6)
- 2.0: Abandon Challenge hidden while aiming on touch. — [Version 2.0](https://genshin-impact.fandom.com/wiki/Version/2.0)
- 2.6: long-press a portrait to open Party Setup. — [Version 2.6](https://genshin-impact.fandom.com/wiki/Version/2.6)
- 3.5: "On mobile, when the interaction key in certain gameplay modes is not
  available, it is now possible to touch the corresponding area to adjust the
  viewing angle". A hidden button no longer eats camera drags. — [Version 3.5](https://genshin-impact.fandom.com/wiki/Version/3.5)
- 4.2: tappable scroll-bar shafts in Inventory, Character, Craft, Forge and
  Quest lists. — [Version 4.2](https://genshin-impact.fandom.com/wiki/Version/4.2)
- 5.5 (2025): controller support on Android (DualSense, DS4, Xbox, Elite 2). —
  [Version 5.5](https://genshin-impact.fandom.com/wiki/Version/5.5)
- Luna I, 6.0 (Sep 2025): tutorial re-prompting (section 4). — [Version Luna I](https://genshin-impact.fandom.com/wiki/Version/Luna_I)
- 6.7 (Jun 2026): "Auto Switch Control Device in Main Menu" (PC). — [Version Luna VIII](https://genshin-impact.fandom.com/wiki/Version/Luna_VIII)
- 7.0 (Aug 2026): third-person shooter gameplay. Gyro support for Android
  devices "that do not have a magnetometer". — [Version 7.0](https://genshin-impact.fandom.com/wiki/Version/7.0)
- 7.1 (Sep 2026): "after pressing the button on a touchscreen, Travelers must
  release their touch within the button area to open the corresponding
  interface", to "reduce accidental inputs". Also: "moving characters will no
  longer stop immediately upon opening" that interface. — [Version 7.1](https://genshin-impact.fandom.com/wiki/Version/7.1)
- 7.2 (Nov 2026): DualSense adaptive triggers for firearms on PC and PS5 only.
  No touch change. — [Version 7.2](https://genshin-impact.fandom.com/wiki/Version/7.2)
- What never changed [S]: "Mobile devices lack buttons to be mapped to certain
  functionality; all actions are done by tapping the screen." The only mobile
  control settings listed are sensitivity, gyro and walk mode. — [Wiki: Controls](https://genshin-impact.fandom.com/wiki/Controls)
  I searched every version page from 1.1 to 7.2 for "custom", "layout",
  "font", "text size" and "button size". I found no touch-layout editor, no
  button size or opacity option and no text-size option.
  ([version pages](https://genshin-impact.fandom.com/wiki/Version/7.2))

### Inferences
- [R] Auto-targeting: a Normal Attack turns the character toward a nearby
  enemy, favouring the stick direction and the camera view. There is no
  touch lock-on button. With Combat Camera on, the camera drifts to frame
  the fight.
- [R] There is no sprint toggle. The pick-up list needs one tap per item,
  with no "pick up all" on touch.
- [R] A fight takes 2 thumbs. Moving and pressing buttons at the same time
  leaves no thumb for the camera, so players lean on combat auto-camera or
  claw grips.
- [I] HoYoverse fixed the reported pains (accidental presses, drags eaten by
  buttons, clutter while aiming) one screen at a time. It never added a
  general layout editor. The touch layout has been a stable, unconfigurable
  contract for six years, and it is still the best-known phone action game.
- Transfer rules (landscape and portrait):
  1. A button press commits on release inside the button. A finger that
     slides off cancels. This is Genshin 7.1 behaviour.
  2. A drag that starts on a hidden or disabled button rotates the camera
     (3.5 behaviour). Bot: start a drag on a disabled button's rectangle and
     expect a camera yaw change of more than 0.
  3. Separate look sensitivity for normal and aim modes, with the aim range
     wider at the low end. Offer aim acceleration and gyro for aim only.
  4. Walk or run by stick deflection. Bot: deflection under 0.5 gives walk
     speed and deflection of 0.9 or more gives run speed.
  5. Tap Sprint to dash and hold it to sprint. No toggle needed.
  6. Combat auto-camera is on by default and can be switched off.

### Gaps
- No primary or measured numbers for the auto-target cone, range or priority
  order.
- No stick dead zone, camera-drag curve, or the time and distance that tell a
  tap from a hold.
- I could not fetch player threads about the missing layout editor or how
  people grip the phone, because search was exhausted.

---

## 3. How the menus are built for thumbs, and tap counts

### Takeaway
Most menus sit one tap from the HUD. The rest are two taps away, through the
Paimon Menu, which is a 4-column grid of large labelled tiles. Big jobs take 3
to 5 taps. The map opens from the minimap in one tap. Party Setup opens with a
long-press on a portrait. Menus are full-screen, with a list on the left,
detail on the right and the commit button at the bottom-right.

### Cited Findings
- Paimon Menu [S]: 18 tiles in the main section in 7.2:
  - Shop, Party Setup, Friends, Achievements;
  - Miliastra Shop, Popular Miliastra Wonderlands, Character, Training Guide;
  - Inventory, Quests, Map, Events;
  - Adventurer Handbook, Wish, Battle Pass, Co-Op Mode;
  - Archive, Character Archive.

  It also has a Miliastra Wonderland section, a footer (Special Event,
  Community, Version Highlights, Feedback, Survey) and a side bar (Back,
  Photo, Notices, Mail, Time, Settings, Quit). — [Wiki: Paimon Menu](https://genshin-impact.fandom.com/wiki/Paimon_Menu)
- [M] The 7.2 Paimon Menu panel is 505 x 963 px [(image)](https://static.wikia.nocookie.net/gensin-impact/images/2/25/Paimon_Menu_Version_7.2.png):
  - 4 columns;
  - tiles about 108 x 96 px, with gaps of about 9 px;
  - each tile is an icon over a 1-to-2-line label;
  - the panel holds 28 tiles in three groups, and the bottom groups scroll.

  The panel sits on the right of the screen. Paimon herself "will pop up to
  the right" and idles while the game is paused. — [Wiki](https://genshin-impact.fandom.com/wiki/Paimon_Menu)
- Unlocks [S]: "Most options in the Paimon Menu are unlocked after" the quest
  Unexpected Power. "As the player's Adventure Rank increases, more buttons
  get added." — [Wiki: Paimon Menu](https://genshin-impact.fandom.com/wiki/Paimon_Menu)
- Shortcut Wheel [S]: available on PC and controller. It can be customised
  from Adventure Rank 20, as an 8-direction wheel (Wish, Handbook, Inventory,
  Character, Map, Quests, Events, Battle Pass) or a 4-direction wheel (Wish,
  Inventory, Map, Events). — [Wiki: Shortcut Wheel](https://genshin-impact.fandom.com/wiki/Shortcut_Wheel)
  On touch, the top-right icon row does the wheel's job [I].
- Map [S]:
  - opened "by pressing the Minimap";
  - teleport by selecting a waypoint, statue or domain and pressing
    "Teleport";
  - region tabs at the bottom-right;
  - Map Settings behind a gear at the bottom-left;
  - up to 350 custom pins, each with a name and one of 7 icons (Monster,
    Quest, Star, Hunting, Collect, Mineral, Fishing), deletable in batches;
  - markers appear in tiers as you zoom (fully out, about 30%, about 70%);
  - a "Multi-Layered Map" lists underground layers on the right edge;
  - settings for Domains only, Custom Markers (added 4.6), Search for
    Players, and controller cursor sensitivity.

  — [Wiki: Map](https://genshin-impact.fandom.com/wiki/Map); [Version 4.6](https://genshin-impact.fandom.com/wiki/Version/4.6)
- NPC shop [M] (2020 capture, [Interface In Game: purchase](https://interfaceingame.com/screenshots/genshin-impact-mobile-purchase-sword/)):
  - item list on the left, rows about 11% of height tall and 30% of width
    wide;
  - detail card on the right;
  - one "Purchase" pill at the bottom-right, about 8% of height by 15% of
    width;
  - close "X" at the top-right, about 6% of height;
  - currency at the top-right.

  The cash shop has the same frame, with tabs down the left and a big
  Purchase pill on the detail card. — [Interface In Game: shop](https://interfaceingame.com/screenshots/genshin-impact-mobile-shop/)
- Quest Navigation [S]: a bindable action. Holding it shows "objective for
  this phase of the quest". — [Wiki: Controls](https://genshin-impact.fandom.com/wiki/Controls)
- Chat [S]: from the HUD chat bubble. Friends only, with 8 preset messages
  (Hello, Help, Thanks, and so on) and sticker emojis. — [Wiki: Chat](https://genshin-impact.fandom.com/wiki/Chat)

### Inferences
- Tap counts. Where a count is labelled [R], the step order is recalled.
  Where it is labelled [S/M], it is documented or seen.

| Job                          | Taps | Basis                         |
|------------------------------|------|-------------------------------|
| Open map                     | 1    | [S] minimap is the map button |
| Teleport to a waypoint       | 3    | [S] map > waypoint > Teleport |
| Open Party Setup             | 1    | [P] long-press portrait (2.6) |
| Track a quest                | 3    | [R] banner > quest > Track    |
| Set a pin                    | 3-4  | [R] map > spot > icon > Place |
| Equip a weapon               | 5    | [R] Char > Weapon > Switch >  |
|                              |      |     pick > Equip              |
| Buy at an NPC shop           | 5+   | [M/R] talk > option > item >  |
|                              |      |     Purchase > confirm        |
| Claim mail                   | 3    | [R] Paimon > Mail > Claim all |

- [I] Patterns worth copying:
  - The HUD element is also the door to its menu: the minimap opens the map,
    the quest banner opens Quests, a portrait opens Party Setup.
  - One commit button per screen, always at the bottom-right under the right
    thumb.
  - Close is always at the top-right.
  - Lists on the left are scrollable with the left thumb.
- Transfer rules:
  1. Every frequent job takes 3 taps or fewer from the HUD (open map, track
     an objective, teleport or fast-travel, open the bag, equip). Buying
     takes at most 4. Bot: count clicks from the HUD in a scripted run.
  2. Each HUD widget opens its own panel when tapped.
  3. Commit buttons are at least 44 pt tall, placed in the bottom-right 30%
     x 20% of the panel. Close is at least 44 pt, in the top-right corner.
  4. Pause menu: one grid of labelled tiles, 4 columns in landscape and 3 in
     portrait, each tile at least 72 x 64 pt. Hide tiles for systems not yet
     unlocked rather than greying them out.
  5. Opening the pause menu pauses the solo simulation (Genshin behaviour).

### Gaps
- I could not measure the current Character, Inventory or Map screens on a
  phone. The Interface In Game set is from 2020 and is missing the map and
  quest log.
- The tap counts marked [R] need a check on a device.

---

## 4. How the game teaches: the first 15 minutes, hints, and unlocks by level

### Takeaway
The opening teaches one verb per quest step. The order is:
1. follow;
2. waypoint;
3. climb;
4. swim;
5. Elemental Skill: tap, then hold;
6. Burst;
7. a second character, with switching and a bow;
8. a camp fight and a chest;
9. the glider, taught with a quick-time event.

Quest step text uses the current device's verb ("Tap..." on touch and "Press
E" on PC). The HUD starts nearly empty: at Adventure Rank 1 there are 2
top-right icons. Systems arrive by quest and Adventure Rank, from Friends at
AR2 to the card game at AR30. Since late 2025 an unread tutorial prompt comes
back the next time the player meets that mechanic.

### Cited Findings
- [S] Beat by beat:
  - "Wanderer's Trail": go to Paimon; follow Paimon (an optional Hydro Slime);
    unlock the Teleport Waypoint; go to the foot of the cliff; climb to the
    top of the rock face. — [Wiki](https://genshin-impact.fandom.com/wiki/Wanderer%27s_Trail)
  - "Bird's Eye View": follow the path; talk to and follow Paimon; swim to the
    island in Starfell Lake. Straying too far resets the step and shows
    "Return to quest point". Completing it unlocks Elemental Skill and Burst. —
    [Wiki](https://genshin-impact.fandom.com/wiki/Bird%27s_Eye_View)
  - "Unexpected Power": "Tap... to unleash Elemental Skill" against 1 Pyro
    Slime; "Hold Elemental Skill" against 2; "Use Elemental Burst" against 4.
    The Paimon Menu opens up afterwards: Party Setup, Friends, Archive,
    Notices, Mail and more. — [Wiki](https://genshin-impact.fandom.com/wiki/Unexpected_Power)
  - "Wind-Riding Knight": meet Amber and "use Amber to defeat the airborne
    slimes" (a bow and aiming). — [Wiki](https://genshin-impact.fandom.com/wiki/Wind-Riding_Knight)
  - "Going Upon the Breeze": a Hilichurl, then a camp of 3, then a chest. —
    [Wiki](https://genshin-impact.fandom.com/wiki/Going_Upon_the_Breeze)
  - "City of Freedom": Amber gives the Wind Glider, with "a short quick-time
    tutorial". — [Wiki: Wind Glider](https://genshin-impact.fandom.com/wiki/Wind_Glider)
- [S] The playable map is fenced to about half of Starfell Valley plus a few
  areas until Prologue Act I ends. — [Wiki: Map](https://genshin-impact.fandom.com/wiki/Map)
- [M] The quest step "Go to the location designated by Amber" carries a
  distance and height line ("Up 100m"). The top-right shows only Inventory
  and Character, and the party column shows 1 slot. — [Interface In Game: loot](https://interfaceingame.com/screenshots/genshin-impact-mobile-loot/)
- [S] Systems unlocked by Adventure Rank:

  | AR | System                                     |
  |----|--------------------------------------------|
  | 2  | Friends                                    |
  | 12 | Daily Commissions                          |
  | 14 | Expeditions                                |
  | 16 | Co-Op Mode, weapon domains                 |
  | 20 | Spiral Abyss, Battle Pass                  |
  | 22 | artifact domains                           |
  | 25 | Reputation                                 |
  | 28 | Serenitea Pot                              |
  | 30 | card game                                  |
  | 35 | Imaginarium Theater                        |
  | 45 | Mystic Offering                            |
  | 55 | Valiant Chronicles                         |

  — [Wiki: Adventure Rank](https://genshin-impact.fandom.com/wiki/Adventure_Rank)
- [S] Tutorials unlock when the player meets a mechanic and can be re-read.
  Each pays 30 Primogems on first view. — [Wiki: Tutorial](https://genshin-impact.fandom.com/wiki/Tutorial)
- [P] 2.6:
  - below Adventure Rank 30 the Tutorials icon "will be permanently displayed
    on the main interface";
  - a "Recently Unlocked" list keeps 5;
  - the archive remembers the reading position.

  — [Version 2.6](https://genshin-impact.fandom.com/wiki/Version/2.6)
- [P] Luna I (6.0): "If you do not read the tutorial after triggering it, and
  when you encounter the corresponding gameplay or opponents again, the
  tutorial prompt will appear once more on the main interface". Tutorials for
  the player's current location are listed first. — [Version Luna I](https://genshin-impact.fandom.com/wiki/Version/Luna_I)
  Luna VII (6.6) brought this to older tutorials. — [Version Luna VII](https://genshin-impact.fandom.com/wiki/Version/Luna_VII)
  Luna IV (6.3): tapping a tutorial prompt opens that entry, not the first in
  the list. — [Version Luna IV](https://genshin-impact.fandom.com/wiki/Version/Luna_IV)
- [P] 5.1 updated the Saurian Indwelling tutorial to explain how to get out of
  that state. 5.4 fixed tutorials that failed to trigger and made them
  trigger automatically on login. — [Version 5.1](https://genshin-impact.fandom.com/wiki/Version/5.1); [Version 5.4](https://genshin-impact.fandom.com/wiki/Version/5.4)

### Inferences
- [R] Hint format: a modal card with pictures and paged text pauses play, then
  sits in the archive. A smaller prompt card appears at the left or top for
  re-triggers. The opening cutscene is followed by a choice of twin.
- [I] The first 15 minutes cover about Wanderer's Trail through Wind-Riding
  Knight. That puts 8 verbs in about 15 minutes, each taught where it is
  needed (cliff, lake, slimes) and each tested at once against growing
  numbers (1, 2, then 4 slimes).
- Transfer: an onboarding order for a 500 m steppe zone [I]. Each verb gets
  its own place and its own quest step.
  1. Move and look (no enemies).
  2. Interact and pick up (one herb).
  3. Sprint and jump (a stream).
  4. Basic attack on 1 weak enemy.
  5. Skill, tap version on 1 enemy, then hold version on 2.
  6. Ultimate on 3 or 4.
  7. Dodge with a telegraphed attack.
  8. Map, waypoint and fast travel.
  9. Mount, bow or other systems last.
- Bot rules:
  1. At first spawn the HUD shows at most: stick on touch, the primary
     button, minimap, the quest line and 1 menu button. Every other control
     is hidden until its quest step.
  2. Prompt text names the touch verb ("Tap", "Hold") with an icon on touch
     devices, and never a keyboard key name. Bot: with `pointer: coarse`, the
     text contains no `[A-Z]` key glyph and no "Press X".
  3. An unread hint re-appears at most once per new encounter of its
     mechanic. Read hints never repeat. Every hint can be re-read in a list.
  4. Map fenced to a starter area until the first quest chain ends.

### Gaps
- No minute-by-minute timing of the opening from a recorded play-through.
- I could not see the current tutorial card layout (size and position on a
  phone).
- The twin choice and the order of the opening cutscene are recalled.

---

## 5. Title screen, loading screens, transitions

### Takeaway
Three things make Genshin's loading screen liked:
- it says one thing: a row of the 7 element symbols, which light up one by
  one as the progress bar, centred, on a plain white or black ground;
- it shows where you are going, through the destination emblem;
- it lets you tap through tips.

The title screen is the game's sky with a door in it. Its background and
music follow the device clock. Large updates get a single progress bar
(4.7), and the game pauses unrelated visuals during long downloads to save
power (5.8).

### Cited Findings
- [S] When it appears: every teleport, entering or leaving a domain, the
  start and end of cutscenes, joining co-op, entering the Serenitea Pot,
  reconnecting. It has "Icons for the seven elements... in the middle of the
  screen, at the bottom of the screen, or displayed one by one in the bottom
  right-hand corner". The background is white or black "depending on the
  in-game time". The centre icon is the destination's emblem: grey on white,
  gold on black. "Players can click anywhere on the loading screen to view
  another tip." Events may swap the element icons for other symbols. —
  [Wiki: Loading Screen](https://genshin-impact.fandom.com/wiki/Loading_Screen)
- [S] At startup the background is always white with only the element icons.
  On phones there is also the tip "Wearing headphones may improve your gaming
  experience" with a headphones icon. — [Wiki: Loading Screen](https://genshin-impact.fandom.com/wiki/Loading_Screen)
- [M] Startup load on mobile, 2020 [(Interface In Game: loading)](https://interfaceingame.com/screenshots/genshin-impact-mobile-loading/):
  - 7 icons in a row at y 50%, spanning x 33% to 66% (33% of width);
  - each icon about 7.5% of height tall;
  - 6 icons lit dark grey and the 7th pale, which means progress of about
    6/7;
  - headphones glyph at y 84%;
  - tip text centred at y 90%, about 2.5% of height;
  - UID at the bottom-right.

  The 2021 PC version is the same at 16:9 (row 37% to 63% of width, y 50%). —
  [(wiki image)](https://static.wikia.nocookie.net/gensin-impact/images/7/71/Loading_Screen_Startup.png)
- [P] HoYoverse "adds some prompts for loading screens" in nearly every
  version from 1.6 to 7.2, so tips are a live content stream. — [Version 7.2](https://genshin-impact.fandom.com/wiki/Version/7.2)
- [P] 4.7: "progress for downloading update packages..., integrating update
  packages, downloading resources, and other operations will be displayed in
  the same progress bar on mobile devices". 5.8: when these processes "are
  expected to take a long time, unrelated in-game visuals will be paused to
  reduce device power consumption". — [Version 4.7](https://genshin-impact.fandom.com/wiki/Version/4.7); [Version 5.8](https://genshin-impact.fandom.com/wiki/Version/5.8)
- [S] Login Menu: shown after the photosensitivity warning and the logos. "The
  background of the menu changes depending on the system time of the player's
  device... dawn, day, dusk, and night. The music also changes." Settings
  (graphics and audio) can be reached "after reaching the door". — [Wiki: Login Menu](https://genshin-impact.fandom.com/wiki/Login_Menu); [Wiki: Settings](https://genshin-impact.fandom.com/wiki/Settings)
  [P] 4.5 added the Settings button to the login screen "to... reduce the
  chance of abnormal crashes". — [Version 4.5](https://genshin-impact.fandom.com/wiki/Version/4.5)
- [M] Title on mobile, 2020 [(Interface In Game: start-game)](https://interfaceingame.com/screenshots/genshin-impact-mobile-start-game/):
  - a sky of pillars and clouds, with a walkway leading to the door;
  - "START GAME" at y 46%, about 6% of height, spanning x 37% to 63%;
  - "TAP TO BEGIN" at y 55%;
  - a server pill at x 35% to 65%, y 78% to 86%;
  - 2 round buttons on the right edge (notices and log-out) at x 94%, y 78%
    and 89%, about 6% of height each;
  - account name at y 93%, version string at the bottom-left.
- [S, from earlier notes] Genshin's loading tips can be tapped through. —
  [UserGuiding](https://userguiding.com/blog/preloader-design-tips-and-inspirations)

### Inferences
- [R] "Tap to begin" moves the camera along the walkway to a glowing door.
  Tapping the door flashes white into the loading screen. The element row
  fills from left to right.
- [I] Why it is liked:
  - it uses the game's own icon set, so it doubles as brand;
  - it makes no promise about time, only steps;
  - it has a calm flat ground;
  - the player controls the pace of the tips;
  - the white or black ground follows the time of day at the destination, so
    the cut is soft.
- Transfer: loading design for a browser zone [I]. A loading screen is
  required, because the review faulted "no loading screen".
  1. A flat ground (felt or sky colour) that follows the time of day at
     spawn.
  2. A centred row of N symbols (5 to 7 drawn from the zone's own motifs,
     row width 0.30 to 0.35 of the viewport's short side x 2 in landscape)
     that light up as real asset groups finish: terrain, grass, characters,
     audio, shaders.
  3. A zone emblem above the row.
  4. One tip line at y 0.88 to 0.92, at least 15 px, that changes when
     tapped.
  5. In portrait, the row goes at y 0.5 with the tip at y 0.8.
- Bot rules:
  1. The progress symbols reach 100% only when the first frame is ready.
  2. Each symbol maps to a real promise.
  3. A tap changes the tip within 100 ms.
  4. The screen fades into play in 300 to 600 ms.
  5. No loading screen longer than 10 s without a change in progress.
- Title: an in-world vista, a single "Tap to begin", a settings gear reachable
  before load. The background and music follow `Date().getHours()` in 4
  bands.

### Gaps
- No critic or player commentary was found on why the loading screen is
  liked, because search was exhausted. The "why" above is [I].
- The door sequence is recalled. I could not get a current-build title
  capture.

---

## 6. What critics and players praise and fault on phones; comparisons

### Takeaway
Reviews treat Genshin on phones as a console game that also runs well on a
phone. GamesRadar (2024, on a Galaxy S23+) calls it "some of the most and
purest fun you can have on a phone". The documented faults are physical:
- small buttons placed close together, which cause misfires (Destructoid);
- accidental inputs, which HoYoverse itself kept patching (2.0, 3.5, 7.1);
- no layout, size or text options;
- landscape only.

From the sources I could reach, the competitors that do better do so with
configurable layouts and stronger assists, not cleaner screens. Where Winds
Meet is criticised for clutter.

### Cited Findings
- [S] "Genshin Impact feels built for console and PC but also looks great and
  runs well on your mobile phone... It is quite simply some of the most and
  purest fun you can have on a phone in 2024." Reviewed on a Samsung Galaxy
  S23+. The review never mentions controls. — [GamesRadar, Austin Wood, 26 Sep 2024](https://www.gamesradar.com/games/open-world/genshin-impact-mobile-review-quite-simply-some-of-the-most-and-purest-fun-you-can-have-on-a-phone-in-2024/)
- [S, quoted in earlier notes; the page returned 403 today] Destructoid found
  the buttons "a bit too close together and small", causing accidental
  glider failures. — [Destructoid](https://www.destructoid.com/?p=260491)
- [S, earlier notes] An opinion piece credits Genshin's UI with keeping
  distraction low during exploration while keeping quick access to systems. —
  [Pixune](https://pixune.com/blog/best-examples-mobile-game-ui-design/)
- [P] HoYoverse's own fixes show the pains were known:
  - aim-mode clutter (2.0);
  - camera drags lost on a hidden button (3.5);
  - unclear touch feedback (1.6);
  - accidental opening of a build menu (7.1).

  — [Version 2.0](https://genshin-impact.fandom.com/wiki/Version/2.0); [3.5](https://genshin-impact.fandom.com/wiki/Version/3.5); [1.6](https://genshin-impact.fandom.com/wiki/Version/1.6); [7.1](https://genshin-impact.fandom.com/wiki/Version/7.1)
- [S] Accessibility settings that do exist:
  - Auto-Play Story;
  - Hide UI;
  - Dynamic Range (Limited);
  - separate volumes for music, dialogue and effects;
  - 15 interface languages and 4 voice languages;
  - recommended-attribute highlighting.

  There is no listed option for subtitle size, text size, colour-blind modes
  or button remapping on touch. — [Wiki: Settings](https://genshin-impact.fandom.com/wiki/Settings)
- [S, earlier notes] Where Winds Meet on mobile: "the UI itself can feel
  cluttered... the menus can be overwhelming". Controls and UI scored 7.5, its
  lowest category. — [GamingOnPhone](https://gamingonphone.com/reviews/where-winds-meet-game-review/)
  Rewards are hidden in nested menus. — [Sportskeeda](https://www.sportskeeda.com/esports/is-where-winds-meet-mobile-worth-playing)
- [S] Zenless Zone Zero lists "Automatic Camera Rotation" and "Manual Lock-On
  Switching Sensitivity" as options, so it has a lock-on to switch. It also
  has a PC "UI Layout Quick Switch Mode". — [ZZZ wiki: Options](https://zenless-zone-zero.fandom.com/wiki/Options)
- [S] Honkai: Star Rail is turn-based and its controls include Auto-Battle. —
  [HSR wiki: Controls](https://honkai-star-rail.fandom.com/wiki/Controls)
- [M] The current Genshin top-left and top-right icon glyphs are about 5.6% of
  height, about 22 pt on a 402 pt tall phone in landscape. That is below
  Apple's 28 pt minimum for menu controls (Apple HIG, from earlier notes:
  frequent controls at least 44 pt, menus at least 28 pt). — [Apple HIG: Game controls](https://developer.apple.com/design/human-interface-guidelines/game-controls.md)
  The hit pads may be larger than the glyphs. Not verified.

### Inferences
- [R] Low confidence, needs checking:
  - Wuthering Waves and Tower of Fantasy ship touch-layout editors (move,
    resize, opacity) and a lock-on button. Wuthering Waves also has a
    dedicated dodge button.
  - ZZZ keeps a Genshin-style arc with a large dodge and assist button.
  - Where Winds Meet ships an MMO-style editable layout with many more
    buttons.
  - Players commonly fault Genshin's small text in quest logs and artifact
    stats, notches covering the edges (hence the 1.5 border offset), and the
    phone heating up.
- [I] The lesson for this zone: Genshin wins with a few fixed buttons in the
  same place every time, plus assists (auto-face, auto-camera). It loses
  points on small art for secondary icons and on having no options.
- Transfer rules:
  1. Every tappable is at least 44 x 44 pt. Top menu icons may show 22 to
     28 pt art but need at least 44 pt hit pads that do not overlap.
  2. Offer button scale (80% to 130%), opacity (40% to 100%) and a UI border
     offset as the minimum option set. Genshin lacks these and is faulted
     for it.
  3. Text options: at least 2 sizes for dialogue and quest text, with body
     text at least 15 px on phones.
  4. Landscape is the primary layout, and portrait is supported (section 7).

### Gaps
- I could not reach critics or player threads that compare these games'
  phone layouts, because search was exhausted. Every comparison claim in
  this section without a link is [R].
- I found no accessibility review of Genshin's phone version (for example
  from Can I Play That).

---

## 7. Portrait: Genshin does not play in portrait; who does, and what a portrait layout needs

### Takeaway
Genshin is landscape only. Its listing and every official capture are 2.14:1
or 4:3 landscape [M]. The action games that work in portrait with one thumb
change the verbs, not just the layout:
- attacks are automatic or done with gestures;
- the camera is fixed or follows the target;
- everything sits in the bottom band.

A third-person portrait layout therefore needs:
- a higher, wider camera;
- auto-face and target lock;
- at most 4 thumb buttons plus gestures in the bottom 25% to 30%;
- a top band for the compass and quest, and a clear middle.

### Cited Findings
- [M] All 9 App Store screenshots are landscape (7 iPhone at 2400 x 1104 and
  2 iPad at 4:3). — [App Store](https://apps.apple.com/us/app/genshin-impact/id1517783697)
- [S, earlier notes] Every named reference is landscape-only on phones:
  Genshin, Where Winds Meet, Honkai Impact 3rd, Wuthering Waves, ZZZ and HSR.
  Portrait games are simpler one-thumb games. — [ui_hud.md section 1 sources](https://developer.apple.com/design/human-interface-guidelines/game-controls.md)
- [S, earlier notes] Sky: Children of the Light has a One-Handed Mode. — [thatgamecompany help](https://thatgamecompany.helpshift.com/hc/en/13-sky-beta/faq/375-how-do-i-get-my-character-to-move)
  Morta's Blade is an open-world RPG built for vertical, one-handed play. —
  [Game-Solver](https://game-solver.com/mortas-blade/)
  Roblox: portrait "may lend itself to one-finger interface". — [Roblox](https://create.roblox.com/docs/input/mobile)
  The Game Accessibility Guidelines recommend allowing both orientations. —
  [GAG](https://gameaccessibilityguidelines.com/allow-play-in-both-landscape-and-portrait/)

### Inferences
- [R] Portrait action games and what they change (verify before quoting):
  - Monster Hunter Now (Niantic and Capcom, 2023): third-person and portrait.
    Tap to attack, hold to charge, swipe to dodge, a tap-and-hold special. The
    camera locks onto the single monster and fights run on a timer.
  - Archero and Survivor.io style games: move with one thumb and attacks fire
    on their own. Archero fires when you stop moving.
  - Mighty DOOM: portrait twin-stick reduced to one stick, with auto-fire.
  - Diablo Immortal, Pokémon Unite and Wild Rift stay in landscape.
- [I] What a portrait third-person layout needs, for 402 x 874 pt:
  - Bands:
    - top 62 pt inset;
    - top band 62 to 150 pt: compass strip, quest line, 1 menu button;
    - world band 150 to 600 pt, with the rider framed at about 40% of
      height;
    - thumb band 600 to 840 pt.
  - Camera: fix horizontal FOV, not vertical. The camera sits higher and
    farther than in landscape. Auto-follow is strong and the target lock is
    on by default, because one thumb cannot steer the camera and fight at
    the same time.
  - Thumb band:
    - floating stick in the left half;
    - primary 64 to 72 pt at the bottom-right of the safe area;
    - 2 skills at 48 to 52 pt stacked above it;
    - 1 contextual 48 pt button to its left;
    - dodge as a swipe on the primary, not a button.

    That is at most 4 drawn thumb buttons, against the 12 the reviewers
    faulted.
  - Middle (30% to 70% of width, 22% to 75% of height, which is x 121 to 281
    and y 192 to 655): only prompts, combat text, the crosshair and the
    waypoint. Name tags are clamped above y 600.
- Bot rules for portrait:
  1. At most 4 drawn thumb buttons, all with centres at y >= 0.70 x H.
  2. Primary 64 to 72 pt, others at least 44 pt.
  3. No HUD rectangle intersects the middle box except the allowed types.
  4. A one-thumb play test (stick plus primary only) can finish the first
     quest chain.

### Gaps
- No primary source for Monster Hunter Now's portrait controls. It is
  recalled, and a fetch is needed.
- I found no third-person action game with free camera and manual combat
  that critics praise in portrait. Earlier notes found none either.

---

## 8. What follows for an iPhone browser game, landscape and portrait

### Takeaway
Copy Genshin's skeleton and proportions in landscape:
- minimap top-left at 24% of height;
- small menu row top-right;
- HP bottom-centre;
- primary 17% of height at (83%, 77%);
- 4 secondaries about 11% to 12.5% of height in an arc.

Fix what Genshin is faulted for:
- 44 pt hit pads on the top icons;
- scale, opacity and border options;
- text size;
- touch verbs in prompts;
- a real loading screen;
- a deliberate portrait mode.

### Cited Findings
- Basis: the measured Genshin layout in section 1 — [App Store captures](https://apps.apple.com/us/app/genshin-impact/id1517783697); [Interface In Game](https://interfaceingame.com/screenshots/genshin-impact-mobile-loot/)
- Reviewers' rule from the brief: at most 7 thumb buttons; primary about 18%
  of landscape height; others at least 44 pt; centre clear. Genshin's
  measured primary is 17% of height and its secondaries are 11% (= 44 pt at
  402 pt). [M]

### Inferences
Landscape rest state (874 x 402 pt, safe frame x 62 to 812, y 0 to 381).
All [I], with proportions taken from [M]:

| Element      | Centre (pt)   | Size           | Shown when          |
|--------------|---------------|----------------|---------------------|
| Menu button  | 82, 22        | 32 art, 44 hit | always              |
| Minimap      | 120, 62       | 96 diameter    | always (60% alpha)  |
| Quest line   | 70-300, 122   | 15 px, 1 line  | objective tracked   |
| Menu icons   | 640-790, 22   | 3-4, 26 art,   | always              |
|              |               | 44 hit         |                     |
| Primary      | 724, 308      | 68             | always              |
| Jump         | 790, 266      | 46             | always              |
| HP bar       | 437, 372      | 150 x 6        | not full / combat   |
| Stick        | at touch      | 110 base       | while touched       |

Landscape fight state: the rest-state elements plus the following.

| Element      | Centre (pt)   | Size           | Shown when          |
|--------------|---------------|----------------|---------------------|
| Skill 1      | 652, 344      | 50             | in combat           |
| Skill 2/ult  | 590, 358      | 46             | charged: pulse      |
| Dodge        | 790, 344      | 46             | in combat           |
| Target ring  | on target     | world-space    | lock active         |
| Boss bar     | 437, 30       | 300 x 6        | boss only           |
| Stamina ring | beside rider  | 28             | not full            |

- Counts: 2 thumb buttons at rest (primary and jump) and 5 in a fight
  (primary, jump, skill, ultimate, dodge). An optional bow button makes 6 and
  a contextual action makes 7, which is the maximum.
- Middle-screen rule (both orientations): the box x 0.30 to 0.70 W, y 0.22 to
  0.75 H holds only world-anchored prompts, combat numbers, the crosshair,
  waypoint markers, the stamina ring and transient pick-up rows. Pick-up rows
  go at x 0.58 to 0.80 W, as in Genshin, with at most 3 rows. Banners never
  stack: at most 1 toast, which queues the others.
- Tap budget:
  - map, bag and journal: 1 tap each;
  - track an objective: at most 3;
  - fast travel: at most 3;
  - equip: at most 4;
  - buy: at most 4;
  - close: 1 tap, always top-right.
- Onboarding order: section 4. HUD elements appear with the quest step that
  teaches them.
- Loading: section 5. Element-style symbol row, zone emblem, a tip that
  changes on tap, a time-of-day background, and a 300 to 600 ms fade to play.
- Portrait: section 7 (at most 4 drawn thumb buttons, a top band, a clear
  middle, auto-follow).
- Desktop: the same skeleton. Prompts show key names only when the last input
  was the keyboard. Genshin's PC and mobile builds share the layout and swap
  glyphs ([S]: [Game8 key list](https://game8.co/games/Genshin-Impact/archives/297508)).
- A bot checklist summary:
  1. Number of visible thumb buttons is at most 7 in landscape and at most 4
     in portrait.
  2. The primary's diameter divided by the short side of the viewport is
     between 0.16 and 0.18 in landscape. The primary is 64 to 72 pt in
     portrait.
  3. Every tappable's hit rectangle is at least 44 x 44 pt, and no two
     overlap.
  4. In the middle box, the only elements are of the allowed types.
  5. At first spawn, the HUD has at most 5 elements visible.
  6. Prompt text has no key names when `pointer: coarse`.
  7. A loading screen exists, its progress is monotonic, and a tap changes
     the tip.
  8. The scripted tap counts meet the tap budget.

### Gaps
- The pt layout tables are my proposal. They scale Genshin's measured
  fractions to the safe frame but have not been tested on a device.
- Stick size, the auto-target cone and camera curves are still unsourced for
  Genshin (see section 2). Use the values in game_feel.md section 5 as
  placeholders.
