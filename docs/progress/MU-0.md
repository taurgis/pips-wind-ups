# MU-0: the new instruments

Status: done, except that the owner has not heard it yet (last "Done when" line).

The package is in [background-music.md](../research/background-music.md). The six themes keep their notes and play them on new instruments. No tune is in this change.

## What changed

- `src/audio/music/instruments.js`: kalimba, marimba, celesta, felt piano, plucked strings, bass, flute, clarinet, toy organ, pad, brush and wood block, computed into mono buffers. A note is built in layers of a few ms each.
- `bank.js`: builds the notes a theme needs, keeps them, and drops those the next theme does not use. A buffer every fourth semitone, so none is shifted more than two.
- `engine.js`: plays a built note where its instrument is complete and the live voice of `voices.js` where it is not. A seat (stereo place) per instrument, made once per song. Phrases swell, high notes of the tune are a little louder, the tune leads by 8 ms.
- `reverb.js`: 1.5 s, three bands, eight early reflections per side.
- `mixer.js`: songs go into `musicIn`, then a gentle compressor, 2 dB less at 330 Hz and a lowpass that now stands at 9.5 kHz. It closes to 800 Hz while a voice speaks, as before. The effects' own echo keeps its 2 kHz top.
- `voices.js` is unchanged: the effects use it.

Outside the files the package names, because its "Done when" needs them and no running package touched them: `src/audio/index.js` (the lowpass value, and building only while nothing moves), `tools/sound-levels.mjs` (builds the notes before it measures) and `tools/sounds.html`.

## Done when

| Line | How it was checked |
| --- | --- |
| The bed stays between -21 and -25 | `node tools/sound-levels.mjs`: -22.6 to -23.8 with built notes, all targets met. The same without building first: -22.0 to -23.8, so the change over is small |
| No buffer is built during a drive | `tests/audio/instruments.test.js`, through `createAudio` with a clock of its own |
| A test bounds the memory per theme | The same file: under 6 MB; measured 3.9 to 5.6 MB |
| 40 s of music costs no more to compute | Headless Chromium, `OfflineAudioContext`, best of 3: 2.8 to 3.6 s against 5.2 to 7.9 s before. No voice was refused by the cap |
| `tools/sounds.html` plays each instrument low, middle and high | Clicked all 41 buttons in headless Chromium, no errors. Brush and wood block have no pitch. "before" plays the live voice |
| The owner has heard it on an iPad | **Not done.** It is live after the push; open the game and switch sound on |

`npm run verify` and `npm run e2e` (four parts) are green.

## Not checked

- Nobody has listened. Levels, memory and cost are measured; whether it sounds good is not.
- Safari, an iPhone, an iPad. An iPad Air 2 is several times slower than the build machine (inferred): a theme is then complete after some seconds of quiet, and until then old and new instruments sound side by side.
- The loudest 0.1 s of `chest` is now -19.1 LUFS (was -18.5, target -18.5 within 1.5), from the longer echo.

## For SND-2

- `src/audio/index.js`: the timer now calls `beat()`, which is `tick()` plus `engine.build()`. `sfx` and `scene` start with `moving()`, which holds the building for 2 s. A new entry that moves something on screen should call it too.
- `mixer.js`: toy voices and snore belong on `graph.sfx`, as now. Their echo goes through a 2 kHz lowpass.
- `engine.js`, `bank.js` and `instruments.js` need no change for effects.

## For MU-1

- A tune note of any length works: flute, clarinet and organ repeat a stretch of their buffer and are let go after the given length (0.09 s release). Felt piano holds until its length, then 0.22 s. Kalimba, marimba, celesta and plucked strings ring on.
- New instruments in a theme need a voice name in `INSTRUMENT_OF` (`bank.js`): felt, clarinet and organ have none yet. `voices.js` has no live stand-in for them either, so give each one (or its part is silent until built).
- `notesFor` plans by the composer's ranges. Felt piano is up to 2.8 s a buffer (270 kB): plan from the notes of the tune, or the 6 MB bound breaks. The test will say so.
- The levels of new instruments (`SAMPLE_TRIM` in `engine.js`) for felt, clarinet and organ are estimates; no theme plays them yet.
- `theme.brightness` in `themes.js` is no longer read.
- Not built from the prototype: the arrangement per four bars, the second voice, the late end of a phrase, rolled chords and the slow drift.

## For Pocket Forts (MU-2)

Read at `main` 2243859, not tried there.

- Take `instruments.js` and `bank.js` as they are, then add `kick` (its voice stays live if it has no entry in `INSTRUMENT_OF`).
- From `engine.js`: `_seat`, `_sample`, `SAMPLE_TRIM`, `SEATS`, `RELEASE`, `LIVE_TRIM`, `build` and `prepare`.
- From `reverb.js` and `mixer.js`: the new echo and the music chain, into `_buildGraph` of `AudioManager.js`. Measure again: the target there is -15 to -20, and `LIVE_TRIM` and the trims were set for this game's levels.
- **Memory:** themes with three leads come out at 6.1 to 6.3 MB (meadow, forest, night). Build two leads and leave the third live, or shorten the flute.
- **Building:** a battle there is never still, so "only after 2 s of quiet" would hardly ever come. Build in the menu and between battles, or allow one small step a frame.

## Would also suit Pocket Forts

All of the above; nothing else was found.

## Sources for the choices made here

- [The package's research](../research/background-music.md): partials, hit, room, tone and the Safari limits.
- [Web Audio performance notes](https://padenot.github.io/web-audio-perf/): baked buffers are cheap, Safari resamples them linearly.
