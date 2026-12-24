/* Phần tử nhỏ dùng chung giữa các mục của trang Quản lý */

import { h } from '../../ui/dom.js';
import { icon } from '../../ui/icon.js';
import { enhanceSelect } from '../../ui/select.js';
import { $ } from '../../ui/static-page.js';

const FLAG_ICONS = { error: 'error', info: 'info', success: 'success' };

/** Thông báo nổi ở góc trái dưới, tự ẩn: flag(kind, tiêu đề, mô tả) */
export function createFlags(box) {
  return (kind, title, desc) => {
    const f = h('div', { class: `flag ${kind}`, role: 'status' }, icon(FLAG_ICONS[kind], 20),
      h('div', {}, h('div', { class: 't' }, title), desc ? h('div', { class: 'd' }, desc) : null));
    box.append(f);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => f.remove(), 4000);
  };
}

const STATUS = { ok: ['Đã kết nối', 'success'], none: ['Chưa cấu hình', ''], err: ['Lỗi', 'danger'], busy: ['Đang kiểm tra', 'info'] };
/** Nhãn tình trạng của một thẻ. state: ok | none | err | busy; text: thay chữ mặc định */
export function setStatus(sel, state, text) {
  const [label, kind] = STATUS[state];
  $(sel).textContent = text || label;
  $(sel).className = `lz ${kind}`;
}

/** Biến <select> thành dropdown, kèm các lựa chọn [{ value, label, desc }] nếu HTML chưa có sẵn */
export function setupSelect(sel, items = []) {
  $(sel).append(...items.map((it) => h('option', { value: it.value, 'data-desc': it.desc || '' }, it.label)));
  enhanceSelect($(sel));
}

/** Bấm nút thì khoá nút lại cho tới khi làm xong */
export function onBusyClick(sel, run) {
  const button = $(sel);
  button.addEventListener('click', async () => {
    button.disabled = true;
    try { await run(); } finally { button.disabled = false; }
  });
}

export const seconds = (ms) => (ms / 1000).toLocaleString('vi-VN', { maximumFractionDigits: 1 });
