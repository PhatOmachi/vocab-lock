/* Smoke test: công tắc "Tắt suy nghĩ" phải gửi đúng tham số cho từng nhà cung cấp.
 * Lỗi gốc: DeepSeek gọi qua OpenCode nhận reasoning_effort:'low' nên vẫn suy nghĩ (35 giây mới ra dòng đầu). */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const ROOT = path.resolve(__dirname, '../..');
const { source, backend } = require('./helpers/sources');

const store = { settings: { aiNoThink: true } };
const area = { get: async (k, cb) => { const r = typeof k === 'string' ? { [k]: store[k] } : Array.isArray(k) ? Object.fromEntries(k.map((x) => [x, store[x]])) : { ...k, ...store }; if (cb) cb(r); return r; }, set: async () => {}, remove: async () => {} };
const any = new Proxy(function () {}, { get: (t, p) => (p === 'then' ? undefined : any), apply: () => any });
const chrome = new Proxy({ storage: { local: area, session: { get: async () => ({}), set: async () => {}, remove: async () => {} }, onChanged: any } }, { get: (t, p) => (p in t ? t[p] : any) });
let last = null;
const fetch = async (url, o) => { last = { url: String(url), body: JSON.parse(o.body), headers: o.headers }; const txt = JSON.stringify({ choices: [{ message: { content: '{}' } }] }); return { ok: true, status: 200, headers: { get: () => 'application/json' }, text: async () => txt }; };
const ctx = vm.createContext({ chrome, fetch, console: { ...console, info: () => {} }, URL, AbortController, AbortSignal, TextDecoder, TextEncoder, crypto: globalThis.crypto, setTimeout, clearTimeout, setInterval, clearInterval, importScripts: () => {}, self: {} });
vm.runInContext(backend(), ctx);
const call = async (baseUrl, model) => { last = null; ctx.__c = { preset: 'custom', format: 'openai', baseUrl, apiKey: 'k', model }; await vm.runInContext('llmCall(__c, "hi", 5000)', ctx); return last.body; };

(async () => {
  const GO = 'https://opencode.ai/inference/go/openai/v1';
  const plain = (x) => JSON.parse(JSON.stringify(x === undefined ? null : x));
  let failed = 0;
  const t = async (name, fn) => { try { await fn(); console.log('ok   ' + name); } catch (e) { failed++; console.log('FAIL ' + name + ' — ' + e.message.split('\n')[0]); } };
  await t('OpenCode + DeepSeek: tắt hẳn suy nghĩ', async () => { const b = await call(GO, 'deepseek-v4.1-flash'); assert.deepStrictEqual(plain(b.thinking), { type: 'disabled' }); assert.strictEqual(b.reasoning_effort, undefined); });
  await t('OpenCode + model khác: giữ như cũ', async () => { const b = await call(GO, 'glm-5.3-flash'); assert.strictEqual(b.reasoning_effort, 'low'); assert.strictEqual(b.thinking, undefined); });
  await t('DeepSeek chính hãng: giữ như cũ', async () => { const b = await call('https://api.deepseek.com/v1', 'deepseek-flash'); assert.deepStrictEqual(plain(b.thinking), { type: 'disabled' }); });
  await t('Tên miền giả opencode không ăn theo', async () => { const b = await call('https://notopencode.ai/v1', 'deepseek-v4.1-flash'); assert.strictEqual(b.thinking, undefined); });
  await t('Công tắc tắt: không gửi tham số nào', async () => { store.settings.aiNoThink = false; const b = await call(GO, 'deepseek-v4.1-flash'); store.settings.aiNoThink = true; assert.strictEqual(b.thinking, undefined); assert.strictEqual(b.reasoning_effort, undefined); });
  await t('Preset OpenCode Go: có trong danh sách, đúng URL, nhận diện được tên', async () => { const p = vm.runInContext('VL.LLM_PRESETS.opencode', ctx); assert.ok(p); assert.strictEqual(p.baseUrl, GO); assert.strictEqual(vm.runInContext(`VL.llmName({preset:'opencode',baseUrl:'${GO}'})`, ctx), 'OpenCode Go'); assert.strictEqual(vm.runInContext('Object.keys(VL.LLM_PRESETS).at(-1)', ctx), 'custom'); });
  process.exit(failed ? 1 : 0);
})();
