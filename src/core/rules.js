/**
 * @file The rules of docs/design.md section 3, and for the four later toys and
 * shaped mats those of docs/research/level-variety.md section 5. No DOM and no
 * chance: the same tap on the same position always gives the same Outcome.
 *
 * A position is three masks (bit i = toy i): `gone` (in the chest), `stirred`
 * (deep sleepers that lost their first nightcap) and `lulled` (put to sleep by
 * the music box), and `beat`: 1 when every box is the other way from the start.
 *
 * In every path of an Outcome the `dir` of a cell is the way the toy leaves that
 * cell, so a cell with a plate carries the plate's arrow. The last cell of a
 * `Driver.path` carries `exit`.
 */

import { cellsOf, compile, DIRS, MAX_COLS, MAX_ROWS, SIDES } from './compile.js';

export { cellsOf, compile, DIRS, MAX_COLS, MAX_ROWS };

/** @typedef {import('../contracts.js').Position} Position */

/** Every level starts here. */
export const START = Object.freeze({ gone: 0, stirred: 0, lulled: 0, beat: 0 });

/** True when no toy stands on the road of toy `i` and no box that is up closes it. */
const isClear = (compiled, gone, beat, i) => !(compiled.blocks[i] & ~gone) && !(compiled.boxes[i] & compiled.up[beat]);

/** True when a tap on toy `i` makes it drive: it is awake, still there, and it and its friend have a clear road. */
export function canDrive(compiled, gone, i, lulled = 0, beat = 0) {
  if (((gone | compiled.sleepers | lulled) >> i) & 1) return false;
  const friend = compiled.pair[i];
  return isClear(compiled, gone, beat, i) && (friend < 0 || isClear(compiled, gone, beat, friend));
}

/**
 * The free part of the road of toy `i` and what is in the way: the toy `by`, or
 * with `by` -1 the box `jack`. With `by` -1 and no `jack` the road is clear.
 */
export function road(compiled, gone, i, beat = 0) {
  const path = [];
  for (const step of compiled.lanes[i]) {
    const cell = step.cell[0] + step.cell[1] * compiled.cols;
    const other = compiled.standing.get(cell);
    if (other !== undefined && !((gone >> other) & 1)) return { by: other, path };
    const jack = compiled.jackAt.get(cell);
    if (jack !== undefined && (compiled.up[beat] >> jack) & 1) return { by: -1, jack, path };
    path.push({ ...step });
  }
  return { by: -1, path };
}

/**
 * Tap toy `i` and play the whole chain. Returns the new position, with `dozed`
 * (who woke and could not leave), or null when the tap changes nothing.
 * With `steps` (an array) it also tells what happened; the solver leaves that
 * out, because it only needs the position.
 * `choose` picks which of the woken toys that can leave goes next; the order
 * never changes the result, which a test checks.
 * @param {ReturnType<typeof compile>} compiled
 * @param {Position} position
 * @param {number} i
 * @param {import('../contracts.js').Step[]} [steps]
 * @param {(able: number[]) => number} [choose]
 */
export function move(compiled, position, i, steps, choose) {
  let { gone, stirred, lulled = 0 } = position;
  const { beat = 0 } = position;
  if (!canDrive(compiled, gone, i, lulled, beat)) return null;
  const { pair, deep, sleepers, n, events, lulls, flip } = compiled;
  // Most taps pass no sleeper; the solver asks for thousands of those.
  if (!steps && !events[i].length && !lulls[i].length) {
    return { gone: gone | (1 << i) | (pair[i] < 0 ? 0 : 1 << pair[i]), stirred, lulled, beat: beat ^ flip, dozed: 0 };
  }
  let awake = 0;
  const woken = []; // in the order they woke, so a chain looks like one

  /** Send one toy off, or two friends together. */
  const drive = (first, second = -1) => {
    const leaving = (1 << first) | (second < 0 ? 0 : 1 << second);
    gone |= leaving;
    lulled &= ~leaving;
    const drivers = steps && [first, second].filter((j) => j >= 0).map((j) => ({
      toy: j, path: compiled.lanes[j].map((cell) => ({ ...cell })), exit: compiled.exits[j], wakes: [],
    }));
    const tell = (by, toy, at, effect) => drivers?.find((driver) => driver.toy === by).wakes.push({ toy, at, effect });

    for (const pass of (second >= 0 ? events[first] : compiled.passes[first])) {
      const bit = 1 << pass.toy;
      if ((gone | awake) & bit || !((sleepers | lulled) & bit)) continue;
      const capped = deep & ~stirred & bit;
      if (capped) stirred |= bit;
      else {
        awake |= bit;
        woken.push(pass.toy);
      }
      tell(pass.by, pass.toy, pass.at, capped ? 'cap' : 'awake');
    }
    // Only a music box has these, and it is never a friend.
    for (const { toy, at } of lulls[first]) {
      const bit = 1 << toy;
      if ((gone | lulled) & bit) continue;
      lulled |= bit;
      tell(first, toy, at, 'lull');
    }
    steps?.push({ kind: 'drive', drivers });
  };

  const ready = (j) => (awake >> j) & 1 && !((gone >> j) & 1) && isClear(compiled, gone, beat, j);

  drive(i, pair[i]);
  for (;;) {
    let next;
    if (choose) {
      const able = woken.filter(ready);
      next = able.length ? choose(able) : undefined;
    } else if (steps) next = woken.find(ready);
    else for (let j = 0; j < n && next === undefined; j++) if (ready(j)) next = j;
    if (next === undefined) break;
    drive(next);
  }

  const dozed = awake & ~gone;
  if (steps) {
    for (const j of woken) {
      if (!((dozed >> j) & 1)) continue;
      steps.push({ kind: 'doze', toy: j, ...road(compiled, gone, j, beat) });
    }
  }
  // The boxes change once, when the whole chain has ended.
  return { gone, stirred: stirred & ~gone, lulled, beat: beat ^ flip, dozed };
}

/** The tiles that share an edge with a toy: where another toy must pass to wake it. */
function tilesAround(compiled, i) {
  const own = cellsOf(compiled.level.toys[i]);
  const taken = new Set(own.map((cell) => cell.join()));
  const tiles = [];
  for (const [c, r] of own) {
    for (const [dx, dy] of SIDES) {
      const x = c + dx;
      const y = r + dy;
      if (!compiled.inside(x, y) || taken.has(`${x},${y}`)) continue;
      taken.add(`${x},${y}`);
      tiles.push([x, y]);
    }
  }
  return tiles;
}

/**
 * What one tap does, as data. `stuck` is always false here: only the solver knows
 * it, and the session fills it in.
 * When only the friend of a tapped toy is blocked, `blocked.toy` is the friend,
 * because that is the toy that bumps.
 * @param {Position} position
 * @returns {import('../contracts.js').Outcome}
 */
export function play(compiled, position, i) {
  const { gone, stirred, lulled = 0, beat = 0 } = position;
  if (!compiled.level.toys[i] || (gone >> i) & 1) return { type: 'ignored' };
  if (((compiled.sleepers | lulled) >> i) & 1) return { type: 'asleep', toy: i, tiles: tilesAround(compiled, i) };

  const steps = [];
  const after = move(compiled, position, i, steps);
  if (!after) {
    const toy = isClear(compiled, gone, beat, i) ? compiled.pair[i] : i;
    return { type: 'blocked', toy, ...road(compiled, gone, toy, beat) };
  }
  const { dozed: _, ...reached } = after;
  return {
    type: 'drive',
    steps,
    before: { gone, stirred, lulled, beat },
    after: /** @type {Position} */ (reached), // `beat ^ flip` stays 0 or 1
    solved: after.gone === compiled.all,
    stuck: false,
    ...(compiled.flip ? { beat: true } : {}),
  };
}
