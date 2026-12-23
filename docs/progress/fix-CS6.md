# Fix CS6: checks that catch this next time

Status: done

Findings 6 and 12 of `docs/audit/code-structure.md`, and the lint and test-helper points of 15. Code in `9d4f9b7` and `eb7f73e`. Nothing looks or plays differently.

## What `npm run verify` holds now

| Check | What it stops |
| --- | --- |
| `typecheck` (new) | `src/` no longer matching `src/contracts.js` and its own comments. TypeScript reads the JSDoc, not strict; no file became TypeScript |
| `deadcode` | An export, class member or file that nothing uses, or that only a test uses without saying so (`@internal`). All findings are errors now; they were warnings |
| `tests/tooling/internal.test.js` (new) | An `@internal` on an export that no test or tool uses |
| `lint` | A function with a complexity above 25 (was a warning above 40). One function in `audio/music/lines.js` is excused in a comment |

The pre-commit hook runs the type check too.

## The findings against the code of today

- **6.** The audit saw 89 type errors; there were 229. All are gone. Some comments were plainly wrong: `createPrompts` named a `root` it does not take, `prepare.js` documented one of three parameters, `watch` in `crash-reports.js` none, and several `ReturnType<import(…)>` did not resolve. `Board` now has `mark` and `marked`, `Room` has `anchors`, and the settings' `getSave` returns a `Save`.
- **12.** Gone: `PlayUi.pipSays` and `hand`, `onLocale` with its listeners, the second export of `LOCALES`, `bounds` in the anchors, the unused `_root` of `createSettings`, the outdated comment in `ui/play`. `device-class.js` had gone before (GA). The `--production` run found 58 exports more: 53 are for tests and say so, the rest are no longer exported.
- **15.** `workload()` is one helper (`tests/helpers/workload.mjs`). Three checks that Dutch and English have the same keys are gone, because `tests/i18n/messages.test.js` holds all 16 languages to it.

## Tests that went or changed

- Removed with what they tested: the listener test of `onLocale`, and its name in `tests/tooling/modules.test.js`.
- Removed as copies: "the same keys" in `tests/ui/play/messages.test.js` and `tests/ui/settings/store.test.js`, and one line of `tests/ui/home/progress.test.js` (its room names are still checked).
- `tests/render/rooms/geometry.json` lost the `bounds` entries; every other number is the same.

## Done when

| Line | How it was checked |
| --- | --- |
| `typecheck` gives no errors and is part of `verify` | `npm run verify` (1097 tests). Taking `mark` out of the `Board` contract made `typecheck` fail |
| `fallow` runs with `--production` and has no warnings | The same run. An unused export added by hand made `deadcode` fail |
| Bundle sizes are not larger | Built before and after: the main script went from 610,822 to 610,651 bytes, everything else is the same size |

Also checked:

- With only the type comments changed, the built script was byte for byte the old one. After the removals, the unminified builds differ only in the removed code, two constants no longer inlined and one renamed constant (`SHELF_TURN`).
- `npm run e2e` in four parts, all green.

## Not checked

- Safari and a real device.
- The new checks on GitHub's runner before the push.

## Needed in files of others

- **CS7:** `docs/architecture.md` got a "Checks" paragraph in section 4; `docs/how-to.md`, when written, should name `npm run typecheck` and `@internal`.

## For Pip's Fireflies, Pip's Starfish and Pip's Pocket Forts

- **The type check:** `jsconfig.json`, `src/types.d.ts`, `typescript` and `@types/three` as development dependencies. A game that starts with it has little to clear; this one had 229 errors.
- **Dead code:** run fallow with `--production` as well, with the rules as errors, and take `tests/tooling/internal.test.js` along.
- **A cheap proof that a comment-only change changes nothing:** build before and after and compare the files.
