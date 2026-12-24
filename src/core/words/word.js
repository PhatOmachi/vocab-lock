/* Một từ trong kho */

import { clean, cleanText, uid } from '../util/text.js';

// ipaCustom: phiên âm bạn tự nhập (ưu tiên hơn từ điển); ipaAI: phiên âm AI gợi ý (dự phòng khi từ điển không có)
export const EXTRA_FIELDS = ['pos', 'example', 'exampleVi', 'reading', 'ipaAI', 'ipaCustom', 'context'];

export function newWord(w) {
  const now = Date.now();
  const o = {
    id: uid(), en: clean(w.en, 120), vi: clean(w.vi), note: cleanText(w.note),
    learned: false, correct: 0, wrong: 0, streak: 0, lastAsked: 0,
    createdAt: now, updatedAt: now
  };
  for (const f of EXTRA_FIELDS) o[f] = clean(w[f], f === 'context' ? 400 : 300);
  return o;
}
