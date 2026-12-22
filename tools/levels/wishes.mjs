/**
 * Which wishes a mat can carry (docs/fun-plan.md F3), and how often a player
 * reaches each who only guesses, or who only follows the rule of thumb "never
 * wake a sleeper that cannot leave". The prototype is
 * docs/reference/kids-fun/wishes.mjs.
 */
import { graphOf } from './graph.mjs';

/** A wish of fewer taps or toys than this asks for nothing. */
const LEAST = 3;

const guesses = (node) => node.moves;
const thumb = (node) => {
  const calm = node.moves.filter((move) => !move.dozed);
  return calm.length ? calm : node.moves;
};

/**
 * The chance to reach a wish. `step` folds what happened into a small state;
 * `done` judges a position, or returns null to play on.
 */
function chance(root, pick, start, step, done) {
  const known = new Map();
  const visit = (node, state) => {
    const verdict = done(node, state);
    if (verdict !== null) return verdict;
    const moves = pick(node);
    if (!moves.length) return 0;
    let byState = known.get(node);
    if (!byState) known.set(node, (byState = new Map()));
    let value = byState.get(state);
    if (value !== undefined) return value;
    value = moves.reduce((sum, move) => sum + visit(move.node, step(state, move)), 0) / moves.length;
    byState.set(state, value);
    return value;
  };
  return visit(root, start);
}

/** The fewest taps that bring toy `i` home with the mat still solvable, or 0. */
function fewestTaps(root, i) {
  let layer = new Set([root]);
  for (let taps = 1; layer.size; taps++) {
    const next = new Set();
    for (const node of layer) {
      for (const { node: after } of node.moves) {
        if (!after.ok) continue;
        if ((after.position.gone >> i) & 1) return taps;
        next.add(after);
      }
    }
    layer = next;
  }
  return 0;
}

/**
 * Every wish of a level without problems: the longest parade and, for each toy,
 * "first" with the fewest keys, when that is three or more.
 * @returns {{ wish: import('../../src/contracts.js').Wish, guess: number, rule: number }[]}
 */
export function wishesOf(level) {
  const { root, nodes } = graphOf(level);
  const reach = (start, step, done) => ({
    guess: chance(root, guesses, start, step, done),
    rule: chance(root, thumb, start, step, done),
  });
  const list = [];
  let longest = 0;
  for (const node of nodes) {
    if (!node.ok) continue;
    for (const { sent, node: after } of node.moves) if (after.ok) longest = Math.max(longest, sent);
  }
  if (longest >= LEAST) {
    list.push({
      wish: { parade: longest },
      ...reach(false, (seen, { sent }) => seen || sent >= longest, (node, seen) => (node.solved ? Number(seen) : null)),
    });
  }
  for (let toy = 0; toy < level.toys.length; toy++) {
    const keys = fewestTaps(root, toy);
    if (keys < LEAST) continue;
    list.push({
      wish: { toy, keys },
      ...reach(0, (taps) => taps + 1, (node, taps) => {
        if ((node.position.gone >> toy) & 1) return node.ok ? 1 : 0;
        return taps >= keys ? 0 : null;
      }),
    });
  }
  return list;
}

/** A wish in words, for `show` and `wishes`. */
export function describeWish(level, wish) {
  if (wish.parade !== undefined) return `parade: ${wish.parade} toys with one tap`;
  return `first: toy ${wish.toy} (${level.toys[wish.toy].kind}) home within ${wish.keys} taps`;
}
