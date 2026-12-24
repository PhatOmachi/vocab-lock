import { ipaToVi } from '../speech/ipa-vi.js';
import { pronFor } from '../speech/pronunciation.js';

/* Lệnh phát âm và thu âm */
export const speechCommands = ({ pronunciation, speaker, recorder, deepgram, secrets, words, settings }) => ({
  async getPron(m) {
    const { accent } = await settings.get();
    const [entry, word] = await Promise.all([pronunciation.lookup(m.en), words.find(m.en)]);
    const { ipa: dict, audio } = pronFor(entry, accent);
    // Ưu tiên phiên âm bạn tự nhập > từ điển > AI gợi ý
    const ipa = (word && word.ipaCustom) || dict || (word && word.ipaAI) || '';
    // readingAuto: cách đọc kiểu Việt tự đổi từ IPA (dùng khi chưa có cách đọc do bạn/AI cung cấp)
    return { ok: true, ipa, reading: (word && word.reading) || '', readingAuto: ipa ? ipaToVi(ipa) : '', hasAudio: !!audio, found: !!(entry && entry.found) };
  },

  speak: (m) => speaker.word(m.en, m.slow),
  speakSentence: (m) => speaker.sentence(m.en, m.slow),

  /** Chạy nền, không bắt người gọi chờ */
  async backfillPron() { pronunciation.backfill(); return { ok: true }; },

  async recStart(m) {
    if (!(await secrets.get()).deepgramKey) return { ok: false, error: 'no-key' };
    const r = await recorder.start({ maxMs: m.maxMs || 8000 });
    if (r.error === 'mic-denied') await secrets.refreshCaps({ mic: false });
    return r;
  },
  recStop: async (m) => recorder.stop(await deepgram.recognizer(m.lang)),
  async recCancel() { await recorder.cancel(); return { ok: true }; }
});
