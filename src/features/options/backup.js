/* Xuất và nhập file: JSON để sao lưu (từ, tiến độ học, cài đặt), CSV để mở bằng Excel */

import { createBackup, looksLikeJson, readBackup } from '../../core/words/backup.js';
import { parseWordTable, wordsToCsv } from '../../core/words/table.js';
import { download } from '../../ui/download.js';
import { $ } from '../../ui/static-page.js';
import { CSV_TYPE } from './bulk-add.js';

function today() {
  const d = new Date(), two = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}

/** ipaOf(từ): phiên âm đang hiện trong bảng từ */
export function createBackupPanel({ client, send, flag }, { ipaOf }) {
  $('#export').addEventListener('click', async () => {
    const { words, settings } = await client.getState();
    download(`vocab-lock-${today()}.json`, createBackup(words, settings), 'application/json');
    flag('success', `Đã xuất ${words.length} từ`, 'File nằm trong thư mục Tải xuống.');
  });
  $('#exportCsv').addEventListener('click', async () => {
    const { words } = await client.getState();
    download(`vocab-lock-${today()}.csv`, wordsToCsv(words, ipaOf), CSV_TYPE);
    flag('success', `Đã xuất ${words.length} từ ra CSV`, 'Mở được bằng Excel / Google Sheets.');
  });

  const replacing = () => $('input[name=mode]:checked').value === 'replace';
  const confirmReplace = (n) => confirm(`Thay toàn bộ danh sách hiện tại bằng ${n} từ trong file?`);
  const failed = () => flag('error', 'Chưa nhập được', 'Tải lại trang này rồi thử lại.');

  async function importTable(text) {
    const { items, errors } = parseWordTable(text, { csv: true });
    const valid = items.filter((i) => i.vi), skipped = errors.length + items.length - valid.length;
    if (!valid.length) { flag('error', 'Không đọc được từ nào trong file', 'Cần ít nhất cột Từ và cột Nghĩa. Bấm “Tải file mẫu” để xem cách điền.'); return; }
    const replace = replacing();
    if (replace && !confirmReplace(valid.length)) return;
    const r = await send({ type: replace ? 'replaceWords' : 'addWords', items: valid });
    if (!r || !r.ok) { failed(); return; }
    flag('success', replace ? `Đã thay bằng ${r.count} từ` : `Nhập xong: thêm ${r.added}, cập nhật ${r.updated}`, skipped ? `Bỏ qua ${skipped} dòng thiếu từ hoặc nghĩa.` : '');
  }

  async function importJson(text) {
    const { words, settings, error } = readBackup(text);
    if (error) { flag('error', 'File không hợp lệ', error); return; }
    const replace = replacing();
    if (replace && !confirmReplace(words.length)) return;
    const r = await send({ type: 'importBackup', words, settings, replace });
    if (!r || !r.ok) failed();
    else if (replace) flag('success', `Đã thay bằng ${r.count} từ`);
    else flag('success', 'Gộp xong', `Thêm ${r.added}, cập nhật ${r.updated}, giữ nguyên ${r.kept}.`);
  }

  $('#importFile').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    await (looksLikeJson(file.name, text) ? importJson : importTable)(text);
  });
}
