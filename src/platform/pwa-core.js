/**
 * @file When a new version may replace the running one.
 *
 * A new version waits. It is applied while the app is hidden, with no level and
 * no dialog open, or when someone taps Update. It never reloads under a child's
 * eyes, and never throws away what a grown-up was typing.
 *
 * Free of Vite's virtual modules, so that tests can run it with stand-ins.
 */

/** After tapping Update, reload at the latest after this many ms. */
const RELOAD_FALLBACK_MS = 2500;
/** @internal How often an open app looks for a new version. */
export const UPDATE_CHECK_MS = 30 * 60 * 1000;

/**
 * Ask the browser to keep the save and the offline files when the device runs
 * low on space. Firefox shows a permission question for this, so it is not
 * asked there: a child would be the one to see it.
 *
 * @returns {Promise<boolean>} whether storage is now persistent
 *
 * @internal
 */
export async function requestPersistentStorage(nav) {
  try {
    const storage = nav?.storage;
    if (typeof storage?.persist !== 'function' || /Firefox\//.test(nav.userAgent || '')) return false;
    if (typeof storage.persisted === 'function' && await storage.persisted()) return true;
    return await storage.persist();
  } catch {
    return false;
  }
}

/**
 * @param {Object} options
 * @param {(options: Object) => ((reload?: boolean) => Promise<void>)} options.registerSW
 * @param {() => void} [options.onUpdateReady] a new version waits for a tap or a quiet moment
 * @param {() => boolean} [options.canApply] false while a level or a dialog is open
 * @param {Object} [platform] the browser, or stand-ins in a test
 * @returns {{ applyUpdate(): void }} `applyUpdate` is the Update button
 */
export function startUpdates(
  { registerSW, onUpdateReady, canApply = () => true },
  {
    nav = window.navigator,
    doc = document,
    location = window.location,
    setIntervalFn = setInterval,
    setTimeoutFn = setTimeout,
  } = {},
) {
  let updateWaiting = false;
  let reloadWaiting = false;
  let registration = null;
  let told = false;

  const quiet = () => doc.visibilityState === 'hidden' && canApply();

  requestPersistentStorage(nav);

  /** Show the Update button, once. */
  function tell() {
    if (told) return;
    told = true;
    onUpdateReady?.();
  }

  /** Not now: reload at the next quiet moment, or when someone taps Update. */
  function holdBack() {
    reloadWaiting = true;
    tell();
  }

  /** @param {boolean} asked true when someone tapped Update */
  function apply(asked) {
    updateWaiting = false;
    let done = false;
    const reload = () => {
      if (done) return;
      done = true;
      // The app may be in sight again by now, or a level may be open.
      if (asked || quiet()) location.reload();
      else holdBack();
    };
    // An installed app on iOS can miss the plugin's own reload, so reload on the
    // change of worker too, and after a short wait whatever happens.
    nav.serviceWorker?.addEventListener('controllerchange', reload, { once: true });
    Promise.resolve(update(true)).catch(() => {});
    try {
      registration?.waiting?.postMessage({ type: 'SKIP_WAITING' });
    } catch {
      // The waiting worker is gone; the timer below still reloads.
    }
    setTimeoutFn(reload, RELOAD_FALLBACK_MS);
  }

  const update = registerSW({
    immediate: true,
    onNeedRefresh() {
      if (quiet()) {
        apply(false);
        return;
      }
      updateWaiting = true;
      tell();
    },
    // Another tab applied the new version.
    onNeedReload() {
      updateWaiting = false;
      if (quiet()) location.reload();
      else holdBack();
    },
    onRegisteredSW(_url, registered) {
      if (!registered) return;
      registration = registered;
      // An installed app can stay open for days.
      const check = () => {
        if (nav.onLine !== false) Promise.resolve(registered.update()).catch(() => {});
      };
      setIntervalFn(check, UPDATE_CHECK_MS);
      doc.addEventListener('visibilitychange', () => {
        if (doc.visibilityState === 'visible') check();
      });
    },
    onRegisterError(error) {
      console.warn('No offline support this time', error);
    },
  });

  doc.addEventListener('visibilitychange', () => {
    if (!quiet()) return;
    if (reloadWaiting) {
      reloadWaiting = false;
      location.reload();
    } else if (updateWaiting) {
      apply(false);
    }
  });

  return { applyUpdate: () => apply(true) };
}
