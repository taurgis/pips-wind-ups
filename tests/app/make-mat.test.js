/** What one tap on a tile does to a mat that is being made (docs/fun-plan.md, F6b). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanMat, MAT_KINDS, MOST_MAT_SLEEPERS, MOST_MAT_TOYS } from '../../src/core/mats.js';
import { cellsOf } from '../../src/core/rules.js';
import { emptyMat, resized, tapMat, toyAt } from '../../src/app/make-mat.js';
import { cellFor, watchTaps } from '../../src/app/make-touch.js';

/** The mat after these taps, each `[tool, col, row]`; every one must change it. */
function after(taps, from = emptyMat()) {
  return taps.reduce((mat, [tool, col, row]) => {
    const change = tapMat(mat, tool, [col, row]);
    assert.ok(change?.mat, `${tool} on ${col},${row}`);
    return change.mat;
  }, from);
}

const beside = (a, b) => cellsOf(a).some(([c, r]) => cellsOf(b).some(([x, y]) => Math.abs(c - x) + Math.abs(r - y) === 1));

test('a toy of the tray goes on an empty tile, and a tap on it turns it a quarter', () => {
  const change = tapMat(emptyMat(), 'robot', [1, 2]);
  assert.equal(change.did, 'place');
  assert.deepEqual(change.mat.toys[change.toy], { kind: 'robot', at: [1, 2], dir: 'R', color: 0 });
  const ways = [];
  let mat = change.mat;
  for (let i = 0; i < 4; i += 1) {
    const turn = tapMat(mat, 'mouse', [1, 2]);
    assert.equal(turn.did, 'turn', 'whichever toy is in the hand');
    mat = turn.mat;
    ways.push(mat.toys[0].dir);
  }
  assert.deepEqual(ways, ['D', 'L', 'U', 'R']);
  assert.equal(mat.toys[0].kind, 'robot');
});

test('a train lies over two tiles: to the right of the tap, to its left at the edge, or downward', () => {
  assert.deepEqual(tapMat(emptyMat(), 'train', [0, 0]).mat.toys[0].at, [0, 0]);
  const edge = tapMat(emptyMat(), 'train', [3, 0]).mat.toys[0];
  assert.ok(cellsOf(edge).some(([c, r]) => c === 3 && r === 0), 'it covers the tile that was tapped');
  assert.ok(cellsOf(edge).every(([c]) => c < 4), 'and stays on the mat');
  const narrow = after([['robot', 0, 0], ['robot', 2, 0]]);
  const down = tapMat(narrow, 'train', [1, 0]).mat.toys[2];
  assert.equal(down.dir, 'D');
  const full = after([['robot', 0, 0], ['robot', 2, 0], ['robot', 1, 1]]);
  assert.deepEqual(tapMat(full, 'train', [1, 0]), { refused: 'room' });
});

test('the nightcap puts a toy to sleep and wakes it, three at most', () => {
  const taps = [0, 1, 2, 3].map((col) => ['robot', col, 0]);
  let mat = after(taps);
  for (let col = 0; col < MOST_MAT_SLEEPERS; col += 1) mat = after([['cap', col, 0]], mat);
  assert.deepEqual(tapMat(mat, 'cap', [3, 0]), { refused: 'caps' });
  const wake = tapMat(mat, 'cap', [0, 0]);
  assert.equal(wake.did, 'wake');
  assert.equal(wake.mat.toys[0].sleep, undefined);
  assert.equal(tapMat(wake.mat, 'cap', [3, 0]).did, 'sleep');
});

test('the bin takes a toy away; on an empty tile the nightcap and the bin mean nothing', () => {
  const mat = after([['train', 0, 0], ['robot', 2, 2]]);
  const gone = tapMat(mat, 'bin', [1, 0]);
  assert.equal(gone.did, 'remove');
  assert.deepEqual(gone.mat.toys.map((toy) => toy.kind), ['robot']);
  assert.equal(tapMat(mat, 'bin', [3, 3]), null);
  assert.equal(tapMat(mat, 'cap', [3, 3]), null);
});

test('ten toys at most, and toys beside each other never have the same colour', () => {
  let mat = emptyMat(1);
  for (let i = 0; i < MOST_MAT_TOYS; i += 1) {
    mat = after([[MAT_KINDS[i % 2], i % 5, Math.floor(i / 5)]], mat);
  }
  assert.deepEqual(tapMat(mat, 'robot', [0, 4]), { refused: 'full' });
  for (const [i, a] of mat.toys.entries()) {
    for (const b of mat.toys.slice(i + 1)) if (beside(a, b)) assert.notEqual(a.color, b.color);
  }
  // Turning a train brings it beside other toys: it takes another colour then.
  let trains = after([['train', 0, 0], ['train', 0, 2]]);
  trains = { ...trains, toys: trains.toys.map((toy) => ({ ...toy, color: 4 })) };
  const turned = after([['train', 0, 0]], trains);
  assert.ok(!beside(turned.toys[0], turned.toys[1]) || turned.toys[0].color !== turned.toys[1].color);
  assert.ok(cleanMat(turned));
});

test('the mat grows and shrinks, but not while a toy lies where the small one ends', () => {
  const small = after([['robot', 0, 0]]);
  const large = resized(small);
  assert.deepEqual([large.cols, large.rows], [5, 6]);
  assert.deepEqual([resized(large).cols, resized(large).rows], [4, 5]);
  assert.equal(resized(after([['robot', 4, 5]], large)), null);
  assert.deepEqual([resized(emptyMat()).cols], [5]);
  assert.equal(toyAt(small, [0, 0]), 0);
  assert.equal(toyAt(small, [1, 0]), -1);
});

/** Tiles of 50 px, the first with its middle at (100, 100). */
const spotsOf = (mat) => Array.from({ length: mat.cols * mat.rows }, (_, i) => {
  const cell = [i % mat.cols, Math.floor(i / mat.cols)];
  return { cell, x: 100 + cell[0] * 50, y: 100 + cell[1] * 50 };
});

test('a finger means the empty tile under it, the toy it hits, or else the tile nearby', () => {
  const mat = after([['train', 0, 1]]);
  const at = (x, y, hit = -1) => cellFor({ x, y, spots: spotsOf(mat), size: { w: 50, h: 50 }, mat, pick: () => hit });
  assert.deepEqual(at(150, 100, 0), [1, 0], 'the middle of an empty tile, though a head stands over it');
  assert.deepEqual(at(150, 120, 0), [0, 1], 'near its edge the toy that the board finds wins');
  assert.deepEqual(at(152, 122), [1, 0]);
  assert.equal(at(30, 100), null, 'beside the mat');
});

test('a tap counts when the finger lifts near where it landed, once', () => {
  const listeners = new Map();
  const canvas = {
    addEventListener: (type, listener) => listeners.set(type, listener),
    removeEventListener: (type) => listeners.delete(type),
  };
  const taps = [];
  const stop = watchTaps(canvas, (x, y) => taps.push([x, y]));
  const send = (type, x, time, id = 1) => listeners.get(type)({ pointerId: id, clientX: x, clientY: 0, button: 0, timeStamp: time });
  send('pointerdown', 10, 0);
  send('pointerup', 30, 100);
  assert.deepEqual(taps, [[30, 0]]);
  send('pointerdown', 30, 150);
  send('pointerup', 30, 200);
  assert.equal(taps.length, 1, 'a jumpy finger');
  send('pointerdown', 30, 600);
  send('pointerup', 90, 700);
  assert.equal(taps.length, 1, 'a swipe');
  send('pointerdown', 30, 900);
  send('pointercancel', 30, 950);
  send('pointerup', 30, 1000);
  assert.equal(taps.length, 1);
  stop();
  assert.equal(listeners.size, 0);
});
