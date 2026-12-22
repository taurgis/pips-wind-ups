# Background music: from eight generated tracks to new themes

Researched, measured and tried out on 2026-12-22, for this game and Pip's Pocket Forts. **State: chosen, not built. The game still plays the music it had.**

**The sound, chosen the same day after listening: C+** for all themes, with new instruments, room and arrangement. See [A richer sound](#a-richer-sound). MU-0 can start.

The owner made eight tracks with Google Flow Music, from prompts written for our rooms. The question was how to use them without making the download large. **Chosen on 2026-12-22: new themes for the music engine we have, with the tune, chords, key and tempo of a track. No recording goes into either game.**

Nobody but the owner has listened. Everything below is measured, or marked as inferred. "Forts:" marks a file in the Pocket Forts repository.

## May the tunes be published?

**Yes, we found nothing against it. MU-1 step 2 and MU-2 may go ahead.** The owner made the tracks on a paid Google AI Pro plan (answered 2026-12-22). This is a reading of the terms on that day, not legal advice.

- Google lists ["Commercial use rights"](https://support.google.com/googleone/answer/14534406?hl=en) for Flow Music as part of that plan, without further conditions. A free game asks less than that.
- Google [does not claim ownership](https://policies.google.com/terms) of what its services generate. The [Flow Music page](https://www.flowmusic.app/pricing) makes the user responsible for how it is used.
- **Say openly that the tunes come from AI.** The terms forbid passing AI work off as made by a human. From 5 January 2027 the [new policy](https://policies.google.com/terms/generative-ai/use-policy/update) forbids any wrong statement about where generated work comes from. So the README and the notices may no longer say that all music is made by the game's own code. The packages change that in the same push as the tunes.

Not settled by any page we read:

- **Open source.** Nothing is said about passing generated work on under a licence such as MIT. Music made wholly by AI may have no copyright protection, so others may be free to use the same tunes. The notice therefore names the origin and claims no rights in the tunes.
- **After the plan ends.** Nothing says the right stops, or that it lasts. The owner should keep the original files and a proof of the plan from the month they were made.
- **Likeness.** The user of the service stays responsible if a tune resembles an existing song. No melody search was done.

Text for the README and `THIRD_PARTY_NOTICES.txt`: "The tunes of several music themes come from tracks generated with Google Flow Music (AI). They were arranged for this game with software and by AI. We claim no rights in the tunes themselves. The game plays them with its own code; there are no recordings."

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

**C** takes from that transcription only what two hearings agree on, and the tune was then cleaned note by note, by AI, to eight bars. Its harmony follows the track: 0.56 to 0.76 on a scale where another passage of the same track scores 0.2 to 0.3. That says the chords fit. It does not say the tune is the one a listener remembers.

## What the prototype showed

- No note is out of key in 240 bars of any theme. All notes lie between 36 and 90 (MIDI).
- **It repeats too soon.** An identical phrase of eight bars came back after 8 phrases, about 2.5 to 3 minutes, and in the fairground after 5, about 70 seconds. MU-1 must fix this.
- Loudness on the real mix of each game (target here -21 to -25 LUFS, in Forts -15 to -20):

| Track | 1 | 2 | 3 | 4 | 5 | 6 | 7 (Forts) | 8 (Forts) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| LUFS | -23.3 | -24.5 | -23.6 | -21.4 | -23.7 | **-20.3** | -15.4 | -19.3 |

Only the fairground is too loud. One take of 40 s each, without the layers of a Forts battle.

## A richer sound

After choosing C, the owner asked whether the browser can do better. We compared the tracks with C at equal loudness and then built C+ for tracks 1, 5 and 6: the same tunes and chords, with other instruments, room and arrangement.

### Why the recordings sound richer

Middle values of tracks 1, 5 and 6. The levels are parts of the whole, in dB.

| | Recording | C | C+ |
| --- | --- | --- | --- |
| Deep bass, 40 to 120 Hz | -2 | -15 | -5 |
| Air, 4 to 8 kHz | -32 | -55 | -28 |
| Air above 8 kHz | -33 | -90 | -39 |
| Width: sides against middle, 250 to 1000 Hz | -3 | -8.5 | -4.5 |
| Loudest against softest 3 seconds, LU | 4.9 | 2.6 | 3.1 |
| Notes starting per second | 3.0 | 2.6 | 2.5 |

- C has no air because the whole music bus goes through a lowpass at about 2 kHz. That kept thin oscillator tones from getting sharp. Better instruments do not need it.
- C is flat over time: all layers from the first bar, always equally loud.
- C+ closes most of the gap in tone, and in width below 1 kHz. Above that it is no wider than C. It is still flatter over time, partly on purpose: this is music under a puzzle.

These figures say that C+ is closer to the tracks. They do not say it is nicer. Only an ear can.

### What works, tried in the prototype

1. **Build the notes once, then play them as samples.** Each instrument is computed in plain JavaScript into short mono `AudioBuffer`s, one for every third semitone, soft and hard. A note is then one `AudioBufferSourceNode` and one gain. A guide to fast Web Audio calls this ["baking"](https://padenot.github.io/web-audio-perf/). It allows 10 to 40 partials per note instead of 2 or 3, costs no download and needs no licence.
2. **Partials that fit the object.** A free metal bar rings at 1 : 2.76 : 5.40 : 8.93 ([Selfridge and others](https://joshreiss.github.io/documents/2022/Selfridge%20AES152.pdf), table 1): the celesta. A tine held at one end rings at 1 : 6.27 : 17.5 (same table): the thumb piano, a little lower here. Marimba bars are tuned to about 1 : 4 : 10. Upper partials die first. Our sources give no levels or decay times, so those were set from general knowledge and by measuring.
3. **The hit.** 6 to 70 ms of filtered noise per note: mallet, thumb, felt hammer. A harder hit is [brighter, not only louder](https://www.soundonsound.com/techniques/synthesizing-wind-instruments).
4. **Wind instruments** from a table of harmonics. A clarinet has [mostly odd ones](https://www.soundonsound.com/techniques/synthesizing-wind-instruments). The upper ones come in later than the lowest, and a small vibrato starts after a quarter of a second.
5. **Bass with overtones**, so that a phone speaker, which cannot play the lowest note, still lets you follow the line.
6. **Room.** Eight early reflections per side, different left and right, then a tail in three bands where the top dies first and the rumble is left out. 1.5 s instead of 1.0. Every instrument has its own seat and its own amount of room.
7. **Tone at the end of the music bus:** 2 dB less at 330 Hz, the top opened to 9.5 kHz, and a gentle compressor (3 : 1). It brought the peaks from 21 to 15 dB above the average, about what the tracks have (16).
8. **Playing.** Notes swell towards the third bar of four and die away. High notes are slightly louder ([Friberg's rules](https://www.speech.kth.se/music/publications/thesisaf/sammfa2nd.htm), tested with listeners). The end of a phrase lags up to 22 ms, chords roll by 11 ms per note, and the tune leads by 8 ms. The random part is small, 3 ms plus a slow drift, because human timing [is mostly not random](https://pmc.ncbi.nlm.nih.gov/articles/PMC3729570). The thesis gives a just noticeable shift of about 6 ms.
9. **An arrangement.** It starts with tune, chords and bass. Accompaniment, a second voice, shaker and bells join every four bars, then it thins out and another instrument takes the tune. Composers of game music advise the same: [layers that come and go](https://www.gamedeveloper.com/game-platforms/pure-vertical-layering-for-game-music-composers-from-spyder-to-sackboy-gdc-2021-) against repetition, and a piece that [tells a story in a minute or two](https://gamedeveloper.com/audio/composer-guy-jones-talks-adaptive-music-for-games).

**Checked:** no note out of key and none struck a semitone from another in 96 bars; no identical phrase in 3 times 40 phrases.

### What it costs

| | C | C+ |
| --- | --- | --- |
| Time to compute 40 s of music, desktop Chromium, one at a time | 8.5, 5.8 and 10.3 s | 6.1, 4.2 and 5.9 s |
| Code, compressed | a few kB | about 7 kB |
| Building all notes of a theme, desktop | none | 0.14 to 0.25 s, 1 to 6 ms per note |
| Memory for the notes of one theme | none | 10 to 14 MB |

So C+ is about 28 to 42% lighter while playing, room included. The memory is the weak spot and has to come down (MU-0). An old iPad is several times slower than this server (inferred), so notes must be built one at a time between frames, never in one go.

### Looked at and not chosen

| Idea | Why not |
| --- | --- |
| `AudioWorklet` | Reported to [glitch on iPhones](https://bugs.webkit.org/show_bug.cgi?id=226240) until the context is made anew; that report is still open. A related fault with the microphone was [fixed in 2023](https://bugs.webkit.org/show_bug.cgi?id=251091), after iOS 15. Built samples give the same sound without it |
| Recorded samples | The licence can be fine: the [Versilian Community Sample Library](https://github.com/sgossner/VCSL) is CC0 and has marimba, kalimba, glockenspiel and organ. Its list shows no clarinet or felt piano. It adds download. Not tried. The best next step if C+ still sounds artificial |
| More FM and `PeriodicWave` | Fine for single tones, but the hit and the uneven dying of partials need several nodes per note again |
| 3D panning (`HRTF`) | ["Very expensive"](https://padenot.github.io/web-audio-perf/). `StereoPannerNode` is cheap |
| Panners or gains that move all the time | Safari [slowed down over minutes](https://bugs.webkit.org/show_bug.cgi?id=230950) until iOS 15.2. Here the seats never move |
| A longer or second echo | A convolver costs more as its echo gets longer (same guide). One room, shared with the effects |

**Watch out in Safari.** It stretches a sample with [simple linear interpolation](https://padenot.github.io/web-audio-perf/), which dulls the sound: never shift a built note by more than two semitones. Finished nodes [stayed in the graph](https://bugs.webkit.org/show_bug.cgi?id=222098) up to iOS 14.5, before our floor. None of this was tried on a real device.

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
- With C+, the arrangement goes per four bars as described above, and a second voice and thirds under the tune join. An accompanying note that would rub against the tune (a semitone) is left out.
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

With C+ the themes with a tune use these instruments instead of the leads and accompaniment above. Tracks 1, 5 and 6 were heard and chosen this way. The other five are a proposal by the same rules and have not been rendered.

| Track | First lead | Second lead | Chords | Broken chords | Second voice | Extra |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | kalimba | marimba | felt piano | marimba | clarinet | celesta, shaker |
| 5 | felt piano | celesta | felt piano | kalimba | clarinet | celesta, soft pad |
| 6 | toy organ | clarinet | plucked strings | plucked strings | marimba | celesta, wood block |
| 2 | marimba | kalimba | felt piano | plucked strings | clarinet | celesta, wood block |
| 3 | marimba | celesta | soft pad | kalimba | clarinet | celesta |
| 4 | clarinet | marimba | plucked strings | plucked strings | felt piano | shaker |
| 7 (Forts) | marimba | clarinet | plucked strings | kalimba | felt piano | shaker |
| 8 (Forts) | celesta | felt piano | soft pad | kalimba | clarinet | celesta |

## Packages

Each is one Sonnet thread. Read `CLAUDE.md`, this file and the audio part of [sound.md](../audit/sound.md). The tunes come with the brief, not from this file.

### MU-0: the new instruments
**Size** M to L. **Risk** medium: a new way of making sound on old devices. It contains no tune, so it does not wait for the rights.
- **Owns** `src/audio/music/{voices,reverb,engine}.js`, new `src/audio/music/{instruments,bank}.js`, the music part of `src/audio/mixer.js`, `tests/audio/`. Not beside SND-2 or L8.
- `instruments.js` computes one note into a `Float32Array`, pure and testable in Node. `bank.js` builds, keeps and drops buffers.
- Build the notes a theme needs in small steps while nothing moves, at most one note per frame. Until a note is there, the present voice plays it, so the first tap never waits. Drop the notes of a room when its music has faded out.
- Keep memory under 6 MB per theme: 24 kHz for all but the brightest instruments, cut tails at -60 dB, one hardness for accompaniment.
- One echo for music and effects. Effects keep their own sound and level.
- The lowpass on the music stays for the moments when Pip or the reading voice speaks.
- **Done when** the bed stays between -21 and -25 with `tools/sound-levels.mjs`; no buffer is built during a drive, in a test; a test bounds the memory per theme; 40 s of music costs no more to compute than before; the page `tools/sounds.html` plays each instrument low, middle and high; the owner has heard it on an iPad.

### MU-1: themes with a tune in Wind-Ups
**Size** M. **Risk** low. **After** MU-0. Not beside SND-2 or L8, which also own parts of `src/audio/` and `tests/audio/`.
- **Owns** `src/audio/music/`, `tests/audio/music.test.js`, `docs/audit/legal.md` (the row "Music"), the credits in `README.md`, the opening lines of `public/THIRD_PARTY_NOTICES.txt`, this file.
- **Step 1** `song.js`, `stepsPerBar`, and tests with a made-up tune in 4/4 and in 3/4. The six themes stay as they are. This can be pushed at once.
- **Step 2** `tunes.js` with the tunes of tracks 1 to 6, the new values of `menu`, `playroom`, `bathroom`, `kitchen` and `attic`, and `fairground` as a theme that no scene asks for yet. A comment in `tunes.js` says: tunes taken from music generated with Google Flow Music, cleaned up with software and by AI. The README and the notices get the text above in the same push.
- **Watch out** the test for "a start theme and five room themes" changes on purpose: seven themes, and `themeForScene` still gives the present six. The test that forbids recordings stays.
- **Watch out** harmony is `major` for every theme with a tune. Kitchen and bathroom had another scale.
- **Done when** in 40 phrases per theme at least 36 differ, for five seeds, and no phrase returns within 10 phrases; a test proves the rules for roles above; every note is in key; a change from 4/4 to 3/4 and back falls on a bar line; `node tools/sound-levels.mjs` puts all seven beds between -21 and -25, with the fairground turned down in its `layers`; the garden's music is note for note what it was, for a fixed seed.

### MU-2: the same in Pocket Forts
**Size** M. **Risk** low. **After** MU-1 step 2, by pull request. A merge there goes live.
- **Owns** `src/audio/music/`, `tests/audio-music.test.js`, `docs/research/audio-music-glowup.md` (section 5 says there are no transcriptions, which stops being true) and `docs/research/copyright-licensing.md`, and the credits in the README and the notices, with the text above.
- Take over `song.js` and the instruments of MU-0. Add what this game has more: `kick` and `tension`, and `sus` on the chord. The tune is in `melody`, so it always plays. The other layers come and go with the battle as they do now.
- `menu` gets track 1, the same tune as the start screen here, so the two games sound like family. `meadow` gets track 7 and `snow` track 8. The other islands, forest and night among them, keep their music, so every island still sounds different. Both keep `perc` as it is.
- **Done when** the rules of MU-1 hold there; beds in a calm and a full battle stay between -15 and -20; at full tension nothing in the tune clashes with the tension layer; the other eight themes are note for note what they were.

### MU-3: the new rooms
Part of L8 in [level-plan.md](../level-plan.md), no thread of its own. Give the new rooms their theme from the table above. A sibling room may start with the other lead, so that pond and bathroom differ.

## Needs a human ear or a real device

- Is each tune the one you hear in the track? Tracks 2 and 5 are the doubtful ones.
- Does it stay pleasant after twenty minutes?
- A phone's own speaker, and an iPad Air 2 with sound and board together. The number of voices is capped as before, so no extra cost is expected (inferred).

## How it was measured

Loudness: ITU-R BS.1770. Tempo and loop: onset strength and spectral comparison. Transcription: basic-pitch 0.4.0. Tone and width: power spectra of 40 s at equal loudness. Mixes: headless Chromium, `OfflineAudioContext`, the real mixer and engine of each game at the levels of SND-1. Not tested: Safari, a real phone or tablet.
