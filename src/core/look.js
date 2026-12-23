/**
 * @file What a finger on a toy shows (docs/fun-plan.md, F2a): facts about one
 * tap, never whether it is a good one. It follows the tap as far as the first
 * drive: who leaves, what that drive does to other toys, and the road of each
 * sleeper it wakes. What those sleepers do to others in turn is not looked at.
 */

import { play, road } from './rules.js';
import { wakesAll } from './toys.js';

/** @typedef {import('../contracts.js').Position} Position */
/** @typedef {import('../contracts.js').Look} Look */
/** @typedef {import('../contracts.js').LookRoad} LookRoad */

/** The road of toy `toy` when the toys in `gone` have left the mat. @returns {LookRoad} */
export function lookRoad(compiled, gone, beat, toy, sleeper = false) {
  const found = road(compiled, gone, toy, beat);
  const taken = found.by >= 0 || found.jack !== undefined;
  return {
    toy,
    ...found,
    ...(taken ? { stop: compiled.lanes[toy][found.path.length].cell } : { exit: compiled.exits[toy] }),
    ...(sleeper ? { sleeper: true } : {}),
  };
}

/**
 * @param {Position} position
 * @returns {Look | null} null for a toy that is in the chest
 */
export function look(compiled, position, i) {
  const outcome = play(compiled, position, i);
  if (outcome.type === 'ignored') return null;
  const { gone, stirred = 0, beat = 0 } = position;

  if (outcome.type === 'asleep') {
    const capped = (compiled.deep & ~stirred) >> i & 1;
    return { roads: [], marks: [{ toy: i, effect: capped ? 'cap' : 'awake' }], tiles: outcome.tiles };
  }

  const own = [i, compiled.pair[i]].filter((toy) => toy >= 0);
  const roads = own.map((toy) => lookRoad(compiled, gone, beat, toy));
  if (outcome.type === 'blocked') return { roads, marks: [], tiles: [] };

  // Friends can both pass the same sleeper: what it ends up as counts.
  const effects = new Map();
  for (const { wakes } of outcome.steps[0].drivers) {
    for (const { toy, effect } of wakes) {
      if (effects.get(toy) !== 'awake') effects.set(toy, effect);
    }
  }
  const marks = [...effects].map(([toy, effect]) => ({ toy, effect }));

  // An alarm clock wakes the whole mat: all those roads at once would be a tangle.
  if (!own.some((toy) => wakesAll(compiled.level.toys[toy].kind))) {
    const left = own.reduce((mask, toy) => mask | (1 << toy), gone);
    for (const { toy, effect } of marks) {
      if (effect === 'awake') roads.push(lookRoad(compiled, left, beat, toy, true));
    }
  }
  return { roads, marks, tiles: [] };
}
