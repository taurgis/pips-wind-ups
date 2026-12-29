/**
 * @file Crash reports (Sentry), from pips-engine. What is this game's own: the
 * build's DSN, and its copy of the SDK, which a build without a DSN leaves out.
 */

import { createCrashReports } from 'pips-engine/platform/shell.js';

const reports = createCrashReports({
  dsn: import.meta.env?.VITE_SENTRY_DSN || '',
  release: import.meta.env?.VITE_RELEASE || undefined,
  environment: import.meta.env?.MODE || 'production',
  loadSdk: import.meta.env?.VITE_SENTRY_DSN ? () => import('./crash-sdk.js') : undefined,
});

/** Whether this build can send crash reports at all. */
export const crashReportsAvailable = () => reports.available();
export const setCrashReports = (on) => reports.set(on);
/** @param {{ onCrashWhileOff?: () => void }} [options] */
export const watchForCrashes = (options) => reports.watch(options);
