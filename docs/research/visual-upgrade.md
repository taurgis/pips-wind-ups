# Better pictures without losing frames

Researched and tried out on 2026-12-22. **State: V1 to V5 were chosen on 2026-12-22, V6 was not. All five are built: V1 (clear colours) and V2 (shiny tin) ([report](../progress/visual-V-A.md)), V3 (light on the floor) and V4 (evening light) ([report](../progress/visual-V-B.md), which says where they differ from the text below), and V5 (livelier driving, [report](../progress/visual-V-C.md)), with at most 240 extra triangles. See [Build packages](#build-packages).**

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
- **Watch** calm motion must turn it all off. Awake toys must not blink: closed eyes mean sleep. The hop has to report itself to the rule that lowers the frame rate at rest (P2), and the hop must not make the game draw at full speed all the time.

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

## Build packages

Three packages, one thread each, by the rules in `CLAUDE.md`. "After" means that the report of that package says done on `develop`. The names GA, GB, GC, P, DS, SND and L are the packages of `docs/audit/` and [the level plan](../level-plan.md). The report goes in `docs/progress/visual-V-A.md`, `-V-B.md` and `-V-C.md`.

| Package | Size | After | Before |
| --- | --- | --- | --- |
| V-A Colour and shine (V1, V2) | M | GA, GB with DS3, GC | V-B, L3, ST-S2, the screenshots of PWA-4 |
| V-B Light on the floor and evening (V3, V4) | L | V-A, P1, P2 | L5 |
| V-C Livelier driving (V5) | M | GB with DS3, P2, DS2, SND-2, DS6 | L4 |

V-C shares no files with V-A and V-B and may run beside them. L3 draws missing tiles in `rooms/kit.js`, so V-B and L3 must not run at the same time.

### V-A Colour and shine
**Owns** `src/render/engine/{Engine,materials,lights,tone}.js`, `src/render/toys/{ToyBatch,parts}.js`, the tone mapping line in `src/render/shelf/ShelfView.js`, `tests/render/engine/`, `tests/render/toys/`.
- One tone mapping function for board, shelf and start screen. It replaces what G11 filled in (`src/render/engine/tone.js`, which all canvases already use) and keeps its cool tint in the shadows. Pale colours take the neutral curve, rich colours the film curve, mixed by the saturation of the pixel.
- The highlight on toys only: a hard edge, stronger on brass. No texture. None on eyes, and none on Pip, floor or props.
- Two pushes, colour first, so that each can be reverted alone.

**Done when**
- calls and triangles of all 40 levels are the same as before in the three qualities;
- screenshots at 375x667 and 1024x768 of one level per room, the shelf and the start screen are shown before and after, and yellow toys, keys and chevrons are still yellow, red still red, Pip still orange;
- chevrons and sleepers are as readable in greyscale as before;
- time per frame in the software renderer is reported against the version before, several rounds in turn, and is not more than 10% higher.

### V-B Light on the floor and evening
**Owns** `src/render/rooms/`, a new `src/render/rooms/light.js`, the floor shader in `src/render/engine/materials.js`, the two light values in `src/render/engine/lights.js`, the key of the kept room, `tests/render/rooms/`.
- A shader for flat ground: one constant light, a lookup for the shadow, a lookup for the painted light. Not the toon shader with a texture added, which cost 54% here. First push this shader alone and show that the picture stays the same.
- One texture of 128 x 128, painted from the mat size and the feet of the props, kept with the room of P1 and thrown away with it. Props take the light in their vertex colours.
- Light is a set of values per room: day, evening, window or not. The garden, and any other outdoor room, has no window. The key of the kept room holds the light.
- No detail tile (wood grain, weave, grass) in this package.
- Evening is built and tested, but levels 1 to 40 stay in daylight. L5 uses it for later visits.

**Done when**
- calls and triangles stay the same, and one small texture is added and freed again on a room change, with a test;
- all five rooms are shown by day and in the evening at both sizes, and toys, chevrons and sleepers stand out in greyscale;
- time to paint is reported, and painting never happens during play;
- time per frame is reported as in V-A, together with V-A not more than 10% above the version before both;
- `docs/architecture.md` says how a room gets its light, for L5.

### V-C Livelier driving
**Owns** `src/render/scene/{acts,cast,effects}.js`, `tests/render/scene/`.
- Crouch before leaving, stretch while speeding up, a small squash in the hop. DS6 added no movement to the landing (only a buzz on Android, sent with the `chest` cue), so the squash is all new here.
- Dust from one instanced mesh that is hidden when it is empty, so it costs a call only while something drives. No buffer is made during play.
- At rest one toy that can go gives a small hop now and then, never two at once and never a sleeper. It reports itself to the rule of P2, and the board goes back to rest after it.
- With calm motion: no crouch, stretch, dust or hop.
- A tap is answered as fast as now. The whole drive takes at most 0.1 seconds longer, and the waiting taps of DS2 keep working.
- Changed afterwards, 2026-12-22, on the owner's ask: a toy no longer flies to the chest but drives along the mat's edge and hops in from beside it. It reaches the chest later, and the next tap no longer waits for that ([report](../progress/visual-V-C.md#along-the-edge)).

**Done when**
- tests show that the hop picks one free toy, that calm motion holds everything back, and that the board rests again between hops;
- the budget test covers 16 toys with dust;
- undo, Start over and Home in the middle of a drive leave no dust and no crooked toy;
- frames of a drive that wakes a sleeper are shown, before and after.

After V-B someone has to try the game on an old iPad or iPhone, see below. If it falls short, V3 goes off on Balanced first.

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
- V5 with calm motion on. The proof does not yet hold back everything there, the first puff for one. Package V-C must.
