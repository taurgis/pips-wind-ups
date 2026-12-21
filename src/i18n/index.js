/**
 * @file Message lookup for 16 languages. All texts are bundled: every feature
 * registers its own `messages.js` under its own name.
 *
 * A missing text falls back to English, then Dutch, then the key itself.
 * A message is a string or a plural object (`{ one, few, many, other }`),
 * chosen with `Intl.PluralRules` on the `count` variable.
 */

import { LOCALES, LOCALE_IDS, matchLocale } from './locale-list.js';

export { LOCALES, LOCALE_IDS };

const FALLBACKS = ['en', 'nl'];
const namespaces = new Map();
const listeners = new Set();
const pluralRules = new Map();
let locale = 'nl';

/** @param {string} id */
export function localeDir(id) {
  return LOCALES.find((entry) => entry.id === id)?.dir || 'ltr';
}

export function getLocale() {
  return locale;
}

/** Set the language, mirror it on `<html lang dir>` and tell the listeners. */
export function setLocale(next) {
  const previous = locale;
  locale = LOCALE_IDS.includes(next) ? next : 'en';
  const root = typeof document !== 'undefined' ? document.documentElement : null;
  if (root) {
    root.lang = locale;
    root.dir = localeDir(locale);
  }
  if (locale !== previous) for (const listener of [...listeners]) listener(locale);
  return locale;
}

/**
 * The best supported language for this device, English when none matches.
 *
 * @param {{ languages?: readonly string[], language?: string }} [nav]
 */
export function detectLocale(nav = typeof navigator !== 'undefined' ? navigator : {}) {
  const preferred = nav.languages && nav.languages.length ? nav.languages : [nav.language];
  for (const tag of preferred) {
    const id = matchLocale(tag);
    if (id) return id;
  }
  return 'en';
}

/** @param {(locale: string) => void} listener @returns {() => void} unsubscribe */
export function onLocale(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** @param {string} namespace @param {Record<string, object>} byLocale */
export function registerMessages(namespace, byLocale) {
  namespaces.set(namespace, byLocale);
}

function pluralCategory(id, count) {
  if (!pluralRules.has(id)) {
    let rule = null;
    try { rule = new Intl.PluralRules(id); } catch { /* no rules: always "other" */ }
    pluralRules.set(id, rule);
  }
  return pluralRules.get(id)?.select(Number(count)) || 'other';
}

function lookup(id, namespace, path) {
  let value = namespaces.get(namespace)?.[id];
  for (const part of path) value = value?.[part];
  return value;
}

/**
 * Translate `namespace.path.to.text`, filling `{name}` placeholders.
 *
 * @param {string} key
 * @param {Record<string, string|number>} [vars]
 * @returns {string}
 */
export function t(key, vars = {}) {
  const [namespace, ...path] = key.split('.');
  let text;
  let used = locale;
  for (used of [locale, ...FALLBACKS]) {
    text = lookup(used, namespace, path);
    if (text !== undefined) break;
  }
  if (text && typeof text === 'object') {
    text = 'other' in text ? (text[pluralCategory(used, vars.count)] ?? text.other) : undefined;
  }
  if (typeof text !== 'string') return key;
  for (const [name, value] of Object.entries(vars)) text = text.replaceAll(`{${name}}`, String(value));
  return text;
}
