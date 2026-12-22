# Fix CS1: safety net

Status: done

Findings 1, 2, 3 and 5 of `docs/audit/code-structure.md`.

## What changed

- **The sum** keeps its wrong answers and its wait between dialogs (`ui/base/gate.js`, now on the tested functions of `parental-gate.js`). A reload still ends both. Keys, other digits and the easy question are untouched; they belong to the settings fix (done since, see `fix-SET-P1.md`).
- **A failing animation or sound** no longer blocks the level. `app/game.js` catches it, puts the toys where the rules say and throws the error again on its own, so crash reports still see it. `render/scene/timeline.js` drops a step that throws and rejects its promise.
- **`app/`** has unit tests in `tests/app/`. `createGame` takes an optional `createUi`.
- **Buttons** in `ui/home`, `ui/play` and `ui/prompts` have a `data-key`, and the browser tests select on it. A design fix may move them, but must keep the names: `play`, `rooms`, `shelf`, `sound`, `settings`, `update`, `back`, `level-N`, `room-N`, `home`, `undo`, `restart`, `bubble`, `next`, `again`, `read-aloud`, `sound-yes`, `sound-no`, `grownups`, `crash-yes`, `crash-no`. A name can be on two screens (`sound`, `grownups`, `shelf`, `home`), so a test names the screen too: `.home [data-key="sound"]`.
- **The solver's speed check** (`tests/core/solver.test.js`) failed now and then on a busy machine (104 to 111 ms against 100 ms), without a code change. It now counts the solver's moves: every position once. It fails when the solver stops remembering them (tried on a copy). The time limit is now 1 s, only to notice a move that became many times slower, so the plan's "under 100 ms" is no longer checked. The solver itself did not change.

## Done when

| Line | How it was checked |
| --- | --- |
| Three wrong answers spread over three dialogs give the wait | `tests/ui/base/gate.test.js` |
| A rejected `play` and a throwing sound leave the next tap working | `tests/app/game.test.js`; `tests/render/scene/timeline.test.js` does it with the real board |
| Each `app/` file of finding 3 has its tests | `tests/app/`: `game`, `loop`, `play-time`, `state` (with `preferences`), `recovery`, `menus` |
| No browser test uses `nth-child`, `first-of-type` or `.btn--primary` | searched `tests/e2e/` |
| `npm run e2e` is green | run locally in headless Chromium |

`npm run verify` is green.

## For Pocket Forts

Nothing from finding 1: Forts already keeps the count. Whether a failing animation or sound can block its board was not checked.

## Not checked

- Safari and a real device.
- A toy that fails while it hops into the chest or wakes can also reach the page's `unhandledrejection` once, because `render/scene/acts.js` listens to those promises later. The level goes on. `acts.js` is not a file of this package.
- No screen looks different, so there are no screenshots.
