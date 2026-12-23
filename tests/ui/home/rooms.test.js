/** The rooms screen with pages of five sets (docs/level-plan.md, L6). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerMessages, setLocale } from '../../../src/i18n/index.js';
import messages from '../../../src/ui/home/messages.js';
import { createRooms } from '../../../src/ui/home/rooms.js';
import { installBrowser } from '../../app/fake-browser.js';
import { ALL_LEVELS } from '../../helpers/all-levels.js';

registerMessages('home', messages);
setLocale('en');

const upTo = (count) => Array.from({ length: count }, (_, i) => i + 1);

/** The rooms of a game of `count` levels, with these solved. */
function open(count, solved = []) {
  const browser = installBrowser();
  const played = [];
  const callbacks = {
    getState: () => ({ levels: ALL_LEVELS.slice(0, count), solved }),
    onPlay: (id) => played.push(id),
  };
  const rooms = createRooms({ callbacks, back: browser.document.createElement('button') });
  browser.document.body.append(rooms.node);
  const all = () => [...rooms.node.walk()];
  const withClass = (name) => all().filter((node) => String(node.className).split(' ').includes(name));
  const keys = (name) => withClass(name).map((node) => node.getAttribute('data-key'));
  /** An event on a tab, as the list of tabs hears it from a real page. */
  const onTab = (key, type, detail) => {
    const tab = browser.find(key);
    withClass('home-tabs')[0].dispatch(type, { target: { closest: () => tab }, ...detail });
  };
  return {
    browser, rooms, played, withClass,
    choose: (key) => onTab(key, 'click'),
    arrowKey: (from, key) => onTab(from, 'keydown', { key }),
    tabs: () => keys('home-tab'),
    levels: () => keys('home-level'),
    name: () => all().find((node) => node.tagName === 'H2').textContent,
    selected: () => withClass('home-tab').find((node) => node.getAttribute('aria-selected') === 'true'),
    press: (key) => browser.find(key).click(),
    off: (key) => browser.find(key).classList.contains('is-off'),
  };
}

const tabsOf = (first) => Array.from({ length: 5 }, (_, i) => `room-${first + i}`);

test('one page: five tabs and no arrows, as before', () => {
  const at = open(40, upTo(12));
  assert.deepEqual(at.tabs(), tabsOf(1));
  assert.equal(at.withClass('home-page').length, 0);
  assert.equal(at.name(), 'Bathroom');
  assert.equal(at.rooms.focus.getAttribute('data-key'), 'room-2');
});

test('a save with 40 solved opens page 2 at level 41', () => {
  const at = open(80, upTo(40));
  assert.deepEqual(at.tabs(), tabsOf(6));
  assert.equal(at.name(), 'Pond');
  assert.deepEqual(at.levels(), upTo(8).map((n) => `level-${40 + n}`));
  at.press('level-41');
  assert.deepEqual(at.played, [41]);
  assert.equal(at.off('page-back'), false);
  assert.equal(at.off('page-next'), true, 'no third page yet');
});

test('the arrows turn the pages, to the set with Next where it is', () => {
  const at = open(200, upTo(43));
  assert.equal(at.name(), 'Pond');
  at.press('page-back');
  assert.deepEqual(at.tabs(), tabsOf(1));
  assert.equal(at.name(), 'Playroom');
  assert.equal(at.off('page-back'), true);
  // The arrow that was pressed is gone: the focus moves to the tab.
  assert.equal(at.browser.document.activeElement, at.selected());
  at.press('page-next');
  assert.equal(at.name(), 'Pond');
  at.press('page-next');
  assert.deepEqual(at.tabs(), tabsOf(11));
  assert.equal(at.name(), 'Kitchen 2');
  assert.equal(at.selected().getAttribute('data-key'), 'room-11');
});

test('a room that comes back has its name with a number', () => {
  const at = open(200, upTo(160));
  assert.deepEqual(at.tabs(), tabsOf(21));
  assert.equal(at.name(), 'Toy shop 2');
  at.choose('room-25');
  assert.equal(at.name(), 'Attic 3');
  assert.deepEqual(at.levels().at(-1), 'level-200');
});

test('tabs of a new page are chosen with a tap and with the keyboard', () => {
  const at = open(80, upTo(40));
  at.choose('room-8');
  assert.equal(at.name(), 'Clockmaker');
  assert.equal(at.selected().getAttribute('data-key'), 'room-8');
  at.arrowKey('room-8', 'ArrowRight');
  assert.equal(at.selected().getAttribute('data-key'), 'room-9');
  assert.equal(at.name(), 'Bathroom 2');
});

test('with everything solved the rooms open on the first page', () => {
  const at = open(80, upTo(80));
  assert.deepEqual(at.tabs(), tabsOf(1));
});

test('mats of one’s own open from the moment level 8 is solved', () => {
  assert.equal(open(80, upTo(7)).browser.find('mats'), null);
  assert.ok(open(80, upTo(8)).browser.find('mats'));
});
