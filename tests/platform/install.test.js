/** How the game can be put on a device, and that Chrome never asks a child by itself. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createInstall } from '../../src/platform/install.js';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 Version/26.0 Mobile/15E148 Safari/604.1';
const ANDROID = 'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36';

function browser({ userAgent = ANDROID, platform = 'Linux armv8l', touch = 5, display = 'browser', standalone, worker = null } = {}) {
  const listeners = {};
  const win = {
    addEventListener: (type, listener) => { listeners[type] = listener; },
    matchMedia: (query) => ({ matches: query === `(display-mode: ${display})` }),
  };
  const nav = { userAgent, platform, maxTouchPoints: touch, standalone, ...(worker ? { serviceWorker: { ready: worker } } : {}) };
  const install = createInstall({ win, nav });
  let changes = 0;
  install.onChange(() => { changes += 1; });
  return { install, fire: (type, event = {}) => listeners[type](event), changes: () => changes };
}

function offer({ fails = false } = {}) {
  const seen = { prevented: 0, asked: 0 };
  const event = {
    preventDefault: () => { seen.prevented += 1; },
    prompt: async () => {
      seen.asked += 1;
      if (fails) throw new Error('not allowed');
    },
    userChoice: Promise.resolve({ outcome: 'dismissed' }),
  };
  return { seen, event };
}

test('the browser’s offer is held back and kept for the corner', async () => {
  const at = browser();
  assert.equal(at.install.way(), 'browser');
  const { seen, event } = offer();
  at.fire('beforeinstallprompt', event);
  assert.equal(seen.prevented, 1);
  assert.equal(seen.asked, 0, 'nothing is asked by itself');
  assert.equal(at.install.way(), 'prompt');
  assert.equal(at.changes(), 1);

  const first = at.install.ask();
  assert.equal(seen.asked, 1, 'asked within the tap itself');
  await first;
  assert.equal(at.install.way(), 'browser', 'an offer works once');
  await at.install.ask();
  assert.equal(seen.asked, 1);
});

test('a question that the browser refuses leaves the other way', async (context) => {
  context.mock.method(console, 'warn', () => {});
  const at = browser();
  at.fire('beforeinstallprompt', offer({ fails: true }).event);
  await at.install.ask();
  assert.equal(at.install.way(), 'browser');
  assert.equal(at.changes(), 2);
});

test('after installing, nothing more is offered', () => {
  const at = browser();
  at.fire('beforeinstallprompt', offer().event);
  at.fire('appinstalled');
  assert.equal(at.install.way(), 'installed');
});

test('an iPhone, and an iPad that calls itself a Mac, get the steps; a Mac does not', () => {
  assert.equal(browser({ userAgent: IPHONE, platform: 'iPhone' }).install.way(), 'ios');
  const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/26.0 Safari/605.1.15';
  assert.equal(browser({ userAgent: mac, platform: 'MacIntel', touch: 5 }).install.way(), 'ios');
  assert.equal(browser({ userAgent: mac, platform: 'MacIntel', touch: 0 }).install.way(), 'browser');
});

test('opened as an app, it is installed', () => {
  assert.equal(browser({ display: 'standalone' }).install.way(), 'installed');
  assert.equal(browser({ display: 'minimal-ui' }).install.way(), 'installed');
  assert.equal(browser({ userAgent: IPHONE, standalone: true }).install.way(), 'installed');
});

test('ready without internet once a worker is active, and never without one', async () => {
  let activate;
  const worker = new Promise((resolve) => { activate = resolve; });
  const at = browser({ worker });
  assert.equal(at.install.offlineReady(), false);
  activate({});
  await worker;
  assert.equal(at.install.offlineReady(), true);
  assert.equal(at.changes(), 1);
  assert.equal(browser().install.offlineReady(), false);
});
