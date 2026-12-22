# Fix CS2: connections between screens

Status: done

Findings 4 and 13 of `docs/audit/code-structure.md`, and the drawings of finding 10.

## What changed

- **Screens are told, or ask `ui/base/`.** `dialog.js` exports `isDialogOpen()`, `calm.js` exports `isCalm()` and `deviceIsCalm()`. The sound question goes from the prompts to the start screen by `onSoundAsked` and `home.setQuestion(open)`; the `MutationObserver` is gone. The play screen asks `leftHanded()`. "For grown-ups" is `base.grownups`.
- **The import test** now also fails when a feature reads another's texts or classes, when a file other than `calm.js` or `app/preferences.js` touches the classes on the page, has its own reduced-motion query, or uses a `MutationObserver`.
- **The back button.** `ui/base/layer.js` has `openLayer()`, used for settings, the prompt cards and the sum. The two `setTimeout(…, 0)` calls are gone.
- **Drawings** are in `ui/base/icons.js`: `icon(name, screen)`. The classes (`home-icon`, `play-icon`, `prompt-icon`, `settings-icon`) are as before, so no style sheet changed. `ui/home/icons.js` and `ui/play/icons.js` are gone.
- **One line in `src/main.js`**, which no running package owned: it gives `createGame` `leftHanded`.

One thing may differ on a device: from the tired card or the crash question the sum now opens inside the tap, as it already did from the settings. On iOS the number keyboard may therefore appear at once. (No longer: since SET-P1 the sum has its own keys and no text field.)

## Done when

| Line | How it was checked |
| --- | --- |
| The table of finding 4 is empty, and the import test fails when a link comes back | `tests/tooling/imports.test.js`, with each of the old lines as a sample |
| No `MutationObserver`, no `setTimeout(…, 0)` for the back button | the same test; `tests/ui/base/layer.test.js` and `tests/app/menus.test.js` use the real back navigation with a late `popstate` |
| One icon file | every drawing compared with the old one before the old files were removed |
| Screenshots unchanged | 84 pictures before and after in headless Chromium (375x667, 1024x768, 667x375; Dutch and Arabic; left-handed): 82 the same to the pixel, 2 differ by a few pixels of Pip under the solved card |
| Nothing plays differently | `npm run verify` and `npm run e2e` green |

## For Pocket Forts

Nothing proven to carry over. Forts has the same kind of link in places (`src/ui/features/daily.js` and `goals.js` watch the page with a `MutationObserver` and find parts of `ui.js`'s cards by their classes), but no fault from it was seen. Its drawings and its back-button helper are already in one place each (not compared in detail).

## Not checked

- Safari and a real device, among them the keyboard at the sum.
- The crash question in a browser: a build without a DSN never shows it. The unit tests cover it.
