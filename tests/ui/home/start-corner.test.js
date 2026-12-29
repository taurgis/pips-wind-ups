/** A tap in Pip's corner of the start screen: what it hits winds up, and is heard. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHome } from '../../../src/ui/home/index.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';

function open({ hit = null, calm = false } = {}) {
  const browser = installBrowser();
  if (calm) browser.document.documentElement.classList.add('calm');
  const seen = { shown: null, dances: [], sounds: [] };
  const home = createHome(browser.document.body, {
    getState: () => ({
      solved: [], muted: false, soundChosen: true, updateReady: false, evening: false,
      levels: [{ id: 1, room: 1 }], shelf: { rooms: [], moments: [], before: [], newest: null },
    }),
    onSfx: (name, detail) => seen.sounds.push([name, detail?.kind]),
    createShelfView(element) {
      element.getBoundingClientRect = () => ({ left: 0, top: 0 });
      return {
        showPip: (toys) => { seen.shown = toys; },
        show() {}, resize() {}, update() {}, dispose() {}, setCalm() {},
        pick: () => hit,
        floor: 100,
        lively: false,
        dance: (key) => seen.dances.push(key),
      };
    },
  });
  home.open('start');
  // Pip's part of the screen takes the tap; the canvas lies behind the whole page.
  const stageArea = [...browser.document.body.walk()].find((node) => node.className === 'home-stage');
  const tap = () => stageArea.onclick({ clientX: 0, clientY: 0 });
  return { seen, tap, home };
}

test('the start screen shows Pip with three toys', () => {
  const { seen, home } = open();
  assert.deepEqual(seen.shown.map((toy) => toy.kind), ['robot', 'mouse', 'train']);
  home.close();
});

test('a tap on a toy winds it up, with its own voice', () => {
  const { seen, tap, home } = open({ hit: 'start:mouse' });
  tap();
  assert.deepEqual(seen.dances, ['start:mouse']);
  assert.deepEqual(seen.sounds, [['wind', 'mouse']]);
  home.close();
});

for (const calm of [false, true]) {
  test(`Pip is heard when he is tapped${calm ? ', also with calm motion' : ''}`, () => {
    const { seen, tap, home } = open({ calm });
    tap();
    assert.deepEqual(seen.dances, [undefined]);
    assert.deepEqual(seen.sounds, [['wind', undefined]]);
    home.close();
  });
}
