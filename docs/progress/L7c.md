# L7c: levels 121 to 160 (sets 16 to 20)

Status: done

The game does not read these files yet, so nothing changes on screen. `src/levels/set-16.js` to `set-20.js` hold eight levels each, with tests in `tests/levels/set-16.test.js` to `set-20.test.js`.

## Done when

| Line | How it was checked |
| --- | --- |
| `check --draft` is green | Part of `npm run verify` (a test runs it), on `develop` as it was at the last rebase. Sets 11 to 15 were there; check likeness again when 6 to 10 and 21 to 25 arrive |
| Tests prove the Show levels, and each set has its ideas | `tests/levels/set-16` to `set-20`. They also hold the colours (toys that touch differ) and the toy of the room |
| The report holds the table and a sentence per level | Below |
| Every wish can be granted | `check` |
| Every level was looked at | As a drawing of all 40. Not in the game: the frog, the clock, the music box and the jack have no models until L3 |

## How the levels were made

This page brings no new idea, so each mat was first drawn as a picture: a house, a heart, a toothbrush, a boat. A throwaway script then searched for directions, sleepers, plate arrows and box positions until `check` accepted it, and a mat was redrawn when nothing passed or the picture did not read. From up to eight answers one was picked by eye. The script is not in the repository; `npm run levels find` still works for replacements.

- The five Show levels (121, 129, 137, 145, 153) have a `hand` and no line: the child knows the ideas.
- Show and Breather levels have no wish.
- 123, 127, 132, 134, 139, 143, 148, 150, 155 and 159 need two taps ahead, two in every set, as the plan asks. 131 and 140 were chosen with two dots, so that no two mats in a row ask for that much at those places.
- The pictures of 122 (treasure cross), 126 (stairs), 155 (whirlpool), 156 (tap), 151 (mobile) and 160 (splash) read less clearly than the others. These are the first to replace if a child finds them dull.
- 136 is a treat that cannot go wrong (one ring of the clock), and 129 has only five toys.

## The levels

"Guess" is the chance that tapping any toy that can go clears the mat, "1 ahead" the same for a player who avoids the trouble one tap ahead.

| Level | Role | Mat | Toys | Ideas | Guess | 1 ahead | Fewest taps | Longest chain | Dots | Wish |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 121 | show | 4x5 | 6 | clock, deep, 5 sleepers | 100% | 100% | 1 | 6 | 1 |  |
| 122 | use | 5x6 | 9 | deep, jack, 3 sleepers | 65% | 100% | 6 | 3 | 2 | toy 0 in 3 |
| 123 | small | 4x4 | 6 | clock, deep, 4 sleepers | 50% | 50% | 2 | 4 | 3 | parade 4 |
| 124 | stretch | 5x7 | 11 | deep, 5 sleepers | 67% | 100% | 6 | 5 | 2 | toy 0 in 4 |
| 125 | breather | 5x5 | 9 | clock, deep, 4 sleepers | 61% | 100% | 5 | 5 | 2 |  |
| 126 | twist | 4x6 | 8 | deep, jack, 6 sleepers | 50% | 50% | 2 | 5 | 3 | parade 5 |
| 127 | peak | 5x7 | 13 | deep, 8 sleepers | 50% | 50% | 5 | 8 | 3 | parade 8 |
| 128 | treat | 5x6 | 13 | deep, jack, 7 sleepers | 79% | 100% | 6 | 6 | 2 | toy 8 in 4 |
| 129 | show | 4x5 | 5 | clock, jack, 2 sleepers | 100% | 100% | 3 | 3 | 1 |  |
| 130 | use | 5x6 | 9 | clock, frog, 4 sleepers | 83% | 100% | 5 | 4 | 2 | toy 8 in 4 |
| 131 | stretch | 5x7 | 12 | clock, music box, 6 sleepers | 44% | 100% | 5 | 7 | 2 | toy 4 in 4 |
| 132 | small | 4x4 | 6 | clock, jack, 3 sleepers | 50% | 50% | 3 | 4 | 3 | toy 0 in 3 |
| 133 | twist | 4x6 | 8 | clock, frog, 3 sleepers | 67% | 100% | 5 | 3 | 2 | parade 3 |
| 134 | peak | 5x7 | 14 | clock, music box, 10 sleepers | 38% | 50% | 4 | 11 | 3 | toy 0 in 4 |
| 135 | breather | 5x5 | 8 | clock, jack, 2 sleepers | 56% | 100% | 6 | 3 | 2 |  |
| 136 | treat | 5x7 | 13 | clock, frog, 8 sleepers | 100% | 100% | 5 | 7 | 1 | toy 6 in 3 |
| 137 | show | 4x5 | 7 | music box | 100% | 100% | 6 | 2 | 1 |  |
| 138 | use | 5x6 | 8 | frog, jack, 3 sleepers | 68% | 100% | 5 | 2 | 2 | toy 1 in 3 |
| 139 | small | 4x4 | 7 | music box, 3 sleepers | 42% | 58% | 4 | 3 | 3 | parade 3 |
| 140 | stretch | 5x7 | 10 | jack, shaped mat, 4 sleepers | 67% | 100% | 6 | 2 | 2 | toy 1 in 4 |
| 141 | breather | 5x5 | 8 | music box, 2 sleepers | 76% | 100% | 5 | 4 | 2 |  |
| 142 | twist | 4x6 | 7 | frog, jack, 5 sleepers | 50% | 100% | 2 | 6 | 2 | parade 6 |
| 143 | peak | 5x7 | 10 | jack, shaped mat, 5 sleepers | 29% | 58% | 5 | 5 | 3 | toy 0 in 4 |
| 144 | treat | 5x6 | 14 | frog, jack, 7 sleepers | 67% | 100% | 7 | 5 | 2 | toy 13 in 3 |
| 145 | show | 4x5 | 6 | music box, plates, 2 sleepers | 100% | 100% | 3 | 4 | 1 |  |
| 146 | use | 5x6 | 9 | deep, music box, 4 sleepers | 73% | 100% | 4 | 6 | 2 | toy 0 in 3 |
| 147 | stretch | 5x7 | 11 | jack, music box, 6 sleepers | 45% | 100% | 4 | 6 | 2 | toy 4 in 3 |
| 148 | small | 4x4 | 7 | music box, plates, 2 sleepers | 42% | 49% | 3 | 5 | 3 | toy 2 in 3 |
| 149 | twist | 4x6 | 9 | deep, music box, 6 sleepers | 50% | 100% | 2 | 8 | 2 | parade 8 |
| 150 | peak | 5x7 | 11 | jack, music box, 4 sleepers | 33% | 63% | 5 | 5 | 3 | toy 4 in 3 |
| 151 | breather | 5x5 | 8 | music box, plates, 2 sleepers | 47% | 100% | 5 | 3 | 2 |  |
| 152 | treat | 5x7 | 13 | deep, music box, 6 sleepers | 83% | 100% | 6 | 8 | 2 | toy 8 in 3 |
| 153 | show | 4x5 | 7 | jack | 100% | 100% | 7 | 1 | 1 |  |
| 154 | use | 5x6 | 9 | clock, frog, 3 sleepers | 63% | 100% | 6 | 3 | 2 | toy 0 in 4 |
| 155 | small | 4x4 | 6 | jack, 4 sleepers | 50% | 50% | 2 | 5 | 3 | parade 5 |
| 156 | stretch | 5x7 | 10 | frog, jack, 4 sleepers | 58% | 100% | 6 | 5 | 2 | toy 0 in 3 |
| 157 | breather | 5x5 | 9 | jack, 3 sleepers | 50% | 100% | 6 | 3 | 2 |  |
| 158 | twist | 4x6 | 9 | clock, frog, 4 sleepers | 67% | 100% | 5 | 5 | 2 | toy 5 in 4 |
| 159 | peak | 5x7 | 12 | frog, jack, 4 sleepers | 36% | 63% | 8 | 5 | 3 | toy 7 in 4 |
| 160 | treat | 5x6 | 14 | clock, frog, 6 sleepers | 72% | 100% | 8 | 6 | 2 | toy 4 in 3 |

## One sentence per level

- **121** One ring of the alarm clock wakes all four corners, but the deep sleeper needs one more visit.
- **122** A treasure cross with a deep sleeper on one arm and the jack-in-the-box where the treasure lies.
- **123** A sleepy face: two closed eyes, a mouth below and the alarm clock ringing at its cheek.
- **124** A house with a pointed roof, and a deep sleeper behind the middle window.
- **125** A diamond of toys with the alarm clock in the middle, like the dial of a cuckoo clock.
- **126** The attic stairs, with a jack-in-the-box waiting halfway.
- **127** One big Z: the attic is snoring.
- **128** A merry-go-round of sleepers around the jack-in-the-box.
- **129** A cuckoo clock: the box pops up on top while the clock below wakes the room.
- **130** A bell with the alarm clock at the top and a frog for its clapper.
- **131** An hourglass: the clock waits above the narrow middle, the music box below it.
- **132** Cog wheels: two jacks and the clock turn a tiny mat into a machine.
- **133** Tick, tock: pairs of toys swing from left to right down the mat.
- **134** A giant alarm clock with a bell on top, two legs and the music box as its heart.
- **135** A big plus sign with the alarm clock in the middle and the jack at its foot.
- **136** Trrring: nightcaps in every direction, and the clock sits in the middle of the noise.
- **137** Headphones around the music box: it starts, and a listener nods off.
- **138** A hopscotch track, with a frog at the start ready to hop.
- **139** Musical chairs: a ring around the music box on a tiny mat.
- **140** A castle: two trains for towers, battlements on top, a gate at the bottom and a jack in the yard.
- **141** A heart with two trains for its sides and the music box inside.
- **142** Leapfrog down a slant, two frogs and one jack in the way.
- **143** A rocket with fins, and the jack as its window.
- **144** A tower of blocks with a frog in the bottom row.
- **145** A lullaby: the music box sets off and a toy beside its road nods off, while a plate steers another one.
- **146** A bed: two sleepyheads under the covers and the music box at the foot end.
- **147** A half moon with the music box on its curve and a jack inside it.
- **148** A night light: a shade, a plate for the switch and a foot with the music box.
- **149** Bunk beds: two trains for mattresses and sleepers on top and between.
- **150** A big star with the jack in its middle.
- **151** A mobile above the bed: everything hangs around one plate.
- **152** A night owl with two ears, big eyes and the music box above its feet.
- **153** A ring of bath toys around the jack-in-the-box: one of them has to wait until the box has ducked.
- **154** A bathtub made of four trains, with the frog and the clock in the water.
- **155** A whirlpool around the plughole: two jacks and very little room.
- **156** A dripping tap, with the jack and a frog down where the drop lands.
- **157** Two waves of bath toys and a jack bobbing below them.
- **158** A toothbrush: sleepy bristles, a handle of trains and the clock that wakes them.
- **159** A little sailing boat: mast and sail, a deck of trains and two frogs for waves.
- **160** A big splash: drops fly out around the clock and the frog.

## Changes needed in files of others

- **L3, L4:** levels 140 (castle) and 143 (rocket) have sets of missing tiles of their own: the mat must draw any set, not only the shapes of the research.
- **L9:** import `set-16.js` to `set-20.js` in `src/levels/index.js` after page 3, run all 40 in the browser, and look at each on a phone-sized screen. Look first at 129 and 153 (a hand on a level with a box), 134 and 144 (the fullest mats) and 154, 158 and 159 (trains close to each other). Check that a hand without a line looks right.

## Not checked

- No level was seen in the game, and no child has played one.
- Likeness with sets 6 to 10 and 21 to 25: they were not there yet. The thread that pushes after this one runs the check against these.
- Whether a child sees the pictures as such.

## For Pocket Forts

Nothing to carry over.

## Changed by L9 (2026-12-22)

Levels 122, 126, 142, 144, 146, 150, 151, 152, 155, 156 and 160 were drawn anew, because in the game they did not read as a picture. The new numbers and sentences are in [L9](L9.md). The levels are in the game since this day.
