# Pip moves supply

Status: done. Not tried on a real device by anyone yet.

Pip bends his arms and tail, leaps, blinks, looks before he turns and does small things while he waits. In a level he looks at the toy that is tapped, follows one that drives off, and with a hint looks at the toy before he points at it.

## Done when

| Line | How it was checked |
| --- | --- |
| The new Pip is in the game | `render/pip/` (model, gestures, motion, key); `poses.js` is gone. Its ten tests are in `tests/render/pip/pip.test.js` |
| He looks at the tapped, driving and hinted toy | `tests/render/scene/gaze.test.js`: his head follows a toy from one side to the other and lets go; a hint raises the paw; at a bump his head is turned |
| The toy that goes to sleep no longer lies in a jack-in-the-box | The boxes are put away for the bedtime and are back with the next picture of the mat (`tests/render/scene/bedtime.test.js`) |
| Nothing else broke | `npm run verify`, and `npm run e2e` in four parts |

## What changed besides the figure

- `pipMood(mood, toy)`: the board is told which toy a hint means (`contracts.js`, `app/game.js`).
- At a tap on a blocked toy Pip first watches it go and starts his "oops" at the bump, not at the tap.
- A tap on a sleeper: he points at the sleeper, not up at the mat in general.
- `tools/gallery.html` reads the poses from `gestures.js`.

## Costs, measured in a cloud session

- Triangles on Balanced: 3,578 (was 3,242). On High 4,756 (was 4,408), on Battery saver 1,344 (was 1,188). Draw calls are the same.
- Making the first Pip took about 65 ms in Node where the old one took about 43 ms. It is not spread over frames: `pipShapes` can do that if a real device stutters.

## Not checked

- Any real device, Safari, iOS 15. Time per frame was not measured.
- How the movements and the looking read to a child.

## For Pip's Fireflies

- The board decides where Pip looks, in one place (`render/scene/companion.js`, `watch`): he can follow what is being drawn or moving in the same way.
