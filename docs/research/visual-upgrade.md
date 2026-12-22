# Better pictures without losing frames

Researched and tried out on 2026-12-22. **State: proposals, not chosen yet. Nothing here is in the game.**

The question: what can make the game look better without costing frame rate on older iPads and iPhones? The repairs of [the graphics audit](../audit/graphics.md) (GA, GB, GC) were already decided. They are the starting point here, called "now" below, and not a proposal.

"Tried" means built in a copy of the game and looked at in headless Chromium with a software renderer. No real iPad or iPhone was used, so nothing below promises a frame rate. "Inferred" marks a conclusion of ours that no source or measurement states.

## In short

| Proposal | What a child sees | Extra draw calls | Extra triangles | Advice |
| --- | --- | --- | --- | --- |
| V1 Clear colours | White is white, pale floors and mats get their colour back. Toys and Pip stay warm. | 0 | 0 | Do |
| V2 Shiny tin | A crisp streak of light on trains, robots and keys | 0 | 0 | Do |
| V3 Light on the floor | Sun through a window, soft shade under the mat and the props, calm edges | 0 | 0 | Do |
| V4 Evening light | A warm pool of light on the mat, dusk around it | 0 | 0 | Do, for the evening rooms of [the level plan](../level-plan.md) (L5) |
| V5 Livelier driving | A toy crouches, stretches, leaves dust. At rest one free toy at a time gives a small hop. | 1 while something drives | about 1,000 while something drives | Do |
| V6 Rounder toys | Fewer corners in wheels, keys and heads | 0 | up to 23,000 on High | Leave |

All of it is code. There are no image files, so the download grows only by a few kilobytes of source.

## What limits an old iPad

- Apple's chips draw a frame in tiles and shade only the visible opaque pixels. Saving a picture and reading it back for a next pass costs memory traffic. Edge smoothing (MSAA) is cheap on them. [Apple: tile-based deferred rendering](https://developer.apple.com/documentation/metal/tailor-your-apps-for-apple-gpus-and-tile-based-deferred-rendering), [WWDC20: optimize Metal apps](https://developer.apple.com/videos/play/wwdc2020/10632)
- The iPad Air 2 has a GXA6850, about 230 GFLOPS at an estimated clock. It ran the GFXBench Manhattan scene off screen at about 35 frames per second. [Notebookcheck](https://www.notebookcheck.net/Imagination-PowerVR-GX6650.128993.0.html)
- WebGL in Safari on iOS 15 had its own faults: filling buffers during play made the processor wait for the graphics chip ([WebKit 230749](https://bugs.webkit.org/show_bug.cgi?id=230749), [WebKit 239015](https://bugs.webkit.org/show_bug.cgi?id=239015)). Drawing many copies in one call was slow in iOS 14 and fixed in 15 ([WebKit 218949](https://bugs.webkit.org/show_bug.cgi?id=218949)).

What we take from this (inferred): add no full-screen pass, no new draw calls at rest and no buffers that change every frame. A little more arithmetic in a shader that already runs is the cheapest place to win. The floor fills most of the screen, so a sum saved there pays for a sum elsewhere.

## The proposals

### V1 Clear colours
The game uses the ACES film curve. The makers of a newer curve explain why that is wrong for objects with a colour of their own: ACES takes away saturation, and a paper-white surface never becomes white. Theirs, Khronos PBR Neutral, leaves colours alone up to a brightness of 0.8 and needs three divisions. [model-viewer: tone mapping](https://modelviewer.dev/examples/tone-mapping)

Tried: the neutral curve for everything. Whites were right, but yellow toys turned ochre, red turned brick and Pip turned brown, because our lamp is warm and the film curve had been hiding it. The version that works mixes the two: pale colours take the neutral curve with a small white correction, rich colours keep the film curve with a little more saturation. The mix follows the saturation of the pixel.

- **Cost** arithmetic in `CustomToneMapping`, which G11 fills in anyway. Same on every quality.
- **Watch** the shelf must use the same function, or it looks different from the board. Yellow chevrons and keys are the test: they must stay yellow.

### V2 Shiny tin
Valve gave the characters of Team Fortress 2 crisp highlights and bright rims because these make a shape readable at a glance. [Illustrative Rendering in Team Fortress 2](https://www.cs.princeton.edu/courses/archive/fall07/cos597B/papers/mitchell-team-fortress.pdf) Tin toys are also simply shiny.

Tried: a hard-edged highlight, computed from the normal and the light, on toys only. Eyes get none, because a streak made them grey. Cloth, floor and props stay matt, so the toys stand out.

- **Cost** a few sums on the pixels of the toys, a small part of the screen.
- **Not a matcap.** That is the usual cheap trick: one picture of a shiny ball as lighting. [An article by PlayKids](https://medium.com/playkids-tech-blog/matcap-render-art-pipeline-optimization-for-mobile-devices-4e1a520b9f1a) warns that it ignores the lights of the scene. The sum does the same work without a texture and follows our lamp.

### V3 Light on the floor
Assemble with Care, a calm tidy-up game that also ran on iPads, uses a painted shadow texture for the places that light does not reach, takes noise from a texture instead of computing it, keeps the background calmer than the objects, and left out depth of field because of its cost and because it hid things. [ustwo games](https://ustwogames.co.uk/news/technical-art-in-assemble-with-care/)

Tried: one texture of 128 x 128 for the whole floor, painted by the game when a level loads. It holds a pool of light around the mat, the panes of a window, and soft shade under the mat and the props. Props get the light of their spot in their vertex colours, so they need no lookup. The garden has no window.

- **Cost** 64 KB of texture memory and about 9-15 ms per level load here. It can be kept per room and mat size.
- **The floor needs its own shader.** In the full toon shader this was 54% more work per frame here, far too much. The floor is flat, so its light is one constant and only the shadow has to be looked up. That shader alone is a little cheaper than now, and the picture is the same: 0.2% of the pixels differ clearly, at the edges of shadows.
- **Wood grain, weave and grass** from one small detail tile looked nice but cost 17% more in the software renderer. Only for High, if at all. The proposal does not count on it.
- **Keep it calm.** In a reading study with 117 children of about 7, extra pictures drew their eyes away and lowered understanding from 72% to 59%, while taking them out did not make it less fun. [Carnegie Mellon, 2021](https://www.cmu.edu/dietrich/psychology/cs/research-teaching/docs/reading-study_2021.pdf) That a busy floor would do the same to a puzzle is inferred.

### V4 Evening light
V3 with other values: blue dusk far from the mat, a warm pool on it. Toys are not dimmed, because only floor and props take the painted light. L5 asks for other light on a second and third visit as values, not as a copied file, and this is that.

- **Cost** the same as V3.
- **Checked** in greyscale on levels 14 and 28: chevrons, sleepers and nightcaps stay readable.

### V5 Livelier driving
Tried on level 6: the toy crouches before it leaves, stretches while it speeds up and leaves a few dust puffs. At rest, one toy that can go gives a small hop, never two at once. A study with adults found that small effects like these made reading on screen more fun. [Text effects, 2025](https://arxiv.org/html/2512.13695) We found nothing that tested it with children.

- **Cost** 1 draw call for the puffs, while something drives.
- **Watch** calm motion turns it all off. Awake toys must not blink: closed eyes mean sleep. The hop has to report itself to the rule that lowers the frame rate at rest (P2), and the hop must not make the game draw at full speed all the time.

### V6 Rounder toys: leave it
Tried: finer shapes for the toys and Pip, with the coarse shape for the shadow taken from a second range in the same buffer, so no extra calls. On High the wheels, keys and heads are smoother. On Balanced, where iPads and iPhones start, the difference is hardly visible. With 16 toys High reaches 172,112 of 200,000 triangles (now 149,438), and the new toys of L3 need that room.

One part is worth keeping in mind: drawing the coarse shape into the shadow map saves triangles without a visible change. Balanced with 16 toys went from 89,828 to 88,716 while the toys themselves became finer.

## Measured

Draw calls and triangles of V1, V2 and V3 together, 1024x768:

| Level 14 | Now | With V1, V2, V3 | Budget |
| --- | --- | --- | --- |
| High | 32 / 126,852 | 32 / 126,852 | 80 / 200,000 |
| Balanced | 31 / 67,844 | 31 / 67,844 | 60 / 100,000 |
| Battery saver | 15 / 12,064 | 15 / 12,064 | 40 / 40,000 |

"Now" already has GA, GB and GC in it, which is why it is higher than the table in [research.md](../research.md). The fullest case, 16 toys on level 40, is 43 / 89,828 on Balanced and stays the same.

Time per frame in the software renderer, level 14, 1024x768 at ratio 1, median of four rounds:

| | Now | V1, V2, V3 | V1, V2, V3, V4 |
| --- | --- | --- | --- |
| Balanced | 137.7 ms | 149.8 ms (+9%) | 143.2 ms (+4%) |
| Battery saver | 71.3 ms | 77.4 ms (+9%) | not measured |

Repeated runs differ by about 5%, and evening cannot really be cheaper than day, so read this as "a few percent, at most about 10". A processor pays more for a texture lookup than a graphics chip does, so the share on a real device is probably lower (inferred).

## Looked at and dropped

| Idea | Why not |
| --- | --- |
| Glow (bloom), or any chain of effects over the whole screen | Extra full-screen passes, just what tile chips are bad at, and the built-in edge smoothing is lost. Pocket Forts measured 13 extra calls for no visible gain and took it out ([performance-postfx.md](https://github.com/taurgis/pips-pocket-forts/blob/main/docs/research/performance-postfx.md)). |
| Blurred background (depth of field) | Full-screen pass, and it hides things. ustwo dropped it as well. |
| Computed soft shadow per pixel (SSAO) | Full-screen pass with many lookups. V3 paints the same shade once. |
| Matcap textures | See V2. |
| Painted light in the full toon shader | 54% more work per frame here. |
| Blinking toys | Closed eyes mean sleep. |
| Shiny eyes | Turned grey and lost their look. |

## Checking on a real iPad or iPhone

1. Open the same full level (40) without and with the change on the oldest device at hand, on Balanced.
2. Let five toys drive. Compare the frames per second and the slowest frame.
3. Play for five minutes and feel whether the device gets warmer than before.
4. Do it again on Battery saver.

Accept a proposal if the frame rate while driving does not drop by more than 2 frames per second. If it does, take V3 off Balanced first; the floor covers the most pixels.

## What would suit Pocket Forts

Not tried there.
- V1, if whites look grey or yellow there too. It is one function.
- The plain floor shader, for large flat areas that take only a shadow.
- The coarse shape for the shadow map, for animals with many triangles.

## Not checked

- Any real device: frame rate, heat, and how the colours look on a real screen.
- `npm run verify` and the browser tests with these changes. The tried-out code is a proof, not something to merge.
- The shelf and the start screen with V1.
- V5 with a child who dislikes movement on screen; only the setting for calm motion was looked at.
