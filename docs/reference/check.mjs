// Checks the reference rules against every reference level. Run: node docs/reference/check.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { analyse, compile, play } from './rules.mjs';

const levels = JSON.parse(readFileSync(new URL('./reference-levels.json', import.meta.url), 'utf8'));
const bits = (mask, n) => [...Array(n).keys()].filter((i) => mask >> i & 1);

for (const level of levels) {
  const c = compile(level);
  assert.deepEqual(c.problems, [], level.name);
  const a = analyse(c);
  assert.equal(a.solvable, true, level.name);
  assert.equal(Number(a.randomWin.toFixed(4)), level.expect.randomWin, level.name);
  assert.equal(a.minTaps, level.expect.minTaps, level.name);

  const first = bits(c.all, c.n).map((tap) => ({ tap, move: play(c, 0, 0, tap) })).filter((x) => x.move);
  assert.deepEqual(first.map(({ tap, move }) => ({
    tap, drives: move.drives, dozed: bits(move.dozed, c.n), stirred: bits(move.stirred, c.n),
    solvable: a.isSolvable(move.gone, move.stirred),
  })), level.expect.firstTaps, level.name);

  let gone = 0, stirred = 0;
  for (const tap of level.expect.solution) ({ gone, stirred } = play(c, gone, stirred, tap));
  assert.equal(gone, c.all, `${level.name}: the listed solution clears the mat`);
  console.log(`${level.name}: ok, random play wins ${(a.randomWin * 100).toFixed(0)}%, ${a.states} states`);
}
