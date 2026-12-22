# Audit: load time, speed, memory and battery

Read-only audit of 2026-12-22. Wind-Ups at `82073a9` (`develop`), compared with Pip's Pocket Forts at `1e79bf2` (`main`), called Forts below. No game code was changed.

Not in here: GPU and drawing cost (graphics audit), and the manifest, service worker, install and updates (PWA audit, `docs/audit/pwa.md`).

## Summary

The download is small, memory is stable and the game keeps up. Three things are worth fixing for the child:

1. The board is redrawn on every frame while nothing happens, and in calm motion every one of those frames is the same picture. This costs battery and warmth.
2. The first tap on Play takes about 0.9 s on a slow device before the level shows. Preparing it on the start screen brought that to about 0.25 s in a test.
3. Every next level rebuilds the whole room, although 28 of the 39 steps to a next level keep the same room at the same size.

For whoever works on the code, the browser test holds back each deploy by about 15 minutes and can be split.

## How this was measured

- Production builds of both games in headless Chromium with a software renderer, on Linux with 4 cores, at 375x667. "4x" means the processor was slowed down four times to imitate a slower device.
- Function names, experiments and per-frame numbers come from an unminified build of the same source with extra test access, made outside the repository.
- **No real phone or tablet was used.** Use the milliseconds to compare before and after. They do not predict an iPad Air 2. Shader compile time and frame rate in particular differ on a real graphics chip.
- **[M]** is measured here, **[C]** is read from the code, **[I]** is inferred.

## Numbers

| What | Wind-Ups | Forts |
| --- | --- | --- |
| Downloaded before the start screen works, gzip [M] | 257 KB | 472 KB |
| Files kept for offline use, uncompressed [M] | 982 KB | 2,104 KB |
| Something on the screen, 1.6 Mbit/s, 150 ms delay, 4x [M] | 0.5 s (spinner) | 0.8 s |
| Start screen ready, same conditions [M] | 2.1 s | 4.0 s |
| Start screen ready, no network limit, 4x, three runs [M] | 0.68-0.84 s | 1.13-1.27 s |
| JS heap after 40, 80, 120 and 160 level loads [M] | 11.4, 11.7, 11.7, 11.8 MB | not measured |
| `checks` job, main step [M] | 13-15 s | 88 s for the tests alone |
| Browser test in CI [M] | 236 s with 10 levels, 845 and 1,095 s with 40 | none |

## Findings, most valuable to the player first

### 1. The board draws at full rate while nothing happens
**Fixed** in `170ed0b` (P2): 30 pictures a second at rest, none in calm motion. Numbers in `docs/progress/fix-P2.md`. The text below is the state at 82073a9.

**Evidence**
- `src/app/loop.js:19` draws whenever nothing covers the board. `src/main.js:45` updates and renders without asking whether anything changed.
- Level 40 at rest costs 42 draw calls and 24 buffer uploads on every frame [M].
- With calm motion on, four samples 0.3 s apart gave the same pixels on levels 1, 24 and 40, yet the frames kept coming at the same rate with the same 42 draw calls [M].
- The board stands still between taps while the child thinks. How large that share of play time is has not been measured, but this is a puzzle without a clock, so it is probably most of it [I].
- The second canvas already does it right: `src/render/shelf/ShelfView.js:51` draws only when the picture changed. The shelf at rest made 0 draw calls [M]. Pip on the start screen does draw 60 times a second (`shelfScene.js:228`).

**Forts.** `docs/research/performance.md` section 1 recommends rendering on demand for exactly this kind of board. Forts became a real-time game, so it only got part of the way: named suspend locks and `renderOnce()` (`src/render/Engine.js:213`, `:231`) and a frame cap (`:107`, `:242`). All its presets ask for 60, so the cap is not in use today. Wind-Ups is the turn-based game that advice was written for.

**Fix**
- The board gets a read-only `lively`: true while a play, a tween, sparks, tile lights or a timed pose of Pip runs, and for one second after `load`, `show`, `mark`, `setInsets`, `setQuality`, `setCalm` or a resize.
- Lively: draw every frame, as now. Not lively and not calm: draw 30 times a second, enough for slow keys, breathing and chevrons. Not lively and calm: skip both update and draw.
- A `pointerdown` makes the board lively at once, so the answer to a tap is never late.
- The start screen's Pip gets the same 30 when he is not jumping.

**Traps**
- Cap on elapsed time with a few ms of slack, as in Forts' `Engine.js:242`. Skipping every second frame would give 15 a second on an iPhone in Low Power Mode, which already runs at 30.
- Pass the time since the last *drawn* frame to `update`, or everything slows down.
- `Engine.render()` feeds the automatic quality watch, which steps down below 26 frames a second (`src/render/engine/quality.js:62`). A 50 Hz screen capped at 30 lands on 25 and would lose quality for no reason. Take samples only while lively, and reset the watch when that changes.
- Draw again after a restored WebGL context and after a resize, which clears the canvas.

**Files:** `src/app/loop.js`, `src/main.js`, `src/render/scene/BoardScene.js`, `src/render/scene/companion.js`, `effects.js`, `highlights.js`, `timeline.js`, `src/render/engine/Engine.js`, `src/ui/home/stage.js`, `src/render/shelf/shelfScene.js`, `ShelfView.js`, `src/contracts.js`. **Size** M. **Risk** medium: a missed trigger shows as a picture that stays behind in calm motion.

### 2. The first tap on Play waits for work that could be done earlier
**Fixed** in `1b9102d` (P3): the level is prepared behind the start screen. Numbers, and what is left, in `docs/progress/fix-P3.md`. The text below is the state at 82073a9.

**Evidence**
- At 4x, 820-950 ms pass between the tap and the first frame of the level, of which about 270 ms is building shapes and most of the rest is compiling 10 shader programs [M].
- Loading and drawing level 1 once behind the start screen first, then tapping Play, gave 241-283 ms in three runs. The preparation itself took 430-625 ms [M].

**Forts** starts its heavy optional parts only after the first paint (`src/main.js:1056`). Its menu shows a live island, so part of the shaders is ready before Play [I]. Neither game prepares a level explicitly.

**Fix.** After the start screen has been drawn, prepare the level that Play will open (first unsolved): room and toys, then the shaders with `renderer.compileAsync`, which Three.js r187 has. Do it in steps with a `setTimeout` between them, because one block of half a second would freeze Pip and the buttons. Stop when the child taps; the tap then does what is left, as now.

**Not known:** how well `compileAsync` works in old Safari. Without the browser extension it uses, compiling still blocks, only at a better moment.

**Files:** new `src/app/warm-up.js`, `src/main.js`, `src/render/scene/BoardScene.js`, `src/contracts.js`. **Size** M. **Risk** low to medium.

### 3. Every level load rebuilds the whole room
**Fixed** in `f54f8a2` (P1): the room stays until the room, the mat's size, the quality or anything else given to `build` changes. The text below is the state at 82073a9.

**Evidence**
- `src/render/scene/BoardScene.js:180` and `:191` throw the room away and build it again on every load, also for "Again" on the same level.
- The room is about 95% of the time in `board.load`: 20.0 of 21.7 ms on level 38, 23.1 of 24.5 ms on level 20 (Node, full speed) [M].
- In the browser at 4x, `game.start` blocks for 53-161 ms [M].
- The 40 levels use 12 combinations of room and mat size, and 28 of the 39 steps to the next level keep the same one [M].

**Forts** rebuilds its island for each level as well, but there every island differs. Copying that habit here has no benefit.

**Fix.** Keep the last room, with room number (or the room object), columns, rows and preset as key. Dispose it only when the key changes or the board is disposed. Plates and ribbons stay per level.

**Files:** `src/render/scene/BoardScene.js`, a test in `tests/render/scene/`. **Size** S. **Risk** low: nothing changes a room after it is built [C].

### 4. The card after a level makes the confetti stutter
**Fixed** in `f54f8a2` (P1): one stage for the picture, which is drawn with the last toy. Its shaders are warmed since `1b9102d` (P3). The text below is the state at 82073a9.

**Evidence**
- 0.9 s after the last toy, `src/app/game.js:105` asks for a picture of the won toy while the confetti still falls.
- `src/render/scene/portrait.js` then builds the toy again (`:27`), makes a new scene (`:31`), renders it (`:48`) and renders the board a second time (`:52`).
- This blocked 165-212 ms for the first card and 48-76 ms for each later one at 4x. The first one also compiled 2 extra shader programs [M].

**Fix.** Keep one portrait scene and its toy batch for the life of the board, so shapes are built once per kind. Take the picture at the start of the 0.9 s wait instead of at the end, right after the last hop, and warm its shaders together with finding 2. Rebuild it when the preset changes.

**Files:** `src/render/scene/portrait.js`, `src/render/scene/BoardScene.js`, `src/app/game.js`. **Size** S. **Risk** low.

### 5. The start screen waits for a board nobody sees yet
**Fixed** in `28ae806` (P3): engine and board are made after the start screen is drawn. The text below is the state at 82073a9.

**Evidence**
- `src/main.js:36-37` create the engine and the board before the first screen is drawn. At 4x, `boot()` took 601 ms, of which `createBoard` took 196 ms and `createEngine` 81 ms, together 46% [M]. Most of `createBoard` is a second Pip (156 ms), next to the one on the start screen.

**Fix.** Show the start screen first and create engine and board in the first step of finding 2, or at the tap on Play if that comes earlier. The start screen should then be ready roughly 0.25 s sooner at 4x [I, from the profile].

**Watch out:** `applyPreferences`, `createTapInput`, `createGame`, `watchContext`, the resize handler and the test hook all receive the board or engine at boot. A browser without WebGL2 must still get the friendly message at the start, not after Play.

**Files:** `src/main.js`, `src/app/preferences.js`, `src/app/warm-up.js`. **Size** M. **Risk** medium, because it changes the order of the wiring. Do it last and drop it if the code gets hard to follow; finding 2 matters more to the child.

### 6. The browser test holds every deploy for a quarter of an hour
**Fixed** in `3c8abc4` (P4): four parts side by side, and a run took 5 minutes 24 seconds. Reports and plans start no run. The text below is the state at 82073a9.

**Evidence**
- In run 50950991530 the browser test took 845 s. Forty levels in one test took 621 s, ten on their side 112 s, five more 84 s, the keyboard test 47 s [M].
- The jobs run after every push, including one that changes only a report. `.github/workflows/deploy.yml` has no path filter [C].

**Fix**
- Run the browser test as a matrix of four: levels 1-10, 11-20, 21-30 and 31-40 upright, each starting from a seeded save (`withSave` exists), with the other tests spread over them. Each part should take about 3 to 4 minutes, setup included [I]. Room changes (8 to 9, 16 to 17, 24 to 25, 32 to 33) fall inside a part, so they stay tested. Level 40 keeps the check of the full shelf.
- All forty levels stay covered. What is lost is one unbroken session of forty; keep that behind `workflow_dispatch`.
- Add `paths-ignore` for `docs/audit/**`, `docs/progress/**`, `docs/screenshots/**` and `docs/*.md`. Do not ignore all of `docs/`: tests read `docs/reference/`.

**Forts** has no browser test, so it gives no example. Wind-Ups is ahead here and should keep it.

**Files:** `.github/workflows/deploy.yml`, `tests/e2e/play.e2e.mjs`, `package.json` if a script is added. **Size** S to M. **Risk** low.

### 7. Crash-report code is downloaded by a build that cannot send reports
**Fixed** in `ed7cd0c` (P5).

**Evidence**
- `crash-sdk` is 90 KB, 31 KB gzip, and every device stores it for offline use, also when the build has no DSN and can never use it [M]. Forts does the same.
- In a test build where `src/platform/crash-reports.js:55` only holds the `import()` when `import.meta.env.VITE_SENTRY_DSN` is set, the file disappeared and the offline files went from 982 to 894 KB [M].

**Fix.** That one condition. With a DSN nothing changes. Without one, `available()` is already false and the loader is never called. Read the memory note on Sentry privacy before touching this file.

**Files:** `src/platform/crash-reports.js`, one test. **Size** S. **Risk** low. Useful for Forts too.

### 8. Levels with plates leave one small buffer behind
**Fixed** in `f54f8a2` (P1). The text below is the state at 82073a9.

**Evidence**
- Loading the same level twice left one extra WebGL buffer on levels 17-24, 37, 39 and 40, and nowhere else [M]. Those are the levels with plates. Every round of all 40 levels adds 11 buffers of at most a few hundred bytes.
- `clearScenery` disposes geometry only (`src/render/scene/BoardScene.js:98`), and plates are an `InstancedMesh` (`extras/plates.js:55`), whose matrices need their own `dispose()`.

**Forts** has met this and wrote it down: `disposeEnvironment` in `src/render/board/BoardScene.js:297` disposes instanced meshes as well.

**Fix.** `if (child.isInstancedMesh) child.dispose()` in `clearScenery`. **Size** S. **Risk** none. No player will notice it; do it along with finding 3.

## Looked at and left alone

- **Languages in separate files, as in Forts.** All texts together are about 31 KB gzip of source. Loading only one language would save well under 0.2 s, once, on a slow connection, and `docs/architecture.md` records that splitting caused missing texts in Forts. Keep them bundled.
- **More code splitting or a smaller Three.js.** Rooms are about 12 KB gzip and Three.js is already tree-shaken (146 KB gzip, Forts 150 KB). Not worth the extra waiting moments.
- **Switching off Three.js' shader error check.** It showed up in the profile, but three runs without it were no faster. Leave it on.
- **Solver speed.** The slowest first answer was 2.8 ms (level 16, Node, full speed).
- **Memory made per frame.** About 13-32 KB a frame, a rough figure. Finding 1 halves how often it happens.
- **Two frame loops on the start screen.** Together 8 ms of script per second at 4x when nothing is drawn.

## Where Wind-Ups is already as good or better

- Smaller download and a faster start than Forts (table above).
- Drawing stops when the page is hidden and behind the start screen and settings; the settings measured 0 draw calls.
- Toys share one mesh per kind and shapes stay in memory between levels. Heap and geometry count stay flat over 160 loads.
- Muted or hidden, the sound sleeps and schedules nothing, the same as Forts.
- It uses the system font, so there is no font to download and no text that jumps. (Since `f27a056`, DS1, headings and large buttons have their own face: 60 KB more, stored with the game. No box changes height when it arrives.)
- `npm run verify` takes about 16 s on this machine, 10 s of it tests.

## Fix packages

One Sonnet thread each. Read `CLAUDE.md` first, push to `develop`, no pull request. Every package ends with `npm run verify` and `npm run e2e` green.

### P1. Faster level changes (findings 3, 4, 8)
- **Own:** `src/render/scene/BoardScene.js`, `src/render/scene/portrait.js`, `src/app/game.js`, tests in `tests/render/scene/`.
- **Done when:** loading a level with the same room, size and preset does not call `room.build` again; a change of any of them does and disposes the old one; a test sees `dispose` on the plates; a second portrait of the same kind builds no geometry; level change and card look the same as before in screenshots at 375x667.
- **Order:** first. It is small and P2 and P3 build on the same file.

### P2. Rest when nothing moves (finding 1)
- **Own:** the files of finding 1. Put the rule itself in a new `src/app/pace.js` without DOM, so tests can feed it times.
- **Done when:** tests show 30 draws a second at rest on 60, 50 and 120 Hz input and no halving on 30 Hz; none in calm motion after one second; full rate during a play and right after a tap; the quality watch never steps down because of the cap; the picture is right after undo, rotation, a quality change, keyboard marking and a restored context, each in calm motion.
- **Order:** after P1.

### P3. Ready before the tap (findings 2, then 5)
- **Own:** new `src/app/warm-up.js`, `src/main.js`, `src/app/preferences.js`, `src/render/scene/BoardScene.js`, `src/contracts.js`.
- **Done when:** no preparation step blocks longer than 50 ms at normal speed; tapping Play during preparation works; the time from tap to first frame at 4x is reported before and after (about 0.9 s before); a device without WebGL2 gets the same message as now. Finding 5 is a second commit that can be reverted alone.
- **Order:** after P2, both touch `src/main.js` and the board.

### P4. Shorter wait for a deploy (finding 6)
- **Own:** `.github/workflows/deploy.yml`, `tests/e2e/`, `package.json`.
- **Done when:** all 40 levels are still played upright, the deploy waits for every part, and the run is under 6 minutes.
- **Order:** any time, best before the others, because each of them waits for this test.

### P5. No crash code without a DSN (finding 7)
- **Own:** `src/platform/crash-reports.js` and its test.
- **Done when:** a build without DSN has no `crash-sdk` file, a build with a made-up DSN has one, and the existing crash tests are unchanged.
- **Order:** any time.

## Overlap with the other audits

| File | Packages here | Likely also wanted by |
| --- | --- | --- |
| `src/render/scene/BoardScene.js` | P1, P2, P3 | graphics, design, code structure |
| `src/render/engine/Engine.js` | P2 | graphics (quality and resolution) |
| `src/main.js`, `src/app/` | P1, P2, P3 | code structure, design, PWA (update flow) |
| `src/contracts.js` | P2, P3 | code structure |
| `src/ui/home/stage.js`, `src/render/shelf/` | P2 | design (start screen) |
| `src/platform/crash-reports.js` | P5 | PWA (size of the offline files), code structure |
| `.github/workflows/deploy.yml`, `tests/e2e/` | P4 | any package that changes a screen edits the e2e tests |

Suggested order: P4 and P5 at once, then structural moves in `src/app/` or `BoardScene.js` if the code-structure audit asks for them, then P1, P2, P3. New ambient movement from the design or graphics audits must report itself through `lively`, or P2 will show it at 30 frames a second.

**For the PWA audit:** the only thing found there is finding 7.

## Not checked

- Any real device: frame rate, battery, warmth, Safari, Low Power Mode, 120 Hz screens.
- The published site and its caching headers.
- Sound processing cost while music plays.
