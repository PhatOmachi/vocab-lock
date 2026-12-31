/* Chấm đáp án và tìm từ trong câu */

import { stripAccents } from '../util/text.js';

/** Chuẩn hoá để chấm đáp án */
export function normAnswer(s, ignoreAccents) {
  let t = String(s || '').normalize('NFC').toLowerCase();
  t = t.replace(/[.,!?;:"'“”‘’…()[\]{}<>~`]/g, ' ');
  if (ignoreAccents) t = stripAccents(t);
  return t.replace(/\s+/g, ' ').trim();
}

/** "quả táo, trái táo; (n) táo" -> ["quả táo", "trái táo", "(n) táo"] */
export function meanings(vi) {
  return String(vi || '').split(/[,;\/|\n]+/).map((s) => s.trim()).filter(Boolean);
}

/** Đúng nếu khớp 1 trong các nghĩa. Phần trong ngoặc () là tuỳ chọn. */
export function checkMeaning(answer, vi, ignoreAccents) {
  const a = normAnswer(answer, ignoreAccents);
  if (!a) return false;
  const cands = new Set();
  for (const m of [String(vi || ''), ...meanings(vi)]) {
    cands.add(normAnswer(m, ignoreAccents));
    cands.add(normAnswer(m.replace(/\([^)]*\)/g, ' '), ignoreAccents));
  }
  cands.delete('');
  return cands.has(a);
}

/** So khớp từ tiếng Anh (không phân biệt hoa thường, gạch nối, "to " ở đầu động từ) */
export function normEnglish(s) {
  return String(s || '').toLowerCase().replace(/[’`]/g, "'").replace(/[^a-z0-9' ]+/g, ' ')
    .replace(/\s+/g, ' ').trim().replace(/^to /, '');
}
export function checkEnglish(answer, targets) {
  const a = normEnglish(answer);
  return !!a && targets.some((t) => normEnglish(t) === a);
}

/** Tìm từ trong câu (kể cả dạng chia: s, ed, ing...) -> trả về đúng chữ trong câu */
export function findInSentence(sentence, en) {
  const esc = String(en).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
  if (!esc) return null;
  const m = String(sentence || '').match(new RegExp(`\\b(${esc}[a-z]*)\\b`, 'i'));
  return m ? m[1] : null;
}

/** "quả táo" -> "q _ _   t _ _" */
export function maskWord(s) {
  return String(s).trim().split(/\s+/)
    .map((w) => [...w].map((c, i) => (i === 0 ? c : '_')).join(' '))
    .join('   ');
}
