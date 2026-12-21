/**
 * @file STUB for package A4: no voice yet, so the read-aloud button stays hidden.
 *
 * @param {{ getLocale(): string, isEnabled(): boolean }} _options
 * @returns {import('../contracts.js').Reader}
 */
export function createReader(_options) {
  return {
    canSpeak: () => false,
    speak() {},
    stop() {},
  };
}
