/**
 * @file Crash reports: apply the adult's choice, and notice the first crash
 * while they are off, so that an adult can be invited to turn them on.
 */

import { setCrashReports, watchForCrashes } from '../platform/crash-reports.js';

/**
 * @param {() => Object} getSave
 * @param {() => void} onCrashWhileOff
 */
export function connectCrashReports(getSave, onCrashWhileOff) {
  const apply = () => setCrashReports(getSave().crashReports);
  window.addEventListener('online', apply);
  const { crashReports, crashPromptDismissed } = getSave();
  if (!crashReports && !crashPromptDismissed) watchForCrashes({ onCrashWhileOff });
  apply();
  return { apply };
}
