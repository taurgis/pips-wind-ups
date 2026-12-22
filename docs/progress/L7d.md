# L7d: levels 161 to 200 (sets 21 to 25)

Status: done

The game does not read these files yet, so nothing changes on screen. `src/levels/set-21.js` to `set-25.js` hold eight levels each, with tests in `tests/levels/set-21.test.js` to `set-25.test.js`.

## Done when

| Line | How it was checked |
| --- | --- |
| `check --draft` is green | Part of `npm run verify` (a test runs it), on `develop` as it was at the last rebase. Sets 11 to 20 were in then; sets 6 to 10 were still empty |
| Tests prove the lesson of each Show level, and each set has its ideas | `tests/levels/set-21` to `set-25`. They also hold the colours (toys that touch differ, friends share one), the toy of the room, and the ending of level 200 |
| The report holds the table and a sentence per level | Below. The sentence is also the comment above the level |
| Every wish can be granted | `check` |
| Every level was looked at | As a mat in text and as a drawing of all 40. Not in the game: the frog, the clock, the music box and the jack have no models until L3 |

## How the levels were made

Each mat was first drawn as a picture (where the toys stand, where the holes, plates and boxes are). A throwaway script then searched for directions, sleepers, plate arrows and box positions until `check` accepted it, and one answer was picked by eye. Level 164 and level 196 come from the answers of `npm run levels find`. The scripts are not in the repository; `npm run levels find` still works for replacements.

- Five levels (164, 171, 174, 180, 196) were replaced at the last rebase because they were too like levels of sets 11 to 17.
- Hands, without a line: 161, 169, 177, 185 and 193, the Show levels. None of them brings a new idea.
- Show levels have no wish.
- Level 200 is a heart of sleepers under one alarm clock. It cannot go wrong: one tap opens the clock's way, the clock brings eleven home, two more taps finish.
- Some pictures read less clearly than the others: 164, 171, 180 and 196 are small mats without a real shape, and the butterfly (188), the kite (197) and the rocking horse (195) need some good will. These are the first to replace if a child finds them dull.
- Some small mats (164, 171, 180, 189) are over in three taps. That is the point of "small and sly": few taps, and the order decides.

## The levels

"Guess" is the chance that tapping any toy that can go clears the mat, "1 ahead" the same for a player who avoids the trouble one tap ahead.

| Level | Role | Mat | Toys | Ideas | Guess | 1 ahead | Fewest taps | Longest chain | Dots | Wish |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 161 | show | 4x5 | 5 | shaped mat, 1 pair | 100% | 100% | 4 | 2 | 1 |  |
| 162 | use | 5x6 | 8 | music box, shaped mat, 3 sleepers | 83% | 100% | 4 | 4 | 2 | parade 4 |
| 163 | stretch | 5x7 | 9 | shaped mat, 3 sleepers, 1 deep sleeper | 50% | 100% | 5 | 5 | 2 | toy 1 in 4 |
| 164 | small | 4x4 | 7 | shaped mat, 1 pair, 3 sleepers | 50% | 50% | 3 | 4 | 3 | toy 4 in 3 |
| 165 | twist | 4x6 | 7 | music box, shaped mat, 2 sleepers | 50% | 100% | 5 | 3 | 2 | parade 3 |
| 166 | peak | 5x7 | 13 | shaped mat, 4 sleepers, 1 deep sleeper | 25% | 50% | 8 | 3 | 3 | toy 6 in 4 |
| 167 | breather | 5x5 | 9 | shaped mat, 1 pair, 3 sleepers | 67% | 100% | 5 | 3 | 2 | parade 3 |
| 168 | treat | 5x7 | 10 | music box, shaped mat, 4 sleepers | 100% | 100% | 4 | 7 | 1 | toy 7 in 3 |
| 169 | show | 4x5 | 5 | 1 jack, 1 plate, 1 train | 100% | 100% | 5 | 1 | 1 |  |
| 170 | use | 5x6 | 8 | music box, 1 plate, 3 sleepers | 69% | 100% | 5 | 4 | 2 | parade 4 |
| 171 | small | 4x4 | 6 | 1 jack, 1 plate, 3 sleepers | 50% | 50% | 3 | 4 | 3 | parade 4 |
| 172 | stretch | 5x7 | 12 | clock, 2 plates, 2 sleepers, 2 trains | 56% | 100% | 10 | 3 | 2 | toy 8 in 3 |
| 173 | breather | 5x5 | 8 | 1 jack, 1 plate, 2 sleepers, 1 train | 60% | 100% | 6 | 2 | 2 | toy 0 in 3 |
| 174 | twist | 4x6 | 9 | music box, 1 plate, 1 sleeper | 49% | 100% | 7 | 2 | 2 | toy 0 in 4 |
| 175 | peak | 5x7 | 13 | clock, 2 plates, 3 sleepers, 1 train | 49% | 50% | 10 | 3 | 3 | toy 0 in 3 |
| 176 | treat | 5x6 | 13 | music box, 1 plate, 6 sleepers | 74% | 100% | 7 | 7 | 2 | toy 11 in 3 |
| 177 | show | 4x5 | 7 | 1 jack, 1 deep sleeper | 100% | 100% | 6 | 2 | 1 |  |
| 178 | use | 5x6 | 8 | 1 frog, 1 jack, 1 sleeper | 65% | 100% | 7 | 2 | 2 | toy 0 in 3 |
| 179 | stretch | 5x7 | 12 | music box, 1 jack, 2 sleepers, 2 trains | 53% | 100% | 9 | 2 | 2 | toy 4 in 3 |
| 180 | small | 4x4 | 6 | 1 jack, 2 sleepers, 1 deep sleeper | 50% | 50% | 3 | 3 | 3 | toy 1 in 3 |
| 181 | twist | 4x6 | 7 | 1 frog, 1 jack, 1 sleeper, 1 train | 41% | 50% | 6 | 2 | 3 | toy 5 in 4 |
| 182 | peak | 5x7 | 12 | music box, 2 jacks, 4 sleepers, 2 trains | 39% | 50% | 6 | 6 | 3 | toy 5 in 4 |
| 183 | breather | 5x5 | 7 | 1 jack, 2 sleepers, 1 deep sleeper, 1 train | 50% | 100% | 4 | 3 | 2 | toy 0 in 3 |
| 184 | treat | 5x7 | 12 | 1 frog, 1 jack, 6 sleepers | 100% | 100% | 6 | 7 | 1 | parade 7 |
| 185 | show | 4x5 | 5 | 1 jack, 2 pairs, 1 train | 100% | 100% | 3 | 2 | 1 |  |
| 186 | use | 5x6 | 8 | 1 frog, 1 plate, 2 pairs, 2 sleepers | 83% | 100% | 4 | 3 | 2 | toy 4 in 3 |
| 187 | small | 4x4 | 6 | 1 jack, 1 pair, 1 sleeper, 1 train | 50% | 50% | 4 | 2 | 3 | toy 2 in 3 |
| 188 | stretch | 5x7 | 11 | music box, 2 pairs, 2 sleepers | 42% | 100% | 7 | 4 | 2 | toy 6 in 4 |
| 189 | breather | 5x5 | 7 | 1 jack, 2 pairs, 2 sleepers, 1 train | 67% | 100% | 3 | 4 | 2 | toy 4 in 3 |
| 190 | twist | 4x6 | 8 | 1 frog, 1 plate, 1 pair, 1 sleeper | 50% | 100% | 6 | 3 | 2 | toy 2 in 4 |
| 191 | peak | 5x7 | 14 | music box, 3 pairs, 4 sleepers | 25% | 50% | 6 | 5 | 3 | toy 8 in 4 |
| 192 | treat | 5x6 | 13 | 2 frogs, 2 plates, 2 pairs, 6 sleepers | 100% | 100% | 5 | 7 | 1 | toy 3 in 3 |
| 193 | show | 4x5 | 7 | 1 frog, music box, 1 sleeper, 1 deep sleeper, 1 train | 100% | 100% | 5 | 3 | 1 |  |
| 194 | use | 5x6 | 8 | clock, 1 jack, 2 sleepers, 1 deep sleeper, 1 train | 63% | 100% | 5 | 4 | 2 | toy 2 in 4 |
| 195 | stretch | 5x7 | 12 | music box, 1 jack, 1 plate, 3 sleepers, 1 train | 45% | 100% | 7 | 4 | 2 | toy 9 in 3 |
| 196 | small | 4x4 | 7 | 3 frogs, music box, 1 sleeper, 1 deep sleeper, 1 train | 50% | 50% | 4 | 2 | 3 | toy 1 in 3 |
| 197 | twist | 4x6 | 9 | clock, 1 jack, 3 sleepers, 1 deep sleeper | 61% | 100% | 5 | 5 | 2 | toy 2 in 3 |
| 198 | peak | 5x7 | 12 | music box, 2 jacks, 2 plates, 4 sleepers, 2 trains | 32% | 61% | 6 | 5 | 3 | toy 6 in 3 |
| 199 | breather | 5x5 | 9 | 1 frog, music box, 2 sleepers, 1 deep sleeper | 75% | 100% | 6 | 2 | 2 | toy 4 in 3 |
| 200 | treat | 5x7 | 14 | clock, 1 jack, 9 sleepers, 1 deep sleeper | 100% | 100% | 4 | 11 | 1 | parade 11 |

### One sentence per level

- **161** A mat like a bow tie, with two friends as the knot; tap one and they leave hand in hand.
- **162** A doughnut of toys: the music box walks up into the hole and can sing a neighbour to sleep.
- **163** A toy house whose sleepy front door needs two visits before it opens its eyes.
- **164** Stairs on a tiny mat: two taps do it all, but only if the bottom step goes first.
- **165** An hourglass with the music box in its narrow waist, right where everyone comes past.
- **166** A castle with three towers and only one way in: a single toy can go at the start.
- **167** A ring round a little pond, with two friends at the top who dive in together.
- **168** A heart-shaped mat: one well-chosen tap sends seven home at once.
- **169** The hand's toy turns on the plate and leaves, and the closed box in the middle pops up: watch the lid.
- **170** The mat draws a music note, with the music box as its round head.
- **171** A checked tablecloth: the one right start makes four leave at once, over a box that changes.
- **172** A clock face with two trains as its hands and the alarm clock in the middle.
- **173** A biscuit with a box as its jam centre: only the order decides whether the box is open.
- **174** Toys queue along the top shelf, and the music box below must not sing too soon.
- **175** A big cooking pot with a train for its base: ten taps that want a good order.
- **176** A round table with the music box in the middle and a long tumble waiting to be set up.
- **177** Only one toy can start; after that the box and the double sleeper take turns to surprise.
- **178** The frog in the middle stands ready to hop clean over its neighbours at the fair.
- **179** A big wheel on two train legs: a box for the hub and a music box riding round.
- **180** The ticket booth: three taps, and a box that is open only on the right turn.
- **181** A high striker: clear the pole and the frog at the bottom can hop all the way up.
- **182** A circus tent with two boxes inside and two trains for pegs; six can tumble out at once.
- **183** Three balloons on top, and a double sleeper waiting beside a box below them.
- **184** The frog hops over the box and up the middle, and wakes the whole fair in one go.
- **185** Two pairs of friends, top and bottom, and between them a box that flips after each tap.
- **186** A flower bed with friends for petals, a frog on the stalk and a plate for its heart.
- **187** Friends by the garden box: the small mat where the first choice matters most.
- **188** A butterfly: two pairs of friends are its wings and the music box is its body.
- **189** A flower: a box for the heart, friends for side petals and a train for the top one.
- **190** Four toys guard the corners of the garden; the frog and the plate wait in the middle.
- **191** A tree: start at the trunk and the sleepy crown wakes branch by branch.
- **192** Flower beds in rows with a frog at each end: three big tumbles clear most of the garden.
- **193** A crescent moon in the attic window: the little train wakes both sleepers as it leaves.
- **194** Grandfather's clock: a box for the pendulum and the alarm that wakes three at once.
- **195** A rocking horse of toys, with a train for its back: the box and the music box both bite back.
- **196** Three frogs crowd a dusty corner with a music box and a double sleeper: small, but think first.
- **197** A kite with a tail: ring the alarm clock in its middle and five fly away together.
- **198** An old trunk with two trains for feet and two boxes inside: the hardest thinking in the attic.
- **199** A star to rest on: a frog, a music box and a double sleeper, gently.
- **200** A heart full of sleepers under one alarm clock: open its way, ring, and everyone comes home.

## Changes needed in files of others

- **L9:** import `set-21.js` to `set-25.js` in `src/levels/index.js` after page 4, run all 40 in the browser, and look at each on a phone-sized screen. Look first at 169, 177, 185 and 193 (a hand on a level with a box or a music box, without a line), 200 (14 toys, the fullest, and the last card of the game must follow it) and 179, 182, 198 (trains close to other toys).
- **L9:** after a change of the rules or a model, the comments above the levels say what each mat was meant to show.

## Not checked

- No level was seen in the game, and no child has played one.
- Whether the pictures read as pictures with the real models, which are taller than the drawing.
- The browser test was not run: no screen, board or `app/` file changed.

## For Pocket Forts

Nothing to carry over.

## Changed by L9 (2026-12-22)

Levels 164, 171, 180, 195, 196, 197 and 199 were drawn anew, because in the game they did not read as a picture. Level 196 also got another wish. The new numbers and sentences are in [L9](L9.md). The levels are in the game since this day.
