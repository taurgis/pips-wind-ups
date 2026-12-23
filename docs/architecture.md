# Architecture

A Vite app without a backend: Three.js (WebGL2), plain ES modules, installable and offline through `vite-plugin-pwa`. Hosted on GitHub Pages at `/pips-wind-ups/`, built from the `develop` branch.

## 1. How the parts fit

```mermaid
flowchart LR
  Levels["levels/ (data)"] --> Session
  Rules["core/rules + solver"] --> Session["core/session"]
  Tap["input/"] --> Main["main.js"]
  Main --> Session
  Session -- Outcome --> Main
  Main --> Board["render/scene (plays the Outcome)"]
  Main --> Play["ui/play (HUD, Pip's lines, solved)"]
  Main --> Audio["audio/"]
  Main --> Store["platform/store"]
```

`core/` decides what happens and returns it as data, an *Outcome*. Everything else shows it. The picture never decides a rule, and the rules never wait for an animation.

## 2. Contracts

`src/contracts.js` holds these as JSDoc types, with the exact shapes of every interface below, the world units of the 3D scene and the `teach` keys; the shapes of a mat a child makes are in `src/contracts-mats.js`, because the first file is full. `npm run typecheck` holds the code to all of them. Changing one is its own small commit by the owner of the file, pushed before any code depends on it. The message names every package it affects.

```js
/** @typedef {'R'|'L'|'D'|'U'} Dir */
/** @typedef {[number, number]} Cell  column, row from the top left */

/** Level data. `at` is the rear cell; `pair` is the index of the friend; `sleep` 1 = sleeper, 2 = deep sleeper. */
/** A jack-in-the-box on a tile; `up`: it closes the road at the start. */
/** @typedef {{ at: Cell, up: boolean }} Jack */
/** @typedef {{ kind: string, at: Cell, dir: Dir, color?: number, sleep?: 1|2, pair?: number }} ToyDef */
/** @typedef {{ id: number, room: 1|2|3|4|5, cols: number, rows: number, toys: ToyDef[],
 *              plates?: { at: Cell, dir: Dir }[], jacks?: Jack[], holes?: Cell[],
 *              teach?: string, hand?: number[] }} Level */
// kind: core/toys.js says what a kind does: a train covers two cells, a frog jumps, a clock
//   wakes every sleeper as it leaves, a music box puts toys to sleep. holes: missing tiles.
// teach: message key of Pip's line at the start. hand: toys the hand points at, in order.

/** Three bitmasks, bit i = toy i: in the chest, a deep sleeper with one cap off, and put to
 *  sleep by the music box. `beat` 1: every box is the other way from its `up`. */
/** @typedef {{ gone: number, stirred: number, lulled: number, beat: 0|1 }} Position */

/** A cell of a road, and the way a toy leaves it: a plate turns it here.
 *  A frog's road holds only the tiles it lands on, each with `hop`. */
/** @typedef {{ cell: Cell, dir: Dir, hop?: true }} RoadCell */

/** What one tap did. */
/** @typedef {{ type: 'ignored' }                                       // already in the chest
 *   | { type: 'asleep', toy: number, tiles: Cell[] }                    // tiles to light up
 *   | { type: 'blocked', toy: number, by: number, jack?: number, path: RoadCell[] } // path: free cells before the bump
 *   | { type: 'drive', steps: Step[], before: Position, after: Position,
 *       solved: boolean, stuck: boolean, beat?: true }} Outcome        // beat: all boxes change after the last step
 */
// In the way is the toy `by`, or else `by` is -1 and `jack` is the index of a box that is up.

/** @typedef {{ kind: 'drive', drivers: Driver[] }                      // two drivers for friends
 *   | { kind: 'doze', toy: number, by: number, jack?: number, path: RoadCell[] }} Step */

/** `path` runs from the first cell after the toy to the edge. `wakes[].at` is the index in `path`
 *  where it happens; -1 = while still parked, as with all that an alarm clock wakes.
 *  `effect` 'cap' = a deep sleeper lost its first cap; 'lull' = the music box put `toy` to sleep. */
/** @typedef {{ toy: number, path: RoadCell[], exit: Dir,
 *              wakes: { toy: number, at: number, effect: 'awake'|'cap'|'lull' }[] }} Driver */
```

| Module | Interface |
| --- | --- |
| `core/session.js` | `createSession(level)` → `{ level, position, tap(i): Outcome, look(i): Look, undo(): Position\|null, restart(), canGo(): number[], hint(): number\|null, help(): Help\|null, stuck, solved, taps, trail }` |
| `core/solver.js` | `createSolver(compiled)` → `{ isSolvable(position), analyse(), hint(position) }` |
| `core/rules.js` | `compile(level)` (from `core/compile.js`: all that never changes, with `problems`), `play(compiled, position, i)` → Outcome, `move(compiled, position, i)` → the next position or null, `START` |
| `core/wish.js` | `createWish(compiled, wish)` → `{ judge(trail): { keys, state: 'open'\|'granted'\|'missed' }, canGrant(trail) }`. `trail`: the positions from the start to now, one per tap that made something leave |
| `core/feats.js` | `FEATS`, `createVisit(level, { own })` → `{ tapped(outcome), pointed(), granted(name), moments() }`, `earn({ set, moments, feats })` → `{ set }`, `{ feat }` or null: what a child achieved in one visit ([fun-plan.md](fun-plan.md), R1) |
| `core/look.js` | `look(compiled, position, i)` → what a finger on toy `i` shows ([design.md](design.md) section 3, "Looking first"): `{ roads, marks, tiles }`, or null for a toy in the chest. It follows the tap as far as the first drive |
| `core/help.js` | `help(compiled, position, solver)` → what Pip can ask about: `{ sleeper, by, jack?, wake, way }`, the first sleeper that the solver's way out sends off, with the two looks of his questions; null when nobody sleeps or the position cannot be solved |
| `core/mats.js` | A mat a child made: `MAT_PLACES` (6), `MAT_SIZES` (4x5, 5x6), `MAT_KINDS` (robot, mouse, train), at most `MOST_MAT_TOYS` (10) and `MOST_MAT_SLEEPERS` (3), `MAT_COLOURS`, `MAT_TURNS`. `cleanMat(any)` → the mat with only what is known, or null (also without a toy). `turned(mat, i)` → toy `i` after one tap that turns it, `turnsOf(mat, i)` → every other way taps can bring it to, `withToy(mat, i, toy)` |
| `core/repair.js` | `advise(mat)` → `{ ok: true }`, `{ turn, at, dir }`, `{ remove }`, or null for an empty mat ([fun-plan.md](fun-plan.md), F6a) |
| `core/toys.js` | `lengthOf(kind)`, `jumps(kind)`, `wakesAll(kind)`, `lulls(kind)`: what the rules know about a kind of toy; the board and the level tools ask here too |
| `render/engine/Engine.js` | `createEngine(canvas, { quality })` → `{ canvas, renderer, scene, camera, preset, width, height, resize(), setQuality(preset), setBackground(color), render(lively), dispose() }`, and `nextLevel()`: the board calls it in `load` before it builds, the one moment at which automatic quality may go up |
| `render/scene/BoardScene.js` | `createBoard(engine)` → `{ load(level, position, room), arrive(newRoom): Promise<void>, play(outcome, onCue): Promise<void>, show(position, canGo), pick(x, y): number, screenOf(toy\|[col, row]\|'pip'\|'chest'\|'bed'\|'surprise0'…'surprise2'): {x, y}, setCalm(bool), setQuality(preset), setInsets(insets), portrait(kind, color, background, hat), hat(i), tossHat(i), party(), prepare(level, position, canGo, room, card), nod(i, place), look(view), pipMood(mood, toy), update(dt), lively, calm, stir(seconds), dispose() }`. `show` cancels a running `play`. `arrive` pops the toys of the level just loaded onto the mat (`scene/arrive.js`); a `play`, `show` or `load` ends it at once. `look(view)` draws a `Look` (`scene/road-lights.js`: two meshes, none without a view); `load`, `play` and `show` take it away. The real board adds `mark(way)` and `marked` for the keyboard |
| `render/shelf/ShelfView.js` | `createShelfView(canvas)` → `{ show(places), showPip(toys), pick(x, y): key \| null, floor, dance(key), setCalm(bool), update(dt), lively, resize(), dispose() }`. The shelf's planks are part of the page (`ui/home/`); `places()` says where each toy stands and is asked again after a resize. `showPip` is the start screen in the same canvas: Pip with up to three toys, placed by `startLayout.js` (beside him, or in a row before him where that draws him larger). The first time, the toys are prepared in small steps once Pip is up, one shape or one mesh a picture (`startToys.js`, with `render/scene/prepare.js`), and show when all are ready: they neither delay him nor make the screen hitch. `floor` is where the page has to put the foot of the wall |
| `input/TapInput.js` | `createTapInput(canvas, board, { onTap(i), onLook(i) })` → `{ setEnabled(bool), release(), dispose() }`. `onLook` when a finger lands on a toy or the marker moves (-1: none), `onTap` when it lifts there. `release` forgets the fingers that are down |
| `ui/play/index.js` | `createPlayUi(root, { onUndo, onRestart, onNext, onAgain, onChange, onHome, onShelf, onReadAloud, canReadAloud, leftHanded, getHint, getHelp, onLight, onPip, onMoreTime, locate, onPipSay })` → `{ start(level, resumed), looking(on), sync({ inChest, total, canUndo, stuck }), tapped(toy, type), wish(view), pipSaysAfter(key, mood), pipAt(point), busy(bool), hold(bool), solved({ isNew, last, rest, earned, prize, wish, own }), update(dt), close() }`. `rest` is `'limit'`, `'break'` or null; `onMoreTime(granted)` asks a grown-up's sum. `coach.js` there decides when Pip helps: `getHelp` for what he asks, `onLight(view)` to light it, `getHint` for the hand |
| `app/wish-play.js` | `createWishPlay({ board, guard })` → `{ offer(level), open(level, wanted), on, canGrant(trail), view(trail), show(trail), cheer(outcome), moment }`: the wish of the level being played. `offer` is what Again shows; `ui/play/wish.js` draws the strip from a `WishView` |
| `app/make.js` | `createMake({ root, canvas, board, audio, reader, roomFor, game, back, loop, state, taps, allow, onLeave })` → `{ open(), close(), timeUp(), relayout(), running }`: the screens of a child's own mats ([fun-plan.md](fun-plan.md), F6b). What a tap does to the mat is in `app/make-mat.js`, which tile a finger means in `app/make-touch.js` |
| `ui/make` | `createMakeUi(root, callbacks)` → `{ list(shown), editor(shown), picture(name, node), tool(name), glow(name), mat(shown), tiles(spots, size), say(line), point(point), insets(base), hide(), close() }` |
| `app/finale.js` | `createFinale({ board, ui, sfx, guard })` → `{ frame(), night, end(), prize(earned, nextRoom), bedtime(earned) }`: the end of a tidied room |
| `app/mat-lights.js` | `createMatLights({ board, still, guard })` → `{ show(), look(toy), ask(view), unmark(), clear() }`: what is lit while nothing plays. A finger or the keyboard's marker goes before Pip's question |
| `ui/home`, `ui/settings` | `createHome(root, callbacks)`, `createSettings(callbacks)` → `{ open(name), close() }`; settings also takes `open('grownups', { part })`, which asks the sum and opens that part of the corner (`time`, `game`, `saves`, `access`, `about`). Both get `onLayer(kind, onBack)` for the device's back button, home gets `onMats()`, `onSfx(name)` and `onLanguage()` and has `refresh()` for the start screen and `syncSound()` for its sound button (which asks about sound until that is answered), and settings gets `onExtraTime()`, `hasVoice()`, `onVoices(fn)`, `onSfx(name)`, `installWay()`, `offlineReady()`, `onInstall()` and `onInstallChange(fn)` |
| `audio/index.js` | `createAudio()` → `{ unlock(), setMuted(bool), setVolumes({master, music, sfx}), scene('menu'\|1..10), sfx(name, { kind, count, total, keep, then }), pipSay(text, mood), suspend(), resume() }`. `kind`: the toy whose voice `drive` and `wind` carry (`jack`: the box, on `bump`). `count`, `total`: toys in the chest before this `chest`, and in the level. `pipSay` waits its turn behind a `doze`, `snore`, `stuck` or `solved`; `undo`, `button` and `scene` drop a waiting line. `keep`: play it when the context wakes, within a second (an answer to a tap). `then`: `{ text, mood }` that Pip says after the effect. Muting stops a line that is being read |
| `audio/read-aloud.js` | `createReader({ getLocale, isEnabled, isMuted })` → `{ canSpeak(): boolean, silenced(): boolean, hasVoice(): boolean, onVoices(fn), speak(text), stop() }`. `hasVoice` is `canSpeak` without the switches; `silenced`: it would read, but the sound is off |
| `platform/store.js` | `loadStore()` → plain save object, `saveStore(save)`, `exportSave()`, `importSave(text)` → `{ status: 'ok'\|'invalid'\|'storage_failed', save? }`, `storageWorks()`, `resetProgress(save)`, `readStored()` → `{ text, save }`, `watchStore(onWrite)` |
| `platform/buzz.js` | `buzz(ms)`: a short vibration where the browser can (never on an iPhone or iPad) |
| `platform/install.js` | `createInstall({ win, nav })` → `{ way(): 'prompt'\|'ios'\|'browser'\|'installed', offlineReady(), ask(), onChange(fn) }`. Make it at the start of `boot()`: it holds back the browser's offer to install |
| `platform/play-limits.js` | `addPlayTime(save, seconds)`, `grantExtraTime(save)` → the new `playToday`; `finishLevel(save)` → `{ playToday, rest: 'limit'\|'break'\|null }`. None changes the save |
| `app/state.js` | `createState(parts, hooks)` → `{ save, apply(), change(patch), solved(levelId, moments), emptiedOwn(moments), keepMat(place, mat), keep(patch), store(), replace(save) }`. `solved` stores the level and the one thing it earned, and returns `{ isNew, earned }`; `emptiedOwn` is the same for a mat of the child's own, without a level number. `keepMat` stores a mat in one of the six places of `save.mats` (null or no toy: emptied) and returns false for one that `cleanMat` refuses |
| `shared/campaign.js` | `LEVELS_PER_SET`, `SETS_PER_PAGE`, `SETS` (room, rhythm and light of all 25 sets), `setCount(levels)` (the sets the screens show: whole pages that have a level), `ROOM_TONES`, `setOf(level)`, `placeInSet(level)`, `levelAt(set, place)`, `roomOfSet(set)`, `roomOf(level)` |
| `shared/play-time.js` | `LIMIT_CHOICES`, `BREAK_CHOICES`, `EXTRA_MINUTES`, `localDay()`, `today(save)`, `minutesToday(save)`, `limitReached(save)`. None changes the save |
| `shared/settings.js` | `QUALITY_PRESETS`, `QUALITY_CHOICES`, `DEFAULT_VOLUMES` |
| `shared/pace.js` | `createPace()` → `{ reset(now), frame(now, { lively, calm }) }`: seconds since the last picture, or null when none is due; `createTicker(fps)` → `{ due(now), reset() }`; `REST_FPS` |
| `i18n/index.js` | `t(key, vars?)`, `setLocale(id)`, `detectLocale()`, `registerMessages(namespace, byLocale)` |

**The save has one writer.** Only `app/state.js` calls `saveStore` (a reset and an import are written by `store.js` itself), and a test says so. `change` stores and shows a choice at once; `keep` holds what changes often, such as play time, until `store()`.

**Volumes.** `save.mix` is `{ master, music, sfx }`: everything, music, and effects with Pip's chirps. Each is a slider position from 0 to 1, as in Pip's Pocket Forts (a screen that shows 0 to 10 converts). It starts at `DEFAULT_VOLUMES` (`shared/settings.js`). A screen reads `save.mix` and writes it whole with `change({ mix })`; `app/preferences.js` hands it to `audio.setVolumes`, and `audio/mixer.js` cubes each position and multiplies it by the level of its bus. The field `volumes` of older saves is not read.

**Two tabs, one save.** `store.js` says when another tab has written (`watchStore`), and `state.js` also looks before every write. It takes the other save over whole and lays on top only what this tab has not stored yet (`app/merge-saves.js`): newly solved levels, new clever moments and counted play time add up, a mat changed here wins its own place only, and a reset or an import there is not undone here.

**Never raise the save's `VERSION` on its own.** Code that is still open in another tab, or cached on a device, reads another version as no save and writes over it. A new format goes under a new key (`pip-wind-ups.v2`), read once from the old one, which stays where it is. A new field needs no new version, but an older version that is still open drops it when it writes.

**Sets and rooms.** A set is eight level numbers in a row, tidied when all eight are solved; a room is the scenery. `SETS` says which room each set is played in, and a room may come back, so code that means a place in the game uses the set. The rooms screen shows one page of five sets at a time (`ui/home/rooms.js`); how many there are follows from the number of levels (`setCount`).

**The card after a level** is put together in `ui/play/card.js` from parts in files of their own: the achievement (`earned.js`), a break or a used-up day (`card-rest.js`), the buttons (`card-actions.js`, with the two mats of a choice and the wish on Again), and where the card stands (`card-place.js`). `app/shelf.js` says which toy an achievement gives, and what the shelf shows of a save: the tidied sets follow from `solved`, the clever moments from `feats`, the toys from before from `kept`.

**Which mats are open** is worked out from `solved` alone, in `ui/home/progress.js` (`openLevels`, `chooseMats`; the rule is in [design.md](design.md)), so the save holds nothing for it. The start screen, the rooms and `app/warm-up.js` read it there. After a level `app/onward.js` says where Next leads and which other mat there is; `main.js` hands `app/game.js` every solved level with the result of `solved` for that. `ui/base/mini-mat.js` draws a mat in small as SVG from its level data, for the card, the rooms and the list of own mats.

**A mat of one's own** (F6b) is a level that is in no list. `app/make.js` loads it on the board as it is being made, with a button of `ui/make` over every tile for the keyboard and a screen reader; a finger goes through to the canvas. To play it, `game.playOwn({ level, emptied, leave })` in `app/game.js` runs the ordinary play screen on it: `level.own` keeps it out of `solved`, out of the level that is kept for Play and out of the stuck check before the first tap; `emptied(moments)` is `state.emptiedOwn`, and `leave` goes back to changing it. Its `id` is below 1, a new one for each go.

**The end of a tidied room** (F5) is not that card with something added. `ui/play/room-end.js` makes a card that the style sheet puts at an edge; `covers()` says how much of the screen it takes, and `app/game.js` gives that to `board.setInsets`, so the mat, the chest and Pip move clear of it. `board.goodNight(toy)` (`render/scene/bedtime.js`) brings the toy from the chest to sleep on the mat. The evening itself is one flat layer in `ui/play/play.css` (`.play-dusk`, centred on `screenOf('bed')`), and `.home--evening` on the start screen; `app/evening.js` remembers until Play that it is evening. Real evening light exists since V-B (`roomFor(room, 2)`, below), but the end of a room does not use it yet: that takes a change in `goodNight` and dropping `evening()`.

**Surprises in the tidied room** (F5b). A room marks three of the things it puts down with `surprise(sound, move, shapes)` (`render/rooms/surprise.js`); they are merged into the furniture like the rest, and the mesh notes which corners are theirs (`userData.things`). `goodNight` gives each a mesh of its own (`render/scene/extras/surprises.js`) and sinks its corners in the furniture under the floor until the next `load` or `show`, so during a level they cost nothing and at the end one draw call each, plus one for the ink line and one for the shadow where the quality draws them. The board listens for the finger itself and only then (`pickThing` in `scene/picking.js`); `pick` stays about toys. The camera keeps the three things in view at the end of a room, so the mat is drawn a little smaller there. Their sounds come to `onCue` of `goodNight`, which `app/cues.js` hands to `sfx` by name, so `app/` needs nothing for them.

`play()` reports cues (`wind`, `drive`, `bump`, `wake`, `cap`, `doze`, `snore`, `chest` with `step`) as they happen, and `app/` turns them into sounds, and each landing into a buzz unless calm motion is on (`app/cues.js`). `stuck` is true when the new position cannot be solved. `play()` resolves as soon as the toys have left the mat: they drive along its edge to the chest on their own (`render/scene/rim.js`), and only when nothing is left to tap (solved or stuck) does it wait for them. A `chest` cue comes as a toy lands, also after the next tap. While `play` runs, `app/game.js` keeps up to three next taps and lets `nod(i, place)` light each one's tiles. While it is still, `app/game.js` gives `board.look` the `session.look` of the toy under a finger or the marker.

**The four later toys on the board** (L4). `acts.js` plays what the Outcome says; `hop.js` holds the frog's jumps, `spells.js` what the alarm clock and the music box do to others, `boxes.js` the jacks-in-the-box while a level is played, and `props.js` puts them on the mat with the plates and ribbons. The boxes run on their own clock and not on the timeline, so `play` does not wait for them and a `show` of the position they are on their way to lets them finish. Who sleeps comes from the position (`toy.sleep` and `lulled`). The notes and the "!" share one mesh, since a music box wakes nobody, so the board stays at its number of draw calls; the boxes are counted with the toys.

**Pip** (`render/pip/`) is one skinned mesh and its ink line, 22 bones, his key among them. `gestures.js` says in plain numbers what each pose and fidget wants, `motion.js` gets him there with springs, hops, blinks and eyes that lead the head (neither uses Three.js), and `Pip.js` hangs the bones on it, keeping his paws planted with two bones an arm. `extras.js` holds what only this game's Pip has, his key. The same files make Pip in the other Pip games, so change them there too. Where he looks is the board's to say: `watch(toy)` in `render/scene/companion.js` follows the tapped toy, each toy that drives off and the toy of a hint, and lets go a moment after it has come to rest. 3,578 triangles on Balanced (the old, stiff one had 3,242), drawn again for the shadow and, without lids, cheeks and mouth, for the ink line; draw calls as before. Moving him costs about 0.02 ms a picture (measured in a cloud session, not on a device). The first Pip takes about half as long again to make as the old, stiff one; `pipShapes` makes him in parts should a screen need that.

**Only what moves is drawn.** While something moves or has just changed the board is drawn on every frame of the screen; otherwise 30 times a second, and in calm motion not at all (`shared/pace.js`, asked by `app/loop.js` and by the start screen). The board knows by itself about tweens (`timeline`), sparks and dust, tile lights, a toy that hops at rest, lands or drives along the edge, or a party hat in the air (`cast.moving`), a box that changes or wobbles (`boxes.moving`), Pip's timed poses and whatever he does too fast for that (a leap, the start of a pose, the first four seconds of his cheering: `busy` in `render/pip/motion.js`), and about what its own interface changes. **Any other movement calls `board.stir(seconds)`** (inside `render/scene/`, the function `stir`), or it runs at 30 pictures a second at most and stands still in calm motion. Ask for no longer than the movement lasts. Shadows follow every full-rate picture and are otherwise redrawn ten times a second (`render/engine/Engine.js`). Only full-rate pictures feed the watch that lowers and raises the quality.

Sound names for `sfx`: `wind`, `drive`, `chest` (with `count` and `total` for the tune), `bump`, `wake`, `cap`, `doze`, `snore`, `stuck`, `undo`, `solved`, `button`, and for the things of a tidied room `quack`, `squeak`, `boing`, `flutter`, `tune`, `ding`, `click`, `knock`, `blub`, `rustle` (`audio/surprise-sounds.js`). The toys' voices are in `audio/toy-voices.js`. `app/button-sound.js` gives every `.btn` the `button` sound, except those listed there.

## 3. Folders and owners

A package edits only its own rows. A0 creates every module in the table as a small working stub with the interface above, so later packages fill in files and rarely add wiring.

| Path | Contents | Owner |
| --- | --- | --- |
| `index.html`, `package.json`, `vite.config.js`, `.github/`, `.githooks/`, lint configs, `public/`, `src/polyfills.js`, `tools/lint-rules/`, `tools/compat-lint.mjs`, `tools/check-licenses.mjs`, `tools/license/`, `tests/tooling/`, `tests/helpers/` | Shell and tooling | A0 |
| `src/contracts.js`, `src/contracts-mats.js`, `src/main.js`, `src/app/` | Types, wiring, screen state and frame loop | A0, then B4, then D2 |
| `src/ui/base/` | Colours, buttons, dialog shell, safe areas, focus, the sum for grown-ups (`gate.js`) | A0 |
| `src/ui/prompts/` | "Pip is tired" and the crash-report question over the start screen | B4, then D2 |
| `tests/e2e/`, `docs/playtest.md` | The browser test (`npm run e2e`) and the child test sheet | B4, then D2 |
| `src/i18n/` | Lookup, detection, plurals, list of languages | A0 |
| `src/shared/`, `tests/shared/` | Facts that more than one part needs: sets and rooms, play limits, setting names and defaults | fix CS4 |
| `tools/brand/`, `ui/base/brand.js` | The drawing of the game: Pip with his key, the name and their colours. `npm run images` writes the icons, the launch images and the drawings in `index.html` from `art.mjs`; screens point at those drawings. A test fails when they differ | fix ST-S3 |
| `tools/privacy/` | The privacy page: its texts, and the build step that makes `privacy.html` with only what that build does (no crash reports without a DSN) | fix LEG-1 |
| `src/core/`, `tools/levels.mjs`, `tools/levels/` | Rules, solver, session, level checker and finder | A1 |
| `src/render/engine/`, `src/render/toys/`, `src/render/pip/`, `src/render/rooms/playroom.js`, `tools/gallery.html` | Renderer, materials, quality, models | A2 |
| `src/platform/` | Save, offline, play limits, crash reports | A3 |
| `src/audio/`, `tools/sounds.html`, `tools/sound-levels.mjs` | Music, effects, Pip's voice, read-aloud, the loudness meter | A4 |
| `src/render/scene/`, `src/input/` | Board, animation of outcomes, camera, tapping | B1 |
| `src/ui/play/` | HUD, bubble, hand, solved card | B2 |
| `src/ui/make/` | Own mats: the list of places and the screen around the mat | F6b |
| `src/levels/index.js`, `room-1.js`, `room-2.js` levels 9-10 | Levels 1-10 | B3 |
| `src/ui/home/`, `src/render/shelf/` | Start, rooms, shelf | C1 |
| `src/ui/settings/` | Settings, language picker, grown-ups corner | C2 |
| `src/render/rooms/` (other rooms and `index.js`), `src/render/toys/` (new shapes), `src/render/scene/extras/` | Four rooms, plates, ribbons | C3 |
| `src/levels/room-2.js` to `room-5.js` | Levels 11-40 | C4 |
| `src/levels/set-06.js` to `set-25.js`, `tests/levels/set-NN.test.js` | Levels 41-200, one set of eight per file. The game reads a page once `index.js` imports it | L7a to L7d |
| `docs/progress/XX.md` | Report of package XX | Package XX |
| `messages.js` in every `src/ui/*` folder | Texts. The feature's owner writes nl and en | D1 adds the other 14 |

Tests live beside this layout in `tests/<same folder>/` and belong to the same owner.

**Rooms.** Every room, the playroom included, is made by `createRoom` in `render/rooms/kit.js` from its mat colours, what lies flat and what stands on the floor. `render/rooms/anchors.js` puts the chest and Pip in the same place in all of them. A new room's picture is a file in `render/rooms/`, a line in `render/rooms/index.js` and its numbers in `tests/render/rooms/geometry.json`; which sets play in it, and its colour on the screens, are in `shared/campaign.js` (the colour also in `ui/home/home.css`, which a test compares). The board, the card after a level and the shelf get their lights from `render/engine/lights.js` and their colour curve from `render/engine/tone.js`. Battery saver leaves out the fill light and has a brighter sky instead. The floor of a room has a shader of its own (`floorMaterial` in `render/engine/materials.js`): the same toon light, worked out at the corners instead of at every pixel, which is exact on a flat face. So only flat things belong in `ground`.

**A room gets its light** when it is built (`render/rooms/light.js`). A child comes into a room up to three times (`light` of a set in `shared/campaign.js`, `visitOf(levelId)`): by day, in the evening and in the morning (`VISITS` in `render/rooms/kit.js`). `createRoom` builds all three from one description; `props` gets the visit as its fourth argument and puts two or three other things down, and the floor stays the same. `roomFor(number, visit)` asks for one. Each is its own room object, so the board builds it anew; `main.js` hands `app/game.js` and `app/warm-up.js` a `roomFor` that takes the level. `LIGHTS` holds the values per time of day: the light near the mat and far from it, what a window adds (sun by day, the moon in the evening) and where the pool of light ends. `outdoor: true` (the garden, the pond, the fairground) leaves the window out. The floor looks up one texture of 128 x 128 (light, and soft shade under the mat and the furniture), which goes when the room goes; furniture carries the light in its vertex colours; toys and Pip take none. Nothing is painted during play. By day, Battery saver paints nothing: its floor has no lookup (frame time, [report](progress/visual-V-B.md)). A new room may not hold more triangles than the largest of rooms 1 to 5 on any preset (`tests/render/rooms/rooms.test.js`); on Battery saver a rounded `box` costs nine times a `slab`, which `eased` in `render/rooms/bits.js` takes care of.

**A room stays from level to level.** The board builds it again only when the room object or an argument of `build` (columns, rows, quality, missing tiles) changes (`render/scene/scenery.js`). So nothing may change a room after `build`, and `build` may use nothing else: another light is another room object. The background is set on every load.

**A shaped mat** is the same room built with its missing tiles (`build(cols, rows, preset, holes)`): `render/rooms/shaped.js` draws the edge round whatever tiles are there, and a hole with tiles all round it shows the floor in shade.

**The first level is prepared behind the start screen.** `app/warm-up.js` runs the steps of `board.prepare` for the level that Play opens, one after each frame: the room, the level, then for each mesh its program and a first picture of it alone in one pixel, shadow apart (`render/scene/prepare.js`), and the same for the card's picture. The engine and the board are themselves made in the first two of these steps, or by the tap on Play if that comes first, so the start screen does not wait for them; `app/preferences.js` hands a new board the choices applied before it (`applyToBoard`). A tap on Play stops the preparation, and `load` does what is left. The steps draw with `renderer.render`, not `engine.render`, so the quality watch does not count them. No step may block for more than about 50 ms at normal speed. What `load` leaves visible is prepared by itself; what only appears later, like sparks and tile lights, is not.

**Import rules,** checked by a test from A0: `core/` imports only `core/`. `levels/` imports nothing outside `levels/`. `shared/` imports only `shared/`, has no DOM and no `Math.random()`, and every other part but `core/`, `levels/` and `i18n/` may use it. `render/`, `ui/`, `audio/` and `platform/` do not import each other; `ui/` may use only `i18n/`, `ui/base/`, `shared/` and the types in `contracts.js` and `contracts-mats.js`. Only `main.js` and `app/` import everything.

**Checks.** `npm run verify` is what a push must pass. Besides the tests and the build:

- `typecheck` reads the JSDoc types of `src/` with TypeScript, not strict. Nothing is TypeScript and nothing is compiled by it; `src/types.d.ts` holds the names the build and the browser add. A cast in a comment (`/** @type {X} */ (value)`) keeps the parentheses in the bundle when `value` is a `?.` chain; `// @ts-expect-error` with a reason does not.
- `deadcode` runs fallow twice and fails on anything it finds: with the tests as starting points, and with `--production` without them. An export that only a test or a tool uses says `@internal` in its comment, and `tests/tooling/internal.test.js` checks that one does use it.
- `lint` stops at a complexity of 25 in `src/`.

**Screens** do not read each other's classes, texts or page settings, and a test fails when one does (`tests/tooling/imports.test.js`). `ui/base/` answers what they need to know (`isDialogOpen()`, `isCalm()`, `deviceIsCalm()`), holds every drawing (`icons.js`), and puts a dialog on the back button (`openLayer()` in `layer.js`). The rest they are told by `app/`.

**Messages.** Each feature has one `messages.js` with `export default { nl: {…}, en: {…}, … }`, one block per language, and registers it under its own name. Where that would pass 400 lines (`ui/play/`, `ui/settings/`), `messages.js` holds Dutch and English and takes the others from `messages-west.js`, `messages-middle.js` and `messages-asia.js`. All languages are bundled: the texts are small, and loading them separately caused missing-text bugs in Pocket Forts.

## 4. Budgets

The floor is Safari/iOS 15 on an iPad Air 2.

| Quality | Draw calls | Triangles per frame | Triangles per toy | Pixel ratio | Shadows, ink lines |
| --- | --- | --- | --- | --- | --- |
| High | 80 | 200,000 | 3,000 | up to 2 | both |
| Balanced | 60 | 100,000 | 1,500 | up to 2 (1.5 on an old device), at most 1.2 million pixels | shadows; ink on toys and Pip only |
| Battery saver | 40 | 40,000 | 700 | up to 1, at most 0.8 million pixels | neither |

These counts include the shadow and ink passes, for the fullest level. They are workload limits; frame rate on a real device is still unmeasured.

**Automatic quality** (`render/engine/quality.js`). "Auto" starts at Balanced on phones and tablets, High on a strong computer and Battery saver on a very weak one. While playing it steps down when two windows of 3 seconds stay under 26 frames a second. At a level load, and only then, it climbs one step after four windows in a row at 57 or more; the climbed quality has to stay at 50, or it goes back. After any step down it does not climb again in that visit. An **old** device (iOS 15 or older, or a screen 320 px wide) never climbs above Balanced and draws it at up to 1.5 pixels per CSS pixel. A quality a grown-up chose does not move. An installed web app on an iPad may name no version; there, the lack of what Safari 16 added marks it as old.

**Music.** The notes of the instruments are computed by the game into buffers, at most 6 MB for a theme (`tests/audio/instruments.test.js`). They are built a few ms at a time, only when no `sfx` or `scene` call came for 2 s, and until then the live voice plays. A new movement that makes no sound does not hold the building back. There are eleven themes. Ten play one of six written tunes (`audio/music/tunes.js`, where a note is corrected), arranged by `song.js` and varied by `lines.js`; the garden's is made up by `composer.js`. A new room that is the sibling of an old one (`sibling` in `themes.js`: pond and bathroom, clockmaker and playroom, toy shop and kitchen, bedroom and attic) plays its tune with the second lead first.

The example level is far over budget: 242 draw calls and 243,000 triangles with 13 toys. Two causes: each toy is 9 to 16 separate meshes, and models are always at the highest detail. Use one merged body per kind, drawn as instances, with keys, eyes, caps, cushions and chevrons as shared instanced parts. A per-vertex tint mask keeps wheels and faces their own colour while the body takes the toy's colour.

Stop drawing when the page is hidden or a dialog covers the board, and draw no more often than section 2 says under "Only what moves is drawn".

**A phone on its side** (landscape, at most 500 px high) has the buttons at the sides, so the mat gets the height: `--hud-side` in `ui/base/variables.css`.

**Look shared with the Pip series** (`ui/base/`). Ink `#173f45`. Headings, numbers and large buttons use Bricolage Grotesque (`--display`, `fonts.css`): its Latin and extended Latin files, stored with the game. All other text, and every text in Russian, Arabic, Hindi, Chinese, Japanese and Korean, uses the device's own font. A button sinks and springs back. The focus ring is ink with a yellow edge and shows from the first key press.

**Touch.** On a 375x667 screen a 5x7 mat must have tiles at least 60 px wide and 50 px high; on 320x568, 50 by 42. The example reached 56 by 47 because its buttons and speech bubble took too much height, so Pip's bubble sits beside him and the bottom bar is one row. A tap picks the toy under the finger; if there is none, the nearest toy within 0.6 of a tile. It never jumps to another toy because that one can go. Buttons are at least 64 px, and nothing is smaller than 44 px.

**Size.** First download at most 1.5 MB compressed, crash-report code excluded.

## 5. Traps already found

- **Shared origin.** Both games run on `taurgis.github.io`. They share `localStorage`, so the key here is `pip-wind-ups.v1`, with `pip-wind-ups.v1.backup`.
- **Manifest id.** A relative `id` is resolved against the origin, not the folder. Pocket Forts uses `./`, which by that rule means the bare origin. Use `id: '/pips-wind-ups/'` here, or a browser may take both games for the same app.
- **Updates.** A new version is applied only while the app is hidden with no level and no dialog open, or when someone taps Update on the start screen. A reload that was started while hidden but comes due when the app is visible again is held back.
- **Safari storage.** A site that is not on the home screen can lose its data after seven days of Safari use without a visit. The home-screen app has its own counter. Keep the backup function, and mention installing in the grown-ups corner.
- **Installing.** Only a grown-up is offered it (game part of the corner). On iOS the installed app starts with empty storage and no offline files, so the steps name the backup and one start with internet. The words are Pocket Forts'; change them in both games.
- **Speech on iOS.** Speech must start inside the tap itself. Some devices have no voice of their own for a language, only none or an online one (`localService: false`, never used: it would send the line to a server); then the button is hidden.
- **Ink line.** A shape that gets an ink line must come out of `merge()` (`render/engine/geo.js`), which adds `inkNormal`, and must not be turned afterwards: the attribute would stay as it was.
- **Model faces.** `tube()` in Pocket Forts' `animal-geo.js` was built inside out, which makes tails look like ink blots. The fix is [pull request 92](https://github.com/taurgis/pips-pocket-forts/pull/92) there; take that version.
- **CI.** Runs on Node 22. Time limits in tests run only on a local machine, because shared runners are several times slower and vary a lot.
