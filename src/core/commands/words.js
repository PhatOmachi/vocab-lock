import { clean } from '../util/text.js';
import { checkMeaning } from '../words/grading.js';
import { EXTRA_FIELDS, restoreWord } from '../words/word.js';

const list = (a) => (Array.isArray(a) ? a : []);

/* Lệnh về kho từ và cài đặt */
export const wordCommands = ({ words, settings, quiz, pronunciation }) => ({
  async addWord(m) {
    const item = { en: m.en, vi: m.vi, note: m.note };
    for (const f of EXTRA_FIELDS) if (m[f]) item[f] = m[f];
    const r = await words.addMany([item]);
    if (r.invalid) return { ok: false, error: 'Cần nhập cả từ tiếng Anh và nghĩa tiếng Việt.' };
    return { ok: true, status: r.updated ? 'updated' : 'added' };
  },

  addWords: (m) => words.addMany(list(m.items)),

  /** Thêm một nghĩa được chấp nhận cho từ */
  async addMeaning(m) {
    const meaning = clean(m.meaning, 80);
    if (!meaning) return { ok: false };
    const word = await words.update(m.wordId, (w) => {
      if (!checkMeaning(meaning, w.vi, false)) w.vi = clean(`${w.vi}, ${meaning}`);
    });
    return { ok: !!word, word };
  },

  /** Sửa tay một từ. code: 'missing' | 'dup' | 'gone' khi không lưu được */
  async editWord(m) {
    const f = m.fields || {};
    if (!clean(f.en, 120) || !clean(f.vi)) return { ok: false, code: 'missing' };
    const code = await words.edit(m.id, f);
    return { ok: code === 'ok', code };
  },
  async toggleLearned(m) {
    const w = await words.toggleLearned(m.id);
    return { ok: !!w, learned: !!w && w.learned };
  },
  removeWord: async (m) => ({ ok: await words.remove(m.id) }),
  /** Điền ô còn trống của các từ đã lưu bằng gợi ý của AI */
  fillWords: async (m) => ({ ok: true, count: await words.fillBlanks(list(m.items)) }),

  /** Thay cả danh sách bằng các dòng đọc từ bảng */
  async replaceWords(m) {
    const count = await words.replaceAll(list(m.items).map(restoreWord).filter(Boolean));
    pronunciation.backfill();
    return { ok: true, count };
  },
  /** Nhập file sao lưu. replace: thay cả từ lẫn cài đặt; không thì gộp từ, giữ cài đặt */
  async importBackup(m) {
    const incoming = list(m.words).map(restoreWord).filter(Boolean);
    const r = m.replace ? { count: await words.replaceAll(incoming) } : await words.merge(incoming);
    if (m.replace && m.settings) await settings.replace(m.settings);
    await quiz.reschedule();
    pronunciation.backfill();
    return { ok: true, ...r };
  },

  /** Đổi vài mục cài đặt. reschedule: tính lại giờ hỏi kế */
  async patchSettings(m) {
    const next = await settings.patch(m.patch || {});
    if (m.reschedule) await quiz.reschedule();
    return { ok: true, settings: next };
  }
});
