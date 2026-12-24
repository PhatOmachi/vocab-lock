/* Smoke test backend soi câu + đọc câu (Task Q1) cho Vocab Lock.
 * Nạp background.js vào vm với chrome + fetch giả, kiểm:
 *  - aiAnalyzeSentence: lọc pairs > 8, grammar > 3, bỏ phần tử sai kiểu; cache en|vi.
 *  - speakSentence: không key -> chrome.tts.speak; có key -> POST /v1/speak?model=... với
 *    header Authorization: Token ...; 401 -> rơi về chrome.tts và vẫn ok.
 */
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
  settings: { aiNoThink: false, accent: 'us', deepgramVoice: 'aura-2-thalia-en' },
  secrets: { llm: { preset: 'custom', format: 'openai', baseUrl: 'https://x.example/v1', apiKey: 'k', model: 'm1' } }
};
function pick(keys) {
  if (typeof keys === 'string') return { [keys]: store[keys] };
  if (Array.isArray(keys)) { const o = {}; for (const k of keys) o[k] = store[k]; return o; }
  const o = {};
  for (const [k, d] of Object.entries(keys || {})) o[k] = store[k] !== undefined ? store[k] : d;
  return o;
}

// ---- fetch giả: tách request AI (JSON) và request Deepgram (audio) ----
let analyzeReply = {};
let speakStatus = 200;
const aiCalls = [];
const speakCalls = [];
const fetchMock = async (url, opts = {}) => {
  const u = String(url);
  if (u.includes('/speak?model=')) {
    speakCalls.push({ url: u, headers: opts.headers || {}, body: opts.body ? JSON.parse(opts.body) : null });
    return {
      ok: speakStatus === 200,
      status: speakStatus,
      arrayBuffer: async () => new Uint8Array([1, 2, 3, 4]).buffer,
      text: async () => '{"err":"deepgram"}'
    };
  }
  aiCalls.push({ url: u, opts });
  return {
    ok: true,
    status: 200,
    text: async () => JSON.stringify({ choices: [{ message: { content: JSON.stringify(analyzeReply) } }] })
  };
};

// ---- chrome giả ----
let onMessageCb = null;
const ttsCalls = [];
const playMsgs = [];
const sandbox = {
  console, setTimeout, clearTimeout, AbortController, URL, TextEncoder, TextDecoder,
  crypto: require('crypto').webcrypto,
  btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
  fetch: fetchMock,
  structuredClone: (v) => v,
  chrome: {
    alarms: { get: (n, cb) => cb(null), create: noop, onAlarm: addL },
    runtime: {
      onInstalled: addL, onStartup: addL,
      onMessage: { addListener: (fn) => { onMessageCb = fn; } },
      getURL: (p) => p,
      getContexts: async () => [],
      sendMessage: async (m) => {
        if (m && m.target === 'vl-offscreen' && m.type === 'play') playMsgs.push(m);
        return { ok: true };
      },
      lastError: null
    },
    storage: {
      local: { get: async (k) => pick(k), set: async () => {} },
      session: { get: async () => ({}), set: async () => {}, remove: async () => {} }
    },
    contextMenus: { onClicked: addL, removeAll: (cb) => cb && cb(), create: noop },
    commands: { onCommand: addL },
    tabs: { query: async () => [{ id: 5 }], sendMessage: async () => {}, captureVisibleTab: async () => '' },
    scripting: { executeScript: async () => [{ result: false }] },
    tts: {
      speak: (t, o, cb) => { ttsCalls.push({ text: t, opts: o }); if (cb) cb(); },
      getVoices: (cb) => cb && cb([])
    },
    offscreen: { createDocument: async () => {} }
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
  // Giá trị đi qua vm khác realm -> chuẩn hoá về object của Node để so sánh
  const J = (v) => JSON.parse(JSON.stringify(v));

  // 1) analyzeSentenceAI: kẹp pairs ≤ 8, grammar ≤ 3
  analyzeReply = {
    pairs: Array.from({ length: 10 }, (_, i) => ({ en: 'word' + i, vi: 'nghĩa' + i })),
    structure: 'S + has been + V3 + by + O',
    grammar: Array.from({ length: 5 }, (_, i) => ({ name: 'Điểm ' + i, explain: 'Giải thích ' + i }))
  };
  aiCalls.length = 0;
  let res = await sendMsg({
    type: 'aiAnalyzeSentence',
    en: 'She has been given a book.',
    vi: 'Cô ấy đã được tặng một cuốn sách.'
  });
  assert.strictEqual(res.ok, true);
  assert.strictEqual(res.pairs.length, 8, 'pairs phải bị kẹp còn 8');
  assert.strictEqual(res.grammar.length, 3, 'grammar phải bị kẹp còn 3');
  assert.strictEqual(res.structure, 'S + has been + V3 + by + O');
  assert.strictEqual(aiCalls.length, 1, 'lần đầu phải gọi AI');
  console.log('analyze kẹp pairs/grammar ok');

  // 2) Cache en|vi: gọi lại cùng câu -> không gọi AI
  res = await sendMsg({
    type: 'aiAnalyzeSentence',
    en: 'She has been given a book.',
    vi: 'Cô ấy đã được tặng một cuốn sách.'
  });
  assert.strictEqual(res.ok, true);
  assert.strictEqual(aiCalls.length, 1, 'câu đã cache không được gọi AI lại');
  console.log('analyze cache en|vi ok');

  // 3) Bỏ phần tử sai kiểu / rỗng
  analyzeReply = {
    pairs: [
      { en: '', vi: 'thiếu en' },
      { en: 'keep', vi: 'giữ' },
      { en: 'empty-vi', vi: '' },
      { en: 'ok', vi: 'được' }
    ],
    structure: 42,
    grammar: [{ name: 'Thiếu giải thích' }, { name: 'Có', explain: 'Đủ' }]
  };
  res = await sendMsg({
    type: 'aiAnalyzeSentence',
    en: 'Another sentence for cleaning.',
    vi: 'Một câu khác để làm sạch.'
  });
  assert.deepStrictEqual(J(res.pairs), [{ en: 'keep', vi: 'giữ' }, { en: 'ok', vi: 'được' }]);
  assert.strictEqual(res.structure, '42');
  assert.deepStrictEqual(J(res.grammar), [{ name: 'Có', explain: 'Đủ' }]);
  res.pairs.forEach((p) => {
    assert.strictEqual(typeof p.en, 'string');
    assert.strictEqual(typeof p.vi, 'string');
  });
  console.log('analyze lọc phần tử sai kiểu ok');

  // 4) speakSentence không có key -> chrome.tts.speak
  delete store.secrets.deepgramKey;
  ttsCalls.length = 0;
  speakCalls.length = 0;
  res = await sendMsg({ type: 'speakSentence', en: 'No key sentence.', slow: true });
  assert.strictEqual(res.ok, true);
  assert.strictEqual(res.via, 'tts');
  assert.strictEqual(ttsCalls.length, 1, 'không có key phải gọi chrome.tts.speak');
  assert.strictEqual(ttsCalls[0].opts.rate, 0.6, 'slow phải đọc chậm hơn');
  assert.strictEqual(speakCalls.length, 0, 'không có key không được gọi Deepgram');
  console.log('speak no-key -> tts ok');

  // 5) speakSentence có key -> Deepgram + phát qua offscreen, slow -> rate 0.75
  store.secrets.deepgramKey = 'dg-secret';
  store.settings.deepgramVoice = 'aura-2-asteria-en';
  speakCalls.length = 0;
  playMsgs.length = 0;
  ttsCalls.length = 0;
  res = await sendMsg({ type: 'speakSentence', en: 'Deepgram sentence.', slow: true });
  assert.strictEqual(res.ok, true);
  assert.strictEqual(res.via, 'deepgram');
  assert.strictEqual(speakCalls.length, 1, 'phải gọi Deepgram đúng 1 lần');
  assert.ok(speakCalls[0].url.includes('/v1/speak?model=aura-2-asteria-en'), 'URL phải có /v1/speak?model=');
  assert.strictEqual(speakCalls[0].headers.Authorization, 'Token dg-secret');
  assert.strictEqual(speakCalls[0].headers['Content-Type'], 'application/json');
  assert.deepStrictEqual(speakCalls[0].body, { text: 'Deepgram sentence.' });
  assert.strictEqual(playMsgs.length, 1, 'phải phát audio qua offscreen');
  assert.ok(String(playMsgs[0].url).startsWith('data:audio/mpeg;base64,'), 'phải dùng data URL');
  assert.strictEqual(playMsgs[0].rate, 0.75, 'slow phải phát rate 0.75');
  assert.strictEqual(ttsCalls.length, 0, 'Deepgram thành công thì không gọi tts');
  console.log('speak có key -> Deepgram ok');

  // 6) Cache voice|text: gọi lại không gọi Deepgram
  res = await sendMsg({ type: 'speakSentence', en: 'Deepgram sentence.', slow: true });
  assert.strictEqual(res.ok, true);
  assert.strictEqual(res.via, 'deepgram');
  assert.strictEqual(speakCalls.length, 1, 'audio đã cache không được gọi lại');
  console.log('speak cache voice|text ok');

  // 7) Deepgram 401 -> rơi về chrome.tts, vẫn ok và không ném
  speakStatus = 401;
  ttsCalls.length = 0;
  speakCalls.length = 0;
  res = await sendMsg({ type: 'speakSentence', en: 'Unauthorized sentence.', slow: false });
  assert.strictEqual(res.ok, true);
  assert.strictEqual(res.via, 'tts');
  assert.strictEqual(speakCalls.length, 1, 'vẫn thử Deepgram trước');
  assert.strictEqual(ttsCalls.length, 1, '401 phải fallback chrome.tts');
  assert.strictEqual(ttsCalls[0].opts.rate, 0.95, 'không slow thì rate 0.95');
  speakStatus = 200;
  console.log('speak 401 -> tts fallback ok');

  console.log('\nALL Q1 SMOKE TESTS PASSED');
})().catch((e) => { console.error('FAIL:', e); process.exit(1); });
