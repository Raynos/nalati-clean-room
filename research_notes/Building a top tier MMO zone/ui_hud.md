# UI and HUD for an action MMO zone: phone portrait, phone landscape, desktop

Scope: HUD, menus, loading/title, dialogue, touch ergonomics, iOS Safari
specifics and desktop conventions, built as HTML/CSS over a WebGL canvas.
Combat feel, zone design, rendering and agent process are out of scope.

Source-quality note for the writer: official platform documents (Apple HIG,
Xbox Accessibility Guidelines, WebKit blog) were read in full and are the
backbone of the numeric rules. Per-game HUD layouts were hard to source:
fan wikis returned 402/403, Game UI Database is a JS-only site that would
not fetch, and most search hits were guides, not teardowns. Where a layout
below comes from the researcher's own recollection of the games rather than
a fetched source, it is put under Inferences and marked "recollection,
verify against screenshots". Sizes in px for reference games are estimates.

Device assumptions used in the arithmetic (NOT re-verified this session):
iPhone 17 Pro is a 6.3 inch, ~460 ppi, devicePixelRatio 3 phone with a CSS
viewport of about 402 x 874 pt, the same as the 16 Pro. Treat these as
placeholders until measured on the device.

---

## 1. Reference HUDs, element by element, per form factor (and who uses portrait)

### Takeaway
Every named reference (Genshin, Where Winds Meet, Honkai Impact 3rd, Wuthering
Waves, ZZZ, HSR) is landscape-only on phones; real-time action with a camera
has stayed two-thumb landscape, and portrait is used by simpler one-thumb
games. The shared landscape grammar, which Apple's HIG now writes down, is:
floating move stick on the left half, camera drag on the right half, a
cluster of 4 to 6 action buttons in a right-thumb arc, small menu icons along
the top, minimap top-left. The desktop references split into "MMO dense"
(GW2, FFXIV, BDO: hotbars bottom-centre, minimap corner, movable/scalable
widgets) and "cinematic quiet" (Elden Ring, Ghost of Tsushima, BotW Pro HUD,
Crimson Desert's options: HUD auto-hides, compass on top, vitals only when
relevant).

### Cited Findings

Platform-level layout grammar (applies to all landscape references)
- Apple HIG (Game controls, updated June 2025): place frequently used buttons
  near the thumb, "avoiding the circular regions where players expect
  movement and camera input to happen"; "Place secondary controls, like
  menus, at the top of the screen"; do not overlap the Home indicator or
  Dynamic Island. The page includes a landscape iPhone heat map of ideal
  placement. — [Apple HIG: Game controls](https://developer.apple.com/design/human-interface-guidelines/game-controls.md)
- Apple HIG: players expect movement on the left side and camera on the
  right; "show a virtual thumbstick wherever the player lands their thumb
  instead of a static thumbstick position"; "use direct touch to pan the
  camera instead of a virtual thumbstick"; use as large an input area as
  possible for both. — [Apple HIG: Game controls](https://developer.apple.com/design/human-interface-guidelines/game-controls.md)
- Apple HIG: frequently used controls at least 44x44 pt, less important ones
  such as menus at least 28x28 pt. — [Apple HIG: Game controls](https://developer.apple.com/design/human-interface-guidelines/game-controls.md)
- Apple HIG: "consider hiding movement controls until a player touches the
  screen"; hide controls when an action is not available. — [Apple HIG: Game controls](https://developer.apple.com/design/human-interface-guidelines/game-controls.md)

Genshin Impact (mobile landscape and PC)
- Genshin mobile on-screen functions: movement joystick, Elemental Burst,
  Elemental Skill, Normal Attack, Jump/Glide, Sprint, plus top-of-screen menu
  shortcuts for Events, Battle Pass, Wishes, Adventurer Handbook, Inventory,
  Character, Co-op, an Elemental Sight (focus) button, Main (Paimon) menu and
  Story Quest log. The source's numbered callouts map to an image, so it gives
  no positions. It also says (launch-era article) that players could not move
  on-screen buttons; it lists camera sensitivity, gyro aiming and walk/run
  mode as settings. — [TouchTapPlay: Genshin mobile controls](https://www.touchtapplay.com/genshin-impact-mobile-controls-and-settings/)
- Genshin's mobile review in GamesRadar (2024) headline: "quite simply some
  of the most and purest fun you can have on a phone in 2024". — [GamesRadar](https://gamesradar.com/games/open-world/genshin-impact-mobile-review-quite-simply-some-of-the-most-and-purest-fun-you-can-have-on-a-phone-in-2024)
- An opinion review credits Genshin's UI with minimising distraction during
  exploration while keeping quick access to systems. — [Pixune: best mobile game UI 2026](https://pixune.com/blog/best-examples-mobile-game-ui-design/)
- PocketGamer.biz notes Genshin uses distinct visual metaphors for its menus
  (spellbook-style on mobile, star maps on console, as the article puts it). — [PocketGamer.biz](https://www.pocketgamer.biz/the-magic-that-makes-mobile-ui-look-good-and-feel-great)
- On PC the "\" key hides the whole HUD (photo/clean mode). — [Sportskeeda: hide UI in Genshin](https://www.sportskeeda.com/esports/how-hide-ui-genshin-impact)
- Map quest markers: orange diamond = next quest step; banner with "!" =
  available/tracked quest. — [DoubleXP icon guide](https://doublexp.com/guides/all-genshin-impact-icons-and-meanings)

Where Winds Meet (iOS, 2025)
- GamingOnPhone: "the UI has been adapted well for touch controls", combat
  inputs feel "accurate and responsive", but "the UI itself can feel
  cluttered... With so many systems and buttons on a small screen, the menus
  can be overwhelming"; "Controls and UI" scored 7.5, its lowest category;
  performance praised as smooth on mid-range phones. — [GamingOnPhone review](https://gamingonphone.com/reviews/where-winds-meet-game-review/)
- Sportskeeda calls the UI the biggest drawback on mobile: rewards unlock
  inside nested menus, sub-menus and even chat windows. — [Sportskeeda](https://www.sportskeeda.com/esports/is-where-winds-meet-mobile-worth-playing)
- App Store reviewers describe the interface as maze-like; one December 2025
  review says controller support was removed on mobile. — [App Store reviews](https://apps.apple.com/us/app/where-winds-meet/id6472396866?see-all=reviews&platform=iphone)
- GameRant (not mobile-specific): single-player lets you choose how much map
  and HUD information is shown, but even the least busy setting still
  over-directs and over-explains. — [GameRant review](https://gamerant.com/where-winds-meet-review/)
- No fetched source described WWM's mobile button positions or sizes.

Crimson Desert (2026; PC/console)
- HUD elements per a guide: Health, Stamina (runic segments, each about one
  dodge) and Spirit bars sit near the character model rather than in a
  corner, moving to bottom-centre in first person; buff/status icons next to
  the health bar; compass across the top (gold/white diamonds for
  objectives, crossed swords for nearby combat, camp and horse icons);
  enemy health, colour-coded difficulty, stagger bar and elemental weakness
  appear at the top on lock-on, with an Enemy Health Bars setting of
  "lock-on only" or "always visible"; minimap in a bottom corner (quest "!",
  vendor icons, red/green dots); quest tracker side panel that can be
  minimised; floating damage numbers (toggle); notification popups such as
  "New Skill Available", "Trust Changed", "Bounty Placed". Global HUD
  Opacity slider and HUD Scale. Full map: up to 10 custom pins and a quest
  filter. — [Dexora: Crimson Desert HUD guide](https://dexora.gg/crimson-desert/guides/ui-guide/)
- A Steam discussion says the inability to fully disable the minimap and
  quest tracking is a major gripe and asks for "Always On / Dynamic / Always
  Off" plus a dynamic HUD where info "appears for 3-5 seconds when needed and
  then fades". Guides say the minimap can be hidden; the exact scope of the
  toggle is in conflict between these sources. — [Steam discussion](https://steamcommunity.com/app/3321460/discussions/0/573791755377388666/); [Dexora](https://dexora.gg/crimson-desert/guides/ui-guide/)
- By default all active quest markers show on the map at once, creating
  clutter with many quests active. — [GamingProMax HUD guide](https://gamingpromax.com/crimson-desert-hud-explained/)
- Popular PC mods remove clutter and the minimap ("Immersive HUD"), or add
  minimap placement options and optional fading ("Classic HUD Continued");
  the HUD is built from 17 CSS files, per a modding guide. — [Nexus: Immersive HUD](https://www.nexusmods.com/crimsondesert/mods/2633); [Nexus: Classic HUD Continued](https://www.nexusmods.com/crimsondesert/mods/3489?tab=posts); [Nexus: HUD elements guide](https://www.nexusmods.com/crimsondesert/mods/3788)

Guild Wars 2 (desktop)
- Skill bar uses keys 1 to 0: slots 1-5 weapon skills (unlocked by leveling),
  6-0 heal/utility/elite; a profession mechanic bar sits above the weapon
  skills; a red line under a skill icon shows the target is out of range. — [GW2 Wiki: Skill bar](https://wiki.guildwars2.com/wiki/Skill_bar)
- Position and size of some HUD elements can be changed; the compass
  (minimap) can be swapped with the top-right elements. — [GW2 Wiki search snippet: Skill bar / UI](https://wiki.guildwars2.com/wiki/Skill_bar)

Final Fantasy XIV (desktop)
- Minimap sits top-right by default. Party list (own character always on
  top), hotbars, target bar, duty list (active quest titles/objectives), log
  window (chat), parameter bar (HP, MP/CP/GP, EXP), enmity list, progress
  (cast) bar. HUD Layout mode: drag each element with the mouse, save layouts
  into numbered slots (four base slots to copy from), scale per element
  (Ctrl+Home cycles sizes), toggle each element off, and adjust transparency
  of most elements. — [FFXIV Console Games Wiki: GUI](https://ffxiv.consolegameswiki.com/wiki/Graphical_user_interface)

Elden Ring (desktop/console)
- Elements: HP, FP and Stamina gauges, status icons, compass (direction,
  rune-drop location, landmarks), enemy HP, lock-on marker, equipment slots
  (right/left hand, sorcery, item with next item shown), action dialog,
  status gauges, rune counter. With HUD set to Auto, the HUD hides itself
  except the compass; Triangle/Y shows it temporarily. Stamina is not used
  outside combat. The wiki gives no positions. — [Elden Ring wiki.gg: HUD](https://eldenring.wiki.gg/wiki/HUD)
- A UX article says the health bar and equipment only show when prompted
  or when facing an enemy. — [UX Collective: UX and UI of Elden Ring](https://uxdesign.cc/the-ux-and-ui-of-elden-ring-42036ad0e24c)
- A devlog places the vitals in the top-RIGHT corner and the boss name/bar
  at the bottom; this conflicts with the researcher's recollection (top-left;
  see Inferences). — [itch.io devlog](https://bushy2.itch.io/a1-skill-development/devlog/812196/other-games-uis)

Breath of the Wild (Pro HUD)
- Normal HUD: temperature, time of day, quest objective, noise meter,
  minimap. Pro HUD leaves mainly the hearts, and "occasionally conveys other
  pertinent information". — [Kotaku](https://kotaku.com/if-you-re-playing-zelda-breath-of-the-wild-turn-off-t-1792734400)
- Pre-release reports: Pro HUD strips minimap, temperature gauge and sound
  indicator (and D-pad mapping display); the sources disagree slightly on
  the full list. — [Shacknews](https://shacknews.com/article/98914/zelda-breath-of-the-wild-hud-pro-mode-gives-you-a-sparse-ui); [Wccftech](https://wccftech.com/zelda-breath-of-the-wild-pro-hud/)
- The Sheikah Sensor's beeps can stay on under Pro HUD, so a sound cue
  replaces a gauge. — [Vice](https://vice.com/en/article/breath-of-the-wild-is-better-when-you-turn-off-everything-trying-to-help-you)

Ghost of Tsushima (minimal HUD) — detail in section 3
- Sucker Punch avoided UI wherever possible, including the minimap; heavy HUD
  was judged a distraction, especially in story moments; overhead alert icons
  and compass colour changes were considered distracting. — [GCORES notes on Parker Hamilton's GDC 2021 talk](https://www.gcores.com/articles/168695)

Portrait play
- Game Accessibility Guidelines include "Allow play in both landscape and
  portrait". — [GAG](https://gameaccessibilityguidelines.com/allow-play-in-both-landscape-and-portrait/)
- Roblox's input docs: landscape is best with two thumbs, portrait "may lend
  itself to one-finger interface". — [Roblox: mobile input](https://create.roblox.com/docs/input/mobile)
- Sky: Children of the Light ships a separate One-Handed Mode alongside two
  two-handed modes. — [thatgamecompany help](https://thatgamecompany.helpshift.com/hc/en/13-sky-beta/faq/375-how-do-i-get-my-character-to-move)
- Morta's Blade is a single-player open-world RPG designed for vertical,
  one-handed play; Dragon Quest phone ports chose portrait; Clash Royale is
  portrait and one-handed by design. — [Game-Solver: Morta's Blade](https://game-solver.com/mortas-blade/); [Siliconera](https://www.siliconera.com/?p=356469); [PocketGamer.biz](https://www.pocketgamer.biz/how-portrait-mode-trumped-tablet-first-gaming)
- RF Online Next (MMORPG) is landscape only; one-handed play is only viable
  for auto-battle farming, not PvP or bosses (unofficial guide, treat with
  caution). — [RF Online Next controls guide](https://rf-online-next.pages.dev/controls/mobile-controls/)

### Inferences
Layouts below are recollection unless a citation is attached; verify each
against current screenshots (Game UI Database has full-res captures of most
of these games) before copying exact positions.

- Genshin mobile landscape (recollection, verify): Paimon menu button at the
  far top-left with a circular minimap (about 22-25% of screen height) just
  right of/below it; tracked quest name + distance under the minimap; a row
  of about 6-8 small round menu icons across the top-right; 4 party
  portraits stacked vertically on the right edge at mid height; Normal
  Attack is the largest button (about 1.5x the others) at bottom-right, with
  Skill to its left, Burst above-left, Jump to its right/above and Sprint
  below; joystick floats in the bottom-left quadrant; HP bar with level sits
  bottom-centre; stamina is a ring next to the character that appears only
  while it is being spent. Chat is a small bubble near bottom-left.
- Genshin PC (recollection): same skeleton; party list on the right with
  number keys 1-4, E/Q skill icons bottom-right, HP bottom-centre, key glyph
  on every interactable prompt (F). The PC and mobile builds share one layout
  logic and only swap glyphs for icons, which is the pattern to copy (fixes
  V1's "keyboard words on touch").
- Honkai Impact 3rd (recollection, low confidence): landscape only; attack
  is the big bottom-right button with Evade, Weapon Skill and Ultimate around
  it; teammate switch portraits on the right side; boss bar top-centre. No
  fetched source.
- Wuthering Waves / ZZZ (recollection, low confidence): follow the Genshin
  skeleton (minimap top-left, party right, attack cluster bottom-right) with
  more aggressive combat-only elements (resonance/energy gauges near the
  attack cluster, boss bar top-centre). No fetched source.
- Honkai Star Rail menus (recollection): the main menu is a radial/grid of
  large icon tiles over a blurred, still-running world; messages appear in an
  in-universe phone UI. Copy the idea, not the art: menus that sit over a
  blurred, dimmed live world feel premium and keep context.
- GW2 desktop (recollection, high confidence): health orb bottom-centre
  between weapon skills (left) and utility skills (right), endurance arc
  above the orb, profession mechanic above the bar; minimap bottom-right;
  chat bottom-left; party frames top-left; target frame top-centre; menu
  icons top-left; content guide and quest tracker on the right edge.
- BDO desktop (recollection, medium confidence): minimap top-right with the
  quest widget under it on the right edge; skill quickslot bar with HP/MP
  bottom-centre; chat bottom-left; menu (Esc) is a big grid of icons. BDO is
  the cautionary "dense" end of the scale. No fetched source.
- Elden Ring (recollection, high confidence; conflicts with the itch.io
  devlog): HP/FP/stamina stacked bars top-left; equipment "D-pad cross"
  bottom-left; rune count bottom-right; compass top-centre; boss name and a
  wide bar bottom-centre; enemy bars float over enemies.
- For this zone, the best fit is the Genshin skeleton in landscape, the
  Elden Ring/Ghost "auto-hide" philosophy at rest, and the FFXIV/Crimson
  Desert customisation set (opacity, scale, per-element toggles) as options.

Proposed landscape layout (inference; iPhone 17 Pro, CSS px, assumes
874 x 402 viewport and landscape insets L/R 62, bottom 21 from section 6):
- Safe frame: left/right 62, top max(12, inset) (20 recommended, see the
  phantom top dead zone in section 6), bottom 21. Usable about 750 x 360.
- Top-left: minimap disc 88-96 px diameter, with zone name and compass
  letter on its rim; quest tracker below it, one line of 15-16 px text plus
  a 12-13 px distance, max 2 objectives.
- Top-right: 3-4 menu icons at 36-40 px (Apple minimum for menus is 28 pt;
  pad hit area to 44), 8 px gaps: Map, Bag, Journal, Pause.
- Right-thumb cluster, anchored about 24 px from safe right edge and 24 px
  from safe bottom: Attack 76-84 px circle; three skills 56-60 px in an arc
  at radius ~95 px from Attack centre; dodge 56 px; contextual action
  (Talk/Mount/Gather) appears as a 60 px button on the arc only when
  available. At rest (no enemy, no prompt): Attack and Jump only, at 60%
  opacity.
- Left half: invisible floating stick zone (whole bottom-left quadrant up to
  ~45% width); the stick base (100-120 px) appears under the thumb and fades
  1 s after release.
- Right half outside buttons: camera drag.
- Bottom-centre: HP (and stamina) bar 180-220 px wide x 8-10 px, shown only
  when not full or in combat.
- Party/companion portraits (if any): right edge, mid height, 44 px each.

Proposed portrait layout (inference; 402 x 874 viewport, insets T 62, B 34):
- Portrait should be a deliberate "travel and one-thumb" mode, not a squeezed
  landscape: the world view occupies the upper ~60% (camera framed higher so
  the rider sits at ~40% height), controls live in the bottom ~40% where one
  thumb reaches.
- Top band (under 62 px inset): compass strip 28-32 px tall across the full
  width instead of a minimap (a disc steals too much of a narrow view),
  with a 32 px menu button at top-right.
- Quest line under the compass: 1 line, 15 px.
- Bottom 40%: floating move stick on the left 50%; attack 72 px at the
  bottom-right corner of the safe area, two skills 52-56 px stacked above
  it, a contextual action 56 px to its left. Tap-to-move/tap-to-target on the
  world view as an alternative so one thumb can play.
- No elements in the middle 60% except world-anchored name tags and
  prompts, which must be clamped to stay above the control band (fixes V1's
  name tags under thumb buttons).

### Gaps
- No fetched source gave precise positions or px sizes for Genshin, WWM,
  HI3, Wuthering Waves, ZZZ, HSR or BDO. Game UI Database
  (gameuidatabase.com) would not render via fetch; a human pass with
  screenshots is needed to confirm the recollected layouts.
- I found no action MMO with full manual combat in portrait; whether any
  Chinese/Japanese titles do this was not established.
- No thumb-reach study with mm numbers for a 6.3 inch phone was found
  (Steven Hoober's work is the usual source; not fetched).

---

## 2. Quiet HUD: show/hide rules, notifications, damage numbers, plates, boss bars

### Takeaway
The pattern every modern reference converges on: at rest the screen shows
almost nothing (compass or minimap, maybe the quest line); vitals appear
when they change or in combat; enemy detail appears on lock-on; buttons
appear when their action is possible; and everything has an opacity/scale
setting. Players actively punish HUDs that cannot be quieted (Crimson Desert
minimap complaints and mods; WWM clutter).

### Cited Findings
- Elden Ring "Auto" HUD hides all but the compass, and a button press brings
  it back temporarily. — [Elden Ring wiki.gg](https://eldenring.wiki.gg/wiki/HUD)
- Elden Ring shows health and equipment only when prompted or facing an
  enemy. — [UX Collective](https://uxdesign.cc/the-ux-and-ui-of-elden-ring-42036ad0e24c)
- BotW Pro HUD leaves mainly hearts; sound can replace a visual gauge
  (sensor beeps). — [Kotaku](https://kotaku.com/if-you-re-playing-zelda-breath-of-the-wild-turn-off-t-1792734400); [Vice](https://vice.com/en/article/breath-of-the-wild-is-better-when-you-turn-off-everything-trying-to-help-you)
- Crimson Desert: enemy health bars "lock-on only" or "always visible";
  damage numbers toggle; global HUD Opacity and HUD Scale. — [Dexora](https://dexora.gg/crimson-desert/guides/ui-guide/)
- Crimson Desert players ask for "Always On / Dynamic / Always Off" and a
  dynamic HUD where information shows for 3-5 s when needed then fades. — [Steam discussion](https://steamcommunity.com/app/3321460/discussions/0/573791755377388666/)
- Ghost of Tsushima's team found overhead alert icons and compass colour
  shifts for enemy awareness distracting. — [GCORES](https://www.gcores.com/articles/168695)
- Apple HIG: hide controls when not available or relevant; hide the movement
  stick until touched; combine actions into one control (tap vs touch-and-
  hold for a powered version; walk/sprint on one control). — [Apple HIG: Game controls](https://developer.apple.com/design/human-interface-guidelines/game-controls.md)
- Apple HIG: always include visible and tactile press states (a glow visible
  around the finger), combined with sound and haptics. — [Apple HIG: Game controls](https://developer.apple.com/design/human-interface-guidelines/game-controls.md)
- Apple HIG: use symbols that show the action (a weapon for attack), not
  controller names like A, X, R1. — [Apple HIG: Game controls](https://developer.apple.com/design/human-interface-guidelines/game-controls.md)
- Level-gap colours (WoW "con" system): grey = far below, no XP; green =
  lower; yellow = within 2 levels either way; orange = 3-4 above; red = more
  than 4 above; skull = 10 or more above (page marked partly out of date;
  thresholds vary by patch). — [Warcraft Wiki: Level squish](https://warcraft.wiki.gg/wiki/Level_squish); [Warcraft Wiki: Mob difficulty colors](https://warcraft.wiki.gg/wiki/Mob_difficulty_colors)
- Crimson Desert's lock-on panel shows a colour-coded difficulty indicator,
  stagger bar and elemental weakness icons (a modern analogue). — [Dexora](https://dexora.gg/crimson-desert/guides/ui-guide/)
- GW2 marks out-of-range skills with a red line under the icon, rather than
  greying the whole button. — [GW2 Wiki: Skill bar](https://wiki.guildwars2.com/wiki/Skill_bar)
- XAG 101: toasts, error messages and notifications must follow the player's
  text size, weight and contrast settings. — [XAG 101](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/101)
- XAG 101: in-world text (prompts like "Collect") gets a black outline to
  stay readable over any background (Fenyx example). — [XAG 101](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/101)

### Inferences
State machine to build (inference from the sources above):
- EXPLORE (default): compass/minimap at 85% opacity, one quest line, no
  vitals, Attack + Jump only (60% opacity). Stick hidden until touched.
- ALERT (enemy within ~25 m or aggro): vitals fade in over 150 ms; skills
  fade in; nearest enemy plates appear.
- COMBAT (damage dealt or taken in last ~6 s): full combat cluster, boss
  bar if a boss, damage numbers on.
- After 6-8 s with no damage and HP full: back to EXPLORE over 400-600 ms.
- MENU/DIALOGUE/CUTSCENE: hide all gameplay HUD; the toast queue pauses.
- Vitals rule: show while HP < 100% or in combat, plus 3 s after any change;
  fade when full (the Elden Ring / Crimson "dynamic" pattern).
- Buttons at rest: 2 on touch (Attack, Jump), contextual action only when an
  interactable is in range. Target: never more than 7 touch buttons
  visible at once in combat, including menus.

Notifications (inference; no source gave numbers):
- One toast on screen at a time, FIFO queue, dedupe identical messages
  (merge "+1 Wool" x5 into "+5 Wool"), priority lanes: (1) quest
  complete / level up as a centred banner 2.5-3.5 s; (2) quest step / item
  as a slide-in under the quest tracker 2-2.5 s; (3) minor pickups as a
  small feed at the right edge with max 3 lines, each 1.5 s.
- Toasts never cover the action cluster or the centre third.
- Damage numbers: 1 per hit, rising 30-40 px and fading in 600-800 ms;
  crits larger (1.4x) and a warm colour; player damage taken in red near the
  HP bar, not over the enemy; cap at ~6 numbers visible, merge rapid hits.
  Provide an off toggle (Crimson Desert does).
- Enemy plates: show name + bar only for enemies in combat or targeted;
  level-gap colour on the name or level badge, grey/green/yellow/orange/red
  as in WoW, paired with a shape/icon so colour is not the only cue (Apple
  HIG: do not rely on colour alone, section 4).
- Boss bar: top-centre (bottom-centre on desktop is the Souls convention),
  width 50-60% of the safe frame, name above in the display face, phase
  ticks on the bar, delayed "ghost" damage chunk.
- Off-screen threat: small chevrons on a ring around the character or at the
  screen edge pointing at attackers out of view, red when an attack is
  winding up; hide when the attacker is on screen.

### Gaps
- No source found with measured timings for HUD fades, toast durations or
  damage-number lifetimes in the named games; the numbers above are
  proposals to tune.
- No source on off-screen threat indicators in the named games was fetched.

---

## 3. Navigation: minimap vs compass vs diegetic guidance, tracker, map, markers

### Takeaway
A compass strip plus diegetic guidance is the premium choice for an open
steppe, with an optional minimap. Ghost of Tsushima proves wind/birds/smoke
can carry navigation, but its own postmortem shows the failure modes (wind
invisible in rain/forest, straight paths into cliffs, single target only),
so keep a "summon guidance" button and a fallback marker.

### Cited Findings
- Ghost of Tsushima guidance tools: landmarks ("weenies": smoke columns,
  buildings, red maples), with foliage trimmed so they stay visible; the
  guiding wind moves grass, particles and leaves toward the one selected
  objective; deer lead to exploration areas, birds take over where deer can't
  climb; foxes lead to hand-placed spots on fixed routes; fireflies pulse
  faster as you near a collectible; NPC rumours capped at two hints per
  content type with density/cooldown limits. — [GCORES notes on GDC 2021](https://www.gcores.com/articles/168695)
- Problems found in playtests: wind hard to see while riding in forests or
  rain; straight wind paths ran into rivers and cliffs; wind blowing over
  NPCs during dialogue broke immersion; some players gave up on it. Fixes:
  stronger wind and particles, a "gale" button that summons visible wind
  anywhere, terrain-aware funnel-shaped particles that rise along cliffs,
  one objective at a time, wind off near NPCs and in certain areas. — [GCORES](https://www.gcores.com/articles/168695)
- The wind model is a single vector from the hero toward the current goal;
  the team prioritised volume over accuracy. — [GDC news](https://gdconf.com/news/see-how-ghost-tsushima%E2%80%99s-guiding-wind-came-life-gdc-2021); [Game Developer: vorticles](https://gamedeveloper.com/design/using-vorticles-to-simulate-wind-in-i-ghost-of-tsushima-i-)
- Landmark taxonomy ("weenies") from Parker Hamilton's GDC 2021 talk. — [Game Developer: taxonomy of weenies](https://gamedeveloper.com/design/a-taxonomy-of-weenies-the-landmarks-that-define-i-ghost-of-tsushima-i-)
- Sucker Punch also lets players further minimise the HUD via options. — [Android Central interview](https://www.androidcentral.com/ghost-tsushima-creative-director-interview)
- Elden Ring keeps only the compass in Auto HUD, showing placed markers and
  landmarks. — [Elden Ring wiki.gg](https://eldenring.wiki.gg/wiki/HUD)
- Crimson Desert: compass at top with objective diamonds, combat swords,
  camp and horse icons; optional minimap; quest tracker minimisable; map up
  to 10 custom pins and a quest-type filter; but all quest markers show by
  default, cluttering. — [Dexora](https://dexora.gg/crimson-desert/guides/ui-guide/); [GamingProMax](https://gamingpromax.com/crimson-desert-hud-explained/)
- An analysis of Crimson Desert footage says town minimaps do not auto-fill
  with shop icons (interpretation, not confirmed). — [Pywel](https://www.pywel.com/crimson-desert-hud-minimap-immersion/)
- WWM offers HUD/map information levels in single-player, yet still
  over-directs at the lightest setting (GameRant). — [GameRant](https://gamerant.com/where-winds-meet-review/)
- Genshin map markers: orange diamond for the next quest step, "!" banners
  for available/tracked quests; grey waypoints are unactivated. — [DoubleXP](https://doublexp.com/guides/all-genshin-impact-icons-and-meanings)

### Inferences
- Steppe-specific diegetic set: wind through feather grass toward the
  tracked goal (Ghost pattern), a golden eagle circling over points of
  interest (eagle hunting fits the culture), smoke from yurt fires marking
  camps, and stone balbals/kurgans as landmarks; a "whistle" button
  (Ghost's gale) that pushes a visible gust and an eagle cry toward the
  goal for 3 s.
- Compass strip: top-centre, 50-60% of safe width on desktop, full safe
  width in portrait, 24-32 px tall; icons 16-20 px; only the tracked
  objective plus up to 3 discovered POIs within ~300 m; distance shown only
  for the tracked one.
- Minimap optional (default on for touch landscape, off on desktop "Quiet"
  preset), north-up option, no vendor icons unless discovered.
- Quest tracker: max 2 visible objectives (tracked quest + one more),
  collapses to just the tracked line while moving; full list in the journal.
- World map: parchment/felt-textured map with fog of war, region completion
  percent per region (as in many open-world games), filters by quest type
  (Crimson Desert), custom pins (cap ~10), a "track" action that drives the
  wind.
- Markers never sit on top of each other: cluster same-type markers into a
  count badge below a zoom threshold.

### Gaps
- No primary GDC Vault recording or slides were fetched; Ghost findings rest
  on Chinese fan lecture notes and press coverage.
- No source on map completion UI specifics (per-region % designs) was
  fetched.

---

## 4. Loading, title, first run, save/continue, settings and accessibility

### Takeaway
A loading screen must never look frozen, should show real progress steps,
and should use existing game art plus tips/lore; a small interactive toy is
a proven bonus. The first run should drop the player into play with good
defaults chosen from the device, teach through play, and defer permission
or rating prompts. Settings in 2026 are expected to include text scaling to
200%, opacity/scale of HUD, control remapping, sensitivity, colour-safe
cues, motion reduction and audio balance.

### Cited Findings
Loading
- Apple HIG: do not show a blank or static screen while loading (looks
  frozen); show content as soon as possible; "the best content-loading
  experience finishes before people become aware of it". — [Apple HIG: Loading](https://developer-mdn.apple.com/design/human-interface-guidelines/patterns/loading); [Apple HIG: Designing for games](https://developer.apple.com/design/human-interface-guidelines/designing-for-games.md)
- Apple HIG: let people play as soon as installation completes; download
  more content in the background. — [Apple HIG: Designing for games](https://developer.apple.com/design/human-interface-guidelines/designing-for-games.md)
- Lore, tips and art make the same wait feel shorter; prefetch during
  natural pauses so the best loading screen is never seen. — [Bugnet blog](https://bugnet.io/blog/how-to-handle-loading-screens-gracefully)
- A loading-screen-only mini game reusing the core mechanic in simplified,
  lightweight form. — [GameAnalytics](https://www.gameanalytics.com/blog/create-immersive-game-intros)
- A 2026 Graphics Interface poster on interactive loading screens finds
  complex interactions are not needed, and guidance gets more explicit with
  longer loads. — [GI 2026 poster (PDF)](https://cs.uwaterloo.ca/~dvogel/gi2026/posters/1019c.pdf)
- Reuse existing game art for loading rather than unique illustrations. — [Game Developer: immersive intros](https://www.gamedeveloper.com/design/how-to-create-immersive-game-intros)
- Justify the loading screen as part of the world (Castlevania: Lords of
  Shadow cited). — [GamesRadar](https://gamesradar.com/nine-best-ways-make-loading-screens-non-tedious)
- Genshin's loading tips can be tapped through. — [UserGuiding](https://userguiding.com/blog/preloader-design-tips-and-inspirations)
- Caveat from developers: rotating tips repeat, and fast loads mean tips go
  unread. — [Roblox DevForum](https://devforum.roblox.com/t/what-truly-makes-a-good-loading-screen/348161)
- XAG treats loading-screen text (e.g. Minecraft Dungeons "Traveling to
  Squid Coast") as text that should meet size rules. — [XAG 101](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/101)

First run and settings
- Apple HIG: provide great defaults from device info (resolution, paired
  controllers, the player's accessibility settings); teach through play,
  keep written tutorials as reference; defer permission requests to the
  moment they matter; ask for ratings only after quality play time. — [Apple HIG: Designing for games](https://developer.apple.com/design/human-interface-guidelines/designing-for-games.md)
- Apple HIG: let players customise type size, control mapping, motion
  intensity and sound balance; do not rely only on colour; subtitle
  cutscenes. — [Apple HIG: Designing for games](https://developer.apple.com/design/human-interface-guidelines/designing-for-games.md)
- Apple HIG: support GameSave so players resume where they left off; Game
  Center for progress (native-only APIs, noted for parity of intent). — [Apple HIG: Designing for games](https://developer.apple.com/design/human-interface-guidelines/designing-for-games.md)
- XAG 101 text rules: minimum default body height (descender to ascender)
  26 px at 1080p console, 18 px at 1080p PC, mobile 18 px at 100 DPI scaling
  linearly (36 at 200, 72 at 400 DPI); scale to 200% without loss; icons and
  glyph text scale too; at least one sans-serif option; non-stylised option
  if a decorative font is used; line width max 80 chars; line spacing
  1.5; paragraph spacing 2x line spacing; letter spacing 0.12 em; word
  spacing 0.16 em; sentence case available; left-aligned per language;
  platform magnifiers are not a mitigation. — [XAG 101](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/101)
- Game Accessibility Guidelines: text no smaller than 46 px at 1080p by
  default or via option (a subtitle figure derived from BBC guidance), and
  text size should be adjustable. — [GAG: clear subtitles](https://gameaccessibilityguidelines.com/if-any-subtitles-captions-are-used-present-them-in-a-clear-easy-to-read-way/); [CMF: subtitle best practices](https://cmf-fmc.ca/now-next/articles/subtitles-in-video-games-the-best-practices/)
- Apple text sizes for games: iOS default 17 pt, minimum 11 pt; macOS 13 pt
  default, 10 pt minimum. — [Apple HIG: Designing for games](https://developer.apple.com/design/human-interface-guidelines/designing-for-games.md)
- Crimson Desert ships HUD Opacity and HUD Scale; FFXIV has per-element
  drag/scale/transparency with saved layouts. — [Dexora](https://dexora.gg/crimson-desert/guides/ui-guide/); [FFXIV wiki](https://ffxiv.consolegameswiki.com/wiki/Graphical_user_interface)
- Apple HIG keyboard: let players customise key bindings. — [Apple HIG: Game controls](https://developer.apple.com/design/human-interface-guidelines/game-controls.md)

### Inferences
- Loading screen spec (for a browser, where first load is the real wait):
  full-bleed key art of the steppe (reuse an in-engine still), a title
  lockup, a horizontal progress bar with named steps ("Unrolling the felt
  map... Raising the yurts... Waking the wind...") mapped to real loader
  stages (shaders, terrain, textures, audio), a percentage, a rotating tip
  or proverb that can be tapped to advance, and a toy: drag to spin a 3D
  asyq (knucklebone) or a horse head, or tap to make wind ripple the grass
  in the background. Never a black screen: paint the HTML shell with art
  before any JS loads (inline CSS + a small WebP/AVIF).
- Show "Press to begin" only after shaders are compiled, so the first frame
  is smooth; on iOS that tap also unlocks audio.
- Title screen: Continue (primary, shows zone, time played and a thumbnail
  of the last save), New Journey, Settings, Credits. Continue first when a
  save exists. Auto-save on every quest step and on page hide (iOS kills
  backgrounded home-screen web apps; section 6).
- First run: one screen to choose text size (live preview) and
  "Quiet / Standard / Guided" HUD preset, then straight into play; touch
  tutorial taught in-world with icon prompts.
- Settings set expected in 2026: text size 100-200%; HUD scale 80-130% and
  opacity; per-element toggles (minimap, damage numbers, enemy plates
  "targeted/combat/always", quest tracker); colour-blind modes plus shape
  redundancy; reduce camera shake, motion blur, flashes; subtitles size and
  background; control remap (desktop) and button layout editor (touch:
  move, resize 80-140%, opacity); camera sensitivity X/Y, invert; haptics on/
  off (best effort on iOS); graphics tiers Low/Medium/High plus render
  scale and FPS cap 30/60/120; audio sliders (master, music, SFX, voice).

### Gaps
- No source compared title screens/first-run flows of the named games.
- No 2026-specific accessibility survey was fetched beyond XAG/GAG/Apple.

---

## 5. Menus, panels, dialogue and culture-specific visual identity

### Takeaway
Few primary sources describe menu motion, dialogue framing or ornament for
the named games; the cited rules that do exist are about legibility (text
size, sentence case, line length, contrast, outlines) and metaphor (Genshin
and HSR theme their menus as in-world objects). The identity recommendation
for Kazakh felt/ornament/metalwork is an inference and should be cross-
checked by whoever covers art direction.

### Cited Findings
- Genshin themes menus as in-world objects (spellbook-like metaphor on
  mobile, star maps on console, per the article). — [PocketGamer.biz](https://www.pocketgamer.biz/the-magic-that-makes-mobile-ui-look-good-and-feel-great)
- WWM's nested menus (rewards hidden in sub-menus and chat windows) are its
  most criticised mobile trait. — [Sportskeeda](https://www.sportskeeda.com/esports/is-where-winds-meet-mobile-worth-playing)
- Apple HIG: in-game menus must adapt to aspect ratios (16:10, 19.5:9, 4:3)
  and both orientations without obscuring content; prefer relative
  constraints over fixed layouts. — [Apple HIG: Designing for games](https://developer.apple.com/design/human-interface-guidelines/designing-for-games.md)
- Apple HIG controller UI mapping: A activates, B cancels/returns to the
  previous screen, shoulders switch tabs, Menu opens settings/pause. — [Apple HIG: Game controls](https://developer.apple.com/design/human-interface-guidelines/game-controls.md)
- XAG 101: stylised fonts need a plain alternative; sentence case for lines
  of text; outlined text over gameplay; text in error dialogs and toasts
  scales with settings; line width at most 80 characters. — [XAG 101](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/101)

### Inferences
Panels (inference)
- One panel at a time, opened from the HUD as a full-height sheet over a
  blurred (CSS backdrop-filter is costly on mobile; prefer a pre-blurred
  canvas snapshot) and dimmed live world. Tabs across the top (Bag, Gear,
  Journal, Map) so switching never stacks windows.
- Back/Escape pops exactly one layer: tooltip, then sub-panel, then panel,
  then opens pause; never all at once (fixes V1). Same rule for the touch
  back button and a controller's B.
- Equipment: character preview on the left 40% (rotatable by drag),
  slots around it, stats delta (+green/-red with arrows, not colour only)
  on hover/press.
- Shop and bounty board: diegetic frames (a merchant's carpet, a wooden
  board with pinned felt notes) but the list inside is a plain, scannable
  grid with 15-17 px text.
- Motion: open 180-240 ms ease-out (scale 0.98 to 1, opacity 0 to 1), close
  120-160 ms; a soft felt "thump" or a dombra pluck on open, a lighter one
  on close; respect prefers-reduced-motion.

Dialogue (inference)
- Cinematic framing: camera eases to an over-the-shoulder two-shot,
  letterbox 8-10% top and bottom, HUD hidden.
- Bottom text box spanning ~70% of width (landscape) or full width
  (portrait), 2-3 lines max, 17-19 px (phone) / 20-24 px (desktop), with a
  speaker plate (name in the display face, role/clan below) and optional
  portrait on the left.
- Text reveal ~40-60 characters/s with tap to complete the line, a second
  tap to advance; Auto mode (wait = 1.5 s + 50 ms per char) and Skip
  (hold 1 s, with a fill ring) top-right; a Log button for history.
- Choices: up to 4, stacked vertically on the right (landscape) or above
  the text box (portrait), each a full-width 48-56 px tall touch target with
  8 px gaps, icon tags for quest/intent.

Kazakh identity without hurting legibility (inference, unsourced here)
- Materials: felt (koshma, syrmak/tekemet appliqué) as panel backgrounds in
  low-contrast, desaturated tones so text sits on calm fields; hammered
  silver with carnelian as frames, dividers, button rims and the active-
  tab marker; leather/rawhide for the bag and journal.
- Ornament: the ram's horn motif (koshkar muiz) and related scrolls used
  only in borders, corners and 1-2 px dividers, never behind text.
- Type: a display face for titles and speaker names, and a clean humanist
  sans for all body and numbers (XAG requires a sans option); Cyrillic and
  Kazakh letters (a, g, k, n, o, u, h, i with diacritics) must be in the
  character set.
- Palette: sky blue and sun gold (flag colours) as accents, felt reds and
  ochres for panels; reserve pure red for danger only.

### Gaps
- No primary source (GDC, studio blog) on HSR/Genshin menu motion,
  dialogue presentation or ornament treatment was fetched.
- Kazakh ornament and material references were not researched here; the
  terms above should be checked by the art/culture researcher.

---

## 6. Touch ergonomics and iOS Safari engineering

### Takeaway
Use 44 pt minimum for anything pressed often (28 pt only for menus), keep
thumbs' circles free for move/camera, respect env(safe-area-inset-*) with
viewport-fit=cover, avoid dvh in standalone mode, block scroll/zoom with
CSS, and plan for no Fullscreen API, no orientation lock, no
navigator.vibrate on iPhone. Encourage Add to Home Screen for a chrome-free
view.

### Cited Findings
Sizes, placement, feedback
- 44x44 pt for frequent controls, 28x28 pt minimum for menus; default iOS
  button 44x44 pt. — [Apple HIG: Game controls](https://developer.apple.com/design/human-interface-guidelines/game-controls.md); [Apple HIG: Designing for games](https://developer.apple.com/design/human-interface-guidelines/designing-for-games.md)
- iOS text: 17 pt default, 11 pt minimum. — [Apple HIG: Designing for games](https://developer.apple.com/design/human-interface-guidelines/designing-for-games.md)
- XAG mobile text: 18 px body height at 100 DPI, scaling linearly (72 px at
  400 DPI); "a 5.5 inch screen with a 1080p resolution is roughly 400 DPI". — [XAG 101](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/101)
- Floating stick, direct-touch camera, press glow visible around the finger
  plus sound and haptics, icons not button letters, contextual show/hide. — [Apple HIG: Game controls](https://developer.apple.com/design/human-interface-guidelines/game-controls.md)

Viewport and safe areas
- viewport-fit=cover makes the page lay out to the full screen; then use
  env(safe-area-inset-*) and max(default, env(...)) padding inside
  @supports. constant() is obsolete. — [WebKit: Designing websites for iPhone X](https://webkit.org/blog/7929/designing-websites-for-iphone-x/)
- Without viewport-fit=cover every inset is 0. — [DEV: insets need viewport-fit=cover](https://dev.to/driftstack/safe-area-insets-do-nothing-without-viewport-fitcover-428b)
- Inset table (CSS pt, top/bottom/left/right) from a community developer
  guide: 16 Pro portrait 62/34/0/0, landscape 0/21/62/62; 14 Pro-16 portrait
  59/34/0/0, landscape 0/21/59/59. Left/right are symmetric in landscape
  whichever side the island is on; Live Activities don't change env(). — [iOS Game UI for Web & PWA gist](https://gist.github.com/fozzedout/5e77925381991a9570151550992baf14)
- Same guide: a "phantom" top dead zone in landscape swallows touches near
  the top edge while safe-area-inset-top is 0; keep at least 20 px clear
  (reported on iPhone 15 and 17; cause unconfirmed). — [gist](https://gist.github.com/fozzedout/5e77925381991a9570151550992baf14)
- iOS 26.1 wrongly returned safe-area-inset-top 20 pt in landscape; fixed
  in 26.2 beta 3. — [gist](https://gist.github.com/fozzedout/5e77925381991a9570151550992baf14)
- In standalone (home screen) mode 100dvh is wrong on cold start until a
  rotation; 100vh is correct from cold start. In Safari tabs 100vh is taller
  than the visible area, so size the canvas from window.innerHeight. — [gist](https://gist.github.com/fozzedout/5e77925381991a9570151550992baf14)
- On iOS 26 Safari, a 100dvh layout ends above the floating bottom toolbar
  and safe-area-inset-bottom read 0 for one team (Expo docs PR; anecdotal). — [Expo PR #52522](https://github.com/expo/expo/pull/52522)
- The on-screen keyboard does not resize the layout viewport on iOS; only
  visualViewport shrinks. — [DEV: dvh is not a keyboard fix](https://dev.to/deanliu/dvh-is-not-a-keyboard-fix-picking-the-right-viewport-tool-on-mobile-446o)
- Safari's "Hide Toolbar" in landscape can reset inset values; env() via
  CSS custom properties can be stale (WebKit bugs 274773, 191872). — [gist](https://gist.github.com/fozzedout/5e77925381991a9570151550992baf14)

Gestures, full screen, home screen
- Block page gestures with overflow: hidden, overscroll-behavior: none,
  -webkit-user-select: none, touch-action: none on html/body, and
  user-scalable=no / maximum-scale=1 in the viewport meta. — [gist](https://gist.github.com/fozzedout/5e77925381991a9570151550992baf14)
- requestFullscreen() works on iPad, not iPhone; standalone display mode is
  the only way to drop browser chrome; "display": "fullscreen" falls back to
  standalone; Screen Orientation lock() is unsupported on iOS. — [gist](https://gist.github.com/fozzedout/5e77925381991a9570151550992baf14)
- Standalone: separate storage from Safari after a one-time cookie copy;
  edge swipes disabled only while there is no navigation history (stay a
  single page); iOS kills the web app when backgrounded so state must be
  persisted continuously; Badge API silently does nothing. — [gist](https://gist.github.com/fozzedout/5e77925381991a9570151550992baf14)
- Safari 26 tints the status bar by sampling the background-color of a
  fixed element within 4 px of the top, at least 80% of width; strips 11 px
  or taller switch colour instantly (single third-party measurement). — [gist](https://gist.github.com/fozzedout/5e77925381991a9570151550992baf14)
- Rotation: inner sizes can be stale across several resize events; on iOS
  17+ read dimensions after 500 ms or poll up to 2 s; compute touches
  relative to canvas.getBoundingClientRect(). — [gist](https://gist.github.com/fozzedout/5e77925381991a9570151550992baf14)
- WebGL canvas resizes leak memory until a crash around 1.25 GB; all
  canvases share a 256 MB cap; cap render scale at 2x on DPR-3 phones. — [gist](https://gist.github.com/fozzedout/5e77925381991a9570151550992baf14)

Haptics
- navigator.vibrate() is not supported in iOS Safari. — [azukiazusa blog (JP)](https://azukiazusa.dev/blog/ios-safari-web-haptics.md)
- <input type="checkbox" switch> gives a native haptic tick on iOS;
  clicking its label programmatically triggers it (Safari 17.4/18; sources
  disagree on the version). — [WebKit: An HTML switch control](https://webkit.org/blog/15054/an-html-switch-control/); [WebKit Bugzilla 285120](https://bugs.webkit.org/show_bug.cgi?id=285120); [Ionic issue 29942](https://github.com/ionic-team/ionic-framework/issues/29942)
- Community libraries report the programmatic trick works on iOS 17.4-26.4
  and that Apple patched it in 26.5 (unverified by any Apple/WebKit
  source). Treat haptics as progressive enhancement. — [ios-haptics README](https://unpkg.com/ios-haptics@3.1.1/README.md); [iOS haptics tester](https://rapidtoolset.com/en/tool/ios-haptics-tester)

### Inferences
- Text on iPhone 17 Pro: Apple says 17 pt default / 11 pt minimum; XAG's
  linear DPI rule gives about 18 x 4.6 = 83 device px body height at ~460
  ppi, i.e. about 28 CSS px ascender-to-descender, which corresponds to a
  roughly 22-26 px font-size depending on the face. That XAG figure is
  aimed at streamed console games and is much larger than Apple's. Practical
  rule: HUD labels never below 13 px (12 px absolute floor for distance
  digits with outline), quest and dialogue text 16-18 px, tooltips 15 px,
  headings 22-28 px; text size option to 200%.
- Spacing: 8 px minimum gap between touch targets; hit areas padded to 44
  px even when the visible icon is smaller.
- Use CSS custom properties fed by env() for the safe frame, re-probed by JS
  at 100/500/1000 ms and after rotation (the gist's workaround), since iOS
  26 values have been buggy.
- Canvas sizing: size from window.innerWidth/innerHeight (or visualViewport)
  in JS, not dvh; avoid resizing more than once per rotation.
- Recommend "Add to Home Screen" via a one-time, dismissible sheet after the
  first session (not on first load), explaining it gives full screen.
- Orientation: support both and re-layout on rotation rather than asking
  the player to rotate; keep game state, pause for ~300 ms while the layout
  settles, then resume.
- DOM over canvas performance: keep HUD DOM small (< ~150 nodes live),
  animate only transform/opacity, avoid backdrop-filter and large box-
  shadows over the canvas on phones, batch text updates per frame, and
  render world-anchored name tags/damage numbers via a pooled set of
  absolutely positioned elements moved with translate3d (or draw them in
  WebGL if counts exceed ~30). This is general web-performance practice,
  not sourced to a game-specific study.

### Gaps
- No official Apple/WebKit documentation found for iOS 26 Safari toolbar
  and viewport behaviour; the evidence is community reports.
- Inset values for iPhone 17 Pro specifically were not found; the 16 Pro
  values (62/34 portrait, 21/62 landscape) are a placeholder.
- No measured study of DOM HUD cost over WebGL on iPhone was found.

---

## 7. Desktop: hotbars, tooltips, keybinds, mouse-look, windows, Escape, ultrawide

### Takeaway
Desktop players expect a bottom-centre hotbar with visible key labels,
single-key menu shortcuts (I, M, J), rebindable keys, rich tooltips, and a
layout editor (FFXIV is the benchmark: drag, scale, transparency, saved
layouts). The quiet-HUD philosophy still applies at rest.

### Cited Findings
- Apple HIG keyboard: prioritise single-key commands (I for Inventory, M for
  Map), main action on Space, group related actions on nearby keys (number
  row for categories), let players customise bindings. — [Apple HIG: Game controls](https://developer.apple.com/design/human-interface-guidelines/game-controls.md)
- GW2: 10-slot bar on 1-0 split into weapon (1-5) and utility (6-0), with
  profession mechanic bar above; out-of-range red underline. — [GW2 Wiki: Skill bar](https://wiki.guildwars2.com/wiki/Skill_bar)
- FFXIV HUD Layout editor: drag, per-element size, transparency, toggles,
  saved layout slots. — [FFXIV wiki](https://ffxiv.consolegameswiki.com/wiki/Graphical_user_interface)
- Crimson Desert: lock-on with Middle Mouse; map on M; HUD scale/opacity. — [Dexora](https://dexora.gg/crimson-desert/guides/ui-guide/)
- macOS game text default 13 pt, minimum 10 pt; PC text minimum 18 px body
  height at 1080p (36 px at 4K) per XAG. — [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/designing-for-games.md); [XAG 101](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/101)
- Prompts should show the glyph of the active input device (controller,
  keyboard, touch); prefer symbols over text names for controller buttons. — [Apple HIG: Game controls](https://developer.apple.com/design/human-interface-guidelines/game-controls.md)

### Inferences
- Desktop layout (1920 x 1080 reference, scale with a --ui-scale from
  min(vw/1920, vh/1080) clamped 0.8-1.5): hotbar bottom-centre, 8-10 slots
  of 52-56 px with 4 px gaps, key label 12-13 px in the top-left of each
  slot, cooldown as a radial sweep plus seconds text; HP bar above the
  hotbar 360-420 px wide; minimap or compass top-centre/top-right 200-220
  px; quest tracker right edge under it, 320 px wide; chat/log bottom-left,
  collapsible, fades after 10 s of no messages; target frame top-centre;
  boss bar bottom-centre above the hotbar or top-centre (pick one).
- Tooltips: appear after 300-400 ms hover, anchored to the slot and kept
  inside the viewport, compare-with-equipped on Shift, max width ~360 px.
- Mouse: right-drag to look by default with a toggle (e.g. Alt or a
  setting) for action-camera mouse-look with a centred reticle; show the
  cursor whenever a panel opens.
- Escape stack: close the top-most layer only (tooltip, context menu,
  sub-panel, panel), and open the pause menu only when nothing is open.
- Windows: panels open docked at fixed positions by default (no free
  window spam); optional drag with snap and a "reset layout" button.
- Ultrawide (21:9, 32:9): keep core HUD inside a centred 16:9 safe frame by
  default, with a setting to push corner widgets to the screen edges;
  never stretch the hotbar.

### Gaps
- No primary source on ultrawide HUD conventions in the named games was
  found.
- No source detailed BDO's or Crimson Desert's keybind display or window
  management.

---

## 8. How game UI teams and reviewers judge HUD quality

### Takeaway
Reviewers of mobile ports praise touch inputs that feel "accurate and
responsive" and punish clutter, nested menus and over-direction; PC players
punish HUDs they cannot quiet (they mod them out). Platform guidelines give
the checkable heuristics: target size, legibility, contrast, context-
sensitive controls, press feedback, symbol-not-letter prompts and
customisation.

### Cited Findings
- WWM mobile: praise for touch responsiveness, criticism for cluttered UI
  and overwhelming menus; Controls and UI 7.5, its lowest score. — [GamingOnPhone](https://gamingonphone.com/reviews/where-winds-meet-game-review/)
- WWM: rewards buried in nested menus and chat windows is the main mobile
  drawback; App Store calls the UI maze-like. — [Sportskeeda](https://www.sportskeeda.com/esports/is-where-winds-meet-mobile-worth-playing); [App Store](https://apps.apple.com/us/app/where-winds-meet/id6472396866?see-all=reviews&platform=iphone)
- WWM: even the lightest HUD setting over-directs. — [GameRant](https://gamerant.com/where-winds-meet-review/)
- Crimson Desert: permanent minimap and quest tracking criticised; mods that
  hide them are popular. — [Steam](https://steamcommunity.com/app/3321460/discussions/0/573791755377388666/); [Nexus](https://www.nexusmods.com/crimsondesert/mods/2633)
- Genshin's mobile version is held up as some of the purest fun on a phone
  (GamesRadar 2024). — [GamesRadar](https://gamesradar.com/games/open-world/genshin-impact-mobile-review-quite-simply-some-of-the-most-and-purest-fun-you-can-have-on-a-phone-in-2024)
- Ghost of Tsushima playtests: players lost the wind in weather/forest and
  some reverted to the traditional HUD, so the team added a summon button
  and visibility fixes. — [GCORES](https://www.gcores.com/articles/168695)
- Apple: unresponsive-feeling controls without press states; abstract
  button letters are hard to learn; text must meet minimum size and
  contrast. — [Apple HIG: Game controls](https://developer.apple.com/design/human-interface-guidelines/game-controls.md); [Apple HIG: Designing for games](https://developer.apple.com/design/human-interface-guidelines/designing-for-games.md)
- XAG: text must scale 200%; contrast-measured outlines; toasts follow text
  settings. — [XAG 101](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/101)

### Inferences
Checklist with numbers for the V2 plan (each traceable to the cited rules
above or marked as a proposal):

| #  | Rule                                                  | Basis    |
|----|-------------------------------------------------------|----------|
| 1  | Frequent touch targets >= 44 pt; menus >= 28 pt       | Apple    |
| 2  | >= 8 px between touch targets                         | proposal |
| 3  | Move = floating stick left half; camera = drag right  | Apple    |
| 4  | Touch prompts use icons, never key names (no "E")     | Apple    |
| 5  | Press state: glow visible past the thumb + sound      | Apple    |
| 6  | <= 2 buttons at rest, <= 7 in combat (touch)          | proposal |
| 7  | Vitals hidden when full and out of combat for 3-8 s   | ER/CD    |
| 8  | One toast at a time, queued and merged                | proposal |
| 9  | Toasts never overlap thumb zones or centre third      | proposal |
| 10 | World labels clamped out of the thumb zones           | proposal |
| 11 | Escape/Back closes one layer only                     | proposal |
| 12 | Body text >= 16 px phone; never < 12 px with outline  | Apple/XAG|
| 13 | Text scale option up to 200%                          | XAG      |
| 14 | Line length <= 80 chars, line height >= 1.5           | XAG      |
| 15 | Colour is never the only cue (level, rarity, threat)  | Apple    |
| 16 | HUD opacity + scale sliders; per-element toggles      | CD/FFXIV |
| 17 | env(safe-area-inset-*) + viewport-fit=cover always    | WebKit   |
| 18 | >= 20 px clear of the top edge in landscape           | gist     |
| 19 | No blank or static loading screen; real progress      | Apple    |
| 20 | First play within one screen of the title             | Apple    |
| 21 | Save on every quest step and on visibilitychange      | gist     |
| 22 | Guidance can be summoned on demand (gale/whistle)     | Ghost    |
| 23 | Max 2 quest lines on HUD; 1 tracked target drives     | Ghost    |
|    | the wind                                              |          |
| 24 | Menus never nested more than 2 levels deep            | WWM crit.|

- Common faults to audit for in V1 (matches the brief): stacked toasts,
  keyboard words on touch, labels under thumbs, Escape closing all, no
  loading screen, plain panels. Each maps to rules 4, 8-11, 19 and section 5.
- A practical review method: capture screenshots of each state (explore,
  combat, boss, dialogue, each panel, loading, title) on iPhone portrait,
  iPhone landscape and 1080p/1440p/ultrawide desktop, then score against
  the checklist and against side-by-side reference shots from Game UI
  Database.

### Gaps
- No published heuristic framework from miHoYo or another AAA UI team was
  found; GDC UX talks beyond Ghost of Tsushima were not fetched.
- No review scoring the mobile UI of Honkai Impact 3rd, Wuthering Waves or
  ZZZ was fetched.
