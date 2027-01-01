# Game design

Players are about 7. They play on a phone or tablet, often without reading much. A level takes one to three minutes.

## 1. Decisions

| Topic | Decision |
| --- | --- |
| Type of game | Clear the jam: tap pieces so they leave, in the right order |
| Theme and look | Wind-up toys, in 3D, in the soft-toy style of Pip's Pocket Forts |
| First version | 40 levels in 5 rooms of 8. The first 10 are built first and tested with a child |
| After that (chosen 2026-12-22) | About 200 levels, with four new ideas: jumping frog, alarm clock, music box and jack-in-the-box, plus mats with a shape. All 200 levels are in the game since 2026-12-22: [level-plan.md](level-plan.md), why: [research/level-variety.md](research/level-variety.md) |
| More to think about and to choose (chosen 2026-12-22) | Levels that need two taps ahead, a road that lights up under the finger, help in steps, an optional wish on a solved mat, two mats to choose from, a calm end after each room, and later making your own mat. Built, each with a report in [progress/](progress/): the road under the finger (F2a), help in steps (F2b), the calm end after a room (F5), two mats to choose from (F4), the wish on a solved mat (F3) and making your own mat (F6b). The first levels that need two taps ahead are among levels 41 to 80; from level 65 every set has two. Packages: [fun-plan.md](fun-plan.md), why: [research/kids-fun.md](research/kids-fun.md) |
| Dead end | Pip says so at once and offers a step back |
| Reward | A toy shelf. A toy only for a real achievement, a tidied room or the first time of a clever moment, about one in six levels (since 2026-12-22, DS4 in [fun-plan.md](fun-plan.md)). No stars, no score. Why: [research/kids-fun.md](research/kids-fun.md), section 11 |
| Crash reports | Off by default. An adult can turn them on |
| Languages | All 16 of Pip's Pocket Forts: nl, fr, de, en, es, pt, it, pl, tr, id, ru, ar, hi, zh-Hans, ja, ko |
| Money and data | No ads, tracking, accounts or purchases |

Not in the first version: a daily level, stickers or medals, a level editor (in the game since 2026-12-22 as "make your own mat", section 6), a score, multiplayer, app stores.

## 2. The idea in one picture

The mat lies in a room, seen from above at an angle. Pip the fox, on four legs like a real one and with a wind-up key on his back, sits next to an open toy chest below the mat. On a phone on its side they stand beside it, so that the mat gets the whole height: Pip on the side of the bottom buttons, above them, and the chest across from him. Every toy has a face at the front and a key at the back, so its direction shows from its shape. A toy that can leave has a yellow chevron in front of it.

## 3. Rules

These are exact. `docs/reference/rules.mjs` implements them and `docs/reference/reference-levels.json` holds expected answers.

**Mat.** A grid of at most 5 columns by 7 rows. Cells are `[column, row]`, counted from the top left, starting at 0.

**Toys.** A robot or mouse covers one cell. A train covers two. A toy faces one of four directions: `R`, `L`, `D` or `U`. At most 16 toys in a level.

**Road.** The cells in front of a toy, straight on until the edge of the mat, plus any turn made by a plate (below).

**Tap.**
1. A toy with a clear road drives off and goes into the chest.
2. A toy with something on its road drives up to it, bumps, and rolls back. Nothing changes. It is not a mistake and is not counted.
3. A sleeper cannot be tapped awake. It wobbles, and the tiles next to it light up to show where a toy must pass.

**Looking first.** A finger that rests on a toy shows what a tap would do, and lifting it there is the tap. A finger that lands beside a toy on the mat still means it: up to 0.6 tile away, and on a small screen up to 44 px (`fingerReach`), but not further out than half a tile past the mat. Sliding away takes it back (more than 24 px and off the toy). The keyboard's marker shows the same. It shows facts and never says right or wrong:

| Sign | Means |
| --- | --- |
| Yellow tiles | Where this toy drives. A friend's road shows too |
| Purple square frame around a sleeper | This drive wakes it. Only the corners: it loses one of its two caps |
| Purple dots from that sleeper, with an arrow at the end | Its own road, and it can leave |
| Coral bar, and a ring around a toy or a box | The road stops here, and that is what is in the way |
| Yellow tiles around a sleeper under the finger | Where a toy has to pass to wake it |

It stops at the first drive: what a woken toy wakes in turn is not shown. With a box of the jack-in-the-box up, the bar and ring stand at the box; an alarm clock frames every sleeper without their roads; a frog shows the tiles it lands on; a music box lays a lilac cushion under each toy it would put to sleep.

**Keys, switches and screen readers.** The arrows move the marker from toy to toy and Enter or space taps. A real, named button also lies over every toy on the mat, so that Tab, a switch, VoiceOver and Voice Control can play (`ui/board-buttons` of pips-engine). Nobody sees them and a finger goes through them: a child who plays with a finger notices nothing.

- A name says the row and column, then the toy and which way it looks, and what one can see of it: asleep, fast asleep, half awake, with a friend, can go. It never says what would solve the mat.
- The button with the focus puts the marker on its toy, with the same signs as under a finger.
- After a press it is said once what left, woke or fell asleep again, or what the toy bumped into. A tap on a sleeper is explained by Pip.

**Waking.** When a toy drives off, every sleeper that shares an edge with a cell the toy started on or drove over wakes up. Diagonal does not count.

**After waking.** A woken sleeper whose road is clear drives off as well, and can wake others. When nothing more can drive, every woken toy that is still on the mat falls asleep again. So waking a sleeper too early can waste the only toy that could have woken it. That is the puzzle.

The order in which woken toys leave never changes the result (checked on 54,949 random taps), so the game may play them one by one in any order that looks good.

**Three later ideas,** one per room:

| Idea | What the child sees | Exact rule |
| --- | --- | --- |
| Turning plate | A dinner plate with a big arrow | A toy that drives onto it leaves in the direction of the arrow. A toy never starts on one, never meets one head-on and never crosses the same cell twice; the level checker refuses such levels |
| Friends | Two toys joined by a ribbon | Tapping either one sends both. Both roads must be clear, otherwise neither goes. They are always awake. Their roads never touch each other |
| Deep sleeper | A sleeper with two nightcaps | The first toy that passes knocks off one cap, and that stays off. The second wakes it like a normal sleeper. Two toys in one chain count as two |

**Four later toys and shaped mats** (from level 41, chosen 2026-12-22). `src/core/` follows these rules; how they were tried out is in [research/level-variety.md](research/level-variety.md) section 5. "Asleep" covers sleepers and toys put to sleep.

| Idea | From level | Exact rule |
| --- | --- | --- |
| Jumping frog | 41 | Its road is every second tile ahead. The tiles in between do not count: they do not block it, sleepers beside them do not wake, plates there do nothing. It leaves when a jump ends off the mat. It wakes sleepers next to its own tile and next to every tile it lands on |
| Alarm clock | 57 | Drives like a robot. The moment it leaves, every sleeper on the mat wakes; a deep sleeper loses one cap. At most one in a level, never asleep, never a friend |
| Shaped mat | 73 | Some tiles are missing. A road ends where the mat ends, also in the middle. Tiles on both sides of a gap are not neighbours |
| Music box | 89 | Drives like a robot and wakes nobody. Every awake toy next to its own tile or its road falls asleep and is an ordinary sleeper from then on. At most one in a level, never asleep, never a friend |
| Jack-in-the-box | 113 | A box on a tile, not a toy. Shut, toys drive over it; out, it blocks the road. After every tap that makes something leave, all boxes change, once, when the whole chain has ended. A bump changes nothing. The level is solved when all toys are gone; the boxes stay |

With a box, a dead end can come without a sleeper.

**Solved** when every toy is in the chest. **Dead end** when no order of taps can still solve the level; the solver knows this exactly.

**Achievements** are followed for one visit to a level, from opening it until it is solved or another one opens, and saved (rules: [fun-plan.md](fun-plan.md), R1). The card and the shelf show them.

**Undo** goes back one tap, without limit. After a dead end it goes back to the last position that can still be solved, however many taps ago that was.

Start over and Home are easy to hit by accident, so both can be taken back without a question. After Start over, Step back brings the toys back as long as none has driven. After Home, the same level goes on where it was; one level is kept, also when the app is closed or reloaded, as a tablet does by itself to an app in the background (what Start over took away is kept only until then). A position that comes back is never a dead end, and a solved level starts fresh. The tap that solves a level is not kept: the level is stored as solved once the toys are at rest, and a page that is dropped before that brings it back one tap before its end.

### Why these rules
- If clearing toys only frees space, order never matters and random tapping always wins. The wake-and-doze rule fixes that: the first example level is won by random tapping exactly 50% of the time, and 100% without sleepers.
- An earlier plan had fixed blocks in room 3. They are dropped. A toy facing a fixed block can never leave, so a solvable level can never have a block on any road, and the block would be decoration.

## 4. Rooms and levels

Each room introduces one idea. The first level of a room cannot go wrong, and shows only the new idea.

| Levels | Room | New | Mat | Toys | Random tapping wins |
| --- | --- | --- | --- | --- | --- |
| 1-3 | Playroom | Tap, bump, chevron | 4x4 to 4x5 | 4-8 | 100% |
| 4-6 | Playroom | A sleeper, then one that dozes off again | 4x5 to 4x6 | 6-8 | 100% |
| 7-8 | Playroom | The first dead end | 4x6 | 8-9 | 50-80% |
| 9-16 | Bathroom | Chains: sleepers wake sleepers | 4x6 to 5x7 | 9-12 | 100%, then 55-75% |
| 17-24 | Kitchen | Turning plates | 5x7 | 10-13 | 100%, then 50-70% |
| 25-32 | Garden | Friends on a ribbon | 5x7 | 10-13 | 100%, then 50-70% |
| 33-40 | Attic | Deep sleepers, mixed with everything | 5x7 | 11-14 | 100%, then 35-60% |

The first level of rooms 2 to 5 may be smaller than the table says (from 8 toys on a mat of at least 4x6), and the last level of those rooms may be easier. `npm run levels check` uses these limits.

"Random tapping wins" is the exact chance that someone who taps any toy with a chevron clears the level without a step back. It is a stand-in for difficulty, not a measurement of children. Within a room it goes down and up like a sawtooth, and the last level of each room is a treat with a long chain. The ranges are reachable: a 25-second random search found between about 1,100 (garden) and 14,800 (bathroom) layouts inside each room's range.

**Levels 41 to 200** are twenty more sets. Page 2: the pond (the frog), the playroom again in the evening, the clockmaker (the alarm clock), the bathroom again and the toy shop (shaped mats). Page 3: the kitchen again, the bedroom (the music box), the garden and the pond again and the fairground (the jack-in-the-box). Pages 4 and 5 bring nothing new and combine what there is: the attic, clockmaker, playroom, bedroom and bathroom, then the toy shop, kitchen, fairground, garden and attic. Their mats, numbers and roles follow [level-plan.md](level-plan.md) sections 1 and 2, not the table above. A level's place in its set says what it is for (show, use, stretch, small, twist, peak, breather, treat); `tools/levels/ranges.mjs` holds the limits. What the 160 levels measure (`npm run levels table`):

| Page | Levels | Mat | Toys | Random tapping wins | Longest chain | Need two taps ahead |
| --- | --- | --- | --- | --- | --- | --- |
| 2 | 41-80 | 4x4 to 5x7 | 5-13 | 45-100% | 7 | 7 |
| 3 | 81-120 | 4x4 to 5x7 | 5-13 | 31-100% | 7 | 10 |
| 4 | 121-160 | 4x4 to 5x7 | 5-14 | 29-100% | 11 | 10 |
| 5 | 161-200 | 4x4 to 5x7 | 5-14 | 25-100% | 11 | 10 |

Drafts for levels 1 to 10 are in `reference-levels.json`. What each one teaches:

| Level | The child learns |
| --- | --- |
| 1 | Tap a toy with a chevron. Three of the four can go |
| 2 | A blocked toy bumps. A train is longer |
| 3 | Only two can go, so look for the first one |
| 4 | Drive past the sleeper and it comes along. Two of the three first taps do it |
| 5 | A sleeper can doze off again, and another toy can still wake it |
| 6 | Two sleepers |
| 7 | Driving the train first wastes the wake-up. Pip offers a step back |
| 8 | A dead end that hides one tap later |
| 9 | One tap, three toys: the first chain |
| 10 | A chain and a dead end together |

## 5. Pip

Pip guides and cheers. He is not a playing piece and never blames the child.

- **Shows.** When something is new, a hand points at the toy to tap. It goes away at the first right tap. This must work with no text at all; a line names the new thing for those who read or listen. From level 41 on the child tries first: on the level that shows a new idea the hand waits 8 seconds, and the line comes with it or after the first tap.
- **Says.** At most six words per line in Dutch and English, with a read-aloud button where the device has a voice of its own for the language. Lines appear in a bubble beside Pip and never cover the mat. On an upright screen it rests just above the buttons, and on a wide one it stands at Pip's left, so that the chest stays in view. On a phone on its side Pip speaks from over his head, between the mat and the edge of the screen; the strip of a wish stands under it where there is room over him. It never lies under a button or a label. With the sound off nothing is read, and the speaker in the bubble is crossed out.
- **Dead end.** Right after the move ends: "Oops, still asleep. Step back?", or with nobody asleep on the mat "Oops, still closed. Step back?". The step-back button glows. The child can also ignore it and keep tapping.
- **Time.** When the day's limit passes during a level, he says once: "After this level, Pip rests." A dead end or a lesson's line goes first.
- **Helps, in three steps.** He asks "Who can wake him up?" and lights a sleeper and the tiles around it. Then "Who is in the way?" and lights that sleeper's road and what stands in it. Only then "Try this one", with the hand on a tap that keeps the level solvable. The sleeper is the first one that a way out sends off. With nothing in its way the second question is left out, and with no sleeper left the hand comes at once. While a wish is open (section 6) he gives none of these.
- **When the next step comes.** A tap on Pip, 25 seconds without a sign of life, or another dead end after the first one. A finger that rests on a toy holds the 25 seconds. A toy that drives off and leaves the mat solvable starts again at the first question. The hand never comes right after a tap: only after a dead end in this level, or 10 seconds without one. It waits longer each time it is ignored.
- **Pip is a button.** A tap on him makes him cheer and chirp. On a level with a lesson he first says its line again, and at a dead end "Step back?".
- **Moves like a fox.** A paw on the floor never slides: it steps, one of a pair after the other. No two paws do the same at the same moment. His feelings are in his ears, tail, back and mouth, not in a waving arm. What is known about real foxes, and what it became, is in [research/fox-motion.md](research/fox-motion.md).
- **Cheers.** When the chest is full he turns his body aside, so that the leap and the bow show from the front too, keeps his head with the child, gathers, wiggles his rump, springs up as for a mouse, lands on his front paws and bows with his tail going; then once more; he turns back and sits glad. After a tap, a wish or a new room it is one pounce with its bow (1.9 s), and tapping him again does not start it anew. His ears follow a chain.
- **Looks.** His eyes go to the toy that is tapped and follow one that drives off, and a moment later his head. With a hint he stays sitting, lifts one front paw and turns head and ears up to the side of the toy, as a fox that has spotted something; the pointing is left to the hand. At a bump he says "oops": a start, ears flat, and he rubs his nose over his wrist, looking up at the child over it a moment later. To cheer, wave or nod off he turns to the child. He waves by leaning on one paw and holding the other out before him. Tired, he yawns, lies down and puts his chin on his paws.
- **Waits.** He breathes, blinks, shifts his weight and looks round, and now and then does something small: tilts his head, sniffs, stands up to shake from nose to tail, washes a paw, stretches, wags. With calm motion he fades into a pose: no looking round and no following, but a hint's point still goes to its toy. Only his breath, his blinks and his face go on.

## 6. Screens

| Screen | Contents |
| --- | --- |
| Start | Pip in the room the child is in, which fills the whole screen: its floor, rug and things without a mat, the toy chest behind him, and behind that its wall with a window and what hangs there, or the land behind the garden, the pond and the fair. A room that is visited again has the light of that visit; after a tidied room it is evening until Play. A pendulum, a big wheel and clouds move slowly, and stand still in calm motion. The name stands on a part of the wall that is pale enough to read it, and no thing of the room stands where a toy stands or under a large button. Until the room is built, the two colours of the room show, and then it fades in. He has three toys: the last from the shelf, filled up with toys from before, or a robot, a mouse and a train. A tap winds a toy up; a tap on Pip makes him pounce once, with the sound of a key. The name, one large Play button that continues at the next mat (see below; with every level solved it opens the rooms), and small buttons for rooms, shelf, sound and settings. The rooms button has the sign that every Pip game has for its way to the levels: a winding path with a dot. In a browser tab that can show the whole screen, a button for it stands before the speaker (pips-engine `ui/base/fullscreen.js`); the settings have the same as a switch. An iPad has neither, because a drag there would leave the full screen: its settings name the home screen instead. |
| Rooms | Pip's house, cut open like a doll's house: a storey for each set of eight levels with the room it is played in, the first at the bottom, a roof with a wind-up key on top. A wooden toy track climbs from room to room, and shines past every tidied one. A room that can be played has a stop on the track with its sign and its levels; tidied, the stop shows the toy that the room gave and a tick. Pip sits beside the stop where the child is, and there the screen opens. In the rooms above the light is still off, without a lock. A room that comes back keeps its name with a number ("Kitchen 2") and has evening or morning light. A tap on a stop shows the eight levels on the floor of that room; back leads to the house. Finished levels can always be replayed. Up to two unsolved levels are open, and each shows its mat in small with its dots. From the moment level 8 is solved, a button at the top leads to the child's own mats, without any announcement |
| Game | Top: level number and how many toys are in the chest. Bottom, in the order of the other Pip games: Start over, with two arrows round, and Step back. Nothing else |
| Mats of one's own | A list of six places: a kept mat in small with a bin (what was emptied can be taken back until the child leaves this screen), else "New mat". A mat is made on the real board: choose a robot, mouse or train in the tray and tap a tile; a tap on a toy turns it a quarter; the nightcap puts it to sleep or wakes it; the bin takes it away. 4x5 tiles, or 5x6 with the button at the top; at most 10 toys and 3 sleepers; colours come by themselves. Everything is kept at once. A moment after a tap Pip says whether it works, or points at a toy to turn or take away; when everyone sleeps he asks for a nightcap off. Play opens the ordinary play screen with "My mat" at the top, also for a mat that cannot be solved. Its card has Again and Change: no dots, wish, level number or progress, and a toy only the first time a child empties such a mat with a sleeper on it. No names, no typing, no sharing |
| Solved | "Hooray!", one large Next button and a small Again, which carries a wish where the level has one (below), on a low card that leaves Pip and the chest in view (on a phone on its side it stands over the mat, between Pip and the labels), while stars burst from the chest and from places where toys stood. With two mats open, both are shown in small with their dots: the next one on the large button, the other one as a small button beside Again, with a word (Easy, Thinking, Tricky). No toy. After a clever moment the card also shows the toy that joins the shelf, with a line that says what the child did and its small picture, and more and larger stars burst. It appears after a moment, so the full chest is seen. After the last level the large button leads to the shelf |
| A tidied room | A calm end instead of that card (F5 in [fun-plan.md](fun-plan.md)): evening falls, the room's own toy hops out of the chest, yawns and falls asleep on the mat, and Pip waves. No confetti. A card at the lower edge (on a phone on its side: in the corner) with the line about the room and two buttons of the same size and colour, "Done for now" and "Next room" (after the last level: the shelf). Neither has the focus, and nothing starts by itself. Three things in the room then do something when tapped (a duck quacks, a lamp clicks): a small move and a short quiet sound, the sound alone in calm motion, and nothing is counted or kept (F5b). During a level they are only furniture. From there the start screen is in evening colours until Play. When the day is used up there is no next room |
| Shelf | A wooden cabinet against a papered wall. Tidied rooms above: each toy in a niche in the colour of its room, with the picture of that room on a plate below it, and a number when the room came back. After the last one comes one open niche with the picture of the room that is next: it says which room, never which toy, and after the last set it is gone. Clever moments below (on a wide screen: beside them), one to a row: the toy, its small picture on a yellow medal, and in words what the child did, which a tap reads aloud. Of moments nothing says what else there is, and there is no counter. The toy earned last stands in sunbeams, and dances, without sound, when the shelf opens. Tapping a toy winds it up, with its sound; one of a room also shows its line. An empty shelf is the cabinet with the first room's niche, and Pip. Toys a child had before toys were for achievements stay, on a page of their own behind "From before". The shelf has no pages: 25 sets and 8 moments fit a tablet on its side without scrolling, and scroll on a phone. No two have the same toy, colour and finish: a set whose room comes back gives a toy with spots, and the third time with stripes. Where the 3D toys cannot be drawn, each niche shows a flat drawing of its toy, so none is ever empty |
| Settings | As in Pocket Forts, in three groups: sound and voice (sound, read-aloud, volume), playing comfortably (calm motion, left-handed buttons), language. Read-aloud is greyed out, with the reason, on a device without a voice for the language. Volume is a page of its own: everything, music, effects, in steps of 10%. While the card goes on below the screen, its last row fades out under an arrow; the title, Back and the close button stay at the top |
| Grown-ups | Behind a sum written in words. Five parts with the names and order of Pocket Forts, one open at a time: play time (limit, break reminder), the game (picture quality; putting the game on the device, with an Install button where the browser offers one, two steps on an iPhone or iPad, one line elsewhere, and whether it is ready to play without internet), saves (copy and restore, and apart from them starting again; a warning when the browser keeps nothing), accessibility ("Extra clear", which only a grown-up has, and the child’s four switches, each with a line of explanation), about this game (crash reports, privacy and the link to the [privacy page](../tools/privacy/), licences). From 900 px wide the parts stand at the left |
| How it is going | The first part of the grown-ups corner, behind the sum, as pips-engine draws it (its `docs/parents.md`). Tiles: the minutes of the last seven days, the levels solved with a block for each room, the clever moments once there is one, and one question to ask the child. The details are behind a tap. No score, no time per level, nothing that compares. Four weeks of days, on this device only; starting again empties them |

The sum has its own number keys, so no keyboard opens. Closing it keeps the same question, and three wrong answers make it wait 30 seconds. Closing a sum that was asked from the start screen leaves the child there.

A play-time limit never stops a level. Once the level ends, the card says "Pip is tired" and offers the way home, with a small button for a grown-up: 15 more minutes, behind the sum, counted from that moment. Next is then back on the same card. The card that keeps Play closed has the same button, and then offers Play.

A card comes by itself and may come under a finger that is still tapping on the mat, so its buttons count after 0.6 seconds and half a second without taps, or after two seconds. A button that comes with a level waits 0.6 seconds too, so that a second tap does not land on it; Home and a key count at once. A tap on a button also counts when the finger slides a little (up to 30 px), and a second quick tap on the same place does not press what has just come there.

A break reminder is only a nudge: after 3, 5 or 10 levels the card asks to stretch and drink some water, with a glass instead of the moon, and Next and Again stay.

After a crash, in a build that can send reports, a question over the start screen says that a grown-up can turn crash reports on. It links to the privacy page. "Grown-ups" leads through the sum to the part of the corner about this game, where the switch is, still off; "No thanks" ends the asking.

**Choose your next mat** ([fun-plan.md](fun-plan.md), F4). A level is open when at most one level before it is unsolved, and the first level of its set of eight is solved, or it is that first level. So there are never more than two open mats, the first level of a set cannot be passed over, and with a level left there is always one to play. **Next** (Play, and the large button of the card) is the first unsolved level after the highest solved one if that is open, else the first unsolved level: a mat that was passed over does not come back by itself. **The other** is the second open mat. The picture of a mat is flat: tiles, dark squares for toys, long ones for trains, round purple ones for sleepers. Beside it one to three dots, from `level.dots`. Choosing gives nothing extra, and the end of a tidied room offers no other mat.

**A wish from Pip** ([fun-plan.md](fun-plan.md), F3). On the card after a level, Again shows what Pip would like: one toy with a party hat and three or four wind-up keys ("Bring this one home first!"), or for a parade a drawing of party hats with the number of toys ("Send 3 in one go!"). Again then starts the level with the wish. Level 1, 2, 4, 5, 6 and 25 have none and keep the plain Again; so do the card of a tidied room, where the wish comes on a later visit, and a day that is used up.

- The wished toy wears the hat on the mat. A strip beside Pip shows it with its keys, one used up with each tap that makes something leave. Pip says the wish for about five seconds; a tap on him or on the strip says it again. Where the strip and his line together would cover a toy, the strip makes way for as long as he speaks.
- Pip gives no help with solving while the wish is open, because his hand knows the way off the mat and not the wish.
- **Granted** (home in time, or the parade has driven, and the mat can still be emptied): he cheers, "You did it!", the hat flies up (in calm motion it stays on the toy), and the level goes on.
- **Missed** is said when the keys are gone, or when too few toys are left for the parade, not before. Step back glows and goes to the last position from which the wish can still be granted. Playing on is fine: the mat still counts as solved.
- Nothing about a wish is stored, and Again offers it every time. No reward for each one: only the first wish and the first parade are clever moments.

**A phone on its side** is not played on. A picture over everything asks to hold it upright, with one line that is also read aloud where reading aloud is on. The game stands still meanwhile and goes on where it was when the phone is turned back (`src/ui/base/turn.js`). A phone is a touch screen with a short side under 600 px; a tablet and a computer keep both ways up. Where this document or architecture.md still says "a phone on its side" about a layout, that layout is now only for a low, wide window.

## 7. Look and sound

- Soft-toy look from Pip's Pocket Forts: toon light, thin teal ink line, rounded shapes, everything built by code. No downloaded models, pictures or sounds. The toys are shiny tin, with a crisp streak of light and bands on their brass keys; eyes, cloth, Pip and the room are matt, so the toys stand out. Round the mat the room steps back into a thin mist, toys and Pip wear a line in their own hue, and shade keeps its own colour.
- The first toys are robot, mouse and train. Each later room adds one shape for a one-cell toy: duck (bathroom), teapot (kitchen), ladybird (garden), rocking horse (attic). A new shape never changes the rules. The front must read from the camera angle at phone size.
- A toy with a rule of its own says so by its shape: the frog has long back legs with the knees out to both sides, the alarm clock two bells and a hammer, the music box a dancer and two notes on its lid. The jack-in-the-box is no toy: shut, it is a flat lid with a star; out, a low open box with a tall figure on a spring that fills the tile with its arms.
- **The frog jumps** from landing to landing, high over what stands between; its chevron lies on the tile where it lands, and it hops along the edge to the chest.
- **The alarm clock rings** as it leaves: it shakes, and every sleeper wakes in a wave from near to far, within a third of a second. It rings in a chain too.
- **The music box** leaves notes behind it, sends one to each toy it passes, and a nightcap drops onto that toy, which lies down on a cushion.
- **The boxes of the jack-in-the-box** all change together in 0.3 s when the chain has ended: up they spring, down they sink to their lids. The next tap does not wait for it. A toy that bumps into one makes it wobble; in a dead end with nobody asleep, the box in the way wobbles in a ring of light.
- A shaped mat has a thick edge that follows its tiles, also into notches and round holes. In a hole the floor lies in shade, so that it never looks like a tile.
- **Extra clear,** a switch of a grown-up, off unless it is put on; on by itself where the device asks for more contrast. The room round the mat steps further back into the mist and loses most of its colour, the line round a toy gets thicker, and a win comes without stars. The things that can be tapped stay.
- A floor stays calm. Nothing that repeats over more than a fifth of the screen (tiles, rays, stripes) differs more than about 0.2 in relative luminance between its colours, measured before the room's light: a strong pattern is hard to look at for children with pattern-sensitive epilepsy, migraine, autism or low vision, and it hides the toys. A new room keeps to this; `tests/render/rooms/rooms.test.js` measures the colours that cover more than a tenth of the floor beside the mat and allows 0.22. Until 2026-12-26 the fairground had red and cream rays and the toy shop raspberry diamonds (about 0.55 and 0.5).
- On the shelf, the toy of a room that came back has cream spots or stripes (darker ones on a pale colour). No toy on the mat has them.
- Sleeping shows in closed eyes, a dimmer colour, a nightcap, a cushion and "zzz". Deep sleepers have two caps and a second border around the cushion.
- A drive is fast: at most 0.9 seconds per toy, and a chain speeds up as it goes. The child can tap during an animation: up to three taps wait their turn, their tiles light up, and each starts as soon as the one before it ends. A tap that cannot wait (a fourth, the same toy again, or one that is leaving) gets a thin ring and a tick. A long chain can take so long that a child who taps every half second fills the three places.
- A finger is always answered. On empty mat or the floor, or on a mat that has just opened, it leaves a thin ring with a soft tick. A toy, a sleeper or a thing in a tidied room answers in its own way.
- From the start screen and from the card into a level, a play mat with a road rolls out over the screen and the level changes under it. Again, Step back and Start over have none.
- A toy has some life in it: it crouches before it leaves, stretches as it shoots off, kicks up a little dust and is flat for a moment as it lands in the chest. None of this makes a drive longer.
- A toy that has left the mat does not fly to the chest: it shrinks a little, takes the corner onto the mat's edge, drives along it (round the far corner if it left at the top) and hops in from beside the chest. A chest that stands beside the mat is on their way too: they drive to its side and hop in from the edge. Toys on one side keep their distance. The next tap does not wait for it. Only after the last toy, or at a dead end, does the game wait, and then they hurry.
- At rest one toy that can go gives two small bounces every few seconds, each in its turn and never a sleeper. Not while a finger or Pip lights the mat.
- A level arrives: the toys pop onto the mat in a wave of at most 0.45 s, then come the hand and Pip's line. For the first half second a finger on the mat does nothing: the tap on Play or Next is often repeated, and would send off a toy that stands where the button was (the keys are not held back). In a room the child was not just in, Pip pounces once. Start over and Step back bring no wave.
- On an Android phone a toy that lands in the chest is felt as a short buzz, and the one that fills it as a longer one. An iPhone or iPad cannot.
- Every toy that lands in the chest plays the next note of one tune that runs through the whole level. It is counted back from the end, so the last toy lands on the octave and the winning sound takes over. Step back takes the tune back.
- Each kind of toy has its own short voice on top of the clockwork as it drives off and when it winds up on the card, the shelf or the start screen. In a chain only the tapped toy calls, and the alarm clock.
- Pip takes turns with the sounds that tell something (a snore, falling asleep, a dead end, winning): he starts when they end, at most a second later.
- Sound is off the first time, with one friendly invitation to turn it on. The choice is remembered. Switching it on is answered at once: a short hello sound, then Pip's chirps.
- Off means off, for music, effects, Pip and reading aloud. With sound off the speaker in Pip's bubble is struck through; a tap on the bubble then shows a "Sound on" button in it, and the next tap puts the sound on and reads the line. So no tap there is dead, and no sound comes unasked.
- Every button answers with one soft wooden note. Step back, Start over and the sound switches have their own answer; the read-aloud buttons and the sum for grown-ups add none.
- Calm motion, from the system setting or the game's own switch, removes hops, the crouch and stretch, the drive along the edge, dust, the stars of a win, swaying, the wave of a new level and the buzz. The play mat between two levels becomes a short fade, and a ring only fades. A drive stays, because it shows what happened, and so does the frog's arc, without the crouch. The boxes then change at once, the clock wakes everyone at once without shaking, and one note stands over a toy that falls asleep.

## 8. The child test

The largest risk is that a child does not understand sleepers. No child has played the game yet ([playtest.md](playtest.md)).

**How.** One child of about 7, ten minutes, on a real phone or tablet. The adult says nothing about the rules. An adult sits behind the child and only writes down what happens. No photos, recording or names.

**What we look for**

| Question | Good sign |
| --- | --- |
| Does the child see which toys can go? | Taps chevrons by level 2 |
| Does the child understand sleepers? | By level 6, drives past one on purpose, or says so in their own words |
| Is a dead end clear? | Uses Step back at level 7 or 8 without asking |
| Is it fun? | Wants to go on, or laughs at a chain |

One child is a hint and not proof. Two or three are better.

**If sleepers are not understood,** try these in order, and test again after each (the first is built since 2026-12-22, see "Looking first" in section 3): light up the sleepers a toy will pass while the finger is down; put a ringing bell on toys that pass a sleeper; add a level where the only possible tap is the waking one. Changing the rule itself comes last, because it removes the puzzle.
