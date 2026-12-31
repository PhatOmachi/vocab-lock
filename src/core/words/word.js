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

/** Từ đọc từ file sao lưu: giữ tiến độ học, bỏ dữ liệu lạ. Thiếu từ hoặc nghĩa thì trả null */
export function restoreWord(w) {
  if (!w || typeof w !== 'object') return null;
  const en = clean(w.en, 120), vi = clean(w.vi);
  if (!en || !vi) return null;
  const count = (v) => (Number.isFinite(+v) && +v >= 0 ? Math.floor(+v) : 0);
  const base = newWord({ ...w, en, vi });
  return {
    ...base,
    id: typeof w.id === 'string' && w.id ? w.id : base.id,
    learned: !!w.learned,
    correct: count(w.correct), wrong: count(w.wrong), streak: count(w.streak), lastAsked: count(w.lastAsked),
    createdAt: count(w.createdAt) || base.createdAt,
    updatedAt: count(w.updatedAt) || base.updatedAt
  };
}

/** Còn thiếu phần nào AI điền được không */
export const isIncomplete = (w) => !w.pos || !w.reading || !w.example;

/** Điền các ô còn trống của từ bằng gợi ý, ô đã có chữ thì giữ nguyên */
export function fillBlanks(w, hint) {
  const put = (k, max = 300) => { if (!w[k] && hint[k]) w[k] = clean(hint[k], max); };
  put('vi');
  put('pos', 20);
  put('reading');
  if (!w.example && hint.example) { put('example'); put('exampleVi'); }
  if (!w.ipaCustom) put('ipaAI');
  return w;
}
