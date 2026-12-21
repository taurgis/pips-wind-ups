/** Registers the shared texts once, for whoever imports a part of `ui/base`. */

import { registerMessages } from '../../i18n/index.js';
import messages from './messages.js';

registerMessages('base', messages);
