/**
 * How far does a child have to look ahead? A player who looks `depth` taps ahead
 * counts the trouble they can see coming (a sleeper that dozes off again, a toy
 * put to sleep, a mat where nothing can drive) and taps where they see least,
 * choosing freely between equals. docs/research/kids-fun.md section 4; the
 * prototype is docs/reference/kids-fun/planner.mjs.
 */
import { graphOf } from './graph.mjs';

const troubleOf = ({ dozed, lulled, node }) => (dozed ? 1 : 0) + (lulled ? 1 : 0) + (!node.solved && !node.moves.length ? 1 : 0);

/** The chance that a player who looks `depth` taps ahead clears the mat. 0 is random tapping. */
function winWith(root, depth) {
  if (!depth) return root.win;
  const costs = new Map();
  /** The least trouble the next `ahead` taps from `node` can have. */
  const cost = (node, ahead) => {
    if (!ahead || !node.moves.length) return 0;
    let known = costs.get(node);
    if (!known) costs.set(node, (known = []));
    return (known[ahead] ??= Math.min(...node.moves.map((move) => troubleOf(move) + cost(move.node, ahead - 1))));
  };
  const wins = new Map();
  const win = (node) => {
    if (node.solved) return 1;
    if (!node.moves.length) return 0;
    let value = wins.get(node);
    if (value !== undefined) return value;
    const seen = node.moves.map((move) => troubleOf(move) + cost(move.node, depth - 1));
    const least = Math.min(...seen);
    const taken = node.moves.filter((_, i) => seen[i] === least);
    value = taken.reduce((sum, move) => sum + win(move.node), 0) / taken.length;
    wins.set(node, value);
    return value;
  };
  return win(root);
}

const measured = new WeakMap();

/** @returns {number[]} the win chance looking 0, 1 and 2 taps ahead */
export function lookAhead(level) {
  let ahead = measured.get(level);
  if (!ahead) {
    const { root } = graphOf(level);
    measured.set(level, (ahead = [0, 1, 2].map((depth) => winWith(root, depth))));
  }
  return ahead;
}

const certain = (chance) => chance > 1 - 1e-9;

/**
 * The dots of a level: 1 when it cannot go wrong, 2 when looking one tap ahead
 * always wins, 3 when that is not enough.
 * @returns {1|2|3}
 */
export function dotsOf(level) {
  const [random, one] = lookAhead(level);
  if (certain(random)) return 1;
  return certain(one) ? 2 : 3;
}
