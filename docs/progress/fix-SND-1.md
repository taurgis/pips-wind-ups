# Fix SND-1: balance and staying alive

Status: done

Findings 1, 6 and 9 of [the sound audit](../audit/sound.md). Code in `6b878a3`, `208bf70` and `64f7593`.

## What changed

- **Sliders.** Cube curve and Forts' positions, 100, 100 and 80, with this game's own bus levels. The save keeps them as `mix`; the old `volumes` is not read. Progress and every other choice load as before.
- **For the volume page (SET-P2).** Read `save.mix`, write it whole with `change({ mix })`, start values in `DEFAULT_VOLUMES` (`src/shared/settings.js`), each 0 to 1. Described in `docs/architecture.md`. A test for the page's sample sound: `audio.sfx('button')`.
- **Effects and Pip** are levelled one by one (`TRIM` in `src/audio/effects.js`); Pip is 6 louder. The peak ranges in `tests/audio/effects.test.js` follow, none wider than before.
- **A sleeping context** gets no effects. Pip's last line waits at most 1 s; muting, hiding and reading aloud drop it.
- **A clock that stands still** while the context says it runs gets one suspend and resume, then at most one every 5 s.
- **Music at 0** is not composed.
- **The meter:** `node tools/sound-levels.mjs` renders the game's own mix in Chromium and ends with status 1 when a target is missed. It is not part of `verify`. The music engine's entry points are unchanged.

## Done when

| Line | How it was checked |
| --- | --- |
| The bed of all six themes is between -21 and -25 | The meter, 24 s over 4 seeds each, table below |
| Each effect is within 1.5 of its target | The meter, playroom, 4 seeds; all are within 0.5 |
| A save with the old `volumes` loads with the new levels and keeps its levels solved | `tests/platform/store.test.js`, with a save written by `c0b4dba` |
| No effect is planned while the context sleeps | `tests/audio/staying-alive.test.js` |
| Pip's waiting line plays once or expires | the same |
| A clock that stands still gives one suspend and resume | the same |

`npm run verify` and `npm run e2e` are green. In the built game in headless Chromium the context ran for 9 s through the sound question and level 1 without a single suspend or resume.

| LUFS | Before | After | Target |
| --- | --- | --- | --- |
| Music bed, six themes | -25.3 to -27.5 | -22.3 to -24.5 | -21 to -25 |
| `solved` | -15.6 | -17.6 | -17.5 |
| `chest`, first note | -15.5 | -18.5 | -18.5 |
| `bump` | -18.5 | -19.2 | -19 |
| `stuck`, `doze`, `undo`, `wake` | -14.2 to -17.7 | -19.9 to -20.0 | -20 |
| `button` | -17.6 | -22.0 | -22 |
| `cap` | -21.5 | -23.1 | -23 |
| `wind` | -27.2 | -24.3 | -24 |
| `drive` | -24.0 | -27.0 | -27 |
| Pip, a line | -30.6 | -27.3 | -27 |
| Pip, dead end | -22.5 | -19.3 | -19 |

The figures differ a little from the audit's "before", which used one seed for effects.

## Not checked

- Nobody has listened. Whether the balance is right needs an ear, on a phone too.
- iPhone and iPad, Safari, and a context that is really stuck: tested with a stand-in only.
- The meter renders music and effects without the dip of the music under an effect.

## For later threads

- **SND-2:** `bump` is still at -36 on the small speaker (finding 5), and the chest notes still jump in loudness between steps (finding 2). The meter measures only the first note and only the playroom; extend it there. `TRIM` is one factor per sound, so a new recipe needs its factor set again.
- **SND-3:** straight after `setMuted(false)` the context is still waking, so a `wake` played at once is dropped. Pip's line is kept for that moment, an effect is not: keep that one effect the same way.

## Would also suit Pocket Forts

Read at `main` 2243859, not tried there.

- A clock that stands still while the context says it runs: no check seen in `src/audio/AudioManager.js`.
- Pip's line is dropped while the context wakes (`pipSay`); holding it for a second keeps the first line.
- The music is composed while its slider is at 0.
- The meter `tools/sound-levels.mjs`, adapted to `AudioManager`.
