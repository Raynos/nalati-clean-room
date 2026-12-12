# v1-horse on the motion board

V1's horse (the rider's steed, tacked, no rider). Made by `node tools/motion/motion.mjs --body v1-horse --build control`
on 2026-12-12, on the control (untouched V1, `.control/dist`), REV c24e8d3.

Each strip is one stride cut into 12 even steps of his own stride
phase, side-on from his right, the lens 5 m off at 0.9 m and moving with
him. Dots mark the soles: red LF, yellow RF, blue LH, green RH;
filled when the contact rule calls the foot planted, hollow when not.

The slide: steady at each gait for 10 strides on flat ground, every
sole read off the scene every frame (60 Hz). The contact rule
(tools/motion/slide.ts): the sole within 3 cm of the ground under it,
and moving over the ground slower than 0.8 of the body's speed or
0.25 m/s, for 3 frames or more. A contact's slide is the farthest
the sole gets, over the ground, from where it landed. "Stance" is the
same measure over the windows in which the body itself holds the foot
down (for V1, the shader's own stance), with the highest the sole rose
off the ground in them.

Self-test, on the same scene: standing, moved 6 cm: LF 6.01, RF 6.01, LH 6.01, RH 6.01 cm (pass).

Slide in cm. Rule: contacts by the rule. Stance: the body's own.

| Gait   | m/s  | Rule n |   Max |  Mean | Stance n |   Max |  Mean |   Up |
|--------|------|--------|-------|-------|----------|-------|-------|------|
| walk   |  1.9 |     37 |  52.7 |  46.2 |       37 |  50.5 |  47.7 |  5.3 |
| trot   |  4.4 |     38 |  42.4 |  39.2 |       38 |  53.0 |  49.8 | 10.6 |
| canter |  8.6 |     38 |  39.3 |  32.4 |       38 |  58.8 |  45.0 | 14.3 |
| gallop | 14.8 |     39 |  21.5 |  12.4 |       38 |  36.6 |  26.5 | 27.7 |

"Up": the highest a sole stood off the ground in a stance window, cm.

Per foot, by the rule: max / mean slide, cm (contacts in motion.json).

| Gait   | LF          | RF          | LH          | RH          |
|--------|-------------|-------------|-------------|-------------|
| walk   | 52.6 / 51.1 | 52.7 / 51.2 | 42.6 / 41.2 | 42.5 / 41.9 |
| trot   | 39.7 / 36.9 | 39.7 / 36.9 | 42.4 / 41.3 | 42.4 / 41.6 |
| canter | 35.5 / 32.1 | 38.9 / 37.0 | 24.1 / 22.4 | 39.3 / 38.9 |
| gallop | 21.5 / 20.9 | 17.7 / 17.1 | 3.4 / 2.3   | 11.9 / 10.0 |

## walk

![walk](walk.png)

## trot

![trot](trot.png)

## canter

![canter](canter.png)

## gallop

![gallop](gallop.png)
