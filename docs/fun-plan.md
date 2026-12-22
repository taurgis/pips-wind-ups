# Fun plan: more to think about, more to choose, a calm end

Written on 2026-12-22. **The owner chose all six proposals of [research/kids-fun.md](research/kids-fun.md) on 2026-12-22**, making your own mat last, after level 80. Why each one: section 6 there. The details below are ours and can still change.

**On hold since 2026-12-22: F3, F4, F5, F5b, and DS4 and L6 next to them.** The owner wants rewards only for real achievements. The new form is worked out in section 11 of that report and waits for their choice; these packages are corrected after it.

Each package is one thread. Work as described in `CLAUDE.md`: push to `develop`, no pull request, report in `docs/progress/<package>.md`. Every package corrects the documents its change makes untrue, in the same push, and writes its texts in all 16 languages. Names like DS4 and SET-P3 are the fix packages in `docs/audit/`, names like L2 are in [level-plan.md](level-plan.md), V-A to V-C in [research/visual-upgrade.md](research/visual-upgrade.md).

## 1. Rules for all of them

- Nothing here is ever needed to go on. No counts of what is missing, no "almost there".
- Every new sign reads from shape as well as colour. Everything that moves has a calm version.
- New save fields get a line in `sanitize()`, in `app/merge-saves.js` and in `resetProgress()`, with a test each. The save's `VERSION` stays 1.
- `src/contracts.js` changes in a small commit of its own, first. `card.js` stays under 400 lines by giving each part its own file.

## 2. Order

```mermaid
flowchart LR
  L2[L2 level tools, with F1] --> L7[L7a-d levels]
  DS2[DS2 taps] --> F2A[F2a look with a finger]
  GB[GB with DS3] --> F2A --> F2B[F2b with DS5: Pip helps in steps]
  DS4[DS4 card] --> SETP3[SET-P3 rest card] --> F5[F5 calm end] --> F4[F4 choose a mat] --> F3[F3 wishes] --> L6[L6 pages]
  L2 --> F4 & F3
  L5[L5 rooms] & F5 --> F5B[F5b surprises]
  L8[L8 levels 41-80 live] --> F6A[F6a mats: rules, save] --> F6B[F6b mats: screen]
```

| Package | Size | After | Shares files with, so not beside |
| --- | --- | --- | --- |
| F1 | S | inside L2 and L7, no thread of its own | |
| F2a | M | DS2, GB with DS3 | DS6, SND-2, V-C, L4, F2b |
| F2b, replaces DS5 | M | F2a | DS4, F3, F4, F5, L8 |
| F5 | S-M | DS4, SET-P3, ST-S1 | F2b, F3, F4, L6 |
| F4 | M | L2, F5, DS6 | F2b, F3, F5, L6 |
| F3 | L | L2, F4 | F2b, F4, F5, L6, V-A, L3 (`render/toys/`) |
| F5b | M | L5, F5 | L4, V-B |
| F6a | M | L8 | |
| F6b | L | F6a | L9 (`main.js`, `tests/e2e/`) |

L8 now also waits for F2b, F3 and F4, because page 2 has their dots, wishes and "try first". F5b does not hold anything up. CS6 and CS7 stay last, after F6b and L9.

DS5 is no thread of its own any more: F2b does its findings 5 and 8 together with the help in steps. DS2, DS4 and SET-P3 stay as they are.

## 3. Packages

### F1 Levels where two steps ahead pays
Part of L2 (the measure) and L7 (the choice of levels). The text is in [level-plan.md](level-plan.md), sections 2, 3 and 6.

### F2a Look with a finger
**The child** puts a finger on a toy and its road lights up. A sleeper beside that road lights up too, with a dotted line along its own road to whatever is in the way. Lifting the finger sends the toy. Sliding away cancels.

**Owns** new `src/core/look.js`, `src/core/session.js` (one method), `src/input/TapInput.js`, `src/render/scene/{BoardScene,highlights}.js`, `src/app/game.js`, `src/main.js` (the handlers of `createTapInput`), `src/contracts.js`, their tests.
- `session.look(i)` returns facts only: `{ roads: { toy, path, by, jack? }[], tiles }`. The first road is the toy's own. Then one for each sleeper it would wake, worked out with the tapped toy gone. It stops there: no second link of a chain, and nothing about solving.
- A sleeper under the finger shows the tiles from which it can be woken. A blocked toy shows its road up to what is in the way. An alarm clock lights the sleepers without their roads, or the mat becomes a tangle. A frog shows the tiles it lands on.
- `board.look(view | null)` draws it: the road as filled tiles, a sleeper's road as dots, whoever is woken with a ring. F2b uses the same method.
- `TapInput`: pointer down shows the look, in the next frame. Pointer up on the same toy, or within 24 px of where the finger landed, taps. Moving further away takes the look away, and coming back brings it. `pointercancel` cancels. Every finger counts by itself, so a resting palm blocks nothing. The keyboard's marker shows the same look.
- While the board plays, a finger gives no look, but lifting it still counts as a tap for DS2's list.
- Undo, Start over, Home and a new level clear it.

**Watch out** The game now answers when the finger lifts, not when it lands. That is about a tenth of a second later on a quick tap. The lit road must fill that gap. Keep the 250 ms rule for a jumpy finger.

**Done when** the rules' answer for a look equals the first drive of `tap(i)`, for every toy in every position reached by a solution of levels 1 to 40 and the drafts; three toys tapped 120 ms apart still all drive; a tap that slides 20 px counts, one that slides to another tile does not; a look adds at most two draw calls and none when no finger is down; screenshots of levels 7, 17, 25 and 33 with a finger down, also in greyscale; the full browser test is green.

### F2b Pip helps in steps (with DS5)
**The child** taps Pip, or is quiet for a while. Pip first asks a question and lights up the sleeper it is about. Only when that is not enough does he say more.

**Read** findings 5 and 8 of `docs/audit/design.md`. Their fixes and "Done when" count here too, except that a tap on Pip goes to the next step instead of pointing at once.
**Owns** `src/ui/play/{index,coach,place}.js`, `play.css`, `messages*.js`, new `src/core/help.js`, `src/core/session.js` (one method), `src/app/game.js` (passing it on), `src/contracts.js`, `tests/ui/play/`, `tests/core/`.

| Step | Pip says | On the mat |
| --- | --- | --- |
| 1 | `play.askWake`: Wie kan hem wekken? / Who can wake him up? | the sleeper and the tiles around it |
| 2 | `play.askWay`: Wie staat er in de weg? / Who is in the way? | that sleeper's road and what stands in it |
| 3 | `play.try`, as now | the hand on a toy that keeps the level solvable |

- **Which sleeper:** follow the solver's hints from here. It is the first sleeper that drives off on the way. `session.help()` returns `{ sleeper, by, jack? }`, or null when nobody sleeps any more.
- Skip step 2 when nothing is in its way. With no sleeper left, or none that a solution still sends off, go to step 3 at once.
- The next step comes with a tap on Pip, or after 25 quiet seconds, or after another dead end. A toy that drives off starts again at step 1. Step 3 keeps the limit of finding 5 (after a dead end, or 10 seconds without a tap).
- At a dead end nothing changes: "Step back?" and the button.
- **Try first.** On the Show level of a new idea (levels 41 and up with `teach`) the hand waits 8 seconds, and Pip's line comes after the first tap or together with the hand. Levels 1 to 40 keep their opening: level 1 has to teach tapping itself.

**Watch out** The best study we found saw no gain from hints in a puzzle game, and concrete ones did better than questions. That is why step 3 stays within reach, two taps away.

**Done when** what DS5 asks is done; a test walks all three steps in every state of the coach; in every position with a wrong choice, in levels 1 to 40, `help()` names a sleeper; both new lines fit the bubble in 16 languages at 320x568.

### F5 A calm end after each room
**The child** has filled the eighth place of a plank. The light on the mat turns to evening, the eight toys on the plank yawn and fall asleep, and Pip waves. Two buttons of the same size and colour: "Done for now" and "Next room".

**Owns** new `src/ui/play/room-end.js`, `src/ui/play/{card.js,play.css,messages*.js}`, `src/app/{game,menus}.js`, `src/contracts.js`, `src/ui/home/{start.js,home.css}`, `tests/ui/play/`, `tests/app/`.
- It replaces the ordinary card for place 8 of a set, only the first time that level is solved. A replay gets the ordinary card. It builds on DS4's full plank.
- Neither button is yellow and neither gets the focus ring first. "Done for now" goes to the start screen, which stays in evening colours until Play is tapped.
- The card is low and leaves the empty mat and the room in view (F5b needs that).
- With a break or a limit of SET-P3 the rules of that card win: no "Next room" when the time is up.
- After the last level of the game the second button is the shelf, as now.
- **Texts** `play.roomDone` (Kamer opgeruimd! / Room tidied up!), `play.enough` (Klaar voor nu / Done for now), `play.nextRoom` (Volgende kamer / Next room).

**Done when** levels 8, 16, 24, 32 and 40 show it once; both buttons have the same size in 16 languages at 320x568 and 667x375; nothing starts by itself, however long one waits; calm motion shows the sleeping toys at once.

### F4 Choose your next mat
**The child** always has two mats to choose from, as small pictures with one to three dots. One that does not appeal can wait.

**Owns** `src/ui/home/{progress,rooms,start}.js`, `home.css`, `messages.js`, new `src/ui/base/mini-mat.js`, `src/ui/play/{card.js,play.css}`, `src/app/{game,menus}.js`, `src/contracts.js`, `tests/ui/home/`, `tests/app/`.
- **Open** is a level when at most one level before it is unsolved, and the first level of its set is solved or it is that first level itself. A test proves: with any unsolved level left, at least one is open.
- **Next** (Play on the start screen, the large button on the card) is the first unsolved level after the highest solved one, if it is open. Otherwise the first unsolved level. So a mat that was passed over does not come back by itself.
- **The other** is the open level that is not Next, if there is one.
- Card: one large Next; below it two small buttons of the same size: the other mat, and Again. Nothing else may be added below. No other mat on the end of a room (F5).
- The picture: tiles, dark squares for toys, round purple ones for sleepers, long ones for trains. It is a flat drawing in SVG from the level data, not a render.
- Dots: `level.dots`, made and checked by L2. 1: cannot go wrong. 2: thinking one tap ahead is enough. 3: more. Shown beside the picture on open levels only.
- **Texts**, for screen readers and as a label: `base.dots.1` Rustig / Easy, `.2` Denken / Thinking, `.3` Pittig / Tricky.

**Done when** saves with 0, 12, 40, and 12 plus 14 solved give the right Next and other, in tests; a child can play the whole game without ever solving level 13; the card fits without scrolling at 320x568 and 667x375 in German and Arabic; the rooms screen is readable in greyscale.

### F3 A wish from Pip
**The child** has solved a level. On Again stands a toy with a party hat and three keys: can it go home first? Each drive uses up a key. In time: the toy on the shelf keeps its hat. Not in time: Step back gives the key back, as often as wanted.

**Owns** new `src/ui/play/wish.js`, `src/ui/play/{index,card}.js`, `play.css`, `messages*.js`, `src/app/{game,shelf,state}.js`, `src/app/merge-saves.js`, `src/platform/store.js`, `src/contracts.js`, `src/render/shelf/`, `src/render/toys/` (the hat), the `wish` line in `src/levels/room-*.js`, their tests.
- L2 gives `Level.wish`: `{ toy, keys }` or `{ parade }`, and `src/core/wish.js`, which tells from the positions so far how many keys are left and whether the wish is `open`, `granted` or `missed`.
- **Levels 1 to 40** get a wish here, with `npm run levels wishes`. Take "first" with 3 or 4 keys where it exists, else a parade. Six levels have none (1, 2, 4, 5, 6 and 25) and show the plain Again button. Between two toys, take the one that looks nicest with a hat and that is not in the chest by accident: guess below 25%.
- **During a wish** a small strip beside Pip shows the toy and its keys as pictures. Pip's bubble stands above it. The toy on the mat wears the hat.
- **Granted** is when the toy is home in time, or the parade has driven, and the mat can still be emptied. It is stored at that moment, and nothing takes it away. Then the child simply plays on.
- **Missed** is said when the keys are gone, not before. Step back then goes to the last position from which the wish can still be granted, just as it does at a dead end. Playing on is fine too: the mat still counts as solved.
- **Save** `wishes: number[]`, like `solved`.
- **Never** a number of wishes, a mark on levels without one, or a wish that opens something.
- **Texts** `play.wish.first` (Breng deze eerst thuis! / Bring this one home first!), `play.wish.parade` (Stuur er {n} in één keer! / Send {n} in one go!), `play.wish.gone` (Sleutels op. Stapje terug? / Out of keys. Step back?), `play.wish.done` (Gelukt! Een feesthoed! / You did it! A party hat!).

**Watch out** If it feels like pressure in the child test, keep only the parade. So keep the two kinds apart in the code.

**Done when** level 7 with the yellow mouse and three keys works as in section 5 of the research; a test grants every wish with a solution of the solver, misses it, steps back and grants it again; wishes survive export, import and two tabs; the strip covers no toy at 320x568; the shelf stays in its budget with 40 hats.

### F5b Small surprises in the empty room
**The child** can tap three things in the room at the end of a room: a rubber duck quacks, a lamp clicks.

**Owns** `src/render/rooms/`, new `src/render/scene/extras/surprises.js`, `src/render/scene/{scenery,picking}.js`, `src/app/game.js`, `src/audio/` for new short sounds, their tests.
- Only while the card of F5 is open. During a level the same things are plain props, and a tap on them does nothing.
- Three per room, ten rooms. They stand clear of the card and the chest at all sizes. They are meshes of their own so that they can move, one draw call each.
- Mostly existing sounds at another pitch. Quiet, under half a second, never startling.

**Done when** each of the thirty was tapped in a test and looked at in a picture; the fullest level stays inside the budget of all three qualities; calm motion keeps the sound and drops the movement.

### F6a Own mats: rules and save
**Owns** new `src/core/repair.js`, `src/platform/store.js`, `src/app/merge-saves.js`, `src/contracts.js`, their tests.
- `advise(level)` returns `{ ok: true }`, or a toy to turn and the way it should face, or a toy to take away. Turning comes first, because it repairs 77 to 100% of random mats (research section 5).
- Limits: 4x5 or 5x6 tiles, robot, mouse and train, at most 10 toys and 3 sleepers. An empty mat gives no advice.
- **Save** `mats`: six places, each empty or a mat. `sanitize()` rebuilds a mat from known values only and drops one that `compile` refuses, because a backup file can hold anything. With two tabs, the place that was changed here wins and the rest comes from the other tab.

**Done when** 1,000 random mats that cannot be solved get advice, and following it step by step always ends in a mat that can; advice takes under 50 ms for the fullest mat in Node; a damaged or enormous `mats` field never breaks a save.

### F6b Own mats: the screen
**The child** opens an empty mat, puts toys on it and turns them. Pip nods as soon as it can be solved, or looks at the toy to turn. Then Play, or hand the device to someone else.

**Owns** new `src/ui/make/`, new `src/app/make.js`, `src/main.js`, `src/app/game.js` (a level that is not in the list), `src/ui/home/rooms.js` (the way in), `src/contracts.js`, `tests/ui/make/`, `tests/app/`, `tests/e2e/`.
- Way in: one button on the rooms screen, there from the moment level 8 is solved. No announcement.
- No dragging needed. Choose something in the tray, tap a tile: it stands there. Tap a toy on the mat: it turns a quarter. With the nightcap chosen, a tap puts a toy to sleep or wakes it. With the bin chosen, a tap takes it away.
- The board is the real board. Colours come by themselves, never the same beside each other.
- Everything is kept at once in one of six places. Emptying a place can be taken back until the child leaves the screen.
- Playing: the ordinary play screen, with Step back and Pip's help. The card says "Hooray!" with Again and Change. No toy for the shelf, no wish, no dots, no level number, and nothing in `solved`.
- A mat that cannot be solved can be played too. The dead end then says what it always says.
- No names, no text to type, no sharing outside the device. Play time counts as in a level.
- **Texts** `make.title` (Mijn matten / My mats), `make.empty` (Nieuwe mat / New mat), `make.works` (Dit kan! / This works!), `make.turn` (Draai deze eens? / Try turning this one?), `make.tooFull` (Haal er eentje weg? / Take one away?), `make.play` (Speel / Play), `make.change` (Verander / Change), `make.bin` (Weg / Bin).

**Done when** in a browser a mat is made, played, changed, kept over a reload and emptied, by touch and by keyboard; everything fits at 320x568 and 667x375, in German and Arabic; a full mat stays inside the drawing budget; the screens are shown in the conversation.

## 4. For the child test

Add to `docs/playtest.md` in the package that builds it, in Dutch and English:
- F2a: does the child find out alone that a resting finger shows the road? Does a tap still feel quick?
- F2b: does the child look at the lit sleeper, or only wait for the hand?
- F3: does the child tap the wish? What does it say when the keys are gone?
- F4: which mat does it choose, and why?
- F6b: whom does it hand its mat to?
