# V-B: light on the floor and evening

Status: done. Nobody has seen it on a real device yet.

V3 and V4 of [research/visual-upgrade.md](../research/visual-upgrade.md), in two pushes.

| What | Commit |
| --- | --- |
| The plain floor shader alone, same picture | `394f56d` |
| Painted light by day (V3) and evening light (V4) | the commit of this report |

## What changed

- **The floor has its own shader** (`floorMaterial` in `render/engine/materials.js`): the toon light of before, worked out at the corners of the flat tiles and planks instead of at every pixel. A pixel only looks up the shadow and the painted light.
- **Painted light** (`render/rooms/light.js`), made when a room is built: a pool of light around the mat, the panes of a window at the far left (not in the garden), soft shade under the mat and the furniture. The floor reads it from one texture of 128 x 128; furniture has it in its vertex colours. Toys and Pip take none.
- **Evening** is a set of values in `LIGHTS`: warm and a little dimmer on the mat, blue dusk around it, moonlight through the window. `roomFor(room, 'evening')` asks for it. **Nothing in the game shows it yet;** that is L5.

## Where it differs from the research

- **Light per corner, not one constant.** The floor also has side faces (mat tiles, rug rims), and this keeps them right. It reads the lamps of the scene, so `engine/lights.js` did not change.
- **Battery saver paints nothing by day.** With the lookup it took up to 13% more time than before V-A (level 14); without it -2% and +1%. An evening is painted on every quality, or there would be none.
- **The shade is baked into the same colour as the light,** so a pixel does one lookup.
- **The evening does not change the lamps.** The tried-out version also warmed them, which tinted the toys. To make it read as evening without that, the floor's values are stronger than tried.
- **The floor is not made greyer** (the tried-out version took 10% of its colour).
- **Shade:** the darkest foot counts, so furniture of many parts does not get a black ring.

## Done when

| Line | How it was checked |
| --- | --- |
| The floor shader alone keeps the picture | Levels 8, 14, 20, 28 and 36, three qualities, portrait and landscape, calm motion, pixel by pixel: at most 0.6% of the pixels differ at all and at most 0.011% by more than 8 of 255, at edges of shadows |
| Calls and triangles stay the same; one small texture, freed on a room change | The same levels read from the renderer. `tests/render/rooms/light.test.js`; in the browser the renderer held 6 textures before and after the step from the playroom to the bathroom (level 8 to 9) |
| All five rooms by day and in the evening at both sizes; toys, chevrons and sleepers stand out in greyscale | Screenshots in headless Chromium, levels 8, 14, 20, 28 and 36, looked at; portrait also in greyscale. Not tried with a person |
| Time to paint is reported; never during play | Below. Only `room.build` paints, and the board calls it when a level is loaded or prepared |
| Time per frame, with V-A not more than 10% above the version before both | Table below |
| `docs/architecture.md` says how a room gets its light | Section 3 |
| `npm run verify`, `npm run e2e` | Green; the browser test ran here in the four parts of CI |

The colours of the furniture on High and Balanced changed in `tests/render/rooms/geometry.json`; no shape moved and the floors' numbers are the same.

**Time to build a 5x7 room** (Node, median of 15, this machine), in ms, without → with the painted light:

| | Playroom | Bathroom | Kitchen | Garden | Attic |
| --- | --- | --- | --- | --- | --- |
| High | 25 → 35 | 38 → 45 | 39 → 46 | 45 → 52 | 29 → 35 |
| Balanced | 19 → 22 | 28 → 36 | 33 → 38 | 33 → 40 | 26 → 32 |

**Time per frame** (software renderer, 1024x768 at ratio 1, without vsync, 40 frames, the versions in turn, median of 7 or 8 rounds), against `b0b1747`, the version before V-A:

| | Without V-B (V-A and what came with it) | Floor shader alone | V3 and V4 as built, by day |
| --- | --- | --- | --- |
| Balanced, level 14 | +4% | +1% | +6% |
| Balanced, level 40 | +5% | -1% | +3% |
| Battery saver, level 14 | +10% | -2% | -2% (no paint) |
| Battery saver, level 40 | +9% | -4% | +1% (no paint) |

- The columns come from different series on the same machine, each against its own run of `b0b1747`. The first two are from one series; Balanced in the last from a second (8 rounds), Battery saver from a third.
- With paint, Battery saver measured +13% and +6% by day. **That is what an evening will cost there** (the same lookup); Balanced in the evening measured +8% and +4% in the first series, before the shade went into the same colour.
- High was not timed.
- A software renderer is not a graphics chip. A texture lookup is cheaper on one, and the work saved per pixel of the floor probably larger (inferred).

## For later packages

- **L5:** `roomFor(number, 'evening')` is a room like any other; hand it to `board.load` and `board.prepare` (`app/game.js`, `app/warm-up.js`). Other props on a later visit are not there yet: they would go into `createRoom` in `rooms/kit.js`, next to `light`. The values are in `LIGHTS`, and a third time of day is one more entry.
- **L3:** only flat things belong in `ground`: its light is exact for flat faces. The shade under the mat follows the rectangle of the mat; a missing tile shows floor that is not shaded under it.
- **New rooms:** `createRoom` gives them day and evening by themselves; set `outdoor` for one without a window.
- **F5:** the evening at the end of a tidied room is still the flat layer of `ui/play/play.css`. To use the real light, `board.goodNight` would show the evening room and `evening()` would go. That changes `scene/BoardScene.js`, `app/game.js` and `ui/play/`.

## For the other Pip games

Not tried there.

- **A floor shader for large flat ground** that takes only shadow and light: it paid for the whole of V3 here. For Pocket Forts and Pip's Fireflies alike.
- **Painted light in one small texture** for pool, window and soft shade, with no extra pass.

## Not checked

- **Any real device and Safari, iOS 15:** frame rate, heat, the colours on a real screen. The owner tried V-A on an old device and it ran smoothly; V-B has not been tried.
- The evening in play: no level shows it. It was looked at in a build that forced it.
- A child.
- Very wide screens: the light was looked at up to 1024x768.

## Outside the package's files

`render/scene/scenery.js` (`discard` frees what only a mesh holds), `render/rooms/{kit,index,garden}.js`, `tests/render/rooms/`, and the lines of `docs/architecture.md`, `docs/level-plan.md` and `docs/research/visual-upgrade.md` that became untrue. `engine/lights.js` and `contracts.js` did not change.
