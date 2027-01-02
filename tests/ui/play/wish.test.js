/** Pip's wish on the play screen (docs/fun-plan.md, F3): Again, the strip and what he says. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerMessages, setLocale } from '../../../src/i18n/index.js';
import { LEVELS } from '../../../src/levels/index.js';
import '../../../src/ui/base/register.js';
import { createCard } from '../../../src/ui/play/card.js';
import { createCoach, QUIET } from '../../../src/ui/play/coach.js';
import { createPlayUi } from '../../../src/ui/play/index.js';
import messages from '../../../src/ui/play/messages.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';

registerMessages('play', messages);

/** Level 7: three keys for the yellow mouse. */
const LEVEL = LEVELS[6];
const view = (more) => ({ kind: 'first', count: 3, picture: null, left: 3, state: 'open', fresh: false, ...more });
const WAKE = { roads: [], marks: [], tiles: [[0, 0]] };

function coachOn(wish = view()) {
  const seen = { hints: 0, helps: 0 };
  const coach = createCoach({
    getHint: () => {
      seen.hints += 1;
      return 1;
    },
    getHelp: () => {
      seen.helps += 1;
      return { sleeper: 0, by: -1, wake: WAKE, way: WAKE };
    },
  });
  coach.start(LEVEL);
  coach.sync({ inChest: 0, stuck: false });
  coach.wish(wish);
  return { coach, seen };
}

/** A drive, and the wish as it stands after it. */
function drive(coach, inChest, wish) {
  coach.tapped(1, 'drive');
  coach.sync({ inChest, stuck: false });
  coach.wish(wish);
}

test('Pip says the wish instead of the lesson, for a moment or until a toy drives', () => {
  const { coach } = coachOn();
  assert.deepEqual(coach.line, { key: 'play.wish.first', vars: { n: 3 }, mood: 'talk' });
  assert.equal(coach.target, null, 'no lesson’s hand');
  coach.update(6);
  assert.equal(coach.line, null, 'the strip stays, the line goes');
  coach.askPip();
  assert.equal(coach.line.key, 'play.wish.first', 'a tap on him says it again');
  drive(coach, 1, view({ left: 2 }));
  assert.equal(coach.line, null);
  coach.askPip();
  assert.equal(coach.line.key, 'play.wish.first');
});

test('while the wish is open he offers no help of his own', () => {
  const { coach, seen } = coachOn();
  drive(coach, 1, view({ left: 2 }));
  for (let i = 0; i < 10; i += 1) coach.update(QUIET);
  coach.askPip();
  assert.deepEqual(seen, { hints: 0, helps: 0 });
  assert.equal(coach.target, null);
});

test('out of keys: he asks to step back, the button is meant and the hand goes there after a while', () => {
  const { coach } = coachOn();
  drive(coach, 1, view({ left: 0, state: 'missed', fresh: true }));
  assert.deepEqual(coach.line, { key: 'play.wish.gone', mood: 'oops' });
  assert.equal(coach.missed, true);
  coach.update(QUIET + 1);
  assert.deepEqual(coach.target, { undo: true });
  // Playing on is fine: nothing more is said about it.
  drive(coach, 2, view({ left: 0, state: 'missed' }));
  assert.equal(coach.line, null);
  assert.equal(coach.missed, false);
  assert.equal(coach.target, null);
});

test('a parade that cannot be sent any more has its own words', () => {
  const { coach } = coachOn(view({ kind: 'parade', left: null }));
  assert.deepEqual(coach.line.vars, { n: 3 });
  drive(coach, 6, view({ kind: 'parade', left: null, state: 'missed', fresh: true }));
  assert.equal(coach.line.key, 'play.wish.few');
});

test('a wish that comes true is cheered once, and help is there again', () => {
  const { coach, seen } = coachOn();
  drive(coach, 1, view({ left: 0, state: 'granted' }));
  assert.deepEqual(coach.line, { key: 'play.wish.done', mood: 'cheer' });
  coach.update(6);
  assert.equal(coach.line, null);
  coach.update(QUIET);
  assert.equal(seen.helps, 1);
});

test('the strip beside Pip shows the keys that are left, and gives way to the card', () => {
  const browser = installBrowser();
  setLocale('en');
  const ui = createPlayUi(browser.document.body, {
    canReadAloud: () => false, leftHanded: () => false, getHint: () => null, locate: () => ({ x: 100, y: 500 }),
  });
  ui.start(LEVEL);
  ui.sync({ inChest: 0, total: 8, canUndo: false, stuck: false });
  const strip = () => browser.byClass('play-wish');
  assert.equal(strip().hidden, true, 'no wish, no strip');
  ui.wish(view({ left: 2 }));
  assert.equal(strip().hidden, false);
  const classes = [...strip().walk()].map((node) => `${node.getAttribute?.('class') ?? ''}`);
  assert.equal(classes.filter((name) => name.includes('play-key')).length, 3);
  assert.equal(classes.filter((name) => name.includes('is-used')).length, 1);
  assert.equal(strip().getAttribute('aria-label'), 'Bring this one home first! Keys: 2');
  ui.solved({ isNew: false, last: false, rest: null, earned: null, prize: null });
  assert.equal(strip().hidden, true);
  ui.close();
});

/** The card after a level with a wish. */
function card(wish, more = {}) {
  const browser = installBrowser();
  setLocale('en');
  const { node } = createCard(
    { earned: null, prize: null, isNew: false, last: false, rest: null, wish, ...more },
    { canReadAloud: () => false, onNext() {}, onAgain() {}, onHome() {}, onShelf() {}, onOther() {} },
  );
  browser.document.body.append(node);
  const classes = [...node.walk()].map((child) => `${child.getAttribute?.('class') ?? ''} ${child.className ?? ''}`.trim());
  return { browser, classes, again: browser.find('again') };
}

test('Again shows the wish: the toy and its keys, or hats and a number', () => {
  const first = card({ kind: 'first', count: 4, picture: null });
  assert.equal(first.classes.filter((name) => name.includes('play-key')).length, 4);
  assert.ok(first.classes.some((name) => name.includes('play-icon--hat')), 'a hat where there is no picture');
  assert.equal(first.again.getAttribute('aria-label'), 'Again: Bring this one home first!');

  const parade = card({ kind: 'parade', count: 5, picture: null });
  assert.ok(parade.classes.some((name) => name.includes('play-icon--parade')));
  assert.equal(parade.again.getAttribute('aria-label'), '5 Again: Send 5 in one go!');

  const plain = card(null);
  assert.equal(plain.again.getAttribute('aria-label'), null);
  assert.ok(!plain.classes.some((name) => name.includes('play-key')));
});

test('with two mats to choose from, Again still holds the wish', () => {
  const choice = { next: LEVELS[7], other: LEVELS[8] };
  const { classes, again } = card({ kind: 'first', count: 3, picture: null }, { choice });
  assert.ok(classes.some((name) => name.includes('play-others')));
  assert.ok(again.className.includes('play-again--wish'));
});
