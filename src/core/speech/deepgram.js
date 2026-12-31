/* Deepgram: nghe tiếng trong video, đọc câu tiếng Anh */

import { AppError } from '../net/http.js';
import { b64ToBytes, bufToB64 } from '../util/bytes.js';
import { clean } from '../util/text.js';

const DEEPGRAM_BASE = 'https://api.deepgram.com/v1/';

export function createDeepgram({ http, secrets, base = DEEPGRAM_BASE }) {
  return {
    /** Gọi thử để biết key dùng được */
    async test(key) {
      let res;
      try {
        res = await http(base + 'projects', { headers: { Authorization: 'Token ' + key } }, 12000);
      } catch (e) {
        throw new AppError('network', 'Không kết nối được tới Deepgram.');
      }
      if (res.status === 401 || res.status === 403) throw new AppError('auth', 'Key Deepgram không hợp lệ.');
      if (!res.ok) throw new AppError('http', `Deepgram lỗi ${res.status}.`);
    },

    /** wav: base64 16 kHz một kênh; detect: dò xem có phải tiếng Anh. Trả { ok, words: [{ t, s (ms) }], lang, sure } */
    async listen({ wav, detect }) {
      const { deepgramKey: key, deepgramModel } = await secrets.get();
      if (!key) throw new AppError('no-key', 'Chưa có key Deepgram.');
      if (typeof wav !== 'string' || !wav || wav.length > 6e6) throw new AppError('http', 'Khúc tiếng không hợp lệ.');
      const body = b64ToBytes(wav);
      const call = (model) => http(`${base}listen?model=${encodeURIComponent(model)}&smart_format=true&${detect ? 'detect_language=true' : 'language=en'}`, {
        method: 'POST', headers: { Authorization: 'Token ' + key, 'Content-Type': 'audio/wav' }, body
      }, 25000);
      const model = deepgramModel || 'nova-3';
      let res;
      try {
        res = await call(model);
        if (res.status === 400 && model !== 'nova-2') res = await call('nova-2'); // model người dùng chọn không hỗ trợ
      } catch (e) {
        throw new AppError('network', 'Không kết nối được tới Deepgram.');
      }
      if (res.status === 401 || res.status === 403) throw new AppError('auth', 'Key Deepgram không hợp lệ hoặc đã bị xoá.');
      if (res.status === 402) throw new AppError('credit', 'Tài khoản Deepgram đã hết tiền.');
      if (!res.ok) throw new AppError(res.status === 429 ? 'rate' : 'http', `Deepgram lỗi ${res.status}.`);
      const ch = (((await res.json()).results || {}).channels || [])[0] || {};
      const words = (((ch.alternatives || [])[0] || {}).words || [])
        .map((w) => ({ t: clean(w.punctuated_word || w.word, 80), s: Math.round(Number(w.start) * 1000) }))
        .filter((w) => w.t && Number.isFinite(w.s))
        .flatMap((w) => w.t.split(/\s+/).map((t) => ({ t, s: w.s })));
      return { ok: true, words, lang: String(ch.detected_language || ''), sure: Number(ch.language_confidence) || 0 };
    },

    /** Đọc một câu tiếng Anh, trả data URL */
    async say(text, voice) {
      const { deepgramKey } = await secrets.get();
      if (!deepgramKey) throw new AppError('no-key', 'Chưa có key Deepgram.');
      const res = await http(base + 'speak?model=' + encodeURIComponent(voice), {
        method: 'POST',
        headers: { Authorization: 'Token ' + deepgramKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ text })
      }, 20000);
      if (!res.ok) throw new AppError('http', `Deepgram lỗi ${res.status}.`);
      return 'data:audio/mpeg;base64,' + bufToB64(await res.arrayBuffer());
    },

    /** Những gì máy thu âm cần để tự gửi lời nói đi nhận dạng */
    async recognizer(lang) {
      const s = await secrets.get();
      return { key: s.deepgramKey, model: s.deepgramModel || 'nova-3', lang: lang === 'vi' ? 'vi' : 'en', base };
    }
  };
}
