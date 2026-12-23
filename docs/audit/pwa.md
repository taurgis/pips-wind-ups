# Audit: PWA support

Checked on 2026-12-22: Wind-Ups `develop` at `82073a9`, Pocket Forts `main` at `f685ff0`. No game code was changed.

**Verdict.** The base is sound. The game works offline after one visit, an update never interrupts a level, and the two games do not touch each other's caches, workers or saves. What is missing is everything around installing: nobody is told how, a parent on an iPhone or iPad can lose the child's progress by doing it, and the icon does not look like a Pip game. Two smaller faults can lose work: an update can close the restore screen, and a second open tab can overwrite newer progress.

## How it was tested

Production builds of both games, served from one origin under `/pips-wind-ups/` and `/pips-pocket-forts/` with GitHub Pages' ten-minute cache header, in headless Chromium. "Hidden" was simulated by overriding `document.visibilityState`. Two Wind-Ups builds with different hashes stood in for an update.

| Marking | Meaning |
| --- | --- |
| Tested | Seen in that browser |
| Code | Follows from reading the code |
| Docs | From platform documentation, linked at the end |
| Device | Only a real device can prove it |

### What is right and should stay

| Check | Result |
| --- | --- |
| Offline after one visit | Tested. Worker active in under a second on a local server; then network off, a level opens on the same page and after a reload |
| Update on the start screen | Tested. An Update button appears; a double tap reloads once, in about 1.3 s; progress is kept |
| Update during a level | Tested. No reload, also not while hidden. The button is there after the level, and hiding the app on the start screen applies it |
| Shared origin: caches | Tested. Names end in each game's own scope. Forts kept its 43 entries through a Wind-Ups update and still opened offline |
| Shared origin: workers and ids | Tested. Two registrations with separate scopes. Computed app ids: `/pips-wind-ups/` for Wind-Ups, the bare origin `/` for Forts |
| Shared origin: storage | Tested. `pip-wind-ups.v1*` against `pip-pocket-forts.v2*`. Nothing calls `clear()` |
| Installable in Chromium | Tested. No manifest errors. The only installability error was the test's private window |
| Safe areas | Tested at 402x874 and 874x402 with iPhone-like insets: start, play and settings stay clear of notch and home bar |
| Orientation and window | `any` and `standalone`, the same as Forts. Keep both: iOS ignores the manifest's `orientation` (Docs), and full screen would hide the clock and battery |

## Findings, most valuable to the player first

### 1. Installing on iPhone or iPad starts the child from zero, and nobody says so
**Fixed** in `2a9530f` (PWA-3): the steps on an iPhone or iPad say the progress does not come along, and name the backup and the first start with internet. Still to try on a real iPhone or iPad.

**Evidence.** Docs: a home-screen app gets its own storage. Since iOS 17.2 cookies are copied, "no other kind of local storage". The save is in `localStorage` (`src/platform/store.js:13`). The grown-ups corner advises installing to protect progress (`src/ui/settings/grownups.js:102`, `settings.install`), without saying the progress stays behind. The offline files do not come along either (inferred from the same source), so the first start from the home screen needs internet.
**Fix.** Say it in the install steps: install first, then play. Already played? Copy the backup, install, open the app once with internet, restore. The backup and restore screens exist.
**Files.** With finding 2. **Size** S. **Risk** low. **Device:** the whole route on an iPhone or iPad.

### 2. There is no way to install from the game, and Chrome may ask the child instead
**Fixed** in `2a9530f` (PWA-3), as proposed, with two choices: as in Forts the iPhone steps open from an Install button, and every iOS browser gets them, not only Safari. The one-week warning about Safari now shows only on iOS. Still to try on a real Android phone.

**Evidence.** Tested: nothing handles `beforeinstallprompt`; Forts prevents it and shows its own button. Without `preventDefault()` Chrome on Android may show its own install bar (Docs), here to a child. Wind-Ups has one sentence, shown on every device including desktops, that names Safari and gives no steps. Forts has a button and a two-step guide (`src/platform/pwa-core.js:189-226`, `src/ui/ui.js:654`, `1014`, `1176`). A3 left this out because no screen took it (`docs/progress/A3.md`).
**Fix.** A section "App on this device" in the grown-ups corner, behind the sum:
- a prompt was caught: an Install button;
- iPhone or iPad: steps. Since iOS 26 Share can sit behind the `⋯` button, and "Open as Web App" must stay on;
- anything else: one line, "use your browser's menu";
- already installed: no install steps.

Below it, one status line: "Ready to play without internet", from `onOfflineReady` or an active worker. Forts shows this as a toast to the child; an adult needs it more. Leave the start screen alone: Forts also hides its button there on phones.
**Files.** New `src/platform/install.js`; `src/main.js`, `src/app/menus.js`, `src/contracts.js`, `src/ui/settings/{grownups,pages,index}.js`, all four `messages*.js` there (16 languages), tests. **Size** M. **Risk** low; most of the work is text. **Device:** the real prompt on Android and the iOS steps.

### 3. An update can close the restore screen while a parent is fetching the backup
**Fixed** in `435d812` (PWA-1): no update is applied while any dialog is open (`isDialogOpen()`), so `menus.js` needed nothing for it.

**Evidence.** Tested: grown-ups corner, Restore, half the text pasted, a new version waiting, app hidden. The page reloaded and the dialog and text were gone. Switching apps is exactly what a parent does here. `canApply` only knows about levels (`src/main.js:130`).
**Fix.** `canApply` is also false while the settings are open. `createMenus` knows; let it expose that.
**Files.** `src/main.js`, `src/app/menus.js`, a browser test. **Size** S. **Risk** low.

### 4. A second tab can overwrite newer progress
**Fixed** in `435d812` (PWA-1). The other tab's save is taken over; only what this tab has not stored yet is merged on top, and it also looks before each write (`src/app/merge-saves.js`).

**Evidence.** Tested: tab B was open with levels 1-3 solved, the stored save then had 1-6, and tapping Sound in B wrote 1-3 back. `src/app/state.js` reads the save once and always writes its own copy. On Android and desktop the installed app and a browser tab share storage (inferred from the platform model). One tab is the normal case on a child's tablet, so this is rare, but it cannot be undone: the backup is replaced at the next write.
**Fix.** Listen for the window's `storage` event on our key and take over the other tab's save. Taking it over whole, not merging levels, keeps "start again" working. The listener belongs in `store.js`, the only file that may know the key.
**Since `c76702d` (CS4):** `playToday` is no longer changed in place, and only `app/state.js` stores the save. Play time that is kept and not yet stored (at most 10 seconds) is in `state.save` only: decide what a save taken over from another tab does with it.

**Files.** `src/platform/store.js`, `src/app/state.js`, tests. **Size** S. **Risk** medium: `playToday` is changed in place, so check the play limit afterwards.

### 5. A failed first download leaves a spinner forever
**Fixed** in `60eb177` (PWA-2).

**Evidence.** Tested: with the Three.js file answering 404, the loading circle was still turning after five seconds, with no text or button. It can happen on a weak connection, or when a cached page asks for files that a deploy just removed. After the first complete visit the worker prevents it. Forts does the same.
**Fix.** In `public/unsupported.js`, catch a failed module script (`error` listener in the capture phase, `SCRIPT` targets only) and show "Could not load. Check the internet" with a Reload button. That file already holds text in 16 languages and is plain ES5; keep it so.
**Files.** `public/unsupported.js`, `tests/tooling/unsupported.test.js`, a browser test. **Size** S. **Risk** low.

### 6. The icon does not look like a Pip game
**Fixed** in `f033dcc` (PWA-4, icon part): the rule below, with Pip's scarf added. `npm run images` redraws every icon from `tools/brand/art.mjs`. The text below is the state at 82073a9.

**Evidence.** `public/icons/` holds a brass key on mint: no Pip, few details. Forts shows Pip's face in front of his fort. Next to each other nothing says they belong together, and a seven-year-old finds a game by its picture.
**Fix.** One rule for the series: **Pip's face from the front, plus the one object of that game, thick outline, one flat background colour per game.** For Wind-Ups that is Pip with the key above his head on mint, which also matches the key on Pip's back in the game. A starting drawing is in the appendix.
**Files.** `public/icons/*`, `public/favicon.svg`, new sources and a small generator in `tools/`. **Size** S. **Risk** low: installed copies may keep the old icon for a while, on iOS probably until the app is added again (inferred).

### 7. A white flash when the iOS app starts
**Fixed** in `f033dcc` (PWA-4, launch images): 24 screens, upright and on their side, iPhone Duo included. Each image is a picture of the loading screen. Still to try on a real iPhone or iPad. The text below is the state at 82073a9.

**Evidence.** `index.html` has no `apple-touch-startup-image`; Forts has sixteen. Docs: iOS does not make a launch screen from the manifest, and without an image it is white. The game's own loading screen is cream.
**Fix.** Generate launch images in `#f6e2bd` with the new icon, upright and on its side, because children often hold an iPad sideways. Take Forts' sizes and add newer devices from Apple's current list. Keep them out of the precache, as Forts does (`vite.config.js`, `globIgnores`).
**Files.** `index.html`, `vite.config.js`, `public/splash/`, the generator. **Size** S-M. **Risk** low. **Device:** whether the image fits, and a remaining white frame that WebKit has an open bug about.

### 8. Swiping down can reload the game
**Fixed** in `60eb177` (PWA-2). Still to try on a real Android phone.

**Evidence.** Tested: `overscroll-behavior` is `auto` on `html` and `body`; Forts sets `none` (`src/styles.css:35`). In Chrome on Android, pull-to-refresh is then not switched off. The board is safe (`touch-action: none`), but the buttons and the start screen are not. A reload in a level loses the position.
**Fix.** `overscroll-behavior: none` on `html, body`. **Files.** `src/ui/base/base.css:2`. **Size** S. **Risk** none known. **Device:** whether it happens today, since the page itself does not scroll.

### 9. After hiding the app, an update may reload in plain sight
**Fixed** in `435d812` (PWA-1). Still to try on a real iPhone or iPad.

**Evidence.** Tested on `pwa-core.js` with stand-ins: the update starts while hidden, the timer fires after the app is visible again, and it reloads. `reload()` checks for a level but not for visibility (`src/platform/pwa-core.js:63-69`). iOS freezes hidden pages, so it is likely there (Device). It breaks our own rule "never under a child's eyes", though only on the start screen.
**Fix.** Unless someone tapped Update, reload only while hidden and allowed; otherwise wait for the next quiet moment and show the Update button. **Files.** `src/platform/pwa-core.js`, `tests/platform/pwa.test.js`. **Size** S. **Risk** medium: do not break the 2.5 s fallback after a tap.

### 10. The install window has no pictures
**Fixed** in `17d5b12` (PWA-4, pictures): four pictures made by `npm run images`, and `launch_handler`. Not tried in a real install window. The text below is the state at 82073a9.

**Evidence.** The manifest has no `screenshots`; Forts has three. Chrome then shows its plain window (Docs). It helps the parent, not the child.
**Fix.** Two upright and two wide pictures, with `form_factor`, longest side at most 2.3 times the shortest, outside the precache. Add `launch_handler: focus-existing` as in Forts, so that a second start does not open a second window. Skip Forts' shortcuts: they are English only, and one tap on Play does the same.
**Files.** `vite.config.js`, `public/screenshots/`, `tests/tooling/manifest.test.js`. **Size** S. **Risk** none. Make the pictures last, after the design and graphics fixes.

### 11. Nothing guards the update path
**Fixed** in `435d812` (PWA-1): `tests/e2e/pwa.e2e.mjs`.

**Evidence.** `tests/e2e/play.e2e.mjs` covers offline. Updates are tested with stand-ins only; A3 checked them by hand once.
**Fix.** `tests/e2e/pwa.e2e.mjs`: serve `dist`, then a copy with a changed `index.html` and its changed revision in `sw.js`. Check the button, no reload in a level, no reload with settings open, and that a foreign cache and storage key survive. **Size** S-M. **Risk** low; it adds some seconds to CI.

### Not proposed now
- **Position in a level is not kept** (Code: the save has no position and `boot()` always opens the start screen). If iOS drops the hidden app, the child restarts the level. How often that happens is a Device question. Decide after the test on a real iPad; storing the level and its taps would be size M.
- **A newer save format.** `parse()` refuses any other `VERSION`, and older code then writes over it (Tested with a made-up version 2 and no backup: progress gone). There is only one version today. Whoever raises `VERSION` must handle this; the rule goes in `docs/architecture.md`.

## One family: what is shared and what is not

| Same in every Pip game | Wind-Ups' own |
| --- | --- |
| Name "Pip's X", short name "X", on Android and iOS | Mint and brass icon, cream launch screen and theme colour |
| Icon rule from finding 6 | The key as its object |
| Install only through the grown-ups; the same words and steps | No shortcuts |
| A new version waits, never interrupts play, and offers one Update button outside a level | A small button under Rooms and Shelf (since ST-S1), where Forts has a banner |
| `standalone`, `any`, sound off at first | |
| Own `id: '/<repo>/'`, relative scope, storage key `pip-<game>.v1` | |

The Dutch button says "Bijwerken" here and "Vernieuwen" in Forts. "Bijwerken" is the better word; no change here.

## For Pocket Forts (not planned, only noted)

- `id: './'` gives it the bare origin as app id. Do **not** change it now: installed copies would probably count as another app. No later game may use `./`.
- Findings 3 (by its code: `canApplyUpdate` ignores the settings), 5 (tested) and 9 (same code) apply there too. Finding 4 probably does: nothing listens for `storage` (not tested).
- The iOS guide predates iOS 26, does not warn about lost progress, and shows only in Safari, although other iOS browsers may offer it since 16.4.
- Launch images stop at the 430x932 iPhone and are upright only.

## Fix packages

Each ends with `npm run verify` and `npm run e2e` green, a push to `develop` and a report.

| Package | Findings | Files | Size | Order |
| --- | --- | --- | --- | --- |
| **PWA-1 Safe updates and saves** | 3, 4, 9, 11 | `src/platform/{pwa-core,store}.js`, `src/app/{state,menus}.js`, `src/main.js`, `tests/platform/`, new `tests/e2e/pwa.e2e.mjs`, `docs/architecture.md` | M | After CS4 of the code structure audit, which rewrites `state.js` and `menus.js`. If CS4 is dropped: first |
| **PWA-2 Start and swipe** | 5, 8 | `public/unsupported.js`, `src/ui/base/base.css`, `tests/tooling/unsupported.test.js` | S | Any time |
| **PWA-3 Installing** | 1, 2 | `src/platform/install.js` (new), `src/platform/pwa*.js`, `src/main.js`, `src/app/menus.js`, `src/contracts.js`, `src/ui/settings/`, tests | M | After PWA-1 and the settings fixes (CS2 is then already in) |
| **PWA-4 Icon and launch screen** (6 and 7 done in `f033dcc`, 10 in `17d5b12`) | 6, 7, 10 | `public/icons/`, `public/favicon.svg`, `public/splash/`, `public/screenshots/`, `index.html`, `vite.config.js`, `tools/`, `tests/tooling/manifest.test.js` | M | Icon and launch images any time; screenshots last of all |

**Done when**
- **PWA-1.** The new browser test covers finding 11 and fails on today's code for finding 3. A unit test shows no automatic reload while visible, one that a tap still reloads within 2.5 s, and one that a second tab's levels survive a change here. Starting again in one tab is not undone by the other. `docs/architecture.md` has the `VERSION` rule.
- **PWA-2.** With a blocked script the reload message shows in Dutch and Arabic. The computed `overscroll-behavior` is `none`.
- **PWA-3.** `beforeinstallprompt` is always prevented, and its listener is set during `boot()`, not after the worker's import. Android, iOS, other and installed each show the right section at 375x667 in all 16 languages. The iOS steps mention `⋯`, "Open as Web App", the backup and the first start online. The sum still comes first.
- **PWA-4.** One command remakes every image; Playwright is already a dependency and can draw the SVG. The maskable icon keeps ears and key inside the middle 80%. Neither launch images nor screenshots are in `sw.js`.

### Overlap with the other audits

| File | Also likely wanted by |
| --- | --- |
| `src/ui/settings/*`, its `messages*.js` | Settings and parental controls (most overlap) |
| `src/main.js`, `src/app/*`, `src/contracts.js`, `src/platform/store.js` | Code structure (CS2, CS4) and performance (P1-P3) |
| Offline files | Performance finding 7 removes the crash code from a build without a DSN; nothing to do here |
| `src/ui/base/base.css`, `index.html` loading screen | Design |
| Icon and screenshots | Design and graphics: agree on Pip's face first |
| `src/ui/home/*` | Start screen. Nothing here needs it; if that audit wants an install button there, use PWA-3's module |

## To try on real devices

1. iPhone or iPad: play two levels in Safari, install, open from the home screen. Is the progress gone? Does the backup bring it back?
2. The installed app once with internet, then in flight mode.
3. Look for a white flash at a cold start, upright and sideways.
4. Leave a level for another app for ten minutes. Is the level still there?
5. Android: swipe down on the start screen and on the bottom buttons. Does the page reload?
6. Install both games on one device. Two icons, two apps, two saves?

## Sources

- [WebKit: Safari 17.2](https://webkit.org/?p=14787): cookies are copied at install, other storage is not
- [WebKit: Safari 26](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/): every site opens as a web app by default
- [MacRumors: adding a site in iOS 26](https://www.macrumors.com/how-to/save-safari-bookmark-web-app-iphone-home-screen/): Share behind the three dots. Written during the beta; check on a device
- [firt.dev: PWA on iOS](https://firt.dev/notes/pwa-ios/), updated October 2026: storage, launch images, `orientation`, no install prompt
- [WebKit: storage policy](https://webkit.org/?p=14403) and [the seven-day rule](https://webkit.org/?p=10218)
- [WebKit bug 311569](https://bugs.webkit.org/show_bug.cgi?id=311569): white frame at a cold start in dark mode
- [web.dev: launch screens](https://web.dev/learn/pwa/enhancements), [install prompt](https://web.dev/learn/pwa/installation-prompt), [install window pictures](https://web.dev/articles/web-apps/richer-install-ui)
- [Chrome: pull-to-refresh](https://developer.chrome.com/blog/overscroll-behavior) and [manifest id](https://developer.chrome.com/docs/capabilities/pwa-manifest-id)

iOS 27 is out; no source found describes a change to installing in it.

## Appendix: starting drawing for the icon

The ink of the game is `#173f45` since DS1 (`f27a056`); use it where the drawing below has `#1c2b4a`. The PNG icons in `public/icons/` were not redrawn.

Full-bleed, for `apple-touch-icon`. The face is Forts' own (`docs/reference/app-icon.svg`), in Wind-Ups' ink colour. Round the corners for the normal icon and shrink the drawing for the maskable one.

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#8fd0c2"/>
<g transform="translate(112 18) scale(.5625)" fill="#ffc53d" stroke="#1c2b4a" stroke-width="22" stroke-linejoin="round"><path d="M226 236h60v170h-60z"/><path d="M256 196c-24-92-176-132-176-26 0 92 108 90 176 62 68 28 176 30 176-62 0-106-152-66-176 26z"/><circle cx="148" cy="166" r="28" fill="#8fd0c2"/><circle cx="364" cy="166" r="28" fill="#8fd0c2"/><circle cx="256" cy="226" r="36"/></g>
<g transform="translate(46 132) scale(3.5)" stroke-linejoin="round"><path d="M28 42 25 12l24 17m43 13L95 12 71 29" fill="#e87b3c" stroke="#1c2b4a" stroke-width="4"/><path d="m30 25 3 14 10-8zm60 0-3 14-10-8z" fill="#1c2b4a"/><path d="M27 47c0-19 15-29 33-29s33 10 33 29v15c0 20-15 31-33 31S27 82 27 62z" fill="#f29a4a" stroke="#1c2b4a" stroke-width="4"/><path d="M30 60c8-2 15-8 19-17 4 8 9 12 14 12s10-4 14-12c4 9 11 15 17 17 0 18-11 29-29 29S30 78 30 60z" fill="#fff3d6"/><circle cx="45" cy="52" r="5" fill="#1c2b4a"/><circle cx="75" cy="52" r="5" fill="#1c2b4a"/><circle cx="46.800" cy="50.400" r="1.600" fill="#fff"/><circle cx="76.800" cy="50.400" r="1.600" fill="#fff"/><path d="m54 68 6-4 6 4-6 5z" fill="#1c2b4a"/><path d="M60 73v4m0 0c-4 5-9 4-11 1m11-1c4 5 9 4 11 1" fill="none" stroke="#1c2b4a" stroke-width="3.500" stroke-linecap="round"/></g></svg>
```
