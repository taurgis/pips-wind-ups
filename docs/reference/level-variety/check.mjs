// node docs/reference/level-variety/check.mjs [level ...]
// Levels 1-40 give the same answers here as in src/core/, every draft gives its expected answer,
// and how alike the levels are. With numbers it also draws those levels.
import { readFileSync } from "node:fs";
import { compile } from "../../../src/core/rules.js";
import { createSolver } from "../../../src/core/solver.js";
import { LEVELS } from "../../../src/levels/index.js";
import { overlap, profile, shared, traits } from "./fingerprint.mjs";
import { draw } from "./search.mjs";

const drafts = JSON.parse(
  readFileSync(new URL("./drafts.json", import.meta.url)),
);
let wrong = 0;
for (const level of LEVELS.slice(0, 40)) {
  const mine = profile(level);
  const real = createSolver(compile(level)).analyse();
  if (
    Math.abs(mine.win - real.randomWin) > 1e-9 ||
    mine.taps !== real.minTaps ||
    mine.chain !== real.longestChain
  )
    wrong++;
}
for (const { id, level, expect } of drafts) {
  const mine = profile(level);
  if (
    Math.abs(mine.win - expect.win) > 6e-4 ||
    mine.taps !== expect.taps ||
    mine.chain !== expect.chain
  ) {
    wrong++;
    console.log(`draft ${id} differs`);
  }
}
console.log(`different answers: ${wrong}`);
const all = [
  ...LEVELS.slice(0, 40).map((level) => ({ id: level.id, level })),
  ...drafts,
].map((x) => ({ ...x, card: traits(x.level) }));
const twins = [];
all.forEach((a, i) =>
  all.slice(i + 1).forEach((b) => {
    const same = shared(a.card, b.card);
    const tiles = overlap(a.level, b.level).same;
    if (b.id > 40 && tiles > 0.55)
      twins.push(`${a.id}-${b.id} (${Math.round(tiles * 100)}% of the tiles)`);
    if (same === 10 || (b.id - a.id <= 8 && same > 7 && b.id > 40))
      twins.push(`${a.id}-${b.id} (${same})`);
  }),
);
console.log(
  `too alike by the rule of level-variety.md section 4: ${twins.join(", ") || "none"}`,
);
for (const id of process.argv.slice(2).map(Number)) {
  const found = all.find((x) => x.id === id);
  console.log(
    `\nlevel ${id} ${JSON.stringify(found.card)}\n${draw(found.level)}`,
  );
}
