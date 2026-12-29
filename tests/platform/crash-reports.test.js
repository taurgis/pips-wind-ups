/** With this game's copy of Sentry: nothing leaves before an adult's yes. The rest is pips-engine's test. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCrashReports } from 'pips-engine/platform/shell.js';
import { crashReportsAvailable, setCrashReports } from '../../src/platform/crash-reports.js';

const DSN = 'https://publickey@o0.ingest.example/1';
const ORIGIN = 'https://taurgis.github.io';

/** Every way out of a page, replaced by one that only takes note. */
const requests = [];
globalThis.fetch = async (url, options) => {
  requests.push({ url: String(url), body: String(options?.body ?? '') });
  return new Response('{}', { status: 200 });
};
globalThis.XMLHttpRequest = class { open(_method, url) { requests.push({ url }); } send() {} };
globalThis.WebSocket = class { constructor(url) { requests.push({ url }); } };
Object.defineProperty(globalThis, 'navigator', {
  configurable: true,
  value: { onLine: true, userAgent: 'test', sendBeacon: (url) => requests.push({ url }) },
});

function fakeWindow() {
  const listeners = {};
  return {
    location: { origin: ORIGIN },
    addEventListener: (type, fn) => { listeners[type] = fn; },
    removeEventListener: (type) => { delete listeners[type]; },
    crash: (error) => listeners.error?.({ error, filename: `${ORIGIN}/pips-wind-ups/assets/a.js` }),
  };
}

test('a build without a DSN can turn nothing on', async () => {
  assert.equal(crashReportsAvailable(), false);
  assert.equal(await setCrashReports(true), false);
});

test('nothing leaves the app before an adult says yes', async () => {
  let loads = 0;
  const reports = createCrashReports({
    dsn: DSN,
    loadSdk: () => {
      loads += 1;
      return import('../../src/platform/crash-sdk.js');
    },
  });
  const target = fakeWindow();
  let invitations = 0;
  reports.watch({ target, onCrashWhileOff: () => { invitations += 1; } });
  target.crash(new TypeError('toy is undefined'));
  target.crash(new TypeError('again'));
  await reports.set(false);
  assert.equal(invitations, 1);
  assert.equal(loads, 0, 'the SDK is not even loaded');
  assert.deepEqual(requests, []);

  // The yes: the first crash is sent, which shows that the watch above works.
  assert.equal(await reports.set(true), true);
  const sdk = await import('../../src/platform/crash-sdk.js');
  await sdk.getClient().flush(2000);
  assert.equal(requests.length, 1);
  assert.match(requests[0].url, /^https:\/\/o0\.ingest\.example\/api\/1\/envelope\//);
  assert.match(requests[0].body, /toy is undefined/);
  assert.match(requests[0].body, /"ip_address":null/);
  assert.match(requests[0].body, /"infer_ip":"never"/);
  assert.doesNotMatch(requests[0].body, /userAgent|User-Agent|breadcrumbs/);

  await reports.set(false);
  sdk.captureException(new Error('after the no'));
  await sdk.getClient()?.flush(500);
  assert.equal(requests.length, 1, 'switched off means off');
});
