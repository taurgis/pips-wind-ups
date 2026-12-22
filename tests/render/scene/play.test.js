/** The board plays every reference level and ends up where the rules say. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSession } from '../../../src/core/session.js';
import { TURN } from '../../../src/render/toys/palette.js';
import { BOXED, capsOf } from '../../../src/render/scene/cast.js';
import { homeOf } from '../../../src/render/scene/grid.js';
import { finish, makeBoard, step, toysOf } from './fake-engine.js';

/** Longer than any toy takes from the mat along its edge into the chest. */
const ON_THE_WAY = 1.6;

const LEVELS = JSON.parse(readFileSync(new URL('../../../docs/reference/reference-levels.json', import.meta.url)))
  .map((level, i) => ({ ...level, id: i + 1, room: 1 }));

const near = (a, b) => Math.abs(a - b) < 1e-6;
const sameTurn = (a, b) => near(Math.cos(a), Math.cos(b)) && near(Math.sin(a), Math.sin(b));

/** Every toy on the screen is where `position` puts it, without `show` having helped. */
function assertMatches(engine, level, position, where) {
  toysOf(engine).forEach((toy, i) => {
    const def = level.toys[i];
    const gone = Boolean((position.gone >> i) & 1);
    assert.equal(toy.visible, true, `${where}: toy ${i} visible`);
    if (gone) {
      // Small, in the chest below the mat.
      assert.ok(near(toy.scale, BOXED) && toy.z > level.rows / 2 + 0.7 && !toy.zzz, `${where}: toy ${i} is not in the chest`);
      return;
    }
    const home = homeOf(level, i);
    assert.ok(near(toy.x, home.x) && near(toy.z, home.z) && near(toy.y, 0), `${where}: toy ${i} at ${toy.x},${toy.y},${toy.z}`);
    assert.ok(sameTurn(toy.turn, TURN[def.dir]), `${where}: toy ${i} turned ${toy.turn}`);
    assert.ok(near(toy.roll, 0) && near(toy.scale, 1), `${where}: toy ${i} leans or shrank`);
    assert.equal(toy.eyesOpen, !def.sleep, `${where}: toy ${i} eyes`);
    assert.equal(toy.zzz, Boolean(def.sleep), `${where}: toy ${i} zzz`);
    assert.equal(toy.caps, capsOf(def, (position.stirred >> i) & 1), `${where}: toy ${i} caps`);
    assert.equal(toy.loose, 0, `${where}: toy ${i} cap in the air`);
  });
}

for (const calm of [false, true]) {
  for (const [n, level] of LEVELS.entries()) {
    test(`${level.name}${calm ? ', calm' : ''}: the solution ends as the rules say after each tap`, async () => {
      const session = createSession(level);
      const { engine, board } = makeBoard(level);
      board.setCalm(calm);
      board.show(session.position, session.canGo());
      for (const tap of level.expect.solution) {
        const outcome = session.tap(tap);
        assert.equal(outcome.type, 'drive', `level ${n + 1}, tap ${tap}`);
        const cues = [];
        await finish(board, board.play(outcome, (cue, detail) => cues.push({ cue, ...detail })));
        await step(board, ON_THE_WAY);
        assertMatches(engine, level, session.position, `${level.name} after tap ${tap}`);
        const drivers = outcome.steps.filter((s) => s.kind === 'drive').flatMap((s) => s.drivers);
        const landed = cues.filter(({ cue }) => cue === 'chest');
        assert.deepEqual(landed.map((chest) => chest.step), drivers.map((_, i) => i), 'the tune climbs one step per toy');
        const passes = drivers.flatMap((driver) => driver.wakes);
        assert.equal(cues.filter(({ cue }) => cue === 'wake').length, passes.filter((p) => p.effect === 'awake').length);
        assert.equal(cues.filter(({ cue }) => cue === 'cap').length, passes.filter((p) => p.effect === 'cap').length);
        assert.equal(cues.filter(({ cue }) => cue === 'doze').length, outcome.steps.filter((s) => s.kind === 'doze').length);
        board.show(session.position, session.canGo());
        assertMatches(engine, level, session.position, `${level.name} shown after tap ${tap}`);
      }
      assert.ok(session.solved);
      board.dispose();
    });
  }
}

test('a bump, a tap on a sleeper and every first tap leave the toys in place', async () => {
  for (const level of LEVELS) {
    for (let i = 0; i < level.toys.length; i++) {
      const session = createSession(level);
      const { engine, board } = makeBoard(level);
      board.show(session.position, session.canGo());
      const outcome = session.tap(i);
      await finish(board, board.play(outcome));
      await step(board, ON_THE_WAY);
      assertMatches(engine, level, session.position, `${level.name}, first tap ${i} (${outcome.type})`);
      board.dispose();
    }
  }
});
