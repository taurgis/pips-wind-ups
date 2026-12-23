# Audit: code structure

Read at `develop` 82073a9, with Pip's Pocket Forts `main` 1e79bf2 as the reference. Nothing in the game was changed. Paths without a prefix are in this repository; `Forts:` marks the other one.

## The answer in short

The structure is sound and should stay. Rules, picture, interface and browser code are apart, the rules give their result as data, and files are small. Pocket Forts has the same folders but much larger files, so there is no reason to move towards its layout.

What needs work sits **between** the packages. Each owner could edit only their own files, so the connections were made with whatever was allowed: reading each other's CSS classes, repeating each other's constants, waiting for a `setTimeout`. The code that connects everything, `src/app/`, has almost no unit tests.

Two faults came out of this audit (both fixed since, by CS1):

- **The wait after wrong answers at the grown-ups' sum can be avoided.** Two wrong answers, close, open again: the count starts over (finding 1).
- **One failing animation or sound blocks the level** until Step back or Start over (finding 2).

Do packages CS1 to CS3 before the fixes from the other audits. They touch the same files, and they give those fixes a safety net. The order is at the end.

### How to read this

- **Seen**: read in the code, with lines. **Ran**: I ran it. **Inferred**: follows from the code, not observed.
- Size: S is about 5 files or fewer, M is more than that but still one thread.
- Value order: a fault a player or parent can meet, then what makes the coming fixes risky, then upkeep.

## Findings, most valuable first

### 1. The grown-ups' sum forgets wrong answers when it closes

**Fixed** in `d490b40` (CS1): the count and the wait are kept between dialogs. The text below is the state at 82073a9.

**Ran.** In Chromium: open the sum, two wrong answers, close, five times over. Ten wrong answers and never a wait. After three in one dialog the wait does work.

- `src/ui/base/gate.js:15` keeps `blockedUntil` between dialogs, on purpose. `:23` keeps `wrong` inside `openGate`, so every opening starts at zero.
- `src/ui/base/parental-gate.js:94-118` holds a tested version of this logic (`createGateState`, `registerAttempt`, `lockSecondsLeft`) that the game does not use. Forts does use it: `Forts: src/ui/ui.js:1106-1129`, with the state in `this.gate`, which outlives the dialog.

**Fix.** Let `gate.js` keep one module-level state from `createGateState()` and use the three functions. Remove `TRIES`, `wrong` and `blockedUntil`. This also removes dead code.
**Files** `ui/base/gate.js`, new `tests/ui/base/gate.test.js`. **Size** S. **Risk** low.

### 2. A failing animation or sound blocks the level

**Fixed** in `d490b40` (CS1), with the four steps below. `acts.js` was left as it is: a failed hop or wake can also reach `unhandledrejection` once.

**Ran**, with a build in which `board.play` rejects once: `busy` stayed true, the next two taps did nothing, the counter stayed at 0/4, and the error was unhandled. I have not seen it happen by itself.

- `src/app/game.js:121-124` sets busy, awaits `board.play`, then clears busy. There is no `try`. A tap that arrives while busy is only remembered (`:113-116`).
- The sound cue runs inside the animation: `game.js:122`, called from `render/scene/acts.js:90,135,157,164,191,210,225`. `audio/index.js:173-181` has no `catch`, so an error from Web Audio would take this route (inferred).
- `render/scene/timeline.js:19-25`: a `step` that throws stays in the set and throws again on every frame. `app/loop.js:18-20` asks for the next frame first, so the loop lives on, but drawing and the play clock are skipped.
- Forts keeps a broken extra away from the game: every feature call is in a `try`, with the rule "A broken optional feature must never break the game" (`Forts: src/ui/features/index.js:99-109,135,150,156`).

**Fix.** The session has already applied the tap, so the board can always snap to the right position.
1. In `tap`: `try { await board.play(...) } catch (error) { report(error) }`, then carry on as now. `refresh()` puts the toys right.
2. Wrap the cue callback in its own `try`, so a sound cannot stop a toy.
3. In `timeline.update`: on an error remove the item and reject its promise. That needs `reject` next to `resolve`.
4. `report` must rethrow outside the call (`setTimeout(() => { throw error; })`), so that crash reports still see it (`platform/crash-reports.js:160-161` listens on the window).

**Files** `app/game.js`, `render/scene/timeline.js`, tests. **Size** S. **Risk** low.

### 3. The code that connects everything has no unit tests

**Fixed** in `d490b40` (CS1): `tests/app/` has the tests named below, and `createGame` takes `createUi`.

**Ran** `fallow health --coverage-gaps`: 40 files that no unit test reaches. Among them all of `src/app/` except `shelf.js`, `main.js`, `polyfills.js` and `render/engine/Engine.js`. `ui/home/index.js`, `ui/play/index.js` and `ui/prompts/index.js` are only reached by the browser test.

The browser test is good, but it takes about 20 minutes and runs after the push. A fix thread therefore learns late that it broke the play clock, the start screen or recovery.

Forts tests these parts: `tests/webgl-recovery-boot.test.js` (context lost and restored, failed start), `tests/render-engine.test.js:121,164,218` (loop and visibility), `tests/back-navigation.test.js:242,436,567` (real layers with the back stack), `tests/feature-hub.test.js`.

**Fix.** Unit tests for behaviour, not for coverage:
- `game.js`: the remembered tap; step back during an animation; a rejected `play`; the solved card not shown after Home; `running` false after the last toy. Give `createGame` an optional `createUi = createPlayUi`, so the test needs no DOM.
- `loop.js`: hidden stops, visible starts, a cover stops drawing but not the clock.
- `play-time.js`: stores every 10 seconds, on hide and on leaving; never when nothing was added.
- `state.js` with `preferences.js`: `change` stores and applies; `replace` applies; quality "auto" is not set twice.
- `recovery.js`: the notice only after 4 seconds, and gone after recovery.
- `menus.js`: the limit blocks Play; the crash question waits for the start screen.

**Files** `tests/app/*`, one parameter in `app/game.js`. **Size** M. **Risk** none for the game.

### 4. Screens find each other through CSS classes

**Fixed** in `c8869fa` (CS2), with the six steps below. `play`'s `leftHanded()` comes from `main.js`, through `createGame`. The table and the text below are the state at 82073a9.

**Seen.** `tests/tooling/imports.test.js` forbids one feature to import another. These links go around it:

| Where | What it reads | Belongs to |
| --- | --- | --- |
| `ui/home/index.js:36,76-77` | `.prompt-sound`, with a `MutationObserver` | `ui/prompts` |
| `ui/home/index.js:94` | `.modal` | `ui/base/dialog.js` |
| `ui/home/stage.js:32` | `.modal`, on every frame | `ui/base/dialog.js` |
| `ui/home/stage.js:67`, `app/game.js:107` | class `calm` on the page | `ui/base/calm.js` |
| `ui/play/index.js:73` | class `left-handed` on the page | `app/preferences.js:16` |
| `ui/settings/child.js:13` | its own reduced-motion query | `ui/base/calm.js:4` |
| `ui/prompts/index.js:85` | text `settings.grownups` | `ui/settings` |

Rename a class in a design fix and Pip keeps dancing behind a dialog, or the sound question covers a button. No test would say so.

Forts passes this on as named events with a written list (`Forts: src/ui/features/index.js:21-41`: `pause`, `resume`, `locale` and so on). Wind-Ups has fewer screens and needs no event hub; a few explicit values are enough.

**Fix.**
- `ui/base/dialog.js` counts open dialogs and exports `isDialogOpen()`. Use it in `home/index.js` and `home/stage.js`.
- `ui/base/calm.js` exports `isCalm()` (what applies now) and `deviceIsCalm()`. Use them in the three places.
- `createPrompts` gets `onSoundAsked(open: boolean)`. `app/menus.js` passes it to a new `home.setQuestion(open)`. The observer goes.
- `play` gets `leftHanded()` as a callback.
- Move the text "for grown-ups" to `base.grownups` in all 16 languages.
- Add to `imports.test.js`: a feature may not use `t('<other feature>.…')`, and `querySelector` in `src/ui/<feature>` may not name a class of another feature.

**Files** `ui/base/{dialog,calm,messages}.js`, `ui/home/{index,stage}.js`, `ui/prompts/{index,messages}.js`, `ui/settings/{child,messages}.js`, `ui/play/index.js`, `app/{menus,game}.js`, `contracts.js`, `imports.test.js`. **Size** M. **Risk** medium: focus and the sound question on the start screen. The browser test covers both.

### 5. The browser test holds the layout in place

**Fixed** in `d490b40` (CS1): the browser tests select on `data-key`; the names are in `docs/progress/fix-CS1.md`.

**Seen.** `ui/home/start.js:39` says "Settings stays the second button of this row: the browser test counts on it". The tests use `.home-row .btn:nth-child(2)` (`play.e2e.mjs:149`, `screens.e2e.mjs:93,107`), `.prompt-sound .btn:first-of-type` (`play.e2e.mjs:63`), `.home .btn--primary` (11 times in `play.e2e.mjs`) and `.play-bottom .btn.is-glowing` (`:43-49`).

Every design or start-screen fix will break these, and the thread will find out after 20 minutes.

**Fix.** Settings already gives each control a `data-key` (`ui/settings/index.js:92,104`). Do the same in home, play and prompts (`play`, `rooms`, `shelf`, `sound`, `settings`, `undo`, `restart`, `home`, `next`, `sound-yes`, `sound-no`, `grownups`) and select on it. Remove the comment. Put the shared set-up of `play.e2e.mjs:19-35` and `screens.e2e.mjs:13-29` in `helpers.mjs`.
**Files** `ui/home/*.js`, `ui/play/*.js`, `ui/prompts/index.js`, `tests/e2e/*`. **Size** S. **Risk** low. **Must be first**, see the order.

### 6. The contracts are written down but never checked

**Fixed** in `9d4f9b7` and `eb7f73e` (CS6): `npm run typecheck` is part of `verify` and passes. By then there were 229 errors, not 89. `mark`, `anchors` and `getSave` are in `src/contracts.js`. The text below is the state at 82073a9.

**Ran** TypeScript 7.1.2 over `src/` with `checkJs`, not strict: 89 errors in about 30 files. Many are noise (missing types for `window.__PIP_TEST__`, CSS imports, `HTMLElement` casts). These are real differences between `src/contracts.js` and the code:

- `Board` lacks `mark` and `marked`; both sides patch it in a comment (`render/scene/BoardScene.js:32`, `input/TapInput.js:16`).
- `Room` lacks `anchors` (`render/scene/BoardScene.js:185`, patched in `rooms/kit.js:85` and `rooms/playroom.js:132`).
- `SettingsCallbacks.getSave(): Object` while `platform/store.js:22-40` has a full `Save` type.
- `render/scene/acts.js:35-39` names types that do not resolve (`import('./cast.js').createCast` instead of `ReturnType<typeof …>`).
- `platform/crash-reports.js:147,181`, `audio/music/engine.js:68` and `ui/base/dialog.js:76` take arguments their types do not have.
- `ui/base/dom.js`: the types demand `text`, five callers in settings do not give it.

`contracts.js` is the first file a new thread reads, so a wrong line there costs time each time. Forts has no type check either; this would be a step beyond it.

**Fix.** Add `typescript` and `@types/three` as development dependencies, a `jsconfig.json` with `checkJs`, not strict, and a small `src/types.d.ts` for the ambient names. Correct the contracts, clear the list, add `npm run typecheck` to `verify`. No code becomes TypeScript. Check both licences with `npm run lint:licenses`.
**Files** `package.json`, `jsconfig.json`, `src/types.d.ts`, `contracts.js`, about 30 files with comment changes. **Size** M. **Risk** low, but it touches many files: run it when no other thread is working.

### 7. The same facts are written in several places

**Fixed** in `c76702d` (CS4), except the gold: sets and rooms are in `shared/campaign.js`, play limits in `shared/play-time.js`, quality names and default volumes in `shared/settings.js`; a test holds the room colours of `home.css` to `ROOM_TONES` and `--sun` to `GOLD`. `ui/settings/play-today.js` is gone. The gold followed in `e17c322` and `f56b4cd` (GC): all of `render/` takes `GOLD` from `render/toys/palette.js`. The text below is the state at 82073a9.

**Seen.** `ui/` may not import `platform/`, `levels/` or `render/`, so facts were copied:

| Fact | Places |
| --- | --- |
| Limits, breaks, extra minutes, local day, "used up" | `platform/play-limits.js:9-54`, `ui/settings/play-today.js:7-24` |
| 5 rooms, 8 levels each | `app/shelf.js:9`, `ui/home/progress.js:6-18`, `render/shelf/layout.js:7-8`, `render/shelf/boards.js:17`, `tools/levels/quality.mjs:9-10` |
| Quality names | `platform/store.js:18`, `ui/settings/grownups.js:11`, `render/engine/quality.js` |
| Default volumes | `platform/store.js:19`, `audio/mixer.js:16` |
| The room colours | `render/shelf/boards.js:14`, `ui/home/home.css` |
| `#ffc53d` | `ui/base/variables.css:8`, `render/toys/palette.js:5`, and 12 more lines in `render/` |

A test keeps the first row equal (`tests/ui/settings/play-today.test.js`). The others can drift apart. A sixth room would need five edits, and only the browser would show a forgotten one.

**Fix.** Add `src/shared/`: pure facts and functions, imports nothing, may be imported by every part.
- `shared/campaign.js`: `ROOM_COUNT`, `LEVELS_PER_ROOM`, `roomOf(id)`.
- `shared/play-time.js`: the choices, `localDay`, and pure `today(save, now)`, `minutesToday`, `limitReached` that change nothing.
- `shared/settings.js`: quality names and default volumes.

Delete `ui/settings/play-today.js`; `platform/play-limits.js` keeps only what changes the save. Add `shared/` to `imports.test.js`, with the same "no DOM, no `Math.random()`" rule as `core/`. For the colours: `GOLD` from `toys/palette.js` everywhere in `render/`; for the room colours one test that compares the CSS with `TONES`.
**Files** the ones in the table, `imports.test.js`, `docs/architecture.md`. **Size** M. **Risk** low.

### 8. The save has several writers

**Fixed** in `c76702d` (CS4): only `app/state.js` calls `saveStore` (a test says so), with `change`, `keep` and `store`; `play-limits.js` returns a new `playToday`; asking `limitReached` changes nothing; `applyPreferences` compares with the previous save. The text below is the state at 82073a9.

**Seen.** `app/state.js:28-37` looks like the one place that changes the save. But `app/play-time.js:18,38` and `app/menus.js:99-102` store it too, and `platform/play-limits.js` changes `save.playToday` in place. That happens even in functions that sound like questions: `limitReached` and `restKind` start a new day (`:22-28,51-54`), and `restKind` resets the break counter. The test has to pass copies for this reason (`tests/ui/settings/play-today.test.js:20-21`).

`state.apply()` runs all preferences again for each change, so `app/preferences.js:7,19-23` needs a `WeakMap` to avoid setting the quality again.

**Fix.** Two kinds of change in `state.js`: `change(patch)` stores and applies, `keep(patch)` only stores, or holds it for `store()`. Let `play-limits.js` return a new `playToday`. `state.js` becomes the only importer of `saveStore`; add that to `imports.test.js`. Let `applyPreferences(save, previous, parts)` compare `quality`, so the `WeakMap` goes.
**Files** `app/{state,play-time,menus,preferences}.js`, `main.js`, `platform/play-limits.js`, tests. **Size** M. **Risk** medium: play time is a promise to parents. Do it after the tests of finding 3 and before or inside the settings and parents fixes.

### 9. The playroom and the other four rooms build the same thing twice

**Fixed** in `44a3cec` (CS3): every room is built by `createRoom`, the anchors are in `rooms/anchors.js`, and the playroom and the attic share the four walls of their chest. `tests/render/rooms/geometry.test.js` holds the numbers of all five rooms. The text below is the state at 82073a9.

**Seen.** `render/rooms/kit.js:87-115` repeats `playroom.js:136-156` (floor, edge, standing things, ink), and `kit.js:63-67` repeats the mat of `playroom.js:31-35`. `kit.js:13` imports `playroom.js` for the anchors, so the general file leans on one example. `attic.js:88-93` copies `playroom.js:47-52`. A graphics fix to "the room" now has to be made twice and may miss room 1, the room every child sees first.

**Fix.** Move the anchors to `rooms/anchors.js` and build the playroom with `createRoom`. First write a test that stores the vertex count, bounding box and a hash of the colours of `playroom.build` for the smallest and largest mat at each quality; it must give the same result afterwards.
**Files** `render/rooms/{kit,playroom,attic}.js`, new `anchors.js`, `tests/render/rooms/`. **Size** S. **Risk** low with that test. **Before the graphics fixes.**

### 10. Small helpers copied per folder

**Partly fixed:** the drawings are in `ui/base/icons.js` since `c8869fa` (CS2); the lights are in `engine/lights.js` and one flat colour is `paintAll` in `engine/geo.js` since `44a3cec` (CS3). `countBits` is still written twice. The text below is the state at 82073a9.

**Seen.**
- The SVG icon function: `ui/home/icons.js:24`, `ui/play/icons.js:24`, `ui/prompts/index.js:23-32`, `ui/settings/parts.js:21`, and a loose close icon in `ui/base/dialog.js:8`. The speaker is drawn in more than one of them.
- Vertex colours for a flat shape: `scene/chevrons.js:22-25`, `scene/effects.js:22-25`, `scene/highlights.js:37-40`, `scene/extras/ribbons.js:27-30`, `shelf/boards.js:29-32`.
- The lights: `engine/Engine.js:31-43`, `scene/portrait.js:33-35`, `shelf/shelfScene.js:39-41`. A new light on the board leaves the shelf and the portraits behind.
- `countBits`: `app/game.js:14`, `core/solver.js:13`.

**Fix.** `ui/base/icons.js` with all drawings and one `icon(name, className)`; `paintAll(geometry, colour)` in `engine/geo.js`; `engine/lights.js` with one function and a flag for shadows. The settings icons use another line width: keep that as a class.
**Files** as listed. **Size** S each. **Risk** low; compare screenshots of the four screens. **Before the design, start-screen and graphics fixes.**

### 11. A two-cell toy is recognised by its name

**Fixed** in `1d9ab32` and `19a6387` (CS5): `lengthOf` is in `core/toys.js` and every place above asks it; the path of `blocked` and `doze` carries the way each cell is left, and `headingAfter` is gone. A third long toy now needs a line there and its shape. The text below is the state at 82073a9.

**Seen.** `toy.kind === 'train'` decides the size in `core/rules.js:30`, `render/scene/grid.js:16`, `scene/cast.js:56`, `scene/acts.js:116`, `scene/portrait.js:37` and `tools/levels/find.mjs:65`. `render/toys/train.js:38` already says `length: 2`, but nobody asks it. A second long toy (a fire engine, a caterpillar) needs six edits, and a forgotten one gives a picture that disagrees with the rules.

Close to it: `render/scene/acts.js:21-31` works out which way a blocked toy faces after a turning plate, because the path of `blocked` and `doze` has cells without directions (the path of `drive` has them). The picture repeats a rule there.

**Fix.** `core/toys.js` with `lengthOf(kind)`, used in all six places; a test that every kind in `render/toys/` has the same length. Let `blocked.path` and `doze.path` use the `{ cell, dir }` form of `drive`, and delete `headingAfter`. `docs/reference/rules.mjs` stays as it is; the comparison in `tests/core/rules.test.js:74,103,128-129` maps to cells.
**Files** `core/rules.js`, new `core/toys.js`, `contracts.js`, the four scene files, `find.mjs`, tests, `architecture.md` section 2. **Size** M. **Risk** medium for the path, low for the length. Only worth it before new toys or levels come; the current 40 levels play correctly.

### 12. Dead code that the check cannot see

**Fixed** in `eb7f73e` (CS6): the list below is gone (`device-class.js` went earlier), and `deadcode` also runs with `--production` and fails on any finding. That run had 58 unused exports by then: 53 are for tests and marked `@internal`, which `tests/tooling/internal.test.js` holds to the facts, the others are no longer exported. The text below is the state at 82073a9.

**Ran** `fallow dead-code`: 2 warnings. With `--production`: 1 unused file and 37 unused exports. `.fallowrc.json` counts tests as starting points, so code that only a test uses looks alive. Forts has the same setting and the same blind spot.

Remove (checked by hand):
- `src/platform/device-class.js` with its test. `render/engine/quality.js:27-48` does this job. In Forts the file is used (`Forts: src/main.js:959`), here it came along in the copy. **Removed** in `5f04e63` (GA).
- `PlayUi.pipSays` and `PlayUi.hand` (`ui/play/index.js:158-160,167`, `contracts.js:156,158`): no caller.
- `onLocale` (`i18n/index.js:57`), the second export of `LOCALES` there, `focusScreen` as an export (`ui/base/focus-manager.js:28`).
- `bounds` in the anchors (`render/rooms/playroom.js:169`): nothing in `src/` reads it.
- The outdated "Optional until app/ passes onPipSay" (`ui/play/index.js:66`) and the unused `_root` of `createSettings`.

Keep `replaceTop`, `clear` and `depth` in `platform/back-navigation.js`: the file is otherwise equal to the one in Forts, and finding 13 uses `replaceTop`.

**Fix.** Remove them, then add `fallow dead-code --production` to `verify` with a short list of exceptions for exports made for tests, and make the warnings errors.
**Files** as listed, `.fallowrc.json`, `package.json`. **Size** S. **Risk** low.

### 13. Every dialog arranges the back button itself

**Fixed** in `c8869fa` (CS2): `ui/base/layer.js`, tested with the real back navigation and a late `popstate`; both `setTimeout` calls are gone. The pages inside the settings keep their own entry, because no dialog opens there. The text below is the state at 82073a9.

**Seen.** The pattern "open, put on the back stack, take off when closed" is written out in `app/menus.js:42-46`, `ui/prompts/index.js:48-58`, `:111-116` and `ui/settings/index.js:116-125,157-186`. Going from one dialog to the next uses `setTimeout(…, 0)` with "The back button's history needs a moment" (`prompts/index.js:91-92,111-116`).

I suspected that the back button could get out of step there. **Ran** it in Chromium: tired card, grown-ups' sum, then back three times, twice; and eight times on a processor slowed ten times. It was right each time. Safari was not tried. The wait still depends on the browser's timing, and it is not needed: `back-navigation.js:121-129` handles close-then-open in the same moment by replacing the entry, and a test says so ("same-tick close and open coalesces…"). The `setTimeout` switches that off. Forts has one helper for all its dialogs, with `replaceTop` for the next page (`Forts: src/ui/ui.js:745-756`).

**Fix.** `ui/base/layer.js`: `openLayer(onLayer, kind, open)` that does the three steps. Use it in the four places and drop both `setTimeout` calls. Test it with the real `createBackNavigation` and a fake history that fires `popstate` late, unlike the present one (`tests/platform/back-navigation.test.js:50-61`, in a microtask).
**Files** `ui/base/layer.js`, `ui/prompts/index.js`, `ui/settings/index.js`, `app/menus.js`, tests. **Size** S. **Risk** medium: the way to the grown-ups' corner. Do it before the settings and parents fixes.

### 14. Documents describe the building phase, not the game

**Fixed** in `72410d5` (CS7), together with the list of copied files of 15 (in `docs/how-to.md`). `plan.md` and `progress/` stayed where they are, because many documents link to them. The text below is the state at 82073a9.

**Seen.** `CLAUDE.md` sends a reader to "your package in `docs/plan.md`". `docs/architecture.md` section 3 is a table of owners that no longer exist, and "edit only the files your package owns" is what caused findings 4, 7 and 10. Section 2 repeats `src/contracts.js` by hand. `src/i18n/locale-list.js:9` and `number-words.js:7` point to `docs/research/languages.md`, which exists only in Forts. `ui/base/parental-gate.js` speaks of a keypad that is not here (there is one since `ab4785b`, in `gate.js`).

Forts has two short documents that fit a finished game better: a folder map (`Forts: src/README.md`) and a list of common tasks (`Forts: docs/DEVELOPER-GUIDE.md`, "Common Tasks Cookbook"). Its own architecture document is out of date (it still counts 120 levels), which argues against counts in prose.

**Fix.** After the fixes, in one go:
- `CLAUDE.md`: keep the seven rules and the push steps. Replace the package rules with "one thread per topic, name the files you will touch".
- `architecture.md`: folder map with import rules, without owners; link to `contracts.js` instead of repeating it.
- New `docs/how-to.md`: add a level, a toy, a room, a text in 16 languages, a setting, a dialog. Name the files and the tests for each.
- Move `plan.md` and `progress/` to `docs/history/`, and fix the links in `README.md`.

**Files** documents and two comments. **Size** M. **Risk** none for the game. **Last.**

### 15. Smaller points

**Partly fixed** in `eb7f73e` (CS6): `workload()` is in `tests/helpers/workload.mjs`, the copied language checks are gone and lint stops at 25. The copied files are listed in `docs/how-to.md` (`72410d5`). The text below is the state at 82073a9.

- **The second frame loop** in `ui/home/stage.js:27-35` runs next to `app/loop.js`. Forts has one loop with named reasons to stop (`Forts: src/main.js:192-196,253-260`). Pass `loop` a second painter instead. This belongs to the performance and start-screen audits; do it once.
- **Copied files.** `focus-manager`, `polyfills`, `locale-list` and `number-words` equal the Forts versions. `parental-gate` differs by 4 lines, `back-navigation` only in comments, `play-limits`, `device-class`, `pip-voice` and `read-aloud` by 40 to 90, `pwa-core` and `crash-reports` by over 260. A shared package is too much for two games. Write the list in `how-to.md` with the Forts commit each came from, so a fix in one game is looked up in the other. Move to a package when a third game starts.
- **Test helpers.** `workload()` is written three times (`tests/render/toys/budget.test.js:27`, `rooms/rooms.test.js:28`, shelf). The check that languages have the same keys exists four times beside `tests/i18n/messages.test.js:31`.
- **Lint** only warns above a complexity of 40. The highest is `audio/music/composer.js:78` with 25, so 25 holds the line without a change. `core/rules.js:178` (16) is fine as it is.
- **`main.js:31-104`** uses variables before they are filled (`state`, `pwa`, `game`). It works, because they are read later. Not worth a change by itself.

## Where Wind-Ups is already as good or better

- **File size.** The largest source file has 285 lines and a test stops at 400. In Forts `BoardScene.js` has 2,542, `LabelBatch.js` 2,543, `ui.js` 1,401 and `main.js` 1,109, with about 45 loose state variables at `main.js:73-122`. `main.js` here has 144.
- **Rules as data.** `core/` returns an Outcome and the board plays it. Rules, solver and level tools share that code.
- **Import rules are tested**, not only written down.
- **Animations can be called off** at any moment, with a test for it.
- **The save** repairs per field and has a checksum and a backup; a lint rule keeps others away from the browser's storage.
- **The browser test plays all 40 levels** before a deploy.
- **Tests follow the folders.** In Forts they lie in one folder and each file makes its own fake page.
- **Styles and texts per feature.** Forts has one `styles.css` of 995 lines.
- **Little duplication.** `fallow dupes` finds 156 lines, 0.9%.

## What was and was not checked

- **Ran** on 82073a9: `npm run verify` (green, 344 tests), `fallow` with `--production`, `dupes`, `health` and `--coverage-gaps`, TypeScript, and the browser checks of findings 1, 2 and 13 in Chromium at 375x667.
- **Not run:** `npm run e2e`, Safari, a real device.
- **Not read closely:** the shapes in the four later rooms, the texts themselves, the CSS rules, and most of `ui.js`, `BoardScene.js` and `store.js` in Forts.
- The other audits were not on `develop` when this was written. The overlaps below come from the files each topic is likely to touch.

## Overlap with the other audits

| Files | Findings here | Other topics |
| --- | --- | --- |
| `ui/home/*` | 4, 5, 10, 15 | start-screen, design, performance |
| `ui/play/*` | 4, 5, 10, 12 | design |
| `ui/prompts/index.js` | 4, 5, 10, 13 | start-screen, settings-parents, design |
| `ui/settings/*`, `ui/base/gate.js` | 1, 4, 7, 13 | settings-parents |
| `ui/base/dialog.js`, `calm.js` | 4, 13 | design, settings-parents |
| `app/{state,play-time,menus}.js`, `platform/play-limits.js` | 3, 8 | settings-parents |
| `app/loop.js`, `render/engine/Engine.js` | 3, 10, 15 | performance, graphics |
| `render/rooms/*`, `scene/{chevrons,effects,highlights}.js` | 9, 10 | graphics, performance |
| `main.js` | 8 | pwa, performance |
| `package.json` | 6, 12 | pwa, performance |

## Fix packages

Each package is one thread. Every package ends with a green `npm run verify`; where the screen changes also `npm run e2e`. Read the findings named first: they hold the lines and the steps. No package changes how the game looks or plays, except where it says so.

### CS1: safety net (first, alone)
Findings 1, 2, 3, 5. **Size** M.
- **Owns** `src/ui/base/gate.js`, `src/app/game.js`, `src/render/scene/timeline.js`, `tests/app/`, `tests/ui/base/gate.test.js`, `tests/render/scene/` (timeline), `tests/e2e/`, and in `src/ui/{home,play,prompts}/` only the `data-key` attributes.
- **Done when** three wrong answers spread over three dialogs give the wait, in a test; a rejected `play` and a throwing sound leave the next tap working, in a test; each `app/` file of finding 3 has the tests named there; no browser test uses `nth-child`, `first-of-type` or `.btn--primary`; e2e is green.

### CS2: connections between screens (after CS1)
Findings 4, 13 and the icons of 10. **Size** M.
- **Owns** `src/ui/base/`, `src/ui/home/`, `src/ui/play/`, `src/ui/prompts/`, `src/ui/settings/` (not `play-today.js`), `src/app/{menus,game}.js`, `src/contracts.js`, `tests/tooling/imports.test.js`.
- **Done when** the table in finding 4 is empty and the import test fails when one of those links comes back; there is no `MutationObserver` and no `setTimeout(…, 0)` for the back button; one icon file; screenshots of start, rooms, level, tired card and settings at 375x667 and 1024x768 are the same as before.

### CS3: one way to build a room (after CS1, beside CS2)
Finding 9, and the colours and lights of 10. **Size** S.
- **Owns** `src/render/` except `scene/acts.js`, `cast.js`, `grid.js` and `timeline.js`; `tests/render/`.
- **Done when** the geometry test of finding 9 gives the same values before and after; no `BufferAttribute` for one flat colour outside `engine/geo.js`; lights come from `engine/lights.js`; budgets are green.

### CS4: shared facts and one writer of the save (after CS2)
Findings 7 and 8. **Size** M.
- **Owns** new `src/shared/`, `src/platform/{play-limits,store}.js`, `src/ui/settings/{play-today,grownups}.js`, `src/ui/home/progress.js`, `src/app/{state,play-time,menus,preferences,shelf}.js`, `src/main.js`, `src/render/shelf/{layout,boards}.js`, `src/audio/mixer.js`, `tools/levels/quality.mjs`, `imports.test.js`.
- **Done when** each fact in finding 7 has one source; only `app/state.js` imports `saveStore`; asking `limitReached` leaves the save unchanged, in a test; an old save still loads with its play time.

### CS5: toy length and direction in the rules (when new toys or levels are planned)
Finding 11. **Size** M.
- **Owns** `src/core/`, `src/contracts.js` (Outcome), `src/render/scene/{acts,cast,grid,portrait}.js`, `tools/levels/find.mjs`, `tests/core/`, `tests/render/scene/`.
- **Done when** `'train'` appears in no condition; `headingAfter` is gone; `npm run levels check` and the comparison with `docs/reference/rules.mjs` are green; e2e plays all levels.

### CS6: checks that catch this next time (after all other fix threads, alone)
Findings 6 and 12, lint complexity and test helpers of 15. **Size** M.
- **Owns** `package.json`, `package-lock.json`, `jsconfig.json`, `src/types.d.ts`, `.fallowrc.json`, `.oxlintrc.json`, `src/contracts.js`, type comments anywhere in `src/`, the dead code listed in finding 12.
- **Done when** `npm run typecheck` gives no errors and is part of `verify`; `fallow` runs with `--production` and has no warnings; bundle sizes are not larger.

### CS7: documents for a finished game (last)
Finding 14, and the list of copied files of 15. **Size** M.
- **Owns** `CLAUDE.md`, `README.md`, `docs/` except `docs/audit/`, and the two comments in `src/i18n/`.
- **Done when** a reader finds in `docs/how-to.md` which files and tests to touch for a level, toy, room, text, setting and dialog; every link works; no document names an owner or a package as if it were current.

## Order

1. **CS1**, alone. Short, fixes the two faults, and every later thread gets faster feedback.
2. **CS2** and **CS3** together. They share no files.
3. **CS4**. It may run beside graphics fixes that stay out of `render/shelf/`.
4. The fixes from performance, design, graphics, start-screen, pwa and settings-parents.
5. **CS5** if new toys or levels are planned. **CS6**, then **CS7**.

If time is short: CS1 and CS2 are worth doing in any case. CS3 matters only if rooms or lights change, CS4 only if settings or play limits change. CS5 can wait without harm.
