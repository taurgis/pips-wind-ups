# Audit: settings and parental controls

Pip's Wind-Ups at `82073a9`, compared with Pip's Pocket Forts at `f685ff0`. No game code was changed.

`WU` is this repository, `PF` is `taurgis/pips-pocket-forts`. Paths in the WU column start at the repository root.

## Summary

Wind-Ups has nearly the same adult options as Forts, and all of them are behind the sum. Four things need fixing before anything is made to match:

1. The sum can be guessed without end, and one question in seven is one a 7-year-old can answer.
2. The sum refuses Arabic, Hindi and full-width digits, so some adults can never get in.
3. A break reminder looks and works the same as a used-up day: the Next button is gone.
4. "Restored." appears even when the browser stored nothing, and nothing warns that progress is not being kept.

After that: the volume page is missing, the corner is one long page with other names and another order than Forts, and the question after a crash asks for a yes without naming who receives the report.

The scope assumption was right: adult options sit behind settings in both games. There are more ways in, though. In Wind-Ups the "Pip is tired" card and the crash question also lead to the sum. In Forts the result card, the crash banner and the gear during a level do too.

![Settings, the sum and the corner in both games](settings-parents-screens.png)

## How it was checked

- Both games were built from source with a made-up Sentry address and driven in headless Chromium at 375x667, 667x375 and 1024x768, in Dutch.
- "Measured" below means a script did it in that build. "Read" means it comes from the code. "Inferred" is marked.
- Forts' title for the corner was tried in Wind-Ups' header in 16 languages at 320 and 375 px wide.
- Not checked: Safari, a real phone or tablet, a real on-screen keyboard, a screen reader, a child, a real Sentry project, and any sound by ear.

## What each game has

| Option | Wind-Ups | Forts | Should match? |
| --- | --- | --- | --- |
| Language, 16 | First row | Third group | Yes: order (S7) |
| Sound on/off | Yes | Yes | Same already |
| Volume: all, music, effects | Saved, but no screen | Own page | Yes (S5) |
| Read-aloud | Yes, also "On" without a voice | Greyed out, with the reason | Yes (S6) |
| Calm motion | Yes; follows the device and says so | Yes; does not show the device's choice | Wind-Ups is better, keep |
| Left-handed | Yes | Yes | Same already |
| Settings during a level | No | Gear and sound button | See S10 |
| Daily limit: off, 15, 30, 45, 60 | Yes | Yes | Same already |
| Break after 3, 5, 10 | Yes, but acts like the limit | Yes, a soft reminder | Yes (S3) |
| 15 more minutes | Only through the corner | On the card, right after the sum | Yes (S3) |
| Warning that the time is nearly up | No | A line when the limit passes | Yes (S3) |
| Opponent strength | Not applicable | Yes | No: there is no opponent |
| Picture quality, 4 choices | Yes, other names | Yes, with the current state | Names (S7) |
| Copy, restore, start again | Yes | Yes | Order and names (S7) |
| Storage warning | No | Yes | Yes (S4) |
| Accessibility explained to the adult | No | Yes | Yes (S7) |
| Crash reports | Own part | Under About | Place (S7), question (S8) |
| Privacy text | Two lines | Own page, three points | Place (S7); keep WU's words |
| Licences | Yes | Yes | Same already |
| Support link | No | Yes | Owner's choice (last section) |

What a child may change is the same in both games: language, sound, calm motion, read-aloud and left-handed. That split is right.

## Findings, by value to child and parent

### S1. The sum can be guessed without end, and one kind of question is too easy
**High. Size S. Low risk.**

**Partly fixed** in `d490b40` (code structure fix CS1): the count and the pause are kept between dialogs, with the tested functions, and `tests/ui/base/gate.test.js` covers three openings. So the first and third point below are solved. The easy question, the new question on each opening and the input during the pause are still open.

**Fixed** in `ab4785b` (SET-P1): no "type the number" question, the same question until it is answered, the keys off during the wait with a countdown, and the tries left after a wrong answer. `tests/ui/base/gate.test.js` covers it. A reload still ends the wait and gives another question. The text below is the state at 82073a9.

- The count of wrong answers starts at zero each time the dialog opens (`src/ui/base/gate.js`, `let wrong = 0` inside `openGate`). Measured: two wrong answers, close, open again, ten times over. That gave 20 wrong answers and no pause. Forts keeps the count (`src/ui/ui.js:51`, `:1130`) and paused after 3 with the same steps.
- Closing and opening also gives a new question. `src/ui/base/parental-gate.js` asks "type the number forty-two" in 15% of cases (`roll < 0.85`). A child who can read number words up to 100 can answer that. Many children of 7 can (inferred, not tested). After five openings the chance of having seen that kind is 56%, after ten 80%.
- `registerAttempt`, `createGateState` and `lockSecondsLeft` are copied from Forts and tested in `tests/ui/base/parental.test.js`, but nothing in `src/` calls them. The test "three wrong answers lock the gate" proves something the game does not do.
- During the pause the field still takes input, and the text does not say how long it lasts. Forts disables the keys and counts down (`ui.js:1100-1115`).

**Fix.** Use the tested functions with one state kept outside the dialog. Drop the `type` question and give its share to the sums. Keep the same question when the dialog is closed and opened again, until it is answered right or wrong. Disable input during the pause and count down with Forts' `gate.locked`; show the tries left with `gate.wrong`. A reload still ends the pause, as in Forts. That is acceptable for a threshold.

### S2. Some adults cannot get through the sum at all
**High for those languages, unnoticed in the others. Size M. Low risk.**

**Fixed** in `ab4785b` (SET-P1): the sum has its own number keys and no text field, so no device keyboard opens. A real keyboard works too, also with Arabic, Persian, Hindi and full-width digits. The question names the answer box for a screen reader. Not tried on a real device or with a screen reader. The text below is the state at 82073a9.

- `isCorrect` accepts only `0-9` (`src/ui/base/parental-gate.js`, `/^\d{1,3}$/`). Measured: for the answer 42, `٤٢`, `۴۲`, `४२` and `４２` are all wrong. An Arabic, Persian, Hindi or Japanese keyboard can type those (inferred: which digits a phone gives depends on its settings). After three tries the adult also gets the pause. The daily limit then has no way out.
- Forts avoids this with its own keypad of ten keys (`ui.js:1071-1092`).
- The Wind-Ups field opens the device's keyboard. On a phone on its side that covers most of the screen (inferred; headless Chromium has no keyboard).
- A screen reader hears "For grown-ups" as the field's name, not the question.

**Fix.** Use Forts' keypad with the question in its own box, as in the picture above, and accept a physical keyboard too. Convert other digits to `0-9` before checking. Tie the question to the answer with `aria-labelledby`. On a phone on its side put the question left and the keys right: Forts' version is 665 px high in a 345 px card there, so do not copy that layout. Reuse Forts' `gate.*` texts in all 16 languages.

### S3. A break is not a limit, and more time is hard to find
**High. Size M. Medium risk: it touches the end of every level.**

**Fixed** in `a7ab0da` (SET-P3): the card knows a break from a limit, more time is one button and the sum on both cards, and Pip says once that the limit has passed. Not tried on a real device or with a child. The text below is the state at 82073a9.

![The cards around rest and crash reports](settings-parents-cards.png)

- `src/app/play-time.js` (`levelDone`) turns `'break'` and `'limit'` into one yes or no. `src/ui/play/card.js:22` and `:44` then remove Next and Again. Measured with "break after 3 levels" and with a used-up day: the two cards are identical.
- The corner promises "Playing on is allowed" (`breaksHelp`). It is, but only by going home and pressing Play. The child sees that Pip is tired and must stop.
- Forts keeps the normal buttons and shows "a stretch and some water" for a break, and a stop for the limit (`ui.js:1304-1313`).
- On the limit card there is no way for an adult to add time. The route is: Home, Play, "Pip is tired", For grown-ups, sum, find the button, close, Play. Forts: one button, the sum, done (`ui.js:1327`, `:1133-1139`).
- `addPlayTime` returns true the moment the limit passes, but `play-time.js` ignores it. Forts then says "Finish this island, then Pip takes a rest" (`main.js:780`). A child who knows it in advance is not surprised by the stop. Since `c76702d` (CS4) `addPlayTime` returns the new `playToday`; the limit passes when `limitReached` (`shared/play-time.js`) turns true with it. `finishLevel` in `play-limits.js` already says `'break'`, `'limit'` or nothing.

**Fix.** Pass `'break' | 'limit' | null` through to the card. Break: Forts' `result.restBreak`, with Next and Again as usual. Limit: as now, plus "Grown-up: more time" (`rest.more`), the sum, 15 minutes, and the card with Next. Put the same direct button on the "Pip is tired" card in place of the way through the corner. When the limit passes during a level, let Pip say so once, in at most six words.

### S4. The game says "Restored." when nothing was stored
**High when it happens, rare. Size S. Low risk.**

**Fixed** in `9275994` (SET-P2): `importSave` says `ok`, `invalid` or `storage_failed`, a refused copy changes nothing, and `storageWorks()` puts a warning in the Saves part. Not tried in a real browser that keeps nothing. The text below is the state at 82073a9.

- `importSave` ignores the result of `saveStore` (`src/platform/store.js:183`). Measured with a browser that refuses to store: the corner says "Teruggezet." ("Restored."). The restored progress is then only in memory, so it is lost when the game closes (read, not measured).
- `saveStore` returns false when storing fails, and no caller looks at it. Measured with storage blocked from the start: no warning in the corner. A parent of a child in private browsing learns it when the progress has gone.
- Forts separates a bad text from a failed write (`src/platform/store.js:413`) and shows a warning with the backup (`ui.js:1166-1169`).

**Fix.** Let `importSave` report `ok`, `invalid` or `storage_failed`. Let the store say whether the last write worked. Show Forts' `grownups.storageSessionOnly` at the top of the Saves part and `grownups.importStorageFailed` after a failed restore.

### S5. The volume page is missing
**Medium to high. Size M. Low risk.**

**Fixed** in `3a39b06` (SET-P2): the volume page, with `save.mix` and its defaults. Nobody has listened. The text below is the state at 82073a9.

- The save holds `volumes` for all, music and effects, and the sound uses them (`src/platform/store.js:19`, `src/audio/mixer.js`), but no screen changes them. C2 left it out because `design.md` asks for on or off. Since `c76702d` (CS4) the default volumes are in `src/shared/settings.js`.
- Forts has the page (`ui.js:916-938`), added on 2026-12-21 because the effects drowned the music. `docs/research/sound-settings.md` there also gives the accessibility reason: a child who has trouble with overlapping sounds needs to turn one down.

**Fix.** Copy the page: three sliders in steps of 10%, "Sound is off right now" with a button, and a short sound when all or effects change. The save here uses 0 to 1 and not 0 to 10, so convert only in the screen. ~~Keep Wind-Ups' own mix (100, 60 and 80).~~ The page shows `save.mix` and its defaults, 100, 100 and 80 as in Forts: the sound audit measured why (`sound.md` finding 1, fixed by SND-1). Do not copy `subgrid` from Forts' `styles.css:689`: Safari 15 does not have it. All texts exist in Forts (`settings.volume*`, `settings.vol_*`, `settings.volMuted`, `settings.volTurnOn`).

### S6. Read-aloud says "On" when the device cannot speak
**Medium. Size S. Low risk.**

**Fixed** in `3a39b06` (SET-P2): the tile is greyed out with the reason, and follows when voices arrive. The text below is the state at 82073a9.

- Measured with no voices: the tile says "Aan" and can be pressed, while every read-aloud button in the game is hidden. A parent will look for a fault.
- Forts greys it out and says why (`ui.js:1040-1062`). `reader.canSpeak()` also includes the switch itself, so settings needs the answer without the switch.

Since `dc5d75f` (legal audit, LEG-2) a device with only online voices for the language is in this state too, so more devices show it.

**Fix.** Pass `hasVoice()` to settings, disable the tile, show `settings.noVoice`, and draw again when the voices arrive or the language changes.

### S7. The same things have other names and other places
**Medium: this is the consistency the owner asked for. Size L. Medium risk because of 16 languages.**

**Fixed** in `3a39b06` (first page) and `53a2589` (corner), both SET-P2. Differences kept: the last part is "Over dit spel" because there is no support link, and the crash-report and privacy texts stay this game’s. The install button's part is left to PWA-3 (Forts has it under the game); PWA-3 put it there in `2a9530f`. The text below is the state at 82073a9.

| | Wind-Ups now | Forts, and the proposal |
| --- | --- | --- |
| Name of the corner (nl, en) | Voor grote mensen, For grown-ups | Ouderhoek, Grown-ups corner |
| Hint on its button | None | "For parents: time limits, ..." |
| Order of the first page | Language, sound, calm, read-aloud, left-handed | Sound and voice; play comfortably; language; corner |
| Corner | One page of 1,485 px in a 629 px card (375x667) | Five parts, one at a time |
| Order in the corner | Time, picture, crash reports, saves, about | Time, the game, saves, accessibility, about |
| On a tablet | Narrow card, 1,429 px to scroll in 730 px | Parts at the left, content at the right |
| Quality (nl) | Beeld: Mooi, Gewoon, Zuinig | Grafische kwaliteit: Hoog, Gebalanceerd, Batterijbesparing |
| Crash reports (nl) | Foutmeldingen versturen | Crashrapporten sturen |
| Start again | Among the save buttons | In a "danger zone" below them |

The languages differ too: only 2 of 16 now give the corner the same name in both games (Chinese and Korean).

**Fix.** Take Forts' names, order and five parts: Play time, The game (quality), Saves with the danger zone, Accessibility (the child's four switches, each with one line of explanation), About (crash reports, privacy, installing, licences). At 900 px and wider the parts go at the left. Below that they are a grid above one open part.

Forts' name for the corner fits Wind-Ups' header on one line at 375 px in 14 languages and on two lines in Portuguese and Russian. At 320 px it takes two lines in 10 languages. The header grows with it, so nothing is cut off, but check it.

### S8. The question after a crash does not say who receives the report
**Medium: it asks for consent. Size S. Low risk.**

**Fixed** in `a7ab0da` (SET-P3): the question has Pocket Forts' texts and a link to the privacy page, and leads through the sum to the switch, which stays off. It is still a dialog, not a banner. The text below is the state at 82073a9.

- `src/ui/prompts/messages.js` (`crashText`) says "Only what went wrong, with no names or details of your child". It does not name Sentry or say that Sentry sees the connection. The corner's own text (`crashHelp`) does.
- After the sum the reports are on at once, and the screen shows nothing. Measured with a made-up address: the first report was sent off directly, and no message or switch appeared.
- It is a dialog over the start screen that a child has to deal with. Forts uses a small banner that leads through the sum to the About part, where the adult sees the text and the switch (`ui.js:706-730`).

**Fix.** Offer "Grown-ups corner" and "No thanks". The first leads through the sum to the About part, with the switch still off. The adult turns it on there. The first error is still sent after that yes, because `crash-reports.js` keeps it in memory. Take the three texts from Forts (`crash.*`).

What is good and should stay: off by default, no switch without a DSN, an import never turns it on, and the event itself. Measured from a real browser event: `infer_ip` is `never`, the address is null, contexts are empty, and nothing leaves before the yes. The Sentry 11 trap is closed here. The owner still has to turn on "Prevent Storing of IP Addresses" in a new Sentry project.

### S9. Closing the sum leads somewhere else
**Low. Size S. Low risk.**

**Fixed** in `53a2589` (SET-P2): a sum that was asked from the start screen leaves nothing open when closed. The text below is the state at 82073a9.

From "Pip is tired", closing the sum opens Settings (measured). A child who presses the button and gives up lands on a page they did not ask for. S3's direct button removes this for the tired card. For S8, closing the sum should return to the start screen: `openShell()` in `src/ui/settings/index.js` should run only when settings was open before.

### S10. Sound and settings are out of reach during a level
**Low to medium. Size M. Needs the owner's yes.**

A parent who wants the sound off has to press Home, which throws away the position in the level (`game.close()` drops the session). Forts has a sound button and a gear during play. `design.md` section 6 says about the play screen "Nothing else", on purpose, and levels are short. The device's own volume keys also work.

**Advice.** Leave it for now and ask again after the child test. If it is done, add only the sound button, not the gear.

## What should stay Wind-Ups' own

- Larger text in settings and the corner. Forts uses 8 to 11 px for its small headings and help lines.
- "Set by this device" on calm motion.
- The Back arrow at the top left on every page, and copy and restore on pages of their own.
- The crash-report text, which is more honest than Forts' (see below). Do not reuse Forts' `about.p1`.
- The explanation with quality ("Choose ... when the game stutters") and the Safari warning about losing progress.
- Colours, icons and the mix of music and effects.
- No opponent strength, and no level skipping for adults: neither is needed.

## For Forts, not planned

1. The same "type the number" question, for 15% of the sums (`src/ui/parental-gate.js:51`).
2. The crash text promises "no IP" and "code location only" (`crashReportsHelp`). Its own research notes say Sentry sees the address and keeps a rough country and city, and the error message and version are sent as well. Wind-Ups' text can be reused.
3. An import can turn crash reports on: `importSaveDetailed` keeps the value from the copy. Wind-Ups prevents this.
4. The sum needs scrolling on a phone on its side (665 px in 345 px).
5. Calm motion does not show that the device already asks for it.

## Fix packages

All new texts need 16 languages. "PF key" means: copy the value from `src/ui/locales/<id>.js` in Forts for every language. Register them under Wind-Ups' own keys. Values that mention islands need "level" instead, in every language; use the word that the language's `play` texts already use.

Every package ends with `npm run verify` and `npm run e2e` green, screenshots at 320x568, 375x667, 667x375 and 1024x768, and one look at Arabic (right to left), Russian and Portuguese.

### P1. The sum (S1, S2)
- **Files:** `src/ui/base/gate.js`, `gate.css`, `parental-gate.js`, `messages.js` (only `gate`), `tests/ui/base/parental.test.js`, a new `tests/ui/base/gate.test.js`, `tests/ui/settings/harness.js` and `gate.test.js`, `tests/e2e/helpers.mjs`.
- **Interface:** `openGate({ onPass, onClose })` stays as it is.
- **Texts:** PF `gate.title, askMath, wrong, locked, erase, ok, cancel, answer`. Drop `type`.
- **Watch out:** the tests hold `Math.random` at 0.9 or 0.99 and answer 90 or 97, which is the `type` question. With 0.99 the new sum is 58 + 58 = 116. Put the answer in one helper. One test in `play.e2e.mjs` and one in `screens.e2e.mjs` use it, `screens` twice.
- **Done when:** a test through the real dialog shows that three wrong answers spread over three openings give the pause; the question stays the same after closing; Arabic, Hindi and full-width digits pass; everything fits at 667x375 without scrolling.
- **Size** M. **Risk** low.

### P2. Settings and corner (S4, S5, S6, S7, S9)
One thread, in this order, pushing after each step. The steps share `settings/index.js` and the message files.
1. **Storage (S4):** `src/platform/store.js`, `src/app/menus.js`, `src/contracts.js`, `src/ui/settings/pages.js`, `grownups.js`, `tests/platform/store.test.js`. PF `grownups.storageSessionOnly, importStorageFailed`.
2. **First page (S5, S6, order of S7):** `src/ui/settings/child.js`, `index.js`, a new `volume.js` and its CSS, `src/audio/read-aloud.js`, `src/app/menus.js`, `src/contracts.js`. Make Volume a full-width row like Language: three tiles side by side leave about 96 px each at 375 px, too little for the longer words. `volume` joins `OPEN_VIEWS`, and `FIRST_PAGE` in `tests/ui/settings/gate.test.js` changes with it. PF `settings.soundGroup, comfortGroup, volume, volumeTitle, vol_master, vol_music, vol_sfx, volMuted, volTurnOn, noVoice`.
3. **Corner (rest of S7, S9):** `src/ui/settings/grownups.js` (split it into one file per part), `index.js`, `settings.css`, all four message files. `settings.open('grownups', { part: 'about' })` opens a part after the sum; P3 needs that. Closing the sum closes settings when settings was not open before. PF `grownups.title, sections, time, limit, breakEvery, minutes, game, saves, access, accessHelp, danger, dangerHelp, readAloudHelp, crashReports, resetHelp` (without islands and stars), `settings.quality, high, balanced, battery, leftHandHelp`.
   - `qualityHelp` quotes the name of the saver choice, so it changes in 16 languages.
   - New text: the hint on the corner's button (Forts' mentions difficulty) and what calm motion does here (no hops, confetti or swaying).
   - The text "for grown-ups" is also used by `src/ui/prompts/index.js`; since CS2 both use `base.grownups` (in `src/ui/base/messages.js`).
- **Keep:** the `data-key` names, because the browser tests use them. `backup`, `restore`, `reset` and `extra` will sit in a part that has to be opened first.
- **Done when:** a parent finds each shared option under the same name and part as in Forts, in 16 languages; no part needs more than one scroll area; the "cannot be reached without the sum" test covers the volume page and all five parts.
- **Size** L. **Risk** medium.

### P3. Rest and crash cards (S3, S8)
- **After** P1, and after step 3 of P2 for the crash card.
- **Files:** `src/app/play-time.js`, `game.js`, `menus.js`, `main.js` (the time that passes the limit), `src/contracts.js`, `src/ui/play/card.js`, `play.css` and the four message files there, `src/ui/prompts/index.js`, `messages.js`, `prompts.css`, `tests/app/`, `tests/e2e/play.e2e.mjs`.
- **Texts:** PF `result.restBreak, rest.more, rest.added, crash.prompt, crash.open, crash.dismiss`. New: Pip's line when the limit passes, from PF `rest.limitToast` with "level".
- **Watch out:** a dead end or a first-time hint must not be overwritten by Pip's line; show it after those. The way from the card to the sum needs the short wait that `prompts/index.js` already uses for the back button.
- **Done when:** tests show a break keeps Next and Again, a limit does not, more time brings Next back without leaving the card, and the crash question leaves the switch off until the adult presses it.
- **Size** M. **Risk** medium.

### P4. Documents
Update `docs/design.md` section 6 (Settings, Grown-ups) and the contracts table in `docs/architecture.md` with P2 and P3, in the same pushes. It is not a separate thread.

**Order:** P1, then P2, then P3. P1 and step 1 of P2 can run side by side.

## Overlap with the other audits

| Topic | Shared files | Advice |
| --- | --- | --- |
| Code structure | `src/app/menus.js`, `src/contracts.js`, `src/ui/settings/index.js`, the drawings repeated in `settings/parts.js` and `prompts/index.js` | Its report (`code-structure.md`) found the uncounted wrong answers too. Do that fix once, inside P1. Its `data-key` names in play and prompts, `ui/base/layer.js` and the single place that changes play time come before P2 and P3 |
| Design | `src/ui/base/` (buttons, dialog, colours), `settings.css`, `play.css` | Shared styles first, then P2 |
| Start screen | `src/ui/prompts/` (sound question), `src/ui/home/start.js` | One at a time in `prompts/`; P3 last |
| PWA | The install text in the About part, storage loss in Safari, `src/platform/store.js` | P2 makes the place, PWA decides what goes there |
| Graphics, performance | The names of the quality choices; `crash-reports.js` loading its SDK | Only the names change here |

## For the owner

Forts has a "Buy me a coffee" link behind the sum. Wind-Ups has none, and this audit does not add it. If it is wanted, it belongs in the About part under the same name.
