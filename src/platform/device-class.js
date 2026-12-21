/**
 * @file Recognises older iPhones and iPads, so that "auto" graphics starts
 * carefully there.
 *
 * Safari hides the memory and rounds off the number of processors, but the iOS
 * version helps: a device that is still on iOS 15 no longer gets updates (iPad
 * Air 2, iPhone 6s and 7), and iOS 16 and 17 is the group after it. A screen
 * 320 px wide is old whatever it reports.
 */

/** @returns {number} the iOS or iPadOS major version, 0 elsewhere */
export function iosMajor({ userAgent = '', platform = '', maxTouchPoints = 0 } = {}) {
  const mobile = /iPhone|iPad|iPod/i.test(userAgent);
  // iPadOS 13 and later says it is a Mac.
  const desktopIpad = !mobile && platform === 'MacIntel' && Number(maxTouchPoints) > 1;
  if (!mobile && !desktopIpad) return 0;
  const os = /OS (\d+)[_.]\d/.exec(userAgent);
  if (mobile && os) return Number(os[1]);
  const version = /Version\/(\d+)/.exec(userAgent);
  return version ? Number(version[1]) : 0;
}

/**
 * `startQuality` null means no opinion; `ceiling` is the highest quality that
 * "auto" may climb to. A grown-up's own choice is not limited by either.
 *
 * @returns {{ ios: boolean, iosMajor: number, legacy: boolean,
 *             startQuality: 'balanced'|null, ceiling: 'balanced'|'high' }}
 */
export function classifyDevice(nav = {}, screen = {}) {
  const major = iosMajor(nav);
  const ios = major > 0;
  const shortSide = Math.min(Number(screen.width) || 0, Number(screen.height) || 0);
  const legacy = ios && (major <= 15 || (shortSide > 0 && shortSide <= 320));
  return {
    ios,
    iosMajor: major,
    legacy,
    startQuality: legacy || (ios && major <= 17) ? 'balanced' : null,
    ceiling: legacy ? 'balanced' : 'high',
  };
}
