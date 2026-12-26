/* Form máy chủ nghe tiếng Anh của người dùng (/audio/transcriptions) */

import { normStt } from '../../core/ai/config.js';
import { bufToB64 } from '../../core/util/bytes.js';
import { $ } from '../../ui/static-page.js';
import { setMsg } from '../../ui/widgets.js';
import { onBusyClick, seconds } from './parts.js';

const SAMPLE = 'assets/nghe-thu.wav'; // “Ask not what your country can do for you” (J. F. Kennedy, 1961)
const SAMPLE_MS = 4800;               // nghe lâu hơn chính đoạn mẫu thì sẽ không theo kịp video

export function createSttForm({ state, send }) {
  const base = $('#sttBase'), key = $('#sttKey'), model = $('#sttModel');
  const say = (...args) => setMsg($('#sttMsg'), ...args);

  /** Để trống key thì dùng lại key đã lưu của cùng địa chỉ */
  function keyHint() {
    const { stt } = state.config;
    key.placeholder = stt.hasKey && stt.baseUrl === normStt({ baseUrl: base.value }).baseUrl
      ? `Đã lưu: ${stt.masked} — để trống để giữ key cũ` : 'Để trống nếu máy chủ không đặt key';
  }
  base.addEventListener('input', keyHint);

  onBusyClick('#sttSave', async () => {
    say('info', 'Đang gửi một câu tiếng Anh cho máy chủ nghe thử…', { loading: true });
    const wav = bufToB64(await (await fetch(SAMPLE)).arrayBuffer());
    const r = await send({ type: 'saveStt', baseUrl: base.value.trim(), key: key.value.trim(), model: model.value.trim(), wav });
    if (!r || !r.ok) { say('error', (r && r.error) || 'Không gọi được máy chủ.'); return; }
    await state.loadConfig();
    const heard = `Đã lưu. Máy chủ nghe được: “${r.text}”, mất ${seconds(r.ms)} giây cho đoạn dài ${seconds(SAMPLE_MS)} giây.`;
    const notes = [
      r.ms > SAMPLE_MS && 'Chậm hơn tốc độ nói nên video sẽ phải dừng chờ, thử model nhẹ hơn hoặc bấm lại lần nữa (lần đầu máy chủ còn nạp model).',
      !r.exact && 'Máy chủ không trả mốc thời gian từng từ nên giọng Việt khớp hình kém hơn.'
    ].filter(Boolean);
    say(notes.length ? 'info' : 'success', [heard, ...notes].join(' '));
  });

  $('#sttClear').addEventListener('click', async () => {
    if (!confirm('Xóa cấu hình máy chủ nghe (kể cả API key) khỏi máy?')) return;
    await send({ type: 'clearStt' });
    say('', '');
    state.loadConfig();
  });

  return {
    fill() {
      const { stt } = state.config;
      base.value = stt.baseUrl;
      model.value = stt.model;
      key.value = '';
      $('#sttClear').hidden = !stt.baseUrl;
      keyHint();
    }
  };
}
