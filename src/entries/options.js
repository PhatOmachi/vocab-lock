import { createOptions } from '../features/options/options.js';
import { chromeBrowser } from '../platform/chrome/browser.js';
import { createChromeClient } from '../platform/chrome/client.js';
import { viVoice } from '../platform/web/vi-voice.js';

createOptions({ client: createChromeClient(), browser: chromeBrowser, findVoice: viVoice });
