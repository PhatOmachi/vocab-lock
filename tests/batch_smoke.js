/* Smoke test backend dịch trang (Task P2.10) cho Vocab Lock.
 * Nạp background.js vào vm với chrome + fetch giả, kiểm translateBatchAI,
 * handler aiTranslateBatch/pageTrStart và startPageTranslate.
 * Nếu pagetrans-core.js chưa sẵn sàng thì stub VLPT.parseBatch theo hợp đồng P1. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '../..');
const { source, backend } = require('./helpers/sources');

const noop = () => {};
const addL = { addListener: noop };

// ---- storage giả ----
const store = {
  settings: { aiNoThink: false, translateStyle: 'natural', translateInstructions: '', enabled: true },
  secrets: { llm: { preset: 'custom', format: 'openai', baseUrl: 'https://x.example/v1', apiKey: 'k', model: 'm1' } }
};
function pick(keys) {
  if (typeof keys === 'string') return { [keys]: store[keys] };
  if (Array.isArray(keys)) { const o = {}; for (const k of keys) o[k] = store[k]; return o; }
  const o = {};
  for (const [k, d] of Object.entries(keys || {})) o[k] = store[k] !== undefined ? store[k] : d;
  return o;
}

// ---- fetch giả: trả JSON kiểu OpenAI với nội dung model = batchReply ----
let batchReply = {};
const requests = [];
const fetchMock = async (url, opts) => {
  requests.push({ url, body: opts && opts.body ? JSON.parse(opts.body) : null });
  const txt = JSON.stringify(batchReply);
  return { ok: true, status: 200, text: async () => JSON.stringify({ choices: [{ message: { content: txt } }] }) };
};

let onMessageCb = null;
const sandbox = {
  console, setTimeout, clearTimeout, AbortController, URL, TextEncoder, TextDecoder,
  crypto: require('crypto').webcrypto,
  btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
  fetch: fetchMock,
  structuredClone: (v) => v,
  chrome: {
    alarms: { get: (n, cb) => cb(null), create: noop, onAlarm: addL },
    runtime: { onInstalled: addL, onStartup: addL, onMessage: { addListener: (fn) => { onMessageCb = fn; } }, getURL: (p) => p, lastError: null },
    storage: {
      local: { get: async (k) => pick(k), set: async () => {} },
      session: { get: async () => ({}), set: async () => {}, remove: async () => {} }
    },
    contextMenus: { onClicked: addL, removeAll: (cb) => cb && cb(), create: noop },
    commands: { onCommand: addL },
    tabs: { query: async () => [{ id: 5 }], sendMessage: async () => {}, captureVisibleTab: async () => '' },
    scripting: { executeScript: async () => [{ result: false }] },
    tts: { speak: (t, o, cb) => cb && cb() },
    offscreen: {}
  }
};
sandbox.self = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);

vm.runInContext(backend(), sandbox, { filename: 'background.js' });

/** Gửi tin nhắn qua listener onMessage thật của background */
function sendMsg(msg, sender = {}) {
  return new Promise((resolve, reject) => {
    if (!onMessageCb) return reject(new Error('onMessage listener chưa được đăng ký'));
    onMessageCb(msg, sender, resolve);
  });
}

(async () => {
  const { translateBatchAI, startPageTranslate } = sandbox;
  // Giá trị đi qua vm khác realm -> chuẩn hoá về object của Node để so sánh
  const J = (v) => JSON.parse(JSON.stringify(v));
  assert.strictEqual(typeof translateBatchAI, 'function', 'translateBatchAI chưa lộ ra global');
  assert.strictEqual(typeof startPageTranslate, 'function', 'startPageTranslate chưa lộ ra global');

  // 1) Kết quả thiếu id + id thừa bị bỏ
  requests.length = 0;
  batchReply = { t: [{ id: 1, vi: 'Một.' }, { id: 9, vi: 'Thừa.' }, { id: 3, vi: 'Ba.' }] };
  let r = await translateBatchAI([{ id: 1, en: 'One.' }, { id: 2, en: 'Two.' }, { id: 3, en: 'Three.' }], 'Trang thử');
  assert.strictEqual(r.ok, true);
  assert.deepStrictEqual(J(r.t.map((x) => x.id)).sort((a, b) => a - b), [1, 3]);
  assert.deepStrictEqual(J(r.missing), [2]);
  assert.strictEqual(requests.length, 1, 'phải gọi AI đúng 1 lần');
  const prompt = requests[0].body.messages[1].content;
  assert.strictEqual(requests[0].body.max_tokens, 4096, 'maxTokens phải là 4096');
  assert.ok(prompt.includes('"id":1') && prompt.includes('"en":"One."'), 'prompt phải có items gửi lên');
  assert.ok(prompt.includes('Trang thử'), 'title phải vào prompt qua q()');
  console.log('missing + drop extra id ok');

  // 2) Gọi lại cùng câu đã dịch -> không gọi fetch (cache)
  requests.length = 0;
  r = await translateBatchAI([{ id: 1, en: 'One.' }, { id: 3, en: 'Three.' }], 'Trang thử');
  assert.deepStrictEqual(J(r.t.map((x) => x.id)).sort((a, b) => a - b), [1, 3]);
  assert.deepStrictEqual(J(r.missing), []);
  assert.strictEqual(requests.length, 0, 'câu đã cache không được gửi lại AI');
  console.log('cache hit không gọi fetch ok');

  // 3) Cùng câu nhưng id mới -> toàn bộ trúng cache, vẫn trả đúng id mới
  requests.length = 0;
  r = await translateBatchAI([{ id: 7, en: 'One.' }], 'Trang thử');
  assert.deepStrictEqual(J(r.t), [{ id: 7, vi: 'Một.' }]);
  assert.strictEqual(requests.length, 0);
  console.log('all-cache ok');

  // 4) Handler aiTranslateBatch: trả lại gen và kẹp 15 câu
  requests.length = 0;
  batchReply = { t: Array.from({ length: 20 }, (_, i) => ({ id: i + 100, vi: 'v' + (i + 100) })) };
  const many = Array.from({ length: 20 }, (_, i) => ({ id: i + 100, en: 'S' + i }));
  let res = await sendMsg({ type: 'aiTranslateBatch', gen: 7, items: many, title: 'T' });
  assert.strictEqual(res.ok, true);
  assert.strictEqual(res.gen, 7, 'gen phải trả lại nguyên vẹn');
  const sentItems = JSON.parse(requests[0].body.messages[1].content.split('Sentences:')[1]);
  assert.strictEqual(sentItems.length, 15, 'chỉ gửi 15 câu đầu');
  assert.strictEqual(res.t.length, 15);
  assert.deepStrictEqual(J(res.missing), []);
  console.log('handler gen + kẹp 15 ok');

  // 5) Lỗi nhà cung cấp (429) -> ok:false, code quota, vẫn giữ gen
  sandbox.fetch = async () => ({ ok: false, status: 429, text: async () => '{"error":"rate"}' });
  res = await sendMsg({ type: 'aiTranslateBatch', gen: 8, items: [{ id: 500, en: 'Fresh sentence.' }], title: 'T' });
  assert.strictEqual(res.ok, false);
  assert.strictEqual(res.code, 'quota');
  assert.strictEqual(res.gen, 8);
  sandbox.fetch = fetchMock;
  console.log('error path giữ gen + code quota ok');

  // 6) startPageTranslate: chưa có __vlPT -> chèn files rồi gửi ptToggle
  const calls = { exec: [], msg: [] };
  sandbox.chrome.scripting.executeScript = async (o) => {
    calls.exec.push(o);
    return o.func ? [{ result: false }] : [];
  };
  sandbox.chrome.tabs.sendMessage = async (tabId, msg) => { calls.msg.push({ tabId, msg }); };
  let sp = await startPageTranslate(5);
  assert.deepStrictEqual(J(sp), { ok: true });
  assert.strictEqual(calls.exec.length, 2);
  assert.deepStrictEqual(J(calls.exec[1].files), ['dist/page-translate.js']);
  assert.deepStrictEqual(J(calls.msg), [{ tabId: 5, msg: { type: 'ptToggle' } }]);
  // Lỗi chèn (trang hệ thống / Web Store / PDF) -> ok:false + thông điệp tiếng Việt
  sandbox.chrome.scripting.executeScript = async () => { throw new Error('Cannot access a chrome:// URL'); };
  sp = await startPageTranslate(6);
  assert.strictEqual(sp.ok, false);
  assert.ok(/Không dịch được trang này/.test(sp.error));
  console.log('startPageTranslate ok');

  // 7) Handler pageTrStart: lấy tab đang mở -> startPageTranslate -> ok
  sandbox.chrome.scripting.executeScript = async (o) => (o.func ? [{ result: true }] : []);
  sandbox.chrome.tabs.sendMessage = async () => {};
  res = await sendMsg({ type: 'pageTrStart' });
  assert.deepStrictEqual(J(res), { ok: true });
  console.log('handler pageTrStart ok');

  console.log('\nALL BATCH SMOKE TESTS PASSED');
})().catch((e) => { console.error('FAIL:', e); process.exit(1); });
