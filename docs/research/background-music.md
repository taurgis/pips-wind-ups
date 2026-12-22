# Background music: from eight generated tracks to new themes

Researched, measured and tried out on 2026-12-22, for this game and Pip's Pocket Forts. **State: built in this game (MU-0, MU-1 and MU-3): six themes play a tune on the new instruments, and the new rooms have theirs (MU-3, with page 2). Pocket Forts (MU-2) is not done.** Lines below that say "six" or "seven" themes are from before MU-3.

**The sound, chosen the same day after listening: C+** for all themes, with new instruments, room and arrangement. See [A richer sound](#a-richer-sound). MU-0 is done: [progress/MU-0.md](../progress/MU-0.md).

**The tunes, second round, the same day:** the owner asked for melodies that flow, without awkward pauses. All eight were checked and rewritten. See [Melodies that flow](#melodies-that-flow). MU-1 built the second round: [progress/MU-1.md](../progress/MU-1.md).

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

**As built** (MU-0, 2026-12-22, same machine and browser): 40 s of music of the six present themes takes 2.8 to 3.6 s to compute, against 5.2 to 7.9 s with the old voices. Building the notes of a theme takes 0.03 to 0.07 s in all, in steps of at most 7 ms. They take 3.9 to 5.6 MB. No older iPad was measured.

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

## Melodies that flow

### What was wrong

The first round kept the holes of the transcription. Checked note by note, and in rendered sound:

| Fault | Where | Cause |
| --- | --- | --- |
| The tune is silent for 1.7 to 3.0 s in the middle of a phrase | tracks 2, 4, 7 | notes lost in transcription |
| Sound drops 14 dB or more for up to 0.65 s | track 1, less in 5, both in C+ | tune notes and piano chords ended at or before the bar line, and nothing moved under a long note |
| No note on the first beat of up to six of the eight bars | 2, 3, 4, 5, 7, 8 | same as the first; it sounds like limping |
| Leaps of 10 to 14 semitones, or a leap that goes on in the same direction | 1, 3, 5, 6, 8 | octave errors in transcription |
| Long notes outside the chord | all | two voices mixed up |
| No clear ending: bar 4 or 8 stops on a note outside its chord | 1, 6, 7 | the eight bars were cut from a longer piece |

### What we found about writing tunes

- An eight-bar theme is [two phrases of four bars, and the second ends more finally than the first](https://uq.pressbooks.pub/music-theory/?p=1094). The first [feels unfinished until the second completes it](https://lbcc.pressbooks.pub/intromt/?p=154); the second ends on the home note over the home chord.
- The tune [pauses slightly at the end of each phrase](https://lbcc.pressbooks.pub/intromt/?p=154), and the last note of a phrase [tends to be long](https://pmc.ncbi.nlm.nih.gov/articles/PMC3174665) (folk songs). So a rest belongs there. That a rest elsewhere sounds like a fault is our own inference.
- After a leap larger than a fourth the line [turns back](https://musictheory.pugetsound.edu/mt21c/RulesOfMelody.html). Two leaps in a row should outline a chord (same page).
- Good tunes stay within [about an octave and a half, with chord notes on the strong beats](https://medium.com/the-sound-of-ai/what-makes-a-great-melody-7-lessons-learned-from-undertale-75c776054445) and passing notes on the weak ones (one author's analysis of a game's music).
- Vary [while the motif stays recognisable](https://uq.pressbooks.pub/music-theory/?p=1094), for instance [one other note per repeat](https://www.masterclass.com/articles/how-to-write-a-melody).
- Hearing a loop twice is fine, and it [wears thin after three to five times](https://gamedeveloper.com/audio/rethinking-the-audio-loop-in-games) (an estimate by its author, not a study).

Nothing we read was about music for children under a puzzle, or about loop points. Those rules below are ours.

### The second round

- **Question and answer.** Bars 1 to 4 end on the V, bars 5 to 8 on the I, with a long last note of six steps or more, mostly followed by a breath of two steps. Track 7 comes home on the first beat of bar 8 and then leads back. Often one or two notes lead back to bar 1.
- **True to the track.** The opening motif, tempo and key stay. Lost notes were filled in and some chords changed so that the phrases close. The harmony still follows the track (0.45 to 0.68, elsewhere in the same track 0.20 to 0.29), a little less than in the first round (0.56 to 0.76). Tracks 2, 4, 7 and 8 moved furthest.
- **Notes hold over the bar line** until the next note or a written breath.
- **The accompaniment moves when the tune holds.** There is never more than about 0.6 s without a new note. Piano chords last until the next chord.
- **No break without a tune.** Instead bells play the main notes of the phrase. The old break took away the question and left the answer.
- **Variations are checked as they are made.** Each variation must pass the checks below, otherwise it is not used. The last bar of a phrase never changes. Check the join with the phrase before as well: without that, new lines began up to 17 semitones away.

Measured over 800 bars per theme (five seeds): no note is further than 0.61 s from the next, the longest rest in the tune is 0.40 s, every bar has a tune note on its first beat, none is out of key and none is struck a semitone from another. In 40 s of sound the longest dip of 14 dB is 0.15 s (it was 0.65).

### Theme changes and pauses

Both changes below are built (MU-1).

- **Theme change.** Before MU-1 the engine faded the new theme in over 0.6 s and the old one out over 1.8 s. The first tune note is then almost lost, and two keys sound together. Rendered both ways for five changes: with the present fades the music is 6 to 23 dB below its normal level during the first 0.2 s of the new theme. Better: the new theme starts at full level with bar 1 on its own first beat, and the old one dies with a time constant of 0.14 s.
- **After a pause** the sequencer went on in the middle of the bar where it stopped (read in `sequencer.js` and `index.js`, not rendered). Better: after more than two seconds of silence, start a new question at bar 1, as written.

Nobody has judged the second round by ear yet.

## The design

A theme gets an optional `song`. A theme without one plays exactly as it does now.

```js
song: {
  beats: 4,                       // 3 for the waltz; a bar has beats * 4 steps
  chords: [[0, 0], [5, 3], ...],  // 8 bars, a degree for each half bar
  tune: [[0, 72, 6], [6, 76, 10], ...] // [step from the start, midi, length]; may cross a bar line; a gap is a breath
}
```

- `composer.js` keeps `composeBar(theme, seed, barIndex, planCache)` as the only door and hands a theme with a `song` to a new file `song.js`. The result has the same shape, so the engine needs no second path. `byStep` has 12 lists in 3/4.
- `STEPS_PER_BAR` in `engine.js` becomes `stepsPerBar(theme)`. A new theme still waits for the bar line of the old one.
- Phrases of four bars. Even ones are the question (bars 1 to 4), odd ones the answer (bars 5 to 8), always in turn. Each has a role. The prototype repeats this order: tune, tune, vary, tune, bells, vary, own, tune.

| Role | The tune | Around it |
| --- | --- | --- |
| tune | as written | all layers |
| vary | up to three small changes: a step between two notes, a turn on a long note, a weak note left out, a strong note approached from above | all layers |
| own | the rhythm and chords of the phrase with other notes; the last bar as written | all layers, second lead |
| bells | the notes on the two strong beats of each bar, on bells; the last bar as written | softer |

- The first question and answer are always as written. The tune as written returns at least once in four phrases, so a child can recognise it. An earlier version of this design had phrases of eight bars and a silent break; both were dropped on 2026-12-22, see [Melodies that flow](#melodies-that-flow).
- With C+, the arrangement goes per four bars as described above, and a second voice and thirds under the tune join. An accompanying note that would rub against the tune (a semitone) is left out.
- As built (MU-1), the instruments are fixed per theme (table below) and the arrangement fixes who plays when; chance picks the broken-chord details, walks and ornaments. No drum in this game.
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

With C+ the themes with a tune use these instruments instead of the leads and accompaniment above. The owner chose C+ after hearing tracks 1, 5 and 6. The other five were rendered later that day with the second round of tunes.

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
**Done** 2026-12-22, apart from the owner's ear; see [progress/MU-0.md](../progress/MU-0.md). Built differently from the text below: a buffer every fourth semitone (shifted two at most), one echo amount per theme instead of one per instrument, and it also touches `src/audio/index.js`, the meter and the sounds page. The package as planned:

**Size** M to L. **Risk** medium: a new way of making sound on old devices. It contains no tune, so it does not wait for the rights.
- **Owns** `src/audio/music/{voices,reverb,engine}.js`, new `src/audio/music/{instruments,bank}.js`, the music part of `src/audio/mixer.js`, `tests/audio/`. Not beside SND-2 or L8.
- `instruments.js` computes one note into a `Float32Array`, pure and testable in Node. `bank.js` builds, keeps and drops buffers.
- Build the notes a theme needs in small steps while nothing moves, at most one note per frame. Until a note is there, the present voice plays it, so the first tap never waits. Drop the notes of a room when its music has faded out.
- Keep memory under 6 MB per theme: 24 kHz for all but the brightest instruments, cut tails at -60 dB, one hardness for accompaniment.
- One echo for music and effects. Effects keep their own sound and level.
- The lowpass on the music stays for the moments when Pip or the reading voice speaks.
- **Done when** the bed stays between -21 and -25 with `tools/sound-levels.mjs`; no buffer is built during a drive, in a test; a test bounds the memory per theme; 40 s of music costs no more to compute than before; the page `tools/sounds.html` plays each instrument low, middle and high; the owner has heard it on an iPad.

### MU-1: themes with a tune in Wind-Ups
**Done** 2026-12-22, apart from the owner's ear; see [progress/MU-1.md](../progress/MU-1.md), which lists where it differs from this text.

**Size** M. **Risk** low. **After** MU-0. Not beside SND-2 or L8, which also own parts of `src/audio/` and `tests/audio/`.
- **Owns** `src/audio/music/`, `tests/audio/music.test.js`, the start after a pause in `src/audio/index.js`, `docs/audit/legal.md` (the row "Music"), the credits in `README.md`, the opening lines of `public/THIRD_PARTY_NOTICES.txt`, this file.
- **Step 1** `song.js`, `stepsPerBar`, the theme change and the start after a pause from [Melodies that flow](#melodies-that-flow), and tests with a made-up tune in 4/4 and in 3/4. The six themes stay as they are. This can be pushed at once.
- **Step 2** `tunes.js` with the tunes of tracks 1 to 6, the new values of `menu`, `playroom`, `bathroom`, `kitchen` and `attic`, and `fairground` as a theme that no scene asks for yet. A comment in `tunes.js` says: tunes taken from music generated with Google Flow Music, cleaned up with software and by AI. The README and the notices get the text above in the same push.
- **Watch out** the test for "a start theme and five room themes" changes on purpose: seven themes, and `themeForScene` still gives the present six. The test that forbids recordings stays.
- **Watch out** harmony is `major` for every theme with a tune. Kitchen and bathroom had another scale.
- **The line checks**, a pure function in the tests that gives a reason per fault. Run it on every written tune and on 80 phrases per theme for five seeds. It must be shown to fail on a broken tune (a missing bar, a note a semitone off).
  1. Every bar has a tune note on step 0.
  2. Inside a phrase no rest is longer than 2 steps. After its last note at most half a bar.
  3. No note lasts longer than 8 steps, except in the last bar of a phrase.
  4. No leap above 9 semitones. After a leap above 5 the line does not go on in the same direction by more than 2. (Not for `bells`.)
  5. On steps 0 and 8, and for notes longer than 4 steps, the tune is on the chord. A short strong note may be off it if the next is one step away.
  6. Other notes off the chord are left by step, or are at most 2 steps long, not on step 0 or 8, and reached by step.
  7. The question ends on the V, the answer comes home to the I in bar 8. From the last note of a phrase to the first of the next is at most 9 semitones, also between varied phrases.
  8. A phrase spans at most 17 semitones, and at least two bars of a theme share their rhythm with another.
- **The whole band**, for 160 bars and five seeds: never more than 0.65 s without a new note from any layer except percussion; no accompanying note struck a semitone from a sounding tune note; the first tune note after a theme change or a pause plays at full level.
- **Done when** the line checks and the band checks are green; in 40 phrases per theme, all layers together, at least 36 differ, for five seeds, and no phrase returns within 10 phrases; a test proves the rules for roles above; every note is in key; a change from 4/4 to 3/4 and back falls on a bar line; `node tools/sound-levels.mjs` puts all seven beds between -21 and -25, with the fairground turned down in its `layers`; the garden's music is note for note what it was, for a fixed seed.

### MU-2: the same in Pocket Forts
**Size** M. **Risk** low. **After** MU-1 step 2, by pull request. A merge there goes live.
- **Owns** `src/audio/music/`, `tests/audio-music.test.js`, `docs/research/audio-music-glowup.md` (section 5 says there are no transcriptions, which stops being true) and `docs/research/copyright-licensing.md`, and the credits in the README and the notices, with the text above.
- Take over `song.js` and the instruments of MU-0. Add what this game has more: `kick` and `tension`, and `sus` on the chord. The tune is in `melody`, so it always plays. The other layers come and go with the battle as they do now.
- `menu` gets track 1, the same tune as the start screen here, so the two games sound like family. `meadow` gets track 7 and `snow` track 8. The other islands, forest and night among them, keep their music, so every island still sounds different. Both keep `perc` as it is.
- **Done when** the rules of MU-1 hold there; beds in a calm and a full battle stay between -15 and -20; at full tension nothing in the tune clashes with the tension layer; the other eight themes are note for note what they were.

### MU-3: the new rooms
Part of L8 in [level-plan.md](../level-plan.md), no thread of its own. Give the new rooms their theme from the table above. A sibling room may start with the other lead, so that pond and bathroom differ.

**Done** 2026-12-22 in L8 ([progress/L8.md](../progress/L8.md)). All four siblings are themes of their own (`pond`, `clockmaker`, `toyshop`, `bedroom`) with the two leads of their room swapped; room 10 plays `fairground`. The toy shop is turned up by 1.08, because with the flute first as written it measured -25.2 and the floor is -25. Bedroom and fairground are first heard with page 3. Not heard by ear.

## Needs a human ear or a real device

- Is each tune still the one you hear in the track? Tracks 2, 4, 7 and 8 moved furthest from it.
- Does it stay pleasant after twenty minutes?
- A phone's own speaker, and an iPad Air 2 with sound and board together. The number of voices is capped as before, so no extra cost is expected (inferred).

## How it was measured

Loudness: ITU-R BS.1770. Tempo and loop: onset strength and spectral comparison. Transcription: basic-pitch 0.4.0. Tone and width: power spectra of 40 s at equal loudness. Mixes: headless Chromium, `OfflineAudioContext`, the real mixer and engine of each game at the levels of SND-1. Not tested: Safari, a real phone or tablet.
