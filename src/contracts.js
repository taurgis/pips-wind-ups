/**
 * @file Shared types and conventions (docs/architecture.md section 2).
 * The types are JSDoc only, and `npm run typecheck` holds the code to them. Use them in a comment:
 * `@param {import("./contracts.js").Level} level`
 */

/* ---------------------------------------------------------------- level data */

/** @typedef {'R'|'L'|'D'|'U'} Dir */
/** @typedef {[number, number]} Cell  column, row from the top left */

/** Level data. `at` is the rear cell; `pair` is the index of the friend; `sleep` 1 = sleeper, 2 = deep sleeper.
 *  `color` is an index into the toy palette; without it a toy has the colour of its kind. */
/** @typedef {{ kind: string, at: Cell, dir: Dir, color?: number, sleep?: 1|2, pair?: number }} ToyDef */
/** A jack-in-the-box on a tile. It is no toy and never leaves. `up`: it closes the road at the start. */
/** @typedef {{ at: Cell, up: boolean }} Jack */
/** A second goal on the mat. `toy` home within `keys` taps that make something leave, or one tap
 *  that sends `parade` toys; in both the mat can still be emptied afterwards. core/wish.js judges it. */
/** @typedef {{ toy: number, keys: number, parade?: undefined } | { parade: number, toy?: undefined, keys?: undefined }} Wish */
/** `keys`: how many are left, or null for a parade, which has none. */
/** @typedef {{ keys: number|null, state: 'open'|'granted'|'missed' }} WishState */
/** A wish on Again. `count`: its keys, or the toys of a parade; `picture`: the toy with its hat. */
/** @typedef {{ kind: 'first'|'parade', count: number, picture: HTMLElement | null }} WishOffer */
/** While it is on. `left`: keys left (null: parade). `fresh`: the last drive missed it. */
/** @typedef {WishOffer & { left: number|null, state: WishState['state'], fresh: boolean }} WishView */
/** `room` is the scenery; which set of eight plays in which room is in shared/campaign.js.
 *  `dots`: how far a child has to look ahead. 1: the level cannot go wrong; 2: looking one tap
 *  ahead always wins; 3: that is not enough. Every level of the game has it. */
/** @typedef {{ id: number, room: number, cols: number, rows: number, toys: ToyDef[],
 *              plates?: { at: Cell, dir: Dir }[], jacks?: Jack[], holes?: Cell[],
 *              teach?: string, hand?: number[], dots?: 1|2|3, wish?: Wish }} Level */
// kind: core/toys.js says what a kind does. A train covers two cells; a 'frog' jumps,
//   a 'clock' wakes every sleeper as it leaves, a 'music' box puts toys to sleep.
// jacks: a box that is up blocks the road. After every tap that makes something leave, all change.
// holes: missing tiles of a shaped mat. A road ends where the mat ends, also in the middle.
// teach: message key of Pip's line at the start, one of TEACH_KEYS. hand: toys the hand points at, in order.

/** Every `teach` key. `ui/play/messages.js` holds a text for each. */
export const TEACH_KEYS = Object.freeze([
  'play.teach.tap', // level 1: tap a toy with a chevron
  'play.teach.bump', // level 2: a blocked toy bumps
  'play.teach.look', // level 3: look for the first one
  'play.teach.wake', // level 4: drive past the sleeper
  'play.teach.doze', // level 5: a sleeper can doze off again
  'play.teach.two', // level 6: two sleepers
  'play.teach.careful', // levels 7, 8, 10: the order matters
  'play.teach.chain', // level 9: one tap, three toys
  'play.teach.plate', // level 17: a plate turns a toy
  'play.teach.pair', // level 25: friends leave together
  'play.teach.deep', // level 33: a deep sleeper needs two visits
  'play.teach.frog', 'play.teach.clock', 'play.teach.music', 'play.teach.jack', // levels 41, 57, 89, 113
]);

/* ---------------------------------------------------------------- the rules */

/** Position. `gone`, `stirred` and `lulled` are bitmasks, bit i = toy i: in the chest; a deep
 *  sleeper with one cap off; put to sleep by the music box, and a sleeper until it leaves.
 *  `beat` 1: every box is the other way from its `up`. */
/** @typedef {{ gone: number, stirred: number, lulled: number, beat: 0|1 }} Position */

/** A cell of a road, and the way a toy leaves it: a plate turns it here.
 *  A frog's road holds only the tiles it lands on, each with `hop`. */
/** @typedef {{ cell: Cell, dir: Dir, hop?: true }} RoadCell */

/** What one tap did. What is in the way is the toy `by`, or else `by` is -1 and `jack` is the
 *  index in `level.jacks` of a box that is up. */
/** @typedef {{ type: 'ignored' }                                       // already in the chest
 *   | { type: 'asleep', toy: number, tiles: Cell[] }                    // tiles to light up
 *   | { type: 'blocked', toy: number, by: number, jack?: number, path: RoadCell[] } // path: free cells before the bump
 *   | { type: 'drive', steps: Step[], before: Position, after: Position,
 *       solved: boolean, stuck: boolean, beat?: true }} Outcome        // beat: all boxes change after the last step
 */

/** @typedef {{ kind: 'drive', drivers: Driver[] }                      // two drivers for friends
 *   | { kind: 'doze', toy: number, by: number, jack?: number, path: RoadCell[], drivers?: undefined }} Step */
/** @typedef {Extract<Outcome, { type: 'drive' }>} DriveOutcome */

/** `path` runs from the first cell after the toy to the edge. `wakes[].at` is the index in `path`
 *  where it happens; -1 = while still parked, as with all that an alarm clock wakes.
 *  `effect` 'cap' = a deep sleeper lost its first cap; 'lull' = the music box put `toy` to sleep. */
/** @typedef {{ toy: number, path: RoadCell[], exit: Dir,
 *              wakes: { toy: number, at: number, effect: 'awake'|'cap'|'lull' }[] }} Driver */

/** A road of a look, from toy `toy`. `stop` is the first tile that is taken, by the toy `by`, or with
 *  `by` -1 by the box `jack`. Without `stop` the road is clear and `exit` is the way off the mat.
 *  `sleeper`: the road of a toy that is asleep. */
/** @typedef {{ toy: number, path: RoadCell[], by: number, jack?: number, stop?: Cell, exit?: Dir,
 *              sleeper?: true }} LookRoad */

/** What a finger on a toy shows, facts only (core/look.js). `roads`: the toy's own first, then its
 *  friend's, then one of each sleeper that the first drive wakes. `marks`: what that drive does to
 *  whom; on a sleeper under the finger, what the next toy that passes would do to it. `tiles`:
 *  where a toy has to pass to reach the sleeper under the finger. */
/** @typedef {{ roads: LookRoad[], marks: { toy: number, effect: 'awake'|'cap'|'lull' }[],
 *              tiles: Cell[] }} Look */

/** What Pip can ask about (core/help.js, docs/fun-plan.md F2b): the first sleeper that a way out of this position sends off, and
 *  what is in its way now: the toy `by`, or with `by` -1 the box `jack`, or nothing. `wake` lights the sleeper and where a toy has to pass, `way` its road. */
/** @typedef {{ sleeper: number, by: number, jack?: number, wake: Look, way: Look }} Help */

/** `trail`: the positions from the start to now, one per tap that made something leave. */
/** @typedef {{
 *   level: Level, position: Position, readonly trail: Position[],
 *   tap(i: number): Outcome,
 *   look(i: number): Look | null,
 *   undo(): Position | null,
 *   restart(): void,
 *   canGo(): number[],
 *   hint(): number | null,
 *   help(): Help | null,
 *   readonly stuck: boolean, readonly solved: boolean, readonly taps: number, readonly path: number[]
 * }} Session */
/** A half-played level as it is saved (app/kept-level.js). @typedef {{ level: number, taps: number[], wished: boolean, seen: { stuck: boolean, slept: boolean, pointed: boolean, wished: string[] } }} Halfway */

/* ---------------------------------------------------------------- the picture */

/**
 * World units, shared by rooms, toys, Pip and the board: one tile is 1 x 1.
 * Cell [c, r] has its centre at x = c - (cols - 1) / 2, z = r - (rows - 1) / 2.
 * y = 0 is the surface of the mat. Dir 'R' is +x, 'D' is +z (towards the camera).
 * The chest and Pip stand below the mat, on the +z side.
 */

/** @typedef {'high'|'balanced'|'saver'} QualityPreset */

/** Made by `render/engine/Engine.js`: `createEngine(canvas, { quality })`. `compile()`: all programs of the scene. */
/** @typedef {{
 *   canvas: HTMLCanvasElement, renderer: any, scene: any, camera: any,
 *   readonly preset: QualityPreset, readonly beat: number, readonly width: number, readonly height: number,
 *   resize(): void, setQuality(preset: QualityPreset): void,
 *   setBackground(color: number): void, render(lively?: boolean): void, dispose(): void, compile?(): Promise<unknown>, setPlace?(place: any): void, setExtraClear?(on: boolean): void
 * }} Engine */
// render: `lively` false is a picture at the resting rate. Only lively ones feed the automatic
// quality watch, and shadows are redrawn on each of them, but only ten times a second otherwise.

/** A room. `build` returns a THREE.Object3D (at most two meshes) in world units; `holes`: missing tiles. `anchors`: where the chest and Pip stand. `mist`: how its surroundings step back. */ /** @typedef {{ background: number, build(cols: number, rows: number, preset: QualityPreset, holes?: Cell[], beside?: -1|0|1): any,
 *              anchors?(cols: number, rows: number, beside?: -1|0|1): any, around?(preset: QualityPreset, stage: any): Generator<undefined, any>, mist?: any, life?: 'garden'|'pond'|null }} Room */
/** What a toy of a room that came back wears, on the shelf; without it it is plain. @typedef {'spots'|'stripes'} Finish */

/** Space in CSS pixels that the buttons take, which the camera keeps free. `beside`: the buttons stand at the sides, so the chest and Pip stand beside the mat, Pip at the right (1) or the left (-1). @typedef {{ top: number, right: number, bottom: number, left: number, beside?: -1|0|1 }} Insets */

/** A point in viewport CSS pixels (like `event.clientX` / `clientY`). @typedef {{ x: number, y: number }} Point */

/** Moments the board reports while it plays, so that sound stays in step with the picture. */
/** @typedef {'wind'|'drive'|'bump'|'wake'|'cap'|'doze'|'snore'|'chest'} Cue */

/**
 * Made by `render/scene/BoardScene.js`: `createBoard(engine)`.
 * `play` resolves when the next tap can be played: the toys have left the mat, and may still
 * drive along its edge to the chest. When nothing is left to tap (solved or stuck) it waits for
 * them. `onCue('chest', { step })` comes as a toy lands, also after a later `play` began: the
 * toys in the chest before it are those gone before this tap plus `step`.
 * `show` snaps to a position at once: it cancels a running `play`, whose promise then resolves.
 * A toy on its way to the chest drives on, unless the position puts it back on the mat.
 * `pick` returns the toy under a viewport point, or -1 (`landing`: a finger coming down reaches further on a
 * small screen). `mark` moves the keyboard marker one toy that way, or puts it on a toy (null: away); it and `marked` say which.
 * `portrait` returns a picture of a toy for the solved card, or null; `background` is the
 * colour behind it, paper without one; with `hat` it wears a party hat. `hat(i)` puts one on toy
 * `i` (-1: none) until `load`; `tossHat(i)` throws it up, or with calm leaves it on. `party` bursts more and larger stars, for what a
 * child achieved, on top of those of any won level. `answers`: a thing of a tidied room takes a tap at that point.
 * `nod` answers a tap that has to wait for its turn: the toy's tiles light up. `place` 1 is next.
 * `look` draws what a finger sees until it is called again; null takes it away, as do `load`,
 * `play` and `show`.
 * `arrive` pops the toys of the level that has just loaded onto the mat, within 0.45 s; in a new
 * room Pip jumps once. It resolves when they stand, at once with calm motion, and also when a
 * `play`, `show` or `load` cuts it short: the toys then stand at once.
 * `prepare` does ahead what `load` and the first pictures of a level need, while something
 * else covers the board: run its steps one at a time, waiting for what a step returns.
 * `card` is the toy of the card after that level. A `load` may come between any two steps.
 * `lively` is true while something moves or has just changed: every frame is drawn then.
 * Otherwise it is 30 pictures a second, and none when `calm`, so nothing else may move.
 * `stir` asks for every frame for some seconds (one without an argument). `toy` of `pipMood` is the hint's.
 * `goodNight` ends a tidied room: the toy comes out of the chest, hops to the 'bed' on the empty
 * mat, yawns and falls asleep, and Pip waves. With calm it is asleep at once. `load` takes it away.
 * Until `load`, the three things at `screenOf('surprise0'..'2')` answer a tap: they move unless calm, and `onCue` gets their sound.
 */
/** @typedef {{
 *   load(level: Level, position: Position, room: Room): void,
 *   play(outcome: Outcome, onCue?: (cue: Cue, detail?: { step?: number, toy?: number }) => void): Promise<void>,
 *   show(position: Position, canGo: number[]): void,
 *   pick(x: number, y: number, landing?: boolean): number, mark(way: number[] | number | null): number, readonly marked: number,
 *   screenOf(what: number | Cell | 'pip' | 'chest' | 'bed' | `surprise${number}`): Point,
 *   setCalm(calm: boolean): void, setExtraClear(on: boolean): void,
 *   setQuality(preset: QualityPreset): void,
 *   setInsets(insets: Insets): void,
 *   portrait(kind: string, color?: number, background?: string, hat?: boolean, finish?: Finish): HTMLElement | null,
 *   hat(i: number): void,
 *   tossHat(i: number): void,
 *   party(): void, answers(x: number, y: number): boolean,
 *   goodNight(toy: { kind: string, color: number, finish?: Finish }, onCue?: (cue: Cue | SurpriseSound) => void): Promise<void>,
 *   nod(i: number, place?: number): void,
 *   arrive(newRoom?: boolean): Promise<void>,
 *   look(view: Look | null): void,
 *   prepare(level: Level, position: Position, canGo: number[], room: Room,
 *           card: { kind: string, color?: number, finish?: Finish }): Iterable<() => unknown>,
 *   pipMood(mood: PipMood, toy?: number): void,
 *   update(dt: number): void,
 *   readonly lively: boolean, readonly calm: boolean, stir(seconds?: number): void,
 *   dispose(): void
 * }} Board */

/**
 * Made by `input/TapInput.js`: `createTapInput(canvas, board, { onTap(i), onLook(i), onMiss(x, y) })`.
 * A finger that lands on a toy calls `onLook` with it and taps when it lifts there; -1: no toy
 * is looked at any more. `release` forgets the fingers that are down: lifting them does nothing.
 * After `rest`, for a mat that has just opened, a finger does nothing for half a second (`fresh`). */
/** @typedef {{ setEnabled(on: boolean): void, release(): void, rest(): void, fresh: boolean, dispose(): void }} TapInput */

/** The room behind Pip on the start screen; `visit` as `visitOf` says, `evening` after a tidied room. @typedef {{ number: number, visit: number, evening: boolean }} StartRoom */

/**
 * The toys of the shelf, and Pip, drawn in one canvas. Made by `render/shelf/ShelfView.js`:
 * `createShelfView(canvas)`. `ui/home` gets it through a callback, because `ui/` may not import `render/`.
 * The planks are part of the page; the page says where each toy stands. `show` takes a function
 * that returns those places in CSS pixels of the canvas, and calls it again after every resize.
 * `showPip` is the start screen: Pip on his rug with up to three toys beside or before him.
 * There the scene places everything itself. `at` says which of those toys is at a point of the
 * canvas (null: Pip's part), and `floor` is how far down the canvas, in CSS pixels, the floor
 * meets the wall behind him. A `StartRoom` is drawn once behind him, on a canvas that may be the whole screen
 * (`resize` says which part is Pip's). `lost`: the browser took the canvas away. `redraw`: after a hidden page.
 * `act` winds up the toy with that key, or without one Pip jumps. Battery saver has no window light.
 */
/** @typedef {{ x: number, y: number, width: number, height: number }} Box */
/** A toy that stands in `box`, or Pip. @typedef {{ key: string, box: Box, kind?: string, color?: number, finish?: Finish, pip?: true }} ShelfSpot */
/**
 * One toy of the shelf. `key` is `set:<n>`, a name from core/feats.js or `level:<n>`; `tone` is
 * the colour behind it, `line` what it was for in the language on screen, `set` a tidied room's set.
 */
/** @typedef {{ key: string, kind: string, color: number, finish?: Finish, tone: string, line?: string, set?: number }} ShelfToy */
/** The tidied sets, the clever moments, the toys from before, the first set that is not tidied yet
 *  (null after the last), and the key of the one earned last. */
/** @typedef {{ rooms: ShelfToy[], moments: ShelfToy[], before: (ShelfToy & { level: number })[],
 *              next: number | null, newest: string | null }} ShelfPage */
/** A toy of the start screen; the first is the one that stands out. @typedef {{ key: string, kind: string, color: number, finish?: Finish }} FrontToy */ /** @typedef {{
 *   showPip(toys?: FrontToy[], room?: StartRoom): void, show(places: () => ShelfSpot[]): void, act(key?: string): void,
 *   at(x: number, y: number): string | null, readonly floor: number,
 *   setCalm(calm: boolean): void, update(dt: number): void, resize(part?: Box | null): void, dispose(): void,
 *   setQuality(choice: string): void, readonly lively: boolean, readonly lost: boolean, redraw(): void, release(): void
 * }} ShelfView */

/* ---------------------------------------------------------------- the screens */

/** @typedef {'talk'|'cheer'|'point'|'oops'|'tired'} PipMood */

/** What a solved level brought the child, never more than one: a set of eight that is now
 *  tidied, or the first time of a clever moment (a name from core/feats.js). */
/** @typedef {{ set: number, feat?: undefined } | { feat: string, set?: undefined }} Earned */
/** The toy an achievement puts on the shelf, as the card shows it. `line` is a message key.
 *  `nextRoom` is set for a tidied room with a room after it; its card has no picture. */
/** @typedef {{ picture: HTMLElement | null, line: string, nextRoom: number | null }} Prize */

/** What follows a solved level: today's time is used up, it is time for a short break, or neither. */
/** @typedef {'limit'|'break'|null} Rest */

/**
 * Made by `ui/play/index.js`: `createPlayUi(root, callbacks)`.
 * The play screen decides when Pip helps, in three steps: it asks `getHelp` what to ask about,
 * has `onLight` draw it on the mat (null takes it away), and only then asks `getHint` for a toy
 * and `locate` for its place. `onPip` runs on every tap on Pip; `looking` says that a finger
 * rests on a toy. `start` with `resumed` leaves the lesson's line out: the level goes on.
 * `onMoreTime` asks a grown-up's sum; `granted` runs only after the right answer, with the time
 * added. `pipSaysAfter` says a line once, after a dead end or a first-time hint has had its turn.
 * `onOther` opens the other mat of the card after a level (`solved` with a `choice`).
 * `solved` with a `wish` offers it on Again. `wish` shows the one that is on; it follows `sync`.
 */
/** @typedef {{
 *   onUndo(): void, onRestart(): void, onNext(): void, onAgain(): void, onHome(): void,
 *   onShelf(): void,
 *   onOther?(): void, onChange?(): void,
 *   onReadAloud(text: string): void,
 *   canReadAloud(): boolean,
 *   readingSilenced?(): boolean, onSoundOn?(): void,
 *   leftHanded(): boolean,
 *   getHint(): number | null,
 *   getHelp?(): Help | null,
 *   onLight?(view: Look | null): void,
 *   onPip?(): void,
 *   onMoreTime(granted: () => void): void,
 *   locate(what: number | 'pip' | 'chest' | [number, number]): Point,
 *   onPipSay?(text: string, mood: PipMood): void
 * }} PlayCallbacks */

/** Two open mats after a level: the one Next opens, and one passed over or ahead. Null when only one is open. */
/** @typedef {{ next: Level, other: Level }} MatChoice */

/** @typedef {{
 *   start(level: Level, resumed?: boolean): void,
 *   looking?(on: boolean): void,
 *   sync(state: { inChest: number, total: number, canUndo: boolean, stuck: boolean, asleep?: boolean }): void,
 *   tapped(toy: number, type: Outcome['type']): void,
 *   pipSaysAfter(key: string, mood?: PipMood): void,
 *   pipAt(point: Point): void,
 *   covers(): Partial<Insets> | null,       // what the card of a tidied room takes of the screen
 *   evening(point: Point): void,            // dusk, with a warm light around `point`
 *   busy(playing: boolean): void,
 *   hold(held: boolean): void,              // the toys are still arriving: no hand and no line yet
 *   solved(result: { isNew: boolean, last: boolean, rest: Rest, own?: boolean,
 *                    earned: Earned|null, prize: Prize|null, choice?: MatChoice|null,
 *                    wish?: WishOffer|null }): void,
 *   wish?(view: WishView | null): void,
 *   update(dt: number): void,
 *   close(): void
 * }} PlayUi */

/**
 * Made by `ui/home/index.js`: `createHome(root, callbacks)`; `open('start'|'rooms'|'shelf')`.
 * `refresh` draws the start screen again if it is the one showing. `syncSound` draws its
 * sound button again, which asks about sound until `soundChosen` is true.
 * `onLayer` puts a screen on the device's back button: `onBack` runs when it is
 * pressed, and the returned function takes the screen off when the game closes it.
 */
/** @typedef {{
 *   getState(): { solved: number[], muted: boolean, soundChosen: boolean, updateReady: boolean,
 *                 levels: Level[], shelf: ShelfPage, evening: boolean, quality?: string },
 *   onPlay(levelId: number): void,
 *   onSettings(): void, onMats?(): void,
 *   onLanguage(): void,
 *   onSound(muted: boolean): void,
 *   onUpdate(): void,
 *   onSfx(name: SoundName, detail?: { kind?: string }): void,
 *   onReadAloud(text: string): void,
 *   canReadAloud(): boolean,
 *   onLayer(kind: string, onBack: () => void): () => void,
 *   createShelfView(canvas: HTMLCanvasElement): ShelfView
 * }} HomeCallbacks */

/**
 * Made by `ui/settings/index.js`: `createSettings(callbacks)`: the dialogs go on the body;; `open('settings'|'grownups'|'language')`, where
 * `language` is the picker alone and a choice closes it. `grownups` asks the sum first, and closing
 * that leaves nothing open. `open('grownups', { part })` opens one part of the corner:
 * 'time' (the default), 'game', 'saves', 'access' or 'about'.
 * `onChange` takes the save fields to replace, and applies and stores them at once.
 * `onExtraTime` adds play time for today, for behind the sum when the limit is reached.
 * `onImport` says `invalid` for a text that is not a copy and `storage_failed` for a copy
 * that the browser would not store. `storageWorks` is false when progress is not being kept.
 * `hasVoice` says whether the device can read the language on screen aloud, and `onVoices`
 * tells when that may have changed. `onSfx` lets a volume be heard.
 * `installWay` is how a grown-up can put the game on this device, `onInstall` shows the
 * browser's own question (for 'prompt' only), `offlineReady` is true once the game plays
 * without internet, and `onInstallChange` tells when either may have changed.
 * The dialog itself is already on the back button; `onLayer` is for screens inside it.
 */
/** @typedef {{
 *   getSave(): import('./platform/store.js').Save,
 *   onChange(patch: Partial<import('./platform/store.js').Save>): void,
 *   onReset(): void,
 *   onExport(): string,
 *   onImport(text: string): 'ok'|'invalid'|'storage_failed',
 *   storageWorks(): boolean,
 *   crashAvailable(): boolean,
 *   onExtraTime(): void,
 *   hasVoice(): boolean,
 *   onVoices(listener: () => void): void,
 *   onSfx(name: SoundName): void,
 *   installWay(): InstallWay,
 *   offlineReady(): boolean,
 *   onInstall(): void,
 *   onInstallChange(listener: () => void): void,
 *   onLayer(kind: string, onBack: () => void): () => void,
 *   onClose(): void
 * }} SettingsCallbacks */

/**
 * How the game can be put on this device, as `platform/install.js` sees it: the browser
 * offered to ('prompt'), by hand in the share menu ('ios'), by the browser's own menu
 * if it can ('browser'), or it is already there ('installed').
 */
/** @typedef {'prompt'|'ios'|'browser'|'installed'} InstallWay */

/** @typedef {{ open(name: string, options?: { part?: string }): void, close(): void }} Screen */

/* ---------------------------------------------------------------- sound */

/** The things of a tidied room (F5b). @typedef {'quack'|'squeak'|'boing'|'flutter'|'tune'|'ding'|'click'|'knock'|'blub'|'rustle'} SurpriseSound */
/** @typedef {'wind'|'drive'|'chest'|'bump'|'wake'|'cap'|'doze'|'snore'|'stuck'|'undo'|'solved'|'tick'|'button'|SurpriseSound} SoundName */

/**
 * Made by `audio/index.js`: `createAudio()`. `scene` is 'menu' or a room number.
 * `sfx`: `kind` is the toy whose own voice `wind` and `drive` carry ('jack' adds the box's
 * to `bump`). For `chest`, `count` toys are in the chest already, of `total`.
 */
/** @typedef {{
 *   unlock(): void, setMuted(muted: boolean): void,
 *   setVolumes(volumes: { master: number, music: number, sfx: number }): void,
 *   scene(name: 'menu'|number): void,
 *   sfx(name: SoundName, detail?: { kind?: string, count?: number, total?: number, keep?: boolean,
 *       then?: { text: string, mood?: PipMood } }): void,
 *   pipSay(text: string, mood?: PipMood): void,
 *   suspend(): void, resume(): void
 * }} Audio */

/**
 * Made by pips-engine's `audio/read-aloud.js`: `createReader({ getLocale, isEnabled, isMuted })`.
 * `hasVoice` is `canSpeak` without the switches: the device has a voice for the language.
 * `silenced`: a line would be read, but the game's sound is off.
 */
/** @typedef {{
 *   canSpeak(): boolean, silenced(): boolean, hasVoice(): boolean, onVoices(listener: () => void): void,
 *   speak(text: string): void, stop(): void
 * }} Reader */
