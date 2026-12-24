/* Form cấu hình một mô hình AI. Dùng cho AI chính và AI riêng của thuyết minh YouTube */

import { needsKey, normBase } from '../../core/ai/config.js';
import { LLM_FORMATS } from '../../core/ai/formats/index.js';
import { LLM_PRESETS } from '../../core/ai/presets.js';
import { h } from '../../ui/dom.js';
import { combobox } from '../../ui/select.js';
import { $ } from '../../ui/static-page.js';
import { setMsg } from '../../ui/widgets.js';
import { onBusyClick, setStatus, setupSelect } from './parts.js';

const FORMAT_INFO = {
  openai: ['OpenAI-compatible', '/chat/completions — OpenAI, OpenRouter, Groq, DeepSeek, 9router, Ollama, LM Studio…'],
  gemini: ['Google Gemini', '/models/…:generateContent — API gốc của Google AI Studio'],
  anthropic: ['Anthropic', '/messages — API gốc của Claude']
};
const PRESET_OPTIONS = Object.entries(LLM_PRESETS).map(([value, p]) => ({ value, label: p.label, desc: p.baseUrl ? p.baseUrl.replace(/^https?:\/\//, '') : 'Tự nhập Base URL bất kỳ' }));
const FORMAT_OPTIONS = Object.keys(LLM_FORMATS).map((value) => { const [label, desc] = FORMAT_INFO[value] || [LLM_FORMATS[value]]; return { value, label, desc }; });

const OLLAMA_HELP = 'Ollama chặn extension theo mặc định: đặt biến môi trường OLLAMA_ORIGINS=chrome-extension://* rồi khởi động lại Ollama.';
const BASE_HELP = 'Địa chỉ gốc của API (phần trước /chat/completions, /models…). Dùng được cả proxy riêng hoặc máy chủ chạy trên máy.';

/**
 * slot: 'main' = AI chính; 'dub' = AI riêng (để trống key thì dùng lại key của AI chính nếu cùng địa chỉ)
 * ids: id các ô trong options.html. onSaved(r): dòng báo khi lưu xong. clear: { ask, flag: [tiêu đề, mô tả] }
 */
export function createLlmForm({ state, send, flag }, { slot, ids, onSaved, clear }) {
  const f = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, $('#' + id)]));
  const status = '#' + ids.status;
  const say = (...args) => setMsg(f.msg, ...args);
  let models = [];

  setupSelect('#' + ids.preset, PRESET_OPTIONS);
  setupSelect('#' + ids.format, FORMAT_OPTIONS);
  const modelBox = combobox(f.model, {
    getItems: () => models.map((m) => ({ value: m.id, label: m.id, desc: m.label && m.label !== m.id ? m.label : '' })),
    emptyText: 'Chưa có danh sách — bấm “Tải danh sách” để lấy các model đang có.'
  });

  const own = () => (slot === 'dub' ? state.config.dub : state.config.llm);
  /** Cấu hình đang lưu có cùng địa chỉ, ưu tiên của chính ô này */
  const savedAt = (base, test = () => true) => [own(), state.config.llm].find((c) => c.baseUrl && c.baseUrl === normBase(base) && test(c));
  const values = () => ({ slot, preset: f.preset.value, format: f.format.value, baseUrl: f.base.value.trim(), key: f.key.value.trim(), model: f.model.value.trim() });

  function help() {
    const preset = f.preset.value, p = LLM_PRESETS[preset] || LLM_PRESETS.custom;
    const kept = savedAt(f.base.value, (c) => c.hasKey), optional = p.noKey || !needsKey({ preset, baseUrl: f.base.value.trim() });
    f.key.placeholder = !kept ? p.keyHint || 'API key'
      : kept === own() ? `Đã lưu: ${kept.masked} — để trống để giữ key cũ` : `Để trống để dùng key của AI chính (${kept.masked})`;
    f.keyOpt.textContent = optional ? '(không bắt buộc)' : '';
    f.keyHelp.replaceChildren(...(p.keyUrl
      ? ['Lấy key tại ', h('a', { href: p.keyUrl, target: '_blank', rel: 'noopener' }, p.keyUrl.replace(/^https:\/\//, '')), '.']
      : [optional ? 'Máy chủ chạy trên máy thường không cần key.' : 'Key do nhà cung cấp của bạn cấp. Để trống nếu máy chủ không yêu cầu.']));
    f.baseHelp.textContent = preset === 'ollama' ? OLLAMA_HELP : BASE_HELP;
  }

  function fill() {
    const c = own(), set = !!c.baseUrl, preset = set ? c.preset : 'gemini', p = LLM_PRESETS[preset] || LLM_PRESETS.custom;
    f.preset.value = preset;
    f.format.value = set ? c.format : p.format;
    f.base.value = set ? c.baseUrl : p.baseUrl;
    f.model.value = c.model || '';
    f.key.value = '';
    f.clear.hidden = !set;
    help();
  }

  f.preset.addEventListener('change', () => {
    const p = LLM_PRESETS[f.preset.value], custom = f.preset.value === 'custom';
    f.format.value = p.format;
    f.base.value = p.baseUrl;
    // Cùng địa chỉ với cấu hình đã lưu (kể cả đã nhập tay ở "Tuỳ chỉnh") thì giữ model cũ
    const old = savedAt(p.baseUrl);
    f.model.value = old ? old.model : p.model || '';
    models = [];
    say('', '');
    help();
    if (custom) f.base.focus();
  });
  f.base.addEventListener('input', help);
  f.format.addEventListener('change', help);

  onBusyClick('#' + ids.list, async () => {
    say('info', 'Đang tải danh sách model…', { loading: true });
    const r = await send({ type: 'listLlmModels', ...values() });
    if (!r || !r.ok) { say('error', (r && r.error) || 'Không tải được danh sách model.'); return; }
    models = r.models;
    if (!f.model.value && r.suggested) f.model.value = r.suggested;
    say('success', models.length
      ? `Có ${models.length} model — chọn trong danh sách, hoặc gõ để lọc.`
      : 'Máy chủ không trả về model nào — gõ tên model bằng tay.');
    f.model.focus();
    if (models.length) modelBox.open(true);
  });

  async function save() {
    setStatus(status, 'busy');
    say('info', 'Đang gọi thử mô hình AI…', { loading: true });
    const r = await send({ type: 'saveLlm', ...values() });
    if (r && r.models) models = r.models;
    if (r && r.ok) {
      flag('success', `Đã kết nối ${r.name}`, r.model);
      await state.loadConfig();
      say('success', onSaved(r));
      return;
    }
    const needModel = !!r && r.code === 'need-model';
    setStatus(status, needModel ? 'none' : 'err');
    say('error', (r && r.error) || 'Không kết nối được.');
    if (needModel) f.model.focus();
  }
  onBusyClick('#' + ids.save, save);
  f.model.addEventListener('keydown', (e) => { if (e.key === 'Enter') f.save.click(); });

  f.clear.addEventListener('click', async () => {
    if (!confirm(clear.ask)) return;
    await send({ type: 'clearLlm', slot });
    say('', '');
    flag('success', ...clear.flag);
    state.loadConfig();
  });
  return { fill };
}
