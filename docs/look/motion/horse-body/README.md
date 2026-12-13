# horse-body on the motion board

the horse's body (order 2.7), tacked, in V1's bay, a rider seated. Made by `node tools/motion/motion.mjs --body horse-body --build head --out docs/look/motion/horse-body`
on 2026-12-13, on our build (this checkout), REV 7e9a68a.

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
down (for V1, the shader's own stance; from order 2.4 on our build, the gait
model's feet, which it holds where they landed), with the highest the sole rose
off the ground in them.

Self-test, on the same scene: standing, moved 6 cm: LF 6.00, RF 6.00, LH 6.00, RH 6.00 cm (pass).

Slide in cm. Rule: contacts by the rule. Stance: the body's own.

| Gait   | m/s  | Rule n |   Max |  Mean | Stance n |   Max |  Mean |   Up |
|--------|------|--------|-------|-------|----------|-------|-------|------|
| walk   |  1.9 |     38 |   0.0 |   0.0 |       38 |   0.0 |   0.0 |  0.0 |
| trot   |  4.4 |     38 |   0.1 |   0.1 |       40 |   0.1 |   0.1 |  0.5 |
| canter |  8.6 |     38 |   1.8 |   0.3 |       38 |   0.6 |   0.2 |  3.8 |
| gallop | 14.8 |     39 |   1.7 |   0.3 |       39 |   0.3 |   0.1 |  0.0 |

"Up": the highest a sole stood off the ground in a stance window, cm.

Per foot, by the rule: max / mean slide, cm (contacts in motion.json).

| Gait   | LF          | RF          | LH          | RH          |
|--------|-------------|-------------|-------------|-------------|
| walk   | 0.0 / 0.0   | 0.0 / 0.0   | 0.0 / 0.0   | 0.0 / 0.0   |
| trot   | 0.1 / 0.1   | 0.1 / 0.0   | 0.1 / 0.1   | 0.1 / 0.1   |
| canter | 0.1 / 0.1   | 0.2 / 0.1   | 0.7 / 0.2   | 1.8 / 0.7   |
| gallop | 0.2 / 0.1   | 0.1 / 0.1   | 1.7 / 0.5   | 1.1 / 0.5   |

## walk

![walk](walk.png)

## trot

![trot](trot.png)

## canter

![canter](canter.png)

## gallop

![gallop](gallop.png)
