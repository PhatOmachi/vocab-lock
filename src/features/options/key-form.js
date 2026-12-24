/* Thẻ của dịch vụ chỉ cần một API key (Deepgram, Microsoft Translator): ô key, nút lưu, nút xóa, nhãn tình trạng */

import { h } from '../../ui/dom.js';
import { $ } from '../../ui/static-page.js';
import { setMsg } from '../../ui/widgets.js';
import { setStatus } from './parts.js';

/**
 * prefix: các ô trong trang là #<prefix>Key, Save, Msg, Status. command: lệnh lưu
 * extra(): dữ liệu gửi kèm. checking: dòng hiện lúc đang thử. done: dòng báo xong. onSaved(): báo thêm bằng thông báo nổi
 */
export function createKeyForm({ state, send, flag }, { prefix, command, keyLabel, extra, checking, done, onSaved }) {
  const key = $(`#${prefix}Key`), saveBtn = $(`#${prefix}Save`), status = `#${prefix}Status`;
  const say = (...args) => setMsg($(`#${prefix}Msg`), ...args);

  const clearBtn = h('button', { id: `${prefix}Clear`, class: 'btn subtle', type: 'button', hidden: true, onclick: async () => {
    if (!confirm('Xóa key này khỏi máy?')) return;
    await send({ type: command, key: '' });
    flag('success', 'Đã xóa key');
    say('', '');
    state.loadConfig();
  } }, 'Xóa key');
  saveBtn.after(clearBtn);

  async function save() {
    const typed = key.value.trim();
    setStatus(status, 'busy');
    say('info', checking, { loading: true });
    saveBtn.disabled = true;
    const r = await send({ type: command, ...(typed ? { key: typed } : {}), ...extra() }); // không gõ gì = giữ key cũ
    saveBtn.disabled = false;
    if (!r || !r.ok) {
      setStatus(status, 'err');
      say('error', (r && r.error) || 'Không kiểm tra được key.');
    } else if (r.cleared) {
      setStatus(status, 'none');
      say('error', 'Nhập API key trước đã.');
    } else {
      setStatus(status, 'ok');
      say('success', done);
      onSaved();
      state.loadConfig();
    }
  }
  saveBtn.addEventListener('click', save);

  return {
    save, key,
    fill(c) {
      setStatus(status, c.set ? 'ok' : 'none');
      key.value = '';
      key.placeholder = c.set ? `Đã lưu: ${c.masked} — nhập key mới để thay` : keyLabel;
      clearBtn.hidden = !c.set;
    }
  };
}
