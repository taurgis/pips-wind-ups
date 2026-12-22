# Fix SND-2: the toys speak

Status: done, except that nobody has listened to it in the game yet.

Findings 2, 3, 4 and 5 of [the sound audit](../audit/sound.md). Contracts in `d541617`, the rest in `5c946ed`.

## What changed

- **Voices** (`src/audio/toy-voices.js`): a short call for robot, mouse, train, duck, teapot, ladybird and horse, as tried out for the audit, and for the frog (a hop), the alarm clock (a soft bell), the music box (four notes of a lullaby) and the jack-in-the-box (a boing). It comes with `drive`, with `wind` on the card and the shelf, and when a tidied room's toy hops out of the chest (F5, which landed while this was built; its yawn is the new `doze`). In a chain only the tapped toy calls, and a second voice within 0.25 s is left out.
- **The tune** is counted back from the last toy, so every level of any size ends on the octave. Step back takes it back. The bell is an octave above the marimba. Two toys that land together are 70 ms apart, and `solved` starts 0.2 s after the last landing.
- **Turn-taking.** Pip's line is held 60 ms and then waits for `doze`, `snore`, `stuck` or `solved` to end, at most 1 s. Nothing of it is scheduled before its turn, so Step back, any button, a new screen, muting, hiding and reading aloud can drop it.
- **Other sounds.** A new `snore` for a tap on a sleeper, `doze` is a yawn, `stuck` ends a little sooner, and `bump` has a wooden knock and a click.
- **The balance stays.** The owner said the sound is good on the iPad, so no bus level or old target moved. The new voices and the snore are at -21 (frog, music box and box -22, clock -23), as the audit proposed.

## Done when

| Line | How it was checked |
| --- | --- |
| The last toy of all 40 levels lands on the octave | `tests/app/game-sound.test.js` plays every level through `app/game.js` |
| Step back takes the tune back | The same file |
| Chest notes differ by at most 2 in punch in every room | `node tools/sound-levels.mjs`: every note of a level of eight in all seven themes, the widest gap 1.0 |
| Each of the seven kinds has its own plan, a chain never stacks voices | `tests/audio/effects.test.js`, `tests/audio/turns.test.js`, `tests/app/game-sound.test.js` |
| On a sleeper and at a dead end Pip starts after the effect, Undo keeps him silent | `tests/audio/turns.test.js` |
| `bump` is above -25 on the small speaker | The meter: -22.8 (-18.3 on a large one) |
| `npm run verify`, browser test | green; the browser test in its four parts |

All other targets of the meter are met.

Tests that held the old rules were replaced, not dropped: the chest that climbed one step per toy, and the peak ranges of `bump` and `stuck` (the dry peak rose with the knock's click and the shorter last note; their loudness targets did not move).

## Outside the package's files

`tools/sound-levels.mjs` (voices, every chest note, the small speaker for `bump`), `tests/audio/fake-audio.js`, one line each in `docs/design.md`, `docs/architecture.md` and `docs/level-plan.md` as they became untrue. `src/app/cues.js` (new). `src/app/menus.js` and `src/main.js` needed no change.

## For the packages that follow

**DS6 and V-C** (movement in `acts.js`). The cues there, all with `{ toy }`:

| Cue | When |
| --- | --- |
| `wind` | a toy starts to wind up |
| `drive` | it sets off |
| `wake`, `cap` | a driving toy passes a sleeper |
| `bump` | the nose hits |
| `doze` | a woken toy falls asleep again |
| `snore` | a tap on a sleeper |
| `chest` (also `{ step }`) | it has landed in the chest, after the hop and with the small confetti |

`app/cues.js` (new, so that `game.js` stays under 400 lines) turns each into a sound and adds what only the game knows. A new cue name needs a line in `Cue` in the contracts; `audio` ignores a name it has no sound for.

**L4** (board). The frog, clock and music box speak by themselves. For the box, pass `kind: 'jack'` in the detail of the `bump` cue when `by` is -1.

**L8.** Its four sounds (hop, ring, lullaby, box) are the voices above.

## Not checked

- **Nobody has listened in the game.** Loudness is measured; whether each voice sounds like its toy is not. The duck and the teapot are the riskiest.
- A phone's speaker, Safari, an iPhone or iPad.
- The frog, clock, music box and box in play: no level on screen has them yet.
- The turn-taking with the device voice on a real device.

## Would also suit Pocket Forts

Read at `main` 2243859, not tried there.

- Holding Pip's line until a telling effect has ended (win, lost), if its lines cover those too.
- Two voices on the same pitch a few ms apart cancel at some pitches: an octave apart fixes it. Worth a look at its reward bells.
- A knock and a click on a low thud, so that a phone hears it (its `tunnel` sound, finding under "Bugs in Pocket Forts").
- The meter's check of every note of a tune, and of the small speaker.
