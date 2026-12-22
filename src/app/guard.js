/**
 * @file A broken animation or sound must not end the level. The error is thrown
 * again on its own, so that the crash reports still see it.
 */

/** @param {unknown} error */
export function report(error) {
  window.setTimeout(() => {
    throw error;
  });
}

/** @param {() => void} action */
export function guard(action) {
  try {
    action();
  } catch (error) {
    report(error);
  }
}
