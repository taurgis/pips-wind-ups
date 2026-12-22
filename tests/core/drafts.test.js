/**
 * The 160 drafts of levels 41 to 200 use every new rule. They have to give the
 * answers written beside them, and behave like the prototype of
 * docs/reference/level-variety/ in every position that can be reached.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { compile, move, START } from '../../src/core/rules.js';
import { createSolver } from '../../src/core/solver.js';
import { compile as protoCompile, move as protoMove, START as protoStart } from '../../docs/reference/level-variety/rules.mjs';
import { randomFrom } from '../../tools/levels/find.mjs';
import { LEVELS } from '../../src/levels/index.js';
import { DRAFTS, draftLevels } from './reference.mjs';

const fields = ({ gone, stirred, lulled, beat }) => ({ gone, stirred, lulled, beat });

/** Calls `visit` once for every tap on every position of a level that can be reached. */
function everyPosition(compiled, visit) {
  const queue = [{ ...START }];
  const seen = new Set([Object.values(START).join()]);
  for (let at = 0; at < queue.length; at++) {
    for (let toy = 0; toy < compiled.n; toy++) {
      const next = visit(queue[at], toy);
      if (!next) continue;
      const key = Object.values(fields(next)).join();
      if (seen.has(key)) continue;
      seen.add(key);
      queue.push(fields(next));
    }
  }
}

test('every draft gives the answers written for it', () => {
  assert.equal(DRAFTS.length, 160);
  for (const { id, level, expect } of DRAFTS) {
    const compiled = compile(level);
    assert.deepEqual(compiled.problems, [], `draft ${id}`);
    const stats = createSolver(compiled).analyse();
    assert.ok(Math.abs(stats.randomWin - expect.win) <= 6e-4, `draft ${id}: wins ${stats.randomWin}`);
    assert.equal(stats.minTaps, expect.taps, `draft ${id}`);
    assert.equal(stats.longestChain, expect.chain, `draft ${id}`);
  }
});

test('every tap of every draft does what the prototype does', () => {
  let taps = 0;
  for (const { id, level } of DRAFTS) {
    const compiled = compile(level);
    const proto = protoCompile(level);
    assert.deepEqual(proto.problems, [], `draft ${id}`);
    everyPosition(compiled, (position, toy) => {
      const mine = move(compiled, position, toy);
      const told = move(compiled, position, toy, []);
      const theirs = protoMove(proto, { ...protoStart(), ...position }, toy);
      assert.deepEqual(told, mine, `draft ${id}, toy ${toy}`);
      assert.deepEqual(mine && { ...fields(mine), dozed: mine.dozed }, theirs && { ...fields(theirs), dozed: theirs.dozed },
        `draft ${id}, toy ${toy}, position ${JSON.stringify(position)}`);
      taps++;
      return mine;
    });
  }
  assert.ok(taps > 10_000, `${taps} taps compared`);
});

test('the order in which a chain plays out never matters', () => {
  const random = randomFrom(5);
  let chosen = 0; // times there was more than one toy to choose from
  const choose = (able) => {
    if (able.length > 1) chosen++;
    return able[Math.floor(random() * able.length)];
  };
  for (const level of [...LEVELS, ...draftLevels()]) {
    const compiled = compile(level);
    everyPosition(compiled, (position, toy) => {
      const usual = move(compiled, position, toy);
      for (let again = 0; usual && again < 3; again++) {
        assert.deepEqual(move(compiled, position, toy, undefined, choose), usual, `level ${level.id}, toy ${toy}`);
        assert.deepEqual(move(compiled, position, toy, [], choose), usual, `level ${level.id}, toy ${toy}`);
      }
      return usual;
    });
  }
  assert.ok(chosen > 1000, `${chosen} real choices`);
});
