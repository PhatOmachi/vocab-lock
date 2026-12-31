/* Mục "AI & giọng nói": mô hình AI chính, Microsoft Translator, Deepgram và micro */

import { $, $$ } from '../../ui/static-page.js';
import { setMsg } from '../../ui/widgets.js';
import { bindFields, check, choice } from './fields.js';
import { createKeyForm } from './key-form.js';
import { createLlmForm } from './llm-form.js';
import { createMic } from './mic.js';
import { onBusyClick, setStatus, setupSelect } from './parts.js';

export function createAi(ctx) {
  const { state, send, flag } = ctx;

  const llm = createLlmForm(ctx, {
    slot: 'main',
    ids: {
      preset: 'lPreset', format: 'lFormat', base: 'lBase', baseHelp: 'lBaseHelp', key: 'gKey', keyOpt: 'lKeyOpt', keyHelp: 'lKeyHelp',
      model: 'lModel', list: 'lList', msg: 'gMsg', save: 'gSave', clear: 'gClear', status: 'gStatus'
    },
    onSaved: (r) => `Kết nối thành công — đang dùng ${r.name} · ${r.model}.`,
    clear: { ask: 'Xóa cấu hình mô hình AI (kể cả API key) khỏi máy?', flag: ['Đã xóa cấu hình AI', 'Extension quay về chế độ miễn phí.'] }
  });
  const fields = bindFields(state, {
    aiAutoFill: check('#sAiFill'), aiGrade: check('#sAiGrade'), aiNoThink: check('#sNoThink'), voiceAnswer: check('#sVoice'), deepgramVoice: choice('#dgVoice')
  });

  setupSelect('#dModel');
  const deepgram = createKeyForm(ctx, {
    prefix: 'd', command: 'saveDeepgram', keyLabel: 'Deepgram API key', extra: () => ({ model: $('#dModel').value }),
    checking: 'Đang kiểm tra key với Deepgram…', done: 'Kết nối thành công.',
    onSaved: () => flag('success', 'Đã kết nối Deepgram', state.caps.mic ? '' : 'Bấm “Cấp quyền micro” để dùng được tính năng nói.')
  });
  $('#dModel').addEventListener('change', () => { if (state.config.deepgram.set) deepgram.save(); });

  const microsoft = createKeyForm(ctx, {
    prefix: 'm', command: 'saveMsTranslator', keyLabel: 'Azure Translator key', extra: () => ({ region: $('#mRegion').value.trim() }),
    checking: 'Đang dịch thử với Microsoft Translator…', done: 'Kết nối thành công — Alt + W sẽ dịch bằng Microsoft Translator.',
    onSaved: () => flag('success', 'Đã kết nối Microsoft Translator')
  });
  microsoft.key.addEventListener('keydown', (e) => { if (e.key === 'Enter') microsoft.save(); });

  onBusyClick('#dgTry', async () => {
    const say = (...args) => setMsg($('#dgMsg'), ...args);
    say('info', 'Đang phát…', { loading: true });
    const r = await send({ type: 'speakSentence', en: 'This is how this voice sounds.', slow: false });
    if (!r || !r.ok) say('error', 'Không phát được âm thanh.');
    else say('success', r.via === 'deepgram' ? 'Đang đọc bằng Deepgram Aura.' : 'Đang đọc bằng giọng của trình duyệt (chưa có key Deepgram hoặc Deepgram lỗi).');
  });

  for (const b of $$('[data-reveal]')) {
    b.addEventListener('click', () => {
      const input = $('#' + b.dataset.reveal);
      input.type = input.type === 'password' ? 'text' : 'password';
    });
  }

  return {
    onReady: createMic(ctx).check,
    onSettings: fields.fill,
    onData() {
      const on = state.caps.llm || state.caps.deepgram;
      $('#navAiLz').textContent = on ? 'Đang bật' : 'Tuỳ chọn';
      $('#navAiLz').className = `lz ${on ? 'success' : 'discovery'}`;
    },
    onConfig() {
      const c = state.config;
      llm.fill();
      setStatus('#gStatus', c.llm.ready ? 'ok' : 'none', c.llm.ready && `Đã kết nối · ${c.llm.name}`);
      deepgram.fill(c.deepgram);
      $('#dModel').value = c.deepgram.model || 'nova-3';
      microsoft.fill(c.ms);
      $('#mRegion').value = c.ms.region || '';
    }
  };
}
