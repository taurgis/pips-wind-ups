# Reference material

| File | Use |
| --- | --- |
| `rules.mjs` | Tested reference for the rules in `design.md` section 3. Package A1 ports it |
| `reference-levels.json` | Drafts for levels 1-10 and one example for each later room, with expected answers |
| `check.mjs` | `node docs/reference/check.mjs` tests the two above against each other |
| `example-level/` | The playable example that sold the theme. Take the toys (`js/toys.js`), Pip (`js/pip.js`) and the feel of the motion (`js/game.js`) |
| `level-variety/` | Prototype of the new toys, a level finder and 160 draft levels (41-200) for [level-plan.md](../level-plan.md). `node docs/reference/level-variety/check.mjs 63` checks them all and draws level 63 |
| `kids-fun/` | How far a child gets with a simple rule, how many taps ahead a level asks, wishes on the same mat, mats a child makes, and which moments are a real achievement. For [kids-fun.md](../research/kids-fun.md) |

The example level is a sketch, not a base to build on:

- It loads Three.js and fonts from a CDN. The game may not.
- It is three times over the drawing budget.
- In `js/logic.js` a toy does not wake a sleeper that lies straight behind it. In the game it does: every tile that shares an edge counts.
- To run it: `npx serve docs/reference/example-level`.
