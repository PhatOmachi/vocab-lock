/* "Dịch kỹ hơn": bật suy nghĩ cho đúng một lần dịch; dịch nhanh bằng AI nhận câu ngữ cảnh. */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const { source, backend } = require('./helpers/sources');
const store = { settings: { aiNoThink: true }, secrets: { llm: { preset: 'opencode', format: 'openai', baseUrl: 'https://opencode.ai/inference/go/openai/v1', apiKey: 'k', model: 'deepseek-v4.1-flash' } } };
const area = { get: async (k, cb) => { const r = typeof k === 'string' ? { [k]: store[k] } : Array.isArray(k) ? Object.fromEntries(k.map((x) => [x, store[x]])) : { ...k, ...store }; if (cb) cb(r); return r; }, set: async () => {}, remove: async () => {} };
const any = new Proxy(function () {}, { get: (t, p) => (p === 'then' ? undefined : any), apply: () => any });
const chrome = new Proxy({ storage: { local: area, session: { get: async () => ({}), set: async () => {}, remove: async () => {} }, onChanged: any } }, { get: (t, p) => (p in t ? t[p] : any) });
const reqs = [];
let aiDown = false, box = null;
const fetch = async (url, o) => { if (/googleapis/.test(url)) return { ok: true, status: 200, json: async () => [[['máy dịch']]] }; if (aiDown) return { ok: false, status: 503, headers: { get: () => 'application/json' }, text: async () => '{}' }; reqs.push(JSON.parse(o.body)); if (box) { const t = JSON.stringify({ choices: [{ message: { content: JSON.stringify({ blocks: [{ box_2d: box, en: 'a', vi: 'b' }] }) } }] }); return { ok: true, status: 200, headers: { get: () => 'application/json' }, text: async () => t }; } const txt = JSON.stringify({ choices: [{ message: { content: JSON.stringify({ vi: 'nghĩa', translation: 'bản dịch ' + reqs.length }) } }] }); return { ok: true, status: 200, headers: { get: () => 'application/json' }, text: async () => txt }; };
const ctx = vm.createContext({ chrome, fetch, console: { ...console, info: () => {} }, URL, AbortController, AbortSignal, TextDecoder, TextEncoder, crypto: globalThis.crypto, setTimeout, clearTimeout, setInterval: () => 0, clearInterval: () => {}, importScripts: () => {}, self: {} });
vm.runInContext(backend(), ctx);
const run = (x) => vm.runInContext(x, ctx);
(async () => {
  const S = JSON.stringify('This is a long enough sentence to be treated as a sentence.');
  let failed = 0; const t = async (n, f) => { reqs.length = 0; try { await f(); console.log('ok   ' + n); } catch (e) { failed++; console.log('FAIL ' + n + ' — ' + e.message.split('\n')[0]); } };
  await t('dịch thường: tắt suy nghĩ', async () => { await run(`handlers.aiTranslate({text:${S}})`); assert.strictEqual(reqs[0].thinking.type, 'disabled'); assert.strictEqual(reqs[0].max_tokens, 1200); });
  await t('dịch kỹ: không tắt suy nghĩ, chừa thêm token, không dùng cache bản thường', async () => { const r = await run(`handlers.aiTranslate({text:${S},deep:true})`); assert.strictEqual(reqs.length, 1); assert.strictEqual(reqs[0].thinking, undefined); assert.strictEqual(reqs[0].max_tokens, 8000); assert.ok(r.ok); });
  await t('sau khi dịch kỹ, bản thường vẫn tắt suy nghĩ', async () => { await run(`handlers.aiTranslate({text:"Another sentence that is long enough to translate."})`); assert.strictEqual(reqs[0].thinking.type, 'disabled'); });
  await t('dịch nhanh AI: có ngữ cảnh, tắt suy nghĩ, cache theo ngữ cảnh', async () => { await run(`quickMeaningAI("address","We need to address this bug.")`); await run(`quickMeaningAI("address","What is your address?")`); await run(`quickMeaningAI("address","What is your address?")`); assert.strictEqual(reqs.length, 2); assert.ok(reqs[0].messages[1].content.includes('We need to address this bug.')); assert.strictEqual(reqs[0].thinking.type, 'disabled'); });
  await t('Alt+W: mặc định dịch máy trước, bật quickSource thì AI trước', async () => { const m = '{text:"ship",context:"We ship on Friday."}'; const r1 = await run(`handlers.aiQuickMeaning(${m})`); assert.strictEqual(r1.source, 'google'); store.settings.quickSource = 'ai'; await run('typeof invalidateSettings==="function"&&invalidateSettings()'); const r2 = await run(`handlers.aiQuickMeaning(${m})`); assert.strictEqual(r2.source, 'ai'); aiDown = true; const r3 = await run(`handlers.aiQuickMeaning({text:"table",context:"Let us table it."})`); assert.strictEqual(r3.source, 'google'); aiDown = false; });
  await t('OCR: ảnh vuông thì khung được đổi về ảnh gốc', async () => { box = [100, 100, 200, 500]; const r = await run(`ocrAI({b64:"QQ==",sq:"QkI=",width:600,height:200})`); assert.deepStrictEqual([...r.blocks[0].box], [300, 100, 600, 500]); assert.ok(reqs[0].messages[1].content[0].image_url.url.endsWith('QkI=')); assert.ok(reqs[0].messages[1].content[1].text.includes('600×600')); });
  process.exit(failed ? 1 : 0);
})();
