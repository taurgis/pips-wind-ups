# Fix SND-3: an answer to every tap

Status: done

Findings 7 and 8 of [the sound audit](../audit/sound.md), in `f2473ab`.

## What changed

- **Every button** (`.btn`) plays `button` on a click: `src/app/button-sound.js`, one listener for all screens, so a new button needs nothing. It is one soft note on marimba or kalimba, as loud as the click of Pocket Forts (-23.2 LUFS, measured on its own mix).
- **Left out,** by `data-key`: `undo` and `restart` (own sound), `sound` and `unmute` (the hello), `read-aloud`; and everything inside the sum for grown-ups. The bubble, the line on the card, the line on the shelf and the toys on the shelf are not `.btn` and get nothing added.
- **Sound on** is answered with `wake`, then Pip's chirps, from the start screen, the settings, the corner and the volume page. Restoring a save and another tab say nothing.
- **The shelf opens in silence.** DS4 let the newest toy wind up with its sound, so one tap on Shelf (or Back) gave two sounds. It still dances; a tap on it winds it.
- **A context that is still waking** keeps the last answer to a tap for at most 1 s, as SND-1 does for Pip.
- **Sound off** stops a line that is being read and no new one starts. The bubble shows a crossed-out speaker; the read-aloud buttons on the cards and the shelf line are left out.
- **A tap on the bubble without a voice** makes Pip chirp the line again (asked by LEG-2).

## Done when

| Line | How it was checked |
| --- | --- |
| Each button gives one sound, never two | Headless Chromium on the dev server with every effect and line of Pip logged: start screen, rooms, shelf, settings, corner, level, card; `tests/app/button-sound.test.js` |
| The sum and everything muted stay silent | The same walk |
| Switching sound on gives `wake`, then Pip | The same walk; `tests/audio/audio.test.js`, `tests/app/menus.test.js` |
| With sound off no speech call is made, and muting stops a running line | The walk with a stand-in voice; `tests/audio/voice.test.js`, `tests/audio/audio.test.js` |
| `npm run e2e` is green | Run here in its four parts, with `npm run verify` |

## To know

- **Sound is off until someone turns it on, and now reading aloud is off with it.** A child who answers "Sound on?" with Play used to be able to tap the bubble and hear the line; now it shows the crossed speaker.
- With the sound switch on and the volume at 0, the device voice still reads.
- The settings still show Read aloud as On while the sound is off.
- Turning sound on and pressing Play within about 2 s: Pip's first line is in the bubble without chirps, because he has just spoken.

## Outside the package's files

`src/app/button-sound.js` (new), one line in `src/app/game.js` (`readingSilenced`), the `button` recipe in `src/audio/effects.js` and its limits in `tests/audio/effects.test.js` (kalimba rings 0.36 s), the target in `tools/sound-levels.mjs`, `sfx`, `Reader` and `PlayCallbacks` in `src/contracts.js`, `src/ui/home/shelf.js` and its test.

## Not checked

- Nobody has listened.
- Safari, iOS and a real device: the first tap with a finger, the voice.
- A screen reader. The crossed speaker is a drawing only; the bubble is still named "Read aloud".

## For SND-2

`audio/index.js` plays effects through `play(name, detail, lead)`, and `detail.then` already puts Pip after an effect. Turn-taking can build on `say(text, mood, after)`.

## Would also suit Pocket Forts

Read at `main` 2243859, not tried there.

- Its menu buttons seem silent: the only calls to `audio.click()` in `src/main.js` are the volume sliders, a stopped drag and an invalid drag. One listener like `button-sound.js` would do.
- It already refuses to read with sound off and says why, and greets when sound goes on.
