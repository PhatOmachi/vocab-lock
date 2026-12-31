/* Làm sạch chữ, tạo khoá so sánh */

export const clean = (s, max = 300) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, max);
/** Như clean nhưng giữ xuống dòng (dùng cho ghi chú): gộp khoảng trắng trong từng dòng, tối đa 1 dòng trống liên tiếp */
export const cleanText = (s, max = 1000) => String(s == null ? '' : s).replace(/\r\n?/g, '\n').split('\n')
  .map((l) => l.replace(/[ \t\f\v\u00a0]+/g, ' ').trim()).join('\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, max);
/** Như cleanText nhưng giữ cả thụt lề đầu dòng (chẵn 2 dấu cách): chữ nhiều đoạn, có danh sách, để dịch */
export const cleanLayout = (s, max = 1000) => String(s == null ? '' : s).replace(/\r\n?/g, '\n').split('\n')
  .map((l) => {
    const text = l.replace(/\s+/g, ' ').trim(), pad = l.match(/^\s*/)[0].replace(/\t/g, '  ').length;
    return text && ' '.repeat(Math.min(pad - pad % 2, 12)) + text;
  }).join('\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, max);
/** Khoá nhận diện một từ: không phân biệt hoa thường, khoảng trắng */
export const wordKey = (en) => clean(en).toLowerCase();
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export const stripAccents = (s) =>
  String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');

/** Chuẩn hoá để tìm kiếm: chữ thường, bỏ dấu, gộp khoảng trắng */
export function fold(s) {
  return stripAccents(String(s || '').normalize('NFC').toLowerCase()).replace(/\s+/g, ' ').trim();
}

/** Bọc chữ vào prompt dưới dạng chuỗi JSON để nội dung trang không lẫn với lời dặn */
export const quote = (s) => JSON.stringify(String(s || ''));

/** Mảng chuỗi đã làm sạch, tối đa max phần tử */
export const strArr = (a, max, len) => (Array.isArray(a) ? a : []).map((x) => clean(x, len)).filter(Boolean).slice(0, max);

/** FNV-1a 32-bit, trả hex 8 ký tự */
export function hashText(text) {
  const s = String(text == null ? '' : text);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}
