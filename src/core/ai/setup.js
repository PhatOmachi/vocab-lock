/* Lưu và kiểm tra cấu hình AI / giọng nói mà người dùng nhập trong trang cài đặt */

import { AppError } from '../net/http.js';
import { clean } from '../util/text.js';
import { llmName, llmReady, needsKey, normLlm, normStt, normTts, sttReady, ttsName, ttsReady } from './config.js';

const BAD_URL = 'Base URL không hợp lệ (phải bắt đầu bằng http:// hoặc https://).';
const maskKey = (k) => (k ? `${k.slice(0, 4)}••••${k.slice(-4)}` : '');

function requireServer(c) {
  if (!c.baseUrl) throw new AppError('config', BAD_URL);
  if (needsKey(c) && !c.apiKey) throw new AppError('no-key', 'Nhập API key trước đã.');
}

/** Để trống API key trong form = dùng lại key đã lưu của cùng địa chỉ */
function reuseKey(c, saved) {
  for (const old of saved) if (!c.apiKey && old.baseUrl === c.baseUrl) c.apiKey = old.apiKey;
  return c;
}

export function createSetup({ secrets, ai, tts, stt, deepgram, microsoft, quick }) {
  const slotOf = (slot, c) => (slot === 'dub' ? { dubLlm: c } : { llm: c });

  async function llmFromForm(m) {
    const s = await secrets.get();
    const c = normLlm({ preset: m.preset, format: m.format, baseUrl: m.baseUrl, model: m.model, apiKey: m.key });
    return reuseKey(c, m.slot === 'dub' ? [s.dubLlm, s.llm] : [s.llm]); // AI thuyết minh được dùng lại key của AI chính
  }

  async function ttsFromForm(m) {
    const s = await secrets.get();
    const c = reuseKey(normTts({ baseUrl: m.baseUrl, apiKey: m.key, model: m.model, voice: m.voice }), [s.tts, s.dubLlm, s.llm]);
    requireServer(c);
    return c;
  }

  async function sttFromForm(m) {
    const s = await secrets.get();
    const c = reuseKey(normStt({ baseUrl: m.baseUrl, apiKey: m.key, model: m.model }), [s.stt, s.tts, s.dubLlm, s.llm]);
    if (!c.baseUrl) throw new AppError('config', BAD_URL);
    return c;
  }

  const store = async (patch) => {
    await secrets.save(patch);
    await secrets.refreshCaps();
  };

  return {
    /** Cấu hình hiện tại để hiện trong form, key đã che */
    async summary() {
      const s = await secrets.get();
      const pub = (c) => ({ preset: c.preset, format: c.format, baseUrl: c.baseUrl, model: c.model, hasKey: !!c.apiKey, masked: maskKey(c.apiKey),
        ready: llmReady(c), needsKey: c.baseUrl ? needsKey(c) : true, name: llmName(c) });
      return {
        ok: true,
        llm: pub(s.llm),
        dub: pub(s.dubLlm),
        tts: { baseUrl: s.tts.baseUrl, model: s.tts.model, voice: s.tts.voice, hasKey: !!s.tts.apiKey, masked: maskKey(s.tts.apiKey), ready: ttsReady(s.tts), name: ttsName(s.tts) },
        stt: { baseUrl: s.stt.baseUrl, model: s.stt.model, hasKey: !!s.stt.apiKey, masked: maskKey(s.stt.apiKey), ready: sttReady(s.stt), name: llmName(s.stt) },
        deepgram: { set: !!s.deepgramKey, masked: maskKey(s.deepgramKey), model: s.deepgramModel },
        ms: { set: !!s.msKey, masked: maskKey(s.msKey), region: s.msRegion || '' }
      };
    },

    /** Model của nhà cung cấp đang nhập trong form (để gợi ý) */
    async listLlmModels(m) {
      const c = await llmFromForm(m);
      requireServer(c);
      const models = await ai.listModels(c);
      return { ok: true, models, suggested: ai.defaultModel(c, models) };
    },

    /** Lưu cấu hình AI sau khi gọi thử thành công. slot 'dub' = AI riêng cho thuyết minh YouTube */
    async saveLlm(m) {
      const c = await llmFromForm(m);
      requireServer(c);
      let models = null;
      if (!c.model) {
        models = await ai.listModels(c);
        c.model = ai.defaultModel(c, models);
        if (!c.model) return { ok: false, code: 'need-model', error: 'Chọn hoặc gõ tên model rồi bấm lưu lại.', models };
      }
      ai.forgetLimits();
      const t0 = Date.now();
      await ai.test(c);
      const ms = Date.now() - t0;
      await store(slotOf(m.slot, c));
      return { ok: true, model: c.model, name: llmName(c), models, ms };
    },

    async clearLlm(slot) {
      ai.forgetLimits();
      await store(slotOf(slot, null));
    },

    /** Lưu máy chủ TTS sau khi đọc thử được; trả luôn âm thanh để trang cài đặt phát */
    async saveTts(m) {
      const c = await ttsFromForm(m);
      if (!c.model) return { ok: false, code: 'need-model', error: 'Chọn hoặc gõ tên model rồi bấm lưu lại.' };
      const t0 = Date.now();
      const r = await tts.say(c, 'Chào bạn, mình sẽ thuyết minh video cho bạn. Nghe ổn thì mình bắt đầu nhé!', 45000);
      await store({ tts: { ...c, rev: Date.now() } });
      return { ok: true, ms: Date.now() - t0, name: ttsName(c), ...r };
    },

    async clearTts() {
      await store({ tts: null });
      await tts.forget();
    },

    listTtsModels: async (m) => ({ ok: true, models: await tts.listModels(await ttsFromForm(m)) }),

    /** Lưu máy chủ nghe sau khi nó nghe được câu mẫu m.wav (tiếng Anh, base64) */
    async saveStt(m) {
      const c = await sttFromForm(m);
      if (!c.model) return { ok: false, code: 'need-model', error: 'Gõ tên model rồi bấm lưu lại.' };
      const t0 = Date.now();
      const { words, exact } = await stt.hear(c, m.wav);
      if (words.length < 4) throw new AppError('config', `${llmName(c)} có trả lời nhưng không nghe ra câu mẫu, thử model khác.`);
      await store({ stt: c });
      return { ok: true, ms: Date.now() - t0, name: llmName(c), exact, text: words.map((w) => w.t).join(' ') };
    },

    clearStt: () => store({ stt: null }),

    /** key không gửi lên = giữ key cũ; key rỗng = xoá */
    async saveDeepgram(m) {
      const s = await secrets.get();
      const key = m.key !== undefined ? clean(m.key, 200) : s.deepgramKey;
      const model = clean(m.model || s.deepgramModel || 'nova-3', 40);
      if (!key) {
        await store({ deepgramKey: '' });
        return { ok: true, cleared: true };
      }
      await deepgram.test(key);
      await store({ deepgramKey: key, deepgramModel: model });
      return { ok: true, model };
    },

    async saveMicrosoft(m) {
      const s = await secrets.get();
      const key = m.key !== undefined ? clean(m.key, 200) : s.msKey;
      const region = clean(m.region !== undefined ? m.region : s.msRegion, 40).toLowerCase().replace(/\s+/g, '');
      if (!key) {
        await secrets.save({ msKey: '', msRegion: '' });
        return { ok: true, cleared: true };
      }
      await microsoft.test(key, region);
      await secrets.save({ msKey: key, msRegion: region });
      quick.forget(microsoft.id);
      return { ok: true };
    }
  };
}
