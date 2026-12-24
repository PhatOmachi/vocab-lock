import { AppError } from '../net/http.js';
import { llmName } from './config.js';
import { apiErr, httpErr } from './errors.js';
import { formatOf } from './formats/index.js';
import { createLimits } from './limits.js';
import { opencodeHeaders } from './presets.js';
import { consumeSSE, extractText, parseJsonLoose, parseResp } from './response.js';

const SYSTEM = 'You help a Vietnamese learner of English. Always reply with ONE valid JSON object and nothing else.';
const STATS_KEEP = 50;

const tooSlow = (c) => new AppError('network', `${llmName(c)} phản hồi quá lâu.`);
const unreachable = (c) => new AppError('network', `Không kết nối được tới ${c.baseUrl}. Kiểm tra URL / mạng (máy chủ chạy trên máy thì đã bật chưa).`);
const headersFor = (c) => ({ ...formatOf(c).authHeaders(c), ...opencodeHeaders(c) });
const post = (body) => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

/** Gọi máy chủ AI theo mọi định dạng trong FORMATS */
export function createAiClient({ fetch, http, session, settings, log = () => {} }) {
  const limits = createLimits(session);
  const stats = [];

  async function call(c, path, opts, ms) {
    let res;
    try {
      res = await http(c.baseUrl + path, { ...opts, headers: { ...headersFor(c), ...(opts.headers || {}) } }, ms);
    } catch (e) {
      if (e && e.code === 'aborted') throw e;
      throw (e && e.code === 'network') || e.name === 'AbortError' ? tooSlow(c) : unreachable(c);
    }
    return { res, text: await res.text() };
  }

  /**
   * Gọi API ở chế độ stream. Trả { res, text } với text đã ghép cho phản hồi ok,
   * hoặc text lỗi thô khi res không ok. Timeout bao trùm cả lúc đọc body và tôn trọng signal.
   */
  async function callStream(c, path, body, timeout, signal, onText) {
    const ctl = new AbortController();
    let timedOut = false;
    const onExt = () => ctl.abort();
    if (signal) {
      if (signal.aborted) throw new AppError('aborted', 'Đã huỷ.');
      signal.addEventListener('abort', onExt, { once: true });
    }
    const timer = setTimeout(() => { timedOut = true; ctl.abort(); }, timeout);
    const stopped = () => (signal && signal.aborted ? new AppError('aborted', 'Đã huỷ.') : timedOut ? tooSlow(c) : null);
    try {
      let res;
      try {
        res = await fetch(c.baseUrl + path, { ...post(body), headers: { 'Content-Type': 'application/json', ...headersFor(c) }, signal: ctl.signal });
      } catch (e) {
        throw stopped() || (e && e.code ? e : unreachable(c));
      }
      try {
        if (!res.ok) return { res, text: await res.text() };
        const type = (res.headers && res.headers.get && res.headers.get('content-type')) || '';
        if (/text\/event-stream/i.test(type) && res.body && res.body.getReader) return { res, text: await consumeSSE(res, onText) };
        return { res, text: extractText(await res.text()) };
      } catch (e) {
        throw stopped() || e;
      }
    } finally {
      clearTimeout(timer);
      if (signal) signal.removeEventListener('abort', onExt);
    }
  }

  /**
   * Gửi 1 prompt, trả về chữ model trả lời. Máy chủ từ chối kiểu gửi nào thì bỏ dần kiểu đó
   * (stream → tắt suy nghĩ → tham số thêm) và nhớ lại cho lần sau.
   * opts: { feature, images, think, noJson, maxTokens, signal, onText }
   */
  async function complete(c, prompt, timeout, opts = {}) {
    const t0 = Date.now();
    const { aiNoThink } = await settings.get();
    await limits.load();
    const id = `${c.baseUrl}|${c.model}`;
    const format = formatOf(c);
    // Ảnh gửi kèm prompt (chỉ tính năng OCR dùng)
    const images = Array.isArray(opts.images) ? opts.images.filter((im) => im && im.mime && im.data) : [];
    const minimal = limits.minimal.has(id);
    // opts.think: người dùng bấm "Dịch kỹ hơn" -> để model suy nghĩ theo mặc định của nó
    const think = aiNoThink && !opts.think && !minimal && !limits.noThink.has(id) ? format.noThink(c) : {};
    const way = { stream: typeof opts.onText === 'function' && !limits.noStream.has(id), think, minimal };

    let ttftMs = null, tries = 0, out = '';
    const onText = (acc) => {
      if (ttftMs === null) ttftMs = Date.now() - t0;
      opts.onText(acc);
    };
    const send = () => {
      tries++;
      const body = format.body({ c, system: SYSTEM, prompt, images, noJson: opts.noJson, maxTokens: opts.maxTokens, ...way });
      const path = format.path(c, way.stream);
      return way.stream ? callStream(c, path, body, timeout, opts.signal, onText) : call(c, path, post(body), timeout);
    };
    /** Bỏ một kiểu gửi rồi thử lại; chỉ nhớ khi bỏ nó thì chạy được (lỗi 400 có thể do chuyện khác) */
    const without = async (change, memory) => {
      Object.assign(way, change);
      const r = await send();
      if (r.res.ok) memory.add(id);
      return r;
    };

    try {
      let r = await send();
      if (way.stream && format.rejects.stream(r)) r = await without({ stream: false }, limits.noStream);
      if (!way.stream && !way.minimal) {
        if (Object.keys(way.think).length && format.rejects.think(r)) r = await without({ think: {} }, limits.noThink);
        if (!r.res.ok && format.rejects.params(r)) r = await without({ minimal: true }, limits.minimal);
      }
      if (!r.res.ok) throw apiErr(c, r.res, r.text, images.length);
      out = way.stream ? r.text : extractText(r.text);
      return out;
    } finally {
      const entry = { feature: opts.feature || 'other', model: c.model, ms: Date.now() - t0, ttftMs, chars: out.length, stream: way.stream && !!out, retries: Math.max(0, tries - 1) };
      log(entry);
      stats.push(entry);
      if (stats.length > STATS_KEEP) stats.shift();
    }
  }

  async function listModels(c) {
    const format = formatOf(c);
    const { res, text } = await call(c, format.modelsPath, {}, 12000);
    if (!res.ok) throw httpErr(c, res.status, text);
    return format.parseModels(parseResp(text));
  }

  /** Gọi thử để biết cấu hình dùng được */
  async function test(c) {
    const out = parseJsonLoose(await complete(c, 'Return ONLY this JSON object: {"ok": true}', 25000, { feature: 'test' }));
    if (!out || typeof out !== 'object') throw new AppError('parse', 'Model trả lời không đúng định dạng JSON — thử model khác.');
  }

  return {
    complete, listModels, test,
    /** Model mặc định khi người dùng để trống tên model ('' = phải tự chọn) */
    defaultModel: (c, models) => (formatOf(c).defaultModel ? formatOf(c).defaultModel(models) : ''),
    stats: () => [...stats],
    /** Quên các giới hạn đã nhớ (khi đổi cấu hình) */
    forgetLimits: limits.clear
  };
}
