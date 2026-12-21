// Level 1, found with a search over random layouts and checked for one real trap.
const UP = [0, -1], DOWN = [0, 1], LEFT = [-1, 0], RIGHT = [1, 0];
const toy = (kind, cells, dir, color, asleep = false) => ({ kind, cells, dir, color, asleep });

export const LEVEL = [
  toy('train', [[0, 6], [1, 6]], RIGHT, 0),
  toy('train', [[4, 0], [3, 0]], LEFT, 1),
  toy('train', [[3, 1], [2, 1]], LEFT, 2),
  toy('train', [[0, 2], [0, 3]], DOWN, 3),
  toy('robot', [[1, 4]], LEFT, 0),
  toy('robot', [[2, 2]], UP, 1),
  toy('robot', [[2, 6]], RIGHT, 2),
  toy('robot', [[4, 4]], LEFT, 3, true),
  toy('mouse', [[3, 3]], RIGHT, 0),
  toy('mouse', [[2, 5]], DOWN, 1, true),
  toy('mouse', [[1, 5]], DOWN, 2),
  toy('mouse', [[1, 3]], UP, 0, true),
  toy('robot', [[4, 2]], DOWN, 1, true),
];
