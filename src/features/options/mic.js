/* Quyền dùng micro để luyện nói */

import { $ } from '../../ui/static-page.js';

/* Theo trạng thái quyền của trình duyệt: [mô tả, chữ trên nút] */
const VIEW = {
  granted: ['Đã cấp quyền — extension có thể thu âm khi bạn bấm nút micro.', 'Đã cấp quyền'],
  denied: ['Micro đang bị chặn. Bấm biểu tượng ổ khóa trên thanh địa chỉ của trang này → cho phép Micro, rồi tải lại trang.', 'Thử lại'],
  prompt: ['Cần cấp một lần để extension thu âm khi bạn luyện nói.', 'Cấp quyền micro']
};

export function createMic({ state, send, flag }) {
  function render(permission) {
    const [desc, label] = VIEW[permission];
    $('#micDesc').textContent = desc;
    $('#micBtn').lastChild.textContent = label;
    $('#micBtn').disabled = permission === 'granted';
  }

  /** Quyền có thể đổi ngoài trang này, nên hỏi lại trình duyệt rồi báo cho lõi */
  async function check() {
    try {
      const p = await navigator.permissions.query({ name: 'microphone' });
      const granted = p.state === 'granted';
      render(p.state);
      if (granted !== !!state.caps.mic) await send({ type: 'setMic', granted });
      p.onchange = check;
    } catch (e) {
      render(state.caps.mic ? 'granted' : 'prompt');
    }
  }

  $('#micBtn').addEventListener('click', async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      for (const t of stream.getTracks()) t.stop();
      await send({ type: 'setMic', granted: true });
      render('granted');
      flag('success', 'Đã cấp quyền micro');
    } catch (e) {
      await send({ type: 'setMic', granted: false });
      render('denied');
      flag('error', 'Chưa cấp được quyền micro', String(e.message || e));
    }
  });
  return { check };
}
