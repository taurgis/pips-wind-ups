# Working on Pip's Wind-Ups

The game is built: 200 levels, 16 languages, online. Read this, then [docs/how-to.md](docs/how-to.md) for the files and tests of a change, [docs/design.md](docs/design.md) for how the game behaves and [docs/architecture.md](docs/architecture.md) for how the code is split. You do not need any other conversation.

## Set up and commands
Node 22. Plain JavaScript with JSDoc types, built with Vite, for Safari/iOS 15.

| Command | What it does |
| --- | --- |
| `npm ci` | install; this also turns on the pre-commit hook (`npm run quick`) |
| `npm run dev` | the game on this machine |
| `npm run quick` | lint, types, dead code and the tests of what changed |
| `npm run verify` | all checks and the production build |
| `npm test` | the unit tests alone |
| `node --import pips-engine/testing/register.mjs --test tests/<folder>/<file>.test.js` | one test file |
| `npm run levels check` | every level is accepted (part of `verify`) |
| `npm run e2e` | the game in a real browser (`npx playwright install chromium` once) |
| `npm run screens` | the screens on a phone and a tablet |

## The engine
Much of the code comes from [pips-engine](https://github.com/taurgis/pips-engine), which the Pip games share; `package.json` pins the commit. The skill `using-pips-engine` (in `.agents/skills/`, and in `.claude/skills/` for Claude Code) says what comes from it and where a change belongs: read it before you touch anything that imports from `pips-engine`. Never edit `node_modules/`.

The skill is installed from the engine with [forward-nexus](https://www.npmjs.com/package/forward-nexus): do not edit it here. `npx forward-nexus@3 update -y` takes the newest text.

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
7. Every text on screen is a message key. No loose strings. Every page says `translate="no"` and has `<meta name="google" content="notranslate">`: the game has its own languages, and a browser that translates it garbles them.

## Working on the code
- One thread, one topic. Say which files you will touch, and keep to them when others work at the same time.
- Keep files under 400 lines. Split by responsibility before you pass that.
- Each feature keeps its own CSS file and its own messages file. There is no shared stylesheet to append to.
- Every change to the game goes to `main` through a pull request. Nothing is pushed to `main` directly, and `main` is what is live: a merge that changes more than documents publishes the game.

## Changing the game
1. `git fetch origin main`, then start a branch from `origin/main`.
2. Name the files in `git add`; do not use `git add -A`.
3. `npm run verify`, after merging or rebasing on the newest `origin/main`.
4. Push the branch and open a pull request to `main`.
5. The checks on GitHub run on the pull request (one that changes only documents starts none). Merge only when they are green.
6. After the merge, look at the checks and the publish step on `main`. If something is red or broken, fix it or revert it with a new pull request before anything else.

- Keep pull requests small, each leaving the game working.
- Never force-push `main`, and never rewrite a commit that is on it.
- `develop` is where the game was built. Nothing is published from it any more.

## Before you call a change done
- The pre-commit hook runs `npm run quick`: lint, types, dead code and the tests that belong to what changed (the folder of the same name in `tests/`, and every test that imports a changed file). A long test file runs only a part there, unless what it measures changed; a new one goes into the list in `tools/quick.mjs`, with `casesOf` of `pips-engine/testing/part.mjs`. `npm run verify` and GitHub run everything.
- `npm run verify` is green. Never skip, weaken or delete a test to get there.
- If you changed a screen, the board or `app/`, `npm run e2e` is green too. It also runs on GitHub, on the pull request and again on `main`, where it holds back the deploy.
- For anything visible, take screenshots at 375x667 and 1024x768. Show them in your conversation, not in the repository.
- State what you did not check. A phone-sized browser is not a phone, and draw calls are not frames per second.
- Update the document your change makes wrong, in the same pull request.

The reports in `docs/progress/` and the plans (`plan.md`, `level-plan.md`, `fun-plan.md`) are the record of how the game was built. They are not tasks, and what they say about who may touch which file is over.

## Code from Pip's Pocket Forts
This game began with code of `https://github.com/taurgis/pips-pocket-forts`, MIT, by the same author. [docs/how-to.md](docs/how-to.md) says what is still shared with it. What the games share now lives in pips-engine (see "The engine" above): a change to it is made there, and it is not copied from another game.
