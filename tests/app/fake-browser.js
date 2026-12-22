/**
 * Just enough of a browser for the tests of app/: the fake page of the settings
 * tests, plus the clock, the frames, the storage and what a page can hide.
 */
import { installDom } from '../ui/settings/fake-dom.js';

/**
 * What the screens of app/ need beyond the settings: `classList`, kept in
 * `className` as the real page does, and a `style` to write to.
 */
function addClassList(node) {
  if ('classList' in node) return;
  Object.defineProperty(Object.getPrototypeOf(node), 'style', {
    get() {
      this.styles ??= {};
      return this.styles;
    },
  });
  const names = (of) => new Set(of.className.split(' ').filter(Boolean));
  Object.defineProperty(Object.getPrototypeOf(node), 'classList', {
    get() {
      const toggle = (name, force) => {
        const all = names(this);
        const on = force ?? !all.has(name);
        if (on) all.add(name);
        else all.delete(name);
        this.className = [...all].join(' ');
        return on;
      };
      return {
        contains: (name) => names(this).has(name),
        toggle,
        add: (name) => toggle(name, true),
        remove: (name) => toggle(name, false),
      };
    },
  });
}

function fakeStorage() {
  const data = new Map();
  const writes = [];
  return {
    writes,
    getItem: (key) => data.get(key) ?? null,
    setItem(key, value) {
      writes.push(key);
      data.set(key, String(value));
    },
  };
}

/** Puts a fresh `window` and `document` in place. Time only passes through `advance` and `frame`. */
export function installBrowser() {
  const document = installDom();
  addClassList(document.body);
  document.hidden = false;
  const { matchMedia, navigator } = globalThis.window;

  let clock = 0;
  let ids = 0;
  const timers = new Map();
  const frames = new Map();
  /** What timers threw, as the page's error event would hear it. */
  const errors = [];
  const window = Object.assign(document.createElement('window'), {
    matchMedia,
    navigator,
    localStorage: fakeStorage(),
    performance: { now: () => clock },
    setTimeout(run, ms = 0) {
      timers.set(++ids, { at: clock + ms, run });
      return ids;
    },
    clearTimeout: (id) => timers.delete(id),
    requestAnimationFrame(run) {
      frames.set(++ids, run);
      return ids;
    },
    cancelAnimationFrame: (id) => frames.delete(id),
    getComputedStyle: () => ({}),
    MutationObserver: class {
      observe() {}
      disconnect() {}
    },
  });
  globalThis.window = window;

  const all = () => [...document.body.walk()];
  return {
    document,
    window,
    storage: window.localStorage,
    errors,
    /** Let time pass and run the timers that are due. */
    advance(ms) {
      clock += ms;
      for (const [id, timer] of [...timers]) {
        if (timer.at > clock || !timers.delete(id)) continue;
        try {
          timer.run();
        } catch (error) {
          errors.push(error.message);
        }
      }
    },
    /** Draw one frame, this much later. */
    frame(ms = 16) {
      clock += ms;
      const due = [...frames.values()];
      frames.clear();
      for (const run of due) run(clock);
    },
    frames: () => frames.size,
    /** The page goes to the background, or comes back. */
    hide(hidden) {
      document.hidden = hidden;
      document.dispatch('visibilitychange');
    },
    find: (key) => all().find((node) => node.getAttribute('data-key') === key) ?? null,
    byClass: (name) => all().find((node) => node.className.split(' ').includes(name)) ?? null,
  };
}

/** Let the promises that are ready run. */
export const settle = () => new Promise((resolve) => setImmediate(resolve));
