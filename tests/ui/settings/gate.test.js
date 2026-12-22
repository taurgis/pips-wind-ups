/** Nothing that changes a rule or sends data is within reach without the sum. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { LOCALE_IDS } from '../../../src/i18n/locale-list.js';
import { setUp } from './harness.js';

const reachable = (ui) => ui.all().map((node) => node.getAttribute('data-key')).filter(Boolean);
const FIRST_PAGE = ['sound', 'readAloud', 'volume', 'calm', 'leftHanded', 'language', 'grownups'];

test('the crash switch cannot be reached without the sum', async () => {
  const ui = setUp();
  ui.settings.open('settings');

  // Everything a child can press is listed here; only `grownups` leads further.
  assert.deepEqual(reachable(ui), FIRST_PAGE);
  for (const key of ['sound', 'readAloud', 'calm', 'leftHanded']) ui.press(key);
  assert.deepEqual(reachable(ui), FIRST_PAGE);
  // The volume page leads nowhere further.
  ui.press('volume');
  assert.deepEqual(reachable(ui), ['back', 'vol-master', 'vol-music', 'vol-sfx']);
  ui.press('back');
  for (const id of LOCALE_IDS) {
    ui.press('language');
    assert.deepEqual(reachable(ui), ['back', ...LOCALE_IDS.map((other) => `lang-${other}`)]);
    ui.press(`lang-${id}`);
    assert.deepEqual(reachable(ui), FIRST_PAGE);
  }
  assert.ok(ui.app.changes.every((patch) => !('crashReports' in patch) && !('parental' in patch)));

  ui.press('grownups');
  assert.ok(ui.gateOpen());
  assert.equal(ui.dialogs(), 1, 'the sum stands alone, not over another dialog');
  assert.equal(ui.find('crash'), null);

  ui.answer('1');
  assert.ok(ui.gateOpen(), 'a wrong answer asks again');
  assert.equal(ui.find('crash'), null);

  await ui.escape();
  assert.ok(!ui.gateOpen());
  assert.ok(ui.find('language'), 'back at the first page');
  assert.equal(ui.find('crash'), null);
});

test('opening the grown-ups corner by name asks the sum too', () => {
  const ui = setUp();
  ui.settings.open('grownups');
  assert.ok(ui.gateOpen());
  assert.equal(ui.dialogs(), 1);
  assert.deepEqual(reachable(ui).filter((key) => !key.startsWith('gate-')), []);
});

for (const [way, leave] of [['the back button', (ui) => ui.back()], ['Escape', (ui) => ui.escape()]]) {
  test(`closing a sum that was asked for alone, by ${way}, leaves nothing open`, async () => {
    const ui = setUp();
    ui.settings.open('grownups');
    await leave(ui);
    assert.equal(ui.dialogs(), 0);
    assert.equal(ui.app.closed, 1);
    assert.equal(ui.app.layers.length, 0);
  });
}

test('the sum can lead straight to one part', () => {
  const ui = setUp();
  ui.settings.open('grownups', { part: 'about' });
  ui.answerRight();
  assert.equal(ui.find('tab-about').getAttribute('aria-selected'), 'true');
  assert.equal(ui.find('crash').getAttribute('aria-checked'), 'false');
});

test('not one of the five parts, nor the volume page, shows anything for grown-ups without the sum', () => {
  const ui = setUp();
  ui.settings.open('settings');
  ui.press('volume');
  const grownUp = () => reachable(ui).filter((key) => /^(tab-|limit|break|quality|crash|backup|restore|reset|extra|licenses)/.test(key));
  assert.deepEqual(grownUp(), []);
  ui.press('back');
  ui.press('grownups');
  assert.deepEqual(grownUp(), []);
  ui.answer('1');
  assert.deepEqual(grownUp(), []);
});

test('after the sum the switch is there, off, and says what is sent', () => {
  const ui = setUp();
  ui.settings.open('settings');
  ui.enterCorner('about');
  assert.equal(ui.find('crash').getAttribute('aria-checked'), 'false');
  assert.match(ui.text(), /sends Sentry what went wrong/);
  ui.press('crash');
  assert.deepEqual(ui.app.changes.at(-1), { crashReports: true, crashPromptDismissed: true });
  assert.equal(ui.find('crash').getAttribute('aria-checked'), 'true');
});

test('a build that cannot send has no switch', () => {
  const ui = setUp({ crash: false });
  ui.settings.open('settings');
  ui.enterCorner('about');
  assert.equal(ui.find('crash'), null);
  assert.ok(ui.find('licenses'));
});

test('the pass is not remembered: leaving the corner asks again', async () => {
  const ui = setUp();
  ui.settings.open('settings');
  ui.enterCorner('about');
  await ui.back();
  assert.equal(ui.find('crash'), null);
  ui.press('grownups');
  assert.ok(ui.gateOpen());
  await ui.escape();
  ui.settings.close();
  ui.settings.open('settings');
  ui.press('grownups');
  assert.ok(ui.gateOpen());
});

test('starting again needs the sum a second time and then a yes', async () => {
  const ui = setUp();
  ui.settings.open('settings');
  ui.enterCorner('saves');

  ui.press('reset');
  assert.ok(ui.gateOpen());
  await ui.back();
  assert.ok(ui.find('reset'), 'no answer: still in the corner');
  assert.equal(ui.find('reset-yes'), null);

  ui.press('reset');
  ui.answerRight();
  assert.equal(ui.app.resets, 0);
  ui.press('reset-no');
  assert.equal(ui.app.resets, 0);

  ui.press('reset');
  ui.answerRight();
  ui.press('reset-yes');
  assert.equal(ui.app.resets, 1);
  assert.match(ui.text(), /The progress is erased/);
});
