# Working on Pip's Wind-Ups

Read this, then your package in `docs/plan.md`, then the sections it links to. You do not need any other conversation.

## The game in four lines
- Tap a wind-up toy. If its road off the mat is clear, it drives away and hops into the chest.
- Sleepers cannot be tapped. They wake when a toy drives over a tile next to them.
- A woken sleeper whose road is clear drives off too. Otherwise it falls asleep again. This is what makes order matter.
- The exact rules are in `docs/design.md` section 3. `docs/reference/rules.mjs` is a tested reference.

## Rules that are never negotiable
1. No ads, tracking, accounts, or runtime requests to other servers. The only exception is crash reports, which are off until an adult turns them on.
2. No timers, lives, streaks, "come back tomorrow", or anything that punishes trying.
3. Colour is never the only signal. Direction, sleep and "can go" are also readable from shape.
4. Runs on Safari/iOS 15 and an iPad Air 2. See the budgets in `docs/architecture.md`.
5. `src/core/` and `src/levels/` import no DOM, no Three.js and no `Math.random()`.
6. Only `src/platform/store.js` touches `localStorage`. Never call `localStorage.clear()`: Pip's Pocket Forts lives on the same origin.
7. Every text on screen is a message key. No loose strings.

## How we work in parallel
- Edit only the files your package owns (table in `docs/architecture.md` section 3). If you need a change elsewhere, describe it in your pull request instead of making it.
- `src/main.js`, `index.html`, `package.json` and the contracts in `src/contracts.js` have one owner at a time. Do not touch them unless your package says so.
- Each feature keeps its own CSS file and its own messages file. There is no shared stylesheet to append to.
- Keep files under 400 lines. Split by responsibility before you pass that.
- One package is one branch and one pull request, based on the latest `main`.

## Before you open a pull request
- `npm run verify` is green. Never skip, weaken or delete a test to get there.
- Work through your package's "Done when" list and say in the pull request how you checked each line.
- For anything visible, add screenshots at 375x667 and 1024x768. Put them in the pull request, not in the repository.
- State what you did not check. A phone-sized browser is not a phone, and draw calls are not frames per second.
- Update the document your change makes wrong, in the same pull request.

## Code taken from Pip's Pocket Forts
`https://github.com/taurgis/pips-pocket-forts` is MIT, by the same author. Copy the files your package names, then remove what this game does not use. Do not copy its `src/main.js`, `src/ui/ui.js`, `src/styles.css` or `BoardScene.js`: they are too large and too specific.
