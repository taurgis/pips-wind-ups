/** @file The shared texts of the settings and the grown-ups corner (pips-engine), with this game's own words. */
import shared from 'pips-engine/ui/settings/messages.js';
import { mergeMessages } from '../../i18n/index.js';
import own from './own-messages.js';

export default mergeMessages(shared, own);
