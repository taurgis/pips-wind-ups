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

test('opening the grown-ups corner by name asks the sum too', async () => {
  const ui = setUp();
  ui.settings.open('grownups');
  assert.ok(ui.gateOpen());
  assert.equal(ui.find('crash'), null);
  await ui.back();
  assert.ok(ui.find('language'));
  assert.equal(ui.find('crash'), null);
});

test('after the sum the switch is there, off, and says what is sent', () => {
  const ui = setUp();
  ui.settings.open('settings');
  ui.enterCorner();
  assert.equal(ui.find('crash').getAttribute('aria-checked'), 'false');
  assert.match(ui.text(), /sends Sentry what went wrong/);
  ui.press('crash');
  assert.deepEqual(ui.app.changes.at(-1), { crashReports: true, crashPromptDismissed: true });
  assert.equal(ui.find('crash').getAttribute('aria-checked'), 'true');
});

test('a build that cannot send has no switch', () => {
  const ui = setUp({ crash: false });
  ui.settings.open('settings');
  ui.enterCorner();
  assert.equal(ui.find('crash'), null);
  assert.ok(ui.find('backup'));
});

test('the pass is not remembered: leaving the corner asks again', async () => {
  const ui = setUp();
  ui.settings.open('settings');
  ui.enterCorner();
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
  ui.enterCorner();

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
