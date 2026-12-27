/**
 * @file What every part of `ui/base` sets up once (pips-engine: the shared texts,
 * the focus ring and the heading face), with this game's own words.
 */

import 'pips-engine/ui/base/register.js';
import { registerMessages } from '../../i18n/index.js';
import messages from './messages.js';

registerMessages('base', messages);
