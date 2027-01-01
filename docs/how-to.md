# How to change the game

Where to look for the common changes, and what notices when one is half done. The rules of the game are in [design.md](design.md), how the code is split in [architecture.md](architecture.md).

## Before and after any change

```bash
npm install          # once; also turns on the pre-commit checks
npm run dev          # play while you work
npm run verify       # lint, types, dead code, tests, build, iOS 15, licences, levels
npm run e2e          # play in a browser; once: npx playwright install chromium
npm run screens      # small letters and buttons, and what axe finds, on five screens; GitHub runs it in WebKit too
```

`npm run e2e` in four parts, as CI runs it in five: `PIP_PART=1 PIP_PARTS=4 npm run e2e`. Two browser files run at once: a runner without a graphics chip draws each board in software, and with more at once a long level runs out of time. `tools/gallery.html` (through `npm run dev`) shows toys, rooms and Pip; `tools/sounds.html` plays every sound.

A change that makes a document wrong corrects it in the same push. Things that are easy to forget: 16 languages for every text, the save's fields ([architecture.md](architecture.md) section 2, "The save has one writer"), calm motion, the keyboard, and both Safari/iOS 15 and a phone on its side.

## A level

A level is data: toys, plates, jacks and holes on a grid ([`contracts.js`](../src/contracts.js), `Level`). Levels 1 to 40 are in `src/levels/room-1.js` to `room-5.js`, the others in `set-06.js` to `set-25.js`, eight to a file.

- Change one in its file, then `npm run levels show 7` and `npm run levels check`. The ranges a level must fit are in `tools/levels/ranges.mjs`; `npm run levels find -- --level 63` searches layouts.
- Look at it in the game on a small screen. A mat that reads well as text does not always read as a picture.
- Saves hold the numbers of solved levels, so never renumber. A level a child has solved stays solved.
- Tests: `tests/levels/` locks what each level teaches, `tests/core/wish.test.js` and `help.test.js` know which levels have no wish or no help.

**A new set of eight** also needs: a line in `SETS` in `src/shared/campaign.js`, the import in `src/levels/index.js`, `tests/levels/set-NN.test.js`, and a toy of its own on the shelf (`setToy` in `src/app/shelf.js`; no two toys may look the same). Tests that count 200 levels: `tests/app/new-page.test.js`, `tests/shared/campaign.test.js`.

## A toy

1. Its shape in `src/render/toys/<kind>.js`, added to `KINDS` in `kinds.js`, and its flat drawing in `src/ui/base/toy-picture.js`. `tests/render/toys/budget.test.js` holds the triangle budget.
2. If it has a rule of its own: `src/core/toys.js` and `rules.js`, then `solver.js`, `look.js`, `help.js`, `repair.js`; on the board `render/scene/acts.js`. Write the rule in [design.md](design.md) section 3 and test it in `tests/core/`.
3. Its voice in `src/audio/toy-voices.js`.
4. Where it appears: `ROOM_TOYS` or `FEAT_TOYS` in `src/app/shelf.js`; `MAT_KINDS` in `src/core/mats.js` if a child may use it on their own mat.

## A room

1. `src/render/rooms/<name>.js`, built with `createRoom` of `kit.js`, and a line in `rooms/index.js`. Only flat things go on the floor layer.
2. Its numbers in `tests/render/rooms/geometry.json`; `rooms.test.js` holds the budget.
   Its wall for the start screen in `render/land/walls-indoor.js`, or the land behind it in `walls-outdoor.js`: nothing where the name or a toy is (`render/shelf/roomView.js`), and pale behind the name. A window drawn with `windowOn` lets light in (`render/shelf/window-light.js`); a picture that only shows a view does not. `tests/render/shelf/start-room.test.js` and `start-name.test.js` hold this.
3. `src/shared/campaign.js`: the sets that play in it and its colour in `ROOM_TONES`. The same colour in `src/ui/home/home.css`; a test compares them.
4. Its name (`home.room`) and its "… is done!" line (`play.earned.done`) in 16 languages, its sign on the Rooms screen (`ui/base/icons.js`), and its picture there: a line in `tools/map-scenes.js` and in `PICTURES` of `ui/home/rooms.js`, then `npm run map -- <this checkout>` in pips-engine. Run that again when the look of a room, a wall or Pip changes.
5. Music: `ROOM_THEMES` in `src/audio/music/themes.js`. Shelf toy: `ROOM_TOYS` in `src/app/shelf.js`.

## A text

Every text on screen is a key in the `messages.js` of its `src/ui/` folder, in 16 languages. In `ui/play/`, `messages.js` holds Dutch and English and the rest is in `messages-west.js`, `-middle.js` and `-asia.js`. The words of `ui/base/`, `ui/prompts/` and `ui/settings/` are pips-engine's: change one there, or add this game's own way of saying it to `own-messages.js`. `tests/i18n/messages.test.js` fails on a missing language, key, placeholder or plural form. Pip's lines are at most six words in Dutch and English. A new lesson line is also a key in `TEACH_KEYS` (`contracts.js`). `tests/e2e/words.e2e.mjs` checks in every language, on small phones, that each word on a button or heading is whole and inside it; other words it does not see. Look at it in German, Russian and Arabic at 320x568. In French, write a normal space before ! ? : ; and inside « »: `t()` makes it one that does not break. Japanese titles break only at a space, comma or full stop, so give a long one a space between its phrases.

## A setting

1. The field in `Save`, `sanitize()` in `src/platform/store.js`, with its default. A new field needs no new save version; never raise `VERSION` on its own.
2. The control in pips-engine's `ui/settings/`: `switches.js` for one a child may change, else a `corner-*.js` part of the grown-ups corner. It is a change of the engine; `src/ui/settings/index.js` here hands it what is this game's.
3. What it does: pips-engine's `app/preferences.js`, or whoever reads it. Two open tabs: `src/app/merge-saves.js`.
4. The privacy page (`tools/privacy/`) and the question before starting again, if it keeps something about the child.
5. Tests: `tests/platform/store.test.js`, `tests/ui/settings/`; how a choice reaches the page, the sound and the board is pips-engine's test.

## A dialog

Open it with `openDialog` (`src/ui/base/dialog.js`, which is pips-engine's): backdrop, close button, Escape, focus trap. Put it on the device's back button with `openLayer` (`layer.js`). While one is open, `isDialogOpen()` holds back an update, so a grown-up's typing is safe. A grown-up's part goes behind the sum (`ui/base/gate.js`). Tests: `tests/ui/base/`, and the keyboard run in `tests/e2e/screens.e2e.mjs`.

## Pictures and icons

`npm run images` redraws the icons, the launch images, the drawings in `index.html` (all from `tools/brand/art.mjs`), and takes the pictures of the game that the manifest and the README show (`tools/brand/screenshots.mjs`).

## Code shared with Pip's Pocket Forts

These came from [Pip's Pocket Forts](https://github.com/taurgis/pips-pocket-forts) as it was on 2026-12-21 (commit `1e79bf2`) and have changed since. A fault found in one of them is worth looking for in the other game too.

| Here | Changed |
| --- | --- |
| `src/polyfills.js` | hardly |

The back button, the play limits, the updates and the crash reports came from there too, and are now pips-engine's (`platform/`).

The quality levels, the renderer, the lights, the tone curve's installer and the warm-up are now in [pips-engine](https://github.com/taurgis/pips-engine) (`look/`); a fault there is fixed in the engine. What is this game's own is in `src/render/engine/`.

## Code from pips-engine

What all Pip games share comes from [pips-engine](https://github.com/taurgis/pips-engine), pinned to a commit in `package.json`: the fox (Pip), the shapes (`render/engine/geo.js` passes them on), the toon light, the matt material and the ink shader (`render/engine/materials.js`), the sound (`audio/`: the music engine and its instruments, the composer of the garden's music, the effects player, the mixer, Pip's voice and reading aloud), the platform and app parts (`platform/`, `app/`: the loop, a lost picture, preferences, play time, installing, updates, the back button, crash reports), and the screens around the game (`ui/base/`, `ui/prompts/`, `ui/settings/`, `i18n/`: dialogs, the sum, the turn screen, the settings, the grown-ups corner and the languages; `npm run compare:screens` there says whether a screen looks different). Of the sound, here are the tunes and themes (`audio/music/`), the effects and the toy voices; a fault in how it plays is fixed in the engine, and `npm run compare:sound` there says whether anything sounds different. Of the look, here are only his key (`render/pip/extras.js`) and what the toys, the rooms and the floor need besides.

What the games share to test and to build is there too: the fakes and the rules about the code (`testing/`), the script for old browsers, the manifest and the store of the worker (`page/`), the makers of icons and pictures (`brand/`) and the sound meter (`sound/`). Here is only what this game says about itself, in `tests/`, `tools/manifest.mjs` and `tools/`. The browser tests are this game's own, because they are shared out over parts (`tests/e2e/parts.mjs`).

A change to shared code is made in the engine, by its `docs/how-to.md`. To take a newer version, change the commit in `package.json` and run `npm install`; its `npm run compare` shows whether a picture of Pip changed.
