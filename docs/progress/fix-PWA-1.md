# Fix PWA-1: safe updates and saves

Status: done

Findings 3, 4, 9 and 11 of `docs/audit/pwa.md`. Code in `435d812`.

## What changed

- **An open dialog holds an update back** (finding 3). `main.js` passes `canApply` as "no level and no dialog open", with `isDialogOpen()` from `ui/base/`. That covers the settings, the grown-ups' corner, the sum, the tired card and the crash question. The small sound question is not a dialog and does not.
- **Never a reload in plain sight** (finding 9). A reload that comes due once the app is visible again is held back: the Update button shows, and the next time the app is hidden on the start screen it reloads. A tap on Update reloads within 2.5 s, as before.
- **Two tabs** (finding 4). `store.js` listens for the other tab's write (`watchStore`); `app/state.js` also looks before each write, for the case that it did not hear. The other save is taken over whole. Only what this tab has not stored yet goes on top (`app/merge-saves.js`): levels solved here are added, play time, extra time and level counts add up. The start screen is drawn again.
- **A browser test** (finding 11): `tests/e2e/pwa.e2e.mjs` serves the build, then a copy with a changed `index.html` and `sw.js`.

The audit proposed to take the other save over without merging. It is that in the normal case; the merge only matters for play time not yet stored (at most 10 seconds), a write that failed, or a write this tab had not heard of yet.

## Done when

| Line | How it was checked |
| --- | --- |
| The browser test covers finding 11 and fails on the old code for finding 3 | It checks: the button, no reload with a half-filled restore field or in a level, one reload on Update, progress kept, another game's cache and key kept. With the old `src/` it fails at "no reload over the grown-ups' corner"; its two-tab test fails there too |
| No automatic reload while visible | `tests/platform/pwa.test.js` |
| A tap still reloads within 2.5 s | same file, also after a held-back reload |
| A second tab's levels survive a change here | `tests/app/state.test.js`, also with levels 1 to 200 and without the browser's message |
| Starting again in one tab is not undone by the other | same file; an import with fewer levels too |
| The `VERSION` rule | `docs/architecture.md` |

The play limit, which the audit asked to check after this change: counters from two tabs add up (unit test), and the browser test with a used-up day passes.

`npm run verify` is green. `npm run e2e`: all 14 tests passed before the last rebases (the 40 levels in one run that the time limit of this machine cut off after them, the other 13 in a second run). After rebasing on P1 the 12 tests other than the two long level runs passed again; CI plays all levels on the pushed commit.

## Not checked

- Safari, iOS and a real device: whether iOS holds the timer back as expected, and two windows of the game on an iPad.
- The installed app beside a browser tab on Android or desktop.

## Left as it is

- After another tab's save comes in, an open rooms or shelf screen is redrawn only when the child leaves it (`ui/home/` was not this package's). The start screen is redrawn at once.
- A save of a newer `VERSION` is still written over. There is one version today; the rule in `docs/architecture.md` is what guards it.

## For Pocket Forts

Nothing to carry over for findings 3, 4 and 9: Forts holds an update back while a dialog is open, never reloads a visible app on its own, and takes over another tab's save (`watchStore`), since its pull request 94. What would suit it is the browser test: it has none for updates, and `tests/e2e/pwa.e2e.mjs` shows how to serve a second version. This was read from its code, not run.
