/**
 * @file Read-aloud through the device's own `speechSynthesis` voices, taken from
 * Pip's Pocket Forts. No recordings, and only voices that run on the device: an
 * online voice would send the line to a server. Without such a voice for the
 * language nothing is offered. With the game's sound off nothing is read either.
 */

import { speechBus } from './speech-bus.js';

/** Region preference per UI locale (first match wins), e.g. a Belgian child gets nl-BE if present. */
const REGION_ORDER = {
  nl: ['nl-BE', 'nl-NL', 'nl'],
  fr: ['fr-FR', 'fr-BE', 'fr-CA', 'fr'],
  de: ['de-DE', 'de-AT', 'de-CH', 'de'],
  en: ['en-GB', 'en-US', 'en-AU', 'en-IE', 'en'],
  es: ['es-ES', 'es-MX', 'es-US', 'es'],
  pt: ['pt-BR', 'pt-PT', 'pt'],
  it: ['it-IT', 'it'],
  pl: ['pl-PL', 'pl'],
  tr: ['tr-TR', 'tr'],
  id: ['id-ID', 'id'],
  ru: ['ru-RU', 'ru'],
  ar: ['ar-SA', 'ar-001', 'ar-EG', 'ar'],
  hi: ['hi-IN', 'hi'],
  // Simplified Chinese text: Mandarin (mainland) first, Taiwan Mandarin next, Cantonese last.
  zh: ['zh-CN', 'zh-TW', 'zh-HK', 'zh'],
  ja: ['ja-JP', 'ja'],
  ko: ['ko-KR', 'ko'],
};

/** @internal */
export const READ_RATE = 0.85;   // slower than normal for early readers
const READ_PITCH = 1.08;
const MAX_READ_CHARS = 400;
const VOICE_WAIT_MS = 1000;
const WATCHDOG_MS_PER_CHAR = 160;
const WATCHDOG_BUFFER_MS = 5000;

/** @internal Conservative upper bound for speech duration at `rate`, plus a safety buffer. */
export function watchdogDelayMs(text, rate = READ_RATE) {
  const chars = String(text || '').length;
  const safeRate = rate > 0 ? rate : READ_RATE;
  return Math.ceil((chars * WATCHDOG_MS_PER_CHAR) / safeRate) + WATCHDOG_BUFFER_MS;
}

const normTag = (lang) => String(lang || '').replace('_', '-').toLowerCase();

/**
 * Best voice for a locale or null, by region order. Skips nameless voices (iOS 14
 * bug), other languages, and online voices (`localService: false`).
 *
 * @internal
 */
export function pickVoice(voices, locale) {
  const prefix = String(locale || '').toLowerCase().slice(0, 2);
  const order = (REGION_ORDER[prefix] || [prefix]).map((tag) => tag.toLowerCase());
  const candidates = Array.from(voices || []).filter((voice) => voice && voice.name
    && voice.localService !== false
    && (normTag(voice.lang) === prefix || normTag(voice.lang).startsWith(`${prefix}-`)));
  let best = null;
  let bestScore = -1;
  for (const voice of candidates) {
    const rank = order.indexOf(normTag(voice.lang));
    const score = rank < 0 ? 0 : 50 - rank * 10;
    if (score > bestScore) { best = voice; bestScore = score; }
  }
  return best;
}

/** One reader: speaks one line at a time, cancels the previous one. */
class LineReader {
  /**
   * @param {{
   *   synth?: SpeechSynthesis,
   *   Utterance?: typeof SpeechSynthesisUtterance,
   *   voiceWaitMs?: number,
   *   watchdogMs?: (line: string) => number,
   *   setTimer?: (fn: () => void, ms: number) => any,
   *   clearTimer?: (id: any) => void,
   * }} [env] injectable for tests
   */
  constructor({
    synth = globalThis.speechSynthesis,
    Utterance = globalThis.SpeechSynthesisUtterance,
    voiceWaitMs = VOICE_WAIT_MS,
    watchdogMs = watchdogDelayMs,
    setTimer = (fn, ms) => setTimeout(fn, ms),
    clearTimer = (id) => clearTimeout(id),
  } = {}) {
    this.synth = synth || null;
    this.Utterance = Utterance || null;
    this.current = null;
    this._pending = null;
    this._watchdog = null;
    this._voiceWaitMs = voiceWaitMs;
    this._watchdogMs = watchdogMs;
    this._setTimer = setTimer;
    this._clearTimer = clearTimer;
    this._supportsVoiceEvents = false;
    this.voiceListeners = new Set();
    this._onVoicesChanged = () => {
      this._flushPending();
      for (const listener of this.voiceListeners) listener();
    };

    if (this.synth) {
      // Pre-warm Chrome/Safari's async voice list on startup.
      try { this.synth.getVoices?.(); } catch { /* ignore */ }
      if (typeof this.synth.addEventListener === 'function') {
        try {
          this.synth.addEventListener('voiceschanged', this._onVoicesChanged);
          this._supportsVoiceEvents = true;
        } catch { /* ignore */ }
      } else if ('onvoiceschanged' in this.synth) {
        try {
          const prev = this.synth.onvoiceschanged;
          this.synth.onvoiceschanged = (event) => {
            if (typeof prev === 'function') prev.call(this.synth, event);
            this._onVoicesChanged();
          };
          this._supportsVoiceEvents = true;
        } catch { /* ignore */ }
      }
    }
  }

  get supported() { return Boolean(this.synth && this.Utterance); }

  /**
   * Can a line in `locale` be spoken? False without speechSynthesis or when the
   * device lists voices but none of its own for this language. An empty voice list means
   * "not loaded yet" (Chrome/Safari fill it asynchronously), so we stay hopeful
   * and re-check on `voiceschanged`.
   *
   * @param {string} locale
   * @returns {boolean}
   */
  canSpeak(locale) {
    if (!this.supported) return false;
    let voices = [];
    try { voices = this.synth.getVoices() || []; } catch { return false; }
    return voices.length === 0 || Boolean(pickVoice(voices, locale));
  }

  voiceFor(locale) {
    try { return pickVoice(this.synth.getVoices(), locale); } catch { return null; }
  }

  _clearWatchdog() {
    if (this._watchdog == null) return;
    this._clearTimer(this._watchdog);
    this._watchdog = null;
  }

  _clearPending() {
    if (!this._pending) return;
    if (this._pending.timer != null) this._clearTimer(this._pending.timer);
    this._pending = null;
  }

  _clearTimers() {
    this._clearWatchdog();
    this._clearPending();
  }

  _flushPending() {
    const pending = this._pending;
    if (!pending) return;
    const voice = this.voiceFor(pending.locale);
    if (!voice) return;
    this._clearPending();
    if (!this._speakWithVoice(pending.line, voice, pending.onEnd)) {
      pending.onUnavailable?.();
    }
  }

  _speakWithVoice(line, voice, onEnd) {
    try {
      const utterance = new this.Utterance(line);
      utterance.voice = voice;
      utterance.lang = voice.lang;
      utterance.rate = READ_RATE;
      utterance.pitch = READ_PITCH;
      utterance.volume = 1;
      const done = () => {
        if (this.current !== utterance) return;
        this._clearTimers();
        this.current = null;
        onEnd?.();
      };
      utterance.onend = done;
      utterance.onerror = done;
      this.current = utterance;
      this.synth.speak(utterance);
      if (this.current === utterance) {
        this._watchdog = this._setTimer(() => {
          if (this.current !== utterance) return;
          this._clearTimers();
          this.current = null;
          try { this.synth?.cancel(); } catch { /* ignore */ }
          onEnd?.();
        }, this._watchdogMs(line));
      }
      return true;
    } catch {
      this._clearTimers();
      this.current = null;
      return false;
    }
  }

  /**
   * @param {string} text
   * @param {string} locale language id of i18n/
   * @param {{ onEnd?: () => void, onUnavailable?: () => void }} [hooks]
   * @returns {boolean} true when speech was handed to the browser or queued for voice load
   */
  speak(text, locale, { onEnd = null, onUnavailable = null } = {}) {
    this.cancel();
    const line = String(text || '').replace(/\s+/g, ' ').trim().slice(0, MAX_READ_CHARS);
    if (!line || !this.supported) return false;
    let voices = [];
    try { voices = this.synth.getVoices() || []; } catch { return false; }
    if (voices.length === 0) {
      if (!this._supportsVoiceEvents) return false;
      // iOS Safari drops speech that starts outside a user gesture. The line
      // below may only start after voiceschanged/a timer, so unlock speech now,
      // inside the tap, with a silent utterance.
      this._unlockInGesture();
      const pending = { line, locale, onEnd, onUnavailable, timer: null };
      this._pending = pending;
      pending.timer = this._setTimer(() => {
        if (this._pending !== pending) return;
        this._pending = null;
        const voice = this.voiceFor(pending.locale);
        if (voice) {
          if (!this._speakWithVoice(pending.line, voice, pending.onEnd)) {
            pending.onUnavailable?.();
          }
          return;
        }
        pending.onUnavailable?.();
      }, this._voiceWaitMs);
      return true;
    }
    const voice = pickVoice(voices, locale);
    if (!voice) return false;
    return this._speakWithVoice(line, voice, onEnd);
  }

  _unlockInGesture() {
    try {
      const silent = new this.Utterance(' ');
      silent.volume = 0;
      this.synth.speak(silent);
    } catch { /* speech stays locked; the watchdog/onUnavailable still recover */ }
  }

  /** Stops speech and pending voice waits; a cancelled line's callbacks are NOT called. */
  cancel() {
    this._clearTimers();
    this.current = null;
    try { this.synth?.cancel(); } catch { /* ignore */ }
  }
}

/**
 * The game's reader. `speak` must be called inside the tap (iOS). While a line
 * is read, the music steps back (audio/index.js listens on the speech bus).
 *
 * @param {{ getLocale(): string, isEnabled(): boolean, isMuted?(): boolean }} options `isEnabled` is the
 *   switch for reading aloud, `isMuted` the one for all sound
 * @param {ConstructorParameters<typeof LineReader>[0]} [env] injectable for tests
 * @returns {import('../contracts.js').Reader}
 */
export function createReader({ getLocale, isEnabled, isMuted = () => false }, env = {}) {
  const lines = new LineReader(env);
  const quiet = () => speechBus.set(false);

  const stop = () => {
    lines.cancel();
    quiet();
  };
  speechBus.onStop(stop);

  /** A line could be read: the switch is on and the device has a voice. */
  const offered = () => Boolean(isEnabled()) && lines.canSpeak(getLocale());

  return {
    canSpeak: () => !isMuted() && offered(),
    silenced: () => Boolean(isMuted()) && offered(),
    hasVoice: () => lines.canSpeak(getLocale()),
    onVoices(listener) {
      lines.voiceListeners.add(listener);
    },
    speak(text) {
      if (!isEnabled() || isMuted()) return;
      const started = lines.speak(text, getLocale(), { onEnd: quiet, onUnavailable: quiet });
      speechBus.set(started);
    },
    stop,
  };
}
