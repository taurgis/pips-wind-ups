# F6a: own mats, rules and save

Status: done

Package F6a of [the fun plan](../fun-plan.md). The game can check a mat a child made, say what would make it work, and keep six of them. Nothing on screen changes: the screen is F6b.

## What is there

- **`contracts-mats.js`** (new, own commit): `Mat` (`cols`, `rows`, `toys`) and `Advice`. `contracts.js` is full, so these got their own file.
- **`core/mats.js`** (new): the limits, `cleanMat(any)` (the mat with only what is known, or null), `turned(mat, i)` (one tap that turns a toy), `turnsOf`, `withToy`.
- **`core/repair.js`** (new): `advise(mat)` gives `{ ok: true }`, `{ turn, at, dir }`, `{ remove }`, or null for an empty mat.
- **Save** `mats`: six places, each a mat or null. It is in `sanitize()`, `merge-saves.js` and `resetProgress()`. `VERSION` is still 1.
- **`app/state.js`**: `keepMat(place, mat)` and `emptiedOwn(moments)`.
- **`core/feats.js`**: a visit made with `own` now holds at most `own`. Before, a dead end on a child's own mat also counted as `again`, which would have given a toy the plan does not give.

## Choices the plan did not spell out

- **A tap turns a quarter to the right.** A train keeps to the top left tile it covers. Where it would not fit it moves one tile back (up or left), and a way it cannot face at all is passed over. It can always face the other way on its own two tiles. So a train can end up a tile further than where it started.
- **Advice asks for the fewest taps,** and tries the toy put down last first. `at` and `dir` are a pose that tapping that toy reaches.
- **What is taken away:** a toy that makes the mat work without it, else a sleeper, else the last one. Never the last toy that is awake.
- **A mat on which everyone sleeps** cannot be helped by turning. The advice takes its toys away one by one, down to an empty mat.
- **A mat without a toy is not kept:** its place is empty, and its size is forgotten.
- A stored mat with anything that would change the puzzle (an unknown kind or direction, a second nightcap, too many toys or sleepers) is dropped whole. A bad colour only loses the colour.
- Starting again empties the six places.

## Done when

| Line | How it was checked |
| --- | --- |
| 1,000 random mats that cannot be solved get advice, and following it step by step always ends in a mat that can | `tests/core/repair.test.js`: 4x5 and 5x6, 2 to 10 toys, up to 3 asleep, at least one awake. Each turn advised is also reached by taps. Mats with everyone asleep have their own test and end empty |
| Advice takes under 50 ms for the fullest mat in Node | The same file: 300 mats of 5x6 with 10 toys and 3 sleepers, the best of three runs each. A separate run of 3,000 such mats on a busy cloud machine: 2 ms on average, 24 ms at most |
| A damaged or enormous `mats` field never breaks a save | `tests/platform/store.test.js`, also through export and import; `tests/core/mats.test.js` |
| Two tabs: the place changed here wins | `tests/app/{merge-saves,state-mats}.test.js` |

In those 3,000 fullest mats, 833 could be solved as they were. Of the others, a turn was enough for 63% and 37% needed a toy taken away.

## Not checked

- A real phone or tablet: the time the advice takes there.
- A child.
- No screenshots: nothing visible changes.

## For F6b

- **Change a mat through `cleanMat`:** it returns null when a toy does not fit, or when there would be an eleventh toy or a fourth sleeper. Then keep the mat you had.
- **Turn with `turned(mat, i)`.** With a turn of your own, the advice can name a pose that no tap reaches.
- **Save with `state.keepMat(place, mat)`,** not with `change`.
- **Colours** are yours to choose; a toy keeps its `color` (0 to 5) in the save.
- **Playing:** a mat has no `id` or `room`. Give it both, and keep that `id` away from whatever looks up a set. Make the visit with `createVisit(level, { own: true })` and store it with `state.emptiedOwn(visit.moments())`, which returns `{ earned }` like `solved` does.
- **Everyone asleep:** `advise` says to take one away, again and again. If that reads oddly on screen, say something about the nightcap there instead.

## Changes outside the package's files

- `src/core/feats.js` and `src/app/state.js` (above): F6b owns neither and needs both.

Needed from others once F6b puts mats on screen:

- `ui/settings`: the question before starting again (`resetQuestion`) names solved levels and toys. Own mats go too.
- `tools/privacy/`: the page says that progress, settings and language are stored on the device. Own mats belong in that line.

## For Pocket Forts

Nothing to carry over.
