/** A mat a child made: what of it is taken, and how its toys turn. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cleanMat, MAT_COLOURS, MAT_TURNS, MOST_MAT_TOYS, turned, turnsOf, withToy,
} from '../../src/core/mats.js';
import { cellsOf, compile, DIRS } from '../../src/core/rules.js';
import { TOY_COLOURS } from '../../src/render/toys/palette.js';

const robot = (at, dir = 'U', more = {}) => ({ kind: 'robot', at, dir, ...more });
const train = (at, dir) => ({ kind: 'train', at, dir });
const mat = (toys, cols = 4, rows = 5) => ({ cols, rows, toys });
/** The tiles a toy covers, as one word. */
const tiles = (toy) => cellsOf(toy).map((cell) => cell.join()).sort().join(' ');

test('a mat keeps what is known of it, and nothing else', () => {
  const made = cleanMat({
    cols: 5, rows: 6, name: 'mine', teach: 'x', plates: [{ at: [0, 0], dir: 'U' }],
    toys: [
      { kind: 'robot', at: [0, 0], dir: 'R', color: 2, pair: 1, extra: true },
      { kind: 'train', at: [1, 1], dir: 'D', color: 99, sleep: 1 },
    ],
  });
  assert.deepEqual(made, {
    cols: 5, rows: 6,
    toys: [{ kind: 'robot', at: [0, 0], dir: 'R', color: 2 }, { kind: 'train', at: [1, 1], dir: 'D', sleep: 1 }],
  });
});

test('a mat that cannot be solved is a mat', () => {
  assert.ok(cleanMat(mat([robot([0, 0], 'R'), robot([1, 0], 'L')])));
});

test('what a child cannot make is refused', () => {
  const one = robot([0, 0]);
  const row = (count, sleep) => Array.from({ length: count }, (_, i) => robot([i % 4, Math.floor(i / 4)], 'U', sleep ? { sleep: 1 } : {}));
  assert.ok(cleanMat(mat(row(MOST_MAT_TOYS))));
  assert.ok(cleanMat(mat(row(3, true))));
  for (const [what, value] of Object.entries({
    nothing: null,
    text: 'mat',
    list: [one],
    'no toy': mat([]),
    'toys not a list': mat({ length: 1, 0: one }),
    'eleven toys': mat(row(MOST_MAT_TOYS + 1)),
    'four sleepers': mat(row(4, true)),
    'another size': mat([one], 5, 7),
    'sizes crossed': mat([one], 4, 6),
    'size as text': mat([one], '4', 5),
    frog: mat([{ ...one, kind: 'frog' }]),
    'no kind': mat([{ ...one, kind: 'toString' }]),
    'no way': mat([{ ...one, dir: 'constructor' }]),
    'off the mat': mat([robot([4, 0])]),
    'train off the mat': mat([train([3, 0], 'R')]),
    'on top of another': mat([one, robot([0, 0], 'D')]),
    'half a tile': mat([robot([0.5, 0])]),
    'no place': mat([{ kind: 'robot', dir: 'U' }]),
    'deep sleeper': mat([{ ...one, sleep: 2 }]),
    'sleep as a word': mat([{ ...one, sleep: 'yes' }]),
    'not a toy': mat([one, null]),
  })) assert.equal(cleanMat(value), null, what);
});

test('an enormous list of toys is not walked through', () => {
  const toys = new Array(5_000_000);
  assert.equal(cleanMat(mat(toys)), null);
});

test('there is a colour for every number a mat may hold', () => {
  assert.equal(MAT_COLOURS, TOY_COLOURS.length);
});

test('a toy of one tile turns a quarter to the right each time, on its tile', () => {
  let toy = robot([2, 2], 'U', { color: 3, sleep: 1 });
  for (const dir of ['R', 'D', 'L', 'U']) {
    toy = turned(mat([toy]), 0);
    assert.deepEqual(toy, robot([2, 2], dir, { color: 3, sleep: 1 }));
  }
});

test('a train with room turns round its top left tile and is back after four', () => {
  const start = train([1, 1], 'R');
  let toy = start;
  const seen = [];
  for (let i = 0; i < 4; i++) {
    toy = turned(mat([toy]), 0);
    seen.push(`${toy.dir} ${tiles(toy)}`);
  }
  assert.deepEqual(seen, ['D 1,1 1,2', 'L 1,1 2,1', 'U 1,1 1,2', 'R 1,1 2,1']);
  assert.deepEqual(toy, start);
});

test('a train against the edge moves a tile back, and one shut in turns round', () => {
  assert.equal(tiles(turned(mat([train([0, 4], 'R')]), 0)), '0,3 0,4', 'on the bottom row it stands up');
  // Robots on both sides of a lying train: only the other way on the same tiles is left.
  const shut = mat([train([0, 1], 'R'), robot([0, 0]), robot([1, 0]), robot([0, 2]), robot([1, 2])]);
  const toy = turned(shut, 0);
  assert.equal(toy.dir, 'L');
  assert.equal(tiles(toy), '0,1 1,1');
  assert.deepEqual(turned(withToy(shut, 0, toy), 0), shut.toys[0], 'and back again');
});

test('every way a toy can be turned to stands on the mat', () => {
  const full = mat([train([0, 0], 'R'), train([3, 3], 'D'), robot([2, 0]), robot([1, 2], 'L'), train([0, 4], 'R')]);
  full.toys.forEach((toy, i) => {
    const ways = turnsOf(full, i);
    assert.ok(ways.length >= 1, `toy ${i}`);
    for (const way of ways) {
      assert.deepEqual(compile(withToy(full, i, way)).problems, []);
      assert.ok(MAT_TURNS.includes(way.dir) && DIRS[way.dir]);
    }
  });
});
