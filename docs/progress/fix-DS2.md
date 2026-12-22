# Fix DS2: no tap wasted, nothing lost

Status: done

Findings 1 and 3 of `docs/audit/design.md`, commit `5baead7` (contracts in `9ba287e`).

## What changed

- **Quick taps wait.** While the board plays, up to three toys wait their turn, each once. The tiles of a waiting toy light up at once, longer the further down the line (`board.nod(i, place)`, 1.4 s per place). A fourth tap is not taken and shows nothing. A toy that the running play takes away is not queued. Undo, Start over, Home and a new level empty the line.
- **Start over can be taken back.** `app/game.js` keeps the old session until a toy drives. Step back brings it back, and after that steps back as before. A second Start over keeps what the first one took.
- **Home can be taken back.** The last unsolved level that was left goes on where it was, in memory only. Opening another level and leaving it without a move does not replace it.
- A position that comes back is never a dead end (it goes back to the last solvable one), so Pip counts no new one. A solved level starts fresh.
- **In a level that comes back** Pip does not repeat the introduction, and the lesson's hand moves past the toys that have gone. `app/game.js` does this through the play screen's `tapped`, so `ui/play/` is unchanged.
- **Also:** Home during the last drive used to lose the solve. It now counts.

`src/core/session.js` is unchanged; Start over no longer calls its `restart`.

## Done when

| Line | How it was checked |
| --- | --- |
| Three free toys tapped 120 ms apart in level 1 reach 3/4 | `tests/e2e/play.e2e.mjs`, with real touches; `tests/app/game.test.js` |
| Start over, then Step back restores the position | both tests |
| Home, then Play does too | both tests |
| From a dead end both give a solvable position | `tests/app/game.test.js`, level 7 |
| A solved level starts fresh | `tests/app/game.test.js` |

Screenshots at 375x667 and 1024x768 of levels 1 and 12, and level 12 with reduced motion: the lit tiles of waiting toys show under them.

`npm run verify` and `npm run e2e` are green (the browser test run here in the four parts that CI uses).

## For later threads

- **F2a:** `game.tap(i)` is still the one way in, so calling it when the finger lifts keeps the waiting line working. `tests/e2e/` taps with `touchscreen.tap`, which lifts at once.
- **The waiting light** is a yellow tile light, the same as the tiles a sleeper shows. Whether a child reads it as "I heard you" is a question for the child test. It lasts a set time, so it can fade before a long chain ends; `highlights.js` has no way to take one light away.
- **Outside this package:** a reset or an import of progress does not drop the level kept after Home (it lives until the app closes). `createGame` would need a `forget()` that `app/menus.js` or `main.js` calls.

## For Pocket Forts

Nothing to copy. By the audit, Forts already guards both buttons (Start over is held down, Home pauses), and it is played in real time, so there is no animation for taps to wait behind (the last part not checked in its code).

## Not checked

- Any real device, and Safari.
- A child: the light, and whether taking back without a question is found.
