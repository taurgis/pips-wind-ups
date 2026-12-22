# Fix: PWA-2 (start and swipe) and P5 (no crash code without a DSN)

Status: done

Findings 5 and 8 of `docs/audit/pwa.md` (`60eb177`) and finding 7 of `docs/audit/performance.md` (`ed7cd0c`).

## What changed

- A game script that cannot be fetched now replaces the spinner with "Could not load", one line about the internet and a Reload button, in 16 languages (`public/unsupported.js`).
- `html, body` have `overscroll-behavior: none` (`src/ui/base/base.css`).
- A build without `VITE_SENTRY_DSN` has no `crash-sdk` file. The offline files went from 986 to 898 KiB.

## Done when

| Line | How it was checked |
| --- | --- |
| PWA-2: with a blocked script the reload message shows in Dutch and Arabic | Production build in headless Chromium, the Three.js file answering 404: Dutch and Arabic (right to left) at 375x667; the main bundle answering 404: Dutch at 1024x768. Reload then started the game each time. `tests/tooling/unsupported.test.js` covers all 16 languages |
| PWA-2: the computed `overscroll-behavior` is `none` | Read from `html` and `body` in the same browser |
| P5: no `crash-sdk` file without a DSN, one with a made-up DSN | `tests/platform/crash-reports-build.test.js` (fails on the old code), and both full builds by hand |
| P5: the existing crash tests are unchanged | They are, and pass |

`npm run verify` and `npm run e2e` (8 tests) were green on `ed7cd0c`.

## Not checked

- A real Android phone: whether swiping down reloaded before, and no longer does.
- Safari and iOS 15. Safari ignores `overscroll-behavior` before 16.
- A style sheet that fails on its own: the game then starts without its looks. Neither finding covers it.

## Changes needed in files of others

- `tests/e2e/` was in use by another thread, so the blocked script has no browser test. One that answers 404 for `assets/three-*.js` and waits for `#reload` would guard it.

## Would also suit Pocket Forts

- The load message with Reload: the PWA audit saw the same endless spinner there. Its `public/unsupported.js` is the same kind of file, so it carries over almost as it is.
- Leaving out the crash code without a DSN: the same one condition. It only changes builds that have no DSN.
- Not the swipe fix: Forts already sets `overscroll-behavior: none`.
