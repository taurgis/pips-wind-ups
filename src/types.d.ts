/**
 * Names the type check cannot find in the code itself: what the build adds, and
 * what the page and the browser hang on `window` and `navigator`. Types only.
 */

/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

interface Window {
  /** Set by public/unsupported.js on a browser the game cannot run in. */
  __PIP_UNSUPPORTED__?: boolean;
  /** Set by app/test-hook.js in a build for the browser tests. */
  __PIP_TEST__?: { attach(api: Record<string, unknown>): void };
}

interface Navigator {
  /** Chromium only. */
  deviceMemory?: number;
}
