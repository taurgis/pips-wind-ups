# F5b: small surprises in the empty room

Status: done. Nobody has tried it on a real device, and nobody has heard the sounds.

Package F5b of [the fun plan](../fun-plan.md).

## What a child sees

When a set is tidied and the card of [F5](F5.md) is up, three things of the room answer a tap with a small move and a short sound. Nothing shows which three: it is a thing to find. It is no reward, so nothing is counted, kept or shown on the shelf, and nothing needs it to go on. During a level they are furniture, and a tap on them does nothing.

| Room | By day | In the evening | In the morning |
| --- | --- | --- | --- |
| 1 Playroom | three wooden blocks | ball, ring stacker, crayons | ring stacker, two balls |
| 2 Bathroom | towel, bottle, rubber duck | the same | the same |
| 3 Kitchen | carrot, jar, mug | the same | the same |
| 4 Garden | bush, flower pot, butterfly | bush, mushroom, butterfly | as by day |
| 5 Attic | books, lamp, carton | the same | the same |
| 6 Pond | fish, paper boat, dragonfly | fish, lantern, dragonfly | as in the evening |
| 7 Clockmaker | tall clock, cog stand, oil can | tall clock, cog stand, hourglass | as in the evening |
| 8 Toy shop | bear, shop bell, spinning top | bear, piggy bank, top | as in the evening |
| 9 Bedroom | slippers, moon cushion, night table with its lamp | the same | the same |
| 10 Fairground | balloon dog, candy floss, balloons | the same | the same |

The rubber duck is the one new thing: it stands where the small lilac bottle stood, and the mint bottle moved a little to make room. Rooms 6 to 10 use the three things of [L5](L5.md). The moves are a hop, a wobble, a turn, a swell, a shake and, for the butterfly and the dragonfly, a short flight; a move takes 0.7 s, and a tap during it is not heard again.

## Sounds

Ten short sounds in `audio/surprise-sounds.js`, all under half a second and quieter than the sounds of play: the duck, the mouse, the jack-in-the-box, the ladybird and the music box at another pitch, and five small new ones (ding, click, knock, blub, rustle). `tools/sound-levels.mjs` has a target for each.

## Done when

| Line | How it was checked |
| --- | --- |
| Each of the thirty tapped in a test | `tests/render/scene/surprises.test.js`: all ten rooms on all three visits, each thing is tapped, gives its sound once, moves and comes back. At 320x568, 375x667, 568x320 and 1024x768, with a 5x7 and a 4x4 mat, each is on the screen, clear of the card's side, and a tap on its middle hits it. `tests/e2e/surprises.e2e.mjs` taps the three of the playroom in a real browser after level 8 |
| Each of the thirty looked at in a picture | The end of all ten rooms in headless Chromium at 375x667 and 1024x768, and before and during the move of each thing. Also 667x375, and samples at 320x568 and 568x320. Not in the repository |
| The fullest level stays in budget in all three qualities | During a level the geometry is that of before (`tests/render/rooms/`, only the bathroom changed, by the duck). Draw calls measured in a browser at 375x667, during the level and at the room's end, for levels 16 and 40: Battery saver 16 to 19 and 23 to 23 (limit 40), Balanced 24 to 42 and 35 to 52 (limit 60), High 33 to 46 and 47 to 56 (limit 80). Triangles stayed under 18k, 70k and 103k |
| Calm motion keeps the sound and drops the movement | `tests/render/scene/surprises.test.js` |
| Never catches a finger that means a toy | The board listens only between `goodNight` and the next `load` or `show`, when the mat is empty. The test checks that no listener is there during a level, that the next level gets every corner of the furniture back, and that a tap on the mat or the bed does nothing |

`npm run verify` is green, and the browser test ran in its four parts (`PIP_PART=1..4 PIP_PARTS=4`).

## Choices the plan did not spell out

- **The camera steps back a little** at the end of a room, so that all three things are in the picture. On a phone held upright the two beside the mat were outside it ([L5](L5.md)). The mat is drawn smaller there; it is empty apart from the sleeping toy.
- **Merged until they are needed.** A thing is part of the one furniture mesh during a level and is cut out at the end of a room, so play pays nothing for it.
- **A finger may be a bit off:** each thing's box is 0.3 of a tile larger for a tap, and the nearest one wins.
- **No hint.** Nothing wiggles to show the three things. The child test asks whether they are found ([playtest.md](../playtest.md)).
- They also answer when the card shows a break or a used-up day.

## Changes outside the package's files

`render/scene/BoardScene.js` (makes the surprises, keeps them in the frame, `screenOf('surprise0'..'2')`), `contracts.js` (`SurpriseSound`, in a commit of its own), `tools/sound-levels.mjs`, `tests/audio/effects.test.js`, `tests/render/rooms/geometry.json`, and `docs/{architecture,design,fun-plan,level-plan,playtest}.md`. `app/game.js`, which the plan gave this package, was left as it was.

## Not checked

- Any real device, Safari and iOS 15: frame time at the end of a room (it has up to 18 draw calls more than the level), and whether a tap on the canvas under the dusk layer feels direct.
- The sounds by ear. Their loudness was measured, not heard.
- A child.
- The keyboard and a screen reader cannot reach the things. The card holds the focus, and nothing needs them to go on.
- On a 320 px wide phone the things are small.

## For the other Pip games

Read in this game's code, not tried there.

- A few things of the scenery that answer a tap, only on the screen where nothing is left to do, would suit both: a calm island in Pocket Forts, a lit meadow in Fireflies.
- Marking a thing as a range of the merged scenery mesh and cutting it out only when it is needed costs nothing during play.
- The toys' own voices at another pitch make good prop sounds without a new design.
