# V-C: livelier driving

Status: done. The owner tried the first round on an iPad on 2026-12-22 and found it fine. The owner tried the second round, the way along the edge, on the same day on an iPad: it runs smoothly.

Proposal V5 of [the visual research](../research/visual-upgrade.md). First round: `7332370`. The way along the edge: `187ca86`, with its contract line in `fbf019b`.

## What changed

- **A drive** (`render/scene/acts.js`). The toy crouches in the 0.14 s it winds up, shoots off tall and is back to its own shape by the end. It stretches a little in the hop into the chest. A bump starts the same way.
- **Dust** (`render/scene/effects.js`, mesh `dust`). Five puffs when a toy sets off, two more every 0.55 of a tile. At most 24, each a flat disc of 10 triangles that faces the camera. The mesh is hidden while there is none.
- **Landing** (`cast.land`). The toy is flat for 0.12 s in the chest. It runs beside whatever comes next, so `play()` resolves when it did before and `solved` still starts 0.2 s after the last landing.
- **Hop at rest** (`cast.js`). After 4 s without anything happening, one toy that can go gives two small bounces (0.5 s), then the next one 4 s later, in turn. Never a sleeper, never two, and not while a finger or one of Pip's questions lights the mat. `cast.moving` is in the board's `lively`, so the hop is drawn on every frame and the board rests again after it.
- **Calm motion:** none of the four.

## Cost

Of the first round; the second changes when `play()` resolves, see [Along the edge](#along-the-edge).

- **A drive takes exactly as long as before**, and a tap is answered in the same frame.
- **While something drives:** one draw call more and at most 240 triangles. Seen in the browser on level 6 at 375x667: at most 32 calls and 43,772 triangles, before 31 and 43,638.
- **No new shader program.** The dust is made `transparent` so that it uses the chevrons' program, which the first picture of a level has built. Counted on level 6: 4 programs are linked during the first drive, both with and without this change.
- **At rest:** a hop is drawn at the full rate for 0.5 s in every 4.5 s. On a 60 Hz screen that is about 3 pictures a second more than the 30 of before, on average. This is the one place where the game now does more work while nothing happens. `HOP_AFTER` in `cast.js` makes it rarer.

## Done when

| Line | How it was checked |
| --- | --- |
| The hop picks one free toy | `tests/render/scene/life.test.js`: each free toy in turn, never two, never the sleeper or the blocked one |
| Calm motion holds everything back | The same file: no crouch, hop, dust or squash at rest and during a drive |
| The board rests between hops | The same file |
| The budget test covers 16 toys with dust | `layout.test.js`, the fullest mat with the dust at its fullest: 8 draw calls of 8, 3,916 triangles of 4,000 |
| Step back, Start over and Home in the middle of a drive leave no dust and no crooked toy | `life.test.js`, at five moments, for Step back and for another level loading (which is what Play after Home does) |
| Frames of a drive that wakes a sleeper, before and after | Level 6 in headless Chromium with a stopped clock, both versions frame by frame, shown to the owner as a film |
| A tap as fast as now, a drive at most 0.1 s longer, waiting taps keep working | No duration changed. `play()` resolves as the last toy lands (tested); the app tests of the waiting taps are unchanged and green |
| `npm run verify`, `npm run e2e` | Green; the browser test ran here in the four parts of CI |

The first try of the dust used rounder puffs of 20 triangles, 40 of them. That put the board at 4,476 triangles in the budget test, over its 4,000, so the puffs became discs.

`lively.test.js` changed how it sets up: a free toy now hops after a while, so the tests about other things give the board no free toy. The test of keys that turn keeps them and stops just short of the first hop.

## Along the edge

Asked by the owner after trying the first round: a toy should not fly to the chest, but drive along the side of the mat and then hop in.

- **The way** (`render/scene/rim.js`). Over the last 0.7 tile of its road a toy shrinks to 0.58 (a train to 0.5) and takes the corner onto the mat's edge, 0.17 tile outside the tiles. It drives to the near edge, along it to 0.55 tile beside the chest, and hops in. A toy that leaves at the top goes round by the shorter side. One that leaves right above the chest hops from there. A road that ends at a hole inside a mat jumps to the nearest edge first.
- **No driving through each other.** On one side the toy with the shortest way left moves first, and the next one keeps behind it. Toys from the left and the right hop in from two points 1.1 tiles apart.
- **The next tap does not wait.** `play()` resolves as the toys leave the mat, about 0.4 s sooner than before. A toy is in the chest at most 1.1 s later (0.8 s on the edge at most, 0.3 s hop). Its note and buzz come then, and the notes still climb in the order of landing.
- **The last toy** and a dead end: everything on its way hurries, and `play()` waits for it, at most about 0.65 s after the toy left the mat (before: 0.42 s). So the card comes about a quarter of a second later.
- **Step back, Start over, another level** put such a toy back or drop it, without a note afterwards. A toy of an earlier tap drives on.
- **Calm motion:** as before the first round, the toy shrinks where it left and appears in the chest.
- **Cost:** no new mesh and no new draw call; the dust on the edge comes from the same 24 puffs.

Checked with `tests/render/scene/rim.test.js` (the way from every side stays off the tiles, keeping apart, the next tap, the last toy, Step back and loading, calm, and that the edge is in view at 320x568 to 1024x768), and frame by frame with a stopped clock on levels 6 and 12 at 375x667, 320x568 and 1024x768. `play.test.js` now waits for the toys to arrive before it looks in the chest. The board test of the contract changed with it (`src/contracts.js`, a commit of its own, comment only).

At 320 px wide a train on the edge is only just inside the screen. **Not checked:** a phone (the owner tried an iPad, no frame rate was measured), a mat with holes (no level on screen has one), and a frog, which drives along the edge like the others.

## Outside the package's files

`render/scene/BoardScene.js`, a few lines: `lively` asks `cast.moving`, `look` calls `cast.hold`, a `chest` cue passes after a later tap, a solved or stuck level waits for the toys, and dust on the edge. `render/scene/rim.js` is new. And the lines of `docs/design.md`, `docs/architecture.md`, `docs/research/visual-upgrade.md` and `docs/audit/graphics.md` (a point of G12) that became untrue.

## For L4

- **The board budget is nearly full:** 8 of 8 draw calls and 3,916 of 4,000 triangles in `layout.test.js` with everything counted at once. The test counts only the meshes it names, so new board meshes (boxes, holes) need a line there and a choice about the budget.
- **A frog jumps,** and `drive` in `acts.js` lays dust every 0.55 of a tile along the road, so it would trail through the air. Give the frog its own drive, or call `puff` only where it lands.
- A new toy also drives along the edge and hops in by itself (`rim.js`); a frog may want to jump there as well.
- A new toy crouches, stretches, lands and hops by its `squash` and `y` in `ToyBatch`, so it needs nothing for that.
- The hop takes any toy of `canGo` that is not asleep (`zzz`).
- Anything outside `createActs` that moves a resting toy calls `cast.settle()` first.

## Not checked

- **A phone, and any measurement on a real device:** frame rate, and whether the dust, the landing and the hop are seen at phone size. The time per frame was not measured either; only draw calls, triangles and shader programs were counted.
- A child. Whether the hop reads as "I can go" or is taken as Pip pointing at that toy.
- Trains, pairs and a long chain by eye; the tests cover chains.

## For the other Pip games

Not tried there.

- **Pip's Fireflies:** its pieces set off together after the drawing, so the crouch, stretch and dust fit it as they are. Count the triangles with all pieces driving at once.
- **Any of them:** give a new effect the material settings of something that is on screen from the start, and the browser does not stall on the first tap to build a program.
- **Any of them:** a small hop of one free piece at rest, each in turn so that none looks like the answer, with a stated share of extra frames.
