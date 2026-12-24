import { createPopup } from '../features/popup/popup.js';
import { chromeBrowser } from '../platform/chrome/browser.js';
import { createChromeClient } from '../platform/chrome/client.js';

createPopup({ client: createChromeClient(), browser: chromeBrowser });
