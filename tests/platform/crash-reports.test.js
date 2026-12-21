import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createCrashReports, crashReportsAvailable, isGameCrash, scrubEvent, setCrashReports,
} from '../../src/platform/crash-reports.js';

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

test('a build without a DSN can turn nothing on and listens to nothing', async () => {
  assert.equal(crashReportsAvailable(), false);
  assert.equal(await setCrashReports(true), false);
  const reports = createCrashReports();
  const target = { location: {}, addEventListener() { throw new Error('must not listen'); } };
  assert.doesNotThrow(() => reports.watch({ target }));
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

test('a no while the SDK is loading stops it, and a later yes still works', async () => {
  const started = [];
  let release;
  const reports = createCrashReports({
    dsn: DSN,
    loadSdk: () => new Promise((resolve) => {
      release = () => resolve({ init: (options) => started.push(options), captureException() {} });
    }),
  });
  const first = reports.set(true);
  await reports.set(false);
  release();
  assert.equal(await first, false);
  assert.equal(started.length, 0);
  const second = reports.set(true);
  release();
  assert.equal(await second, true);
  assert.equal(started.length, 1);
});

test('errors only: no personal data, tracing, replay, sessions or breadcrumbs', () => {
  const options = createCrashReports({ dsn: DSN }).options();
  const { userInfo, cookies, httpHeaders, urlQueryParams, stackFrameVariables } = options.dataCollection;
  assert.deepEqual([userInfo, cookies, httpHeaders, urlQueryParams, stackFrameVariables], [false, false, false, false, false]);
  assert.deepEqual(options.dataCollection.httpBodies, []);
  assert.equal('tracesSampleRate' in options, false);
  assert.equal('replaysSessionSampleRate' in options, false);
  assert.equal(options.maxBreadcrumbs, 0);
  assert.equal(options.beforeBreadcrumb(), null);
  assert.equal(options.beforeSend({ message: 'x' }), null, 'nothing is sent while off');
  const names = ['InboundFilters', 'BrowserApiErrors', 'Breadcrumbs', 'GlobalHandlers', 'HttpContext', 'BrowserSession', 'Replay'];
  assert.deepEqual(options.integrations(names.map((name) => ({ name }))).map((i) => i.name), ['InboundFilters', 'GlobalHandlers']);
});

test('an event is scrubbed down to the error and its stack', () => {
  const event = scrubEvent({
    user: { ip_address: '{{auto}}', id: 'child' },
    request: { url: 'https://example.test/?save=abc' },
    server_name: 'host', breadcrumbs: [{}], extra: { save: 'x' }, tags: { a: 1 },
    contexts: { device: { model: 'iPad' }, os: {}, runtime: { name: 'browser' } },
    exception: { values: [{ stacktrace: { frames: [{ filename: 'https://g.test/a.js?v=1', abs_path: 'https://g.test/a.js#x', vars: { x: 1 } }] } }] },
  });
  for (const key of ['request', 'server_name', 'breadcrumbs', 'extra', 'tags']) assert.equal(key in event, false, key);
  assert.deepEqual(event.user, { ip_address: null });
  assert.deepEqual(event.contexts, { runtime: { name: 'browser' } });
  assert.deepEqual(event.exception.values[0].stacktrace.frames[0], { filename: 'https://g.test/a.js', abs_path: 'https://g.test/a.js' });
});

test('only crashes of the game itself count', () => {
  assert.equal(isGameCrash(new TypeError('x'), `${ORIGIN}/pips-wind-ups/assets/a.js`, ORIGIN), true);
  assert.equal(isGameCrash(new TypeError('x'), 'chrome-extension://abc/content.js', ORIGIN), false);
  assert.equal(isGameCrash(new Error('ResizeObserver loop completed with undelivered notifications.'), '', ORIGIN), false);
  assert.equal(isGameCrash(Object.assign(new Error('play'), { name: 'NotAllowedError' }), '', ORIGIN), false);
  assert.equal(isGameCrash('text', '', ORIGIN), false);
});
