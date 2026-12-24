/* Chuẩn OpenAI (/chat/completions): OpenAI, OpenRouter, Groq, DeepSeek, Ollama, LM Studio, vLLM… */

import { isOpencode } from '../presets.js';
import { parseModels } from './model-list.js';

const invalid = (r) => r.res.status === 400 || r.res.status === 422;

/** Tham số "tắt/giảm suy nghĩ" theo nhà cung cấp; {} = không gửi gì */
function noThink(c) {
  const model = c.model || '';
  let host = '';
  try { host = new URL(c.baseUrl).hostname.toLowerCase(); } catch (e) { return {}; }
  if (host === 'api.openai.com') {
    if (!/^(o\d|gpt-5)/i.test(model)) return {};
    return { reasoning_effort: /^gpt-5/i.test(model) ? 'minimal' : 'low' };
  }
  if (host === 'openrouter.ai') return { reasoning: { effort: 'low' } };
  if (host === 'api.deepseek.com') return { thinking: { type: 'disabled' } };
  // DeepSeek qua OpenCode: reasoning_effort 'low' vẫn suy nghĩ (đo được 35s mới có dòng đầu, tắt hẳn còn ~3s)
  if (isOpencode(c) && /deepseek/i.test(model)) return { thinking: { type: 'disabled' } };
  if (host === 'api.groq.com') {
    if (!/qwen|gpt-oss|deepseek/i.test(model)) return {};
    return { reasoning_effort: /gpt-oss/i.test(model) ? 'low' : 'none' };
  }
  return { reasoning_effort: 'low' };
}

export const openai = {
  label: 'OpenAI-compatible (/chat/completions)',
  authHeaders: (c) => (c.apiKey ? { Authorization: 'Bearer ' + c.apiKey } : {}),
  modelsPath: '/models',
  parseModels,
  noThink,
  path: () => '/chat/completions',
  body({ c, system, prompt, images, stream, think, minimal, noJson, maxTokens }) {
    const content = images.length
      ? [...images.map((im) => ({ type: 'image_url', image_url: { url: `data:${im.mime};base64,${im.data}` } })), { type: 'text', text: prompt }]
      : prompt;
    // stream:false để router/proxy (9router, LiteLLM…) trả về JSON thường; nếu vẫn stream thì extractText đọc được
    const b = { model: c.model, messages: [{ role: 'system', content: system }, { role: 'user', content }], stream };
    if (minimal) return b;
    b.temperature = 0.3;
    if (!noJson) b.response_format = { type: 'json_object' };
    if (maxTokens) b.max_tokens = maxTokens;
    return { ...b, ...think };
  },
  rejects: { stream: invalid, think: invalid, params: invalid }
};
