/** The settings open with this game's own switch; the dialog itself is pips-engine's. */
import test from 'node:test';
import assert from 'node:assert/strict';
import messages from '../../../src/ui/settings/messages.js';
import { setUp } from './harness.js';

test('accessibility holds the extra switch of this game, and a switch reaches the game', () => {
  const ui = setUp();
  ui.settings.open('settings');
  ui.enterCorner('access');
  const switches = ui.all().filter((node) => node.getAttribute('role') === 'switch').map((node) => node.getAttribute('data-key'));
  assert.deepEqual(switches, ['extraClear', 'sound', 'readAloud', 'calm', 'leftHanded']);
  ui.press('extraClear');
  assert.equal(ui.app.save.extraClear, true);
  ui.press('tab-saves');
  ui.press('reset');
  ui.answerRight();
  assert.ok(ui.text().includes(messages.en.resetQuestion));
});
