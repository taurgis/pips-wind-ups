# V-A: colour and shine

Status: done

V1 and V2 of [research/visual-upgrade.md](../research/visual-upgrade.md), pushed one after the other so that each can be reverted alone.

| What | Commit |
| --- | --- |
| V1, clear colours: the new curve in `render/engine/tone.js` | `2421f40` |
| V2, shiny tin: `tinMaterial` and `brassMaterial` in `render/engine/materials.js`, used by `render/toys/ToyBatch.js` | `fbfaff2` |

## What changed

- **One curve for every canvas** (board, card, shelf, start screen). Pale colours take the Khronos PBR Neutral curve with a small white correction, rich colours the film curve with more colour, mixed by the saturation of the pixel. Shadows stay a touch cooler. `ShelfView.js` did not change, it already used the shared curve.
- **Toy bodies are tin:** a hard-edged streak of light and a rim that keeps the toy's own colour. **Keys are brass:** the same, plus the bands of a bright room. Both are a few sums in the shader, with no texture.
- **Matt, as before:** eyes, nightcaps, cushions, the letters z, Pip, floor and props.

On pale floors and mats the difference is largest. The attic floor went from a muted brown to an orange one (`#bc7633` to `#c67819` in one spot), as in the tried-out version. V-B's floor light will darken it.

Yellow sleepers ([fix-GB.md](fix-GB.md)) are a little more golden and still read as tan. The colours alone do not solve that; it would take another dusk colour for yellow in `ToyBatch.js`, which was not tried.

## Done when

| Line | How it was checked |
| --- | --- |
| Calls and triangles of all 40 levels are the same in the three qualities | Read from the renderer in the built game, 120 of 120 equal |
| Screenshots at 375x667 and 1024x768 of each room, the shelf and the start screen, before and after | Levels 8, 14, 24, 32 and 40, the shelf and the start screen, looked at. Yellow toys, keys and chevrons are yellow, red is red, Pip is orange |
| Chevrons and sleepers as readable in greyscale | Levels 24, 32 and 40 in greyscale, before and after, looked at: no difference for the worse. Not tried with a person |
| Time per frame not more than 10% higher | Table below |
| `npm run verify` and `npm run e2e` | Green. The browser test ran in the four parts of CI |

Time per frame in the software renderer, 1024x768 at ratio 1, without vsync, mean of 60 frames, median of 6 to 12 rounds in turn, against `b0b1747`:

| | Before | V1 and V2 | |
| --- | --- | --- | --- |
| Balanced, level 14 | 187.8 ms | 197.2 ms | +5% |
| Balanced, level 40 | 230.3 ms | 242.2 ms | +5% |
| Battery saver, level 14 | 86.6 ms | 93.4 ms | +8% |
| Battery saver, level 32 | 88.3 ms | 92.0 ms | +4% |
| Battery saver, level 40, first series | 90.3 ms | 105.0 ms | +16% |
| Battery saver, level 40, second series | 101.2 ms | 107.1 ms | +6% |

Single rounds differ by up to 30%, and the two series of level 40 show it. V1 alone measured +3% (level 14) and +5% (level 40) on Battery saver. A software renderer is not a graphics chip.

Tried and dropped: letting a pixel skip the curve it does not use, with two `if`s. It was slower in the software renderer (+8% against +1% for the plain version on level 14).

## What later packages must know

- **Frame time left:** the plan allows V-A and V-B together 10% over the version before both (`b0b1747`). V-A uses roughly 4 to 8% of it, so **V-B has very little left.** Start with the plain floor shader (the tried-out one was a little cheaper than the toon floor) and measure against `b0b1747`.
- **Draw calls and triangles are unchanged,** so the room left in [fix-GB.md](fix-GB.md) and [fix-GC.md](fix-GC.md) still holds.
- **V-B:** a floor shader of its own must use the same curve: keep `toneMapped` on and include `tonemapping_fragment` and `colorspace_fragment`. The floor stays matt. The cream tiles are brighter now, so judge the floor light against them.
- **L3:** a new body from `kinds.js` is tin by itself. A new part picks its material: `tinMaterial` or `tintedMaterial` (cloth) when it takes a colour per toy, `brassMaterial` or `plainMaterial` (matt) when it does not. A body is one mesh, so cloth that is part of a body would shine: make it a part of its own.
- **S2 and the screenshots of PWA-4:** the start screen and shelf already have the new colours; Pip is matt. V-B changes the rooms once more.

## For Pocket Forts

Not tried there.

- V1 is one function and would suit it if its pale ground looks grey or yellow too.
- The tin streak suits hard, glossy things only. Soft animals should stay matt.

## Not checked

- Any real device: frame rate, heat, the colours on a real screen, iOS 15 and Safari. The playable proof of the research is still the way to try an old iPad.
- The streak on toys in motion.
- The card after a level was not photographed; it uses the same materials and curve.

## Changes wanted in other files

- None.
