/* Các kiểu câu hỏi. Thêm kiểu mới: thêm một mục vào QUIZ_MODES (và phần vẽ ở features/lock). */

import { shuffle } from '../util/random.js';
import { clean, fold } from '../util/text.js';
import { findInSentence, meanings } from '../words/grading.js';

function buildChoices(w, words) {
  const mine = new Set(meanings(w.vi).map(fold));
  const seen = new Set();
  const others = [];
  for (const x of shuffle(words.filter((x) => x.id !== w.id))) {
    const m = meanings(x.vi)[0];
    const f = fold(m);
    if (!m || mine.has(f) || seen.has(f)) continue;
    seen.add(f);
    others.push(m);
    if (others.length === 3) break;
  }
  if (others.length < 3) return null;
  return shuffle([{ text: meanings(w.vi)[0] || w.vi, correct: true }, ...others.map((t) => ({ text: t, correct: false }))]);
}

/** Câu điền từ lấy từ câu ví dụ hoặc câu gốc đã lưu */
function clozeFromSaved(w) {
  for (const s of [w.example, w.context]) {
    const ans = findInSentence(s, w.en);
    if (ans) return { sentence: clean(s), answer: ans, vi: s === w.example ? w.exampleVi || '' : '', ai: false };
  }
  return null;
}

/**
 * usable({ w, words, caps }): hỏi kiểu này được không (mặc định là được)
 * prepare({ w, words, caps, learner }): dữ liệu kèm theo câu hỏi, null nếu không tạo được
 */
export const QUIZ_MODES = {
  meaning: { label: 'Nghĩa của từ' },
  reverse: { label: 'Đoán từ' },
  choice: {
    label: 'Trắc nghiệm',
    usable: ({ w, words }) => !!buildChoices(w, words),
    prepare({ w, words }) {
      const choices = buildChoices(w, words);
      return choices && { choices };
    }
  },
  cloze: {
    label: 'Điền vào chỗ trống',
    usable: ({ w, caps }) => !!(caps.llm || clozeFromSaved(w)),
    async prepare({ w, caps, learner }) {
      // Ưu tiên câu do AI tạo mới (đa dạng), lỗi thì dùng câu ví dụ / câu gốc đã lưu
      const cloze = (caps.llm && (await learner.cloze(w).catch(() => null))) || clozeFromSaved(w);
      return cloze && { cloze };
    }
  },
  speak: { label: 'Luyện phát âm', usable: ({ caps }) => !!(caps.deepgram && caps.mic) }
};

export const MODE_LABELS = Object.fromEntries(Object.entries(QUIZ_MODES).map(([id, m]) => [id, m.label]));

export const usableModes = (enabled, ctx) => Object.entries(QUIZ_MODES)
  .filter(([id, m]) => enabled[id] && (!m.usable || m.usable(ctx))).map(([id]) => id);

export async function prepareMode(id, ctx) {
  const m = QUIZ_MODES[id];
  const extra = m.prepare ? await m.prepare(ctx) : {};
  return extra ? { mode: id, ...extra } : null;
}
