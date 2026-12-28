/**
 * The screens of own mats as one (docs/fun-plan.md, F6b): the list, the mat
 * that is being made and playing it, with the real save and stand-ins for the
 * board, the sound and the screens.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMake } from '../../src/app/make.js';
import { createState } from '../../src/app/state.js';
import { loadStore } from '../../src/platform/store.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';

/** @param {{ keep?: ReturnType<typeof installBrowser> }} [options] `keep`: the same device, a new visit */
function setUp({ keep = null } = {}) {
  const storage = keep?.storage;
  const browser = installBrowser();
  if (storage) browser.window.localStorage = storage;
  const state = createState(
    { audio: { setVolumes() {}, setMuted() {} }, board: { setCalm() {}, setExtraClear() {}, setQuality() {} } },
    { onApplied() {}, onCrash() {} },
  );
  const seen = { said: [], glows: [], hands: [], sounds: [], moods: [], nods: [], lists: [], editors: [], played: [], taps: [], covers: [], left: 0, closed: 0, loaded: null, tired: false, refused: [] };
  const stack = [];
  const back = {
    push(kind, onBack) {
      const entry = { kind, onBack };
      stack.push(entry);
      return () => stack.includes(entry) && stack.splice(stack.indexOf(entry), 1);
    },
    press: () => stack.pop().onBack(),
    kinds: () => stack.map((entry) => entry.kind),
  };
  let callbacks = null;
  const make = createMake({
    root: browser.document.body,
    canvas: browser.document.createElement('canvas'),
    board: {
      load: (level) => { seen.loaded = level; },
      setInsets() {},
      show() {},
      screenOf: (what) => (Array.isArray(what) ? { x: what[0] * 50, y: what[1] * 50 } : { x: 500 + what, y: 0 }),
      pick: () => -1,
      portrait: () => null,
      nod: (toy) => seen.nods.push(toy),
      pipMood: (mood) => seen.moods.push(mood),
    },
    audio: { sfx: (name) => seen.sounds.push(name), scene() {}, pipSay() {} },
    reader: { speak() {}, canSpeak: () => false },
    roomFor: () => null,
    game: { playOwn: (mat) => seen.played.push(mat), close: () => { seen.closed += 1; } },
    back,
    loop: { cover: (name, covered) => seen.covers.push([name, covered]) },
    state: () => state,
    taps: (enabled) => seen.taps.push(enabled),
    allow: (go) => (seen.tired ? seen.refused.push(go) : go()),
    onLeave: () => { seen.left += 1; },
    createUi(_root, given) {
      callbacks = given;
      return {
        list: (shown) => seen.lists.push(shown),
        editor: (shown) => seen.editors.push(shown),
        picture() {},
        tool() {},
        glow: (name) => seen.glows.push(name),
        mat: (shown) => { seen.shown = shown; },
        tiles() {},
        say: (line) => seen.said.push(line.key),
        point: (point) => seen.hands.push(point),
        insets: (base) => base,
        hide() {},
        close() {},
      };
    },
  });
  make.open();
  return {
    browser, make, state, seen, back,
    ui: () => callbacks,
    /** Tap these tiles with these tools, then let Pip look. */
    tap(...taps) {
      for (const [tool, col, row] of taps) {
        callbacks.onTool(tool);
        callbacks.onTile([col, row]);
      }
      browser.advance(300);
    },
    said: () => seen.said.at(-1),
  };
}

test('a mat is made and kept at once; Pip says that it works', () => {
  const at = setUp();
  assert.equal(at.seen.lists.length, 1);
  at.ui().onOpen(2);
  assert.equal(at.make.running, true);
  at.browser.advance(300);
  assert.equal(at.said(), 'make.start');
  at.tap(['robot', 0, 0]);
  assert.equal(loadStore().mats[2].toys.length, 1);
  assert.equal(at.said(), 'make.works');
  assert.equal(at.seen.moods.at(-1), 'cheer');
  assert.deepEqual(at.seen.sounds, ['wind']);
  assert.deepEqual(at.seen.nods, [0]);
  assert.equal(at.seen.loaded.own, true);
  assert.equal(at.seen.loaded.toys.length, 1);
});

test('two that face each other: Pip points at the one to turn', () => {
  const at = setUp();
  at.ui().onOpen(0);
  // Two taps more turn the second one to face left.
  at.tap(['robot', 0, 0], ['robot', 1, 0], ['robot', 1, 0], ['robot', 1, 0]);
  assert.equal(at.said(), 'make.turn');
  assert.ok(at.seen.hands.at(-1), 'the hand is on a toy');
  assert.equal(at.seen.moods.at(-1), 'point');
});

test('everyone asleep: turning does not help, so Pip asks for a nightcap off', () => {
  const at = setUp();
  at.ui().onOpen(0);
  at.tap(['robot', 1, 1], ['cap', 1, 1]);
  assert.equal(at.said(), 'make.allAsleep');
  assert.equal(at.seen.glows.at(-1), 'cap');
  assert.deepEqual(at.seen.hands.at(-1), { x: 500, y: 0 });
  at.tap(['cap', 1, 1]);
  assert.equal(at.said(), 'make.works');
  assert.equal(at.seen.glows.at(-1), null);
});

test('a tap that cannot be done says why, with a soft sound, and changes nothing', () => {
  const at = setUp();
  at.ui().onOpen(0);
  at.tap(['robot', 0, 0], ['robot', 1, 0], ['robot', 2, 0], ['robot', 3, 0], ['cap', 0, 0], ['cap', 1, 0], ['cap', 2, 0]);
  const before = loadStore().mats[0];
  at.tap(['cap', 3, 0]);
  assert.equal(at.said(), 'make.capsFull');
  assert.equal(at.seen.sounds.at(-1), 'bump');
  assert.deepEqual(loadStore().mats[0], before);
});

test('playing the mat is the ordinary game with the game’s taps; Change comes back', () => {
  const at = setUp();
  at.ui().onOpen(0);
  at.ui().onPlay();
  assert.equal(at.seen.played.length, 0, 'an empty mat is not played');
  at.tap(['robot', 0, 0]);
  at.ui().onPlay();
  const own = at.seen.played.at(-1);
  assert.equal(own.level.own, true);
  assert.ok(own.level.id < 1, 'a number that no level has');
  assert.equal(at.make.running, false);
  assert.deepEqual(at.seen.taps, [true]);
  assert.deepEqual(at.back.kinds(), ['mats', 'mat', 'level']);
  own.leave();
  assert.deepEqual(at.seen.taps, [true, false]);
  assert.equal(at.seen.closed, 1);
  assert.equal(at.make.running, true);
  assert.deepEqual(at.back.kinds(), ['mats', 'mat']);
  at.ui().onPlay();
  assert.notEqual(at.seen.played.at(-1).level.id, own.level.id, 'Pip starts over with his help');
});

test('emptying through the game brings the toy of one’s own mat once', () => {
  const at = setUp();
  at.ui().onOpen(0);
  at.tap(['robot', 0, 0]);
  at.ui().onPlay();
  const { emptied } = at.seen.played.at(-1);
  assert.deepEqual(emptied(['own']), { earned: { feat: 'own' } });
  assert.deepEqual(emptied(['own']), { earned: null });
});

test('the device’s back button: from the level to the mat, to the list, to the rooms', () => {
  const at = setUp();
  at.ui().onOpen(0);
  at.tap(['robot', 0, 0]);
  at.ui().onPlay();
  at.back.press();
  assert.equal(at.make.running, true);
  at.back.press();
  assert.equal(at.make.running, false);
  assert.equal(at.seen.lists.at(-1).mats[0].toys.length, 1);
  at.back.press();
  assert.equal(at.seen.left, 1);
  assert.deepEqual(at.back.kinds(), []);
});

test('a place is emptied, and taken back until another one is opened', () => {
  const at = setUp();
  at.ui().onOpen(1);
  at.tap(['mouse', 2, 2]);
  at.ui().onBack();
  at.ui().onEmpty(1);
  assert.equal(loadStore().mats[1], null);
  assert.deepEqual(at.seen.lists.at(-1).taken, [1]);
  at.ui().onTakeBack(1);
  assert.equal(loadStore().mats[1].toys.length, 1);
  at.ui().onEmpty(1);
  at.ui().onOpen(3);
  at.ui().onBack();
  assert.deepEqual(at.seen.lists.at(-1).taken, []);
});

test('a kept mat is there on the next visit, and can be changed', () => {
  const first = setUp();
  first.ui().onOpen(5);
  first.tap(['train', 0, 0]);
  first.make.close();
  assert.deepEqual(first.back.kinds(), []);
  const next = setUp({ keep: first.browser });
  assert.equal(next.seen.lists.at(-1).mats[5].toys[0].kind, 'train');
  next.ui().onOpen(5);
  next.tap(['bin', 0, 0]);
  assert.equal(loadStore().mats[5], null, 'the last toy taken away empties the place');
});

test('the larger mat keeps its toys, and today’s time is told while a mat is made', () => {
  const at = setUp();
  at.ui().onOpen(0);
  at.tap(['robot', 0, 0]);
  at.ui().onResize();
  assert.deepEqual([loadStore().mats[0].cols, loadStore().mats[0].rows], [5, 6]);
  at.make.timeUp();
  assert.equal(at.said(), 'make.lastOne');
});

test('with today’s time used up no other mat opens', () => {
  const at = setUp();
  at.seen.tired = true;
  at.ui().onOpen(0);
  assert.equal(at.make.running, false);
  assert.equal(at.seen.editors.length, 0);
  at.seen.refused[0]();
  assert.equal(at.make.running, true, 'after a grown-up has added time');
});
