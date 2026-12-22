/** What is lit on the mat while nothing plays: a finger's look, or what Pip asks. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatLights } from '../../src/app/mat-lights.js';
import { free, LEVEL, setUp } from './game-setup.js';

const ASKED = { roads: [], marks: [], tiles: [[0, 0]] };

function lights({ marked = -1 } = {}) {
  const seen = { looks: [], unmarked: 0 };
  const at = { still: true, marked };
  const session = { look: (toy) => ({ toy }) };
  const made = createMatLights({
    board: {
      get marked() { return at.marked; },
      mark: () => {
        seen.unmarked += 1;
        at.marked = -1;
      },
      look: (view) => seen.looks.push(view),
    },
    still: () => (at.still ? session : null),
    guard: (action) => action(),
  });
  return { made, seen, at };
}

test('a finger goes before Pip’s question, and gives it back', () => {
  const { made, seen } = lights();
  made.ask(ASKED);
  assert.equal(seen.looks.at(-1), ASKED);
  assert.equal(made.look(2), true, 'a finger rests');
  assert.deepEqual(seen.looks.at(-1), { toy: 2 });
  assert.equal(made.look(-1), false);
  assert.equal(seen.looks.at(-1), ASKED);
});

test('the keyboard’s marker is no finger, and Pip takes it away', () => {
  const { made, seen } = lights({ marked: 1 });
  assert.equal(made.look(1), false);
  made.ask(ASKED);
  assert.deepEqual(seen.looks.at(-1), { toy: 1 });
  made.unmark();
  assert.equal(seen.looks.at(-1), ASKED);
});

test('nothing while the board plays, and nothing of before after a clear', () => {
  const { made, seen, at } = lights();
  at.still = false;
  made.ask(ASKED);
  assert.equal(seen.looks.at(-1), null);
  at.still = true;
  made.show();
  assert.equal(seen.looks.at(-1), ASKED);
  made.clear();
  made.show();
  assert.equal(seen.looks.at(-1), null);
});

test('the game lights what Pip asks, keeps it after a bump and clears it at Home', async () => {
  const { game, seen, ui, finish } = setUp();
  ui().onLight(ASKED);
  assert.equal(seen.looks.at(-1), ASKED);
  const stuck = LEVEL.toys.map((_, i) => i).find((i) => !free(LEVEL).includes(i));
  if (stuck !== undefined) {
    game.tap(stuck);
    await finish();
    assert.equal(seen.looks.at(-1), ASKED);
  }
  game.close();
  assert.equal(seen.looks.at(-1), null);
});
