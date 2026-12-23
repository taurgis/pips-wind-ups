# Working on Pip's Wind-Ups

The game is built: 200 levels, 16 languages, online. Read this, then [docs/how-to.md](docs/how-to.md) for the files and tests of a change, [docs/design.md](docs/design.md) for how the game behaves and [docs/architecture.md](docs/architecture.md) for how the code is split. You do not need any other conversation.

## The game in four lines
- Tap a wind-up toy. If its road off the mat is clear, it drives away and hops into the chest.
- Sleepers cannot be tapped. They wake when a toy drives over a tile next to them.
- A woken sleeper whose road is clear drives off too. Otherwise it falls asleep again. This is what makes order matter.
- The exact rules are in `docs/design.md` section 3. `docs/reference/rules.mjs` is a tested reference.

## Rules that are never negotiable
1. No ads, tracking, accounts, or runtime requests to other servers. The only exception is crash reports, which are off until an adult turns them on.
2. No timers, lives, streaks, "come back tomorrow", or anything that punishes trying. A lasting reward comes only for a real achievement, never for every level (`docs/fun-plan.md`, R1).
3. Colour is never the only signal. Direction, sleep and "can go" are also readable from shape.
4. Runs on Safari/iOS 15 and an iPad Air 2. See the budgets in `docs/architecture.md`.
5. `src/core/` and `src/levels/` import no DOM, no Three.js and no `Math.random()`.
6. Only `src/platform/store.js` touches `localStorage`. Never call `localStorage.clear()`: Pip's Pocket Forts lives on the same origin.
7. Every text on screen is a message key. No loose strings.

## Working on the code
- One thread, one topic. Say which files you will touch, and keep to them when others work at the same time.
- Keep files under 400 lines. Split by responsibility before you pass that.
- Each feature keeps its own CSS file and its own messages file. There is no shared stylesheet to append to.
- There are no pull requests. Push finished, green work straight to `develop`; every push that changes more than documents goes live. Leave `main` alone; only the owner decides when it moves.

## Pushing to `develop`
1. Name the files in `git add`; do not use `git add -A`.
2. `git fetch origin develop && git rebase origin/develop`
3. `npm run verify`. It must be green after the rebase, not only before it.
4. `git push origin HEAD:develop`. If it is rejected, someone was first: go back to step 2.

- Push in small steps that each leave the game working.
- Never force-push, and never rewrite a commit that is on `develop`.
- Look at the checks on GitHub after your push (a push that changes only documents starts none). If your commit turned `develop` red, fix it or `git revert` it before anything else.

## Before you call a change done
- `npm run verify` is green. Never skip, weaken or delete a test to get there.
- If you changed a screen, the board or `app/`, `npm run e2e` is green too. It runs on GitHub and holds back the deploy.
- For anything visible, take screenshots at 375x667 and 1024x768. Show them in your conversation, not in the repository.
- State what you did not check. A phone-sized browser is not a phone, and draw calls are not frames per second.
- Update the document your change makes wrong, in the same push.

The reports in `docs/progress/` and the plans (`plan.md`, `level-plan.md`, `fun-plan.md`) are the record of how the game was built. They are not tasks, and what they say about who may touch which file is over.

## Code taken from Pip's Pocket Forts
`https://github.com/taurgis/pips-pocket-forts` is MIT, by the same author. [docs/how-to.md](docs/how-to.md) lists what was taken from it. Do not copy its `src/main.js`, `src/ui/ui.js`, `src/styles.css` or `BoardScene.js`: they are too large and too specific.
