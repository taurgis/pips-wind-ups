# Implementation plan

**Built.** This is the record of the first version and how it was made; nothing here is an open task. To change the game, start at [how-to.md](how-to.md).

Fifteen packages. Each is one thread and can be built from this repository alone. There are no pull requests: every thread pushes to `develop`, as described in `CLAUDE.md`.

**The next step, from 40 to 200 levels, has its own plan with packages L1 to L9: [level-plan.md](level-plan.md). What makes it more fun and worth thinking about, packages F1 to F6: [fun-plan.md](fun-plan.md).**

## 1. Order

```mermaid
flowchart LR
  A0[A0 Foundation] --> A1[A1 Rules] & A2[A2 Look] & A3[A3 Platform] & A4[A4 Sound] & B2[B2 Play screen]
  A1 --> B1[B1 Board] & B3[B3 Levels 1-10]
  A2 --> B1
  B1 & B2 & B3 & A3 & A4 --> B4[B4 Playable version]
  B4 --> Test{{Child test}}
  B4 --> C1[C1 Start, rooms, shelf] & C2[C2 Settings, grown-ups]
  Test --> C3[C3 Four rooms] & C4[C4 Levels 11-40]
  C1 & C2 --> D1[D1 Languages]
  C3 & C4 & D1 --> D2[D2 Release check]
```

| Wave | Packages that can run at the same time | Starts when |
| --- | --- | --- |
| 1 | A0 | Now |
| 2 | A1, A2, A3, A4, B2 | A0 is done |
| 3 | B1, B3 | A1 is done; B1 also needs A2 |
| 4 | B4 | A1-A4 and B1-B3 are done |
| 5 | C1, C2, and the child test | B4 is done |
| 6 | C3, C4 | The child test is over and any change to the sleepers is decided |
| 7 | D1 | C1 and C2 are done |
| 8 | D2 | Every other package is done |

"Done" means that `docs/progress/XX.md` on `develop` says `Status: done` and the checks on `develop` are green.

Packages in the same wave can share one branch because they own different files (see `architecture.md` section 3). A push can still be refused because someone else was first; then rebase, verify and push again. Only one package at a time may touch the shared files `src/main.js`, `src/app/`, `src/contracts.js`, `index.html` and `package.json`: A0, then B4, then D2. Requests for those files go in the reports, and B4 and D2 read all of them first. C1 and C2 do not wait for the child test, because nothing in them depends on the rules.

**Text to start a package with:**

> Build package **XX** of Pip's Wind-Ups in the repository `taurgis/pips-wind-ups`. Check out the branch `develop`; `main` does not hold the plan. Read `CLAUDE.md` first, then package XX in `docs/plan.md` and the sections it names. Work only in the files that package owns. Do not open a pull request: push to the branch `develop` with the steps in `CLAUDE.md`. Finish with your report in `docs/progress/XX.md`, which goes through the "Done when" list.

## 2. Packages

### A0 Foundation
**Goal.** An empty but complete app that builds, tests, deploys and starts, with a working stub for every module.
**Read.** `architecture.md`, all. **From Pocket Forts:** `vite.config.js`, `.oxlintrc.json`, `.fallowrc.json`, `.githooks/`, `.github/workflows/deploy.yml`, `tools/lint-rules/`, `tools/compat-lint.mjs`, `tools/check-licenses.mjs`, `public/unsupported.js`, `src/polyfills.js`, `src/ui/i18n.js`, `src/ui/locale-list.js`, `src/ui/focus-manager.js`, `src/ui/features/dialog-shell.js`, `src/ui/number-words.js`, `src/ui/parental-gate.js`, `LICENSE`.
**Build.**
1. Vite project with scripts `dev`, `build`, `preview`, `lint`, `test`, `lint:compat`, `lint:licenses`, `levels` and `verify` (all of them). Pin the versions Pocket Forts uses. Node 22.
2. One workflow on every push to `develop`: run the checks, and deploy to Pages only if they pass. Every push that changes more than documents gets its own check result; publishes run one at a time, and an older version is never published after a newer one. Until the owner has turned Pages on, a skipped or failed deploy must not make the checks red.
3. `src/contracts.js` with the types from section 2, and a stub for every module in the table that meets its interface.
4. `src/main.js` (under 200 lines) and `src/app/`: start, game and solved screens, frame loop, pausing when hidden, start-up error message, recovery after a lost WebGL context. A stub level with two toys drawn as boxes can be played through the stubs.
5. `src/ui/base/`: colour and spacing variables, safe areas, buttons, dialog, focus ring, calm-motion class. System fonts per script as in Pocket Forts' `docs/research/languages.md` section 5. Since fix DS1, headings, numbers and large buttons in Latin script use Bricolage Grotesque (`architecture.md` section 4).
6. `src/i18n/`: 16 languages, detection, plurals, right-to-left, fallback to English and then Dutch.
7. Tests for the import rules, the 400-line limit, and buttons under 44 px in any CSS file.
**Done when.** `npm run verify` passes on a clean clone. The stub level can be solved in a 375x667 browser. Every module in the table exists. The app starts without errors with the network off after one visit.

### A1 Rules, solver and level tool
**Goal.** The complete game without a picture, for all five rooms.
**Read.** `design.md` section 3, `architecture.md` section 2, `docs/reference/`.
**Build.**
1. `core/rules.js`: port `rules.mjs`, returning the full *Outcome* with paths and the moment of each wake-up.
2. `core/solver.js`: solvable or not, chance that random tapping wins, fewest taps, longest chain, and a hint. The hint is a tap that keeps the level solvable, preferring one that wakes a sleeper.
3. `core/session.js`: tap, undo, restart, `stuck`. Undo after a dead end returns to the last solvable position.
4. `tools/levels.mjs` with `check` (every level is valid, solvable and in its range), `show 7` (prints the mat as text) and `find --room 3 --count 20` (searches layouts and prints them as level data). Same seed, same answer.
**Quality rules for `find` and `check`:** at least three directions, no empty outer row or column on two sides, at most six toys that can go at the start, every sleeper can be woken by some toy, every plate turns at least one toy, and friends stand next to each other with separate roads.
**Done when.** All reference levels give the expected answers. Every undo path in a test of 1,000 random games returns to the exact earlier position. Solving the fullest level takes under 100 ms in Node.

### A2 Look: renderer, toys, Pip and the playroom
**Goal.** Everything that has to be drawn for levels 1 to 10, within budget.
**Read.** `architecture.md` section 4, `design.md` section 7. **From Pocket Forts:** `src/render/materials.js`, `Engine.js`, `QualityManager.js`, `animals/animal-geo.js` (the version of pull request 92). **Start from** `docs/reference/example-level/js/toys.js` and `pip.js`.
**Build.**
1. `render/engine/`: renderer, toon materials, ink lines, quality choice with a cautious start on iOS 15-17, pixel limits.
2. `render/toys/`: robot, mouse and train at three levels of detail, and `ToyBatch` that draws all toys as instances with these per-toy values: position, turn, squash, colour, eyes open or closed, caps (0-2), key turn.
3. `render/pip/`: Pip with idle, jump, point, "oops" and tired poses. Reuse the fox from the example.
4. `render/rooms/playroom.js`: floor, mat, chest and a few blocks, merged into at most two meshes. A room exports `{ background, build(cols, rows, preset) }`.
5. `tools/gallery.html`: every toy in four directions, awake, asleep and with two caps, at game angle.
**Done when.** A test counts draw calls and triangles for 16 toys and stays in budget in all three qualities. In the gallery at 60 px per tile, front and back can be told apart in all four directions, also in greyscale; add that screenshot.

### A3 Platform: saving, offline, limits, crash reports
**Goal.** Progress survives, the app works offline, and nothing leaves the device by default.
**Read.** `architecture.md` section 5. **From Pocket Forts:** `src/platform/store.js`, `pwa-core.js`, `pwa.js`, `play-limits.js`, `device-class.js`, `crash-reports.js`, `crash-sdk.js`, `back-navigation.js`, and their tests.
**Build.** Save fields: `solved` (level numbers), `muted: true`, `soundChosen`, `mix` (first called `volumes`), `locale`, `localeChosen`, `quality`, `calm`, `readAloud`, `leftHanded`, `parental`, `playToday`, `crashReports: false`, `crashPromptDismissed`. The next open level and the shelf follow from `solved`; do not store them. Remove everything about opponents, stars, stickers and medals. Crash reports keep Pocket Forts' behaviour: loaded only after an adult says yes, scrubbed, and the switch is hidden without a `VITE_SENTRY_DSN`.
**Done when.** Damaged, half-written and missing saves load without losing the backup. A test proves that no request leaves the app before consent. The manifest id is `/pips-wind-ups/`. A save written by Pocket Forts is never read, changed or removed.

### A4 Sound
**Goal.** Everything you hear.
**From Pocket Forts:** `src/audio/` complete, with its tests.
**Build.** Keep the music engine, Pip's voice and read-aloud. Replace the ten island themes with a start theme and five calm room themes. Replace the effects with the names in `architecture.md` section 2. The chest sound climbs a scale with `step` and always fits the music. No recordings. Quiet when muted, hidden or suspended.
**Done when.** Every sound name has a test for length and peak level. No audio is created before the first tap. `tools/sounds.html` plays every effect and theme, so an adult can listen.

### B1 Board: scene, motion and touch
**Goal.** Shows any level and plays any *Outcome*, for all rules including plates, friends and deep sleepers.
**Read.** `design.md` sections 3, 5 and 7, `architecture.md` sections 2 and 4. `docs/reference/example-level/js/game.js` shows the feel to aim for.
**Build.**
1. `BoardScene.js` (conductor only) with separate files for camera fit, motion, effects, chevrons and tile highlights.
2. Motion comes from the *Outcome* alone. Drive, bump and roll back, wake, cap flying off, doze, hop into the chest. Friends drive together. Plates turn the toy.
3. Simple stand-ins for a plate and a ribbon. C3 makes the final ones in `extras/`.
4. Camera fits portrait and landscape, and keeps the space of the buttons free.
5. `input/`: tapping as described in the budgets, and arrow keys plus Enter with a visible marker.
**Done when.** A test plays the solution of every reference level and compares the toys on screen with the rules after each tap. Tile sizes at 375x667, 320x568 and 1024x768 meet the minimum. With calm motion on, nothing hops or sways. Pausing halfway through a chain and undoing leaves no toy in the wrong place.

### B2 Play screen
**Goal.** Buttons, Pip's lines, the hand and the solved card. Needs only A0; use the stub board until B1 exists.
**Read.** `design.md` sections 5 and 6.
**Build.** `ui/play/` with HUD, bubble with read-aloud button, hand, dead-end state, solved card and tired card. The logic of when Pip helps goes into `coach.js`, without DOM, so it can be tested. Dutch and English texts.
**Done when.** Tests cover the coach: hand on the first tap of something new, help after two dead ends or 25 quiet seconds, longer waits when ignored. Every line is at most six words in both languages. Screenshots show Dutch, German-length placeholder text and Arabic direction without cut-off text.

### B3 Levels 1 to 10
**Goal.** The ten levels the child test depends on.
**Read.** `design.md` section 4, all of it. **Start from** the drafts in `reference-levels.json`.
**Build.** Level data with `teach` and `hand` where something is new. Improve the drafts by hand or with `find`: a pleasant spread over the mat, the intended first tap near the middle, and mixed directions. What each level teaches may not change.
**Done when.** `npm run levels check` passes. A test for each level proves its lesson, for example that level 5 has a tap after which a sleeper dozes off and the level can still be solved. The report shows each level as text and the reason for its layout.

### B4 First playable version
**Goal.** Levels 1 to 10 from start to finish, online, on a real device.
**Build.** Replace the last stubs in `main.js` and `app/`. Save progress. Offer sound once. Read all reports in `docs/progress/` and handle the requests in them. Fix what does not fit between packages, with the owner's rules in mind. Add a browser test with Playwright that solves all ten levels by tapping, takes the dead end in level 7, steps back, reloads and continues. Add `docs/playtest.md`: one page for an adult, from `design.md` section 8, in Dutch and English, based on Pocket Forts' `docs/playtest/protocol.md`.
**Done when.** The browser test passes in portrait and landscape. The page is live on GitHub Pages and works in flight mode after one visit. Draw calls and triangles are measured for the fullest level and written in `docs/research.md`.

### Child test (people, not a thread)
An adult plays it on a real phone or tablet and then lets a child play, following `docs/playtest.md`. The outcome decides whether C3 and C4 start as written, or the sleepers change first.

### C1 Start, rooms and shelf
**Read.** `design.md` section 6. **Build.** `ui/home/` with the three screens. The shelf uses the toy models from A2 in one shared drawing, not forty; `render/shelf/` draws it, because `ui/` may not import `render/`. **Done when.** A child who cannot read can get from start to the next level with one tap. The back button of the device works. Forty toys on the shelf stay inside the Balanced budget.

### C2 Settings, language picker and grown-ups corner
**Read.** `design.md` section 6. **From Pocket Forts:** `src/ui/language-picker.js`, and the findings in `docs/research/settings-ux.md` and `parental-controls.md`. **Build.** `ui/settings/`. The crash-report switch is off and says in plain words what is sent. Settings that change a rule or send data sit behind the sum in words. **Done when.** Every setting works at once and survives a reload. A test proves the crash switch cannot be reached without the sum. Everything fits at 375x667 with one scroll area at most.

### C3 Four rooms, plates and ribbons
**Read.** `design.md` sections 3, 4 and 7. **Build.** Bathroom, kitchen, garden and attic, one new toy shape for each, and the final plate, ribbon and second nightcap. **Done when.** Every room stays in budget with 16 toys. Screenshots of all rooms at both sizes. In greyscale, the plate's arrow and both caps can still be read.

### C4 Levels 11 to 40
**Read.** `design.md` section 4, and the notes of the child test. **Build.** Thirty levels with `find`, chosen and adjusted by hand. **Done when.** `npm run levels check` passes with every level in its range. No two levels are the same after mirroring or turning. The first level of each room cannot go wrong. The report holds a table with chance, fewest taps and longest chain per level.

### D1 Sixteen languages
**Read.** Pocket Forts' `docs/research/languages.md` sections 5 to 7. **Build.** Add the other 14 languages to every `messages.js`. Translate from the situation, not word for word, with a short word list for toy, sleeper, chest and Pip. French and German keep a child's tone. **Done when.** A test finds no missing or extra key and no missing plural form. Screenshots of play, solved and settings in German, Arabic, Hindi and Japanese at 375x667 show no cut-off text. The report says which languages no native speaker has read.

### D2 Release check
**Build.** Read all reports in `docs/progress/` and handle what is still open. Check the whole game: all 40 levels in a browser, offline, keyboard only, calm motion, 16 languages, colour-blind view, save and restore. Remove leftover stubs. Complete the licence notices and the README with screenshots. **Done when.** The report lists what was checked, on what, and what is still unproven. `main` has not been touched.

## 3. What only the owner can do

| When | What |
| --- | --- |
| Before B4 | Turn on GitHub Pages: Settings, Pages, Source: GitHub Actions. Then Settings, Environments, `github-pages`: allow the branch `develop`, because GitHub normally allows only the default branch |
| Wave 5 | Play levels 1 to 10 on a real phone or tablet, then the child test |
| Before D2 | For crash reports: a Sentry project and its DSN as repository variable `VITE_SENTRY_DSN`. Without it the switch stays hidden and the game works normally |
| After D2 | Decide when `main` takes over the finished game from `develop` |

## 4. If something slips

- C1, C2 and D1 can ship later. The child test needs only waves 1 to 4.
- A room can be left out, because every room stands alone. Then the attic loses the mixed levels that use it.
- If the sleepers change after the child test, only A1, B1, B3 and C4 are affected.
