# Audit: sound and sound effects

Read at `develop` ed7cd0c, with Pip's Pocket Forts `main` as the reference, on 2026-12-22. Nothing in the game was changed. Paths without a prefix are in this repository; `Forts:` marks the other one.

## Kort in het Nederlands

De basis is goed: alles wordt door code gemaakt, niets kraakt of schrikt, en stil is echt stil. Vier dingen maken het spel minder leuk dan het kan zijn:

1. De effecten zijn veel luider dan de muziek. Dat was in Pocket Forts jouw klacht, en daar is het hersteld.
2. Bijna driekwart van de tikken eindigt op dezelfde ene noot. Het oplopende deuntje hoor je zelden.
3. Bij een slaper en bij vastlopen praat Pip dwars door het geluidje heen.
4. Alle zeven speeltjes klinken hetzelfde, en een botsing valt op een telefoon bijna weg.

Of het ook mooi klinkt, kan alleen een oor zeggen.

## How this was checked

- Every effect, every theme and every line of Pip was rendered in Chromium through the game's own mix (`src/audio/mixer.js`), 48 kHz stereo, default volumes. The same for Forts through its `AudioManager`.
- Loudness is K-weighted as in ITU-R BS.1770. The meter gave the same values as `ffmpeg ebur128` on two files. **Bed** is the integrated loudness of 20 to 30 s of music, over 3 or 4 seeds for the main themes. **Punch** is the loudest 0.1 s of an effect. Both are in LUFS; 10 lower sounds roughly half as loud.
- **Small speaker** is the same after a steep cut below 500 Hz. It is a rough stand-in for a phone, not a measured one.
- The real game was played in headless Chromium with every call to the sound logged.
- *Inferred* marks what was read from code or sources and not seen happen.
- **Nobody listened.** Figures say what is loud, equal, late or on top of something else. They do not say what is pleasant.

## Numbers

| | Wind-Ups | Forts |
| --- | --- | --- |
| Music bed | -25 to -28 | -15 to -20 |
| Reward sound, punch | chest -12 to -19, solved -15 | capture -20, win -18 |
| Reward against the bed | **6 to 14 above** | **about 3 below, to level** |

Wind-Ups, playroom:

| Sound | Punch | Small speaker | Length |
| --- | --- | --- | --- |
| `chest`, first note | -13.7 | -21.7 | 0.42 s |
| `undo` | -14.2 | -16.0 | 0.41 |
| `solved` | -15.1 | -16.7 | 1.14 |
| `stuck` | -15.7 | -17.7 | 0.93 |
| `doze` | -15.8 | -19.0 | 0.79 |
| `button` | -17.6 | -17.6 | 0.22 |
| `wake` | -17.8 | -19.1 | 0.52 |
| `bump` | -18.4 | **-35.0** | 0.18 |
| `cap` | -21.5 | -22.8 | 0.26 |
| Pip, dead end | -22.6 | -22.6 | 1.30 |
| `drive` | -23.9 | -31.4 | 0.36 |
| `wind` | -26.7 | -26.8 | 0.26 |
| Pip, ordinary line | -30.6 | -30.8 | 1.02 |

Stepping back is louder than winning, and the clockwork that names the game is the softest effect.

## Which moment has which sound

| Moment | Now | Advice |
| --- | --- | --- |
| Tap a toy that can go | `wind`, 0.14 s later `drive` | Keep, add the toy's own voice (finding 4) |
| Toy hops (0.42 s) | Silent, `drive` runs out over it | Fine |
| Toy lands | `chest` | Findings 1 and 2 |
| Blocked | `bump` when it hits | Finding 5 |
| Passing a sleeper | `wake`, or `cap` for a deep one | Good, easy to tell apart |
| Woken toy falls asleep again | `bump`, then `doze` | Finding 3 |
| Tap on a sleeper | `doze` | Its own snore (finding 3) |
| Dead end | `stuck`, and Pip | Finding 3 |
| Step back, Start over | `undo`, `button` | Keep |
| Solved | `solved` in the same 2 ms as the last `chest` | Start it 0.2 s later |
| Card, Next, Home, Rooms, Shelf, level tile, settings | Silent | Finding 7 |
| Switching sound on | Music fades in, nothing answers | Finding 7 |
| Tap on Pip on the start screen | Silent; since `91a6f82` (ST-S2) it plays `wind` | `start-screen.md` finding 10 |
| Toy on the shelf | `wind` | Add the toy's voice |

Freed, blocked and awake can be told apart by ear. Asleep, falling asleep and dead end cannot: all three are slow, falling flute notes.

## Findings, most valuable to the player first

### 1. The effects bury the music
**High. Size S. Low risk, needs an ear.**

**Fixed** by SND-1 in `6b878a3` (curve, slider positions, save field `mix`, bus levels) and `208bf70` (effect levels, `tools/sound-levels.mjs`). The bed is now -22 to -25 and every effect is within 0.5 of its target; not yet judged by ear. The text below, *Numbers* and the Forts comparison of this report are the state at ed7cd0c.

- See the table: a landing toy is up to 14 above the bed. In Forts the same complaint, "the effects felt as loud as the music, so the music got buried", led to effects 5.8 dB lower on 2026-12-21 (`Forts:docs/research/sound-settings.md`). Wind-Ups was built from the older balance and then made its music softer still (`src/audio/mixer.js:11-16`).
- The bed is about 8 softer than in Forts. A child who changes games hears the music drop away.
- The volume curves differ: a square here (`mixer.js:20`), a cube in Forts (`Forts:src/audio/AudioManager.js`, `volumeGain`). The same slider position would mean something else in each game.
- The loudest moment of the game is the last landing plus `solved`, at -4 dBFS. Nothing clips.

**Fix.** Take over the cube and Forts' slider positions: 100, 100 and 80. Put this game's own calm mix in the constants. Tried: music bus 0.23, effects 0.6 after the slider (so `SFX_BUS_GAIN` about 1.17), master 0.8. That gives a bed of -21 to -25, about 5 softer than Forts, and rewards about 4 above it.

Then level the effects. Target punch in the playroom, within 1.5: `solved` -17.5, `chest` -18.5, `bump` -19, `stuck`, `doze`, `undo`, `wake` -20, toy voices -21, snore -21, `button` -22, `cap` -23, `wind` -24, `drive` without a voice -27.

**Saves.** `volumes` in the save holds 0.6 for the music. No screen has ever changed it, so it can be dropped: store the new levels under a new name (`mix`) and do not read `volumes`. This must land **before** the volume page of `settings-parents.md` S5. That audit says to keep 100, 60 and 80; the measurements above are the reason to differ.

### 2. The rising tune is almost never heard
**High. Size S. Low risk.**

**Fixed** by SND-2 in `5c946ed`, as described below; the solved run also starts 0.2 s after the last landing. In all seven themes the notes of a level of eight are within 1.0 of each other in punch. Not yet judged by ear ([report](../progress/fix-SND-2.md)). The text below is the state at ed7cd0c.

- The chest note climbs per tap (`src/render/scene/acts.js:135`, `landed` starts at 0 in every play). Playing all 40 levels with the solver's hints takes 288 taps, and 211 of them (73%) bring in one toy. So a child mostly hears the same first note, tap after tap. The longest run was seven notes.
- The notes jump in loudness: in the playroom step 4 has a punch of -11.8 and step 5 of -19.1. The cause is in `src/audio/effects.js:46-47`: two voices play the same pitch 12 ms apart, so they add up at some pitches and cancel at others.
- The first notes sit below 500 Hz, so a phone loses 8 of them, and 13 in the attic.
- Friends can land in the same frame. Then two neighbouring notes sound at once.

**Fix.** Let the tune run through the whole level. Pass the number of toys already in the chest and the total to `sfx('chest', …)`. Count back from the end, so the last toy always lands on the octave and `solved` takes over from there. Tried, as steps of the scale read from the last toy backwards: `5 4 3 4 3 2 3 2 1 2 1 0 1 0`. It stays inside one octave, so it is never shrill. Step back takes the tune back too.

Play the bell one octave above the marimba. Tried: the notes then stay within about 1 of each other in the three rooms tried, and the phone loses 0 to 4. If two toys land within 70 ms, delay the second note by 70 ms.

### 3. Pip talks through the sound that explains what happened
**High. Size S to M. Low risk.**

**Fixed** by SND-2 in `5c946ed`, as described below. A waiting line is also dropped by any button, by a new screen and by reading aloud. `stuck` is a little shorter (1.05 s), so that Pip can start after it. Not yet judged by ear.

- Logged: a tap on a sleeper gives Pip's line and `doze` 1 ms apart; a dead end gives Pip's line and `stuck` 2 ms apart. Both are about a second long. At a dead end after a failed wake, `bump`, `doze`, `stuck` and Pip follow or cover each other within about a second and a half.
- `doze` is used for "still asleep" and for "falls asleep again" (`acts.js:210,225`), and `stuck` starts with the same two falling flute notes.

**Fix.**
- **Turn-taking in `src/audio/index.js`:** an effect that tells something (`doze`, `snore`, `stuck`, `solved`) goes first, Pip starts when it ends, at most 1 s later. Pip's line often comes first in the code, so hold it for 60 ms before choosing its start. Undo, Home, mute and hiding the game cancel a waiting line.
- **`snore`, a new sound** for a tap on a sleeper: soft noise breathing in, then a falling whistle.
- **`doze`** becomes a yawn: one falling glide and one low note. `stuck` keeps the flute, which means the same in Forts (`lost`).

### 4. Seven toys, one sound
**High for delight. Size M. Low risk, needs an ear.**

**Fixed** by SND-2 in `5c946ed`: `src/audio/toy-voices.js`, with voices for the frog, the alarm clock, the music box and the jack-in-the-box as well. The train's two toots last 0.7 s, as tried. Not yet judged by ear.

- Robot, mouse, train, duck, teapot, ladybird and rocking horse all play the same `wind` and `drive`. The cue already carries the toy's number (`acts.js:157,164`), and `src/app/game.js` knows its kind.
- The clockwork itself is the softest sound in the game. It is not masked, because the music has little above 2 kHz.

**Fix.** Keep one shared clockwork rattle and add a short voice of 0.2 to 0.45 s to `drive`, by `kind`: robot two beeps, mouse two squeaks, train two toots, duck two quacks, teapot a rising whistle, ladybird a buzz, horse clip-clop. All can be made from the building blocks in `effects.js`. Give each a small random change in pitch. In a chain, or when another voice started less than 0.25 s ago, play the rattle only. The shelf plays the same voice when a toy dances, which also makes it a place to discover sounds.

### 5. A bump disappears on a phone
**Medium to high. Size S. Low risk.**

**Fixed** by SND-2 in `5c946ed`: -22.8 on the small speaker (was -35.0 above, -36 after SND-1), and -18.3 on a large one. Not yet heard on a phone.

- 97% of its energy is below 500 Hz. On the small speaker it is 13 softer than the first chest note. In the garden its strongest part between 400 and 1700 Hz does not rise above the music's loud moments; every other effect does, by 9 or more.
- It is the only sound that says "not this one yet". The shake on screen still says it.

**Fix.** Keep the low thud and add a wooden knock around 760 and 1150 Hz plus a very short click. Tried: 10 louder on the small speaker, 2 softer on a large one.

### 6. The sound can stay away or come in a clump
**Medium. Size S. Low risk.**

**Fixed** by SND-1 in `c2d4f33`, as described below. Tested with a stand-in context; not on an iPhone.

- **Clump.** `sfx` does not look whether the context runs (`src/audio/index.js:173`); `pipSay` does. Ran: with a sleeping context, seven effects over 1.75 s were all planned within the same 0.6 s and wait to sound together. *Inferred:* on an iPhone this can happen at the first taps after coming back to the game.
- **Lost first line.** *Inferred:* when Play is the first touch, the context is still waking when level 1 opens, so Pip's first line is dropped.
- **Stuck on iOS.** WebKit has open reports of a context that says "running" while its clock stands still after coming back, cured by `suspend()` and `resume()`, and of one that stays "interrupted" (sources below). The game wakes a context that is not running, which is right, but cannot see the first case.
- Tested and fine: hiding and showing at once, and switching off and on within 0 to 130 ms, both end with sound.

**Fix.** Drop effects unless the state is `running`. Keep one line of Pip for at most 1 s while the context wakes. In `tick`, if the state is `running` but `currentTime` has not moved for 1 s, suspend and resume once, then at most every 5 s.

### 7. Buttons and switching sound on give no answer
**Medium. Size S. Low risk.**

**Fixed** by SND-3 in `f2473ab`, not yet judged by ear ([report](../progress/fix-SND-3.md)). `button` is as loud as the Forts click (-23 instead of the -22 of finding 1), on marimba or kalimba. `prompts.sound` no longer exists (ST-S1), so Pip chirps the rhythm of `home.soundOn`. The text below is the state at ed7cd0c.

- `button` is only used by Start over (`src/app/game.js`, `restart`). `design.md` handed this to this audit.
- Tapping Yes to "Sound on?" starts the music with a fade and nothing else. Forts answers with a reward sound and a line from Pip (`Forts:src/main.js:659`), so the child hears at once that it worked.

**Fix.** A click on a `.btn` plays `button` at Forts' level and with its two wooden voices, so softer than now. Leave out Step back, Start over, the sound switch, the read-aloud button and the sum for grown-ups, and everything while muted. Switching sound on plays `wake`, then Pip says `prompts.sound` in chirps.

### 8. Sound off does not stop the reading voice
**Medium. Size S. Low risk.**

**Fixed** by SND-3 in `f2473ab` for Wind-Ups, as described below. Tested with a stand-in voice, not on a device. Read-aloud buttons other than the bubble are left out while the sound is off.

- With sound off, a tap on Pip's bubble still goes to the device voice (`src/main.js`: the reader only asks `readAloud`). Ran: the speech call is made while muted. Forts refuses and says "Sound off" (`Forts:src/main.js:552`).
- `setMuted(true)` does not stop a line that is being read. No screen can reach that today, but a sound button during play (`settings-parents.md` S10) would.

**Fix.** Off means off, in both games. The reader also asks whether the game is muted, muting stops the voice, and the bubble's speaker gets the crossed-out icon that the start screen already has.

### 9. Smaller points
- **Pip is soft.** *Fixed in `208bf70` (SND-1): peak 0.6, so -27 for a line and -19 at a dead end.* An ordinary line has a punch of -30.6. It stands clear of the music in the higher tones, so it is quiet, not lost. When the effects go down (finding 1) he must not go with them: raise `peak` in `playPipPlan` from 0.3 to about 0.6. Tried: -27 for a line, -19 at a dead end.
- **Music at 0 still costs work.** *Fixed in `c2d4f33` (SND-1): nothing is composed while music or everything is at 0.* The engine keeps composing and playing at volume 0. Once the volume page exists, stop the scheduler at 0.
- **`tools/sounds.html`** needs the new names, kinds and slider positions. *The slider positions are done (`208bf70`), names and kinds too (SND-2, `5c946ed`).*

## Leave as it is

- **The music.** Six calm pieces in bright keys, 80 to 100 beats a minute, no drum, made anew each time. A room's music plays on between levels. It is the same engine as Forts, without the battle layers, and that is the right difference. *Changed later on 2026-12-22 (MU-0): the owner asked for a richer sound. The six pieces keep their notes and now play on built instruments, which Forts does not have yet ([background-music.md](../research/background-music.md)).* *And again (MU-1): six of them now play a written tune, a seventh waits for the fairground, and only the garden is still made anew ([progress/MU-1.md](../progress/MU-1.md)).*
- **No room ambience.** A dripping tap or birds would be one more layer under a child who is thinking, and one more thing to grow tired of. Ask again after the child test.
- **Effects in the key of the music,** with small random changes. Forts does the same.
- **Peaks.** No effect alone is above -7 dBFS, attacks are soft, and a limiter closes the chain.
- **Nothing before the first tap, nothing while muted or hidden.** Confirmed in the running game.
- **The iPhone's silent switch** also silences the game. That is the choice made for Forts: the parent's switch wins.
- **Cost.** On one 2.1 GHz server core, music takes 6% of the time, 40% of it for the echo. Building the echo takes 3 ms and about 0.6 MB with the noise. An iPad Air 2 is several times slower (*inferred*), which is still fine. If it struggles, shorten the echo in `reverb.js` first. *Since MU-0: the echo is 1.5 s and about 0.6 MB, the built notes of a theme add up to 5.6 MB, and 40 s of music takes about half the time it took.*

## The Pip series: what to share and what to keep

| Sound | Forts | Wind-Ups now | Advice |
| --- | --- | --- | --- |
| Pip's voice | Chirps, one pitch and tone | The same, with "oops" and "tired" | **Share**: same voice, same level above the music, never over an effect |
| Pip says hello when sound goes on | Yes | No | **Share** (finding 7) |
| Button | Soft marimba or kalimba | Louder, marimba only | **Share** Forts' sound and level |
| Winning a level | Climbing run, then a bell chord | The same shape | **Share** the shape. It is already recognisable |
| A small setback | Two falling flute notes | The same, plus a warm home note | **Share**: never a buzzer |
| Sliders, curve, defaults | Cube; 100, 100, 80 | Square; 100, 60, 80 | **Share** (finding 1) |
| Off means off, also for reading | Yes | No | **Share** (finding 8) |
| Off at first, one invitation, silent switch wins | Yes | Yes | **Share**, already so |
| Overall level | Bed -15 to -20 | -25 to -28 | **Closer**, but calmer here: -21 to -25 |
| Clockwork, toy voices, snore, yawn, bump, the chest's tune | | | **Keep** for Wind-Ups |
| Themes, battle layers, balloon, tunnel, medals | | | **Keep** for Forts |

## Bugs in Pocket Forts

Real faults, for the thread that fixes Forts. Most valuable first.

1. **Pip says one blip in Japanese and Chinese.** `src/audio/pip-voice.js:49` gives a word without Latin vowels a single blip, and these languages have no spaces. Ran on the eight `coach` and invitation lines: 1 blip each in `ja` and `zh-Hans`; Russian 7.5 on average where this game's rule gives 15.8, Arabic 5.9 against 12.9. Lines 31 and 32 also miss `？`, `！` and `؟`, so a question sounds like a statement. **Fix:** copy lines 34-35 and 54-56 of this game's `src/audio/pip-voice.js`, with its tests.
2. **A phone call can end the sound** (*inferred*). iOS has a third state, `interrupted`. `src/audio/AudioManager.js:323,372,414` only wake a context that is `suspended`, so later taps do nothing. **Fix:** test for "not `running` and not `closed`". Add the clock check of finding 6.
3. **The voice reads on after leaving the app from the menu or the how-to** (*inferred*). `src/main.js:1044` only acts during a running game, and `stopGuide` is otherwise tied to `pagehide` (`:1046`), which does not fire when switching apps. **Fix:** call `stopGuide()` whenever the page is hidden.
4. **Soft music after coming back with the browser's back button** (*inferred*). `pagehide` sets the pause level (`:1046`) and nothing undoes it: there is no `pageshow` handler. In the menu the music then stays about 14 dB down. **Fix:** on `pageshow` with `persisted`, restore the pause state of the screen.
5. **Effects pile up while the context sleeps.** `_sfx` (`AudioManager.js:513`) has the gap of finding 6. **Fix:** the same check as `pipSay`.
6. **Two effects are almost certainly not heard.** With the defaults of 2026-12-21, the balloon's sending whoosh has a punch of -51 and a clash of -42, under a bed of -15 to -20 (`src/audio/sfx.js:40,55-56`). **Fix:** raise them by about 20 and 12 dB and listen, or remove them.

Also: `tunnel` has 98% of its energy below 500 Hz, so a phone nearly loses it, as with `bump` here.

## Fix packages

Each is one Sonnet thread. Read `CLAUDE.md`, the findings named, and nothing else from this audit. Push to `develop`, no pull request. No new texts. Every package ends with `npm run verify` green. Measure loudness on the real mix in Chromium with an `OfflineAudioContext`, `buildGraph` and `playEffect`; `tests/audio/fake-audio.js` leaves out the compressor and echo and does not weigh loudness, so it cannot show the targets. Put that meter in `tools/sound-levels.mjs` in SND-1, so that later packages and Forts can use it.

### SND-1: balance and staying alive (findings 1, 6, 9)
**Size** M. **Risk** low.
- **Owns** `src/audio/{mixer,index,pip-voice}.js`, the levels in `src/audio/effects.js`, new `tools/sound-levels.mjs`, `tools/sounds.html`, `src/platform/store.js` (the `volumes` field only), `src/app/preferences.js`, `tests/audio/`, `tests/platform/store.test.js`, `tests/ui/settings/harness.js`, `docs/architecture.md` (the save field).
- **Done when** the bed of all six themes is between -21 and -25; each effect that exists is within 1.5 of its target in finding 1; a save with the old `volumes` loads with the new levels and keeps its levels solved; tests show that no effect is planned while the context sleeps, that Pip's waiting line plays once or expires, and that a clock that stands still gives one suspend and resume.

### SND-2: the toys speak (findings 2, 3, 4, 5)
**Size** M. **Risk** low. **After** SND-1.
- **Owns** `src/audio/{effects,index}.js`, a new `src/audio/toy-voices.js`, `src/contracts.js` (`Cue`, `SoundName`, `sfx`, `onSfx`), `src/app/{game,menus}.js` and the `sfx` line in `src/main.js`, the cue in `snore` in `src/render/scene/acts.js`, `src/ui/home/shelf.js`, `tests/audio/`, `tests/app/`, `tools/sounds.html`, the sound names in `docs/architecture.md`.
- **Watch out** `tests/audio/effects.test.js` demands a climbing chest and fixes the lengths and peaks. Those rules change on purpose: replace them with the new ones, do not loosen them.
- **Done when** tests show that the last toy of all 40 levels lands on the octave and that Step back takes the tune back; chest notes differ by at most 2 in punch in every room; each of the seven kinds has its own plan and a chain never stacks voices; on a tap on a sleeper and at a dead end Pip starts after the effect, and Undo in between keeps him silent; `bump` is above -25 on the small speaker.

### SND-3: an answer to every tap (findings 7, 8)
**Size** S. **Risk** low. **After** SND-1 and start-screen S1. It replaces the button part that `design.md` left to this audit.
- **Owns** `src/main.js`, `src/app/menus.js`, `src/audio/{index,read-aloud}.js`, `src/ui/play/index.js` (the bubble's icon), `tests/app/`, `tests/audio/voice.test.js`.
- **Done when** each button gives one sound, never two; the sum and everything muted stay silent; switching sound on gives `wake` and then Pip; with sound off no speech call is made, and muting stops a running line. `npm run e2e` is green.

### Forts
One package for the six bugs above, by pull request, because a merge there goes live. **Owns** `src/audio/{AudioManager,pip-voice,sfx}.js`, `src/main.js` (lines 1044-1046) and the audio tests.

## Order and overlap

CS1 first, as every audit says. SND-1 can start right after it: only CS4 and the settings package touch its files. SND-2 follows once `acts.js` and `game.js` are free. SND-3 comes late.

| File | Packages here | Also wanted by |
| --- | --- | --- |
| `src/audio/mixer.js`, `src/platform/store.js` | SND-1 | code structure CS4 (default volumes), PWA-1, settings P2 |
| `src/audio/read-aloud.js` | SND-3 | settings P2 |
| `src/audio/index.js`, `effects.js` | all three | nobody |
| `src/app/game.js` | SND-2 | code structure CS1, CS2; design DS2, DS4; performance P1 |
| `src/app/menus.js` | SND-2, SND-3 | code structure CS2, CS4; start screen S1; settings P2, P3; PWA-1 |
| `src/main.js` | SND-2, SND-3 | design DS6, performance P2 and P3, PWA |
| `src/render/scene/acts.js` | SND-2 (one line) | graphics GB, code structure CS5 |
| `src/contracts.js` | SND-2 | code structure, design, settings |
| `src/ui/play/index.js` | SND-3 | design DS5, code structure CS2 |

Since `c76702d` (CS4) the default volumes are `DEFAULT_VOLUMES` in `src/shared/settings.js`, read by both `mixer.js` and `store.js`. SND-1 changes them there.

- **SND-1 before settings P2.** The volume page then shows 100, 100 and 80, as in Forts, and uses `button` as its sample sound.
- **Design DS4** lets an earned toy hop onto the card with `wind` (since 2026-12-22 only for a real achievement): use the toy's voice if SND-2 is in.
- **Design DS6** keeps the buzz for Android and leaves the button sounds to SND-3.
- **Start screen S2** plays a sound when Pip is tapped. Better than `wind`: `wake`, the sound he also uses to say hello.

If time is short: SND-1 is small and changes every minute of play. SND-2 brings the most joy.

## Needs a human ear or a real device

- Whether anything is pleasant, and stays so after twenty minutes.
- The new balance: figures say it is more even, not that it is right.
- Whether each toy voice sounds like its toy. The duck and the teapot are the riskiest.
- The bump and the first chest notes on a real phone, without earphones.
- Pip's voice: cheerful or irritating, and loud enough?
- iPhone and iPad: sound after the first tap, after a call, after ten minutes in another app, and with the silent switch on. iOS also turns down other sound while the reading voice speaks, on top of the game's own step back.
- A child: does it hear the difference between asleep, blocked and freed with eyes closed?

## Sources

- Sound settings and the music bed in Forts: `Forts:docs/research/sound-settings.md`, `audio-music-glowup.md`, `pip-voice-read-aloud.md`.
- [WebKit 263627](https://bugs.webkit.org/show_bug.cgi?id=263627): sound not back after returning to the page, clock standing still. Open.
- [WebKit 273511](https://bugs.webkit.org/show_bug.cgi?id=273511): context stuck on "interrupted". Open.
- [WebKit 278598](https://bugs.webkit.org/show_bug.cgi?id=278598): speech turns down other sound on iOS. Open.
- [WebKit 237322](https://bugs.webkit.org/show_bug.cgi?id=237322): the silent switch and `navigator.audioSession`.
- [MDN, user activation](https://developer.mozilla.org/en-US/docs/Web/Security/User_activation): a finger's `pointerdown` does not count, its `pointerup` does.
