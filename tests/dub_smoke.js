/* Smoke test aiDubBatch (thuyết minh YouTube): chạy service worker thật trong vm, giả chrome + fetch SSE. */
const vm = require('vm'), assert = require('assert');
const { backend } = require('./helpers/sources');
const noop = () => {}, addL = { addListener: noop };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const store = {
  settings: { translateInstructions: '' },
  secrets: { llm: { preset: 'custom', format: 'openai', baseUrl: 'https://x.example/v1', apiKey: 'k', model: 'm1' } }
};
const pick = (keys) => {
  const o = {};
  if (typeof keys === 'string') { if (store[keys] !== undefined) o[keys] = structuredClone(store[keys]); }
  else if (Array.isArray(keys)) { for (const k of keys) if (store[k] !== undefined) o[k] = structuredClone(store[k]); }
  else for (const [k, d] of Object.entries(keys || {})) o[k] = store[k] !== undefined ? structuredClone(store[k]) : d;
  return o;
};
let failSet = 0;
const local = {
  get: async (k) => pick(k),
  set: async (o) => { if (failSet > 0 && Object.keys(o).some((k) => k.startsWith('dub:'))) { failSet--; throw new Error('QUOTA_BYTES'); } Object.assign(store, structuredClone(o)); },
  remove: async (ks) => { for (const k of [].concat(ks)) delete store[k]; }
};

// mỗi lời gọi AI: reply(prompt) trả { chunks: [chữ...], gap, status }
let reply = null;
const prompts = [], bodies = [], urls = [], auths = [];
let dg = null; const dgCalls = [];
let tts = null; const ttsCalls = []; const ttsCache = new Map(); // giả Cache API của service worker
const cachesMock = { open: async () => ({ match: async (u) => (ttsCache.has(u) ? ttsCache.get(u).clone() : undefined), put: async (u, r) => { ttsCache.set(u, r); }, keys: async () => [...ttsCache.keys()], delete: async (u) => ttsCache.delete(u) }) };
let stt = null; const sttCalls = [];
const fetchMock = async (url, opts) => {
  if (url.endsWith('/audio/transcriptions')) { const f = opts.body; sttCalls.push({ url, auth: opts.headers.Authorization, model: f.get('model'), language: f.get('language'), format: f.get('response_format'), marks: f.getAll('timestamp_granularities[]'), bytes: f.get('file').size, type: f.get('file').type }); return stt(); }
  if (/\/(audio\/speech|models\/tts)/.test(url)) { ttsCalls.push({ url, auth: (opts.headers || {}).Authorization, body: opts.body ? JSON.parse(opts.body) : null }); return tts(url); }
  if (url.includes('deepgram')) { dgCalls.push({ url, auth: opts.headers.Authorization, type: opts.headers['Content-Type'], bytes: opts.body.length }); const r = dg(url); return { ok: !r.status || r.status === 200, status: r.status || 200, json: async () => r.json, text: async () => '' }; }
  const body = JSON.parse(opts.body), prompt = body.messages.map((m) => m.content).join('\n');
  bodies.push(body); urls.push(url); auths.push(opts.headers.Authorization);
  prompts.push(prompt);
  const r = reply(prompt);
  if (r.status) return { ok: false, status: r.status, headers: { get: () => null }, text: async () => '{"error":{"message":"nope"}}' };
  if (!body.stream) return { ok: true, status: 200, headers: { get: () => 'application/json' }, text: async () => JSON.stringify({ choices: [{ message: { content: r.chunks.join('') } }] }) };
  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(c) {
      try {
        for (const ch of r.chunks) {
          if (opts.signal && opts.signal.aborted) throw Object.assign(new Error('aborted'), { name: 'AbortError' });
          c.enqueue(enc.encode(`data: ${JSON.stringify({ choices: [{ delta: { content: ch } }] })}\n\n`));
          await wait(r.gap || 0);
        }
        c.enqueue(enc.encode('data: [DONE]\n\n')); c.close();
      } catch (e) { c.error(e); }
    }
  });
  return { ok: true, status: 200, headers: { get: () => 'text/event-stream' }, body: stream, text: async () => '' };
};

let onConnect = null, onMessage = null;
const msg = (m) => new Promise((r) => onMessage(m, {}, r));
const makeCtx = () => {
  onMessage = null;
  const sb = {
    atob, console: { ...console, warn: noop, log: (...a) => { if (a[0] !== '[VL ai]') console.log(...a); }, info: noop }, setTimeout, clearTimeout, setInterval, clearInterval, AbortController, URL, TextEncoder, TextDecoder, ReadableStream, structuredClone,
    crypto: require('crypto').webcrypto, btoa: (s) => Buffer.from(s, 'binary').toString('base64'), fetch: fetchMock, caches: cachesMock, Response, FormData, Blob,
    chrome: {
      alarms: { get: (n, cb) => cb(null), create: noop, onAlarm: addL },
      runtime: { onInstalled: addL, onStartup: addL, onMessage: { addListener: (f) => { onMessage = onMessage || f; } }, onConnect: { addListener: (f) => { onConnect = f; } }, getURL: (p) => p, lastError: null },
      storage: { local, session: { get: async () => ({}), set: async () => {}, remove: async () => {} }, onChanged: addL },
      contextMenus: { onClicked: addL, removeAll: (cb) => cb && cb(), create: noop }, commands: { onCommand: addL },
      tabs: { query: async () => [], sendMessage: async () => {}, onRemoved: addL, onUpdated: addL }, scripting: { executeScript: async () => [] }, tts: { speak: noop }, offscreen: {}
    }
  };
  sb.self = sb.globalThis = sb;
  vm.createContext(sb);
  vm.runInContext(backend(), sb);
};

/** Mở cổng, gửi 1 lô, trả { parts, result }. cut = ngắt sau khi nhận chừng ấy dòng */
const ask = (items, { videoId = 'video00001', cut = 0, prev = [], short } = {}) => new Promise((resolve) => {
  const parts = [], msg = [], dis = [];
  const port = {
    name: 'vl-ai-stream', sender: { tab: { id: 1 } },
    onMessage: { addListener: (f) => msg.push(f) }, onDisconnect: { addListener: (f) => dis.push(f) }, disconnect: noop,
    postMessage: (m) => {
      if (m.kind === 'part') { parts.push(...m.t); if (cut && parts.length >= cut) { dis.forEach((f) => f(port)); setTimeout(() => resolve({ parts, cut: true }), 120); } }
      if (m.kind === 'done' && !cut) resolve({ parts, result: m.result });
    }
  };
  onConnect(port);
  msg.forEach((f) => f({ type: 'aiDubBatch', videoId, short, title: 'T', channel: 'C', prev, items }, port));
});
const L = (id, en = `line ${id}`) => ({ id, en, max: 60 });
const idsIn = (p) => JSON.parse(p.slice(p.lastIndexOf('Lines: ') + 7)).map((x) => x.id);
const rows = (ids) => JSON.stringify({ t: ids.map((id) => ({ id, vi: `câu ${id}` })) });
const split = (s, n = 9) => s.match(new RegExp(`[\\s\\S]{1,${n}}`, 'g'));
const viOf = (r) => Object.fromEntries(r.result.t.map((x) => [x.id, x.vi]));

(async () => {
  makeCtx();
  let r;

  reply = (p) => ({ chunks: split(rows(idsIn(p))), gap: 1 });
  r = await ask([L(1), L(2), L(3)], { prev: [{ en: 'before', vi: 'trước đó' }] });
  assert.equal(r.result.ok, true); assert.deepEqual(viOf(r), { 1: 'câu 1', 2: 'câu 2', 3: 'câu 3' });
  assert.deepEqual(r.parts.map((x) => x.id), [1, 2, 3], 'trả dần từng dòng, không lặp');
  assert.ok(prompts[0].includes('trước đó') && prompts[0].includes('"max":60'));
  console.log('ok  1 trả dần theo dòng, có ngữ cảnh và giới hạn chữ');

  await wait(20);
  r = await ask([L(1), L(2), L(4)]);
  assert.equal(prompts.length, 2); assert.deepEqual(idsIn(prompts[1]), [4], 'chỉ hỏi dòng chưa có');
  assert.deepEqual(viOf(r), { 1: 'câu 1', 2: 'câu 2', 4: 'câu 4' });
  r = await ask([L(1), L(2), L(3), L(4)]); assert.equal(prompts.length, 2);
  console.log('ok  2 đoạn đã dịch lấy từ bộ nhớ, không gọi AI');

  await wait(20); makeCtx(); // service worker ngủ rồi dậy
  r = await ask([L(1), L(4)]); assert.equal(prompts.length, 2); assert.deepEqual(viOf(r), { 1: 'câu 1', 4: 'câu 4' });
  console.log('ok  3 service worker khởi động lại vẫn còn bản dịch');

  reply = (p) => ({ chunks: [rows(idsIn(p).filter((x) => x !== 11).concat(99))] });
  r = await ask([L(10), L(11), L(12)]);
  assert.deepEqual([...r.result.missing], [11]); assert.deepEqual(r.result.t.map((x) => x.id), [10, 12], 'bỏ id lạ');
  console.log('ok  4 AI bỏ sót / bịa id: báo đúng dòng thiếu');

  reply = (p) => ({ chunks: split(rows(idsIn(p)), 20), gap: 25 });
  r = await ask([20, 21, 22, 23, 24, 25].map((i) => L(i)), { videoId: 'video00002', cut: 2 });
  const got = Object.keys(store['dub:video00002'].t).length;
  assert.ok(got >= 2 && got < 6, 'giữ phần đã nhận, dừng phần còn lại: ' + got);
  console.log('ok  5 huỷ giữa chừng: giữ', got, 'dòng đã nhận, dừng gọi AI');

  let n = prompts.length;
  reply = (p) => ({ chunks: [rows(idsIn(p))] });
  store.settings.translateInstructions = 'xưng tôi'; makeCtx();
  await ask([L(1)]); assert.equal(prompts.length, ++n); assert.ok(prompts.at(-1).includes('xưng tôi'));
  await wait(20); store.secrets.llm.model = 'm2'; makeCtx();
  await ask([L(1)]); assert.equal(prompts.length, ++n);
  await wait(20); makeCtx(); await ask([L(1)]); assert.equal(prompts.length, n);
  console.log('ok  6 đổi hướng dẫn hoặc model thì dịch lại');

  reply = () => ({ status: 401 });
  r = await ask([L(500)]); assert.equal(r.result.ok, false); assert.equal(r.result.code, 'auth');
  console.log('ok  7 sai key: trả mã auth');

  reply = (p) => ({ chunks: [rows(idsIn(p))] });
  for (let i = 0; i < 12; i++) { await ask([L(1)], { videoId: `many0000${String(i).padStart(2, '0')}` }); }
  await wait(40);
  const kept = Object.keys(store).filter((k) => k.startsWith('dub:'));
  assert.equal(kept.length, 10); assert.equal(store.dubIndex.length, 10); assert.equal(store.dubIndex[0], 'many000011');
  console.log('ok  8 chỉ giữ 10 video gần nhất');

  failSet = 1; r = await ask([L(1)], { videoId: 'fullfull01' }); await wait(40);
  assert.equal(r.result.ok, true); assert.ok(store['dub:fullfull01']); assert.equal(Object.keys(store).filter((k) => k.startsWith('dub:')).length, 2);
  failSet = 9; r = await ask([L(2)], { videoId: 'fullfull01' }); assert.equal(r.result.ok, true); failSet = 0;
  console.log('ok  9 bộ nhớ đầy: dọn bản cũ, vẫn đọc bình thường');

  n = prompts.length;
  r = await ask([{ id: 'x', en: 'a' }, { id: 1.5, en: 'b' }, { id: 7, en: '' }, null]); assert.equal(r.result.ok, true); assert.equal(r.result.t.length, 0); assert.equal(prompts.length, n);
  console.log('ok 10 dữ liệu hỏng: bỏ qua, không gọi AI');

  const wav = Buffer.alloc(2000).toString('base64');
  const heard = { results: { channels: [{ detected_language: 'en', language_confidence: 0.9, alternatives: [{ words: [{ word: 'hello', punctuated_word: 'Hello,', start: 0.08, end: 0.3 }, { word: 'fifteen percent', punctuated_word: '15 percent.', start: 0.5, end: 0.9 }, { word: 'x', start: 'hỏng' }] }] }] } };
  r = await msg({ type: 'dubListen', wav, detect: true }); assert.equal(r.code, 'no-key'); assert.equal(dgCalls.length, 0);
  store.secrets.deepgramKey = 'dk'; store.secrets.deepgramModel = 'nova-3';
  dg = () => ({ json: heard }); r = await msg({ type: 'dubListen', wav, detect: true });
  assert.deepEqual(JSON.parse(JSON.stringify(r)), { ok: true, words: [{ t: 'Hello,', s: 80 }, { t: '15', s: 500 }, { t: 'percent.', s: 500 }], lang: 'en', sure: 0.9 });
  assert.ok(/model=nova-3&smart_format=true&detect_language=true$/.test(dgCalls[0].url)); assert.deepEqual([dgCalls[0].auth, dgCalls[0].type, dgCalls[0].bytes], ['Token dk', 'audio/wav', 2000]);
  await msg({ type: 'dubListen', wav }); assert.ok(/&language=en$/.test(dgCalls[1].url));
  dg = (u) => (/nova-9/.test(u) ? { status: 400 } : { json: heard }); store.secrets.deepgramModel = 'nova-9'; r = await msg({ type: 'dubListen', wav }); assert.ok(r.ok && /nova-2/.test(dgCalls.at(-1).url));
  for (const [status, code] of [[401, 'auth'], [402, 'credit'], [429, 'rate'], [500, 'http']]) { dg = () => ({ status }); r = await msg({ type: 'dubListen', wav }); assert.equal(r.code, code); assert.ok(r.error); }
  dg = () => ({ json: {} }); r = await msg({ type: 'dubListen', wav }); assert.deepEqual([...r.words], []);
  console.log('ok 11 Deepgram: tham số, đổi lời ra mốc ms, model lạ thì lùi về nova-2, mã lỗi');

  const reg = [[0, 30000, [[0, 5.5, 'Hi there.']]]];
  await msg({ type: 'dubHeardSave', videoId: 'heardvid01', regions: reg }); await wait(20);
  assert.deepEqual(JSON.parse(JSON.stringify((await msg({ type: 'dubHeard', videoId: 'heardvid01' })).regions)), reg); assert.equal(store.dubIndex[0], 'heardvid01');
  assert.deepEqual([...(await msg({ type: 'dubHeard', videoId: '../x' })).regions], []);
  reply = (p) => ({ chunks: [rows(idsIn(p))] }); await ask([L(1)], { videoId: 'heardvid01' }); await wait(20); assert.ok(store['dub:heardvid01'] && store['dubw:heardvid01']); assert.equal(store.dubIndex.filter((x) => x === 'heardvid01').length, 1);
  for (let i = 0; i < 10; i++) await ask([L(1)], { videoId: `later0000${i}` }); await wait(40);
  assert.ok(!store['dub:heardvid01'] && !store['dubw:heardvid01'], 'video cũ: xoá cả lời đã nghe lẫn bản dịch');
  console.log('ok 12 lời đã nghe: lưu, đọc lại, dọn cùng bản dịch');
  // 13: JSON hỏng — đây là lỗi người dùng gặp ngày 24/12
  n = prompts.length; bodies.length = 0;
  reply = () => ({ chunks: ['{"t":[{"id":1,"vi":"câu 1"},{"id":2,"vi":"Google nói "ba phần tư" code mới"},{"id":3,"vi":"câu 3"}]}'] });
  r = await ask([L(1), L(2), L(3)], { videoId: 'badjson001' });
  assert.equal(r.result.ok, true, 'ngoặc kép không thoát: vẫn dùng được'); assert.deepEqual(viOf(r), { 1: 'câu 1', 2: 'Google nói "ba phần tư" code mới', 3: 'câu 3' }); assert.equal(prompts.length, n + 1);
  n = prompts.length;
  reply = (p) => (prompts.length === n + 1 ? { chunks: ['{"t":[{"id":1,"vi":"câu 1"},{"id":2,"vi":"đứt giữa ch'] } : { chunks: [rows(idsIn(p))] });
  r = await ask([L(1), L(2), L(3)], { videoId: 'badjson002' });
  assert.equal(r.result.ok, true); assert.deepEqual(viOf(r), { 1: 'câu 1', 2: 'câu 2', 3: 'câu 3' }); assert.equal(prompts.length, n + 2); assert.deepEqual(idsIn(prompts.at(-1)), [2, 3], 'chỉ xin lại phần thiếu');
  assert.ok(bodies.at(-2).response_format && !bodies.at(-1).response_format, 'lần hai bỏ chế độ JSON');
  assert.deepEqual(r.parts.map((x) => x.id), [1, 2, 3], 'không trả lặp');
  n = prompts.length; reply = () => ({ chunks: [''] });
  r = await ask([L(1), L(2)], { videoId: 'badjson003' }); assert.equal(r.result.ok, false); assert.equal(r.result.code, 'parse'); assert.equal(prompts.length, n + 2);
  console.log('ok 13 JSON hỏng / đứt / rỗng: vớt dòng đọc được, xin lại phần thiếu, rỗng hẳn thì báo lỗi parse');

  // 14: AI riêng cho thuyết minh
  reply = (p) => ({ chunks: [/"ok": true/.test(p) ? '{"ok":true}' : rows(idsIn(p))] });
  let c = await msg({ type: 'getAiConfig' }); assert.equal(c.dub.ready, false); assert.equal(c.llm.ready, true);
  let k = await msg({ type: 'getCaps' }); assert.deepEqual([k.dubLlm, k.dubOwn], [true, false], 'chưa đặt riêng thì dùng AI chính');
  urls.length = 0; await ask([L(1)], { videoId: 'ownai00001' }); assert.ok(urls.at(-1).startsWith('https://x.example/'));
  r = await msg({ type: 'saveLlm', slot: 'dub', preset: 'custom', format: 'openai', baseUrl: 'https://dub.example/v1', key: 'dubkey', model: "dm" }); assert.equal(r.ok, true, JSON.stringify(r)); assert.ok(r.ms >= 0);
  assert.equal(store.secrets.llm.baseUrl, 'https://x.example/v1', 'không đụng AI chính'); assert.equal(store.secrets.dubLlm.apiKey, 'dubkey');
  k = await msg({ type: 'getCaps' }); assert.deepEqual([k.dubLlm, k.dubOwn, k.dubLlmName], [true, true, 'dub.example']);
  await ask([L(1)], { videoId: 'ownai00001' }); assert.ok(urls.at(-1).startsWith('https://dub.example/')); assert.equal(auths.at(-1), 'Bearer dubkey'); assert.equal(bodies.at(-1).model, 'dm');
  c = await msg({ type: 'getAiConfig' }); assert.equal(c.dub.ready, true); assert.ok(!JSON.stringify(c).includes('dubkey'), 'không lộ key');
  r = await msg({ type: 'saveLlm', slot: 'dub', preset: 'custom', format: 'openai', baseUrl: 'https://x.example/v1', key: '', model: 'm9' }); assert.equal(r.ok, true); assert.equal(store.secrets.dubLlm.apiKey, 'k', 'cùng nhà cung cấp: để trống key thì lấy key AI chính');
  const main = JSON.stringify(store.secrets.llm); r = await msg({ type: 'clearLlm', slot: 'dub' }); assert.equal(JSON.stringify(store.secrets.llm), main);
  k = await msg({ type: 'getCaps' }); assert.deepEqual([k.llm, k.dubLlm, k.dubOwn], [true, true, false]);
  await msg({ type: 'saveLlm', slot: 'dub', preset: 'custom', format: 'openai', baseUrl: 'https://dub.example/v1', key: 'dubkey', model: 'dm' }); await msg({ type: 'clearLlm' });
  k = await msg({ type: 'getCaps' }); assert.deepEqual([k.llm, k.dubLlm], [false, true], 'chỉ có AI thuyết minh vẫn thuyết minh được');
  console.log('ok 14 AI riêng cho thuyết minh: lưu, dùng, xoá độc lập với AI chính');

  // 15: giọng đọc từ máy chủ TTS của người dùng (/audio/speech, vd 9router)
  const WAV = Buffer.alloc(4000, 7), wavRes = () => new Response(WAV, { headers: { 'content-type': 'audio/wav' } });
  const jerr = (status, message, h = {}) => new Response(JSON.stringify({ error: { message } }), { status, headers: { 'content-type': 'application/json', ...h } });
  r = await msg({ type: 'dubTts', text: 'Xin chào' }); assert.deepEqual([r.ok, r.code], [false, 'config'], 'chưa cấu hình thì không gọi đi đâu'); assert.equal(ttsCalls.length, 0);
  await msg({ type: 'saveLlm', slot: 'dub', preset: 'custom', format: 'openai', baseUrl: 'https://r9.example/v1', key: 'routerkey', model: 'dm' });
  const G = { baseUrl: 'https://r9.example/v1/audio/speech?response_format=json', key: '', model: 'gemini/gemini-3.1-flash-tts-preview', voice: 'Sadachbia' };
  tts = () => jerr(401, 'Invalid API key'); r = await msg({ type: 'saveTts', ...G }); assert.deepEqual([r.ok, r.code], [false, 'auth']); assert.ok(!store.secrets.tts, 'gọi thử hỏng thì không lưu');
  tts = wavRes; r = await msg({ type: 'saveTts', ...G }); assert.equal(r.ok, true, JSON.stringify(r)); assert.ok(r.b64 && r.type === 'audio/wav' && r.ms >= 0);
  let call = ttsCalls.at(-1); assert.equal(call.url, 'https://r9.example/v1/audio/speech', 'dán nguyên endpoint cũng hiểu'); assert.equal(call.auth, 'Bearer routerkey', 'cùng địa chỉ với AI thuyết minh: dùng lại key');
  assert.equal(call.body.model, 'gemini/gemini-3.1-flash-tts-preview/Sadachbia'); assert.equal(call.body.language, 'Vietnamese'); assert.equal('voice' in call.body, false);
  k = await msg({ type: 'getCaps' }); assert.deepEqual([k.tts, k.ttsName], [true, 'Sadachbia']); const rev = k.ttsRev; assert.ok(rev); assert.ok(!JSON.stringify(k).includes('routerkey'));
  c = await msg({ type: 'getAiConfig' }); assert.equal(c.tts.ready, true); assert.equal(c.tts.baseUrl, 'https://r9.example/v1'); assert.ok(!JSON.stringify(c).includes('routerkey'));
  r = await msg({ type: 'dubTts', text: 'Nhớ nhé: làm 10:30 thôi.' }); assert.equal(r.ok, true); assert.equal(Buffer.from(r.b64, 'base64').length, 4000); assert.equal(ttsCalls.at(-1).body.input, 'Nhớ nhé, làm 10:30 thôi.', '9router bỏ lời dặn ngôn ngữ khi gặp dấu hai chấm + khoảng trắng');
  let nn = ttsCalls.length; r = await msg({ type: 'dubTts', text: 'Nhớ nhé: làm 10:30 thôi.' }); assert.equal(r.ok, true); assert.equal(r.type, 'audio/wav'); assert.equal(ttsCalls.length, nn, 'đã tạo rồi thì lấy bản lưu');
  await msg({ type: 'dubTts', text: 'Nhớ nhé: làm 10:30 thôi.', fresh: true }); assert.equal(ttsCalls.length, nn + 1, 'fresh: bản lưu hỏng thì tạo lại');
  tts = () => new Response(JSON.stringify({ format: 'mp3', audio: WAV.toString('base64') }), { headers: { 'content-type': 'application/json' } }); r = await msg({ type: 'dubTts', text: 'kiểu json' }); assert.deepEqual([r.ok, r.type, Buffer.from(r.b64, 'base64').length], [true, 'audio/mp3', 4000]);
  tts = () => jerr(502, 'You exceeded your current quota, please check your plan'); r = await msg({ type: 'dubTts', text: 'hết lượt 1' }); assert.deepEqual([r.ok, r.code], [false, 'quota'], '9router gói lỗi hết lượt của Gemini trong mã 502');
  tts = () => jerr(429, 'slow down', { 'retry-after': '42' }); r = await msg({ type: 'dubTts', text: 'hết lượt 2' }); assert.deepEqual([r.code, r.wait], ['quota', 42]);
  tts = () => new Response('<html>đăng nhập</html>', { headers: { 'content-type': 'text/html' } }); r = await msg({ type: 'dubTts', text: 'trang web' }); assert.equal(r.ok, false); assert.equal(ttsCache.size, 2, 'chỉ lưu âm thanh thật');
  tts = () => new Response(JSON.stringify({ data: [{ id: 'gemini/gemini-3.1-flash-tts-preview' }, { id: 'edge-tts/vi-VN-HoaiMyNeural' }] }), { headers: { 'content-type': 'application/json' } }); r = await msg({ type: 'listTtsModels', baseUrl: G.baseUrl, key: '' }); assert.deepEqual(r.models.map((m) => m.id), ['gemini/gemini-3.1-flash-tts-preview', 'edge-tts/vi-VN-HoaiMyNeural']);
  tts = wavRes; r = await msg({ type: 'saveTts', baseUrl: 'https://api.openai.com/v1', key: 'ok', model: 'tts-1', voice: 'nova' }); assert.equal(r.ok, true); call = ttsCalls.at(-1); assert.deepEqual([call.body.model, call.body.voice, 'language' in call.body], ['tts-1', 'nova', false], 'máy chủ chuẩn OpenAI: giọng là tham số riêng');
  k = await msg({ type: 'getCaps' }); assert.notEqual(k.ttsRev, rev, 'đổi cấu hình thì trang YouTube biết để bỏ giọng cũ');
  await msg({ type: 'clearTts' }); k = await msg({ type: 'getCaps' }); assert.equal(k.tts, false); assert.equal(store.secrets.dubLlm.apiKey, 'routerkey');
  console.log('ok 15 giọng từ máy chủ TTS: 9router và chuẩn OpenAI, dùng lại key, lưu âm thanh, báo hết lượt');

  // 16: máy chủ nghe của người dùng (/audio/transcriptions, vd Parakeet)
  const J = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
  const ask4 = { text: 'Ask not what your country, please.', words: ['As', 'k', 'not', 'what', 'your', 'coun', 'try', ',', 'please', '.'].map((word, i) => ({ word, start: i / 10, end: i / 10 + 0.1 })) };
  store.settings = { ...store.settings, dubEar: 'server' }; makeCtx();
  const nDg = dgCalls.length;
  r = await msg({ type: 'dubListen', wav }); assert.deepEqual([r.ok, r.code], [false, 'config'], 'chưa cấu hình: báo lỗi'); assert.deepEqual([sttCalls.length, dgCalls.length], [0, nDg], 'có key Deepgram cũng không tự chuyển sang');
  const P = { baseUrl: 'https://stt.example/v1/audio/transcriptions/', key: 'sttkey', model: 'parakeet-tdt-0.6b-v3', wav };
  stt = () => J({ detail: 'Invalid API key.' }, 401); r = await msg({ type: 'saveStt', ...P }); assert.deepEqual([r.ok, r.code], [false, 'auth']); assert.ok(!store.secrets.stt, 'thử hỏng thì không lưu');
  stt = () => J({ detail: "Unknown model 'x'" }, 400); r = await msg({ type: 'saveStt', ...P }); assert.match(r.error, /Unknown model/, 'hiện lý do máy chủ nói');
  stt = () => J({ text: '' }); r = await msg({ type: 'saveStt', ...P }); assert.match(r.error, /không nghe ra câu mẫu/);
  stt = () => J({ text: 'Ask not what your country' }); r = await msg({ type: 'saveStt', ...P }); assert.match(r.error, /mốc thời gian/);
  stt = () => new Response('<html>'); r = await msg({ type: 'saveStt', ...P }); assert.match(r.error, /Base URL/);
  r = await msg({ type: 'saveStt', ...P, baseUrl: 'stt.example' }); assert.equal(r.code, 'config'); r = await msg({ type: 'saveStt', ...P, model: '' }); assert.equal(r.code, 'need-model'); assert.ok(!store.secrets.stt);
  stt = () => J(ask4); r = await msg({ type: 'saveStt', ...P }); assert.deepEqual([r.ok, r.exact, r.text, r.name], [true, true, ask4.text, 'stt.example'], JSON.stringify(r));
  assert.deepEqual(sttCalls.at(-1), { url: 'https://stt.example/v1/audio/transcriptions', auth: 'Bearer sttkey', model: P.model, language: 'en', format: 'verbose_json', marks: ['word', 'segment'], bytes: 2000, type: 'audio/wav' });
  k = await msg({ type: 'getCaps' }); assert.equal(k.stt, true); c = await msg({ type: 'getAiConfig' }); assert.deepEqual([c.stt.ready, c.stt.baseUrl, c.stt.hasKey], [true, 'https://stt.example/v1', true]); assert.ok(!JSON.stringify([k, c]).includes('sttkey'), 'không lộ key');
  await msg({ type: 'saveStt', ...P, key: '' }); assert.equal(store.secrets.stt.apiKey, 'sttkey', 'để trống thì giữ key cũ');
  r = await msg({ type: 'dubListen', wav, detect: true }); assert.deepEqual(JSON.parse(JSON.stringify(r)), { ok: true, words: [['Ask', 0], ['not', 200], ['what', 300], ['your', 400], ['country,', 500], ['please.', 800]].map(([t, s]) => ({ t, s })), lang: 'en', sure: 1 });
  stt = () => { throw new TypeError('Failed to fetch'); }; r = await msg({ type: 'dubListen', wav }); assert.deepEqual([r.ok, r.code], [false, 'network']); assert.equal(dgCalls.length, nDg, 'máy chủ hỏng: không âm thầm dùng Deepgram');
  store['dubw:oldvideo01'] = reg; assert.deepEqual([...(await msg({ type: 'dubHeard', videoId: 'oldvideo01' })).regions], [], 'lời Deepgram nghe không lẫn sang máy chủ');
  r = await msg({ type: 'dubHeard', videoId: 'sttvideo01' }); assert.equal(r.by, 'server:' + P.model); await msg({ type: 'dubHeardSave', videoId: 'sttvideo01', by: r.by, regions: reg }); await wait(20);
  assert.equal((await msg({ type: 'dubHeard', videoId: 'sttvideo01' })).regions.length, 1);
  store.settings = { ...store.settings, dubEar: 'deepgram' }; assert.equal((await msg({ type: 'dubHeard', videoId: 'sttvideo01' })).regions.length, 0); assert.equal((await msg({ type: 'dubHeard', videoId: 'oldvideo01' })).regions.length, 1, 'bản lưu cũ vẫn dùng được với Deepgram');
  await msg({ type: 'clearStt' }); k = await msg({ type: 'getCaps' }); assert.deepEqual([k.stt, k.deepgram], [false, true]);
  console.log('ok 16 máy chủ nghe riêng: lưu sau khi nghe thử, ghép mảnh từ, không tự chuyển sang Deepgram, lời lưu tách theo bên nghe');

  // 17: Shorts lưu riêng, chỉ 3 clip gần nhất
  reply = (p) => ({ chunks: [rows(idsIn(p))] }); store.secrets.llm = { preset: 'custom', format: 'openai', baseUrl: 'https://x.example/v1', apiKey: 'k', model: 'm1' };
  for (const x of Object.keys(store)) if (/^dubw?:|^dub(Index|Shorts)$/.test(x)) delete store[x];
  makeCtx();
  const has = () => Object.keys(store).filter((x) => /^dubw?:/.test(x)).sort(), S = (i) => ask([L(1)], { videoId: `shortclip${i}`, short: true });
  for (const i of [1, 2]) await ask([L(1)], { videoId: `longvideo${i}` });
  await msg({ type: 'dubHeardSave', videoId: 'longvideo1', by: 'deepgram', regions: reg });
  for (const i of [1, 2, 3]) await S(i);
  await msg({ type: 'dubHeardSave', videoId: 'shortclip1', short: true, by: 'deepgram', regions: reg }); await wait(20); // xem lại clip 1: thành mới nhất
  assert.deepEqual(store.dubShorts, ['shortclip1', 'shortclip3', 'shortclip2']);
  await S(4); await wait(20);
  const kept3 = ['dub:shortclip1', 'dub:shortclip3', 'dub:shortclip4', 'dubw:shortclip1'];
  assert.deepEqual(has(), [...['dub:longvideo1', 'dub:longvideo2'], ...kept3.slice(0, 3), 'dubw:longvideo1', 'dubw:shortclip1'], 'clip thứ 4 đẩy clip cũ nhất ra');
  for (const i of [5, 6, 7, 8]) await S(i); await wait(20);
  assert.deepEqual(has(), ['dub:longvideo1', 'dub:longvideo2', 'dub:shortclip6', 'dub:shortclip7', 'dub:shortclip8', 'dubw:longvideo1'], 'cuốn chiếu; lời đã nghe của clip cũ cũng xoá; video dài còn nguyên');
  n = prompts.length; await S(8); assert.equal(prompts.length, n, 'clip còn giữ thì không gọi AI lại');
  await ask([L(2)], { videoId: 'shortclip8' }); await wait(20); assert.deepEqual([store.dubIndex[0], store.dubShorts.includes('shortclip8')], ['shortclip8', false], 'mở cùng clip ở trang xem: chỉ nằm một danh sách');
  failSet = 1; await S(9); await wait(20); assert.deepEqual(store.dubShorts, ['shortclip9']); assert.equal(store.dubIndex.length, 3, 'hết chỗ khi lưu Shorts: không xoá video dài');
  failSet = 1; await ask([L(1)], { videoId: 'longvideo3' }); await wait(20); assert.deepEqual([store.dubShorts, store.dubIndex.length], [[], 2], 'hết chỗ khi lưu video dài: bỏ Shorts trước'); assert.ok(store['dub:longvideo3']);
  console.log('ok 17 Shorts: giữ 3 clip cuốn chiếu, tách khỏi 10 video dài');
  console.log('DUB SMOKE PASSED');
  process.exit(0);
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
