/** The end of a tidied room: the room's toy goes to sleep on the empty mat. */
import test from 'node:test';
import assert from 'node:assert/strict';
import playroom from '../../../src/render/rooms/playroom.js';
import { fakeEngine, finish, INSETS, makeBoard, object, step } from './fake-engine.js';

const LEVEL = { id: 8, room: 1, cols: 4, rows: 4, toys: [{ kind: 'robot', at: [3, 1], dir: 'D' }] };
const DUCK = { kind: 'duck', color: 3 };

/** How many of a part the sleeping toy's own meshes draw. */
const shown = (engine, name) => object(engine, 'bedtime').getObjectByName(name)?.count ?? 0;

/** The level with its one toy in the chest. */
const tidied = (preset) => makeBoard(LEVEL, { gone: 1, stirred: 0 }, fakeEngine(375, 667, preset));

for (const calm of [false, true]) {
  test(`the toy ends asleep in the middle of the mat, with its nightcap on${calm ? ', at once with calm motion' : ''}`, async () => {
    const { engine, board } = tidied();
    board.setCalm(calm);
    const cues = [];
    const night = board.goodNight(DUCK, (cue) => cues.push(cue));
    if (calm) {
      await night;
      assert.deepEqual(cues, ['doze']);
    } else {
      await finish(board, night);
      assert.deepEqual(cues, ['wind', 'doze']);
    }
    await step(board, 0.1);
    assert.deepEqual(['duck', 'eyes-shut', 'eyes-open', 'cushions', 'caps'].map((name) => shown(engine, name)), [1, 2, 0, 1, 1]);
    const at = board.screenOf('bed');
    assert.ok(at.x > 0 && at.x < engine.width && at.y > INSETS.top && at.y < engine.height - INSETS.bottom);
  });
}

test('the next level takes the sleeping toy away, also in the middle of its hop', async () => {
  const { engine, board } = tidied();
  const night = board.goodNight(DUCK);
  await step(board, 0.3);
  assert.equal(shown(engine, 'duck'), 1);
  board.load(LEVEL, { gone: 0, stirred: 0 }, playroom);
  await night;
  await step(board, 0.1);
  assert.equal(shown(engine, 'duck'), 0);
});

test('every frame is drawn while it happens and Pip waves, and then the board rests', async () => {
  const { board } = tidied('saver');
  await step(board, 6);
  const night = board.goodNight(DUCK);
  assert.equal(board.lively, true);
  await finish(board, night);
  await step(board, 8);
  assert.equal(board.lively, false);
});

test('no box stands in the sleeping toy: they are put away until the mat is shown again', async () => {
  const boxed = { ...LEVEL, jacks: [{ at: [1, 1], up: true }] };
  const session = { gone: 1, stirred: 0 };
  const { engine, board } = makeBoard(boxed, session);
  assert.equal(object(engine, 'jacks').visible, true);
  await finish(board, board.goodNight(DUCK));
  assert.equal(object(engine, 'jacks').visible, false);
  board.show(session, []);
  assert.equal(object(engine, 'jacks').visible, true);
});
