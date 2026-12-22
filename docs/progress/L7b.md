# L7b: levels 81 to 120 (sets 11 to 15)

Status: done

The game does not read these files yet, so nothing changes on screen. `src/levels/set-11.js` to `set-15.js` hold eight levels each, with tests in `tests/levels/set-11.test.js` to `set-15.test.js`.

## Done when

| Line | How it was checked |
| --- | --- |
| `check --draft` is green | Part of `npm run verify` (a test runs it), on `develop` as it was at the last rebase. Sets 6 to 10 and 16 to 25 were still empty then |
| Tests prove the lesson of each Show level, and each set has its ideas | `tests/levels/set-11` to `set-15`. They also hold the colours (toys that touch differ, friends share one) and the toy of the room |
| The report holds the table and a sentence per level | Below |
| Every wish can be granted | `check` |
| Every level was looked at | As a mat in text and as a drawing of all 40. Not in the game: the frog, the clock, the music box and the jack have no models until L3 |

## How the levels were made

Each mat was first drawn as a picture (where the toys stand, where the holes, plates and boxes are). A throwaway script then searched for directions, sleepers, plate arrows and box positions until `check` accepted it, moving a few toys where the numbers asked for it. From a handful of answers one was picked by eye. The script is not in the repository; `npm run levels find` still works for replacements.

- Hands: levels 89 and 113 as the plan asks, with their lines. Levels 81, 97 and 105 also have a hand, without a line.
- Level 117 has its wish from the second choice of layout. Show and Breather levels have none.
- The pictures of 117 (tower), 118 (big top) and 120 (fireworks) read less clearly than the others. These three are the first to replace if a child finds them dull.
- Level 89 is over in two taps. It shows the music box as plainly as possible; make it longer if it feels too short.

## The levels

"Guess" is the chance that tapping any toy that can go clears the mat, "1 ahead" the same for a player who avoids the trouble one tap ahead.

| Level | Role | Mat | Toys | Ideas | Guess | 1 ahead | Fewest taps | Longest chain | Dots | Wish |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 81 | show | 4x5 | 6 | 1 frog, 1 plate(s), 1 sleeper | 100% | 100% | 5 | 2 | 1 |  |
| 82 | use | 5x6 | 6 | 1 plate(s), shaped mat, 2 sleepers | 67% | 100% | 4 | 3 | 2 | parade 3 |
| 83 | stretch | 5x7 | 10 | 4 plate(s), 2 sleepers | 50% | 100% | 8 | 3 | 2 | toy 4 in 3 |
| 84 | small | 4x4 | 7 | 1 frog, 1 plate(s), 3 sleepers | 50% | 50% | 4 | 3 | 3 | toy 0 in 4 |
| 85 | twist | 4x6 | 6 | 1 plate(s), shaped mat, 2 sleepers | 50% | 100% | 4 | 3 | 2 | toy 0 in 3 |
| 86 | peak | 5x7 | 12 | 4 plate(s), 4 sleepers | 32% | 58% | 8 | 3 | 3 | toy 6 in 4 |
| 87 | breather | 5x5 | 8 | 3 frogs, 1 plate(s), 1 sleeper | 75% | 100% | 7 | 2 | 2 |  |
| 88 | treat | 5x7 | 9 | 1 plate(s), shaped mat, 6 sleepers | 75% | 100% | 3 | 6 | 2 | toy 6 in 3 |
| 89 | show | 4x5 | 5 | music box | 100% | 100% | 2 | 4 | 1 |  |
| 90 | use | 5x6 | 8 | music box, 1 sleeper | 88% | 100% | 7 | 2 | 2 | toy 4 in 4 |
| 91 | small | 4x4 | 6 | music box, 1 sleeper | 58% | 50% | 3 | 4 | 3 | toy 4 in 3 |
| 92 | stretch | 5x7 | 10 | music box, 2 sleepers | 50% | 100% | 8 | 2 | 2 | toy 5 in 3 |
| 93 | breather | 5x5 | 9 | music box, 1 sleeper | 73% | 100% | 6 | 4 | 2 |  |
| 94 | twist | 4x6 | 7 | music box, 2 sleepers | 50% | 100% | 5 | 2 | 2 | toy 3 in 4 |
| 95 | peak | 5x7 | 13 | music box, 5 sleepers | 38% | 49% | 7 | 7 | 3 | toy 4 in 4 |
| 96 | treat | 5x6 | 11 | music box, 6 sleepers | 67% | 100% | 4 | 7 | 2 | parade 7 |
| 97 | show | 4x5 | 7 | clock, 1 pair(s), 4 sleepers | 100% | 100% | 2 | 5 | 1 |  |
| 98 | use | 5x6 | 8 | 2 pair(s), music box, 1 sleeper | 73% | 100% | 4 | 4 | 2 | toy 2 in 3 |
| 99 | stretch | 5x7 | 11 | 3 pair(s), 2 frogs, 3 sleepers | 53% | 100% | 5 | 4 | 2 | toy 2 in 3 |
| 100 | small | 4x4 | 7 | clock, 1 pair(s), 2 sleepers | 50% | 50% | 4 | 4 | 3 | toy 3 in 4 |
| 101 | twist | 4x6 | 7 | 1 pair(s), music box, 2 sleepers | 46% | 100% | 3 | 4 | 2 | parade 4 |
| 102 | peak | 5x7 | 13 | 4 pair(s), 1 frog, 4 sleepers | 50% | 50% | 5 | 3 | 3 | toy 0 in 4 |
| 103 | breather | 5x5 | 9 | clock, 1 pair(s), 3 sleepers | 50% | 100% | 5 | 4 | 2 |  |
| 104 | treat | 5x7 | 11 | 2 pair(s), music box, 5 sleepers | 100% | 100% | 4 | 5 | 1 | toy 9 in 3 |
| 105 | show | 4x5 | 6 | 1 frog, music box | 100% | 100% | 6 | 1 | 1 |  |
| 106 | use | 5x6 | 8 | 3 frogs, 1 sleeper | 75% | 100% | 7 | 2 | 2 | toy 5 in 4 |
| 107 | small | 4x4 | 7 | 2 frogs, music box, 3 sleepers | 42% | 50% | 3 | 4 | 3 | parade 4 |
| 108 | stretch | 5x7 | 9 | 3 frogs, shaped mat, 3 sleepers | 69% | 100% | 6 | 3 | 2 | parade 3 |
| 109 | breather | 5x5 | 8 | 3 frogs, music box, 1 sleeper | 75% | 100% | 6 | 3 | 2 |  |
| 110 | twist | 4x6 | 8 | 4 frogs, 1 sleeper | 61% | 100% | 7 | 2 | 2 | toy 6 in 3 |
| 111 | peak | 5x7 | 12 | 3 frogs, shaped mat, 4 sleepers | 44% | 50% | 8 | 3 | 3 | toy 0 in 3 |
| 112 | treat | 5x6 | 11 | 5 frogs, 6 sleepers | 67% | 100% | 5 | 6 | 2 | parade 6 |
| 113 | show | 4x5 | 6 | 1 jack(s) | 100% | 100% | 6 | 1 | 1 |  |
| 114 | use | 5x6 | 8 | 1 jack(s), 1 sleeper | 69% | 100% | 7 | 2 | 2 | toy 5 in 3 |
| 115 | stretch | 5x7 | 11 | 1 jack(s), 3 sleepers | 48% | 73% | 8 | 2 | 3 | toy 8 in 4 |
| 116 | small | 4x4 | 6 | 2 jack(s), 2 sleepers | 50% | 50% | 4 | 3 | 3 | toy 3 in 4 |
| 117 | twist | 4x6 | 7 | 2 jack(s), 2 sleepers | 47% | 85% | 5 | 2 | 3 | toy 2 in 3 |
| 118 | peak | 5x7 | 13 | 2 jack(s), 4 sleepers | 52% | 50% | 9 | 3 | 3 | toy 7 in 3 |
| 119 | breather | 5x5 | 8 | 2 jack(s), 3 sleepers | 67% | 100% | 5 | 4 | 2 |  |
| 120 | treat | 5x7 | 11 | 1 jack(s), 5 sleepers | 61% | 100% | 6 | 6 | 2 | toy 8 in 3 |

## One sentence per level

- **81** The frog jumps over one teapot, turns on the plate and jumps over the other one.
- **82** The mat is a teacup with a handle.
- **83** Four plates in a square, a turntable in the middle of the table.
- **84** A tiny crowded table with the frog in the middle of it.
- **85** An egg timer: three at the top, three at the bottom, one plate in the narrow middle.
- **86** A round pie with plates at its corners, and only one toy that can start.
- **87** Frogs all round one plate, a dance around the table.
- **88** A round table: three taps send all nine guests off.
- **89** The music box gives three toys a nightcap, and one toy wakes them all again.
- **90** Three in bed at the head, three at the foot, the music box between them.
- **91** A tiny mat: think who has to leave before the music starts.
- **92** A crescent moon, with the music box as its star.
- **93** A star with the music box in the middle.
- **94** Bunk beds: a row at the top, a row at the bottom, the music box in between.
- **95** A heart around the music box.
- **96** A row of sleepers under the music box, and one tap that sends seven.
- **97** One ring of the alarm clock and nearly the whole garden runs off.
- **98** Two pairs of friends side by side, waiting for the music box.
- **99** Flower beds: pairs of friends along the top and the bottom, two frogs between them.
- **100** A tiny garden with one pair of friends in the middle and the clock above them.
- **101** A garden path from corner to corner, with friends at its start.
- **102** A flower: friends make the stalk and the leaves, a frog is its heart.
- **103** A sundial: the alarm clock in the middle of the hours.
- **104** Four ladybirds asleep in a row, two pairs of friends to fetch them.
- **105** The first tap sends the frog straight over the music box.
- **106** Lily pads: toys on a slant across the pond.
- **107** A frog right next to the music box in a tiny pond.
- **108** A cross of water in the middle, and a frog that jumps right across it.
- **109** A ring of frogs and toys around the music box.
- **110** Leapfrog: four frogs in one line.
- **111** Two little ponds, one at each end, with frogs between them.
- **112** A frog choir: four in the top row, and one tap that sets six going.
- **113** The jack in the middle pops up, shuts a road and goes down again.
- **114** A queue of three under the jack, like at a ticket stall.
- **115** A carousel around one jack-in-the-box.
- **116** Two jacks on a slant, and only one toy that can start.
- **117** A tall tower with two jacks on its stairs.
- **118** The big top: a tent of thirteen with two jacks for poles.
- **119** Two jacks like a pair of eyes looking over the fair.
- **120** Fireworks: nightcaps everywhere, and one tap that sends six.

## Changes needed in files of others

- **L3:** levels 82 (teacup), 85 (egg timer), 88 (round table), 108 (cross of water) and 111 (two ponds) have sets of missing tiles that are not in `docs/reference/level-variety/recipes.mjs`. The mat must draw any set of missing tiles, not only the shapes listed there. On page 3 the pond levels 108 and 111 read best if a missing tile looks like water.
- **L8:** `play.teach.music` (89) and `play.teach.jack` (113) need their texts and a place in `TEACH_KEYS`. Check that a hand without a line (81, 97, 105) looks right.
- **L9:** import `set-11.js` to `set-15.js` in `src/levels/index.js` after page 2, run all 40 in the browser, and look at each on a phone-sized screen. Look first at 89 to 91 (the music box is new), 113 to 116 (the jack, the largest risk of the plan) and the mats where toys stand close: 100, 107, 116.

## Not checked

- No level was seen in the game, and no child has played one.
- Likeness with sets 6 to 10 and 16 to 25: they were not there yet. The thread that pushes after this one runs the check against these.
- Whether a child sees the pictures (heart, teacup, sundial and so on) as such.

## For Pocket Forts

Nothing to carry over.

## Changed by L9 (2026-12-22)

Levels 115, 117, 118 and 120 were drawn anew, because in the game they did not read as a picture. Levels 102 and 116 got another wish: the old one could not be missed. The new numbers and sentences are in [L9](L9.md). The levels are in the game since this day.
