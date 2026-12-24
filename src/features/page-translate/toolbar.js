/* Thanh công cụ góc phải dưới khi đang dịch trang */

import { h } from '../../ui/dom.js';

/** on: { mode(m), hold(), remove(), pick(), remember(), settings() } */
export function createToolbar(on) {
  const b = (label, onclick, cls = '') => h('button', { type: 'button', class: ('vl-pt-btn ' + cls).trim(), onclick }, label);
  const modes = { a: b('A Việt', () => on.mode('a')), b: b('B Song ngữ', () => on.mode('b')) };
  const hold = b('Dừng', () => on.hold());
  const remember = b('Nhớ cho trang này', () => on.remember());
  const settings = b('Cài đặt AI', () => on.settings());
  const count = h('span', { class: 'vl-pt-count' });
  const msg = h('div', { class: 'vl-pt-msg' });
  remember.hidden = settings.hidden = true;

  return {
    el: h('div', { class: 'vl-pt-bar' }, modes.a, modes.b, hold, b('Gỡ', () => on.remove(), 'vl-pt-danger'),
      b('Chọn vùng khác', () => on.pick()), remember, count, msg, settings),
    /** held: đang dừng; picked: người dùng tự chọn vùng nên có thể nhớ */
    update({ mode, held, picked, done, total }) {
      for (const [m, el] of Object.entries(modes)) el.dataset.on = m === mode ? '1' : '0';
      hold.textContent = held ? 'Tiếp' : 'Dừng';
      remember.hidden = !picked;
      count.textContent = `${done}/${total} khối`;
    },
    /** Dòng thông báo; settings: lỗi cần mở Cài đặt AI để sửa */
    status(text, { settings: needSettings = false } = {}) {
      msg.textContent = text || '';
      msg.classList.toggle('vl-pt-err', needSettings);
      settings.hidden = !needSettings;
    }
  };
}
