# Audit: graphics

Rendering cost and how good the 3D picture looks. Compared: this repository at `82073a9` with Pip's Pocket Forts at `1e79bf2`. No game code was changed.

**Since `44a3cec` (CS3)** the code lines named below have moved. The playroom is built by `createRoom` in `rooms/kit.js`, like the other rooms; its planks, rug and props are still in `rooms/playroom.js` and its mat colours at the end of that file. The lights are in `engine/lights.js`. A change to how a room looks also needs new numbers in `tests/render/rooms/geometry.json` (the test says how).

## Outcome

The renderer is cheap enough. The full board needs about half the draw calls of Pocket Forts and stays inside every budget. The gains are in how it looks and in work that is done for nothing:

1. New iPhones and iPads stay on a blurry picture for good (G1).
2. Three things on the mat are harder to read than they should be: the "can go" arrow of toys that face up, sleepers, and the friends' heart (G2, G3, G10).
3. The ink line breaks at feet and hard edges, and thin stray lines cross the mat in three rooms (G4, G5).
4. The board draws at full rate while the child is thinking (G7).

Every fix marked "tried" was built behind a switch in a scratch copy, looked at, and counted. All of those together: High 44 calls / 150,782 triangles, Balanced 43 / 82,016, Battery saver 21 / 16,516, against budgets of 80 / 200,000, 60 / 100,000 and 40 / 40,000.

## How this was measured

Headless Chromium with a software renderer, 1024x768 unless stated. Counts are exact. **Nothing here is a frame rate**, and no real device was used. "Inferred" marks a conclusion from the code that was not measured.

Most calls and most triangles in the opening frame of any level, per room:

| Room | High | Balanced | Battery saver |
| --- | --- | --- | --- |
| Playroom | 28 / 64,668 | 27 / 42,966 | 13 / 8,664 |
| Bathroom | 31 / 83,468 | 30 / 55,252 | 14 / 11,890 |
| Kitchen | 35 / 91,834 | 34 / 63,256 | 16 / 13,528 |
| Garden | 36 / 95,134 | 35 / 63,698 | 17 / 14,212 |
| Attic | 43 / 98,028 | 42 / 65,720 | 20 / 15,310 |
| Pocket Forts, a few levels | 62-89 / 39,596-79,750 | 69-73 / 27,361-55,181 | 33 / 8,833-18,587 |

Where the triangles go on High: ink lines 20-31k, shadow pass 20-30k, props 4-8k, Pip 3.2k, ground 1-2k.

## Findings, most valuable to the player first

### G1. New phones and tablets stay blurry
**Fixed** in `5f04e63` (GA). Balanced draws up to 2 pixels per CSS pixel and "auto" climbs at a level load; an old device (iOS 15 or older, 320 px) stays at 1.5 and at Balanced. Why that differs from the fix below: `docs/progress/fix-GA.md`. The text below is the state at 82073a9.
- **Evidence.** `firstQuality` (`src/render/engine/quality.js:41`) gives every iPhone, iPad and touch screen `balanced`, whose pixel ratio is capped at 1.5 (line 20). `render()` in `Engine.js` only steps down. An iPhone with iOS 26 at 393x852, ratio 3, therefore draws at 1.5 and never improves. `src/platform/device-class.js` works out a `ceiling` for climbing, but only its own test uses it.
- **Forts.** Climbs after four good windows, never above the ceiling (`src/render/QualityManager.js:200-217`, `src/platform/device-class.js:31-39`).
- **Fix, two steps.** (a) Raise the Balanced cap to 2 and keep the limit of 1.2 million pixels. A 375x667 phone goes to 2.0 and a 393x852 phone to 1.89; an iPad Air 2 stays where it is, at 1.235, because the pixel limit decides there. (b) Let "auto" climb one step, only when a level loads, so nothing changes in the child's hands. Condition: four windows in a row at 57 fps or more. Ceiling `balanced` for iOS 15 and older and for screens 320 px wide. After a step down, do not climb again in that visit.
- **Watch out.** Put the ceiling in `quality.js`, next to its own copy of the iOS check, and let `device-class.js` go: the code structure audit (finding 12) calls it dead code, and `render/` may not import `platform/`. The performance audit wants the watch to sample only while something moves (its P2). Four windows are twelve seconds of movement, so keep the count across levels. iPads in Low Power Mode run at 30 fps and will not climb, which is right.
- **Files.** `engine/quality.js`, `engine/Engine.js`, `scene/BoardScene.js` (`load`), `src/platform/device-class.js` and its test, `tests/render/engine/quality.test.js` (line 25 expects 1.5), the table in `docs/architecture.md` section 4.
- **Size** S for (a), M for (b). **Risk** medium: an old small iPhone draws up to 1.8 times the pixels. Test on a device; the step down stays as the safety net.

### G2. The "can go" arrow covers the face of toys that drive away from the child
**Fixed** in `fc2682b` (GB). Differences from the fix below, and why: `docs/progress/fix-GB.md`. The text below is the state at 82073a9.
- **Evidence.** `showChevrons` (`scene/BoardScene.js:68-80`) puts the arrow 0.76 ahead, or 0.62 at the top edge of the mat. From this camera the toy's head is in that spot. Along one solution of all 40 levels, 161 of 707 arrows (23%) belong to toys facing up, 55 of them at the top edge; 39 of 40 levels have at least one. Level 32 is the worst: arrow and heart both cover the duck.
- **Fix (tried).** For toys facing up, place the arrow 1.06 from the middle of a one-tile toy and 1.52 from the middle of the train, also at the edge. In `framePoints` (`scene/fit.js:27`) add the point `[0, 0, -rows / 2 - 0.45]`, only for levels with an up-facing toy on the top row (17 levels).
- **Cost.** Tiles there shrink by at most 5%:

| Screen | Tile now | With the point at 0.45 (width) | With the whole arrow, 0.71 |
| --- | --- | --- | --- |
| 375x667 | 64.0 x 54.0 | 62.7 | 61.1 x 51.5 |
| 320x568 | 52.3 x 44.1 | 50.2 | 48.9 x 41.2 |
| 667x375 | 45.4 x 38.3 | 43.6 | 42.5 x 35.9 |
| 1024x768 | 74.4 x 62.7 | 71.5 | 69.7 x 58.7 |

- **Watch out.** 0.71 breaks the 50x42 minimum of `tests/render/scene/layout.test.js` at 320x568; 0.45 should just hold (heights inferred). The tip then sticks out into the margin under the top buttons: check that it does not go behind them.
- **Files.** `scene/BoardScene.js`, `scene/fit.js`, `layout.test.js`. **Size** S. **Risk** low.

### G3. Sleepers do not stand out
**Fixed** in `fc2682b` (GB). The text below is the state at 82073a9.
- **Evidence.** The cushion `#c3b1ee` (`toys/parts.js:66-70`) is almost the colour of the pale mats in the kitchen and attic. The letters z always drift right (`toys/ToyBatch.js:154`): over the key of a toy facing left, and over the head of a toy facing up. A sleeper's body has the same bright colour as one that can be tapped.
- **Fix (tried).** Mix the body 42% towards `#6f6fa8` while the eyes are shut. Make the cushion two layers: rim `#8f7fd6`, 0.96 wide and 0.09 high, top `#b8a9ee`, 0.78 wide. For toys facing left, start the letters at `hx - 0.3` and drift left; for toys facing up, start at `hx + 0.16`.
- **Watch out.** Shape stays the first signal (cap, eyes, cushion, letters), so rule 3 holds. The tint must go when the eyes open, also in the middle of a chain. Look at purple toys and at a greyscale picture.
- **Files.** `toys/ToyBatch.js`, `toys/parts.js`, `tests/render/toys/*`. **Size** S. **Risk** low.

### G4. The ink line is broken at feet and hard edges
**Fixed** in `8f0d9cd` (GC). The direction is also stretched at a corner, so the line keeps its width there. Details: `docs/progress/fix-GC.md`. The text below is the state at 82073a9.
- **Evidence.** The hull moves each vertex along its own normal (`engine/materials.js:87`). At a hard edge, two faces have different normals, so the hull tears open: chest, books, plates, mat corners, Pip's boots. At the bottom the line sinks into the floor. Pip and the props stand at -0.3 while the rugs lie up to 0.045 higher.
- **Forts** has the same hull (`src/render/materials.js:83`), so this goes further than the reference.
- **Fix (tried).** In `merge()` (`engine/geo.js`) add an attribute `inkNormal`: the average normal of all vertices of that part in the same place. The hull uses it, and then keeps `transformed.y` at least 0.004 above a floor: 0 for toys and Pip, -0.25 for the room. Raise Pip by 0.045 in `companion.js` `place`. No extra triangles.
- **Watch out.** Every geometry with an ink line must pass through `merge()`, or it has no `inkNormal`; add a test for that. `geo.test.js:41` lists the attributes. Check portraits and the shelf too. The averaging costs time when a level loads: roughly 2-10 ms more per room here, on 12-24 ms. Round to whole numbers as map keys instead of making strings if that shows.
- **Files.** `engine/geo.js`, `engine/materials.js`, `scene/companion.js`, `geo.test.js`. **Size** M. **Risk** medium: it touches every model.

### G5. Thin lines across the mat, rug, chest and train
**Fixed** in `a6598f1` (GC). Still only seen in a software renderer. The text below is the state at 82073a9.
- **Evidence.** In the playroom, garden and attic, at every quality and most visibly at phone size. The planks and strips are boxes 40 units long (`rooms/playroom.js:25`, `rooms/kit.js:54`). Their side walls are seen exactly edge-on and leave stray pixels on top of what lies in front.
- **Fix (tried).** Keep only the top face of each plank, as `tiles()` in `kit.js` does with `flat()`. The lines are gone and the attic saves about 800 triangles a frame.
- **Not proven.** Seen in a software renderer. A real GPU is more precise and may show fewer lines or none. The fix is worth it either way: it removes invisible work.
- **Files.** `rooms/playroom.js`, `rooms/kit.js`. **Size** S. **Risk** low.

### G6. On Battery saver the toys float
**Fixed** in `fc2682b` (GB), for toys on the mat (not Pip or the chest). The text below is the state at 82073a9.
- **Evidence.** This quality has no shadows and nothing in their place.
- **Forts** keeps a soft contact ring at every quality (`board/FortBatch.js:206-216`) and darkens the foot of its models (`biomes/biome-geometry.js:41-59`).
- **Fix (tried).** One instanced soft disc under each toy: a 64 px canvas gradient on a `MeshBasicMaterial`, `depthWrite: false`, opacity 0.75, at height 0.006, or 0.052 on a cushion, fading as the toy hops. One draw call and two triangles per toy. It looks better at the other qualities too. Pip and the chest can be extra instances (not tried).
- **Files.** New `toys/contact.js`, `toys/ToyBatch.js`, budget tests. **Size** S. **Risk** low.

### G7. Full-rate drawing while nothing happens
**Fixed** in `170ed0b` (P2), the shadow map too: it is redrawn ten times a second at rest. Numbers in `docs/progress/fix-P2.md`. The text below is the state at 82073a9.
- **Evidence.** The same as finding 1 of `docs/audit/performance.md`: `src/app/loop.js:15-21` draws every frame, and with calm motion on, ten of ten successive idle frames were identical to the pixel. That audit has the fix for the frame rate (its package P2). Follow it.
- **What graphics adds: the shadow map.** It is drawn again in every frame, with 6-8k triangles of furniture that never moves. Not redrawing it on level 40 saves: High 43 / 97,472 to 32 / 67,950, Balanced 42 / 64,660 to 31 / 43,304 (measured).
- **Fix.** `renderer.shadowMap.autoUpdate = false`, and `needsUpdate = true` on load, a quality change, a returned context, during acts and Pip's jumps, and about ten times a second at rest. Together with 30 draws a second at rest, Balanced on level 40 goes from about 2,520 calls and 3.9 million triangles a second to about 930 and 1.3 million: 65% less (calculated from the counts).
- **Watch out.** At ten times a second the shadow of a gently rocking toy may stutter; look at it, and choose a higher rate if so. Portraits use the same renderer, but without a light that casts, so they should not use up `needsUpdate` (inferred from Three.js).
- **Files.** `engine/Engine.js` and the signal for "something moves" from P2. **Size** S on top of P2. **Risk** medium: a missed update leaves a shadow behind.

### G8. Round shapes are angular on High
**Fixed** in `81a9440` and `2c104e0` (GC), in smaller steps than below, to keep room in the budget: `docs/progress/fix-GC.md`. The text below is the state at 82073a9.
- **Evidence.** The rooms use Balanced detail even on High (`rooms/playroom.js:139`, `rooms/kit.js:93`). Pip, the largest thing the child looks at, has a visibly angular head, and a tail with 7 sides. High has room: half its triangle budget is unused.
- **Fix (tried).** Add a detail `room` in `DETAIL`: `{ level: 2, box: 2, big: [22, 14], mid: [14, 9], small: [10, 6], tiny: [7, 4], sides: 18, ring: [7, 22], tube: [10, 7] }`. Use it for rooms on High and for Pip on High and Balanced. Give the tail more sides than 7. The largest kitchen level goes from 92k to about 129k triangles on High.
- **Cost.** Building a room on High takes about 1.7 times as long (garden 23 to 39 ms here, 55 ms together with G4). Performance finding 3 (keep the room when it does not change) removes most of those builds, so do that first.
- **Files.** `engine/geo.js`, `rooms/playroom.js`, `rooms/kit.js`, `pip/Pip.js`, `pip/pipModel.js`, `shelf/shelfScene.js:198`. **Size** S. **Risk** low; do it after G5 and rerun the budget tests.

### G9. The first mat has the colour of the first toys
**Fixed** in `e3f8d78` (GC). The text below is the state at 82073a9.
- **Evidence.** The playroom mat is teal (`rooms/playroom.js:13`), and levels 1-8 each have one to three teal or green toys. The first minutes of the game have the weakest contrast.
- **Fix (tried).** Cream tiles `#fbeed3` and `#f4e0b9`, with the teal edge kept. Toys, ink and shadows stand out clearly better.
- **Files.** `rooms/playroom.js`. **Size** S. **Risk** low; it is a matter of taste, so let the design audit agree.

### G10. The friends' heart hides the key
**Fixed** in `fc2682b` (GB), the band too. The text below is the state at 82073a9.
- **Evidence.** The heart hangs in the middle of the pair (`scene/extras/ribbons.js:125-127`). When the friends stand one behind the other, that is on the key or face of the front one, and the band sinks into the bodies.
- **Fix (tried for the heart).** When the pair is vertical, move the heart 0.46 to the left and 0.12 down. The band should bow out to the same side (not tried).
- **Files.** `scene/extras/ribbons.js`. **Size** S. **Risk** low.

### G11. Colours are slightly washed out
**Fixed** in `f352b85` and `fc9c4aa` (GC): `src/render/engine/tone.js`. The text below is the state at 82073a9.
- **Evidence.** Pocket Forts grades its picture, on High only, with extra passes (`src/render/PostFX.js`). Do not copy that: it costs full-screen passes and loses the built-in edge smoothing.
- **Fix (tried).** Fill in `CustomToneMapping` of Three.js: ACES first, then saturation 1.16 and a tint of `vec3(0.94, 0.96, 1.07)` in the shadows that ends at a brightness of 0.26. No extra pass, so every quality gets it. Use one shared function for `engine/Engine.js` and `shelf/ShelfView.js`, or the shelf looks different from the board.
- **Files.** Those two and `engine/materials.js`. **Size** S. **Risk** low; judge it on a real screen.

### G12. Small things
The first point (key speed) is **fixed** in `fc2682b` (GB). The second (fill light) is **fixed** in `f352b85` (GC). The fourth (no wind-up or stretch) is **fixed** in `7332370` (V-C).
- The key turns a fixed step per frame during a drive (`scene/acts.js:161,170`), so twice as fast at 120 Hz. Multiply by `dt`.
- Battery saver still calculates the fill light. Forts takes it out and makes the sky light stronger (`board/BoardScene.js:432-451`).
- On the start screen Pip's pink rug is cut off flat at the bottom of the canvas (`shelf/shelfScene.js:153`). The start screen audit has the fix (finding 8, its package S2); leave it there.
- A toy leaves without winding up or stretching: `squash` is 0 for the whole drive (`scene/acts.js:156`). A short squash first would give it weight. This belongs to game feel, so the design audit decides.
- Floors have no texture; Forts has some. Low value from this camera. Leave it.

## Already as good or better than Pocket Forts
- Half the draw calls, with shared instanced keys, eyes, caps and cushions.
- Ink on toys and Pip on Balanced too.
- Direct drawing with built-in edge smoothing; no extra passes to maintain.
- The same soft shading and lights.
- Recovery after a lost graphics context, and draw budgets tested in Node.
- Drives, chains and waking are easy to follow in a strip of 12 frames (level 9).

## Fix packages

Checked against the audits of performance, code structure, start screen and PWA. Design and settings were not on `develop` yet.

**Order.**
1. CS3 of the code structure audit. It makes the playroom use `kit.js` and moves the lights to `engine/lights.js`, so G4, G5, G8 and G11 are done in one place instead of two.
2. P1 and P2 of the performance audit. They change `BoardScene.js` and the frame watch. **P2 takes the shadow map of G7 along**; there is no separate package for it.
3. GA.
4. GB and GC at the same time. They share no source files. If both need `tests/render/toys/budget.test.js`, GC goes last.

GB can start earlier if the player should see something soon. It then shares only `BoardScene.js` with P1 and P2 and must not run beside them.

### GA. Sharp (G1)
- **Owns** `engine/quality.js`, `engine/Engine.js`, `scene/BoardScene.js` (`load` only), `src/platform/device-class.js` and its test, `quality.test.js`, the budget table in `docs/architecture.md`.
- **Done when** at screen ratio 2, Balanced draws at 2 on 375x667 and at 1.235 on 1024x768; auto climbs only at a level load, never above the ceiling and never after a step down, with tests; a quality chosen by a grown-up does not move; `npm run e2e` is green.
- **Overlap** Performance P1 and P2 (`BoardScene.js`, `Engine.js`), code structure (`device-class.js`).

### GB. The board reads better (G2, G3, G6, G10, key speed from G12)
**Done** in `fc2682b` (GB); report in `docs/progress/fix-GB.md`.
- **Owns** `scene/BoardScene.js` (`showChevrons` only), `scene/fit.js`, `scene/acts.js`, `scene/extras/ribbons.js`, `toys/ToyBatch.js`, `toys/parts.js`, new `toys/contact.js`, the tests in `tests/render/scene` and `tests/render/toys`.
- **Done when** screenshots of levels 8, 24, 32 and 40 at 375x667 and 1024x768 show each arrow, key, face and sleeper free; the same in greyscale; the tile minimums hold without changing them; the budgets hold.
- **Overlap** Design (look of the board, game feel), code structure CS5 (`acts.js`).

### GC. Clean models and colour (G4, G5, G8, G9, G11, fill light from G12)
- **Owns** `engine/geo.js`, `engine/materials.js`, lights and tone mapping in `engine/`, `rooms/*`, `pip/*`, `scene/companion.js` (`place` only), `shelf/shelfScene.js`, `shelf/ShelfView.js`, the tests in `tests/render/engine`, `rooms`, `pip` and `shelf`.
- **Order inside** G5, G9, G4, G8, G11, each its own push.
- **Done when** screenshots of one level per room, the start screen and the shelf show closed ink lines and no stray lines; a test proves that every inked geometry has `inkNormal`; the budgets hold on all 40 levels; the time to build each room is in the report, before and after.
- **Overlap** Start screen S2 (`shelfScene.js`; GC first, since Pip's model changes there), PWA (its screenshots come after GC), design (mat colour), performance P2 and code structure CS4 (`shelf/`).

## Needs a real device
- Frame rate, heat and battery on an iPad Air 2 and an old small iPhone, above all after G1.
- Whether the lines of G5 show on a real GPU.
- Colour after G11.
- Whether a child tells sleepers from toys that can go.
