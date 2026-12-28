# Level plan: from 40 to 200 levels

**Built** (2026-12-22 and 23). This is the record of what was planned and why; nothing here is an open task. To change the game, start at [how-to.md](how-to.md).

Written on 2026-12-22. Why it looks like this, and the exact rules of the new toys: [research/level-variety.md](research/level-variety.md). **The owner chose the four new ideas on 2026-12-22.** The other choices below are proposals that can still change.

**Changed on 2026-12-22, after the owner's choice:** levels must now and then ask for two taps ahead (F1 below), because one rule of thumb solves nearly all drafts: [research/kids-fun.md](research/kids-fun.md). The other packages of that choice, F2 to F6, are in [fun-plan.md](fun-plan.md). L2, L5, L6, L7 and L8 changed with it.

Each package in section 6 is one thread. Work as described in `CLAUDE.md`: push to `develop`, no pull request, report in `docs/progress/<package>.md`. Every package also corrects the documents its change makes untrue, in the same push.

## 1. What the child gets

- Levels 1 to 40 stay exactly as they are. They work, and saves depend on them.
- 160 new levels, in 20 new sets of eight. A **set** is what a room is today: eight levels in one room, and one toy for the shelf when all eight are solved.
- Five new rooms, each bringing one new thing. The five old rooms come back in evening light and with new combinations.
- Five **pages** of five sets. The rooms screen shows one page at a time, so it keeps the layout it has now.

| Page | Sets, in playing order (new idea in bold) |
| --- | --- |
| 1 (levels 1-40) | Playroom, Bathroom, Kitchen, Garden, Attic: unchanged |
| 2 (41-80) | 6 Pond **frog**, 7 Playroom, 8 Clockmaker **alarm clock**, 9 Bathroom, 10 Toy shop **shaped mats** |
| 3 (81-120) | 11 Kitchen, 12 Bedroom **music box**, 13 Garden, 14 Pond, 15 Fairground **jack-in-the-box** |
| 4 (121-160) | 16 Attic, 17 Clockmaker, 18 Playroom, 19 Bedroom, 20 Bathroom |
| 5 (161-200) | 21 Toy shop, 22 Kitchen, 23 Fairground, 24 Garden, 25 Attic |

No set brings something new directly after another new one, except the toy shop after a mixed set. After page 3 nothing new comes; pages 4 and 5 live from combinations.

### Ideas per set
Three bundles per set, used in turn. Every set may also have sleepers, chains and trains.

| Set | Bundles | Set | Bundles |
| --- | --- | --- | --- |
| 6 | frog | 16 | deep + clock, deep + jack, deep |
| 7 | frog, none, frog + plates | 17 | clock + jack, clock + frog, music + clock |
| 8 | clock | 18 | music, frog + jack, shape + jack |
| 9 | clock, frog, none | 19 | music + plates, music + deep, music + jack |
| 10 | shape, shape + frog, shape + clock | 20 | jack, frog + clock, jack + frog |
| 11 | plates + frog, plates + shape, plates | 21 | shape + friends, shape + music, shape + deep |
| 12 | music | 22 | plates + jack, plates + music, plates + clock |
| 13 | friends + clock, friends + music, friends + frog | 23 | jack + deep, jack + frog, jack + music |
| 14 | frog + music, frog, frog + shape | 24 | friends + jack, friends + frog + plates, friends + music |
| 15 | jack | 25 | deep + music + frog, deep + clock + jack, music + jack + plates |

At most three ideas besides sleepers in one level.

## 2. Board size and difficulty per level

The mat goes up and down inside every set. 5x7 is the largest, because a sixth column makes tiles smaller than our minimum on a phone. What grows over the game is how full the large mats are and how many wrong choices they offer.

Two rhythms take turns, so that the child does not feel a pattern. Odd sets use A, even sets use B.

| Place | A: role | A: mat | B: role | B: mat |
| --- | --- | --- | --- | --- |
| 1 | Show | 4x5 | Show | 4x5 |
| 2 | Use | 5x6 | Use | 5x6 |
| 3 | Stretch | 5x7 | Small and sly | 4x4 |
| 4 | Small and sly | 4x4 | Stretch | 5x7 |
| 5 | Twist | 4x6 | Breather | 5x5 |
| 6 | Peak | 5x7 | Twist | 4x6 |
| 7 | Breather | 5x5 | Peak | 5x7 |
| 8 | Treat | 5x7 | Treat | 5x6 |

```text
tiles
35 |     #     #   #         #     #
30 |   #                 #           #
25 |             #             #
24 |         #                   #
20 | #                 #
16 |       #               #
     1 2 3 4 5 6 7 8   1 2 3 4 5 6 7 8   place
     rhythm A          rhythm B
```

Each role asks for this. "Win" is the chance that random tapping clears the level.

| Role | What it is for | Toys, pages 2-3 | Toys, pages 4-5 | Win, page 2 | page 3 | page 4 | page 5 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Show | The new or returning idea, alone. Cannot go wrong | 5-7 | 5-7 | 100% | 100% | 100% | 100% |
| Use | The same idea, one possible mistake | 7-9 | 7-9 | 70-95% | 65-90% | 62-87% | 60-85% |
| Stretch | A larger puzzle | 9-11 | 10-12 | 50-75% | 45-70% | 42-67% | 40-65% |
| Small and sly | Few toys, much thinking | 5-7 | 5-7 | 45-80% | 40-75% | 37-72% | 35-70% |
| Twist | The idea with something from before | 6-9 | 6-9 | 50-75% | 45-70% | 42-67% | 40-65% |
| Peak | The hardest of the set | 10-13 | 11-14 | 35-60% | 30-55% | 27-52% | 25-50% |
| Breather | Shorter and lighter | 7-9 | 7-9 | 55-85% | 50-80% | 47-77% | 45-75% |
| Treat | A chain of five or more | 10-13 | 10-14 | 60-100% | 60-100% | 60-100% | 60-100% |

On a shaped mat, one toy less for every two missing tiles. The trial of the research filled every place with these ranges, all in rhythm A; rhythm B uses the same recipes in another order, except its treat on 5x6 (new, not tried).

### Two taps ahead (F1)
The win chance says how far guessing gets, not how much thinking a level takes. So there is a second number: how often a player wins who looks one or two taps ahead and avoids the trouble they see coming (a sleeper that dozes off again, a toy put to sleep, a mat where nothing can drive). `docs/reference/kids-fun/planner.mjs` has the working prototype; it takes 0.2 seconds for all 200 levels.

| Role | Looking one ahead wins | Looking two ahead wins |
| --- | --- | --- |
| Small and sly, sets 6 to 25 | at most 65% | at least 95% |
| Peak, sets 9 to 25 | at most 65% | at least 95% |
| Breather, Use | always | always |
| Stretch, Twist, Peak in sets 6 to 8 | no rule | at least 95% |

- Sets 6 to 8 have one such level each, as a gentle start. After that two per set, never next to each other.
- In the trial every small and every peak place could be filled. The peaks of sets 6 to 9 and 11 to 14 were rare (1 to 6 finds in 25 seconds). The finder of L2 changes mats step by step for these places and fills each in seconds, in both rhythms.
- In Stretch and Peak at most about half of the taps come after the last moment that something can go wrong. This is a wish, not a rule for the checker.
- A draft that does not fit its place under these rules moves to another place or is replaced.

These ranges replace the table of rooms in `design.md` section 4 for levels 41 to 200 only.

## 3. What makes a level good enough

`npm run levels check` refuses a level unless:
1. everything that holds today holds (three directions, no empty sides, at most six toys that can go at the start, sleepers can be woken, plates turn a toy);
2. it is in the ranges of its role, both tables of section 2;
3. its new idea matters: a frog jumps over a toy that stands there at the start; a clock wakes at least two sleepers; except for Show and Treat, a music box or a jack causes at least one possible dead end;
4. it is not too alike: the three rules in section 4 of the research;
5. it has at most seven kinds of toys (drawing cost) and 14 toys;
6. its `dots` are what the measure of F1 says (1 cannot go wrong, 2 one tap ahead always wins, 3 more), and its `wish`, if it has one, can be granted.

And a person or thread looks at each one. By eye: does it have a recognisable shape or a joke? Is the first tap of a Show level near the middle? Can you say in one sentence what is special? **That sentence goes into the level data as a comment.** If the sentence is the same as for a level nearby, take another layout.

## 4. Shelf, saves and cost

**Shelf.** Changed on 2026-12-22: no toy for every level any more, but one for each tidied set and for about eight clever moments ([fun-plan.md](fun-plan.md), R1 and DS4). At 200 levels that is about 33 toys, so the shelf needs no pages. A set gives its room's own toy. Rooms come back up to three times, so toys get a **finish**: plain, spots, stripes. No two toys on the shelf have the same kind, colour and finish. Children who had toys for levels 1 to 40 keep them.

**Saves.** Solved level numbers are stored, up to 999, so nothing has to be converted for new levels. The clever moments and the toys from before are two small lists beside them (R1, DS4).
- Numbers 1 to 40 keep their level. New levels only come after them, never in between.
- A child who had finished everything finds level 41 open. "Next" on the card of level 40 leads there instead of to the shelf.
- Add pages in order. `src/levels/index.js` never has a gap, so page 3 waits for page 2.
- A test loads a save with 1 to 40 solved, and one with 1 to 12, and checks the next level and the shelf.

**Drawing.** A kind of toy costs a few draw calls, however many there are. Measured with all 200 levels, the most is level 40's: 47 calls of the 80 allowed on High, 46 of 60 on Balanced, 23 of 40 on Battery saver, and no new level needs more (`docs/research.md`). The shelf draws at most 33 toys, and 40 on the page of toys from before.

**Download.** The 200 levels are 10.6 KB of data compressed, 2.6 KB of it the first 40. The game's script is 197 KB compressed and everything kept for playing offline 1.3 MB; the limit is 1.5 MB.

**Test time.** `npm run levels check` stays under a few seconds. The browser test does not scale: 40 levels took 621 seconds in CI, so all 200 in a row would take close to an hour. With the choice below, a push with 200 levels took 7 minutes on GitHub, checks and deploy included. Therefore:
- Every level: solved in Node through the rules **and** through the real board without a screen, as `tests/render/scene/play.test.js` does for the reference levels.
- In the browser on every push: the first set in full and then Show, Peak and Treat of each set, 80 levels at 200, in five parts (`tests/e2e/parts.mjs`).
- In the browser by hand (`workflow_dispatch` with `all`, or `PIP_ALL=true npm run e2e`), and before a new page goes live: all of them, in ten parts.

## 5. New texts

Twelve keys in 16 languages, 192 texts. L6 made seven of them (the room names and the two arrows), and also the card's line for a tidied room of rooms 6 to 10 (`play.earned.done.6` to `.10`); L8 added the other five. Shaped mats need no line; the hand is enough. Returning rooms use the same name with a number ("Kitchen 2").

| Key | Dutch | English |
| --- | --- | --- |
| `play.teach.frog` | De kikker springt over speelgoed heen. | The frog jumps over other toys. |
| `play.teach.clock` | Rinkel! Nu wordt iedereen wakker. | Ring! Now everyone wakes up. |
| `play.teach.music` | Sst, dit liedje maakt slaperig. | Shh, this song makes toys sleepy. |
| `play.teach.jack` | Het duveltje wisselt na elke tik. | Jack changes after every tap. |
| `play.stuckRoad` | Oeps, nog steeds dicht. Stapje terug? | Oops, still closed. Step back? |
| `home.room.6` to `.10` | Vijver, Klokkenmaker, Speelgoedwinkel, Slaapkamer, Kermis | Pond, Clockmaker, Toy shop, Bedroom, Fairground |
| `home.pageNext`, `home.pageBack` | Meer kamers, Vorige kamers | More rooms, Earlier rooms |

`play.stuckRoad` shows when nobody on the mat is asleep; otherwise the old line. "After every tap" means every tap that makes something leave. Page 2 has no jack, so whether the line is clear enough is still to be seen: L9 checks it with the pictures of set 15.

## 6. Packages

```mermaid
flowchart LR
  CS5[CS5 length and direction] --> L1[L1 rules]
  CS4[CS4 shared facts] --> L2
  L1 --> L2[L2 level tools] & L4[L4 board plays it]
  L3[L3 toys, box, mats] --> L4
  L5[L5 five rooms]
  L6[L6 pages]
  L2 --> L7a[L7a levels 41-80] & L7b[L7b 81-120] & L7c[L7c 121-160] & L7d[L7d 161-200]
  L4 & L5 & L6 & L7a --> L8[L8 texts, sound, page 2 live]
  L8 & L7b & L7c & L7d --> L9[L9 everything live]
```

The names CS, P, G, DS, SET-P and ST-S are the fix packages of `docs/audit/`; V-A, V-B and V-C are in `docs/research/visual-upgrade.md`. **"After" means: its report says done on `develop`.** Do not start L-packages beside a fix package that owns the same files.

| Package | Size | After these fixes | And after |
| --- | --- | --- | --- |
| L1 | L | CS4, CS5 | |
| L2 | M | CS4 | L1 |
| L3 | L | CS3, GA, GB with DS3, GC, V-A | |
| L4 | L | CS5, GB with DS3, P1, P2, DS2, DS6, V-C | L1, L3 |
| L5 | L, may be two threads | CS3, GA, GC, P1, V-B | |
| L6 | S-M | CS2, CS4, DS1, DS4, DS6, ST-S1 | F5, F4, F3 (fun-plan.md) |
| L7a-d | M each | | L2 |
| L8 | M | SET-P3, SND-1, SND-2, SND-3 (`docs/audit/sound.md`) | L4, L5, L6, L7a, and F2b, F3, F4 (fun-plan.md) |
| L9 | M | P4 | L8, L7b, L7c, L7d |

CS6 and CS7 (type check, documents) run after L9, or before L1. Not in between: they touch every file.

### L1 Rules for the four toys and shaped mats
**Done** on 2026-12-22: [progress/L1.md](progress/L1.md). The solver's key holds all of a position whole (49 bits), so nothing had to be packed.

**Read** research section 5, `docs/reference/level-variety/rules.mjs` (compare with it; do not copy it).
**Owns** `src/core/`, `src/contracts.js`, `tests/core/`.
- `Level` gets `jacks?: { at, up }[]` and `holes?: Cell[]`; kinds `frog`, `clock`, `music`. Facts about a kind (length, jumps, wakes all, puts to sleep) live in `core/toys.js` from CS5.
- `Position` gets `lulled` (toys put to sleep) and `beat` (0 or 1). The solver's memory key must hold them: `gone + stirred * 65536` is already up to 32 bits, so pack only deep sleepers and toys beside a music box, or use a two-part key. A number stays exact up to 53 bits.
- `Outcome`: a frog's path cells carry `hop: true`; `wakes[].effect` gets `'lull'`; `drive` gets `beat: true` when the boxes change. Push the contract change first, as its own commit.
- Problems the checker must refuse: a toy or plate on a box; two clocks or two music boxes; one of them asleep or a friend; a friend next to the music box's road.

**Done when** levels 1 to 40 give the same win chance, taps and chain as before, and the same outcomes tap by tap; all 160 drafts in `docs/reference/level-variety/drafts.json` give the answers written there; 1,000 random games with the new toys undo to the exact earlier position; a test plays chains in a random order and finds no difference; the most positions the solver visits in any draft is reported.

### L2 Tools: ranges, level card, finder
**Done** on 2026-12-22: [progress/L2.md](progress/L2.md), which also says how L7a to L7d use the tools.

**Read** sections 2 and 3, research section 4, sections 4 and 5 of `research/kids-fun.md`, and what `progress/L1.md` says for L2.
**Owns** `tools/levels.mjs`, `tools/levels/`, new `src/core/wish.js`, `src/contracts.js` for two fields, the `dots` line in `src/levels/room-*.js`, `src/levels/index.js`, empty `src/levels/set-06.js` to `set-25.js`, `tests/tools/`, the set and room of a level in `src/shared/` (made by CS4).
- A level has a `set` (1 to 25, from its number) and a `room` (1 to 10, the scenery). One table says which set uses which room, rhythm and light. Rooms 1 to 5 keep their files.
- `rangeFor` knows roles and pages. Levels 1 to 40 keep today's ranges.
- `check` enforces section 3 and explains a refusal: `level 63: too like 58: same mat, ideas, toys, sleepers, trains, start, chain, cause`.
- `find -- --level 63` uses the bundle and range of that place and leaves out layouts too like existing levels. `show` draws the new toys. `check --draft` also reads sets that are not in the game yet.
- **F1:** `ahead.mjs` measures looking 0, 1 and 2 taps ahead, on the game's own solver. It is in `check`, `find` and `show`, and on the level card.
- **`Level.dots`** 1, 2 or 3, in the data of every level, 1 to 40 too; `check` refuses a wrong one. Nothing else in levels 1 to 40 changes.
- **`Level.wish`** `{ toy, keys }` or `{ parade }`, optional. `core/wish.js` tells from the positions so far how many keys are left and whether the wish is open, granted or missed. `npm run levels wishes -- 63` lists what is possible, with the chance of a guess and of the rule of thumb; `docs/reference/kids-fun/wishes.mjs` has the working prototype. F3 puts the wishes into levels 1 to 40.
- `tests/levels/levels-11-40.test.js` says "five rooms of eight": limit that to page 1.

**Done when** `check` is green for 1 to 40 and refuses a copy of level 20 placed at 63, with the reason; `find` gives five layouts for every place 41 to 200, both rhythms, within a minute per place, and at least three within five minutes for the places that need two taps ahead; looking ahead and the wishes give the numbers of the prototypes for levels 1 to 40 and the drafts (dots 1 to 40: 11 with one, 25 with two, 4 with three).

### L3 The look of the new toys, the box and shaped mats
**Done** on 2026-12-22: [progress/L3.md](progress/L3.md). The board shows the mats and toys; the jack is drawn by `extras/jacks.js`, which L4 puts on the board.

**Read** `design.md` section 7, the graphics audit, research section 5.
**Owns** `src/render/toys/`, `src/render/scene/extras/jacks.js`, `src/render/rooms/kit.js`, `tools/gallery.html`, their tests.
- Frog: tin, long back legs. Clock: two bells, clear front. Music box: a small drum with a dancer and notes. All read from the front, the back and the side in four directions at 60 px, also in greyscale. Their special power shows in shape, not only in colour.
- Jack: down is a flat closed lid that looks safe to drive over; up is a tall figure on a spring that clearly closes the road. The two states must differ in greyscale.
- Mats with missing tiles, with their own edge, for all shapes in `docs/reference/level-variety/recipes.mjs`. The floor must not look like a tile.
- Finishes: spots and stripes in the existing materials, without a second mesh if possible. They are for the toys of rooms that come back, on the shelf; `app/shelf.js` says which toy has which.

**Done when** the budget test covers 16 toys of seven kinds with two jacks in all three qualities; gallery pictures at both sizes are shown in the conversation; every shape is drawn.

### L4 The board plays the new rules
**Done** on 2026-12-22: [progress/L4.md](progress/L4.md).

**Owns** `src/render/scene/` (except `extras/jacks.js`), `tests/render/scene/`, `src/app/game.js` for the cues.
- Motion from the *Outcome*: jumping in arcs, ringing with all sleepers waking in a quick wave, notes and a nightcap that lands on a toy, boxes that change together after the chain.
- Who sleeps comes from the position, no longer only from `toy.sleep`: chevrons, taps, undo and `show` must agree.
- The chevron of a frog sits on the tile where it lands.
- Dead end without a sleeper: the box that is up wobbles and lights up (DS3 does this for sleepers).
- Calm motion for all of it. The board must report itself as lively while boxes move (P2).

**Done when** a test plays a solution of every level and every draft on the board without a screen and compares the picture with the rules after each tap; undo in the middle of a chain leaves boxes and nightcaps right; no toy takes longer than 0.9 seconds.

### L5 Five rooms and evening light
**Built** on 2026-12-22 ([progress/L5.md](progress/L5.md)). On a phone held upright only the things behind the mat fit on the screen; the two beside it show on a wider screen, so F5b has to bring them into view (done: the camera steps back a little at the end of a room).

**Owns** new files in `src/render/rooms/`, `rooms/index.js`, `tests/render/rooms/`.
- Pond, clockmaker, toy shop, bedroom, fairground, made with the kit of CS3. Each has its own chest, colour and one thing to smile at.
- Three things in every room stand free of the chest, the mat and the low card, and are easy to recognise. They become the surprises of F5b in [fun-plan.md](fun-plan.md); here they are ordinary props.
- A second and third visit: other light and two or three other props, as values and not as a copied file. The evening light itself comes from V-B, which is built; `roomFor(room, visit)` gives the room of a visit ([architecture](architecture.md) section 3).
- The board keeps the room it built last (`render/scene/scenery.js`). Its key is the room object and every argument of `build`, so give each light and each set of missing tiles its own room object, the same one every time, or pass them to `build`.

**Done when** every room and light stays in budget with 16 toys; screenshots at 375x667 and 1024x768; toys and chevrons stand out in evening light, also in greyscale.

### L6 Pages for rooms
**Done** on 2026-12-22: [progress/L6.md](progress/L6.md), which also says what L8 and L3 must pick up.

**Owns** `src/ui/home/`, `src/app/{shelf,menus}.js`, `src/ui/play/card.js`, their tests.
- Rooms: the five tabs of one page, with a large arrow to the next and previous page. Opens on the page with the next level. The shelf has no pages: DS4 made room for all of it. (Since 2026-12-28 the rooms screen is a house with every set, [design.md](design.md) section 6, and the two arrow texts are gone.)
- Which levels are open and which is next: the rule F4 made in `ui/home/progress.js`. Pages change nothing about it. The page that opens is the one with Next.
- The card of level 40 goes on to 41 when it exists. "Everything tidied up!" only after the last level of the game.
- The toy of each new set, with finish. Room pictures for the five new rooms. Since DS4 the sets of rooms 6 to 10 borrow toys and colours of rooms 1 to 5 (`ROOM_TOYS` in `app/shelf.js`), and their card has no line of their own (`play.earned.done` stops at 5).
- A page that has no levels yet is not shown.

**Done when** a save with 40 solved opens page 2 at level 41; sets 1 to 5 give the toys DS4 gave them, in a test, and toys from before are still there; 25 sets give 25 different toys; it works with the back button, the keyboard and right to left; everything fits at 320x568.

### L7a, L7b, L7c, L7d The levels, one page each
**L7a (levels 41 to 80) is done** on 2026-12-22: [progress/L7a.md](progress/L7a.md).
**L7b (levels 81 to 120) is done** on 2026-12-22: [progress/L7b.md](progress/L7b.md).
**L7c (levels 121 to 160) is done** on 2026-12-22: [progress/L7c.md](progress/L7c.md).
**L7d (levels 161 to 200) is done** on 2026-12-22: [progress/L7d.md](progress/L7d.md).

**Read** sections 1 to 3, research sections 4 to 6, `docs/progress/C4.md` for how the present ones were made.
**Owns** its own five `src/levels/set-NN.js` and `tests/levels/set-NN.test.js`.
- For the places that need two taps ahead, most drafts do not fit. Take `docs/reference/kids-fun/look-drafts.json` or `find`. That file was not checked for likeness or looked at.
- Give each level a `wish` where one exists: "first" with 3 or 4 keys, else a parade. Show and Breather levels may do without.
- Start from the drafts or from `find`, then choose and adjust by eye. Drafts 121 and 135 are too like 140 and 188, and 148 is too like level 4 (more than 55% of the tiles): replace them. The Show levels of sets 6, 8, 10, 12 and 15 are made by hand, with `hand` and, except for set 10, `teach`.
- Colours so that toys that touch differ. The room's own toy in every level of its set.
- One comment line per level: what is special here.
- The four can work at the same time. After each rebase run the check again: a level of another page may be too alike. The one who pushes second changes theirs.

**Done when** `check --draft` is green; tests prove the lesson of each Show level and that each set has its ideas; the report has the table of C4 plus the sentence per level; every wish can be granted; every level was looked at (after L3 and L4 in the game, before that with `show`).

### L8 Texts, sound, and page 2 live
**Done** on 2026-12-22: [progress/L8.md](progress/L8.md), which also says what L9 must pick up.
**Owns** `messages*.js` in `ui/play/` and `ui/home/`, `src/audio/`, `ui/play/coach.js` for the choice of line, `tests/e2e/`.
- The keys that L6 did not make (section 5), in all languages. The four sounds (hop, ring, lullaby, box) exist since SND-2: the voices `frog`, `clock`, `music` and `jack` in `src/audio/toy-voices.js`. The first three play by the toy's kind; the box's needs `kind: 'jack'` in the detail of the board's `bump` cue. The new rooms use the music themes of [research/background-music.md](research/background-music.md) (MU-3); if MU-1 is not in yet, the five that exist.
- The lullaby and the bell are quiet and short. Nothing startles.
- Page 2 into `index.js`; full browser run.

**Done when** page 2 is online and the whole page was played in a browser at 375x667 and 667x375.

### L9 Pages 3 to 5 live, and the check of the whole
**Done** on 2026-12-22: [progress/L9.md](progress/L9.md).

**Owns** `src/levels/index.js`, `.github/workflows/deploy.yml`, `tests/e2e/`, `docs/design.md`, `docs/playtest.md`, `README.md`.
- Pages in order. The test plan of section 4. The moments `hush` and `jack` of R1 (fun-plan.md): run `docs/reference/kids-fun/feats.mjs` on the real levels and check that a child can still meet every moment. Measure draw calls, triangles and download again for the fullest levels, and write them in `docs/research.md`.
- `design.md` becomes true again: number of levels, rooms, rules of the new toys, the table of ranges.

**Done when** all 200 levels were played in a browser in one manual run; the numbers of section 4 are replaced by measured ones.

## 7. Risks

- **No child has played yet.** If sleepers turn out to be hard, the music box is harder still. Play levels 1 to 10 with a child before L7b starts, if possible. The work does not wait for it.
- **The jack asks a child to think in turns.** If it fails in a test, leave out set 15 as an idea and give its places in later sets to clock and frog. No other rule depends on it.
- **Too much at once.** Pages can be released one by one. After page 2 the game has 80 levels and is complete.
- **In reserve** when more is wanted: the turtle that stops where it bumps, and the switch. Both work in the prototype.
