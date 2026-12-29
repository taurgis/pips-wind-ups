/** @file Crash reports: this game's, connected to the adult's choice (pips-engine). */

import { connectCrashReports as connect } from 'pips-engine/app/crash.js';
import { setCrashReports, watchForCrashes } from '../platform/crash-reports.js';

/**
 * @param {() => Object} getSave
 * @param {() => void} onCrashWhileOff
 */
export const connectCrashReports = (getSave, onCrashWhileOff) => connect(getSave, onCrashWhileOff, {
  set: setCrashReports,
  watch: watchForCrashes,
});
