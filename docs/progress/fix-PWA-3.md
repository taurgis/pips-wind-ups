# Fix PWA-3: installing

Status: done

Findings 1 and 2 of `docs/audit/pwa.md`. Code in `2a9530f`, contracts in `575a278`.

## What changed

The **game** part of the grown-ups corner, behind the sum, has "App on this device" (where Pocket Forts has it):

| What the device can do | What it shows |
| --- | --- |
| The browser offers to install (Chrome, Edge, Android) | An Install button, which opens the browser's own question |
| iPhone or iPad, any browser | An Install button that opens the two steps, with the backup and the first start with internet. Below it the Safari one-week warning |
| Another browser | One line: if the browser can install the game, it is in its menu |
| Opened as an app | No install steps |

Below it: "Ready to play offline", once the service worker is active.

- The browser's offer is caught in `boot()` (`src/platform/install.js`), so Chrome never shows its own bar to the child.
- The words are Pocket Forts', in 16 languages, with this game's name. The line for other browsers is new.
- The install sentence left the About part.
- Nothing on the start screen, and no change to how updates work.

Two choices beside the audit: the iPhone steps open from a button, as in Forts, instead of standing in the corner itself; and every iOS browser gets them, not only Safari (they say "in Safari", which is where a parent can follow them).

## Done when

| Line | How it was checked |
| --- | --- |
| `beforeinstallprompt` is always prevented, listened for in `boot()` | `tests/platform/install.test.js` and `tests/e2e/install.e2e.mjs` |
| Android, iOS, other and installed each show the right section at 375x667 in all 16 languages | A script in headless Chromium over the four cases and the steps, 16 languages, at 320x568, 375x667, 667x375 and 1024x768 (320 screens): nothing sideways or outside the card, no button under 44 px. Some looked at by eye |
| The iOS steps mention `⋯`, "Open as Web App", the backup and the first start online | `tests/ui/settings/settings.test.js` and the browser test. Forts' words describe the switch ("a switch to open it as a web app") and do not quote Apple's label |
| The sum still comes first | `tests/ui/settings/gate.test.js`; the button and the steps are only in the corner |
| `npm run verify` and `npm run e2e` | green; the browser test was run here in its four parts, before the last rebase (which brought GA's renderer changes); GitHub runs it again on the pushed commit |

## Only a real device can prove

- **iPhone or iPad:** whether Share and "Add to Home Screen" are where the steps say, on the current iOS and in each language (the names of Apple's buttons come from Forts and were not checked on a device).
- That the installed app starts empty, and that copy, install, open once online and restore brings the progress back.
- That an iPad is recognised as one, and the installed app as installed.
- **Android:** that Chrome's offer arrives, that the button installs, and that no bar shows before it.

## Not checked

- Safari and iOS 15 at all.
- The texts by native readers.
- The offline line on a device that has thrown the stored files away.

## Would also suit Pocket Forts

Read from its code, not run.

- The steps in every iOS browser: `isIOSSafari` in `src/platform/pwa-core.js` hides the button in the others.
- A line for browsers that make no offer: today its corner shows nothing there.
- "Ready to play offline" in the grown-ups corner as well: today it is only a toast, which the child sees.

## Changes needed in files of others

None. Outside the files of the package: one drawing in `src/ui/base/icons.js` (Forts' install arrow).
