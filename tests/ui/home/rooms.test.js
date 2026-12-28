/** The rooms screen: Pip's house with a storey for each set, and the levels of one room. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { registerMessages, setLocale } from '../../../src/i18n/index.js';
import { SETS } from '../../../src/shared/campaign.js';
import messages from '../../../src/ui/home/messages.js';
import { createRooms } from '../../../src/ui/home/rooms.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';
import { ALL_LEVELS } from '../../helpers/all-levels.js';
import { root } from '../../helpers/files.mjs';

registerMessages('home', messages);
setLocale('en');

const upTo = (count) => Array.from({ length: count }, (_, i) => i + 1);

/** The rooms of a game of `count` levels, with these solved. */
function open(count, solved = [], shelf = undefined) {
  const browser = installBrowser();
  const played = [];
  const layers = [];
  const callbacks = {
    getState: () => ({ levels: ALL_LEVELS.slice(0, count), solved, shelf }),
    onPlay: (id) => played.push(id),
    onSfx() {},
    onLayer(kind, onBack) {
      const layer = { kind, onBack };
      layers.push(layer);
      return () => layers.splice(layers.indexOf(layer), 1);
    },
  };
  const back = browser.document.createElement('button');
  back.setAttribute('data-key', 'back');
  const rooms = createRooms({ callbacks, back });
  browser.document.body.append(rooms.node);
  const withClass = (name) => [...rooms.node.walk()]
    .filter((node) => String(node.getAttribute?.('class') || node.className).split(' ').includes(name));
  return {
    browser, rooms, played, layers, withClass,
    press: (key) => browser.find(key).click(),
    keys: (name) => withClass(name).map((node) => node.getAttribute('data-key')),
    title: () => [...rooms.node.walk()].find((node) => node.tagName === 'H1').textContent,
  };
}

test('a storey for every set, the first at the bottom, and a stop in each room that can be played', () => {
  const at = open(200, upTo(43));
  const storeys = at.withClass('home-storey');
  assert.equal(storeys.length, 25);
  assert.deepEqual([0, 5, 10].map((i) => storeys[i].getAttribute('aria-label')), ['Playroom', 'Pond', 'Kitchen 2']);
  assert.deepEqual(at.keys('home-stop'), upTo(6).map((set) => `room-${set}`));
  assert.deepEqual(storeys.map((storey) => storey.classList.contains('is-dark')), storeys.map((_, i) => i > 5));
});

test('Pip waits in the room of the next level, which gets the focus', () => {
  const at = open(200, upTo(43));
  assert.equal(at.withClass('home-pip').length, 1);
  assert.deepEqual(at.keys('is-here'), ['room-6']);
  assert.equal(at.rooms.draw().getAttribute('data-key'), 'room-6');
});

test('with everything solved Pip is in the last room, and the track ends there', () => {
  const at = open(200, upTo(200));
  assert.equal(at.rooms.draw().getAttribute('data-key'), 'room-25');
  assert.equal(at.withClass('is-dark').length, 0);
  assert.equal(at.withClass('home-hole').length, 24);
});

test('the track shines past every tidied room', () => {
  const lit = (solved) => open(200, solved).withClass('is-lit').length;
  assert.equal(lit([]), 0);
  // The garden, up to the first stop and on through the ceiling, then to the second stop.
  assert.equal(lit(upTo(8)), 4);
});

test('a stop says its levels, its room and whether it is tidied; a tidied room shows its toy', () => {
  const at = open(200, upTo(9), { rooms: [{ set: 1, key: 'toy-set:1', kind: 'robot', color: 0 }] });
  assert.equal(at.browser.find('room-1').getAttribute('aria-label'), '1–8, Playroom, Level 1–8, done');
  assert.equal(at.browser.find('room-2').getAttribute('aria-label'), '9–16, Bathroom');
  assert.equal(at.withClass('toy-picture').length, 1);
});

test('a tap on a stop shows the levels of that room, and back leads to the house', () => {
  const at = open(200, upTo(40));
  at.press('room-6');
  assert.equal(at.title(), 'Pond');
  assert.deepEqual(at.keys('home-level'), upTo(8).map((n) => `level-${40 + n}`));
  assert.deepEqual(at.layers.map((layer) => layer.kind), ['room']);
  at.press('level-41');
  assert.deepEqual(at.played, [41]);
  assert.equal(at.rooms.back(), true);
  assert.equal(at.title(), 'Rooms');
  assert.deepEqual(at.layers, []);
  assert.equal(at.browser.document.activeElement, at.browser.find('room-6'));
  assert.equal(at.rooms.back(), false, 'from the house to the start screen');
});

test('the device’s back button closes the room too, and leaving takes it off that button', () => {
  const at = open(200, upTo(40));
  at.press('room-1');
  at.layers.pop().onBack();
  assert.equal(at.title(), 'Rooms');
  at.press('room-2');
  at.rooms.close();
  assert.deepEqual(at.layers, []);
});

test('a room that comes back has its name with a number, and other light', () => {
  const at = open(200, upTo(200));
  const [day, evening, morning] = [1, 7, 18].map((set) => at.withClass('home-storey')[set - 1]);
  assert.deepEqual([day, evening, morning].map((one) => one.getAttribute('aria-label')), ['Playroom', 'Playroom 2', 'Playroom 3']);
  assert.deepEqual([evening.classList.contains('is-evening'), morning.classList.contains('is-morning')], [true, true]);
  at.press('room-25');
  assert.equal(at.title(), 'Attic 3');
  assert.equal(at.keys('home-level').at(-1), 'level-200');
});

test('every room has its picture', () => {
  const folder = join(root, 'src/ui/home/places');
  const sheet = readFileSync(join(folder, 'places.css'), 'utf8');
  const storeys = open(200).withClass('home-storey');
  const names = storeys.map((storey) => /walk-at--(\w+)/.exec(storey.className)[1]);
  assert.equal(new Set(names).size, new Set(SETS.map(({ room }) => room)).size);
  for (const name of new Set(names)) {
    assert.ok(sheet.includes(`.walk-at--${name}::before`), name);
    assert.ok(existsSync(join(folder, `${name}.webp`)), name);
  }
});

test('mats of one’s own open from the moment level 8 is solved', () => {
  assert.equal(open(80, upTo(7)).browser.find('mats'), null);
  assert.ok(open(80, upTo(8)).browser.find('mats'));
});
