/* Dịch nhanh bằng AI: AI chậm thì hiện tạm dịch máy rồi thay bằng AI; AI lỗi thì nói rõ lý do.
 * Hồi quy: AI trả lời lâu hơn 8 giây (model không tắt được suy nghĩ) từng bị bỏ đi và lặng lẽ thành Microsoft Translator. */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const { source, backend } = require('./helpers/sources');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
function world({ delay = 0, status = 200, reply = '{"vi":"nghĩa AI","reading":"a-BI"}', ms = 'ok', free = 'ok', source = 'ai', key = 'mskey', retryAfter } = {}) {
  const store = { settings: { quickSource: source }, secrets: { msKey: key, msRegion: 'x', llm: { preset: 'custom', format: 'openai', baseUrl: 'https://ai.example/v1', apiKey: 'k', model: 'ag/gemini-4-hydrogen-low' } } };
  const area = { get: async (k, cb) => { const r = typeof k === 'string' ? { [k]: store[k] } : Array.isArray(k) ? Object.fromEntries(k.map((x) => [x, store[x]])) : { ...k, ...store }; if (cb) cb(r); return r; }, set: async () => {}, remove: async () => {} };
  const any = new Proxy(function () {}, { get: (t, p) => (p === 'then' ? undefined : any), apply: () => any });
  let onConnect = null; const n = { ai: 0, mt: 0, aborted: 0 };
  const chrome = new Proxy({ storage: { local: area, session: { get: async () => ({}), set: async () => {}, remove: async () => {} }, onChanged: any }, runtime: new Proxy({ onConnect: { addListener: (f) => { onConnect = f; } } }, { get: (t, p) => (p in t ? t[p] : any) }) }, { get: (t, p) => (p in t ? t[p] : any) });
  const res = (st, text, type = 'application/json') => ({ ok: st < 400, status: st, headers: { get: (h) => (/content-type/i.test(h) ? type : null) }, text: async () => text, json: async () => JSON.parse(text) });
  const fetch = async (url, o = {}) => {
    if (/googleapis\.com\/translate_a/.test(url)) { n.mt++; await wait(30); if (free !== 'ok') throw new TypeError('mất mạng'); return res(200, '[[["nghĩa Google"]]]'); }
    if (/microsofttranslator/.test(url)) { n.mt++; await wait(30); return ms === 'ok' ? res(200, /lookup/.test(url) ? '[{"translations":[]}]' : '[{"translations":[{"text":"nghĩa Microsoft"}]}]') : res(429, '{}'); }
    n.ai++;
    await new Promise((ok, no) => { const t = setTimeout(ok, delay); if (o.signal) { const f = () => { clearTimeout(t); n.aborted++; no(Object.assign(new Error('abort'), { name: 'AbortError' })); }; if (o.signal.aborted) f(); else o.signal.addEventListener('abort', f, { once: true }); } });
    return status === 200 ? res(200, JSON.stringify({ choices: [{ message: { content: reply } }] })) : res(status, '{"error":{"message":"Resource has been exhausted"}}');
  };
  const ctx = vm.createContext({ chrome, fetch, console: { ...console, info() {}, warn() {} }, URL, AbortController, AbortSignal, TextDecoder, TextEncoder, crypto: globalThis.crypto, setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {}, importScripts() {}, self: {} });
  vm.runInContext(backend(), ctx);
  /** Mở cổng như content.js: { parts: [{ at, r }], done: { at, r }, cut() } */
  const ask = (text = 'ship', context = 'We ship on Friday.') => {
    const t0 = Date.now(), out = { parts: [], done: null }; let onMsg, onCut, end; out.end = new Promise((r) => { end = r; });
    onConnect({ name: 'vl-ai-stream', postMessage(m) { m = JSON.parse(JSON.stringify(m)); if (m.kind === 'part') out.parts.push({ at: Date.now() - t0, r: m.r }); if (m.kind === 'done') { out.done = { at: Date.now() - t0, r: m.result }; end(out); } }, onDisconnect: { addListener: (f) => { onCut = f; } }, onMessage: { addListener: (f) => { onMsg = f; } }, disconnect() {} });
    out.cut = () => onCut(); onMsg({ type: 'aiQuickMeaning', text, context }); return out;
  };
  return { ask, n, run: (x) => vm.runInContext(x, ctx) };
}
const T = {
  async 'AI trả lời sau 9,5 giây: hiện tạm Microsoft, rồi thay bằng AI'() { const w = world({ delay: 9500 }), o = await w.ask().end; assert.strictEqual(o.done.r.source, 'ai'); assert.strictEqual(o.done.r.vi, 'nghĩa AI'); assert.strictEqual(o.parts.length, 1); assert.strictEqual(o.parts[0].r.source, 'microsoft'); assert.ok(o.parts[0].at < 2000, 'hiện tạm lúc ' + o.parts[0].at); },
  async 'AI nhanh: ra thẳng AI, không gọi dịch máy'() { const w = world({ delay: 300 }), o = await w.ask().end; assert.strictEqual(o.done.r.source, 'ai'); assert.strictEqual(o.parts.length, 0); assert.strictEqual(w.n.mt, 0); },
  async 'AI lỗi: về Microsoft ngay và kèm lý do'() { const w = world({ delay: 100, status: 429 }), o = await w.ask().end; assert.strictEqual(o.done.r.source, 'microsoft'); assert.ok(o.done.r.aiError && o.done.r.aiError.length > 5, JSON.stringify(o.done.r)); assert.ok(o.done.at < 1500); },
  async 'AI chậm rồi mới lỗi: giữ bản tạm, kèm lý do'() { const w = world({ delay: 2500, status: 503 }), o = await w.ask().end; assert.strictEqual(o.parts.length, 1); assert.strictEqual(o.done.r.source, 'microsoft'); assert.ok(o.done.r.aiError); },
  async 'AI trả lời sai định dạng: có lý do'() { const w = world({ reply: 'xin chào' }), o = await w.ask().end; assert.strictEqual(o.done.r.source, 'microsoft'); assert.ok(/JSON/.test(o.done.r.aiError)); },
  async 'dịch máy hỏng hết: vẫn chờ AI'() { const w = world({ delay: 2200, ms: 'bad', free: 'bad' }), o = await w.ask().end; assert.strictEqual(o.parts.length, 0); assert.strictEqual(o.done.r.source, 'ai'); },
  async 'hỏng cả hai: báo lỗi của AI'() { const w = world({ status: 429, ms: 'bad', free: 'bad' }), o = await w.ask().end; assert.strictEqual(o.done.r.ok, false); assert.ok(o.done.r.error); },
  async 'đóng hộp thì ngưng gọi AI'() { const w = world({ delay: 6000 }), o = w.ask(); await wait(400); o.cut(); await wait(200); assert.strictEqual(w.n.aborted, 1); assert.strictEqual(o.done, null); },
  async 'tắt công tắc: chỉ dịch máy'() { const w = world({ source: 'mt' }), o = await w.ask().end; assert.strictEqual(o.done.r.source, 'microsoft'); assert.strictEqual(o.done.r.aiError, undefined); assert.strictEqual(w.n.ai, 0); },
  async 'tắt công tắc, dịch máy hỏng: AI đỡ'() { const w = world({ source: 'mt', ms: 'bad', free: 'bad' }), o = await w.ask().end; assert.strictEqual(o.done.r.source, 'ai'); },
  async 'tra lại từ cũ: lấy ngay bản AI đã lưu'() { const w = world({ delay: 200 }); await w.ask().end; const o = await w.ask().end; assert.strictEqual(w.n.ai, 1); assert.strictEqual(o.done.r.source, 'ai'); }
};
(async () => { let bad = 0; await Promise.all(Object.entries(T).map(async ([k, f]) => { try { await Promise.race([f(), wait(14000).then(() => { throw new Error('treo'); })]); console.log('ok   ' + k); } catch (e) { bad++; console.log('FAIL ' + k + ' — ' + e.message.split('\n')[0]); } })); console.log(bad ? bad + ' FAILED' : 'QUICK SMOKE PASSED'); process.exit(bad ? 1 : 0); })();
