/* Thêm nhiều từ một lúc, và bổ sung bằng AI cho các từ đã lưu */

import { COL_LABELS, parseWordTable, sampleCsv, TABLE_COLS } from '../../core/words/table.js';
import { isIncomplete } from '../../core/words/word.js';
import { h } from '../../ui/dom.js';
import { download } from '../../ui/download.js';
import { $ } from '../../ui/static-page.js';
import { lozenge } from '../../ui/widgets.js';
import { createAiFiller } from './ai-filler.js';
import { onBusyClick } from './parts.js';

export const CSV_TYPE = 'text/csv;charset=utf-8';

export function createBulkAdd(ctx) {
  const { state, send, flag } = ctx;
  const filler = createAiFiller(ctx);
  const input = $('#bulk');
  const useAi = () => state.caps.llm && $('#bulkAi').checked;

  $('#colList').append(...TABLE_COLS.flatMap((k, i) => [...(i ? [h('span', { class: 'sep' }, '|')] : []), lozenge(COL_LABELS[k], i < 2 ? 'req' : '')]));

  /** Đọc thử những gì đang gõ để báo trước kết quả */
  function renderInfo() {
    const { items, errors, header } = parseWordTable(input.value);
    const parts = [];
    if (items.length || errors.length) {
      const noVi = items.filter((i) => !i.vi).length;
      parts.push(`Đọc được ${items.length} từ${header ? ' (có dòng tiêu đề)' : ''}`);
      if (noVi) parts.push(useAi() ? `${noVi} từ chưa có nghĩa — AI sẽ điền` : `${noVi} từ chưa có nghĩa sẽ bị bỏ qua`);
      if (errors.length) parts.push(`${errors.length} dòng không đọc được (dòng ${errors.slice(0, 5).join(', ')}${errors.length > 5 ? '…' : ''})`);
    }
    $('#bulkInfo').textContent = parts.join(' · ');
  }
  input.addEventListener('input', renderInfo);
  $('#bulkAi').addEventListener('change', renderInfo);

  onBusyClick('#bulkAdd', async () => {
    const { items, errors } = parseWordTable(input.value);
    if (!items.length) { flag('error', 'Không đọc được dòng nào', 'Dạng ngắn: word - nghĩa. Dạng đầy đủ: các cột cách nhau bằng |'); return; }
    const ai = useAi() ? await filler.run(items, 'bulkProgress') : null;
    const r = await send({ type: 'addWords', items });
    if (!r || !r.ok) { flag('error', 'Chưa lưu được', 'Tải lại trang này rồi thử lại.'); return; }
    const skipped = errors.length + r.invalid, details = [];
    if (ai && ai.total) details.push(`AI đã điền ${ai.filled.length}/${ai.total} từ${ai.stopped ? ' (đã dừng giữa chừng)' : ''}.${ai.failed ? ` Lỗi: ${ai.error}` : ''}`);
    if (skipped) details.push(`Bỏ qua ${skipped} dòng (không đọc được hoặc thiếu nghĩa) — các dòng đó vẫn giữ trong ô để bạn sửa.`);
    flag(r.added + r.updated ? 'success' : 'error', `Thêm ${r.added} từ, cập nhật ${r.updated} từ`, details.join(' '));
    input.value = items.filter((it) => !it.vi).map((it) => it.en).join('\n'); // giữ lại các từ chưa lưu được
    renderInfo();
  });
  $('#template').addEventListener('click', () => {
    download('vocab-lock-mau.csv', sampleCsv(), CSV_TYPE);
    flag('success', 'Đã tải file mẫu', 'Mở bằng Excel / Google Sheets, điền tiếp rồi nhập lại ở mục “Nhập từ file”.');
  });
  for (const sel of ['#bulkStop', '#fillStop']) $(sel).addEventListener('click', filler.stop);

  /* ---------- bổ sung cho các từ đã lưu ---------- */

  function renderFill() {
    const n = state.words.filter(isIncomplete).length;
    $('#aiFillSection').hidden = !state.caps.llm;
    $('#aiFillDesc').textContent = n
      ? `${n} từ đã lưu còn thiếu loại từ, cách đọc hoặc câu ví dụ. ${state.caps.llmName} chỉ điền phần còn trống, không sửa phần bạn đã nhập.`
      : 'Các từ đã lưu đều có đủ loại từ, cách đọc và câu ví dụ.';
    $('#aiFillBtn').disabled = !n || filler.busy;
  }

  $('#aiFillBtn').addEventListener('click', async () => {
    const targets = state.words.filter(isIncomplete).map((w) => ({ ...w }));
    if (!targets.length || filler.busy) return;
    const running = filler.run(targets, 'fillProgress');
    renderFill();
    const ai = await running;
    if (ai.filled.length) await send({ type: 'fillWords', items: ai.filled });
    flag(ai.filled.length ? 'success' : 'error', `Đã bổ sung ${ai.filled.length}/${ai.total} từ`,
      [ai.stopped ? 'Đã dừng giữa chừng.' : '', ai.failed ? `Lỗi: ${ai.error}` : ''].filter(Boolean).join(' '));
    renderFill();
  });

  return {
    onData() {
      $('#bulkAiRow').hidden = !state.caps.llm;
      renderInfo();
      renderFill();
    }
  };
}
