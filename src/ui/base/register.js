/**
 * @file What every part of `ui/base` sets up once: the shared texts, the focus
 * ring and the heading face.
 */

import { registerMessages } from '../../i18n/index.js';
import './focus-ring.js';
import './font.js';
import drawMessages from './draw-messages.js';
import messages from './messages.js';

registerMessages('base', messages);
registerMessages('draw', drawMessages);
