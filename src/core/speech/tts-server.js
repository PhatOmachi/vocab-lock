/* Máy chủ TTS của người dùng (chuẩn /audio/speech của OpenAI, vd 9router) */

import { llmName, ttsReady } from '../ai/config.js';
import { httpErr } from '../ai/errors.js';
import { formatOf } from '../ai/formats/index.js';
import { AppError, fail } from '../net/http.js';
import { bufToB64 } from '../util/bytes.js';
import { clean } from '../util/text.js';

/** Khoá lưu âm thanh: đổi máy chủ, model, giọng hay câu là khoá khác */
async function audioKey(c, text) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode([c.baseUrl, c.model, c.voice, text].join('\n')));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** audioStore: nơi giữ câu đã đọc để xem lại không tốn lượt gọi; không có thì bỏ qua */
export function createTtsServer({ http, secrets, audioStore }) {
  const headers = (c) => formatOf(c).authHeaders(c);

  /** Tạo giọng cho một câu tiếng Việt: { b64, type } */
  async function say(c, text, ms = 25000) {
    // 9router bỏ lời dặn "đọc bằng tiếng Việt" khi câu có dấu hai chấm đi kèm khoảng trắng, nên đổi thành dấu phẩy
    const input = text.replace(/\s*:\s+/g, ', ');
    // Model có tiền tố nhà cung cấp (9router): giọng nối vào đuôi tên. Máy chủ chuẩn OpenAI: giọng là tham số riêng
    const body = c.model.includes('/')
      ? { model: [c.model, c.voice].filter(Boolean).join('/'), input, language: 'Vietnamese' }
      : { model: c.model, input, voice: c.voice || 'alloy' };
    const res = await http(c.baseUrl + '/audio/speech', {
      method: 'POST', headers: { 'Content-Type': 'application/json', ...headers(c) }, body: JSON.stringify(body)
    }, ms);
    const type = String(res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!res.ok) {
      const t = await res.text().catch(() => '');
      // Máy chủ trung gian hay gói lỗi hết lượt của nhà cung cấp trong mã 400/502
      if (res.status === 429 || (res.status !== 401 && /quota|rate.?limit|resource.?exhausted|too many requests/i.test(t))) {
        throw Object.assign(new AppError('quota', `${llmName(c)} báo hết lượt tạo giọng.`), { wait: Math.min(600, Number(res.headers.get('retry-after')) || 0) });
      }
      throw httpErr(c, res.status, t);
    }
    if (type.includes('json')) {
      const j = await res.json().catch(() => null);
      if (!j || typeof j.audio !== 'string' || j.audio.length < 200) throw new AppError('http', `${llmName(c)} không trả về âm thanh.`);
      return { b64: j.audio, type: `audio/${clean(j.format, 10).replace(/[^\w-]/g, '') || 'mpeg'}` };
    }
    const buf = await res.arrayBuffer();
    if (buf.byteLength < 200 || /^text\/|xml/.test(type)) throw new AppError('http', `${llmName(c)} không trả về âm thanh, kiểm tra lại Base URL.`);
    return { b64: bufToB64(buf), type: type.startsWith('audio/') ? type : 'audio/mpeg' };
  }

  return {
    say,

    /** Một câu cho phần thuyết minh. fresh: bỏ bản đã lưu (âm thanh hỏng) và tạo lại */
    async line(rawText, fresh) {
      const text = clean(rawText, 1200), c = (await secrets.get()).tts;
      if (!ttsReady(c)) return { ok: false, code: 'config', error: 'Chưa cấu hình máy chủ TTS.' };
      if (!text) return { ok: false, code: 'empty', error: 'Không có chữ để đọc.' };
      const key = await audioKey(c, text);
      const hit = fresh || !audioStore ? null : await audioStore.get(key).catch(() => null);
      if (hit) return { ok: true, saved: true, ...hit };
      try {
        const r = await say(c, text, 60000); // máy chủ tự chạy hay làm từng câu một, câu sau phải xếp hàng
        if (audioStore) await audioStore.put(key, r).catch(() => {}); // hết chỗ thì thôi không lưu
        return { ok: true, ...r };
      } catch (e) {
        return { ...fail(e), wait: (e && e.wait) || 0 };
      }
    },

    /** Model đọc chữ của máy chủ: 9router có danh sách riêng ở /models/tts, nơi khác thì lọc từ /models */
    async listModels(c) {
      for (const path of ['/models/tts', '/models']) {
        const res = await http(c.baseUrl + path, { headers: headers(c) }, 12000);
        const text = await res.text();
        if (!res.ok) { if (path === '/models' || res.status === 401) throw httpErr(c, res.status, text); continue; }
        let arr = [];
        try { const d = JSON.parse(text); arr = Array.isArray(d) ? d : d.data || d.models || []; } catch (e) { /* không phải JSON */ }
        const models = arr.map((x) => ({ id: String((x && (x.id || x.name)) || '') })).filter((x) => x.id && (path !== '/models' || /tts|speech|voice|audio/i.test(x.id)));
        if (models.length) return models;
      }
      return [];
    },

    forget: async () => { if (audioStore) await audioStore.clear().catch(() => {}); }
  };
}
