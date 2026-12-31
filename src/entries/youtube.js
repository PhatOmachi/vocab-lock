/* Script chạy trên YouTube, cùng cửa sổ với content.js */

import { createDub } from '../features/youtube/dub.js';
import { createChromeClient } from '../platform/chrome/client.js';
import { viVoice } from '../platform/web/vi-voice.js';

/** Hộp dịch nhanh của content.js */
const dictionary = {
  quick: (...args) => window.VLUI.quick(...args),
  close: () => window.VLUI.close(),
  get mode() { return window.VLUI.mode; },
  get host() { return window.VLUI.host; },
  /** Hàm dịch dòng phụ đề đang hiện, cho Alt + W khi không bôi đen gì */
  onLine(fn) { window.VLUI.caption = fn; }
};

if (window.top === window && !window.__vlDub) {
  window.__vlDub = true;
  createDub({ client: createChromeClient(), dictionary, findVoice: viVoice });
}
