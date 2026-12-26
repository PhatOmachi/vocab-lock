/* Chuẩn hoá và kiểm tra cấu hình máy chủ AI / TTS / nghe */

import { clean } from '../util/text.js';
import { LLM_FORMATS } from './formats/index.js';
import { LLM_PRESETS } from './presets.js';

export function normBase(u) {
  u = String(u || '').trim().replace(/\/+$/, '');
  return /^https?:\/\/\S+$/i.test(u) ? u : '';
}

export function normLlm(c) {
  c = c || {};
  const format = LLM_FORMATS[c.format] ? c.format : 'openai';
  let model = clean(c.model, 200);
  if (format === 'gemini') model = model.replace(/^models\//, '');
  return {
    preset: LLM_PRESETS[c.preset] ? c.preset : 'custom',
    format,
    baseUrl: normBase(c.baseUrl),
    apiKey: clean(c.apiKey, 400),
    model
  };
}

/** Máy chủ chạy trên máy mình (Ollama, LM Studio...) thì không bắt buộc key */
export function needsKey(c) {
  const p = LLM_PRESETS[c.preset];
  if (p && p.noKey && c.baseUrl === p.baseUrl) return false;
  try {
    const host = new URL(c.baseUrl).hostname;
    return !/^(localhost|127\.\d+\.\d+\.\d+|0\.0\.0\.0|\[::1\]|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)$|\.local$/.test(host);
  } catch (e) {
    return true;
  }
}
export const llmReady = (c) => !!(c.baseUrl && c.model && (c.apiKey || !needsKey(c)));

/** Máy chủ TTS theo chuẩn /audio/speech của OpenAI (vd 9router). Dán nguyên endpoint cũng được */
export function normTts(c) {
  c = c || {};
  return {
    baseUrl: normBase(String(c.baseUrl || '').trim().replace(/[?#].*$/, '').replace(/\/+$/, '').replace(/\/audio\/speech$/i, '')),
    apiKey: clean(c.apiKey, 400),
    model: clean(c.model, 200).replace(/\/+$/, ''),
    voice: clean(c.voice, 120),
    rev: Number(c.rev) || 0
  };
}
export const ttsReady = (c) => llmReady(c);
export const ttsName = (c) => c.voice || c.model.split('/').pop();

/** Máy chủ nghe tiếng Anh theo chuẩn /audio/transcriptions của OpenAI. Dán nguyên endpoint cũng được */
export function normStt(c) {
  c = c || {};
  return {
    baseUrl: normBase(String(c.baseUrl || '').trim().replace(/[?#].*$/, '').replace(/\/+$/, '').replace(/\/audio\/transcriptions$/i, '')),
    apiKey: clean(c.apiKey, 400),
    model: clean(c.model, 200)
  };
}
/** Máy chủ tự dựng có thể không đặt key, nên chỉ cần địa chỉ và model */
export const sttReady = (c) => !!(c.baseUrl && c.model);

/** AI dịch lời thuyết minh YouTube: AI riêng nếu đã cấu hình, không thì dùng AI chính */
export const dubLlmOf = (s) => (llmReady(s.dubLlm) ? s.dubLlm : s.llm);

/** Tên hiển thị của nhà cung cấp: tên preset nếu dùng URL mặc định, không thì lấy tên miền */
export function llmName(cfg) {
  if (!cfg || !cfg.baseUrl) return 'AI';
  const p = LLM_PRESETS[cfg.preset];
  if (p && p.baseUrl && p.baseUrl === cfg.baseUrl) return p.label.replace(/\s*\(.*\)$/, '');
  try { return new URL(cfg.baseUrl).hostname.replace(/^(www|api)\./, ''); } catch (e) { return 'AI'; }
}
