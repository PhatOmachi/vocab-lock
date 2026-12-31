/* Giữ bố cục (đoạn, xuống dòng, danh sách) khi dịch chữ nhiều dòng */

import { clean, cleanLayout } from '../util/text.js';

export const isMultiline = (text) => String(text || '').includes('\n');

/** Lời dặn thêm cho AI, '' nếu chữ gốc chỉ có một dòng */
export const layoutRule = (text) => (isMultiline(text)
  ? '\nThe text has several lines. Keep its layout: keep every line break, blank line, indentation and list marker ("1.", "-") exactly where it is in the source, and do not merge or add lines. Write each line break as \\n inside the JSON string.'
  : '');

/** Bản dịch do AI trả về. Gốc một dòng thì ra một dòng; model có thể trả mảng dòng hoặc viết "\n" thành hai ký tự */
export function readLayout(value, source, max) {
  if (!isMultiline(source)) return clean(value, max);
  const s = Array.isArray(value) ? value.join('\n') : String(value == null ? '' : value);
  return cleanLayout(isMultiline(s) ? s : s.replace(/\\n/g, '\n'), max);
}
