# Fix GB with DS3: the board reads better

Status: done

Findings G2, G3, G6, G10 and the key speed of G12 in `docs/audit/graphics.md`, and findings 4, 6 and 7 of `docs/audit/design.md`. Commits `fc2682b` and `959104f`.

## What changed

- **Chevrons** of a toy that drives away from the child lie 1.06 ahead (train 1.52), past the face; 0.14 closer on the top row. Before a plate a chevron is smaller and stays near its toy. Two that would cover each other are both smaller and step back. All of it is `chevronSpots` in `render/scene/chevrons.js`.
- **Framing** (`scene/fit.js`) keeps room for the heads on the far row, and past the edge for a chevron there, more on a wider screen. The front of the chest and Pip may slip a little further behind the margin of the buttons.
- **Sleepers** are dimmer, their cushion has a dark rim, and the letters z keep off keys and faces.
- **Deep sleepers** have a second, red border around a smaller cushion, and a larger red second cap. Both go when the first cap flies off.
- **A soft shade** under every toy on the board (`render/toys/contact.js`), at every quality. Not on the card or the shelf.
- **Friends** that stand one behind the other: the band swings aside and the heart with it.
- **Keys** spin by time, not by frame.
- **At a dead end** the tiles of the sleepers that are left light up for two seconds and the sleepers wobble once. `play` resolves 0.6 seconds later for it. Step back takes the light away.
- A tile light and the keyboard's marker lie on top of a cushion where the toy has one (the dead end and the marker only).

Choices that differ from the audits:

- **The top row** gets 0.92, not 1.06, and framing uses a head height of 0.95 and 0.3 to 0.55 past the edge, not 1.0 and 0.45. With the audit's numbers the tiles at 320x568 fell to 40.9 px high, under the 42 of `docs/architecture.md`.
- **A plate** can lie beside a toy that faces any way, not only up, so the small near chevron holds for all four.
- **On a narrow phone** the tip of a top-row chevron can still touch the label above it.

## Done when

| Line | How it was checked |
| --- | --- |
| Levels 8, 24, 32 and 40 at 375x667 and 1024x768 show each arrow, key, face and sleeper free; the same in greyscale | Screenshots before and after in headless Chromium, looked at; also levels 2, 7, 17, 25 and 33, and 768x1024 |
| The tile minimums hold without changing them | `tests/render/scene/readable.test.js`, on all 200 drawn levels: 51x42 at 320x568, 62x51 at 375x667. `layout.test.js` unchanged |
| The budgets hold | `budget.test.js`, now with the shades, 16 deep sleepers in the playroom. Most calls and most triangles: High 41 / 138,722, Balanced 40 / 84,466, Battery saver 17 / 14,690 |
| No toy body above the bottom of the labels (five sizes, all levels) | `readable.test.js`, on the 200 drawn levels |
| No chevron hides a plate's arrow | `readable.test.js`, every set of toys that can drive in any position of every level |
| In level 40 at 375x667 the two deep sleepers can be pointed out | Screenshot: two cushions with a red border. **Not tried with a person** |

`npm run verify` and `npm run e2e` are green (the browser test run here in the four parts that CI uses).

## For later packages

- **F2a:** a light on a tile with a cushion needs `ON_CUSHION` as the fourth argument of `lights.light`, or it lies under the cushion. The snore of a sleeper and the light of a waiting tap do not do that yet. Chevrons are now `transparent`, so they are drawn after tile lights.
- **L4:** `chevronSpots` asks the rules only for length and plates. A frog, a box or a hole in front of a toy is not looked at. The dead-end light already counts `lulled` toys.
- **L3:** a new toy needs its `caps`, `zzz` and body checked against the top-row framing; `readable.test.js` does the body by itself once the kind is in `render/toys/kinds.js`.
- **Triangles per toy are nearly full.** The worst deep sleeper is at the limit on Balanced and Battery saver, so below High the cushion and frame are mostly flat faces.
- **Drawing budget left** for F2a, V-A, V-C and L3/L4: in that fullest case about 12 calls on Balanced after the 8 kept free for the board.
- **V-A:** `render/toys/contact.js` has `toneMapped: false`.
- **GC:** every inked shape of this package comes out of `merge()`.

## Not checked

- Any real device, and Safari. The shades are one more draw call and up to 16 small see-through discs: no frame rate was measured on a graphics chip.
- A child: whether sleepers, the red border and the chevrons past a face are understood.
- Arrows of long chains in motion, and the look on a phone on its side by eye (its sizes are tested).

## Changes wanted in other files

- None.

## For Pocket Forts

- A soft shade under things is there already (`board/FortBatch.js`); nothing to take over.
- Turning things by time instead of by frame: not checked there.
- Worth copying as a way of working: a test that projects every model on every level and holds it clear of the buttons.
