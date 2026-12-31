/* Giọng đọc của máy qua chrome.tts. Cổng `voice` của lõi */

let voiceCache = null;
async function pickVoice(lang) {
  if (!voiceCache) voiceCache = await new Promise((r) => chrome.tts.getVoices((v) => r(v || [])));
  const cands = voiceCache.filter((v) => (v.lang || '').toLowerCase() === lang.toLowerCase());
  const best = cands.find((v) => /natural|online|neural/i.test(v.voiceName || '')) || cands[0];
  return best && best.voiceName;
}

export const chromeVoice = {
  async speak(text, { lang, rate }) {
    if (!chrome.tts) return false;
    const opts = { lang, rate };
    try {
      const voiceName = await pickVoice(lang);
      if (voiceName) opts.voiceName = voiceName;
    } catch (e) { /* để trình duyệt tự chọn giọng */ }
    return new Promise((resolve) => {
      chrome.tts.speak(text, opts, () => resolve(!chrome.runtime.lastError));
    });
  }
};
