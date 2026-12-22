# Fix P4: a shorter wait for a deploy

Status: done

Finding 6 of `docs/audit/performance.md`, commit `3c8abc4`.

## What changed

- **The browser test runs in four parts side by side.** Each plays a run of levels upright and on its side (`tests/e2e/parts.mjs` cuts them by the number of toys) and takes its turn of the other tests. A part that does not start at level 1 begins from the save the levels before it would have left.
- **The deploy waits for all four parts.**
- **Only the newest version stays live.** Before, a slower, older run could finish after a newer one and publish over it, or cancel its publish. Publishes now run one at a time and none is dropped (`queue: max`). A run that arrives after a newer commit is live publishes nothing. GitHub still lists such a run as a deployment.
- **A push that changes only `docs/*.md`, `docs/audit/`, `docs/progress/` or `docs/screenshots/` starts no run.** `docs/reference/` does, because tests read it.
- **All levels in one unbroken go** is still possible: Actions, "Checks and deploy", "Run workflow", tick the box. Locally `npm run e2e` does that too.

## Done when

| Line | How it was checked |
| --- | --- |
| All 40 levels are still played upright | The logs of run 51001472214: levels 1-13, 14-22, 23-31 and 32-40. `tests/e2e/parts.test.js` holds that the parts together are every level once, for any number of parts |
| The deploy waits for every part | Same run: the deploy started after the last part ended |
| The run is under 6 minutes | 5 min 24 s from start to published. The parts took 3 min 50 s to 4 min 49 s. The four successful runs before took 14 to 17 minutes |

`npm run verify` is green. All four parts also passed locally, one after another.

The step that skips an older publish was run by hand against the repository: it publishes for the newest commit and skips for an old one. Two runs that finish in the wrong order have not been seen on GitHub.

## 200 levels

More parts: add numbers to the `part` list in `deploy.yml`, nothing else.

| What runs in the browser | Test time | Wall time |
| --- | --- | --- |
| 40 levels, today | about 14 min | 5 min 24 s in 4 parts |
| all 200 on every push | about 56 min | about 6 min needs some 13 parts (inferred) |
| 75 levels on every push, as `docs/level-plan.md` section 4 has it | about 23 min | about 5 min in 5 parts (inferred) |

**Advice: follow the level plan.** 75 levels in five parts on every push, all 200 in ten parts by hand before a new page goes live. Every level is still solved on every push in Node. GitHub Free runs 20 jobs at once: with 13 parts, a second push within a few minutes already waits for the first.

For L9, which owns these files by then:
- A selection has gaps. The level run assumes its levels follow each other, so each level after a gap needs its own seeded start.
- "All 200 in ten parts by hand" is the second list in the `part` line. Today it is `[1]`, one unbroken go. Unbroken, 200 levels need about an hour (the limit is 120 minutes).
- `SIDEWAYS_ALSO` in `play.e2e.mjs` names level numbers.

## For Pocket Forts

Nothing now. Its workflow runs one whole run at a time, so an older version cannot overtake a newer one, and it has no browser test. If it gets one, `tests/e2e/parts.mjs` shows how to cut it.
