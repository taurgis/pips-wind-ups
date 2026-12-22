# L7a: levels 41 to 80 (sets 6 to 10)

Status: done

The game does not read these files yet, so nothing changes on screen. `src/levels/set-06.js` to `set-10.js` hold eight levels each, with tests in `tests/levels/set-06.test.js` to `set-10.test.js`.

## Done when

| Line | How it was checked |
| --- | --- |
| `check --draft` is green | All 200 levels, with sets 11 to 25 already on `develop`; `npm run verify` runs it |
| Tests prove the lesson of each Show level, and each set has its ideas | `tests/levels/set-06` to `set-10`: levels 41, 49, 57, 65 and 73; each level has exactly the ideas of its place; colours; the clock in set 8 and a duck in set 9 |
| The report holds the table and a sentence per level | Below. The sentences are also the comment lines in the level files |
| Every wish can be granted | `check` |
| Every level was looked at | As a mat in text and as a drawing of all 40. Not in the game: the frog and the clock have no models until L3 |

## How the levels were made

Each mat was first drawn as a picture (where the toys stand, which tiles are missing, roughly where the plates go). A throwaway script then searched for directions, nightcaps and plate arrows until `check` accepted it, moving a few toys where the numbers asked for it, and one answer was picked by eye. The script is not in the repository; `npm run levels find` still works for replacements.

To stay unlike the pages of the other packages, levels 48, 61, 77 and 78 were changed after their first version.

Choices that are easy to change:

- Level 57, the first alarm clock, is over in one tap: ring, and all four sleepers leave. Level 59 takes two taps.
- Levels 41, 57 and 73 have a hand; 41 and 57 have their line.
- Show and Breather levels have no wish. Levels 53 and 69 have none because no wish of three taps or toys exists. Small mats leave little choice: the wishes of 43, 68 and 75 are reached by guessing half of the time or more.
- The pictures of 46, 52, 53 and 61 read less clearly than the others. These are the first to replace if a child finds them dull.

## The levels

"Guess" is the chance that tapping any toy that can go clears the mat, "1 ahead" the same for a player who avoids the trouble one tap ahead.

| Level | Role | Mat | Toys | Ideas | Guess | 1 ahead | Fewest taps | Longest chain | Dots | Wish |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 41 | show | 4x5 | 6 | 1 frog | 100% | 100% | 6 | 1 | 1 |  |
| 42 | use | 5x6 | 9 | 1 frog, 2 sleepers | 87% | 100% | 7 | 3 | 2 | parade 3 |
| 43 | small | 4x4 | 6 | 2 frogs, 3 sleepers | 50% | 50% | 3 | 4 | 3 | toy 3 in 3 |
| 44 | stretch | 5x7 | 10 | 1 frog, 3 sleepers, 3 trains | 50% | 100% | 7 | 3 | 2 | toy 1 in 3 |
| 45 | breather | 5x5 | 9 | 1 frog, 2 sleepers | 68% | 100% | 7 | 3 | 2 |  |
| 46 | twist | 4x6 | 8 | 2 frogs, 2 sleepers | 75% | 100% | 6 | 3 | 2 | toy 2 in 4 |
| 47 | peak | 5x7 | 12 | 2 frogs, 4 sleepers | 56% | 100% | 8 | 4 | 2 | toy 10 in 4 |
| 48 | treat | 5x6 | 10 | 6 frogs, 5 sleepers | 100% | 100% | 5 | 6 | 1 | parade 6 |
| 49 | show | 4x5 | 6 | 2 frogs, 1 sleeper, 1 train | 100% | 100% | 5 | 2 | 1 |  |
| 50 | use | 5x6 | 8 | 1 sleeper, 2 trains | 75% | 100% | 7 | 2 | 2 | toy 5 in 4 |
| 51 | stretch | 5x7 | 10 | 2 frogs, 2 plates, 2 sleepers | 69% | 100% | 8 | 2 | 2 | toy 7 in 3 |
| 52 | small | 4x4 | 7 | 2 frogs, 2 sleepers | 50% | 50% | 5 | 2 | 3 | toy 1 in 3 |
| 53 | twist | 4x6 | 8 | 2 sleepers | 50% | 100% | 6 | 2 | 2 |  |
| 54 | peak | 5x7 | 12 | 2 frogs, 2 plates, 3 sleepers | 50% | 100% | 9 | 4 | 2 | toy 5 in 3 |
| 55 | breather | 5x5 | 9 | 4 frogs, 3 sleepers | 67% | 100% | 6 | 4 | 2 |  |
| 56 | treat | 5x7 | 13 | 6 sleepers | 100% | 100% | 7 | 7 | 1 | parade 7 |
| 57 | show | 4x5 | 5 | clock, 4 sleepers | 100% | 100% | 1 | 5 | 1 |  |
| 58 | use | 5x6 | 9 | clock, 2 sleepers | 83% | 100% | 7 | 3 | 2 | toy 1 in 3 |
| 59 | small | 4x4 | 5 | clock, 3 sleepers | 50% | 50% | 2 | 4 | 3 | parade 4 |
| 60 | stretch | 5x7 | 9 | clock, 4 sleepers | 75% | 100% | 5 | 5 | 2 | toy 1 in 4 |
| 61 | breather | 5x5 | 9 | clock, 2 sleepers | 67% | 100% | 7 | 3 | 2 |  |
| 62 | twist | 4x6 | 9 | clock, 3 sleepers | 50% | 100% | 6 | 4 | 2 | toy 1 in 4 |
| 63 | peak | 5x7 | 13 | clock, 4 sleepers | 50% | 100% | 9 | 2 | 2 | toy 0 in 3 |
| 64 | treat | 5x6 | 11 | clock, 6 sleepers | 75% | 100% | 5 | 7 | 2 | toy 7 in 4 |
| 65 | show | 4x5 | 5 | clock, 2 sleepers | 100% | 100% | 3 | 3 | 1 |  |
| 66 | use | 5x6 | 8 | 1 frog, 2 sleepers | 81% | 100% | 6 | 2 | 2 |  |
| 67 | stretch | 5x7 | 11 | 3 sleepers | 75% | 100% | 8 | 3 | 2 | toy 9 in 3 |
| 68 | small | 4x4 | 6 | clock, 2 sleepers | 50% | 50% | 4 | 2 | 3 | toy 3 in 4 |
| 69 | twist | 4x6 | 8 | 1 frog, 1 sleeper | 50% | 100% | 7 | 2 | 2 |  |
| 70 | peak | 5x7 | 11 | 4 sleepers | 50% | 50% | 7 | 5 | 3 | toy 0 in 4 |
| 71 | breather | 5x5 | 9 | clock, 2 sleepers | 75% | 100% | 7 | 3 | 2 |  |
| 72 | treat | 5x7 | 12 | 1 frog, 6 sleepers | 61% | 100% | 6 | 5 | 2 | toy 6 in 4 |
| 73 | show | 4x5 | 6 | shaped mat | 100% | 100% | 6 | 1 | 1 |  |
| 74 | use | 5x6 | 8 | 1 frog, shaped mat, 1 sleeper | 87% | 100% | 7 | 2 | 2 | toy 7 in 3 |
| 75 | small | 4x4 | 6 | shaped mat, 3 sleepers | 75% | 50% | 3 | 4 | 3 | toy 1 in 3 |
| 76 | stretch | 5x7 | 8 | clock, shaped mat, 3 sleepers | 50% | 100% | 5 | 4 | 2 | parade 4 |
| 77 | breather | 5x5 | 6 | shaped mat, 1 sleeper | 81% | 100% | 5 | 2 | 2 |  |
| 78 | twist | 4x6 | 6 | 1 frog, shaped mat, 2 sleepers | 50% | 100% | 4 | 2 | 2 | toy 0 in 3 |
| 79 | peak | 5x7 | 10 | clock, shaped mat, 4 sleepers | 50% | 50% | 6 | 4 | 3 | toy 2 in 4 |
| 80 | treat | 5x6 | 9 | 1 frog, shaped mat, 4 sleepers | 72% | 100% | 5 | 5 | 2 | parade 5 |

### One sentence per level

- **41** Two jumps in one tap: the frog hops over the mouse, lands, and hops over the robot too.
- **42** A frog fenced in on four sides, and still it can leave.
- **43** Two frogs in opposite corners can both start, and only one of them should.
- **44** Three trains lie like logs in the pond, and the frog hops over all of them.
- **45** A big cross with the frog where the two lines meet.
- **46** A zigzag down the pond, and one of the two sleepers at the top is a frog.
- **47** A frog face: two frogs for eyes and a row of toys for a smile.
- **48** A frog choir: five sleeping frogs in a cross, and one tap that sends six.
- **49** Two frogs face each other across a train, and both hop over it.
- **50** A little station: two long trains, and a toy in every corner.
- **51** Two arrow plates at the sides, and a frog above and below the middle.
- **52** Everyone huddles in the middle of a tiny mat.
- **53** Two little squares of toys with an empty floor between them.
- **54** A busy crossroads: two arrow plates and two frogs between the toys.
- **55** A pinwheel of four frogs, each hopping another way.
- **56** Sleepers in a zigzag like dominoes, and one tap that sends seven.
- **57** One ring, and all four sleepers in the corners wake up and leave.
- **58** The alarm clock sits where the two arms of a big X cross.
- **59** A tiny pinwheel: ring at the right moment and two taps empty the mat.
- **60** A round clock face with the alarm clock in the middle.
- **61** The hours stand around the clock in the middle.
- **62** A clock tower with its pendulum, and ringing at once is the mistake.
- **63** A clock house: a pointed roof, two walls, and the alarm clock inside.
- **64** Everyone dozes around the clock, and one ring can send seven home.
- **65** Two ducklings nap at the far end of the bath until the bell rings.
- **66** The frog sits under a duck in the middle of the bath and hops over it.
- **67** Duck families swimming two by two.
- **68** Ducks in a loose ring around the clock, on a tiny mat.
- **69** A slanting line of ducks with the frog in it.
- **70** A round pond: ducks along the edge and someone napping in the middle.
- **71** Very tidy: a duck in every corner and a ring around the clock.
- **72** Three rows of ducks, some awake and some napping, and a frog that hops up the middle.
- **73** The mat has a hole in the middle, and a toy can drive right into it.
- **74** A castle with two towers, and the frog guards the gate.
- **75** The mat is a button with two holes.
- **76** An hourglass with the alarm clock in its narrow middle.
- **77** A round cake with toys around the middle.
- **78** Two islands with water between them, and only the frog gets across.
- **79** The mat itself is an alarm clock, with two bells and two feet.
- **80** A heart with the frog in the middle of it, to end the page.

## Changes needed in files of others

- **L8:** add `play.teach.frog` (level 41) and `play.teach.clock` (level 57) to `TEACH_KEYS` with their texts, and import `set-06.js` to `set-10.js` in `src/levels/index.js`. Check that the hand without a line (73) looks right. Play 41, 57 and 73 first: they are a child's first frog, clock and shaped mat.
- **L3:** the sets of missing tiles of levels 73 (a hole of two tiles), 74 (a gate), 75 (two button holes), 76 (hourglass), 78 (a strip of water across), 79 (an alarm clock) and 80 (a heart) are not in `docs/reference/level-variety/recipes.mjs`. The mat must draw any set of missing tiles.
- **L4:** in level 78 the frog jumps across a whole missing row. The hop has to read as crossing it.

## Not checked

- No level was seen in the game, and no child has played one.
- Whether a child sees the pictures (logs, frog face, clock, castle, heart) as such, and whether they still read with the real models.
- The browser test was not run: no screen, board or `app/` file changed.

## For Pocket Forts

Nothing to carry over.

## Changed afterwards, when the page went live (L8, 2026-12-22)

Five mats were drawn anew after looking at them in the game, and level 43 got another wish. The table and the sentences above describe the first version of these six.

| Level | Role | Mat | Toys | Guess | 1 ahead | Fewest taps | Longest chain | Dots | Wish | Sentence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 43 | small | 4x4 | 6 | 50% | 50% | 3 | 4 | 3 | parade 4 | as before; the old wish could not be missed |
| 46 | twist | 4x6 | 9 | 50% | 100% | 6 | 4 | 2 | toy 6 in 3 | An oval pond with one frog in the middle of it. |
| 52 | small | 4x4 | 7 | 50% | 50% | 4 | 2 | 3 | toy 1 in 3 | A little toy aeroplane, with a frog on the tip of each wing. |
| 53 | twist | 4x6 | 8 | 61% | 100% | 5 | 3 | 2 | toy 6 in 3 | A toy rocket: two trains for its body, with fins and fire below. |
| 56 | treat | 5x7 | 13 | 100% | 100% | 5 | 7 | 1 | parade 7 | A giant Z of dozing toys (zzz), and one tap can send seven. |
| 61 | breather | 5x5 | 9 | 81% | 100% | 7 | 3 | 2 |  | A bell, with the alarm clock that rings inside it. |

## Changed by L9 (2026-12-22)

Level 54 was drawn anew (a smiling face): it still looked busy. Its numbers are in [L9](L9.md).
