/* Mục "Phím tắt" và hàng phím tắt trong thẻ dịch */

import { h } from '../../ui/dom.js';
import { $ } from '../../ui/static-page.js';
import { lozenge } from '../../ui/widgets.js';

/* Tên lệnh -> chỗ hiện trong thẻ dịch */
const INLINE = {
  'translate-selection': '#scTranslate', 'save-selection': '#scSave', 'quick-meaning': '#scQuick', 'ocr-region': '#scOcr', 'translate-page': '#scPage'
};
const LABELS = {
  'translate-selection': 'Dịch đầy đủ (nghĩa, phát âm, ví dụ…)',
  'quick-meaning': 'Chỉ dịch nghĩa (nhanh)',
  'save-selection': 'Lưu từ đang bôi đen',
  'ocr-region': 'Dịch vùng trên màn hình (OCR bằng AI)',
  'translate-page': 'Dịch nội dung chính của trang (AI)',
  _execute_action: 'Mở popup Vocab Lock'
};

const FULL = 'Dịch đầy đủ: nghĩa, phát âm, ví dụ…';
/* on(settings): thao tác đang bật hay tắt; bỏ trống thì lúc nào cũng dùng được */
const GESTURES = [
  { name: 'Giữ Alt + nhấp đúp vào từ', desc: FULL, on: (s) => s.translateTrigger === 'altdblclick' },
  { name: 'Nhấn Ctrl 2 lần khi đang bôi đen', desc: FULL, on: (s) => s.translateTrigger === 'ctrldouble' },
  { name: 'Bôi đen chữ → nút ✨', desc: 'Dịch đầy đủ ngay cạnh chữ vừa bôi đen', on: (s) => s.quickTranslate !== false },
  { name: 'Chuột phải → Dịch … bằng AI', desc: 'Dịch đầy đủ khi đang bôi đen chữ' },
  { name: 'Chuột phải → Dịch vùng trên màn hình bằng AI', desc: 'Kéo chọn một vùng để OCR + dịch' },
  { name: 'Chuột phải → Lưu … vào Vocab Lock', desc: 'Lưu từ đang bôi đen kèm ngữ cảnh' },
  { name: 'Kéo chuột qua phụ đề YouTube', desc: 'Dịch cả cụm từ theo ngữ cảnh, khi đang bật thuyết minh hoặc phụ đề Việt' }
];

function keys(shortcut) {
  const text = String(shortcut || '').trim();
  return text ? text.split(/\s*\+\s*/).map((k) => h('kbd', {}, k))
    : [h('span', { class: 'sc-empty' }, 'Chưa đặt'), h('span', { class: 'sc-warn' }, 'Phím bị trùng hoặc chưa gán')];
}
const line = (name, desc, end) => h('div', { class: 'sc-line' },
  h('div', { class: 'sc-action' }, h('div', { class: 't' }, name), desc ? h('div', { class: 'd' }, desc) : null), end);

export function createShortcuts({ state, browser }) {
  async function renderKeys() {
    const list = await browser.shortcuts();
    for (const [name, sel] of Object.entries(INLINE)) {
      const { shortcut } = list.find((c) => c.name === name) || {};
      // Lệnh này cố ý không gán phím sẵn
      const unset = name === 'translate-page' && !shortcut;
      $(sel).replaceChildren(...(unset ? [h('span', { class: 'sc-empty' }, 'Chưa gán — gán tại chrome://extensions/shortcuts')] : keys(shortcut)));
    }
    const rows = list.filter((c) => c.name === '_execute_action' || c.description)
      .map((c) => line(LABELS[c.name] || c.description || c.name, '', h('span', { class: 'sc-keys' }, keys(c.shortcut))));
    $('#scTable').replaceChildren(...(rows.length ? rows : [h('div', { class: 'helper' }, 'Trình duyệt không trả về phím tắt nào.')]));
  }

  for (const sel of ['#tShortcutBtn', '#scChangeBtn']) $(sel).addEventListener('click', () => browser.openShortcutSettings());
  window.addEventListener('focus', renderKeys); // vừa đổi phím ở tab khác rồi quay lại
  renderKeys();

  return {
    onSettings() {
      $('#scMouse').replaceChildren(...GESTURES.map(({ name, desc, on }) => line(name, desc,
        on ? h('div', { class: 'sc-tags' }, on(state.settings) ? lozenge('Đang dùng', 'success') : lozenge('Tắt')) : null)));
    }
  };
}
