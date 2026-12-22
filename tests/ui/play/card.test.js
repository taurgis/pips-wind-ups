/** The card after a level: what an ordinary level shows, and what an achievement adds. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerMessages, setLocale } from '../../../src/i18n/index.js';
import '../../../src/ui/base/register.js';
import { createCard } from '../../../src/ui/play/card.js';
import messages from '../../../src/ui/play/messages.js';
import { installBrowser } from '../../app/fake-browser.js';

registerMessages('play', messages);

/** @param {Object} [result] what differs from an ordinary level */
function card(result = {}, { read = false } = {}) {
  const browser = installBrowser();
  setLocale('en');
  const said = [];
  /** The sums that were asked for, and what a right answer runs. */
  const asked = [];
  const changed = [];
  const { node, primary } = createCard(
    { earned: null, prize: null, isNew: true, last: false, rest: null, ...result },
    {
      canReadAloud: () => read, onReadAloud: (text) => said.push(text), onMoreTime: (granted) => asked.push(granted),
      onNext() {}, onAgain() {}, onHome() {}, onShelf() {},
    },
    (next) => changed.push(next),
  );
  browser.document.body.append(node);
  const shown = () => [...node.walk()].map((child) => child.textContent).filter(Boolean);
  return { browser, node, primary, texts: shown(), shown, said, asked, changed };
}

const prize = (line, nextRoom = null) => ({ picture: null, line, nextRoom });
const drawing = (node) => [...node.walk()].map((child) => child.getAttribute?.('class') ?? '').join(' ');

test('an ordinary level: a cheer, Next and Again, and no toy', () => {
  const { browser, texts, primary } = card();
  assert.ok(texts.includes('Hooray!'));
  assert.equal(browser.byClass('play-earned'), null);
  assert.equal(primary.getAttribute('data-key'), 'next');
  assert.ok(browser.find('again'));
});

test('a clever moment: its title, its line and its small picture', () => {
  const { browser, texts, node } = card({ earned: { feat: 'plan' }, prize: prize('play.earned.line.plan') });
  assert.ok(texts.includes('Well thought out!'));
  assert.ok(texts.includes('Tricky mat, never stuck!'));
  assert.ok(browser.byClass('sign--plan'));
  assert.match(drawing(node), /sign-icon--dots3.*sign-icon--check/);
});

test('going on after a dead end has its own title', () => {
  assert.ok(card({ earned: { feat: 'again' }, prize: prize('play.earned.line.again') }).texts.includes('You kept going!'));
});

test('a tidied room: its title and line, no small picture, and Next with the room that comes', () => {
  const { browser, texts, primary } = card({ earned: { set: 1 }, prize: prize('play.earned.done.1', 2) });
  assert.ok(texts.includes('Room tidied up!'));
  assert.ok(texts.includes('The playroom is done!'));
  assert.equal(browser.byClass('sign'), null);
  assert.match(drawing(primary), /play-icon--room2/);
});

test('the line is read aloud by a tap on it, where the device can', () => {
  const at = card({ earned: { feat: 'think' }, prize: prize('play.earned.line.think') }, { read: true });
  at.browser.find('read-line').click();
  assert.deepEqual(at.said, ['You looked ahead, never stuck!']);
});

test('a day that is used up: the toy that was earned, the way home, more time and no Again', () => {
  const { browser, texts, primary } = card({ rest: 'limit', earned: { feat: 'think' }, prize: prize('play.earned.line.think') });
  assert.ok(browser.byClass('play-earned'));
  assert.ok(browser.byClass('play-rest--limit'));
  assert.ok(texts.includes('Pip is tired. Rest now.'));
  assert.equal(primary.getAttribute('data-key'), 'home');
  assert.equal(browser.find('again'), null);
  assert.ok(browser.find('more-time'));
});

test('a break is a nudge: its own words and drawing, and Next and Again as always', () => {
  const { browser, texts, primary, node } = card({ rest: 'break' }, { read: true });
  assert.ok(texts.includes('Stretch and drink some water!'));
  assert.match(drawing(node), /play-icon--water/);
  assert.equal(primary.getAttribute('data-key'), 'next');
  assert.ok(browser.find('again'));
  assert.equal(browser.find('more-time'), null);
});

test('more time brings Next back on the same card, after the sum only', () => {
  const at = card({ rest: 'limit', earned: { set: 1 }, prize: prize('play.earned.done.1', 2) });
  const toy = at.browser.byClass('play-earned');
  at.browser.find('more-time').click();
  assert.equal(at.asked.length, 1);
  assert.equal(at.browser.find('next'), null, 'no answer yet, so nothing changed');
  at.asked[0]();
  assert.ok(at.shown().includes('Added 15 minutes. Have fun!'));
  assert.equal(at.browser.byClass('play-rest'), null);
  assert.equal(at.browser.find('home'), null);
  assert.equal(at.browser.find('more-time'), null);
  assert.ok(at.browser.find('again'));
  assert.equal(at.changed[0], at.browser.find('next'));
  assert.match(drawing(at.changed[0]), /play-icon--room2/);
  assert.equal(at.browser.byClass('play-earned'), toy, 'the toy stays where it is');
});

test('after the last level the way goes to the shelf', () => {
  const { primary, texts } = card({ last: true });
  assert.equal(primary.getAttribute('data-key'), 'shelf');
  assert.ok(texts.includes('All the toys are away!'));
});
