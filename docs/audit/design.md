# Audit: design and feel of play

Read at `develop` 82073a9, with Pip's Pocket Forts `main` 1e79bf2 as the reference. Nothing in the game was changed. Paths without a prefix are in this repository; `Forts:` marks the other one.

**In scope:** level flow, the play screen, rooms, the toy shelf, onboarding, feedback, and what the Pip series should share. **Elsewhere:** the start screen (`start-screen.md`), settings and parents (`settings-parents.md`), 3D look and cost (graphics audit).

## Kort in het Nederlands

De basis is goed: het spelscherm is rustiger dan dat van Forts, de regels zijn zonder lezen te volgen en vastzitten is meteen duidelijk. Wat het meest oplevert voor een kind:

1. Snel achter elkaar tikken werkt niet: van drie snelle tikken gaat er één verloren, zonder dat het spel iets laat zien.
2. De beloning is vlak. Het kaartje staat er ineens, bedekt een juichende Pip en laat de plank niet zien. Een kamer uitspelen voelt als elk ander level.
3. Eén tik op Opnieuw of op het huisje wist het hele level, zonder weg terug.
4. De gele pijl ligt over het gezicht van speelgoed dat van je af kijkt, en de bovenste rij schuift onder de knoppen.
5. Pip is niet aan te tikken, en zijn uitleg is na de eerste rit weg.

Voor de serie: neem van Forts het koppenlettertype, de inktkleur, de focusrand en de verende knoppen over. Houd de gele hoofdknop, de kamerkleuren en de 3D-Pip als eigen gezicht.

## How to read this

- **Ran**: measured or seen in the built game, headless Chromium with a software renderer. **Seen**: read in the code. **Inferred**: follows from those, not observed.
- Sizes looked at: 375x667, 390x844, 320x568, 667x375, 844x390, 768x1024, 1024x768, in Dutch.
- Size: S is one short sitting, M is one full thread. Findings are ranked by value to the child.
- No fix here needs a new text. That is on purpose: a new line costs 16 languages.

## Findings

### 1. Quick taps are lost, and nothing shows it

**Fixed** in `5baead7` (DS2): up to three taps wait, and their tiles light up. Report in `docs/progress/fix-DS2.md`. The text below is the state at 82073a9.

**Ran.** Level 1 at 390x844: the three toys that can go, tapped 120 ms apart. The chest ends at 2/4, not 3/4. **Seen.** `src/app/game.js:112-115` keeps one waiting toy; a third tap replaces it. A waiting toy gives no sign.

A single drive lasts about one second (`acts.js`: wind 0.14 s, drive up to 0.55 s, hop 0.42 s). A child who sees three arrows taps all three. The toy that stays behind then looks broken, just when the child is learning that a tap works. `docs/design.md` section 7 promises that a child can tap during an animation.

**Fix.** Keep a short list of waiting toys (three, no doubles) instead of one. Give a waiting toy a sign at once: a small squash and a turn of its key, or its tile lit up with the existing `lights.light`. Undo, Start over and Home empty the list, as they do now.

**Files** `src/app/game.js`, `src/render/scene/BoardScene.js` (one new method, for example `nod(i)`), `src/contracts.js`, `tests/app/`. **Size** S. **Risk** low. A waiting toy that turns out to be blocked simply bumps; that is not a mistake in this game.

### 2. The reward is the flattest moment of the level

**Ran.** After the last hop the confetti falls and Pip jumps, which is lovely. About a second later a card appears in one frame, over Pip and the confetti. It has a still picture of the toy and "New on your shelf!". The shelf itself is not shown. Level 8, the last of the playroom, gives the same card, and Next opens the bathroom without any sign that a room is finished.

**Forts** worked this out in `Forts:docs/research/result-screen.md`: show the earned object, reveal it in steps of a few tenths of a second, keep the button working from the first frame. Its card pops in, its stars land one by one.

**Fixed** in `0bea37d` (DS4): the card pops in, *Next* works from the first frame, it sits low and leaves Pip in view, and calm motion shows it at once. A toy that was earned hops in with the `wind` sound, and after a tidied room *Next* shows the next room's icon (since F5 a tidied room has a calm end of its own, with "Next room"). The plank of eight and the hop into it are off: a toy comes only for a real achievement (DS4 below). The text of this finding is the state at 82073a9.

**Fix,** all without text:
- The card pops in (about 0.26 s, the Forts curve). The button works at once.
- Under the toy, a small plank in the room's colour with eight places. Earned places show their toy, empty ones an outline. The new toy hops from the picture into its place, with the `wind` sound. This also teaches what the shelf is, which now takes a trip through the start screen.
- When the eighth place fills, the toys on the plank hop one after another, with one more burst of confetti, and Next shows the next room's icon instead of the arrow.
- On a phone the card sits low enough to leave the mat's confetti free, but not over Pip. If both do not fit, Pip wins.
- Calm motion: everything is in its final place at once.
- A replayed level shows the plank without the hop.

**Do not** count what is missing or add "almost there": Forts' research and our own design both say no.

**Files** `src/ui/play/card.js`, `play.css`, `src/app/game.js`, `src/app/shelf.js`, `src/contracts.js`, `tests/app/shelf.test.js`. **Size** M. **Risk** low to medium. The eight small pictures come from `board.portrait`, which draws a scene each time: make them once and keep them per kind and colour (performance P1 changes the same function).

### 3. One accidental tap throws away a level

**Fixed** in `5baead7` (DS2): Step back takes back Start over, and after Home the level goes on where it was. The text below is the state at 82073a9.

**Ran.** Level 12 at 7/10: Start over gives 0/10 and Step back is switched off. Level 12 at 3/10: Home and then Play gives 0/10. Neither asks, and neither can be taken back.

**Seen.** Start over is as large as Step back and right beside it. Home is in a corner where a hand holds a tablet. `session.restart()` clears the history (`src/core/session.js`), and `close()` in `src/app/game.js` drops the session. Forts pauses instead of leaving, and its restart button must be held down (`Forts:src/ui/ui.js:112-158`). Holding is hard to discover without reading, so taking it back suits this game better.

**Fix.** No question on screen. Keep the old session in `src/app/game.js`:
- After Start over, Step back brings the old position back, as long as no new toy has driven. If that position was a dead end, go on to the last solvable one.
- After Home, opening the same level continues where it was. One level is remembered, in memory only. A solved level starts fresh.

`src/core/session.js` can stay as it is, and so can its test, which says that a restarted session has nothing to undo.

**Files** `src/app/game.js`, `tests/app/`, `tests/e2e/`. **Size** S. **Risk** low. Check that the coach does not count the return to a dead end as a new one.

### 4. The arrow covers faces, and the top row slides under the labels

**Fixed** in `fc2682b` (GB), with other numbers for the top row: `docs/progress/fix-GB.md`. The text below is the state at 82073a9.

Two causes of the same problem: the child cannot see which toy is which.

**Arrows. Ran and counted.** A toy that drives away from the child has its chevron on top of its own head, over the eyes (levels 2, 7, 9, 17, 25). Playing every level along its hints, that is 161 of the 707 chevrons shown, in 39 of the 40 levels. In 55 of them the toy is in the top row. The chevron is drawn through everything (`depthTest: false`), and `BoardScene.js` `showChevrons` moves it only 0.14 tile further.

**Fix.** The graphics audit found the same thing with the same counts and tried a fix (its G2): follow that one. Two points to add. On levels with plates, a chevron one tile ahead can hide the plate's arrow: keep today's place there. On levels 18, 24 and 40 two chevrons point into one tile, 0.54 apart: pull both back a little towards their own toy.

**Top row. Ran.** At 768x1024 in level 40 the "Level 40" label cuts off the top of a robot, down to its eyes. `framePoints` in `src/render/scene/fit.js` keeps room for things 0.6 high, but a robot is 0.91 and a train 0.93.

**Fix.** Raise that point to 1.0. Calculated over all 40 levels, no body then reaches a label at any of these sizes, and tiles stay inside the limits of `docs/architecture.md`:

| Screen | Average tile height now | With 1.0 | Smallest tile with 1.0 |
| --- | --- | --- | --- |
| 320x568 | 46.8 px | 45.5 px | 51 x 43 px |
| 375x667 | 57.2 px | 56.4 px | 63 x 54 px |
| 390x844 | 60.5 px | 60.5 px | 67 x 56 px |
| 768x1024 | 97.6 px | 94.7 px | 105 x 89 px |
| 1024x768 | 67.2 px | 65.2 px | 72 x 61 px |

This goes together with the extra point of G2. On levels that have that point it already reaches higher than this one, so the two do not add up.

**Files** `src/render/scene/BoardScene.js`, `fit.js`, `tests/render/scene/layout.test.js`. **Size** S. **Risk** medium: every level changes a little, so look at levels 2, 7, 17, 24, 25 and 40 at 375x667 and 768x1024.

### 5. Pip does not react, and his lesson cannot be asked for again

**Fixed** in `e430e9b` (F2b). Pip is a button, and helps in three steps (`design.md` section 5): a tap goes a step further instead of pointing at once. The text below is the state at 82073a9.

**Ran.** Tapping Pip in a level does nothing. On the start screen he jumps, so a child will try it here too. **Seen.** The lesson line disappears at the first drive (`coach.js`, `tapped`) and comes back only with Start over. Help comes only after 25 quiet seconds or two dead ends.

**Forts** has a paw the child can tap for a hint once it seems stuck (`Forts:src/ui/features/hint-paw.js`). Wind-Ups has the hint, but not the way to ask for it.

**Fix.** Make Pip a button: a see-through button of at least 72 px on the point that `pipAt` already gives. On a tap he perks up, chirps, and:
- on a level with a lesson, says its line again;
- after a dead end in this level, or 10 seconds without a tap, also points at a toy, with the existing `play.try` line and hand;
- at a dead end, repeats "Step back?".

The limit keeps him from solving the level tap by tap. The existing `play.readAloud` text can name the button for a screen reader. It must not cover toys: `tests/e2e/helpers.mjs` already fails when something does.

**Files** `src/ui/play/index.js`, `coach.js`, `play.css`, `tests/ui/play/coach.test.js`; `src/app/game.js` for the small jump. **Size** S to M. **Risk** low.

### 6. At a dead end the child is told, but not shown

**Fixed** in `fc2682b` (GB) and `959104f`. The text below is the state at 82073a9.

**Ran.** Level 7, train first: Pip puts a paw to his head, "Oops, still asleep. Step back?", and the button glows. This is quick and kind, and better than Forts. But "still asleep" does not say which toy, and nothing on the mat changes.

**Fix.** When `outcome.stuck`, light the tiles of the sleepers that are left for about two seconds and let them wobble once. There is always at least one: with only awake toys, driving off can only free space. This is an existing effect in one place (`BoardScene.play`).

**Files** `src/render/scene/BoardScene.js`, `tests/render/scene/play.test.js`. **Size** S. **Risk** low.

### 7. A deep sleeper looks like a normal one

**Fixed** in `fc2682b` (GB): a second, red border around its cushion, and a red second cap. The text below is the state at 82073a9.

**Ran.** In level 40 on a phone, two of the seven sleepers need two visits. The difference is a second cap in pale pink, a few pixels on top of the purple one, partly hidden by the letters z. Even in level 33, where it is taught, it reads as the tip of the first cap. Levels 33 to 40 depend on it, and so does "Two caps? Wake it twice!".

**Fix.** Show the number in a second place, by shape: two cushions stacked, or a cushion with a clear double border, going back to one when the first cap flies off. Give the second cap a strong colour of its own as well. Keep the letters away from the caps.

**Files** `src/render/toys/ToyBatch.js`, `parts.js`, `src/render/scene/cast.js`, `tests/render/toys/`. **Size** S to M. **Risk** low; stay inside the triangle budget. The graphics audit makes sleepers stand out (its G3, with a cushion of two layers), but does not mention the second cap. Do both in one go, so that the new cushion can carry the difference.

### 8. Pip's line covers the chest

**Fixed** in `e430e9b` and `96f7afe` (F2b): on a wide screen the bubble stands at Pip's left, upright it rests on the buttons (on the fullest mats about half of the chest stays covered), and with the buttons at the left of a phone on its side it goes past the chest. The text below is the state at 82073a9.

**Ran.** On the 16 levels with a lesson, at a dead end and with a hint, the bubble lies over the chest, on phone and tablet. That is where the toys go and where the child sees progress. It goes away at the first drive, so the landing is visible.

**Fix.**
- On a wide screen put the bubble at Pip's left, where nothing is. `bubbleSide` can already prefer left; use it whenever 150 px or more is free there. At 1024x768 Pip stands at x 362 to 412, so there is room.
- On an upright phone or tablet let the bubble rest just above the buttons (`barTop - height`), not at Pip's height. On levels with a small mat that frees the chest; with seven rows about half stays covered.

**Files** `src/ui/play/place.js`, `index.js`, `tests/ui/play/place.test.js`. **Size** S. **Risk** low; check Arabic (right to left) and left-handed on a phone on its side.

### 9. A new level is simply there

**Fixed** in `79296a4` (DS6): the toys pop on in a wave of at most 0.45 s, the hand and Pip's line follow, and in another room Pip hops once. Since F5 a new room comes after *Next room*, not after *Next*. Report in `docs/progress/fix-DS6.md`. The text below is the state at 82073a9.

**Ran.** After Next, the first frame shows the new mat, all toys, the hand and Pip's line together. From level 8 to 9 the whole room changes in that one frame.

**Fix.** The toys pop onto the mat in a quick wave: from small to full size with a slight overshoot, 0.03 s apart, at most 0.45 s in all. Hand and bubble follow after it. A tap during the wave counts and finishes it. In a new room, let Pip jump once. Calm motion: as it is now.

**Files** `src/render/scene/cast.js`, `BoardScene.js`, `src/app/game.js`, `tests/render/scene/motion.test.js`. **Size** S. **Risk** low. Undo and Start over must not trigger it.

### 10. The shelf does not show what is new

**Fixed** in `0bea37d` (DS4): the toy that was earned last winds up and dances when the shelf opens, with its sound; calm motion leaves it still. The outlines named below are gone since the new shelf. The text below is the state at 82073a9.

**Ran.** The shelf opens as a still picture. The toy just won looks like the other ones. **Good already:** tapping a toy winds it up, the outlines make a child curious, the room colours return.

**Fix.** When the shelf opens, the most recent toy winds up and dances by itself, with its sound. `stage.dance(index)` exists. In calm motion, show it without movement as now.

**Files** `src/ui/home/shelf.js`; `src/app/menus.js` if the order of `solved` is not enough to know the latest. **Size** S. **Risk** none.

### 11. Buttons that are hard to see or to hit

**Fixed** in `f27a056` (DS1): a button that cannot be used is solid paper with soft ink and no shadow; Home is 52 px on a phone and takes a tap 64 px wide; Again is 56 px high. The text below is the state at 82073a9.

**Ran.**
- Step back, when it cannot be used, is see-through (`opacity: 0.45`). In the attic, garden and kitchen the scenery shows through the word (levels 24, 25, 33 and 40).
- On a phone, Home is 44 x 44 px, the smallest button on the screen, and Again on the card is 44 px high. The rule for a child's button here is 64 px. Forts has 46 px for the same button.

**Fix.** Give the disabled button a solid paper colour with soft ink and no shadow. Make Home 52 px on a phone, the height of the labels beside it, and enlarge its touch area to 64 px without drawing it larger. Make Again 56 px.

**Files** `src/ui/base/buttons.css`, `src/ui/play/play.css`, `tests/tooling/button-size.test.js`. **Size** S. **Risk** low; `buttons.css` also serves settings and the start screen.

### 12. A landing toy cannot be felt

**Fixed** in `79296a4` (DS6), as described: 15 ms, and 30 ms for the toy that fills the chest. On an iPhone or iPad nothing changes. The text below is the state at 82073a9.

**Seen.** Forts lets an Android phone buzz for 25 ms when a fort is taken (`Forts:src/main.js:365`). Wind-Ups never does.

**Fix.** 15 ms when a toy lands in the chest, 30 ms when the chest is full. Not with calm motion, and only where `navigator.vibrate` exists (never on an iPhone or iPad).

**Files** `src/app/game.js`, a small `src/platform/buzz.js`. **Size** S. **Risk** low.

**Handed to the sound audit** (`sound.md`): the `button` sound exists, but only Start over plays it (`src/app/game.js:145`). Next, Home, Rooms, a room tab and a level tile are silent. *Fixed by SND-3 in `f2473ab` (sound finding 7).*

### 13. Rooms on a phone uses half the screen

**Since then** the screen is a house with a storey for each set ([design.md](../design.md), section 6); tabs and pages are gone.

**Fixed** in `79296a4` (DS6): on an upright phone the tiles are 96 px high and the room's name is 32 px. A solved tile keeps its tick: since a toy comes only for a real achievement (finding 2), a level has no toy of its own to show. The text below is the state at 82073a9.

**Ran.** At 375x667 the tiles end at two thirds of the height, below them it is empty. **Good already:** five tabs with pictures and eight tiles are much easier to take in than Forts' list of 200.

**Fix.** On an upright phone make the tiles about 96 px high and the room's name larger. After finding 2, a solved tile can show its toy instead of the tick, so that a child recognises a level by its toy. Keep the tick for shape if the toy is not drawn.

**Files** `src/ui/home/home.css`, `rooms.js`. **Size** S. **Risk** low. **Overlap** with the start-screen audit.

## The Pip series: what to share and what to keep

The two games already look related: cream paper, thick dark outline, hard shadow below, rounded corners, line icons with round ends. They differ in details that look accidental.

**Since DS1** (`f27a056`) Wind-Ups has the ink, the heading font, the spring on a press, the focus ring and the arrow at the end of Next. The card that opens followed in `0bea37d` (DS4). Still open from this table: one line weight for icons, and Pip as a button (DS5). The column "Wind-Ups now" is the state at 82073a9.

| Pattern | Forts | Wind-Ups now | Advice |
| --- | --- | --- | --- |
| Ink | `#173f45` | Interface `#1c2b4a`, but the 3D outlines `#173f45` | **Share.** Set `--ink` to `#173f45`. It also makes the buttons match the toys. Contrast stays 6.5 to 1 or better on paper, yellow, mint and the page |
| Headings, numbers, large buttons | Bricolage Grotesque, in the game | System font | **Share,** see below |
| Other text | Manrope | System font | **Keep** the system font |
| Pressing a button | Sinks, springs back in 0.16 s | Sinks, no spring | **Share** the spring; off in calm motion |
| Focus ring | Ink with a yellow edge | Blue | **Share.** The blue one also shows around Next after a win, and there looks like a stray colour |
| Order on the result card | Reward, one large button, small ones; arrow at the end of the button | The same, arrow at the front | **Share** the arrow at the end |
| Card that opens | Pops in, 0.26 s | Appears | **Share** (finding 2) |
| Icons | 24 px grid, line 2, round ends | The same grid, line 1.8 to 3 | **Share** one line weight per size. Home, speaker, lock and tick mean the same in both |
| Asking Pip for help | Paw button | Nothing | **Share the idea**, not the paw: here Pip himself is the button (finding 5) |
| Large button's colour | Turquoise, the player's colour | Yellow, as the arrows on the mat | **Keep.** Yellow means "this can go" here |
| Colours of rooms, shelf | Island themes | Five room colours | **Keep** |
| Pip | Flat drawing in cards | The 3D Pip beside the chest | **Keep.** He is more alive here |
| Reading a line aloud | Small extra button | The whole bubble | **Keep.** A larger target; Forts could take this over |
| Reward | Stars, stickers, medals | Toys on a shelf | **Keep** the shelf. **Share** when it is earned: only for a real achievement (owner, 2026-12-22) |
| Labels during play | Name, forces, progress bar, up to five round buttons | Level and chest | **Keep.** Calmer |
| Smallest text | 9 px | 15 px | **Keep.** Forts breaks its own rule of 16 px |

**The font.** On an iPhone or iPad `ui-rounded` gives Apple's rounded letters, which look good. On Android and Windows the same screens show Roboto or Segoe UI, and lose their character. Bricolage Grotesque gives the series one face everywhere. In Forts' build the Latin files are 44 KB and 20 KB (extended Latin), stored with the game, so nothing comes from another server. The performance audit counts "no font to download" as a plus. That is true, and 64 KB is the price of this choice; the first download stays well under the 1.5 MB budget. Load only those two files, show text at once in the system font (`font-display: swap`), and leave Russian, Arabic, Hindi, Chinese, Japanese and Korean on their system fonts, as now.

`Forts:docs/visual-direction.md` still names `#1C2B4A` as ink, which is probably where the interface colour came from (inferred). The game itself uses `#173f45`.

## Where Wind-Ups is already as good or better

- The play screen has two labels and three buttons. Forts shows six on a phone and eleven on a tablet in its first level.
- A dead end is reported at once, kindly, with one glowing button. Undo has no limit, and skips straight back past the mistake.
- A blocked toy drives up, bumps and lights the culprit. The explanation is the animation.
- The hand works without reading, on the eight levels that need it.
- Each new idea starts on a level that cannot go wrong.
- Five rooms with their own colour, chest and toy, back again in the tabs and on the shelf.
- A chain plays a rising tune and gets faster.
- On a phone on its side the buttons move to the sides, so the mat keeps the height.
- Shape carries every meaning that colour has, except the deep sleeper (finding 7).

## Fix packages

Each is one Sonnet thread. Read `CLAUDE.md`, this file's findings named here, and nothing else from this audit. Push to `develop`, no pull request. Every package ends with `npm run verify` and `npm run e2e` green, and screenshots at 375x667 and 768x1024, in the conversation and not in the repository. Everything that moves needs a calm-motion version. No new texts.

### DS1: series look (findings 11 and the table above)
**Done** in `f27a056`; report in `docs/progress/fix-DS1.md`.
**Size** M.
- **Owns** `src/ui/base/{variables,base,buttons,dialog}.css`, `src/ui/play/play.css`, `index.html` (colour of the loading screen), `public/favicon.svg`, `package.json` and the licence list for the font, `tests/tooling/button-size.test.js`.
- **Steps** ink colour; two Bricolage files for headings, numbers and large buttons; spring on press; focus ring; solid disabled button; sizes of Home and Again; arrow at the end of Next (CSS only, `card.js` stays as it is).
- **Done when** no `#1c2b4a` is left in `src/ui/`, `index.html` or `public/favicon.svg` (`extras/plates.js` has one too: leave it to the graphics thread); German and Polish still fit on 320x568 on the play screen, the card, rooms and shelf; the game makes no request to another host; the first download is reported before and after; no text jumps out of its box when the font arrives.

### DS2: no tap wasted, nothing lost (findings 1 and 3)
**Done** in `5baead7`; report in `docs/progress/fix-DS2.md`.
Build it as described. F2a in [fun-plan.md](../fun-plan.md) comes after it and lets a toy drive when the finger lifts.
**Size** S.
- **Owns** `src/app/game.js`, `src/contracts.js`, `src/render/scene/BoardScene.js` (one method), `tests/app/`, `tests/e2e/`.
- **Done when** a test taps three free toys 120 ms apart in level 1 and the chest reaches 3/4; Start over followed by Step back restores the position; Home followed by Play does too; from a dead end both give a solvable position; a solved level starts fresh.

### DS3: no thread of its own, goes into graphics GB (findings 4, 6 and 7)
**Done** in `fc2682b` (GB); report in `docs/progress/fix-GB.md`.
GB in `graphics.md` owns these files and fixes the chevrons. Add to its work:
- the point at 1.0 for the top row, and the two notes on chevrons (finding 4);
- light and wobble for the remaining sleepers at a dead end (finding 6); GB then owns `play` in `BoardScene.js` as well;
- a deep sleeper that differs by shape (finding 7).
- **Also done when** a test over all 40 levels and the five sizes in the table of finding 4 finds no toy body above the bottom of the labels; in level 40 at 375x667 someone who does not know the level can point out the two deep sleepers; no chevron hides a plate's arrow.

### DS4: a reward worth having (findings 2 and 10)
**Changed on 2026-12-22.** The owner wants a toy only for a real achievement, not for every level. So there is no plank of eight on the card. What DS4 builds, owns and has to prove now stands in [fun-plan.md](../fun-plan.md), and R1 there comes first. From finding 2 the pop, a button that works at once, a low card that leaves Pip in view and the calm version still count; from finding 10 the toy that dances when the shelf opens.
**Size** L.

### DS5: Pip as a helper (findings 5 and 8)
**No thread of its own any more** (2026-12-22): it is built inside F2b of [fun-plan.md](../fun-plan.md), which lets Pip help in three steps. What stands here still counts there.
**Done** in `e430e9b`; report in `docs/progress/F2b.md`.
**Size** M.
- **Owns** `src/ui/play/{index,coach,place}.js`, `play.css`, `tests/ui/play/`.
- **Done when** a tap on Pip answers in every state of the coach, in tests; a hint is never given earlier than the finding says; the bubble leaves the chest free at 1024x768; right to left and left-handed look right.

### DS6: levels that arrive, a landing you can feel (findings 9, 12 and 13)
**Done** in `79296a4`; report in `docs/progress/fix-DS6.md`.
**Size** M.
- **Owns** `src/render/scene/{cast,BoardScene}.js`, `src/app/game.js`, new `src/platform/buzz.js`, `src/ui/home/{rooms.js,home.css}`, `tests/render/scene/motion.test.js`.
- **Done when** toys pop in within 0.45 s and a tap in that time counts; undo and Start over do not replay it; a device without `vibrate` gives no error.

## Order and overlap

All other audits were on `develop` when this part was written.

1. Code structure CS1 and CS2 first. CS1 gives `src/app/game.js` its first tests, CS2 moves the icons.
2. **DS1** before the fixes to settings (P2 there), rooms and shelf, which use its styles. One thread at a time should own `src/ui/base/`.
3. **DS2** after performance P1, **DS5** beside it.
4. **DS4** after R1 of `fun-plan.md`, DS1, DS2 and performance P1 (all touch `game.js`, `play.css` or `portrait`), and not beside P3 of settings, which changes the same card.
5. **DS6** last, after graphics GB and GC. Performance P2 lets the board rest when nothing moves: new movement must tell it so.

Agreements with the start-screen audit:
- Its S3 draws the name as an outline, so it needs no font. The font in DS1 is for the headings, numbers and large buttons on all other screens. DS1 can go ahead without the font if the owner prefers no download.
- Its finding 9 hides the focus ring until the first key press, on the start screen only. Do that once, for the whole game, in `src/ui/base/`. That also takes the ring away from Next after a win.
- Its S1 comes before DS4 and DS6 where they touch `src/ui/home/`.

| File | Packages here | Also wanted by |
| --- | --- | --- |
| `src/app/game.js` | DS2, DS4, DS6 | code structure CS1, CS2; performance P1 |
| `src/render/scene/BoardScene.js` | DS2, DS6 | performance P1, P2, P3; code structure CS3; graphics GA, GB |
| `cast.js` | DS6 | code structure CS5 |
| `src/ui/base/*.css` | DS1 | start screen, settings and parents, code structure CS2 |
| `src/ui/play/*` | DS1, DS4, DS5 | code structure CS2; settings P3 (`card.js`, `play.css`) |
| `src/ui/home/*` | DS4, DS6 | start screen, code structure CS2, performance P2 |
| `src/contracts.js` | DS2, DS4 | code structure, performance P3 |
| `package.json`, offline files | DS1 (font) | PWA |

If time is short: DS2 and graphics GB are small and take away the moments where the game seems not to listen or cannot be read. DS4 brings the most joy.

## Bugs found in Pocket Forts

For the separate Forts thread. Lines are from Forts `main` f685ff0. All measured in Chromium at a touch size, with a new save.

1. **Island names are cut off in the middle of a word on a phone.** `src/styles.css:179` (`.level-button .level-name`) hides what does not fit, and a long single word cannot wrap. There is no "…" either. Names cut off, of 200: Dutch 43 at 320 px, 10 at 375 px, 8 at 390 px; German 18 at 375 px, 14 at 390 px; French 6 at 375 px, by 2 or 3 px; English none. Worst: "ZandloperSchuilplaats" loses 46 of 135 px at 375 px. *Fix:* let the word break (`overflow-wrap: anywhere`, with `hyphens: auto`); two lines are already allowed. Check that all 16 languages fit in two lines at 320 px, else use a smaller letter there.
2. **"Ready to play offline!" lies over the headline.** On the first visit at 375x667 the message covers y 136 to 183 and the headline starts at 151, for 2.6 s. Also at 390x844 (161). `src/styles.css:221` and `:439` put the messages just below the top bar, on the start screen too; `src/main.js:937` shows it. *Fix:* on the start screen on a phone, show it at the bottom or not at all.
3. **The top buttons lie over the name.** At 375 px wide "POCKET" runs to x 125 and the first button starts at 111. `src/styles.css:764-771` lets the name shrink, but its text does not. The start-screen audit saw this at 320 px too, and lists more start-screen points under "For Pocket Forts".
4. **Text of 8 and 9 px in the game.** On a phone "ISLAND 1" is 8 px and the names of the two sides 9 px; 40 rules in `src/styles.css` are 11 px or smaller (for example 180, 425 and 535). `docs/visual-direction.md` section 2 says 16 px is the minimum for age 7. *Fix:* at least 12 px on what a child reads during play; that needs a look at the room in the pill, so it is a design job and not a one-line fix.
5. **A document that is wrong.** `docs/visual-direction.md` section 1 names ink `#1C2B4A` and a sunflower main button; the game has `#173f45` and turquoise (`src/styles.css:2` and `:73`). Correct the document, not the game.

Not a bug: restarting from the top bar has no question, but the button must be held.

## Not checked

- A real phone or tablet, a real finger, Safari. Apple's rounded letters are known, not seen here: these screenshots use a Linux font.
- A child. Findings 1, 3 and 5 are about what children are likely to do; the child test (`docs/playtest.md`) is the proof. Its sheet already has lines for mis-taps and for silence.
- The sound, by ear.
- Speed. Times above come from the code; the software renderer here is slower than a device.
- All 16 languages on these screens. D2 did that, and this audit adds no text.
- Body heights in finding 4 are boxes around the models, without the wind-up key, which may stick out a little more.
