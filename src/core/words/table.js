import { clean, fold } from '../util/text.js';

/* ---------- Đọc dữ liệu dạng bảng: dán từ Excel / Google Sheets, cột cách nhau bằng | hoặc Tab, hoặc file CSV ---------- */
export const TABLE_COLS = ['en', 'vi', 'pos', 'ipaCustom', 'reading', 'example', 'exampleVi', 'note'];
export const COL_LABELS = {
  en: 'Từ', vi: 'Nghĩa', pos: 'Loại từ', ipaCustom: 'Phiên âm', reading: 'Cách đọc',
  example: 'Câu ví dụ', exampleVi: 'Dịch câu ví dụ', note: 'Ghi chú'
};
const HEADER_ALIASES = {
  en: ['tu', 'tu tieng anh', 'tu vung', 'word', 'en', 'english', 'tieng anh', 'term'],
  vi: ['nghia', 'nghia tieng viet', 'meaning', 'vi', 'tieng viet', 'definition'],
  pos: ['loai tu', 'tu loai', 'pos', 'type', 'part of speech'],
  ipaCustom: ['phien am', 'ipa', 'pronunciation'],
  reading: ['cach doc', 'doc', 'reading'],
  example: ['vi du', 'cau vi du', 'example', 'example sentence'],
  exampleVi: ['dich vi du', 'dich cau vi du', 'example vi', 'translation', 'dich'],
  note: ['ghi chu', 'note', 'notes']
};

/** Dòng tiêu đề → vị trí từng cột (cho phép cột theo thứ tự bất kỳ) */
function headerMap(cells) {
  const map = {};
  cells.forEach((c, i) => {
    const f = fold(c).replace(/[_*:]/g, ' ').replace(/\s+/g, ' ').trim();
    for (const [k, al] of Object.entries(HEADER_ALIASES)) {
      if (al.includes(f) && !(k in map)) { map[k] = i; break; }
    }
  });
  return Object.keys(map).length >= 2 && 'en' in map ? map : null;
}

/** Tách bảng có hỗ trợ ô trong ngoặc kép (ô chứa dấu phẩy / xuống dòng), kiểu CSV / Excel */
function parseDelimited(text, delim) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
      } else cell += ch;
      continue;
    }
    if (ch === '"' && cell.trim() === '') { quoted = true; cell = ''; continue; }
    if (ch === delim) { row.push(cell); cell = ''; continue; }
    if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
      continue;
    }
    cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

/**
 * Đọc danh sách từ từ chữ dán vào hoặc file.
 * - Dạng ngắn mỗi dòng: "word - nghĩa" / "word = nghĩa" / "word: nghĩa" / chỉ "word" (để AI điền nghĩa)
 * - Dạng đầy đủ: cột cách nhau bằng | hoặc Tab, theo thứ tự TABLE_COLS hoặc theo dòng tiêu đề
 * - opts.csv: file CSV (cột cách nhau bằng dấu phẩy hoặc chấm phẩy)
 */
export function parseWordTable(text, opts = {}) {
  text = String(text || '').replace(/^﻿/, '');
  const firstLine = (text.split(/\r?\n/).find((l) => l.trim()) || '');
  let delim = null;
  if (/\t/.test(firstLine) || (!opts.csv && /\t/.test(text))) delim = '\t';
  else if (opts.csv) delim = (firstLine.split(';').length > firstLine.split(',').length) ? ';' : ',';
  else if (/\|/.test(text)) delim = '|';
  const rows = delim ? parseDelimited(text, delim) : text.split(/\r?\n/).map((l) => [l]);

  let map = null, start = 0;
  const first = rows.findIndex((r) => r.some((c) => c.trim()));
  if (delim && first >= 0) {
    map = headerMap(rows[first]);
    if (map) start = first + 1;
  }
  const header = !!map;
  if (!map) map = Object.fromEntries(TABLE_COLS.map((k, i) => [k, i]));

  const items = [], errors = [];
  for (let i = start; i < rows.length; i++) {
    const cells = rows[i];
    if (!cells.some((c) => c.trim())) continue;
    let it;
    if (cells.length === 1) {
      const line = cells[0].trim();
      const m = line.match(/^(.+?)\s*(?:=|:|\s[-–—]\s)\s*(.+)$/);
      it = m ? { en: m[1], vi: m[2] } : { en: line };
    } else {
      it = {};
      for (const [k, idx] of Object.entries(map)) {
        const v = String(cells[idx] == null ? '' : cells[idx]).trim().replace(/\\n/g, '\n');
        if (v) it[k] = v;
      }
    }
    it.en = clean(it.en, 120);
    if (!it.en || it.en.length > 80) { errors.push(i + 1); continue; }
    if (it.vi) it.vi = clean(it.vi);
    items.push(it);
  }
  return { items, errors, header };
}

/** Ô CSV: bọc ngoặc kép khi cần */
const csvCell = (v) => {
  v = String(v == null ? '' : v);
  return /[",\n\r;]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
};
const toCsv = (rows) => '\ufeff' + [TABLE_COLS.map((k) => COL_LABELS[k]), ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n'); // BOM để Excel đọc đúng tiếng Việt

/** Danh sách từ thành CSV. ipaOf(từ): phiên âm đang hiện */
export const wordsToCsv = (words, ipaOf) => toCsv(words.map((w) => TABLE_COLS.map((k) => (k === 'ipaCustom' ? ipaOf(w) : w[k] || ''))));

/** File mẫu để điền rồi nhập lại */
export const sampleCsv = () => toCsv([
  ['cutover', 'quá trình cắt chuyển, chuyển đổi hệ thống', 'n', '/ˈkʌtˌoʊvər/', 'CẮT-âu-vơ',
    'The final cutover to the new software is scheduled for midnight.',
    'Việc chuyển đổi cuối cùng sang phần mềm mới được lên lịch vào nửa đêm.', 'Thuật ngữ IT'],
  ['impacts', 'ảnh hưởng, tác động', 'v', '', '', 'The new policy directly impacts our daily workflow.', '', ''],
  ['resilient', 'kiên cường, dẻo dai', '', '', '', '', '', '']
]);
