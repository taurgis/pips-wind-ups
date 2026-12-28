/** Sound off and Pip's bubble tapped: first an offer, then the sound and the line (ui/play/sound-offer.js). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerMessages, setLocale } from '../../../src/i18n/index.js';
import messages from '../../../src/ui/play/messages.js';
import { createSoundOffer } from '../../../src/ui/play/sound-offer.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';

registerMessages('play', messages);

function open({ read = false, silenced = true } = {}) {
  const browser = installBrowser();
  setLocale('en');
  const bubble = browser.document.createElement('button');
  browser.document.body.append(bubble);
  const calls = [];
  let muted = silenced;
  let time = 0;
  const offer = createSoundOffer({
    canReadAloud: () => read || (silenced && !muted),
    readingSilenced: () => muted,
    onReadAloud: (text) => calls.push(['read', text]),
    onSoundOn: () => { muted = false; calls.push(['sound']); },
    onPipSay: (text) => calls.push(['say', text]),
  }, () => time);
  bubble.append(offer.node);
  const later = (ms) => { time += ms; };
  const words = () => [...offer.node.walk()].map((node) => node.textContent).filter(Boolean).join('');
  return { offer, bubble, calls, later, words, show: (line) => offer.show(bubble, line) };
}

test('the first tap offers the sound and makes none, the next one puts it on and reads', () => {
  const at = open();
  assert.equal(at.show('Hello'), false);
  at.offer.tap('Hello', 'talk');
  assert.equal(at.show('Hello'), true);
  assert.equal(at.words(), 'Sound on');
  assert.deepEqual(at.calls, [['say', 'Hello']]);
  // A jumpy finger has not asked for it yet.
  at.later(200);
  at.offer.tap('Hello', 'talk');
  assert.ok(!at.calls.some(([name]) => name === 'sound'));
  at.later(600);
  at.offer.tap('Hello', 'talk');
  assert.deepEqual(at.calls.slice(-2), [['sound'], ['read', 'Hello']]);
  assert.equal(at.show('Hello'), false);
  assert.equal(at.words(), '');
});

test('the offer goes with its line', () => {
  const at = open();
  at.offer.tap('Hello');
  at.show('Hello');
  assert.equal(at.show('Another line'), false);
  assert.equal(at.words(), '');
});

test('where nothing is silenced there is no offer: a voice reads, and without one Pip chirps', () => {
  const reading = open({ read: true, silenced: false });
  reading.offer.tap('Hello');
  assert.equal(reading.show('Hello'), false);
  assert.deepEqual(reading.calls, [['read', 'Hello']]);
  const mute = open({ silenced: false });
  mute.offer.tap('Hello');
  mute.later(1000);
  mute.offer.tap('Hello');
  assert.equal(mute.show('Hello'), false);
  assert.deepEqual(mute.calls, [['say', 'Hello'], ['say', 'Hello']]);
});
