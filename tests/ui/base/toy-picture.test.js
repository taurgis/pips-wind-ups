/** The flat drawings of the toys, for where the 3D ones cannot be drawn. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { KINDS } from '../../../src/render/toys/kinds.js';
import { TOY_COLOURS } from '../../../src/shared/toy-colours.js';
import { DRAWN_KINDS, toyPicture } from '../../../src/ui/base/toy-picture.js';
import { installDom } from 'pips-engine/testing/fake-dom.js';

const paths = (toy) => toyPicture(toy).children;

test('every kind of toy has a drawing', () => {
  assert.deepEqual([...DRAWN_KINDS].sort(), Object.keys(KINDS).sort());
});

test('a drawing has the colour and the finish of its toy', () => {
  installDom();
  for (const kind of DRAWN_KINDS) {
    const plain = paths({ kind, color: 2 });
    assert.ok(plain.some((path) => path.getAttribute('fill') === TOY_COLOURS[2]), kind);
    for (const path of plain) assert.doesNotMatch(path.getAttribute('d'), /NaN|undefined/, kind);
    for (const finish of /** @type {const} */ (['spots', 'stripes'])) {
      assert.equal(paths({ kind, color: 2, finish }).at(-1).getAttribute('class'), `toy-picture-${finish}`);
    }
  }
});

test('a kind it does not know is a robot, never nothing', () => {
  installDom();
  assert.equal(paths({ kind: 'dragon', color: 99 }).length, paths({ kind: 'robot', color: 0 }).length);
});
