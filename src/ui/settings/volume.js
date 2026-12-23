/**
 * @file The volume page, after Pip's Pocket Forts: everything, music and
 * effects, each in steps of one tenth. The save keeps a slider position from 0
 * to 1 (`save.mix`); the screen shows 0 to 100%.
 */

import './volume.css';
import { t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { icon } from '../base/icons.js';
import { button } from './parts.js';

const STEPS = 10;

/**
 * Name in `save.mix` and drawing.
 * @type {[string, import('../base/icons.js').IconName][]}
 */
const SLIDERS = [['master', 'soundOn'], ['music', 'music'], ['sfx', 'spark']];

function slider(screen, [name, drawing]) {
  const id = `settings-vol-${name}`;
  const percent = (step) => `${step * STEPS}%`;
  const start = Math.round(screen.save().mix[name] * STEPS);
  const value = el('output', { class: 'settings-vol-value', for: id, text: percent(start) });
  const input = el('input', {
    id, class: 'settings-slider', 'data-key': `vol-${name}`, type: 'range', min: '0', max: String(STEPS), step: '1',
    value: String(start), 'aria-valuetext': percent(start), style: `--fill: ${percent(start)}`,
  });
  input.addEventListener('input', () => {
    const step = Number(input.value);
    input.setAttribute('aria-valuetext', percent(step));
    input.setAttribute('style', `--fill: ${percent(step)}`);
    value.textContent = percent(step);
    // Not `change`: drawing the page again would take the slider from under the finger.
    screen.tune({ mix: { ...screen.save().mix, [name]: step / STEPS } });
    // Music is heard as it plays; for the others a short sound tells how loud it is now.
    if (name !== 'music') screen.sfx('button');
  });
  return el('div', { class: 'settings-vol' }, [
    el('label', { class: 'settings-vol-label', for: id }, [
      icon(drawing, 'settings'),
      el('span', { text: t(`settings.vol_${name}`) }),
    ]),
    value,
    input,
  ]);
}

/**
 * @param {{ save(): Object, change(patch: Object): void, tune(patch: Object): void,
 *           sfx(name: 'button'): void }} screen
 * @returns {HTMLElement[]}
 */
export function volumeView(screen) {
  const muted = screen.save().muted ? [el('div', { class: 'settings-muted' }, [
    el('p', { text: t('settings.volMuted') }),
    button({
      key: 'unmute',
      text: t('settings.volTurnOn'),
      className: 'btn--primary',
      onClick: () => screen.change({ muted: false, soundChosen: true }),
    }),
  ])] : [];
  return [...muted, ...SLIDERS.map((entry) => slider(screen, entry))];
}
