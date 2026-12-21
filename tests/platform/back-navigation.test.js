import test from 'node:test';
import assert from 'node:assert/strict';
import { createBackNavigation, NAV_STATE_KEY } from '../../src/platform/back-navigation.js';

/**
 * Browser-accurate History + Window harness for Node tests.
 * `history.go(delta)` moves the pointer and dispatches `popstate` asynchronously
 * (in a microtask), matching Chromium/Safari/Firefox event semantics.
 */
function createMockBrowser({ initialUrl = '/pips-wind-ups/?pip-proof=1', initialState = null } = {}) {
  const listeners = new Map();
  const entries = [{ state: initialState, url: initialUrl }];
  let index = 0;
  let exited = false;
  const calls = { pushState: 0, replaceState: 0, go: [] };

  const win = {
    location: {
      pathname: initialUrl.split('?')[0],
      search: initialUrl.includes('?') ? `?${initialUrl.split('?')[1]}` : '',
    },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn);
    },
    dispatchPopState(state) {
      const event = { type: 'popstate', state };
      for (const fn of [...(listeners.get('popstate') || [])]) fn(event);
    },
  };

  const history = {
    get length() { return entries.length; },
    get state() { return entries[index]?.state ?? null; },
    pushState(state, _title, url) {
      calls.pushState += 1;
      assert.equal(url, undefined, 'pushState must omit URL so pathname and ?pip-proof=1 stay intact');
      entries.splice(index + 1);
      entries.push({ state, url: `${win.location.pathname}${win.location.search}` });
      index = entries.length - 1;
    },
    replaceState(state, _title, url) {
      calls.replaceState += 1;
      assert.equal(url, undefined, 'replaceState must omit URL so pathname and ?pip-proof=1 stay intact');
      entries[index] = { state, url: `${win.location.pathname}${win.location.search}` };
    },
    go(delta) {
      calls.go.push(delta);
      const next = index + delta;
      if (next < 0) {
        exited = true;
        return;
      }
      if (next >= entries.length) return;
      index = next;
      const state = entries[index].state;
      Promise.resolve().then(() => win.dispatchPopState(state));
    },
    back() {
      this.go(-1);
    },
  };

  /** Simulate a user pressing system Back or Forward. */
  function userBack() {
    if (index === 0) {
      exited = true;
      return false;
    }
    index -= 1;
    win.dispatchPopState(entries[index].state);
    return true;
  }

  function userForward() {
    if (index + 1 >= entries.length) return false;
    index += 1;
    win.dispatchPopState(entries[index].state);
    return true;
  }

  async function flush() {
    for (let i = 0; i < 4; i++) await Promise.resolve();
  }

  return {
    win,
    history,
    calls,
    userBack,
    userForward,
    flush,
    get index() { return index; },
    get entries() { return entries; },
    get exited() { return exited; },
  };
}

test('root initialization uses replaceState only, preserves URL/search, and leaves no exit trap', () => {
  const browser = createMockBrowser({
    initialUrl: '/app/index.html?pip-proof=1',
    initialState: { existing: true },
  });
  const nav = createBackNavigation({ win: browser.win, history: browser.history });
  try {
    assert.equal(browser.calls.replaceState, 1);
    assert.equal(browser.calls.pushState, 0);
    assert.equal(browser.history.length, 1);
    assert.equal(browser.index, 0);
    assert.equal(browser.win.location.pathname, '/app/index.html');
    assert.equal(browser.win.location.search, '?pip-proof=1');
    assert.equal(browser.history.state.existing, true);
    assert.equal(browser.history.state[NAV_STATE_KEY].depth, 0);
    assert.equal(nav.depth, 0);

    // Pressing back at idle root menu exits cleanly without trapping.
    const stayed = browser.userBack();
    assert.equal(stayed, false);
    assert.equal(browser.exited, true);
  } finally {
    nav.dispose();
  }
});

test('push and popstate unwind layers in LIFO order', () => {
  const browser = createMockBrowser();
  const nav = createBackNavigation({ win: browser.win, history: browser.history });
  const events = [];
  try {
    nav.push('map', () => events.push('close-map'));
    nav.push('modal:settings', () => events.push('close-settings'));
    assert.equal(nav.depth, 2);
    assert.equal(browser.index, 2);

    browser.userBack();
    assert.deepEqual(events, ['close-settings']);
    assert.equal(nav.depth, 1);
    assert.equal(browser.index, 1);

    browser.userBack();
    assert.deepEqual(events, ['close-settings', 'close-map']);
    assert.equal(nav.depth, 0);
    assert.equal(browser.index, 0);

    // Next back exits cleanly.
    assert.equal(browser.userBack(), false);
    assert.equal(browser.exited, true);
  } finally {
    nav.dispose();
  }
});

test('programmatic close synchronizes history with re-entrancy guard and no duplicate callbacks', async () => {
  const browser = createMockBrowser();
  const nav = createBackNavigation({ win: browser.win, history: browser.history });
  let backCalls = 0;
  try {
    const unregister = nav.push('modal:how', () => { backCalls += 1; });
    assert.equal(nav.depth, 1);
    assert.equal(browser.index, 1);

    // User clicks Close button -> unregisters programmatically.
    unregister();
    assert.equal(nav.depth, 0);
    await browser.flush();

    assert.equal(browser.index, 0);
    assert.deepEqual(browser.calls.go, [-1]);
    assert.equal(backCalls, 0, 'programmatic history.go(-1) must not trigger onBack');

    // Idle root menu still exits cleanly.
    assert.equal(browser.userBack(), false);
    assert.equal(browser.exited, true);
  } finally {
    nav.dispose();
  }
});

test('same-tick close and open coalesces into replaceState without async history.go races', async () => {
  const browser = createMockBrowser();
  const nav = createBackNavigation({ win: browser.win, history: browser.history });
  const events = [];
  try {
    const closeDaily = nav.push('overlay:daily', () => events.push('daily'));
    assert.equal(browser.index, 1);

    // A screen closes and a level opens in the same moment.
    closeDaily();
    nav.push('game', () => events.push('game'));
    await browser.flush();

    assert.deepEqual(browser.calls.go, [], 'coalesced replace must not call history.go');
    assert.equal(browser.index, 1);
    assert.equal(nav.depth, 1);
    assert.equal(nav.top.kind, 'game');

    browser.userBack();
    assert.deepEqual(events, ['game']);
  } finally {
    nav.dispose();
  }
});

test('forward navigation to a closed/gated entry bounces back and never invokes stale handlers', async () => {
  const browser = createMockBrowser();
  const nav = createBackNavigation({ win: browser.win, history: browser.history });
  let gatedBackCalls = 0;
  try {
    const unreg = nav.push('modal:grownups', () => { gatedBackCalls += 1; });
    assert.equal(browser.index, 1);

    // Close grownups programmatically -> returns to depth 0.
    unreg();
    await browser.flush();
    assert.equal(browser.index, 0);
    assert.equal(nav.depth, 0);

    // User presses browser Forward toward the stale grownups entry.
    const moved = browser.userForward();
    assert.equal(moved, true);
    await browser.flush();

    assert.equal(browser.index, 0, 'forward nav must bounce back to depth 0');
    assert.equal(nav.depth, 0);
    assert.equal(gatedBackCalls, 0);
  } finally {
    nav.dispose();
  }
});

test('a level that pushes its entry again stays protected after its dialog closes', async () => {
  const browser = createMockBrowser();
  const nav = createBackNavigation({ win: browser.win, history: browser.history });
  const state = 'game';
  let paused = false;
  let pauseCount = 0;
  let unregPause = null;

  function openPause() {
    paused = true;
    pauseCount += 1;
    unregPause = nav.push('modal:pause', () => {
      unregPause = null;
      paused = false;
    });
  }

  function pushGame() {
    nav.push('game', () => {
      if (state !== 'game') return;
      pushGame();
      if (!paused) openPause();
    });
  }

  try {
    pushGame();
    assert.equal(nav.depth, 1);
    assert.equal(browser.index, 1);

    // 1st swipe in a level opens a dialog; the level stays underneath.
    browser.userBack();
    assert.equal(paused, true);
    assert.equal(pauseCount, 1);
    assert.equal(nav.depth, 2);
    assert.equal(browser.index, 2);

    // Closing it with its button goes back to the level.
    unregPause();
    unregPause = null;
    paused = false;
    await browser.flush();
    assert.equal(nav.depth, 1);
    assert.equal(browser.index, 1);

    // 2nd accidental edge swipe -> still pauses instead of exiting app!
    browser.userBack();
    assert.equal(paused, true);
    assert.equal(pauseCount, 2);
    assert.equal(browser.exited, false);

    // Back from pause modal resumes battle.
    browser.userBack();
    assert.equal(paused, false);
    assert.equal(nav.depth, 1);
  } finally {
    nav.dispose();
  }
});

