/* API key và cấu hình máy chủ — chỉ nằm trên máy này, không xuất ra file */

import { createQueue } from '../util/queue.js';
import { dubLlmOf, llmName, llmReady, normLlm, normStt, normTts, sttReady, ttsName, ttsReady } from './config.js';
import { LLM_PRESETS } from './presets.js';

const DEFAULTS = { deepgramKey: '', deepgramModel: 'nova-3', msKey: '', msRegion: '' };

export function createSecretsStore(storage) {
  const serial = createQueue();

  async function get() {
    const { secrets } = await storage.get('secrets');
    const s = { ...DEFAULTS, ...(secrets || {}) };
    // Chuyển key Gemini của bản 2.0 sang cấu hình mới
    if (!s.llm && s.geminiKey) {
      s.llm = { preset: 'gemini', format: 'gemini', baseUrl: LLM_PRESETS.gemini.baseUrl, apiKey: s.geminiKey, model: s.geminiModel || '' };
    }
    s.llm = normLlm(s.llm);
    s.dubLlm = normLlm(s.dubLlm);
    s.tts = normTts(s.tts);
    s.stt = normStt(s.stt);
    return s;
  }

  const save = (patch) => serial(async () => {
    const { secrets = {} } = await storage.get('secrets');
    const next = { ...secrets, ...patch };
    delete next.geminiKey;
    delete next.geminiModel;
    await storage.set({ secrets: next });
  });

  /**
   * aiCaps = cờ công khai cho giao diện biết tính năng nào dùng được (không chứa key).
   * patch: cờ không suy ra được từ cấu hình, vd { mic: true }
   */
  const refreshCaps = (patch = {}) => serial(async () => {
    const s = await get();
    const { aiCaps = {} } = await storage.get('aiCaps');
    const main = llmReady(s.llm), dub = dubLlmOf(s), dubOk = llmReady(dub), tts = ttsReady(s.tts);
    const caps = {
      mic: false, ...aiCaps, ...patch,
      llm: main, llmName: main ? llmName(s.llm) : 'AI', deepgram: !!s.deepgramKey,
      dubLlm: dubOk, dubLlmName: dubOk ? llmName(dub) : 'AI', dubOwn: llmReady(s.dubLlm),
      tts, ttsName: tts ? ttsName(s.tts) : '', ttsRev: tts ? s.tts.rev : 0,
      stt: sttReady(s.stt)
    };
    delete caps.gemini;
    await storage.set({ aiCaps: caps });
    return caps;
  });

  return { get, save, refreshCaps };
}
