/**
 * @file The language picker, taken from Pip's Pocket Forts: a grid of tiles,
 * each language in its own name and script (never a flag), with its name in the
 * language on screen underneath.
 */

import { getLocale, t } from '../../i18n/index.js';
import { LOCALES } from '../../i18n/locale-list.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import { button } from './parts.js';

const displayNames = new Map();

/** Name of language `id` written in `uiLocale`, or in English on an old engine. */
function languageNameIn(id, uiLocale) {
  const english = LOCALES.find((locale) => locale.id === id)?.english || id;
  try {
    if (!displayNames.has(uiLocale)) displayNames.set(uiLocale, new Intl.DisplayNames([uiLocale], { type: 'language' }));
    const name = displayNames.get(uiLocale).of(id === 'pt' ? 'pt-BR' : id);
    if (name && name !== id) return name.charAt(0).toLocaleUpperCase(uiLocale) + name.slice(1);
  } catch { /* no Intl.DisplayNames */ }
  return english;
}

/** The language's own name, marked so that it gets the letters of its script. */
export const endonym = (locale, extra) => el('span', {
  class: `settings-lang-name ${extra}`.trim(), lang: locale.id, dir: locale.dir || 'ltr', text: locale.name,
});

/** Arrow keys follow the grid as it is drawn, mirrored from right to left. */
function arrows(tiles) {
  tiles.forEach((tile, index) => {
    tile.addEventListener('keydown', (event) => {
      const forward = document.documentElement.dir === 'rtl' ? -1 : 1;
      const columns = Math.max(1, tiles.filter((other) => other.offsetTop === tiles[0].offsetTop).length);
      const step = {
        ArrowRight: forward, ArrowLeft: -forward, ArrowDown: columns, ArrowUp: -columns,
        Home: -index, End: tiles.length - 1 - index,
      }[event.key];
      if (step === undefined) return;
      event.preventDefault();
      tiles[Math.max(0, Math.min(tiles.length - 1, index + step))].focus();
    });
  });
}

/** @param {(id: string) => void} onPick @returns {HTMLElement[]} */
export function languageView(onPick) {
  const current = getLocale();
  const tiles = LOCALES.map((locale) => {
    const chosen = locale.id === current;
    const local = languageNameIn(locale.id, current);
    const tile = button({
      key: `lang-${locale.id}`,
      className: 'settings-tile',
      'data-lang': locale.id,
      'aria-label': [locale.name, local === locale.name ? '' : local, chosen ? t('settings.chosen') : '']
        .filter(Boolean).join(', '),
      onClick: () => onPick(locale.id),
      children: [
        endonym(locale, ''),
        el('small', { text: chosen ? t('settings.chosen') : local }),
        ...(chosen ? [icon('tick', 'settings', 'settings-check')] : []),
      ],
    });
    if (chosen) tile.setAttribute('aria-current', 'true');
    return tile;
  });
  arrows(tiles);
  return [el('div', { class: 'settings-languages' }, tiles)];
}
