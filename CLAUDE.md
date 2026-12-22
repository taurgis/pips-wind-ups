# Working on Pip's Wind-Ups

Read this, then your package in `docs/plan.md` (packages L1 to L9: `docs/level-plan.md`, F2 to F6, R1 and DS4: `docs/fun-plan.md`), then the sections it links to. You do not need any other conversation.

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

## How we work in parallel
- Edit only the files your package owns (table in `docs/architecture.md` section 3). If you need a change elsewhere, describe it in your report instead of making it.
- `src/main.js`, `index.html`, `package.json` and the contracts in `src/contracts.js` have one owner at a time. Do not touch them unless your package says so.
- Each feature keeps its own CSS file and its own messages file. There is no shared stylesheet to append to.
- Keep files under 400 lines. Split by responsibility before you pass that.
- There are no pull requests. Everyone pushes finished, green work straight to `develop`. Leave `main` alone; only the owner decides when it moves.

## Pushing to `develop`
Several packages push to this branch at the same time. Work in your own clone and follow these steps for every push:
1. Commit only files your package owns. Name them in `git add`; do not use `git add -A`.
2. `git fetch origin develop && git rebase origin/develop`
3. `npm run verify`. It must be green after the rebase, not only before it.
4. `git push origin HEAD:develop`. If it is rejected, someone was first: go back to step 2.

- Push in small steps that each leave the game working. Half-finished work stays in your clone.
- Never force-push, and never rewrite a commit that is on `develop`.
- A conflict in a file you do not own means one of you edited the wrong file. Keep the version on `develop` and move your change to your report.
- Start commit messages with the package: `A1: add solver`.
- Look at the checks on GitHub after your push (a push that changes only documents starts none). If your commit turned `develop` red, fix it or `git revert` it before anything else. If someone else's did, do not repair their files; say so in your report and keep working locally.

## Your report: `docs/progress/XX.md`
Each package has its own report file, so nobody edits the same one. Write it in your last push. It holds, in this order: `Status: done` or what is missing, how you checked each "Done when" line, what you did not check, and changes you need in files of others. A package that waits for yours looks for `Status: done` on `develop`.

## Before you call a package done
- `npm run verify` is green. Never skip, weaken or delete a test to get there.
- If you changed a screen, the board or `app/`, `npm run e2e` is green too. It runs on GitHub and holds back the deploy.
- Work through your package's "Done when" list and say in your report how you checked each line.
- For anything visible, take screenshots at 375x667 and 1024x768. Show them in your conversation, not in the repository.
- State what you did not check. A phone-sized browser is not a phone, and draw calls are not frames per second.
- Update the document your change makes wrong, in the same push. Change only the lines that are wrong, because others edit the same documents.

## Code taken from Pip's Pocket Forts
`https://github.com/taurgis/pips-pocket-forts` is MIT, by the same author. Copy the files your package names, then remove what this game does not use. Do not copy its `src/main.js`, `src/ui/ui.js`, `src/styles.css` or `BoardScene.js`: they are too large and too specific.
