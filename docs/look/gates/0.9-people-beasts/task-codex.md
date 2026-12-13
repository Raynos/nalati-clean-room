# Review 0.9-people-beasts: people and beasts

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

`docs/look/gates/0.9-people-beasts/page/index.html`, in the Nalati repo.
Serve it from the repo root, so the clips can be scrubbed frame by frame:

```sh
node tools/compare/serve.mjs 0.9-people-beasts
```

It prints the address to open (a port above 26184). The film is copied
into the page from the reference pack at `~/projects/game-demos/nalati-side/refs`, which you may
also open. Open nothing else in `docs/look/gates/`, and nothing under
`tools/compare/` or `tools/look/` but the tools your own view's pair
names.

Bars: thirteen faces told apart; beasts and the dead told apart in silhouette; a beast's intent read above the grass and in the dark; one fight won two ways. Clips on the page are muted and looping; the stills are still. Each pair of clips has its own play button, a frame slider, one-frame steps and a speed menu, and they move both sides of the pair together. A pair that holds a still beside a clip plays the clip and shows the still. There are 11 pairs. The page gives them in the order below. Each bar is named here by its row name (B1, B2 and so on); the page does not show them.

## The slots

1. **Pair 1** (bar B4). Faces at about 2 m: one side is thirteen people of one game, each face on; the other two faces of another. Frame 960 by 540; both sides stills. Name every difference you can see between A and B, or say that there is none.
2. **Pair 2** (bar B6). A rider at night, on a phone's frame. Say what is coming, and when you knew. Frame 402 by 874; one side a clip, the other a still, 8 s at 24 frames a second. Name every difference you can see between A and B, or say that there is none.
3. **Pair 3** (bar B6). Wolves in tall grass, by day, on a phone's frame. Say what the animals are about to do, and when you knew. Frame 402 by 874; one side a clip, the other a still, 8 s at 24 frames a second. Name every difference you can see between A and B, or say that there is none.
4. **Pair 4** (bar B5). An animal at about 20 m, left to itself, against the light. Frame 960 by 540; one side a clip, the other a still, 8 s at 24 frames a second. Name every difference you can see between A and B, or say that there is none.
5. **Pair 5** (bar B14). A fight, on a phone's frame: one way of winning it. Frame 402 by 874; one side a clip, the other a still, 8 s at 24 frames a second. Name every difference you can see between A and B, or say that there is none.
6. **Pair 6** (bar B14). A fight, on a phone's frame: another way of winning it. Frame 402 by 874; one side a clip, the other a still, 8 s at 24 frames a second. Name every difference you can see between A and B, or say that there is none.
7. **Pair 7** (bar B6). Two clips of the game's wolves in tall grass by day, on a phone's frame. Frame 402 by 874; both sides clips, 8 s at 24 frames a second. Name every difference you can see between A and B, or say that there is none.
8. **Pair 8** (bar B4). Faces at about 2 to 3 m. Frame 960 by 540; both sides stills. Name every difference you can see between A and B, or say that there is none.
9. **Pair 9** (bar B6). Two clips of the game's wolves in tall grass by day, on a phone's frame. Frame 402 by 874; both sides clips, 8 s at 24 frames a second. Name every difference you can see between A and B, or say that there is none.
10. **Pair 10** (bar B5). Animals standing against the low sun at about 20 m. Name each kind you see. Frame 960 by 540; both sides stills. Name every difference you can see between A and B, or say that there is none.
11. **Pair 11: your own view.** Choose one view yourself: a person met in the camp, a beast and an angle, or a fight from where you like. Get it from the game and judge it as you judged the pairs. Say what you chose and why. The page says how: `tools/compare/capture.mjs` shoots a face, beasts, wolves or a fight from a lens you place, and `tools/compare/ride.mjs` puts you in the game at 402 by 874, as a phone, for real input, where you can meet a person by hand.

## What you write

One file, `docs/look/gates/0.9-people-beasts/answer-codex.md`. You are
codex. Say at its top which model you are. Then a
section for each pair, 1 to 11, answering the brief's points for it in
your own words. For every pair, say plainly whether A and B differ,
and if they do, where and at which frame or second. Write nothing else in
the repo.

Serve the page on a port of your own above 26190 if the default is taken (the server picks a free one). Close every browser and server you start. agent-browser is installed; name your session nalati-review-codex-people-beasts. Node: export PATH=/Users/raynos/.nvm/versions/node/v24.18.1/bin:$PATH
