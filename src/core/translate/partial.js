/* Đọc câu trả lời JSON của AI khi còn đang viết dở hoặc bị hỏng */

function cleanVi(v) {
  if (typeof v !== 'string') return '';
  return v.replace(/\s+/g, ' ').trim().slice(0, 1500);
}

/**
 * Phân tích kết quả batch từ AI.
 * @param {Object|Array} r — {t:[…]} hoặc mảng
 * @param {number[]} ids — id đã gửi
 */
export function parseBatch(r, ids) {
  const idList = Array.isArray(ids) ? ids.map(Number).filter((n) => Number.isInteger(n)) : [];
  const allowed = new Set(idList);

  let arr = [];
  if (Array.isArray(r)) arr = r;
  else if (r && Array.isArray(r.t)) arr = r.t;

  const t = [];
  const seen = new Set();
  for (const item of arr) {
    if (!item || typeof item !== 'object') continue;
    const id = Number(item.id);
    if (!Number.isInteger(id) || !allowed.has(id) || seen.has(id)) continue;
    const vi = cleanVi(item.vi);
    if (!vi) continue;
    seen.add(id);
    t.push({ id, vi });
  }

  const got = new Set(t.map((x) => x.id));
  const missing = idList.filter((id) => !got.has(id));
  return { t, missing };
}

const ROW_RE =
  /\{\s*(?:"id"\s*:\s*"?(\d+)"?\s*,\s*"vi"\s*:\s*"((?:[^"\\]|\\.)*)"|"vi"\s*:\s*"((?:[^"\\]|\\.)*)"\s*,\s*"id"\s*:\s*"?(\d+)"?)\s*\}/g;

function decodeJsonString(raw) {
  try {
    return JSON.parse('"' + raw + '"');
  } catch (e) {
    return raw;
  }
}

/**
 * Tìm các object {"id":N,"vi":"..."} đã hoàn chỉnh trong text, bắt đầu từ startAt.
 * Trả về { rows: [{id, vi}], next } với next là index ngay sau object cuối cùng.
 */
export function extractRows(text, startAt) {
  const s = String(text == null ? '' : text);
  const from = startAt || 0;
  const re = new RegExp(ROW_RE.source, 'g');
  re.lastIndex = from;
  const rows = [];
  let next = from;
  let m;
  while ((m = re.exec(s))) {
    const id = Number(m[1] != null ? m[1] : m[4]);
    const vi = decodeJsonString(m[2] != null ? m[2] : m[3]);
    next = re.lastIndex;
    if (typeof vi === 'string' && vi.trim()) rows.push({ id, vi });
  }
  return { rows, next };
}

/**
 * Vớt các dòng {"id":N,"vi":"..."} từ câu trả lời có JSON hỏng (ngoặc kép không thoát, xuống dòng thô, đứt giữa chừng).
 * Trả về [{id, vi}]; dòng chưa đóng thì bỏ.
 */
export function looseRows(text) {
  const re = /\{\s*"id"\s*:\s*"?(\d+)"?\s*,\s*"vi"\s*:\s*"([\s\S]*?)"\s*\}(?=\s*(?:[,\]{}]|$))/g;
  return [...String(text == null ? '' : text).matchAll(re)].map((m) => {
    let vi;
    try { vi = JSON.parse('"' + m[2] + '"'); } catch (e) { vi = m[2].replace(/\\[nrt]/g, ' ').replace(/\\(.)/g, '$1').replace(/\s+/g, ' '); }
    return { id: Number(m[1]), vi };
  });
}

/**
 * Lấy giá trị string (có thể chưa đóng) của lần xuất hiện đầu tiên "key":"..." trong text.
 * Trả về '' nếu chưa thấy key. Bỏ escape đuôi dở dang (\ hoặc \uXXX).
 */
export function partialString(text, key) {
  const s = String(text == null ? '' : text);
  const k = String(key == null ? '' : key).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const open = new RegExp('"' + k + '"\\s*:\\s*"');
  const found = open.exec(s);
  if (!found) return '';
  let i = found.index + found[0].length;
  let raw = '';
  while (i < s.length) {
    const ch = s[i];
    if (ch === '"') break;
    if (ch === '\\') {
      if (i + 1 >= s.length) break;
      const esc = s[i + 1];
      if (esc === 'u') {
        const hex = s.slice(i + 2, i + 6);
        if (!/^[0-9a-fA-F]{4}$/.test(hex)) break;
        raw += '\\u' + hex;
        i += 6;
        continue;
      }
      raw += '\\' + esc;
      i += 2;
      continue;
    }
    raw += ch;
    i += 1;
  }
  return decodeJsonString(raw.replace(/\r?\n/g, '\\n').replace(/\t/g, '\\t')); // model có thể xuống dòng thô
}
