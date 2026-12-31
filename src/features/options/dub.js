/* Mục "Thuyết minh YouTube": AI dịch lời thoại, nguồn lời thoại, giọng đọc và phụ đề */

import { combobox } from '../../ui/select.js';
import { $ } from '../../ui/static-page.js';
import { setMsg } from '../../ui/widgets.js';
import { createCaption } from '../youtube/caption.js';
import { bindFields, check, choice } from './fields.js';
import { createKeyForm } from './key-form.js';
import { createLlmForm } from './llm-form.js';
import { seconds, setStatus, setupSelect } from './parts.js';
import { createSttForm } from './stt-form.js';
import { createTtsForm } from './tts-form.js';

const SLOW_LLM_MS = 6000;
const SAMPLE = 'Chào bạn, mình sẽ thuyết minh video cho bạn. Năm 2026, các model AI viết code nhanh hơn 30% so với năm ngoái.';
const NO_VOICE = 'Trình duyệt này không có giọng đọc tiếng Việt. Hãy dùng Microsoft Edge, hoặc chọn máy chủ TTS của bạn.';
const SOURCE_HELP = {
  youtube: 'Video không có phụ đề tiếng Anh thì mới nghe tiếng video. Nghe bằng Deepgram thì Vocab Lock hỏi trước, vì tốn tiền.',
  auto: 'Có phụ đề của kênh thì dùng. Phụ đề YouTube tự tạo, hoặc không có phụ đề, thì nghe tiếng video luôn, không hỏi lại.',
  listen: 'Nghe mọi video bạn bật thuyết minh hoặc phụ đề Việt, kể cả video có phụ đề của kênh.'
};
const EAR_MISSING = { deepgram: 'Chưa có key Deepgram', server: 'Chưa cấu hình xong máy chủ nghe' };

/** findVoice(tên): giọng tiếng Việt của trình duyệt */
function createVoice(ctx) {
  const { state, findVoice } = ctx;
  const select = $('#dubVoice'), say = (...args) => setMsg($('#dubMsg'), ...args);
  setupSelect('#dubVoice');
  let edgeVoice;       // undefined: đang dò; null: trình duyệt không có giọng Việt
  let waiting = false; // đã chọn máy chủ TTS nhưng chưa cấu hình xong nên chưa lưu
  let utterance = null; // giữ tham chiếu để trình duyệt không dọn mất khi đang đọc

  async function use(voice) {
    waiting = false;
    select.value = voice;
    await state.save({ dubVoice: voice });
  }
  const tts = createTtsForm(ctx, { useVoice: use });

  function render() {
    const own = select.value === 'tts', { ready, name } = state.config.tts, missing = !own && edgeVoice === null;
    $('#ttsBox').hidden = !own;
    $('#dubTry').hidden = own; // máy chủ TTS có nút nghe thử riêng
    $('#dubTry').disabled = edgeVoice === null;
    $('#ttsAlt').textContent = state.settings.dubEdgeVoice === 'edge-male' ? 'giọng Nam Minh của Edge' : 'giọng Hoài My của Edge';
    if (own) setStatus('#dubStatus', ready ? 'ok' : 'none', ready && `TTS · ${name}`);
    else if (edgeVoice !== undefined) setStatus('#dubStatus', edgeVoice ? 'ok' : 'none', edgeVoice ? 'Sẵn sàng' : 'Không có giọng Việt');
    say(missing ? 'info' : '', missing ? NO_VOICE : '');
  }

  select.addEventListener('change', () => {
    waiting = select.value === 'tts' && !state.config.tts.ready;
    render();
    if (waiting) tts.say('info', 'Điền xong rồi bấm “Lưu & nghe thử” để bắt đầu dùng giọng này.');
    else use(select.value);
  });

  $('#dubTry').addEventListener('click', async () => {
    const voice = await findVoice(select.value);
    if (!voice) return;
    speechSynthesis.cancel();
    utterance = Object.assign(new SpeechSynthesisUtterance(SAMPLE), {
      voice, lang: 'vi-VN',
      onend: () => say('', ''),
      onerror: (e) => { if (e.error !== 'interrupted' && e.error !== 'canceled') say('error', 'Không đọc được, kiểm tra mạng rồi thử lại.'); }
    });
    say('info', 'Đang đọc thử…', { loading: true });
    speechSynthesis.speak(utterance);
  });
  findVoice('edge-female').then((v) => { edgeVoice = v; render(); });

  return {
    onSettings() {
      if (!waiting) select.value = state.settings.dubVoice;
      render();
    },
    onConfig() { tts.fill(); render(); }
  };
}

/** Phông chữ: danh sách lấy từ máy người dùng, gõ tên khác cũng được */
function createFontPicker({ browser }) {
  const input = $('#dubCapFont');
  let fonts = [];
  combobox(input, { getItems: () => [{ value: '', label: 'Giống YouTube (mặc định)' }, ...fonts], noneText: 'Máy bạn không có phông nào khớp' });
  function help() {
    const name = input.value.trim().toLowerCase();
    const known = !name || !fonts.length || fonts.some((f) => f.value.toLowerCase() === name || f.label.toLowerCase() === name);
    $('#dubCapFontHelp').textContent = known ? 'Chọn trong các phông có trên máy bạn, hoặc gõ tên để tìm.' : 'Máy bạn chưa cài phông này nên phụ đề vẫn dùng phông mặc định.';
  }
  input.addEventListener('input', help);
  input.addEventListener('change', help);
  help();
  browser.fonts().then((list) => { fonts = list.sort((a, b) => a.label.localeCompare(b.label)); help(); });
}

export function createDub(ctx) {
  const { state, flag } = ctx;
  const llm = createLlmForm(ctx, {
    slot: 'dub',
    ids: {
      preset: 'dubPreset', format: 'dubFormat', base: 'dubBase', baseHelp: 'dubBaseHelp', key: 'dubKey', keyOpt: 'dubKeyOpt', keyHelp: 'dubKeyHelp',
      model: 'dubModel', list: 'dubList', msg: 'dubAiMsg', save: 'dubSave', clear: 'dubClear', status: 'dubAiStatus'
    },
    onSaved: (r) => `Kết nối thành công — thuyết minh dùng ${r.name} · ${r.model}, gọi thử mất ${seconds(r.ms)} giây.${r.ms > SLOW_LLM_MS ? ' Hơi chậm cho thuyết minh, nên chọn model nhanh hơn.' : ''}`,
    clear: { ask: 'Xóa AI riêng (kể cả API key) và quay về dùng AI chính để dịch thuyết minh?', flag: ['Đã xóa AI riêng', 'Thuyết minh dùng lại AI chính.'] }
  });
  const voice = createVoice(ctx);
  // Cùng một key với mục "AI & giọng nói"; không gửi model nên giữ model đang chọn ở đó
  const deepgram = createKeyForm(ctx, {
    prefix: 'dubDg', command: 'saveDeepgram', keyLabel: 'Deepgram API key', extra: () => ({}),
    checking: 'Đang kiểm tra key với Deepgram…', done: 'Kết nối thành công.', onSaved: () => flag('success', 'Đã kết nối Deepgram')
  });
  deepgram.key.addEventListener('keydown', (e) => { if (e.key === 'Enter') deepgram.save(); });
  const stt = createSttForm(ctx);
  /** Chọn nghe mà bên nghe chưa cấu hình thì nói rõ đang dùng gì */
  function renderSource() {
    const { dubSource, dubEar } = state.settings, { stt: own, deepgram: dg } = state.config;
    const server = dubEar === 'server', ready = !!(server ? own.ready : dg.set);
    $('#sttBox').hidden = !server;
    $('#dubDgBox').hidden = server;
    setStatus('#dubDgStatus', ready ? 'ok' : 'none', ready && (server ? `Máy chủ · ${own.name}` : 'Deepgram'));
    $('#dubSourceHelp').textContent = !ready && dubSource !== 'youtube' ? `${EAR_MISSING[dubEar]} nên vẫn đang dùng phụ đề của YouTube.` : SOURCE_HELP[dubSource];
  }

  for (const id of ['dubSource', 'dubEar', 'dubOrigVolume', 'dubRate', 'dubMaxRate', 'dubCapSize', 'dubCapAlign']) setupSelect('#' + id);
  createFontPicker(ctx);
  const fields = bindFields(state, {
    dubSource: choice('#dubSource'), dubEar: choice('#dubEar'), dubOrigVolume: choice('#dubOrigVolume'), dubRate: choice('#dubRate'), dubMaxRate: choice('#dubMaxRate'),
    dubCapEn: check('#dubCapEn'), dubCapVi: check('#dubCapVi'), dubCapFont: choice('#dubCapFont'), dubCapSize: choice('#dubCapSize'), dubCapAlign: choice('#dubCapAlign')
  });

  // Xem trước phụ đề: đúng phần vẽ dùng trên YouTube
  const preview = createCaption({ player: $('#dubCapDemo'), height: 380 });
  const line = { i: 1, line: { words: 'Captions will look like this.'.split(' ').map((t) => ({ t })) } };

  return {
    onSettings() {
      const { settings } = state;
      fields.fill();
      $('#dubMaxField').hidden = settings.dubRate > 0;
      preview.style(settings);
      preview.show(line, settings.dubCapVi ? 'Phụ đề sẽ trông như thế này.' : '');
      voice.onSettings();
      renderSource();
    },
    onConfig() {
      const { dub, llm: main, deepgram: dg } = state.config;
      llm.fill();
      if (dub.ready) setStatus('#dubAiStatus', 'ok', `AI riêng · ${dub.name}`);
      else setStatus('#dubAiStatus', 'none', main.ready && `Dùng chung AI chính · ${main.name}`);
      deepgram.fill(dg);
      stt.fill();
      renderSource();
      voice.onConfig();
    }
  };
}
