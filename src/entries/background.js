/* Service worker: ghép lõi với Chrome */

import { createApp } from '../core/app.js';
import { clean } from '../core/util/text.js';
import { offscreenPlayer, offscreenRecorder } from '../platform/chrome/offscreen-host.js';
import { captureRegion } from '../platform/chrome/screen.js';
import { serve } from '../platform/chrome/server.js';
import { chromeStorage } from '../platform/chrome/storage.js';
import { activeTab, injectIntoOpenTabs, sendToTab, togglePageTranslate } from '../platform/chrome/tabs.js';
import { everyHalfMinute } from '../platform/chrome/ticker.js';
import { createMenus, onTrigger } from '../platform/chrome/triggers.js';
import { chromeVoice } from '../platform/chrome/voice.js';
import { webAudioStore } from '../platform/web/audio-store.js';

const TTS_KEEP = 240; // số câu thuyết minh giữ lại để xem lại (khoảng 3 video 10 phút)

const storage = chromeStorage('local');
export const app = createApp({
  storage,
  session: chromeStorage('session'),
  fetch: (...args) => fetch(...args),
  player: offscreenPlayer,
  recorder: offscreenRecorder,
  voice: chromeVoice,
  audioStore: webAudioStore({ name: 'vl-tts', keep: TTS_KEEP }),
  log: (entry) => console.info('[VL ai]', entry)
});

/* Lệnh chỉ có ở bản extension */
serve({
  ...app.commands,

  /** Nút "Dịch trang" trong popup */
  async pageTrStart() {
    const tab = await activeTab();
    return tab ? togglePageTranslate(tab.id) : { ok: false, error: 'Không tìm thấy tab đang mở.' };
  },

  /** Chụp vùng đã chọn rồi đọc + dịch. Chụp trước mọi việc khác để ảnh không dính vòng xoay chờ của trang */
  async aiOcr(m, { sender }) {
    const img = await captureRegion(sender && sender.tab, m);
    const r = await app.readImage(img);
    return r.ok ? { ...r, image: 'data:image/jpeg;base64,' + img.b64, width: img.width, height: img.height } : r;
  },

  async openOptions(m) {
    await chrome.tabs.create({ url: chrome.runtime.getURL('options.html#' + (m.page || 'ai')) });
    return { ok: true };
  }
});

onTrigger({
  async save(tab, text) {
    if (await sendToTab(tab.id, { type: 'openSaveBox', text })) return;
    // Trang không cho chạy script: mở popup và điền sẵn từ
    if (text) await storage.set({ draftWord: clean(text, 120) });
    await chrome.action.openPopup().catch(() => {});
  },
  translate: (tab, text) => sendToTab(tab.id, { type: 'openTranslate', text }),
  quick: (tab) => sendToTab(tab.id, { type: 'openTranslate', text: null, quick: true }),
  ocr: (tab) => sendToTab(tab.id, { type: 'startOcr' }),
  page: (tab) => togglePageTranslate(tab.id)
});

const ensureTicker = everyHalfMinute('vocab-lock-tick', () => app.quiz.tick());

chrome.runtime.onInstalled.addListener(async () => {
  createMenus();
  await app.install();
  ensureTicker();
  injectIntoOpenTabs();
  app.pronunciation.backfill();
});

chrome.runtime.onStartup.addListener(() => {
  ensureTicker();
  app.pronunciation.backfill();
  app.quiz.reschedule(); // câu đang chờ vẫn giữ nguyên sau khi tắt / mở lại trình duyệt
});
