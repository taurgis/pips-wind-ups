# Audit: start screen

From opening the page to the first level, compared with Pip's Pocket Forts. Audit only; no game code was changed.

Wind-Ups at `82073a9`, Pocket Forts at `f685ff0`, both as a production build in headless Chromium with a software renderer, on 2026-12-22. Eight sizes from 320x568 to 1280x800, first visit and returning player, and all 16 languages at six phone sizes for the sound question.

Pictures and scripts are in the project files, folder `wind-ups-audit-start/`: `nu-naast-forts.png` (now, both games), `geluidsvraag-ligt-over-knoppen.png` (finding 1), `voorstel.png` and `voorstel-talen.png` (a mock-up of S1 injected into the real page), `app-iconen.png`, `card.cjs` (measures finding 1) and `proto.cjs` (the mock-up).

## In short

The route is good and must stay: one large button, one tap to the first level, no reading needed. What is weak is the first impression. The sound question makes Pip small and covers buttons, a tablet on its side is mostly empty, no toy is visible, and nothing but the fox's colours says that this game and Pocket Forts belong together.

## What should be the same in both games

| Element | Pocket Forts now | Wind-Ups now | Rule for the series |
| --- | --- | --- | --- |
| Pip | Orange fox, turquoise scarf | The same, in 3D, with a key | Always on the loading screen, the start screen and the app icon. Fur and scarf colours never change |
| Name | Emblem and display font (Bricolage Grotesque) | Plain heading in the device's font | Same lettering, with an emblem of the game itself |
| Loading | Emblem, Pip, name, bar | A bare ring | Emblem, Pip, name, something moving |
| Top row | Language, sound, settings last, as icon buttons | Small text buttons at the bottom | Same place, same order, same icons |
| Settings icon | Gear | Sliders | Gear |
| Play | Large, triangle first, second line says which level | Large, triangle first, no second line | Large, triangle first, level on the second line |
| Buttons | Dark edge, round corners, solid shadow that presses in | The same | Already right |
| Sound | Off at first, one friendly invitation | The same | Already right |

Since ST-S1 (`4465066`) the top row, the gear and the level on Play are as in the rule, and DS1 (`f27a056`) gave headings the series' font. Since ST-S3 (`f033dcc`) the loading screen, the name and the app icon are as in the rule too. The "Wind-Ups now" column is the state at 82073a9.

## What stays Wind-Ups' own

- The warm playroom, navy ink and yellow Play button. Pocket Forts keeps teal ink and its turquoise button. The yellow is also what Pocket Forts' own `docs/visual-direction.md` prescribes for primary buttons.
- A large 3D Pip. Pocket Forts shows a live battle there; a board playing itself here would give puzzles away.
- Few words. Do not copy the slogan, the paragraph, the feature row or the "How to play" button.
- The toy shelf and the rooms.

## Findings, most valuable first

Size: S is under an hour of work for a thread, M a few hours. Everything is measured or seen unless marked *inferred*.

### 1. The sound question covers buttons and shrinks Pip
**Fixed** in `4465066` (ST-S1): the card is gone and the question stands in the speaker button. Pip's area on a first visit is 214 px at 320x568 and 293 px at 375x667, and nothing overlaps in 16 languages. The text is `home.askSound`, because a feature may not use another's texts. The text below is the state at 82073a9.

**Evidence.** The card is laid over the page with a fixed 118 px reserved for it.

| Size | Languages with a fault | What happens |
| --- | --- | --- |
| 320x568 | pl, tr, id, ru, ja, ko | In pl, tr, id, ru and ja the question runs under its own "Yes" button. In ja the card covers 43 of the 44 px of Sound and Settings, in ko 19 px |
| 667x375 | es, it, pl, tr, id, ru, ko | The card covers part of the Shelf button, up to 42 px |
| 844x390 | it, pl, id, ru | The same, up to 13 px |
| 360x640, 375x667, 390x844 | none | |

Pip's area on a first visit is 129 px high at 320x568 (231 px for a returning player), 209 at 375x667 (311) and 229 at 1024x768 (331). So he is smallest when a child meets him. The same question also stands twice on the page: the card, and a "Sound on" button with a crossed-out speaker, where the word is the action and the drawing is the state.

**Fix.** Drop the card. Put the question inside the speaker button in the top row: icon plus the existing text `prompts.sound`. A tap means yes; tapping Play means no, as `onPlay` in `menus.js` already does. After an answer it is an icon only. It is part of the layout, so it cannot cover anything. The mock-up had no overlap or cut-off text in 16 languages at 320x568 and 667x375, and Pip's area became 219 px at 320x568.
**Files.** `ui/home/start.js`, `home.css`, `index.js` (`makeRoom` and the observer go), `ui/prompts/index.js`, `prompts.css`, `app/menus.js`, `tests/e2e/play.e2e.mjs`. **Size** M. **Risk** medium: the browser test clicks the card.

### 2. A tablet on its side wastes most of the screen
**Fixed** in `4465066` (ST-S1): every landscape screen has the two columns; Pip's area is 736 px at 1024x768 and 768 px at 1280x800. The text below is the state at 82073a9.

**Evidence.** At 1024x768 everything stands in one narrow column with empty sides; Pip gets 229 or 331 px of 768. The two-column layout exists, but only below 500 px high (`home.css` line 112). Pocket Forts uses the width. An iPad is a target device.
**Fix.** Use the two columns for every landscape screen: Pip left over the full height, name and buttons right. In the mock-up Pip's area becomes 736 px. Keep the name on one line.
**Files.** `ui/home/home.css`. **Size** S. **Risk** low. Check 1280x800 too.

### 3. The start screen does not show the game
**Fixed** in `91a6f82` (ST-S2): three toys on the rug and the room behind Pip, in its colour. The toy earned last comes first, then the latest of the shelf and the toys from before; a new player sees robot, mouse and train. In a narrow, high picture (a tablet or a phone on its side) the toys stand in a row before Pip, so that he stays large. The text below is the state at 82073a9.

**Evidence.** A flat beige page with a fox. No toy, chest or room, so a child cannot see what the game is about. The page looks the same for a new player and for one with 12 toys, while Pocket Forts shows its islands and how far you are.
**Fix.** Two parts, both without text:
- **Toys beside Pip.** Three toys on the rug: the last three the child won, or a robot, mouse and train on a first visit. (Since 2026-12-22 a toy comes only for a real achievement: DS4 in `docs/fun-plan.md`. Take the last three on the new shelf, filled up with toys from before and then with these three.) `shelfScene.js` already has the toy batch and `fitToy`; give `showPip` a list of toys. A tap winds that toy up, as on the shelf.
- **A room behind him.** Wall, skirting line and floor in plain CSS, in the colour of the room the child is in (`--tone` of `home-room--1` to `--5` exists).

**Files.** `render/shelf/shelfScene.js`, `ui/home/index.js`, `stage.js`, `home.css`, `contracts.js` (`showPip`), `docs/architecture.md`, `tests/render/shelf/shelf.test.js`. **Size** M. **Risk** medium: keep toys clear of Pip's tail and jump, stay inside the Balanced budget (60 draw calls), and `pick` must tell Pip from a toy.

### 4. Nothing before or around the name says "Pip"
**Fixed** in `f033dcc` (ST-S3). The name is drawn in capitals, as Pocket Forts writes its own, and the loading screen shows Pip with his key (the app icon) instead of the key alone. The head is in `tools/brand/art.mjs`, the drawing on screens in `ui/base/brand.js`, not in `ui/home/wordmark.js`. The text below is the state at 82073a9.

**Evidence.** Loading is a ring on beige, without name or fox, and it cuts off hard. Pocket Forts shows its emblem, Pip, the name and a bar, and fades in 0.35 s. The name in Wind-Ups is a plain `h1` in the device's font, so it differs per device and even per language: Japanese and Korean gave it other letters in my run. The ring kept turning with "reduce motion" on.
**Fix.** One wordmark as an inline SVG with the letters as outlines: a small "Pip's" above a large "Wind-Ups" in Bricolage Grotesque at weight 850, with Pocket Forts' yellow line under it and the wind-up key as emblem. Outlines mean no font to download. The name is the same in all 16 languages, so no translation. Use it on the start screen (keep the `h1` with its text for screen readers) and on the loading screen, where Pip's head sits under a turning key. Pip's head can come from the `pip-fox` symbol in Pocket Forts' `index.html` (MIT, same author). Stop the key with `prefers-reduced-motion`, fade out in 0.3 s except with calm motion.
**Files.** `index.html`, new `ui/home/wordmark.js`, `ui/home/start.js`, `home.css`, one line in `main.js`. **Size** M. **Risk** low. Keep the ids `loading` and `unsupported`: `tools/compat-lint.mjs` checks them. The font is under the OFL; check whether a line in the notices is wanted.

### 5. Play does not say where you are
**Fixed** in `4465066` (ST-S1): a second line with the room's drawing and `home.level`; with everything solved the door and no line. Rooms 6 to 10 have no drawing yet (`level-plan.md` L5 and L6). The text below is the state at 82073a9.

**Evidence.** "Play" reads the same at level 1, at level 13 and with everything solved, where it opens the rooms instead. Pocket Forts has a second line on the button.
**Fix.** A second line with the existing key `home.level` ("Level 13"), present in all 16 languages, and the small icon of the room (`room1` to `room5` in `icons.js`, since CS2 `ui/base/icons.js`). With everything solved: no line, and the door icon instead of the triangle.
**Files.** `ui/home/start.js`, `home.css`. **Size** S. **Risk** low.

### 6. No way to the languages from the start screen
**Fixed** in `4465066` (ST-S1): a globe at the start of the top row, with the language's own name on tablets. It opens the picker alone (`open('language')`) and a choice returns to the start screen. Its name is `home.language`. The text below is the state at 82073a9.

**Evidence.** The language follows the device, and an unsupported one (Swedish tested) gives English. Changing it takes Settings, Language, tile. Someone who cannot read the current language has to guess the sliders icon first. Pocket Forts has a globe with the language's own name on tablets and hides it on phones.
**Fix.** A globe button at the start of the top row at every size, with the language's own name beside it on tablets. It opens the picker directly, and a choice returns to the start screen. Accessible name: the existing `settings.language`.
**Files.** `ui/home/start.js`, `home.css`, `app/menus.js`, `contracts.js`, `ui/settings/index.js` (`open('language')`; today `open` only knows `grownups`, and `up()` after a choice leads to the settings page). **Size** S to M. **Risk** low, but it touches a file of the settings topic.

### 7. Settings and sound look different from Pocket Forts
**Fixed** in `4465066` (ST-S1): globe at the start, speaker and Pocket Forts' gear at the end, 56 px and 64 px on tablets. The speaker has `aria-pressed`. Update has its own button under Rooms and Shelf. The text below is the state at 82073a9.

**Evidence.** Sliders instead of a gear, text buttons at the bottom instead of icons at the top. They are 44 px high on every size, also on a tablet where all other buttons grow; `docs/architecture.md` says buttons are at least 64 px and nothing is under 44.
**Fix.** Top row: globe at the start, speaker and gear at the end, 56 px, on tablets 64 px. The speaker shows the state, with `aria-pressed`. The words stay as accessible names. Copy the gear from Pocket Forts (`icon-settings`). Update keeps its own labelled button under Rooms and Shelf, only when there is one.
**Files.** `ui/home/start.js`, `icons.js` (since CS2 `ui/base/icons.js`), `home.css`. **Size** S, part of finding 1. **Risk** low.

### 8. The rug under Pip is cut off
**Fixed** in `157afcf` (ST-S1), as described below, with a test that the rug lies inside the canvas. It moved here from S2, because the new layout showed the cut edge on more sizes. The text below is the state at 82073a9.

**Evidence.** Its lower edge is a straight line wherever height is the limit, clearest on a phone on its side. `placePip` keeps 0.2 under his feet, but the rug reaches 0.8 x sin(0.33) = 0.26.
**Fix.** Keep 0.28 under his feet and raise `PIP_SIZE.height` by 0.08, so the room for his jump stays.
**Files.** `render/shelf/shelfScene.js`. **Size** S. **Risk** low. Add a test that the rug lies inside the canvas.

### 9. A blue ring around Play before anyone touched anything
**Fixed** in `f27a056` (DS1), for the whole game: the ring shows from the first key press (`ui/base/focus-ring.js`), so `ui/home/` needs no change for it. It is now ink with a yellow edge. The text below is the state at 82073a9.

**Evidence.** The game puts the focus on Play when it opens, and Chromium then draws the keyboard ring. It is gone after the first touch. *Inferred:* Safari does the same. Pocket Forts has it around its headline.
**Fix.** Keep the focus, because the keyboard test needs it. Hide the ring on the start screen until the first `keydown`, with a class on the start screen that `ui/home/index.js` removes. The ring must appear at once on the first key press.
**Files.** `ui/home/index.js`, `home.css`. **Size** S. **Risk** low.

### 10. Pip is silent when you tap him
**Fixed** in `91a6f82` (ST-S2): a tap plays `wind`, also with calm motion. The text below is the state at 82073a9.

**Evidence.** He jumps, without a sound (`index.js` line 89 only calls `dance`). Toys on the shelf do make their sound. With calm motion a tap does nothing at all.
**Fix.** Call `callbacks.onSfx('wind')` as well, also with calm motion.
**Files.** `ui/home/index.js`. **Size** S. **Risk** none. Combine with finding 3.

### 11. The app icon shows no Pip
**Fixed** in `f033dcc` (with PWA-4): Pip with his scarf and the key above his head, on mint. The text below is the state at 82073a9.

**Evidence.** Pocket Forts' icon has Pip's head in front of a fort; Wind-Ups' has only a yellow key on mint. Side by side on a home screen they do not look related.
**Fix.** The same Pip head in front of the key, on the mint ground. Same place and size as in Pocket Forts, and inside the safe zone of the maskable version.
**Files.** `public/favicon.svg`, `public/icons/*`. **Size** S. **Risk** low. These files belong to the PWA topic; the drawing from finding 4 can be reused.

### 12. The start-up error is bare
**Fixed** in `f033dcc` (ST-S3): Pip with his key stands above the text, also on the "needs an update" and "could not load" screens. The text below is the state at 82073a9.

**Evidence.** With WebGL blocked on the page there is one line of text and a Reload button. Pocket Forts shows its emblem and a real heading.
**Fix.** Put the emblem with Pip's head above the text. No new text.
**Files.** `ui/base/notice.js`, `base.css`. **Size** S. **Risk** low. Lowest priority: few will see it.

## Leave as it is

- One tap from start to level 1, with the hand already pointing. Better than Pocket Forts.
- The start is quick. With 1.6 Mbit/s and a four times slower processor, the start screen came after 2.3 s, in Pocket Forts after 6.1 s. One run each, so an indication only. Keep the wordmark and drawings small.
- One button that continues where the child was, and progress shown by toys instead of numbers or stars.
- No install button or banner on the start screen; the PWA audit decides about that.
- Asking about sound once. After a tap on Play without an answer the game stays silent and does not ask again. That follows the owner's choice of one friendly invitation, and the speaker stays in sight.

## Fix packages

Order: S1, then S2 and S3 side by side. S2 and S3 share only `home.css` and one line in `start.js`; whoever is second rebases.

### S1 Layout and top row (findings 1, 2, 5, 6, 7, 9)
1. Top row in `start.js`: globe; then speaker and gear, in a container that keeps the class `home-row` with the gear as second button. `tests/e2e/` found the settings by `.home-row .btn:nth-child(2)`; since code structure fix CS1 (`d490b40`) it uses `data-key="settings"`, so keep that name and the class is free.
2. While `soundChosen` is false the speaker carries `prompts.sound` as text, on paper colour with a gentle wiggle (none with calm motion). Not yellow, unlike the mock-up: only Play is yellow. `HomeCallbacks.getState()` needs `soundChosen`.
3. Remove `sound` and `closeSound` from `ui/prompts/`, their CSS, `has-question`, and the observer in `ui/home/index.js`. Remove `prompts.yes` and `prompts.no` in all languages if nothing uses them any more.
4. Landscape at every height: two columns, Pip left over the full height. Portrait stays one column.
5. Second line on Play. Globe opens the picker and returns to the start screen.
6. In `play.e2e.mjs`, wait for and tap the new speaker button; keep the check that sound is asked only once.

**Done when.** No button or text overlaps or is cut off in 16 languages at 320x568, 375x667, 667x375, 844x390, 768x1024 and 1024x768, first visit and returning (`card.cjs` and `proto.cjs` show how to measure). Pip's area on a first visit is at least 210 px at 320x568 and 290 px at 375x667. Arabic mirrors the row. `npm run verify` and `npm run e2e` are green.

### S2 Pip's corner of the room (findings 3, 8, 10)
Toys on the rug, room colours behind, rug inside the canvas, sound on a tap. **Done when.** A new player sees robot, mouse and train, a player with 12 levels their last three toys. Every toy can be tapped and none hides Pip at the six sizes above. Draw calls are counted in a test and stay inside Balanced. Calm motion keeps everything still.

### S3 One family (findings 4, 11, 12)
Wordmark, loading screen, app icon, error screen. **Done when.** Loading, start and icon next to Pocket Forts' are recognisable as one series, judged from a picture shown to the owner. The name looks the same in all 16 languages. The loading screen is still with "reduce motion", and `index.html` grows by less than 6 kB.

## Overlap with the other topics

| Topic | Shared files | Advice |
| --- | --- | --- |
| Settings and parental controls | `ui/settings/index.js`, `app/menus.js`, `contracts.js` | Do their restructuring first, then S1. The gear belongs in both |
| PWA | `index.html`, `public/favicon.svg`, `public/icons/`, the Update button | S3 makes the drawings; let one thread do the icons, launch images and `index.html` |
| Design | `ui/home/home.css`, `ui/base/icons.js`, `ui/base/buttons.css` | S1 before design work on rooms and shelf, because they share `home.css` |
| Graphics | `render/shelf/shelfScene.js`, Pip's model | Changes to Pip or the toys show up here by themselves. S2 after them, or rebase |
| Performance | `index.html`, `main.js`, the second renderer in `ShelfView.js` | If the two renderers become one, do that before S2 |
| Code structure | `app/menus.js`, `ui/prompts/`, `ui/home/index.js` | S1 makes these smaller. Move files first, then S1 |

Read after the PWA and code structure audits were in:

- **The icon goes to PWA-4** in `pwa.md`, which has a starting drawing for it. S3 then keeps the wordmark, the loading screen and the error screen, and uses the same Pip head. The loading screen and the launch images must match.
- **Code structure finding 4** replaces the observer around `.prompt-sound` with `home.setQuestion(open)`. S1 removes the card, so that one part can be skipped. CS2 has built it; S1 takes it out together with the card.
- **The `data-key` attributes** of the code structure audit come before S1. S1 then no longer needs to keep `home-row` and its second button for the tests.

## For Pocket Forts (noted, not planned)

- At 320 and 375 px wide the top buttons lie over the name "POCKET FORTS".
- On a phone on its side (667x375) the sound invitation covers the headline.
- The headline gets the keyboard ring when the game opens.
- The language button is hidden on phones.
- The screens use teal ink and a turquoise main button, where `docs/visual-direction.md` prescribes navy and yellow. The document is behind, or the screens are.
- Pip on the app icon has no scarf.

## Not checked

- Safari, iOS, a real phone or tablet, a notch, a screen reader, and the sound by ear.
- The Update button on the start screen. *Inferred* from the CSS: at 320 px it wraps to a second row.
- The mock-up used the word "Level" in every language, had no toys and no wordmark. S1 must measure again with the real texts.
- What a child sees or understands. Whether toys on the start screen help is an expectation, not a finding.
