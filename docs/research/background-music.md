# Background music: from eight generated tracks to new themes

Researched, measured and tried out on 2026-12-22, for this game and Pip's Pocket Forts. **State: chosen, not built. The game still plays the music it had.**

**Do not start MU-1 yet:** how the instruments themselves can sound better is being researched, and may change the packages below.

The owner made eight tracks with Google Flow Music, from prompts written for our rooms. The question was how to use them without making the download large. **Chosen on 2026-12-22: new themes for the music engine we have, with the tune, chords, key and tempo of a track. No recording goes into either game.**

Nobody but the owner has listened. Everything below is measured, or marked as inferred. "Forts:" marks a file in the Pocket Forts repository.

## Before the tunes may be published

Google [does not claim ownership](https://policies.google.com/terms) of what its services generate. It names commercial use only as a benefit of paid plans ([AI Plus](https://support.google.com/googleone/answer/16882689?hl=en), [AI Pro](https://support.google.com/googleone/answer/14534406?hl=en)). For the free plan we found neither permission nor a ban. A theme that takes over a tune leans on the track as much as a recording does. So:

- **Do not push the notes of a tune to either repository until the owner has said which plan the tracks were made with, and that it is fine.** Both repositories are public and history keeps everything. The engine work (step 1 of MU-1) can go first, with a test tune of our own.
- The terms forbid passing AI work off as made by a human. The origin goes in the code and in [legal.md](../audit/legal.md).
- Music made wholly by AI may get no copyright protection, so others might be free to use the same tune. This is not legal advice.

## The tracks

All eight are steady: a beat never drifts more than 12 ms. Three came out in another key than asked.

| # | Track | For | Beats a minute | Key | Cleanest loop |
| --- | --- | --- | --- | --- | --- |
| 1 | Sunshine Playroom | start screen, both games | 92 | C | 63 s |
| 2 | Clockwork Puzzle | playroom | 96 | C (asked: G) | 50 s |
| 3 | Bubbles | bathroom, pond | 88 | F | 87 s |
| 4 | Friendly Puzzle | kitchen, toy shop | 100 | B flat (asked: D) | 77 s |
| 5 | Twilight Puzzles | attic, bedroom | 75 | D (asked: E flat) | 51 s |
| 6 | Gentle Fairground | fairground | 104, in 3/4 | C | 104 s |
| 7 | Fort Builders | Forts: meadow | 106 | G | 91 s |
| 8 | Winter Night | Forts: snow | 84 | D | 34 s |

In six of the eight, more than half of the energy lies below 120 Hz. A phone's speaker hardly plays that, so on a phone the recordings lose more than our own instruments do.

## What was compared

| | A. The recording as a loop | B. Notes by machine | **C. New theme with the tune** | D. As it is |
| --- | --- | --- | --- | --- |
| Download, Wind-Ups | 3.5 MB (the game is about 1 MB) | under 15 kB | a few kB | 0 |
| Download, Forts | 1.5 MB | under 15 kB | a few kB | 0 |
| Memory while playing | 20 to 40 MB for the longest loop | none extra | none extra | none extra |
| Repeats | exactly, after 34 to 104 s | exactly, after 8 to 24 bars | the tune returns, the rest changes | never the same |
| Effects in key | needs a table of keys | yes | yes | yes |

**A works technically.** At 64 kbps the loops join without a jump: the change of sound at the join is no larger than at the same beat elsewhere. It lost on download and on repetition. Exact repetition of a short loop is named as the main cause of tired ears in `Forts:docs/research/audio-music-glowup.md`.

**B is not good enough by itself.** The software (basic-pitch) wrote 17 to 32 notes per bar. Where a track plays the same passage twice, it wrote the same notes only 78 to 89% of the time, and 52 to 67% in track 6. Its accuracy cannot be higher than that. Bass and chords come out well. The tune is unclear in tracks 2 and 5.

**C** takes from that transcription only what two hearings agree on, and the tune was then cleaned by hand to eight bars. Its harmony follows the track: 0.56 to 0.76 on a scale where another passage of the same track scores 0.2 to 0.3. That says the chords fit. It does not say the tune is the one a listener remembers.

## What the prototype showed

- No note is out of key in 240 bars of any theme. All notes lie between 36 and 90 (MIDI).
- **It repeats too soon.** An identical phrase of eight bars came back after 8 phrases, about 2.5 to 3 minutes, and in the fairground after 5, about 70 seconds. MU-1 must fix this.
- Loudness on the real mix of each game (target here -21 to -25 LUFS, in Forts -15 to -20):

| Track | 1 | 2 | 3 | 4 | 5 | 6 | 7 (Forts) | 8 (Forts) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| LUFS | -23.3 | -24.5 | -23.6 | -21.4 | -23.7 | **-20.3** | -15.4 | -19.3 |

Only the fairground is too loud. One take of 40 s each, without the layers of a Forts battle.

## The design

A theme gets an optional `song`. A theme without one plays exactly as it does now.

```js
song: {
  beats: 4,                       // 3 for the waltz; a bar has beats * 4 steps
  chords: [[0, 0], [5, 3], ...],  // 8 bars, a degree for each half bar
  tune: [[[0, 72], [6, 76]], ...] // 8 bars of [step, midi]; a note lasts until the next, at most 7 steps
}
```

- `composer.js` keeps `composeBar(theme, seed, barIndex, planCache)` as the only door and hands a theme with a `song` to a new file `song.js`. The result has the same shape, so the engine needs no second path. `byStep` has 12 lists in 3/4.
- `STEPS_PER_BAR` in `engine.js` becomes `stepsPerBar(theme)`. A new theme still waits for the bar line of the old one.
- Phrases of eight bars, each with a role:

| Role | The tune | Around it |
| --- | --- | --- |
| tune | as written | all layers |
| vary | some weak notes left out, some leaps filled with a step between | all layers |
| own | the rhythm of the other half of the tune with neighbouring notes, strong beats on the chord | all layers |
| bells | as written, on the bell | softer |
| break | silent | chords, and one bell note per bar |

- The first phrase is always `tune`, and the tune as written returns at least once in four phrases, so a child can recognise it. Never two breaks in a row. The other roles come from the seed, not from a fixed order.
- Lead, accompaniment instrument, its pattern and the bass pattern are chosen per phrase, as now. No drum in this game.
- Chords and passing notes may use the whole major scale. The effects stay pentatonic, so `melody` stays `'pentatonic'` in the theme.
- Each room keeps its own character: garden has no track and keeps its present theme.

| Scene | Theme | Track | Leads | Accompaniment | Beats a minute |
| --- | --- | --- | --- | --- | --- |
| Start screens | `menu` | 1 | kalimba, marimba | pluck | 92 |
| Playroom, later clockmaker | `playroom` | 2 | marimba, kalimba | pluck, kalimba | 96 |
| Bathroom, later pond | `bathroom` | 3 | marimba, bell | kalimba, pluck | 88 |
| Kitchen, later toy shop | `kitchen` | 4 | flute, marimba | pluck | 100 |
| Attic, later bedroom | `attic` | 5 | bell, kalimba | kalimba | 76 (the track has 75; our calmest is 76) |
| Fairground | `fairground`, new | 6 | flute, bell | pluck | 104 |
| Garden | `garden` | none | as now | as now | 92 |

## Packages

Each is one Sonnet thread. Read `CLAUDE.md`, this file and the audio part of [sound.md](../audit/sound.md). The tunes come with the brief, not from this file.

### MU-1: themes with a tune in Wind-Ups
**Size** M. **Risk** low. **After** the owner's answer on the plan, for step 2. Not beside SND-2 or L8, which also own parts of `src/audio/` and `tests/audio/`.
- **Owns** `src/audio/music/`, `tests/audio/music.test.js`, `docs/audit/legal.md` (the row "Music"), this file.
- **Step 1** `song.js`, `stepsPerBar`, and tests with a made-up tune in 4/4 and in 3/4. The six themes stay as they are. This can be pushed at once.
- **Step 2** `tunes.js` with the tunes of tracks 1 to 6, the new values of `menu`, `playroom`, `bathroom`, `kitchen` and `attic`, and `fairground` as a theme that no scene asks for yet. A comment in `tunes.js` says: tunes taken from music generated with Google Flow Music, cleaned up with software and by hand.
- **Watch out** the test for "a start theme and five room themes" changes on purpose: seven themes, and `themeForScene` still gives the present six. The test that forbids recordings stays.
- **Watch out** harmony is `major` for every theme with a tune. Kitchen and bathroom had another scale.
- **Done when** in 40 phrases per theme at least 36 differ, for five seeds, and no phrase returns within 10 phrases; a test proves the rules for roles above; every note is in key; a change from 4/4 to 3/4 and back falls on a bar line; `node tools/sound-levels.mjs` puts all seven beds between -21 and -25, with the fairground turned down in its `layers`; the garden's music is note for note what it was, for a fixed seed.

### MU-2: the same in Pocket Forts
**Size** M. **Risk** low. **After** MU-1 step 2, by pull request. A merge there goes live.
- **Owns** `src/audio/music/`, `tests/audio-music.test.js`, `docs/research/audio-music-glowup.md` (section 5 says there are no transcriptions, which stops being true) and `docs/research/copyright-licensing.md`.
- Take over `song.js`. Add what this game has more: `kick` and `tension`, and `sus` on the chord. The tune is in `melody`, so it always plays. The other layers come and go with the battle as they do now.
- `menu` gets track 1, the same tune as the start screen here, so the two games sound like family. `meadow` gets track 7 and `snow` track 8. The other islands, forest and night among them, keep their music, so every island still sounds different. Both keep `perc` as it is.
- **Done when** the rules of MU-1 hold there; beds in a calm and a full battle stay between -15 and -20; at full tension nothing in the tune clashes with the tension layer; the other eight themes are note for note what they were.

### MU-3: the new rooms
Part of L8 in [level-plan.md](../level-plan.md), no thread of its own. Give the new rooms their theme from the table above. A sibling room may start with the other lead, so that pond and bathroom differ.

## Needs a human ear or a real device

- Is each tune the one you hear in the track? Tracks 2 and 5 are the doubtful ones.
- Does it stay pleasant after twenty minutes?
- A phone's own speaker, and an iPad Air 2 with sound and board together. The number of voices is capped as before, so no extra cost is expected (inferred).

## How it was measured

Loudness: ITU-R BS.1770. Tempo and loop: onset strength and spectral comparison. Transcription: basic-pitch 0.4.0. Mixes: headless Chromium, `OfflineAudioContext`, the real mixer and engine of each game at the levels of SND-1. Not tested: Safari, a real phone or tablet.
