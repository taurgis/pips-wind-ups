import test from 'node:test';
import assert from 'node:assert/strict';
import { UPDATE_CHECK_MS, requestPersistentStorage, startUpdates } from '../../src/platform/pwa-core.js';
import { registerPwa } from '../../src/platform/pwa.js';

function eventHost(initial = {}) {
  const listeners = [];
  return Object.assign(initial, {
    addEventListener: (type, fn) => listeners.push({ type, fn }),
    dispatch(type) {
      for (const listener of [...listeners]) if (listener.type === type) listener.fn();
    },
  });
}

/** A browser stand-in with a service worker that waits. */
function setup({ visibility = 'visible', levelOpen = false } = {}) {
  const h = {
    levelOpen,
    reloads: 0,
    updates: [],
    posted: [],
    ready: 0,
    timers: [],
    intervals: [],
    checks: 0,
    doc: eventHost({ visibilityState: visibility }),
    nav: { onLine: true, userAgent: 'Safari', serviceWorker: eventHost() },
  };
  h.hide = () => {
    h.doc.visibilityState = 'hidden';
    h.doc.dispatch('visibilitychange');
  };
  h.show = () => {
    h.doc.visibilityState = 'visible';
    h.doc.dispatch('visibilitychange');
  };
  h.pwa = startUpdates({
    registerSW(options) {
      h.sw = options;
      return async (reload) => h.updates.push(reload);
    },
    onUpdateReady: () => { h.ready += 1; },
    canApply: () => !h.levelOpen,
  }, {
    nav: h.nav,
    doc: h.doc,
    location: { reload: () => { h.reloads += 1; } },
    setIntervalFn: (fn, ms) => h.intervals.push({ fn, ms }),
    setTimeoutFn: (fn, ms) => h.timers.push({ fn, ms }),
  });
  h.sw.onRegisteredSW('sw.js', {
    update: async () => { h.checks += 1; },
    waiting: { postMessage: (message) => h.posted.push(message) },
  });
  return h;
}

test('a new version waits while the app is visible', () => {
  const h = setup();
  h.sw.onNeedRefresh();
  h.doc.dispatch('visibilitychange');
  assert.equal(h.ready, 1);
  assert.deepEqual(h.updates, []);
  assert.equal(h.reloads, 0);
});

test('it is applied when the app is hidden and no level is open', () => {
  const h = setup({ levelOpen: true });
  h.sw.onNeedRefresh();
  h.hide();
  assert.deepEqual(h.updates, [], 'a level is open');
  h.levelOpen = false;
  h.show();
  h.hide();
  assert.deepEqual(h.updates, [true]);
  assert.deepEqual(h.posted, [{ type: 'SKIP_WAITING' }]);
  h.nav.serviceWorker.dispatch('controllerchange');
  assert.equal(h.reloads, 1);
  h.hide();
  assert.deepEqual(h.updates, [true], 'once');
});

test('found while already hidden, it is applied at once', () => {
  const h = setup({ visibility: 'hidden' });
  h.sw.onNeedRefresh();
  assert.deepEqual(h.updates, [true]);
  assert.equal(h.ready, 0);
});

test('a level opened before the new version takes over holds the reload back', () => {
  const h = setup({ visibility: 'hidden' });
  h.sw.onNeedRefresh();
  h.levelOpen = true;
  h.doc.visibilityState = 'visible';
  h.timers[0].fn();
  assert.equal(h.reloads, 0);
  h.levelOpen = false;
  h.hide();
  assert.equal(h.reloads, 1);
});

test('Update always reloads, also when the change of worker is missed', () => {
  const h = setup();
  h.sw.onNeedRefresh();
  h.pwa.applyUpdate();
  assert.deepEqual(h.updates, [true]);
  assert.equal(h.reloads, 0);
  assert.ok(h.timers[0].ms <= 3000);
  h.timers[0].fn();
  h.nav.serviceWorker.dispatch('controllerchange');
  assert.equal(h.reloads, 1, 'and only once');
});

test('an update started while hidden never reloads once the app is visible again', () => {
  const h = setup({ visibility: 'hidden' });
  h.sw.onNeedRefresh();
  h.show();
  h.timers[0].fn();
  h.nav.serviceWorker.dispatch('controllerchange');
  assert.equal(h.reloads, 0, 'no reload in plain sight');
  assert.equal(h.ready, 1, 'the Update button instead');
  h.hide();
  assert.equal(h.reloads, 1);
});

test('a change of worker seen only when visible again does not reload either', () => {
  const h = setup({ visibility: 'hidden' });
  h.sw.onNeedRefresh();
  h.doc.visibilityState = 'visible';
  h.nav.serviceWorker.dispatch('controllerchange');
  h.timers[0].fn();
  assert.equal(h.reloads, 0);
  assert.equal(h.ready, 1);
});

test('a tap on Update still reloads, also after a reload was held back', () => {
  const h = setup({ visibility: 'hidden' });
  h.sw.onNeedRefresh();
  h.show();
  h.timers[0].fn();
  h.pwa.applyUpdate();
  assert.ok(h.timers[1].ms <= 2500);
  h.timers[1].fn();
  assert.equal(h.reloads, 1);
});

test('a version applied by another tab reloads only at a quiet moment', () => {
  const h = setup({ levelOpen: true });
  h.sw.onNeedReload();
  h.hide();
  assert.equal(h.reloads, 0);
  h.levelOpen = false;
  h.show();
  assert.equal(h.reloads, 0, 'not under the child’s eyes');
  assert.equal(h.ready, 1, 'the Update button is offered');
  h.hide();
  assert.equal(h.reloads, 1);
});

test('an open app looks for a new version now and then, but not offline', () => {
  const h = setup();
  assert.equal(h.intervals[0].ms, UPDATE_CHECK_MS);
  h.intervals[0].fn();
  h.show();
  assert.equal(h.checks, 2);
  h.nav.onLine = false;
  h.intervals[0].fn();
  assert.equal(h.checks, 2);
});

test('storage is kept where that asks nothing of the person', async () => {
  let asked = 0;
  const nav = (userAgent) => ({ userAgent, storage: { persisted: async () => false, persist: async () => { asked += 1; return true; } } });
  assert.equal(await requestPersistentStorage(nav('Mozilla/5.0 Safari/604.1')), true);
  assert.equal(await requestPersistentStorage(nav('Mozilla/5.0 Firefox/140.0')), false);
  assert.equal(await requestPersistentStorage({}), false);
  assert.equal(asked, 1);
});

test('a browser without service workers still gets an Update button that does nothing', async () => {
  const pwa = await registerPwa();
  assert.doesNotThrow(() => pwa.applyUpdate());
});
