# Next: Nalati Grasslands after V1

V1 is playable from level 1 to the final boss. A bot has finished the main
quest twice with thumbs only in a headless iPhone-sized WebKit (402x874), plus
the race, kokpar, bounty board, shop, bag and map, with no page errors.

## 1. Play it on a real iPhone (never done)

Everything so far ran in headless browsers on a Mac. Unknown on the device:

- Frame rate on an iPhone 17 Pro, portrait and landscape, and whether the
  Graphics setting (pause panel) picks a sensible tier on Auto.
- Sound: does it start on the first tap and come back after backgrounding.
- Safari's toolbar and the safe areas (notch, home bar) against the HUD.
- Add to Home Screen: icon, name, full screen, and the screen staying awake.
- Feel under a real thumb: first-person bow aim, look speed, the floating
  stick, big camera turns. The bot aims with machine precision and steps the
  clock itself, so it proves reach, not feel.

Run it: `npx vite` (port 26183, all interfaces), then open
`http://<this Mac's Wi-Fi address>:26183` on the phone. Fix what that finds
before anything else below.

## 2. Known weak spots

- Characters are still stylised low-poly. Faces, hands, blink and cloth were
  rebuilt, but a close-up does not yet read as a shipped PS5 game.
- Horse: head seen from the front is blocky and the blaze is a hard rectangle.
  Reins are fixed geometry: they do not follow the hands at a gallop and fold
  into a V when a riderless horse grazes.
- Landscape: world name tags can sit under the right-hand pad buttons.
- The final dungeon costs the bot one or two deaths at level 15 (gilded wights,
  Altyn Khan). Left untuned until a person has played it by thumb.
- Changing Graphics applies sharpness, shadows and glow at once; grass, herd
  and tree density only change on the next start.
- Not driven by touch in the bot runs: scrolling inside panels.

## 3. How to check work

- `npx tsc --noEmit` and `for t in tests/*.test.ts; do node $t; done`.
- `tools/play.sh` and `tools/poses.sh` take screenshots through the dev
  server. Phone size: `SHOT_W=402 SHOT_H=874`, with the HUD: `SHOT_DOM=1`.
- `tools/bot/snapshot.sh` then `node tools/bot/run-webkit.mjs --touch`
  (add `--landscape`) plays the game by thumb against a static snapshot on
  port 26184. Reports land in `tools/bot/out/`; the latest is
  `touch-report-2.txt`.
- Phone checks use headless Playwright WebKit. The iOS Simulator is off
  limits (it plays sound on the speakers).
- Ports 26183 (dev) and 26184 (preview) are this project's own; other agents
  on this machine use other ports.
