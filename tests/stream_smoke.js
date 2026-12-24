/* Smoke test streaming backend (Task v2.9.2 T1) cho Vocab Lock.
 * Nạp background.js vào vm với chrome + fetch giả, kiểm:
 *  (a) llmCall với onText đọc SSE, trả đủ text và gọi onText tăng dần;
 *  (b) port 'vl-ai-stream' cho aiTranslateBatch gửi part rồi done;
 *  (c) stream bị 400 -> rơi về non-stream và ghi nhớ noStreamOff;
 *  (d) phản hồi JSON thường (proxy bỏ qua stream) vẫn đọc được khi có onText.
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
const sessionStore = {};
const sessionSets = [];

// ---- fetch giả: điều khiển bằng handler ----
const requests = [];
let handler = null;
const fetchMock = async (url, opts = {}) => {
  let body = null;
  try { body = opts.body ? JSON.parse(opts.body) : null; } catch (e) { body = opts.body; }
  requests.push({ url: String(url), body, headers: opts.headers || {} });
  return handler({ url: String(url), body, headers: opts.headers || {} });
};

function jsonResponse(content, status = 200) {
  const txt = JSON.stringify({ choices: [{ message: { content } }] });
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (k) => (/content-type/i.test(k) ? 'application/json' : null) },
    text: async () => txt,
    body: null
  };
}

function sseResponse(chunks, status = 200) {
  const enc = new TextEncoder();
  const body = new ReadableStream({
    start(controller) {
      for (const piece of chunks) {
        controller.enqueue(enc.encode(`data: ${JSON.stringify({ choices: [{ delta: { content: piece } }] })}\n\n`));
      }
      controller.enqueue(enc.encode('data: [DONE]\n\n'));
      controller.close();
    }
  });
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (k) => (/content-type/i.test(k) ? 'text/event-stream' : null) },
    text: async () => '',
    body
  };
}

// ---- chrome giả ----
let onMessageCb = null;
let onConnectCb = null;
const sandbox = {
  console, setTimeout, clearTimeout, setInterval, clearInterval, AbortController, URL, TextEncoder, TextDecoder, ReadableStream,
  crypto: require('crypto').webcrypto,
  btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
  fetch: fetchMock,
  structuredClone: (v) => v,
  chrome: {
    alarms: { get: (n, cb) => cb(null), create: noop, onAlarm: addL },
    runtime: {
      onInstalled: addL, onStartup: addL,
      onMessage: { addListener: (fn) => { onMessageCb = fn; } },
      onConnect: { addListener: (fn) => { onConnectCb = fn; } },
      getURL: (p) => p, lastError: null
    },
    storage: {
      local: { get: async (k) => pick(k), set: async () => {} },
      session: {
        get: async (k) => (typeof k === 'string' ? { [k]: sessionStore[k] } : {}),
        set: async (o) => { Object.assign(sessionStore, o); sessionSets.push(o); },
        remove: async (k) => { delete sessionStore[k]; }
      }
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

const J = (v) => JSON.parse(JSON.stringify(v));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitFor(fn, ms = 2000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (fn()) return true;
    await sleep(5);
  }
  return fn();
}

function makePort() {
  const posted = [];
  const msgL = [], discL = [];
  let disconnected = false;
  const port = {
    name: 'vl-ai-stream',
    onMessage: { addListener: (fn) => msgL.push(fn) },
    onDisconnect: { addListener: (fn) => discL.push(fn) },
    postMessage: (m) => { if (!disconnected) posted.push(J(m)); },
    disconnect: () => {
      if (disconnected) return;
      disconnected = true;
      for (const fn of discL) fn();
    }
  };
  return { port, posted, emit: (m) => { for (const fn of msgL) fn(J(m)); } };
}

const cfg = (model) => ({ preset: 'custom', format: 'openai', baseUrl: 'https://x.example/v1', apiKey: 'k', model });

(async () => {
  assert.strictEqual(typeof sandbox.llmCall, 'function', 'llmCall chưa lộ ra global');
  assert.strictEqual(typeof onConnectCb, 'function', 'onConnect listener chưa đăng ký');

  // (a) llmCall streaming: trả đủ text, onText được gọi tăng dần
  {
    const full = 'Hello streaming world';
    const pieces = [full.slice(0, 6), full.slice(6, 12), full.slice(12)];
    const seen = [];
    handler = () => sseResponse(pieces);
    requests.length = 0;
    const out = await sandbox.llmCall(cfg('stream-a'), 'prompt', 5000, {
      feature: 'test', onText: (acc) => seen.push(acc)
    });
    assert.strictEqual(out, full, 'phải trả đủ text ghép từ SSE');
    assert.ok(seen.length >= 2, 'onText phải được gọi nhiều lần');
    assert.strictEqual(seen[seen.length - 1], full, 'onText cuối cùng phải là full text');
    assert.strictEqual(requests.length, 1);
    assert.strictEqual(requests[0].body.stream, true, 'phải gửi stream:true');
    console.log('(a) llmCall stream ok');
  }

  // (b) port aiTranslateBatch: part rows rồi done
  {
    const full = '{"t":[{"id":1,"vi":"Một."},{"id":2,"vi":"Hai."}]}';
    const pieces = [full.slice(0, 18), full.slice(18, 36), full.slice(36)];
    handler = () => sseResponse(pieces);
    requests.length = 0;
    const { port, posted, emit } = makePort();
    onConnectCb(port);
    emit({ type: 'aiTranslateBatch', gen: 3, title: 'T', items: [{ id: 1, en: 'One.' }, { id: 2, en: 'Two.' }] });
    assert.ok(await waitFor(() => posted.some((m) => m.kind === 'done')), 'phải có done');
    const parts = posted.filter((m) => m.kind === 'part');
    const partIds = parts.flatMap((p) => p.t.map((r) => r.id));
    assert.ok(partIds.includes(1), 'part phải có id 1');
    assert.ok(partIds.includes(2), 'part phải có id 2');
    assert.strictEqual(new Set(partIds).size, partIds.length, 'part không được lặp id');
    const done = posted[posted.length - 1];
    assert.strictEqual(done.kind, 'done');
    assert.strictEqual(done.result.ok, true);
    assert.strictEqual(done.result.gen, 3, 'done phải giữ gen');
    assert.deepStrictEqual(J(done.result.t.map((x) => x.id)).sort((a, b) => a - b), [1, 2]);
    console.log('(b) port batch part + done ok');
  }

  // (c) stream 400 -> fallback non-stream và ghi nhớ noStreamOff
  {
    sessionStore.noStreamOff = undefined;
    let streamCalls = 0, plainCalls = 0;
    handler = ({ body }) => {
      if (body && body.stream) { streamCalls++; return { ok: false, status: 400, headers: { get: () => 'application/json' }, text: async () => '{"error":"no stream"}', body: null }; }
      plainCalls++;
      return jsonResponse('{"ok":true}');
    };
    requests.length = 0;
    const out = await sandbox.llmCall(cfg('stream-c'), 'prompt', 5000, {
      feature: 'test', onText: () => {}
    });
    assert.strictEqual(out, '{"ok":true}');
    assert.strictEqual(streamCalls, 1, 'lần đầu phải thử stream');
    assert.ok(plainCalls >= 1, 'phải fallback sang non-stream');
    assert.ok(Array.isArray(sessionStore.noStreamOff) && sessionStore.noStreamOff.includes('https://x.example/v1|stream-c'), 'phải ghi nhớ noStreamOff');
    // Lần sau đi thẳng non-stream
    requests.length = 0;
    await sandbox.llmCall(cfg('stream-c'), 'prompt', 5000, { feature: 'test', onText: () => {} });
    assert.strictEqual(requests[0].body.stream, false, 'lần sau phải không stream');
    console.log('(c) stream 400 fallback + memo ok');
  }

  // (d) proxy trả JSON thường dù xin stream -> vẫn đọc được
  {
    handler = () => jsonResponse('{"ok":true}');
    requests.length = 0;
    let called = false;
    const out = await sandbox.llmCall(cfg('stream-d'), 'prompt', 5000, {
      feature: 'test', onText: () => { called = true; }
    });
    assert.strictEqual(out, '{"ok":true}');
    assert.strictEqual(requests[0].body.stream, true, 'vẫn xin stream:true');
    console.log('(d) non-SSE response with onText ok');
  }

  console.log('\nALL STREAM SMOKE TESTS PASSED');
})().catch((e) => { console.error('FAIL:', e); process.exit(1); });
