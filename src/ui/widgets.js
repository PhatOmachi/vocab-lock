/* Phần tử giao diện dùng chung, không gọi lõi */

import { h } from './dom.js';
import { icon } from './icon.js';

export const spinner = () => h('span', { class: 'spin', 'aria-hidden': 'true' });
export const lozenge = (text, kind = '') => h('span', { class: `lz ${kind}` }, text);

export function btn(label, { kind = '', icon: name, onclick, type = 'button', title } = {}) {
  return h('button', { class: `btn ${kind}`, type, title, onclick }, name ? icon(name) : null, label ? h('span', {}, label) : null);
}
/** Nút chỉ có icon */
export const iconBtn = (name, title, onclick, size = 16) =>
  h('button', { class: 'ibtn', type: 'button', title, 'aria-label': title.replace(/ \(.*\)$/, ''), onclick }, icon(name, size));
export const closeBtn = (onclick) => iconBtn('close', 'Đóng (Esc)', onclick);

const MSG_ICONS = { error: 'error', success: 'success', info: 'info', ai: 'sparkles' };
/** Dòng thông báo nhỏ. kind: error | success | info | ai; text rỗng thì ẩn */
export function setMsg(el, kind, text, { loading = false } = {}) {
  el.className = `imsg ${kind || ''}`;
  el.textContent = '';
  if (!text) return;
  el.append(loading ? spinner() : icon(MSG_ICONS[kind] || 'info', 16), h('span', {}, text));
}
/** Tạo sẵn một dòng thông báo */
export function message(kind, text, opts) {
  const el = h('div', { class: 'imsg', 'aria-live': 'polite' });
  setMsg(el, kind, text, opts);
  return el;
}

const SECTION_ICONS = { discovery: 'sparkles', success: 'success' };
export function sectionMsg(kind, title, desc) {
  return h('div', { class: `smsg ${kind}` }, icon(SECTION_ICONS[kind] || 'info', 20),
    h('div', {}, h('div', { class: 'smsg-title' }, title), desc ? h('div', { class: 'smsg-desc' }, desc) : null));
}

export function field(label, input, { optional, helper } = {}) {
  return h('div', {},
    h('label', { class: 'flabel' }, label, optional ? h('span', { class: 'optional' }, ' (không bắt buộc)') : null),
    h('div', { class: 'tf' }, input),
    helper ? h('div', { class: 'helper' }, helper) : null);
}

/** Câu ví dụ kèm bản dịch */
export const exampleBlock = (en, vi) => (en ? h('div', { class: 'example' }, en, vi ? h('span', { class: 'vi' }, vi) : null) : null);

/** Danh sách từ kèm nút lưu */
export const wordRow = (w, onSave) => h('div', { class: 'tword' },
  h('span', { class: 'en' }, w.en), h('span', { class: 'vi' }, w.vi ? `– ${w.vi}` : ''), btn('+ Lưu', { onclick: onSave }));

/** Ô ghi chú tự giãn theo nội dung. Trả hàm tính lại chiều cao */
export function autoGrow(textarea, max, extra = 0) {
  const grow = () => {
    textarea.style.height = 'auto';
    textarea.style.height = Math.min(textarea.scrollHeight + extra, max) + 'px';
  };
  textarea.addEventListener('input', grow);
  return grow;
}

/** Ctrl / ⌘ + Enter ở bất cứ ô nào trong form thì gửi form */
export function submitOnCtrlEnter(form) {
  form.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); form.requestSubmit(); }
  });
}

/** Phần AI gợi ý thêm cho từ (loại từ, cách đọc, ví dụ) trong khung aipanel */
export function fillAiPanel(panel, { pos, reading, example, exampleVi }) {
  const row = (...kids) => h('div', { class: 'row' }, ...kids);
  const rows = [];
  if (pos || reading) rows.push(row(pos ? h('span', { class: 'lbl' }, pos) : null, pos && reading ? ' · ' : null, reading ? `đọc: ${reading}` : null));
  if (example) {
    rows.push(row(h('i', {}, example)));
    if (exampleVi) rows.push(row(exampleVi));
  }
  panel.textContent = '';
  panel.hidden = !rows.length;
  if (rows.length) panel.append(icon('sparkles', 16), h('div', {}, ...rows));
}

/** Nút đổi nhãn một lúc để báo kết quả. run trả nhãn tạm ('' = giữ nguyên) */
export function actionBtn(label, run, { kind = 'subtle', back = 1600 } = {}) {
  const b = btn(label, { kind });
  b.addEventListener('click', async () => {
    if (b.disabled) return;
    b.disabled = true;
    const result = await Promise.resolve().then(run).catch(() => '');
    b.disabled = false;
    if (!result) return;
    const span = b.querySelector('span');
    span.textContent = result;
    setTimeout(() => { if (span.isConnected) span.textContent = label; }, back);
  });
  return b;
}

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* thử cách cũ */ }
  try {
    const ta = h('textarea', { value: text });
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch (e) { return false; }
}

export const copyBtn = (getText) => actionBtn('Sao chép',
  async () => ((await copyText(getText() || '')) ? 'Đã sao chép' : 'Không sao chép được'), { back: 1400 });

