/* Form máy chủ đọc chữ của người dùng (/audio/speech) */

import { normTts } from '../../core/ai/config.js';
import { GEMINI_VOICES } from '../../core/ai/presets.js';
import { combobox } from '../../ui/select.js';
import { $ } from '../../ui/static-page.js';
import { setMsg } from '../../ui/widgets.js';
import { onBusyClick, seconds, setStatus } from './parts.js';

const OPENAI_VOICES = ['alloy', 'ash', 'coral', 'echo', 'fable', 'nova', 'onyx', 'sage', 'shimmer'];
const SLOW_MS = 8000; // câu thử lâu hơn thế này thì nhắc là sẽ phải chờ

function voicesOf(model) {
  if (!model || /gemini/i.test(model)) return GEMINI_VOICES.map((v) => ({ value: v.id, label: v.id, desc: v.male ? 'Nam' : 'Nữ' }));
  return model.includes('/') ? [] : OPENAI_VOICES.map((v) => ({ value: v, label: v }));
}

/** useVoice(giọng): đổi giọng thuyết minh sau khi lưu / xóa máy chủ */
export function createTtsForm({ state, send }, { useVoice }) {
  const base = $('#ttsBase'), key = $('#ttsKey'), model = $('#ttsModel'), voice = $('#ttsVoice');
  const say = (...args) => setMsg($('#ttsMsg'), ...args);
  const values = () => ({ baseUrl: base.value.trim(), key: key.value.trim(), model: model.value.trim(), voice: voice.value.trim() });
  let models = [], audio = null;

  const modelBox = combobox(model, {
    getItems: () => models.map((m) => ({ value: m.id, label: m.id })),
    emptyText: 'Chưa có danh sách — bấm “Tải danh sách” để lấy các model đang có.'
  });
  combobox(voice, {
    getItems: () => voicesOf(model.value),
    emptyText: 'Model này không có danh sách giọng, gõ tên giọng bằng tay.', noneText: 'Không có giọng nào khớp'
  });

  /** Để trống key thì dùng lại key đã lưu của cùng địa chỉ */
  function keyHint() {
    const { tts, dub, llm } = state.config, at = normTts({ baseUrl: base.value }).baseUrl;
    const near = [dub, llm].find((c) => c.hasKey && c.baseUrl === at);
    key.placeholder = tts.hasKey && tts.baseUrl === at ? `Đã lưu: ${tts.masked} — để trống để giữ key cũ`
      : near ? `Để trống để dùng key của ${near === dub ? 'AI dịch lời thoại' : 'AI chính'} (${near.masked})` : 'API key';
  }
  base.addEventListener('input', keyHint);

  onBusyClick('#ttsList', async () => {
    say('info', 'Đang tải danh sách model…', { loading: true });
    const r = await send({ type: 'listTtsModels', ...values() });
    if (!r || !r.ok) { say('error', (r && r.error) || 'Không tải được danh sách.'); return; }
    models = r.models;
    say('success', models.length ? `Có ${models.length} model đọc chữ.` : 'Máy chủ không trả về model đọc chữ nào, gõ tên model bằng tay.');
    model.focus();
    if (models.length) modelBox.open(true);
  });

  onBusyClick('#ttsSave', async () => {
    setStatus('#dubStatus', 'busy');
    say('info', 'Đang tạo giọng đọc thử…', { loading: true });
    const r = await send({ type: 'saveTts', ...values() });
    if (!r || !r.ok) {
      setStatus('#dubStatus', 'err');
      say('error', (r && r.error) || 'Không gọi được máy chủ TTS.');
      return;
    }
    await state.loadConfig();
    await useVoice('tts');
    say('success', `Đã lưu, thuyết minh dùng giọng ${r.name}. Câu thử tạo mất ${seconds(r.ms)} giây${r.ms > SLOW_MS ? ', hơi chậm: lúc mới bật sẽ phải chờ lâu hơn' : ''}.`);
    if (audio) audio.pause();
    audio = new Audio(`data:${r.type};base64,${r.b64}`);
    audio.play().catch(() => say('error', 'Máy chủ có trả lời nhưng trình duyệt không phát được âm thanh đó.'));
  });

  $('#ttsClear').addEventListener('click', async () => {
    if (!confirm('Xóa cấu hình máy chủ TTS (kể cả API key và âm thanh đã lưu) khỏi máy?')) return;
    await send({ type: 'clearTts' });
    await useVoice(state.settings.dubEdgeVoice);
    say('', '');
    state.loadConfig();
  });

  return {
    say,
    fill() {
      const { tts, dub, llm } = state.config;
      // Chưa đặt: gợi ý luôn địa chỉ máy chủ riêng đang dùng cho AI, vì thường là cùng một nơi
      const near = [dub, llm].find((c) => c.baseUrl && c.preset === 'custom' && c.format === 'openai');
      base.value = tts.baseUrl || (near ? near.baseUrl : '');
      model.value = tts.model;
      voice.value = tts.voice;
      key.value = '';
      $('#ttsClear').hidden = !tts.baseUrl;
      keyHint();
    }
  };
}
