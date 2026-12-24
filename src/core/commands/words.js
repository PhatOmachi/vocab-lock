import { clean } from '../util/text.js';
import { checkMeaning } from '../words/grading.js';
import { EXTRA_FIELDS } from '../words/word.js';

/* Lệnh về kho từ và cài đặt */
export const wordCommands = ({ words, settings, quiz }) => ({
  async addWord(m) {
    const item = { en: m.en, vi: m.vi, note: m.note };
    for (const f of EXTRA_FIELDS) if (m[f]) item[f] = m[f];
    const r = await words.addMany([item]);
    if (r.invalid) return { ok: false, error: 'Cần nhập cả từ tiếng Anh và nghĩa tiếng Việt.' };
    return { ok: true, status: r.updated ? 'updated' : 'added' };
  },

  addWords: (m) => words.addMany(Array.isArray(m.items) ? m.items : []),

  /** Thêm một nghĩa được chấp nhận cho từ */
  async addMeaning(m) {
    const meaning = clean(m.meaning, 80);
    if (!meaning) return { ok: false };
    const word = await words.update(m.wordId, (w) => {
      if (!checkMeaning(meaning, w.vi, false)) w.vi = clean(`${w.vi}, ${meaning}`);
    });
    return { ok: !!word, word };
  },

  /** Đổi vài mục cài đặt. reschedule: tính lại giờ hỏi kế */
  async patchSettings(m) {
    const next = await settings.patch(m.patch || {});
    if (m.reschedule) await quiz.reschedule();
    return { ok: true, settings: next };
  }
});
