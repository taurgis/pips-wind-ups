/** The shelf as a page: what stands on it, the tap on a toy, and the toys from before. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { shelfPage } from '../../../src/app/shelf.js';
import { registerMessages } from '../../../src/i18n/index.js';
import messages from '../../../src/ui/home/messages.js';
import { createShelf } from '../../../src/ui/home/shelf.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';

registerMessages('home', messages);

const upTo = (count) => Array.from({ length: count }, (_, i) => i + 1);

/** @param {Object} [patch] to a save with nothing in it */
function open(patch = {}, { voice = false } = {}) {
  const browser = installBrowser();
  const seen = { dances: [], sounds: [], read: [], layers: [], places: null };
  const page = shelfPage({ solved: [], feats: [], kept: [], newest: null, ...patch });
  const told = (toy) => ({ ...toy, line: `for ${toy.key}` });
  const callbacks = {
    getState: () => ({ shelf: { ...page, rooms: page.rooms.map(told), moments: page.moments.map(told) } }),
    onSfx: (name) => seen.sounds.push(name),
    onReadAloud: (text) => seen.read.push(text),
    canReadAloud: () => voice,
    onLayer(kind) {
      seen.layers.push(kind);
      return () => seen.layers.splice(seen.layers.indexOf(kind), 1);
    },
  };
  const back = browser.document.createElement('button');
  const stage = {
    mount(_parent, setup) {
      setup({ show: (places) => { seen.places = places; } });
      return null;
    },
    dance: (key) => seen.dances.push(key),
  };
  const shelf = createShelf({ callbacks, back, stage });
  browser.document.body.append(shelf.node);
  shelf.draw();
  /** Every place a toy or Pip stands. */
  const spots = () => {
    for (const node of shelf.node.walk()) node.getBoundingClientRect = () => ({ left: 0, top: 0, width: 50, height: 50 });
    return seen.places();
  };
  const all = () => [...shelf.node.walk()];
  const withClass = (name) => all().filter((node) => node.className.split(' ').includes(name));
  const drawings = () => all().filter((node) => node.getAttribute('class') === 'toy-picture').length;
  return { browser, shelf, seen, spots, withClass, drawings };
}

test('an empty shelf: one plank with the niche of the first room, Pip, and nothing about a toy to earn', () => {
  const { browser, spots, withClass, seen, drawings } = open();
  assert.equal(withClass('home-plank').length, 1);
  assert.deepEqual(spots().map((spot) => spot.key), ['pip']);
  assert.equal(browser.find('before'), null);
  assert.equal(withClass('home-place--toy').length, 0);
  assert.equal(browser.find('next').getAttribute('aria-label'), 'Speelkamer');
  assert.equal(drawings(), 0);
  assert.deepEqual(seen.dances, []);
});

test('tidied rooms above with the picture of their room, clever moments below with what the child did', () => {
  const { spots, withClass, seen } = open({ solved: upTo(16), feats: ['think', 'again'], newest: { feat: 'again' } });
  assert.deepEqual(spots().map((spot) => spot.key), ['set:1', 'set:2', 'think', 'again']);
  assert.equal(withClass('home-plank').length, 1, 'a plank only where something stands');
  assert.equal(withClass('home-plate').length, 2);
  assert.equal(withClass('home-moment').length, 2);
  assert.equal(withClass('sign--think').length, 1);
  assert.deepEqual(withClass('home-did').map((node) => node.textContent), ['for think', 'for again']);
  assert.equal(withClass('is-newest').length, 1);
  assert.deepEqual(seen.dances, ['again'], 'the toy earned last dances');
  assert.deepEqual(seen.sounds, [], 'quietly: the button that led here has its sound');
});

test('after the last tidied room comes the niche of the next one, which says only which room that is', () => {
  const { browser, seen, withClass } = open({ solved: upTo(48) });
  const niche = browser.find('next');
  assert.equal(niche.getAttribute('aria-label'), 'Speelkamer 2');
  assert.equal([...niche.walk()].filter((node) => node.getAttribute('class') === 'toy-picture').length, 0, 'no toy is promised');
  niche.click();
  assert.equal(withClass('home-line')[0].hidden, false);
  assert.deepEqual(seen.sounds, []);
});

test('a full shelf has five planks of rooms, eight moments and no niche to fill', () => {
  const solved = upTo(200);
  const feats = ['own', 'jack', 'hush', 'parade', 'wish', 'plan', 'think', 'again'];
  const { browser, spots, withClass } = open({ solved, feats });
  assert.equal(spots().length, 33);
  assert.equal(withClass('home-plank').length, 5);
  assert.equal(withClass('home-moment').length, 8);
  assert.equal(browser.find('next'), null);
});

test('every place of a toy also holds its drawing, for where the canvas cannot draw', () => {
  const { browser, spots, drawings } = open({ solved: upTo(200), kept: upTo(40), feats: ['think'] });
  assert.equal(drawings(), spots().length);
  browser.find('before').click();
  assert.equal(drawings(), 40);
});

test('what a clever moment was for is read aloud on a tap, where the device can', () => {
  const { browser, seen } = open({ feats: ['think'] }, { voice: true });
  browser.find('read-think').click();
  assert.deepEqual(seen.read, ['for think']);
  assert.equal(open({ feats: ['think'] }).browser.find('read-think'), null);
});

test('a tap winds a toy up and shows its line', () => {
  const { browser, seen, withClass } = open({ solved: upTo(8) });
  const line = withClass('home-line')[0];
  assert.equal(line.hidden, true);
  browser.find('toy-set:1').click();
  assert.deepEqual(seen.dances, ['set:1']);
  assert.deepEqual(seen.sounds, ['wind']);
  assert.equal(line.hidden, false);
  assert.equal([...line.walk()].map((node) => node.textContent).join(''), 'for set:1');
});

test('the toys from before are one step further, and back comes to the shelf again', () => {
  const { browser, shelf, seen, spots, withClass } = open({ solved: upTo(12), kept: upTo(12) });
  assert.deepEqual(spots().slice(-4).map((spot) => spot.key), ['level:9', 'level:10', 'level:11', 'level:12']);
  assert.equal(shelf.back(), false, 'on the shelf itself, back leaves the shelf');
  browser.find('before').click();
  assert.equal(withClass('home-board').length, 5);
  assert.equal(withClass('home-place').length, 40);
  assert.equal(withClass('home-place--toy').length, 12);
  assert.deepEqual(spots().map((spot) => spot.key), upTo(12).map((id) => `level:${id}`));
  assert.deepEqual(seen.layers, ['before'], 'the device’s back button knows');
  assert.equal(shelf.back(), true);
  assert.deepEqual(seen.layers, []);
  assert.equal(withClass('home-board').length, 0);
});

test('leaving the shelf takes the page of before off the back button', () => {
  const { browser, shelf, seen } = open({ solved: upTo(2), kept: upTo(2) });
  browser.find('before').click();
  shelf.close();
  assert.deepEqual(seen.layers, []);
});
