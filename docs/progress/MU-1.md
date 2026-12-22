# MU-1: themes with a tune

Status: done, except that the owner has not heard it in the game yet.

The package is in [background-music.md](../research/background-music.md). Both steps are in one push.

## What changed

- `src/audio/music/tunes.js`: the six tunes, second round, written as `step:note` for each bar. **To correct a note, change it there**; the checks in `tests/audio/song.test.js` say if it still sings.
- `lines.js`: which phrase of four bars plays when, and checked variations of it. `song.js`: the arrangement.
- `themes.js`: `menu`, `playroom`, `bathroom`, `kitchen` and `attic` have a tune, `fairground` is new and no scene asks for it yet. `garden` is note for note what it was.
- `engine.js`: three quarter time; a new song starts at full level on its first beat and the old one dies fast; after more than 2 s of silence (`audio/index.js`) a tune starts again at bar 1.
- `bank.js` and `voices.js`: the notes a song needs, and a live stand-in for felt piano, clarinet, organ and the others until they are built.
- The README, the notices and the row "Music" in [legal.md](../audit/legal.md) name the AI origin of the tunes.

## Where it differs from the design

- **Voices.** A song may sound 24 notes at once, not 16 (the garden keeps 16). With 16, the attic dropped one note in eight steps. With 24, none is dropped (5 seeds, 32 bars).
- **Later rounds.** The first opening is tune, chords and bass. From the second time on it gets one soft layer more; without it the same phrase came back after 8 phrases.
- **Fairground** is turned down to 0.8 in its layers.
- **Playroom effects.** The tune moved the room from G to C, and at the low C the chest was 3 dB louder than its target. The theme sets `home: 60`, so the effects there are pitched an octave up.
- **Range.** The bass goes down to MIDI 33 and the bells up to 96, as in the C+ prototype.

## Done when

| Line | How it was checked |
| --- | --- |
| Line checks and band checks green | `tests/audio/song.test.js`, with its own version of the eight rules, on every written tune and on 80 phrases per theme for 5 seeds; it fails on a broken tune |
| At least 36 of 40 phrases differ, none returns within 10 | The same file, 5 seeds |
| The rules for the roles | The same file |
| Every note in key | `tests/audio/music.test.js` |
| 4/4 to 3/4 and back on a bar line | `song.test.js` |
| All seven beds between -21 and -25 | `node tools/sound-levels.mjs`, table below; every effect and line of Pip is on target too |
| The garden unchanged | A hash of 64 bars for 3 seeds, taken before the change |

`npm run verify` and `npm run e2e` (four parts) are green.

| Theme | menu | playroom | bathroom | kitchen | garden | attic | fairground |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Bed, LUFS | -22.5 | -23.9 | -23.4 | -21.6 | -22.6 | -22.2 | -22.6 |
| Memory for its notes, MB | 5.5 | 5.6 | 3.8 | 5.3 | 5.6 | 5.0 | 5.0 |

**Do the melodies flow?** Over 160 bars and 5 seeds, no layer waits longer than 0.61 s with a new note and the longest rest in a tune is 0.42 s. In 84 s of each theme rendered through the game's own mix (4 seeds), the longest dip of 14 dB was 0.26 s (the first round of tunes had 0.65 s).

**Cost.** 40 s of music computes in 2.2 to 3.2 s in headless Chromium, against 2.1 to 2.9 s after MU-0.

## Not checked

- **Nobody has listened to it in the game.** Whether each tune is still the one from its track, and stays pleasant, only an ear can say. `playroom` and `kitchen` moved furthest from their recordings.
- Safari, an iPhone, an iPad. An iPad Air 2 is several times slower than the build machine (inferred).
- The check for "a semitone" means a real semitone: a major seventh between tune and bass can happen.

## For SND-2

- `src/audio/` is free. `engine.js`, `themes.js` and `voices.js` changed; `effects.js` did not.
- The effects are pitched from `harmonyTonic(theme)`, which now follows the keys of the tunes: C (menu, and playroom an octave up), F (bathroom), B flat (kitchen), A (garden), D (attic).
- The chest's loudness swings with the key (about -16 to -22 LUFS across the rooms, before this change too). The meter measures the playroom only.

## For MU-2 (Pocket Forts)

- Take `lines.js` and `song.js`; `lines.js` needs only `theme.tonic`, `theme.id` and `theme.song`. Tracks 1, 7 and 8 are in the tune list the thread gets; only track 1 is in this repository.
- `song.js` has no `kick`, `tension` or `sus` yet. A battle must keep the tune: put it in Forts' `melody` layer.
- Its voice cap needs a look: a song here peaks at 24 notes without any battle layer.
- Name the AI origin in its README and notices in the same push.

## Would also suit Pocket Forts

The quick theme change and the fresh start after a pause.
