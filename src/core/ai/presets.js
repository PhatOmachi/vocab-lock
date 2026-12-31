/* Nhà cung cấp AI có sẵn và các yêu cầu riêng của từng nơi */

export const LLM_PRESETS = {
  gemini: { label: 'Google Gemini', format: 'gemini', baseUrl: 'https://generativelanguage.googleapis.com/v1beta', keyUrl: 'https://aistudio.google.com/apikey', keyHint: 'AIza…' },
  openai: { label: 'OpenAI', format: 'openai', baseUrl: 'https://api.openai.com/v1', keyUrl: 'https://platform.openai.com/api-keys', keyHint: 'sk-…' },
  anthropic: { label: 'Anthropic Claude', format: 'anthropic', baseUrl: 'https://api.anthropic.com/v1', keyUrl: 'https://console.anthropic.com/settings/keys', keyHint: 'sk-ant-…' },
  openrouter: { label: 'OpenRouter', format: 'openai', baseUrl: 'https://openrouter.ai/api/v1', keyUrl: 'https://openrouter.ai/keys', keyHint: 'sk-or-…' },
  groq: { label: 'Groq', format: 'openai', baseUrl: 'https://api.groq.com/openai/v1', keyUrl: 'https://console.groq.com/keys', keyHint: 'gsk_…' },
  deepseek: { label: 'DeepSeek', format: 'openai', baseUrl: 'https://api.deepseek.com/v1', keyUrl: 'https://platform.deepseek.com/api_keys', keyHint: 'sk-…' },
  opencode: { label: 'OpenCode Go', format: 'openai', baseUrl: 'https://opencode.ai/inference/go/openai/v1', keyUrl: 'https://opencode.ai/console', keyHint: 'oc_…', model: 'deepseek-v4.1-flash' },
  ollama: { label: 'Ollama (chạy trên máy)', format: 'openai', baseUrl: 'http://localhost:11434/v1', noKey: true },
  lmstudio: { label: 'LM Studio (chạy trên máy)', format: 'openai', baseUrl: 'http://localhost:1234/v1', noKey: true },
  custom: { label: 'Tuỳ chỉnh (tự nhập URL)', format: 'openai', baseUrl: '' }
};

/** 30 giọng dựng sẵn của Gemini TTS (đọc được tiếng Việt); 1 = nam */
export const GEMINI_VOICES = Object.entries({
  Zephyr: 0, Puck: 1, Charon: 1, Kore: 0, Fenrir: 1, Leda: 0, Orus: 1, Aoede: 0, Callirrhoe: 0, Autonoe: 0, Enceladus: 1, Iapetus: 1, Umbriel: 1,
  Algieba: 1, Despina: 0, Erinome: 0, Algenib: 1, Rasalgethi: 1, Laomedeia: 0, Achernar: 0, Alnilam: 1, Schedar: 1, Gacrux: 0, Pulcherrima: 0,
  Achird: 1, Zubenelgenubi: 1, Vindemiatrix: 0, Sadachbia: 1, Sadaltager: 1, Sulafat: 0
}).map(([id, male]) => ({ id, male: !!male }));

/** Gateway của OpenCode (Zen / Go: opencode.ai/zen/...) bắt buộc header phiên giống client opencode,
 *  thiếu thì báo "Request is missing x-opencode-session and cannot be routed efficiently". */
export const isOpencode = (c) => {
  try { return /(^|\.)opencode\.ai$/i.test(new URL(c.baseUrl).hostname); } catch (e) { return false; }
};
const randHex = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => b.toString(16).padStart(2, '0')).join('');
let opencodeSession = '';
export function opencodeHeaders(c) {
  if (!isOpencode(c)) return {};
  if (!opencodeSession) opencodeSession = 'ses_' + randHex(16);
  return {
    'x-opencode-session': opencodeSession,
    'x-opencode-session-id': opencodeSession,
    'x-opencode-request': 'msg_' + randHex(16),
    'x-opencode-client': 'vocab-lock'
  };
}
