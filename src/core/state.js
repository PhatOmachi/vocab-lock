import { normSettings } from './settings/defaults.js';

/** Toàn bộ trạng thái giao diện cần, đọc một lần */
export async function readState(storage) {
  const d = await storage.get(['words', 'settings', 'nextQuizAt', 'pendingQuiz', 'aiCaps']);
  return {
    words: Array.isArray(d.words) ? d.words : [],
    settings: normSettings(d.settings),
    nextQuizAt: d.nextQuizAt || 0,
    pendingQuiz: d.pendingQuiz || null,
    caps: { llm: false, llmName: 'AI', deepgram: false, mic: false, ...(d.aiCaps || {}) }
  };
}
