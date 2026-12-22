/**
 * Every position a level can reach and the taps between them, played with the
 * game's own rules. The level card, looking ahead and the wishes all read it.
 * Two friends are one tap, because either one does the same.
 */
import { START, compile, move } from '../../src/core/rules.js';

/**
 * @typedef {{ position: Object, solved: boolean, ok: boolean, win: number, moves: Move[] }} Node
 *   `ok`: the mat can still be emptied from here. `win`: chance that random tapping does.
 * @typedef {{ toy: number, dozed: number, lulled: number, sent: number, node: Node }} Move
 *   `dozed` and `lulled`: who woke and could not leave, and who was put to sleep by
 *   this tap. `sent`: how many toys it sent into the chest.
 */

export const countBits = (mask) => {
  let count = 0;
  for (let rest = mask; rest; rest &= rest - 1) count++;
  return count;
};

const keyOf = ({ gone, stirred, lulled, beat }) => gone + stirred * 2 ** 16 + lulled * 2 ** 32 + beat * 2 ** 48;

const graphs = new WeakMap();

/**
 * The graph of a level without problems. It is made once per level object, so
 * the toys of a level that was looked at may not be changed afterwards.
 * @returns {{ compiled: Object, root: Node, nodes: Node[] }}
 */
export function graphOf(level) {
  let graph = graphs.get(level);
  if (graph) return graph;
  const compiled = compile(level);
  if (compiled.problems.length) throw new Error(`Level ${level.id}: ${compiled.problems.join(', ')}`);
  const choices = [];
  for (let i = 0; i < compiled.n; i++) if (compiled.pair[i] < 0 || compiled.pair[i] > i) choices.push(i);

  const known = new Map();
  const nodes = [];
  const visit = (position) => {
    const key = keyOf(position);
    let node = known.get(key);
    if (node) return node;
    const solved = position.gone === compiled.all;
    node = { position, solved, ok: solved, win: solved ? 1 : 0, moves: [] };
    known.set(key, node);
    nodes.push(node);
    if (solved) return node;
    for (const toy of choices) {
      const next = move(compiled, position, toy);
      if (!next) continue;
      const { dozed, ...reached } = next;
      const child = visit(reached);
      node.moves.push({
        toy, dozed, lulled: reached.lulled & ~position.lulled,
        sent: countBits(reached.gone & ~position.gone), node: child,
      });
      node.win += child.win;
      if (child.ok) node.ok = true;
    }
    if (node.moves.length) node.win /= node.moves.length;
    return node;
  };
  graph = { compiled, root: visit({ ...START }), nodes };
  graphs.set(level, graph);
  return graph;
}
