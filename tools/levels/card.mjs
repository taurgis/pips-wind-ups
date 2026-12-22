/**
 * The level card of docs/research/level-variety.md section 4: ten things a child
 * can notice about a level, and the three rules that say when two levels are too
 * alike. Plus what the new toys of a level do, which the card's ten points and
 * the checker read from the same positions.
 */
import { DIRS, cellsOf, move } from '../../src/core/rules.js';
import { jumps, lulls, wakesAll } from '../../src/core/toys.js';
import { graphOf } from './graph.mjs';

/** Levels up to here were made before these rules; they may be alike among themselves. */
export const OLD_LEVELS = 40;
/** Two levels may share this much of their tiles, the same toy facing the same way. */
const MOST_TILES = 0.55;
/** Points that count as the same when they differ by at most one. */
const NEAR = new Set(['toys', 'sleepers', 'start', 'chain']);
const NAMES = {
  mat: 'mat', ideas: 'ideas', toys: 'toys', sleepers: 'sleepers', trains: 'trains', start: 'start',
  chain: 'chain', trap: 'first dead end', choices: 'wrong choices', cause: 'cause',
};

/** The ideas of a level, sleepers among them. */
export function ideasOf({ plates, jacks, holes, toys }) {
  const list = [];
  if (plates?.length) list.push('plates');
  if (jacks?.length) list.push('jack');
  if (holes?.length) list.push('shape');
  for (const kind of ['frog', 'clock', 'music']) if (toys.some((toy) => toy.kind === kind)) list.push(kind);
  if (toys.some((toy) => toy.pair !== undefined)) list.push('friends');
  if (toys.some((toy) => toy.sleep === 2)) list.push('deep');
  if (toys.some((toy) => toy.sleep)) list.push('sleep');
  return list.sort();
}

/** The toy that a tap sends off and the box that stands in the way of a woken one, from the telling of a move. */
const stepsOf = (compiled, position, toy) => {
  const steps = [];
  move(compiled, position, toy, steps);
  return steps;
};

/**
 * The dead ends a child can walk into: for each tap from a mat that can still be
 * emptied to one that cannot, what did it. `doze`: a woken sleeper dozed off.
 * `lull`: the music box put a toy to sleep. `beat`: the boxes changed. `music` and
 * `jack` say whether the music box or a box was behind any of them.
 */
function deadEnds({ compiled, nodes }, level) {
  const causes = new Set();
  let music = false;
  let jack = false;
  for (const node of nodes) {
    if (!node.ok) continue;
    for (const { toy, dozed, lulled, node: after } of node.moves) {
      if (after.ok) continue;
      let cause = 'other';
      if (dozed) {
        cause = 'doze';
        if (dozed & node.position.lulled) music = true;
        if (compiled.flip && stepsOf(compiled, node.position, toy).some((step) => step.kind === 'doze' && step.jack !== undefined)) jack = true;
      } else if (lulls(level.toys[toy].kind) && lulled) {
        cause = 'lull';
        music = true;
      } else if (compiled.flip) {
        cause = 'beat';
        jack = true;
      }
      causes.add(cause);
    }
  }
  return { causes: [...causes].sort(), music, jack };
}

/** Taps until the first possible dead end: the shortest way over mats that can still be emptied, plus one. */
function firstDeadEnd(root) {
  if (!root.ok) return Infinity;
  const depth = new Map([[root, 0]]);
  const queue = [root];
  for (let at = 0; at < queue.length; at++) {
    const node = queue[at];
    for (const { node: after } of node.moves) {
      if (!after.ok) return depth.get(node) + 1;
      if (!depth.has(after)) {
        depth.set(after, depth.get(node) + 1);
        queue.push(after);
      }
    }
  }
  return Infinity;
}

/** Moments with a wrong choice along careful play, on average. */
function wrongChoices(root) {
  const known = new Map();
  const count = (node) => {
    if (!node.ok || node.solved) return 0;
    let value = known.get(node);
    if (value !== undefined) return value;
    const good = node.moves.filter((move_) => move_.node.ok);
    value = (good.length < node.moves.length ? 1 : 0) + good.reduce((sum, { node: after }) => sum + count(after), 0) / good.length;
    known.set(node, value);
    return value;
  };
  return count(root);
}

const cards = new WeakMap();

/**
 * The card of a level without problems.
 * @returns {{ points: Object, longestChain: number, causes: string[], music: boolean, jack: boolean }}
 */
export function cardOf(level) {
  let card = cards.get(level);
  if (card) return card;
  const graph = graphOf(level);
  const longestChain = graph.nodes.reduce((most, node) => node.moves.reduce((m, { sent }) => Math.max(m, sent), most), 0);
  const ends = deadEnds(graph, level);
  const choices = wrongChoices(graph.root);
  const holes = level.holes ? JSON.stringify(level.holes.map((hole) => hole.join()).sort()) : '';
  card = {
    points: {
      mat: `${level.cols}x${level.rows}${holes}`,
      ideas: ideasOf(level).join('+'),
      toys: level.toys.length,
      sleepers: level.toys.filter((toy) => toy.sleep).length,
      trains: Math.min(2, level.toys.filter((toy) => toy.kind === 'train').length),
      start: graph.root.moves.length,
      chain: longestChain,
      trap: Math.min(firstDeadEnd(graph.root), 3),
      choices: [0.5, 1.5, 2.5].filter((edge) => choices >= edge).length,
      cause: ends.causes.join('+') || 'none',
    },
    longestChain,
    ...ends,
  };
  cards.set(level, card);
  return card;
}

/** The names of the points two cards share. */
export function shared(a, b) {
  return Object.keys(a)
    .filter((key) => (NEAR.has(key) ? Math.abs(a[key] - b[key]) <= 1 : a[key] === b[key]))
    .map((key) => NAMES[key]);
}

const nameOf = ([x, y]) => (x === 1 ? 'R' : x === -1 ? 'L' : y === 1 ? 'D' : 'U');

/** A level turned or mirrored, one of eight ways, as functions for a cell and a direction. */
function view(level, turn) {
  const mirror = turn & 1;
  const flip = turn & 2;
  const swap = turn & 4;
  return {
    cols: swap ? level.rows : level.cols,
    rows: swap ? level.cols : level.rows,
    place: ([c, r]) => {
      const x = mirror ? level.cols - 1 - c : c;
      const y = flip ? level.rows - 1 - r : r;
      return swap ? `${y},${x}` : `${x},${y}`;
    },
    face: (dir) => {
      const [dx, dy] = DIRS[dir];
      const x = mirror ? -dx : dx;
      const y = flip ? -dy : dy;
      return nameOf(swap ? [y, x] : [x, y]);
    },
  };
}

/** The share of tiles on which both levels have a toy facing the same way, the best of eight turns. */
export function tilesAlike(a, b) {
  const theirs = new Map(b.toys.flatMap((toy) => cellsOf(toy).map((cell) => [cell.join(), toy.dir])));
  let best = 0;
  for (let turn = 0; turn < 8; turn++) {
    const { cols, rows, place, face } = view(a, turn);
    if (Math.abs(cols - b.cols) > 1 || Math.abs(rows - b.rows) > 1) continue;
    let hits = 0;
    let cells = 0;
    for (const toy of a.toys) {
      const dir = face(toy.dir);
      for (const cell of cellsOf(toy)) {
        cells++;
        if (theirs.get(place(cell)) === dir) hits++;
      }
    }
    best = Math.max(best, hits / Math.max(cells, theirs.size));
  }
  return best;
}

/** What a kind does that a child can see in a layout. */
const power = (kind) => (jumps(kind) ? 'F' : wakesAll(kind) ? 'C' : lulls(kind) ? 'N' : '');

/**
 * The same layout seen in a mirror or turned around gives the same text. Colours
 * and looks do not count; what a kind does, the length of a toy, the boxes and
 * the missing tiles do.
 */
export function shapeOf(level) {
  const texts = [];
  for (let turn = 0; turn < 8; turn++) {
    const { cols, rows, place, face } = view(level, turn);
    const one = (toy) => `${cellsOf(toy).map(place).join('+')}${face(toy.dir)}${toy.sleep ?? ''}${power(toy.kind)}`;
    const toys = level.toys.map((toy) => one(toy) + (toy.pair === undefined ? '' : `&${one(level.toys[toy.pair])}`));
    const plates = (level.plates ?? []).map((plate) => `${place(plate.at)}${face(plate.dir)}`);
    const jacks = (level.jacks ?? []).map((jack) => `J${place(jack.at)}${jack.up ? 'u' : 'd'}`);
    const holes = (level.holes ?? []).map((hole) => `H${place(hole)}`);
    texts.push([`${cols}x${rows}`, toys, plates, jacks, holes].map((part) => [part].flat().sort().join(' ')).join('|'));
  }
  return texts.sort()[0];
}

/** Why two levels are too alike, or null. `level` is the later one, which gets the blame. */
export function tooAlike(level, other) {
  if (level.id <= OLD_LEVELS && other.id <= OLD_LEVELS) return null;
  const same = shared(cardOf(level).points, cardOf(other).points);
  const near = Math.abs(level.id - other.id) <= LEVELS_NEAR;
  const all = Object.keys(NAMES).length;
  if (same.length === all || (near && same.length >= MOST_SHARED_NEAR)) return `too like ${other.id}: same ${same.join(', ')}`;
  const tiles = tilesAlike(level, other);
  if (tiles > MOST_TILES) return `too like ${other.id}: ${Math.round(tiles * 100)}% of the tiles hold the same toy direction`;
  return null;
}
/** Levels this many places apart are near each other, and near levels may share fewer points. */
const LEVELS_NEAR = 8;
const MOST_SHARED_NEAR = 8;
