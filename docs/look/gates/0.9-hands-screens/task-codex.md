# Review 0.9-hands-screens: hands, screens and the valley

## The brief

```
You are reviewing a game build against reference footage. You were
not told what the builders think of it.

For each bar on the page you are shown our capture beside a
reference, matched for subject, distance and speed.

1. Say whether you can judge this bar from what you have. If you
   cannot (sound, touch), answer "cannot judge" for this bar and go
   on to the next.
2. Name every fault in ours that a player would notice: where, when
   (frame or second), and what it costs the player.
3. Answer one question: what makes ours the smaller thing? If the
   only differences left are taste or style, say "taste only".
4. Where the page gives you a job, do it by hand at 402 by 874 with
   real input, from an approach of your own choosing. Say what you
   tried, what you understood, and what you wanted to do again.

Do not give scores. Do not say how to fix anything. Do not be kind.
The painted style is deliberate; judge finish, weight and life.
```

## The page

`docs/look/gates/0.9-hands-screens/page/index.html`, in the Nalati repo.
Serve it from the repo root, so the clips can be scrubbed frame by frame:

```sh
node tools/compare/serve.mjs 0.9-hands-screens
```

It prints the address to open (a port above 26184). The film is copied
into the page from the reference pack at `~/projects/game-demos/nalati-side/refs`, which you may
also open. Open nothing else in `docs/look/gates/`, and nothing under
`tools/compare/` or `tools/look/` but the tools your own view's pair
names.

Bars: the hands (ride, look back, draw, get down, guard, mend, whistle, swing up: no hunting for a button); why a rider gets down; a call seen from across the valley; each screen worth a screenshot; on a ride, two readouts and the middle of the screen clear. All of ours are a phone at 402 by 874; the references are landscape where the pack has no phone frame. Where a pair shows the game on both sides, name every difference you can see between A and B, or say that there is none. Clips on the page are muted and looping; the stills are still. Each pair of clips has its own play button, a frame slider, one-frame steps and a speed menu, and they move both sides of the pair together. A pair that holds a still beside a clip plays the clip and shows the still. There are 12 pairs. The page gives them in the order below. Each bar is named here by its row name (B1, B2 and so on); the page does not show them.

## The slots

1. **Pair 1** (bar B16). Riding with something happening across the valley, on a phone's frame. Say what is calling, where, and when you knew. Frame 402 by 874; one side a clip, the other a still, 8 s at 24 frames a second. Name every difference you can see between A and B, or say that there is none.
2. **Pair 2** (bar B12). A phone's screen on foot: the thumbs' controls. Frame 402 by 874; both sides stills. Name every difference you can see between A and B, or say that there is none.
3. **Pair 3** (bar B20). A game's map or menu screen. Frame 402 by 874; both sides stills. Name every difference you can see between A and B, or say that there is none.
4. **Pair 4** (bar B12). Two stills of the game's phone screen in the saddle. Frame 402 by 874; both sides stills. Name every difference you can see between A and B, or say that there is none.
5. **Pair 5** (bar B12). Two stills of the game's phone screen in the saddle. Frame 402 by 874; both sides stills. Name every difference you can see between A and B, or say that there is none.
6. **Pair 6** (bar B12). A phone's screen in the saddle: the thumbs' controls. Frame 402 by 874; both sides stills. Name every difference you can see between A and B, or say that there is none.
7. **Pair 7** (bar B20). A game's journal or menu screen. Frame 402 by 874; both sides stills. Name every difference you can see between A and B, or say that there is none.
8. **Pair 8** (bar B20). A game's bag or profile screen. Frame 402 by 874; both sides stills. Name every difference you can see between A and B, or say that there is none.
9. **Pair 9** (bar B21). An open ride with the game's readouts, on a phone's frame. Frame 402 by 874; one side a clip, the other a still, 8 s at 24 frames a second. Name every difference you can see between A and B, or say that there is none.
10. **Pair 10** (bar B20). A game's pause or settings screen. Frame 402 by 874; both sides stills. Name every difference you can see between A and B, or say that there is none.
11. **Pair 11** (bar B15). A rider gets down from the horse, on a phone's frame. Say why he got down. Frame 402 by 874; one side a clip, the other a still, 8 s at 24 frames a second. Name every difference you can see between A and B, or say that there is none.
12. **Pair 12: your own view.** This is the page's job (point 4 of the brief). Do it by hand at 402 by 874 with real input: ride, look back, draw the bow, get down, guard, mend, whistle the horse and swing back up, and open each screen. Say what you tried, where you hunted for a button, what you understood and what you wanted to do again. The page says how: `tools/compare/ride.mjs` puts you in the game at 402 by 874, as a phone, for real input (with `tap`).

## What you write

One file, `docs/look/gates/0.9-hands-screens/answer-codex.md`. You are
codex. Say at its top which model you are. Then a
section for each pair, 1 to 12, answering the brief's points for it in
your own words. For every pair, say plainly whether A and B differ,
and if they do, where and at which frame or second. Write nothing else in
the repo.

Serve the page on a port of your own above 26190 if the default is taken (the server picks a free one). Close every browser and server you start. agent-browser is installed; name your session nalati-review-codex-hands-screens. Node: export PATH=/Users/raynos/.nvm/versions/node/v24.18.1/bin:$PATH
