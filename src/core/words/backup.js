/* File sao lưu JSON: danh sách từ và cài đặt (không có API key) */

import { normSettings } from '../settings/defaults.js';
import { restoreWord } from './word.js';

export const createBackup = (words, settings) => JSON.stringify({
  app: 'vocab-lock', version: 2, exportedAt: new Date().toISOString(), words, settings: normSettings(settings)
}, null, 2);

/** File không phải JSON (vd .csv xuất từ Excel) thì đọc theo dạng bảng */
export const looksLikeJson = (name, text) => /\.json$/i.test(name) || /^\s*[[{]/.test(text.replace(/^\ufeff/, ''));

/** Trả { words, settings (null nếu file không có) } hoặc { error } */
export function readBackup(text) {
  let data;
  try { data = JSON.parse(text); } catch (e) { return { error: 'File không phải JSON.' }; }
  const raw = Array.isArray(data) ? data : data && data.words;
  if (!Array.isArray(raw)) return { error: 'Không tìm thấy danh sách từ trong file.' };
  return { words: raw.map(restoreWord).filter(Boolean), settings: data.settings && typeof data.settings === 'object' ? data.settings : null };
}
