/** Levels 41 to 200 (docs/level-plan.md): what each place asks, what the checker refuses and what the finder finds. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { LEVELS, levelById } from '../../src/levels/index.js';
import { levelAt, roomOf } from '../../src/shared/campaign.js';
import { ahead as prototypeAhead } from '../../docs/reference/kids-fun/planner.mjs';
import { wishes as prototypeWishes } from '../../docs/reference/kids-fun/wishes.mjs';
import { dotsOf, lookAhead } from '../../tools/levels/ahead.mjs';
import { researchDrafts } from '../../tools/levels/drafts.mjs';
import { find, fitting } from '../../tools/levels/find.mjs';
import { drawMat } from '../../tools/levels/print.mjs';
import { checkLevel, checkLevels } from '../../tools/levels/quality.mjs';
import { bundleOf, lookFor, needsTwoAhead, rangeFor, roleOf } from '../../tools/levels/ranges.mjs';
import { wishesOf } from '../../tools/levels/wishes.mjs';
import { mat } from '../core/reference.mjs';

/** The levels these tests compare with: later pages change while they are made. */
const PAGE = LEVELS.slice(0, 40);
const problemsOf = (level) => checkLevel(level).problems.join('; ');
const at = (level, id) => ({ ...level, id, room: roomOf(id) });

test('a place has a role in the rhythm of its set, and the role gives the mat and the numbers', () => {
  // Set 7 has rhythm A, set 8 rhythm B.
  const roles = (set) => Array.from({ length: 8 }, (_, place) => roleOf(levelAt(set, place)));
  assert.deepEqual(roles(7), ['show', 'use', 'stretch', 'small', 'twist', 'peak', 'breather', 'treat']);
  assert.deepEqual(roles(8), ['show', 'use', 'small', 'stretch', 'breather', 'twist', 'peak', 'treat']);
  assert.equal(roleOf(40), null);
  const size = (id) => `${rangeFor(id).cols.min}x${rangeFor(id).rows.min}`;
  assert.deepEqual([levelAt(7, 7), levelAt(8, 7)].map(size), ['5x7', '5x6']);
  // The same role asks more on a later page.
  assert.deepEqual(rangeFor(levelAt(9, 5)).toys, { min: 10, max: 13 });
  assert.deepEqual(rangeFor(levelAt(9, 5)).win, { min: 0.35, max: 0.6 });
  assert.deepEqual(rangeFor(levelAt(21, 5)).toys, { min: 11, max: 14 });
  assert.deepEqual(rangeFor(levelAt(21, 5)).win, { min: 0.25, max: 0.5 });
  // One toy less for every two missing tiles.
  assert.deepEqual(rangeFor(levelAt(10, 6), 4).toys, { min: 8, max: 11 });
  assert.deepEqual(bundleOf(levelAt(16, 0)), ['deep', 'clock']);
});

test('two taps ahead: one place in sets 6 to 8, two in every later set, never next to each other', () => {
  for (let set = 6; set <= 25; set++) {
    const places = Array.from({ length: 8 }, (_, place) => place).filter((place) => needsTwoAhead(levelAt(set, place)));
    assert.equal(places.length, set <= 8 ? 1 : 2, `set ${set}`);
    if (places.length === 2) assert.ok(places[1] - places[0] > 1, `set ${set}`);
  }
  assert.deepEqual(lookFor(levelAt(9, 1)), { one: { min: 1, max: 1 }, two: { min: 1, max: 1 } });
});

test('a copy of level 20 at number 63 is refused, with the reason', () => {
  const lines = checkLevels(PAGE, [at(levelById(20), 63)]).filter((line) => line.startsWith('level 63:'));
  assert.ok(lines.includes('level 63: is level 20 again, mirrored or turned'), lines.join('\n'));
  assert.ok(lines.some((line) => /too like \d+: same mat, ideas, toys/.test(line)), lines.join('\n'));
});

test('a new toy that changes nothing is refused', () => {
  assert.match(problemsOf(at(mat(4, 4, ['frog', 0, 0, 'R'], ['robot', 1, 1, 'D']), 41)), /no frog jumps over a toy/);
  assert.doesNotMatch(problemsOf(at(mat(4, 4, ['frog', 0, 0, 'R'], ['robot', 1, 0, 'D']), 41)), /frog jumps/);
  assert.match(problemsOf(at(mat(4, 4, ['clock', 0, 0, 'R'], ['robot', 1, 1, 'D', { sleep: 1 }]), 57)), /never wakes two sleepers/);
  assert.match(problemsOf(at(mat(4, 4, ['music', 0, 0, 'R'], ['robot', 3, 3, 'U']), levelAt(12, 1))), /music box cannot cause a dead end/);
  const box = { ...mat(4, 4, ['robot', 0, 0, 'R']), jacks: [{ at: [2, 0], up: false }] };
  assert.match(problemsOf(at(box, levelAt(15, 1))), /no jack-in-the-box can cause a dead end/);
  assert.match(problemsOf(at({ ...box, jacks: [{ at: [2, 1], up: false }] }, levelAt(15, 1))), /box at 2,1 is on nobody's road/);
});

test('too early, too many, a wrong dot or a wish that cannot be granted is refused', () => {
  const level = levelById(7);
  assert.match(problemsOf({ ...level, dots: 1 }), /dots is 1, the measure says 2/);
  assert.match(problemsOf({ ...level, wish: { toy: 4, keys: 1 } }), /wish cannot be granted/);
  assert.match(problemsOf({ ...level, wish: { toy: 99, keys: 3 } }), /neither \{ toy, keys \} nor \{ parade \}/);
  assert.match(problemsOf({ ...level, wish: { parade: 8 } }), /wish cannot be granted/);
  assert.doesNotMatch(problemsOf({ ...level, wish: { toy: 4, keys: 3 } }), /wish/);
  assert.match(problemsOf(at(mat(4, 4, ['frog', 0, 0, 'R'], ['robot', 1, 0, 'D']), 9)), /has a jumping frog, which set 6 introduces/);
  assert.match(problemsOf(at(mat(4, 4, ['unicorn', 0, 0, 'R']), 41)), /no toy called "unicorn"/);
  assert.match(checkLevels([{ ...levelById(1), dots: undefined }]).join(), /level 1: has no dots, the measure says 1/);
});

test('a line of a new toy passes in a draft, and not yet in the game', () => {
  const draft = at({ ...levelById(1), teach: 'play.teach.frog' }, 41);
  assert.doesNotMatch(problemsOf(draft), /teach/);
  assert.match(checkLevels([{ ...levelById(1), teach: 'play.teach.frog' }]).join(), /has no text in the game yet/);
  assert.match(problemsOf({ ...levelById(1), teach: 'play.teach.magic' }), /unknown teach key/);
});

test('looking ahead and the wishes give the numbers of the prototypes', () => {
  const dots = { 1: 0, 2: 0, 3: 0 };
  for (const level of LEVELS.slice(0, 40)) dots[level.dots]++;
  assert.deepEqual(dots, { 1: 11, 2: 25, 3: 4 });
  const drafts = researchDrafts().map(({ id, level }) => ({ id, room: 1, ...level }));
  const told = (list) => list.map((w) => `${w.kind} ${w.toy ?? ''} ${w.n} ${w.guess.toFixed(6)} ${w.rule.toFixed(6)}`).sort();
  for (const level of [...LEVELS.slice(0, 40), ...drafts]) {
    const theirs = prototypeAhead(level);
    lookAhead(level).forEach((win, depth) => assert.ok(Math.abs(win - theirs[depth]) < 1e-9, `level ${level.id}, ${depth} ahead`));
    assert.deepEqual(
      told(wishesOf(level).map(({ wish, guess, rule }) => ({
        kind: wish.parade ? 'parade' : 'first', toy: wish.toy, n: wish.parade ?? wish.keys, guess, rule,
      }))),
      // The prototype also lists "last", which was rejected.
      told(prototypeWishes(level).filter((w) => w.wish !== 'last').map((w) => ({ ...w, kind: w.wish }))),
      `level ${level.id}`,
    );
  }
});

test('the finder fills places of every role and idea, and they pass the check', () => {
  // [set, place from 0]
  const places = [[6, 0], [6, 1], [6, 3], [6, 5], [8, 2], [9, 5], [10, 0], [11, 5], [12, 0], [15, 0], [8, 7], [23, 2]];
  for (const [set, place] of places) {
    const id = levelAt(set, place);
    const [found] = find({ level: id, count: 1, against: PAGE, tries: 200000 });
    assert.ok(found, `level ${id}`);
    assert.deepEqual(checkLevel(found.level).problems, [], `level ${id}`);
    assert.equal(found.level.dots, dotsOf(found.level));
    if (needsTwoAhead(id)) assert.equal(found.level.dots, 3, `level ${id}`);
  }
});

test('a draft of the research moves to the place of its role in the other rhythm', () => {
  // Place 7 of set 8 (rhythm B) is its peak, which the drafts, all in rhythm A, have at place 6.
  const [fit] = fitting({ level: 63, drafts: researchDrafts(), against: PAGE });
  assert.equal(fit.from, 62);
  assert.equal(fit.level.id, 63);
  assert.deepEqual(checkLevel(fit.level).problems, []);
});

test('the new toys, boxes and missing tiles are drawn', () => {
  const level = {
    ...mat(5, 4, ['frog', 0, 0, 'R'], ['clock', 0, 1, 'R'], ['music', 0, 2, 'R'], ['teapot', 0, 3, 'R']),
    jacks: [{ at: [2, 3], up: true }, { at: [3, 3], up: false }],
    holes: [[4, 0]],
  };
  const drawn = drawMat(level);
  for (const sign of ['0F>', '1C>', '2N>', '3P>', '(J)', '( )']) assert.ok(drawn.includes(sign), sign);
  assert.equal(drawn.split('\n')[1].split('.').length - 1, 3, 'the missing tile has no dot');
});

test('the command line lists wishes and checks the pages that are not live', () => {
  const run = (...args) => execFileSync(process.execPath, ['tools/levels.mjs', ...args], { encoding: 'utf8', stdio: 'pipe' });
  assert.match(run('wishes', '7'), /wish: \{ toy: 4, keys: 3 \}/);
  // This also keeps a set file with a level that is not good enough out of `develop`.
  assert.match(run('check', '--draft'), /LEVELS OK/);
});
