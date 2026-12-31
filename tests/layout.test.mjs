/* Bản dịch giữ bố cục của chữ bôi đen: đoạn, xuống dòng, danh sách; hộp dịch đổi cỡ được và nhớ cỡ.
   Hồi quy: comment nhiều đoạn có danh sách từng bị gộp thành một đoạn văn. */
import assert from 'node:assert';
import test from 'node:test';
import { build } from 'esbuild';
import { JSDOM } from 'jsdom';
import { parseJsonLoose } from '../src/core/ai/response.js';
import { createSecretsStore } from '../src/core/ai/secrets-store.js';
import { createApp } from '../src/core/app.js';
import { createLocalClient } from '../src/core/client.js';
import { cleanLayout } from '../src/core/util/text.js';
import { memoryStorage } from '../src/platform/memory/storage.js';

const EN = 'I see no issues but:\n\n1. A message still goes out.\n  - A nested point\n2. An Alert is sent.\n\nThe end.';
const VI = 'Không có vấn đề gì nhưng:\n\n1. Tin nhắn vẫn được gửi.\n  - Một ý con\n2. Một cảnh báo được gửi.\n\nHết.';
const reply = (body) => ({ ok: true, status: 200, headers: new Headers({ 'content-type': 'application/json' }), text: async () => JSON.stringify(body), json: async () => body });

/** ai: chữ model trả về; không có thì chưa cấu hình AI. machine: bản dịch máy cho từng câu gửi đi */
async function start({ ai, machine = VI, msKey = '', quickSource = 'ai' } = {}) {
  const sent = [];
  const llm = ai === undefined ? null : { preset: 'custom', format: 'openai', baseUrl: 'https://ai.example/v1', apiKey: 'k', model: 'm' };
  const storage = memoryStorage({ words: [], settings: { quickSource }, secrets: { llm, msKey } });
  await createSecretsStore(storage).refreshCaps();
  const app = createApp({
    storage, session: memoryStorage(), player: {}, voice: {}, recorder: {},
    async fetch(url, o = {}) {
      if (/googleapis/.test(url)) { sent.push(new URL(url).searchParams.get('q')); return reply([[[machine]]]); }
      if (/microsofttranslator/.test(url)) { sent.push(JSON.parse(o.body)[0].Text); return reply([{ translations: [{ text: machine }] }]); }
      sent.push(JSON.parse(o.body).messages.at(-1).content);
      return reply({ choices: [{ message: { content: ai } }] });
    }
  });
  return { app, storage, sent, client: createLocalClient(app, storage) };
}
const quick = (client, text = EN) => client.send({ type: 'aiQuickMeaning', text, context: '' });

test('cleanLayout: giữ dòng và thụt lề, gộp khoảng trắng thừa', () => {
  assert.strictEqual(cleanLayout(' a  b \r\n\n\n\n1.\u00a0c\n    - d \n e\n\n', 100), 'a b\n\n1. c\n    - d\ne');
  assert.strictEqual(cleanLayout('a\n\tb', 100), 'a\n  b');
  assert.strictEqual(cleanLayout(null, 5), '');
});

test('dịch nhanh bằng AI giữ bố cục', async () => {
  const { client, sent } = await start({ ai: JSON.stringify({ vi: VI }) });
  assert.strictEqual((await quick(client)).vi, VI);
  assert.ok(sent[0].includes(JSON.stringify(EN)), 'AI phải thấy từng dòng');
  assert.match(sent[0], /line break/);
});

test('câu một dòng: lời dặn và kết quả như cũ', async () => {
  const { client, sent } = await start({ ai: '{"vi":"một\\nhai"}' });
  assert.strictEqual((await quick(client, 'This is only a single line.')).vi, 'một hai');
  assert.doesNotMatch(sent[0], /line break/);
});

test('hai dòng ngắn không bị coi là một từ', async () => {
  const { client, sent } = await start({ ai: '{"vi":"Có\\nKhông"}' });
  assert.strictEqual((await quick(client, 'Yes\nNo')).vi, 'Có\nKhông');
  assert.doesNotMatch(sent[0], /reading/);
  const { client: c2 } = await start({ ai: '{"translation":"Có\\nKhông"}' });
  const r = await c2.send({ type: 'aiTranslate', text: 'Yes\nNo', context: '' });
  assert.deepStrictEqual([r.mode, r.translation], ['sentence', 'Có\nKhông']);
});

test('dịch đầy đủ giữ bố cục', async () => {
  const { client, sent } = await start({ ai: JSON.stringify({ translation: VI, words: [], detail: '' }) });
  assert.strictEqual((await client.send({ type: 'aiTranslate', text: EN, context: '' })).translation, VI);
  assert.ok(sent[0].includes(JSON.stringify(EN)));
  assert.match(sent[0], /line break/);
});

test('model trả xuống dòng thô, "\\n" thành chữ, hoặc mảng dòng', async () => {
  for (const ai of [`{"vi": "${VI}"}`, JSON.stringify({ vi: VI.replace(/\n/g, '\\n') }), JSON.stringify({ vi: VI.split('\n') })]) {
    const { client } = await start({ ai });
    assert.strictEqual((await quick(client)).vi, VI, ai);
  }
  assert.deepStrictEqual(parseJsonLoose('Đây:\n{\n "a": "x \\"y\\"\n\tz",\n "b": 1\n}'), { a: 'x "y"\n\tz', b: 1 });
});

test('Google và Microsoft giữ bố cục', async () => {
  for (const msKey of ['', 'key']) {
    const { client, sent } = await start({ msKey, quickSource: 'mt' });
    const r = await quick(client);
    assert.deepStrictEqual([r.source, r.vi], [msKey ? 'microsoft' : 'google', VI]);
    assert.deepStrictEqual(sent, [EN]);
  }
});

/* Giao diện */
const { outputFiles: [{ text: code }] } = await build({
  stdin: {
    contents: `
      export { createBubble } from './src/features/translate/bubble.js';
      export { withListMarkers, sourceOf } from './src/features/translate/selection.js';
      export { createSession } from './src/ui/session.js';
      export { createShadowHost } from './src/ui/shadow-host.js';
      export { createStage } from './src/ui/stage.js';`,
    resolveDir: new URL('..', import.meta.url).pathname
  },
  bundle: true, write: false, format: 'iife', globalName: 'UI'
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function page(html) {
  const { window } = new JSDOM(`<!doctype html>${html}`, { runScripts: 'outside-only', pretendToBeVisual: true });
  // jsdom không có innerText: khối nào một dòng
  Object.defineProperty(window.HTMLElement.prototype, 'innerText', {
    get() { return [...this.childNodes].map((n) => (n.nodeType === 3 ? n.data : /^(P|UL|OL|LI)$/.test(n.tagName) ? `\n${n.innerText}\n` : n.innerText)).join('').trim(); }
  });
  window.eval(code + ';window.UI = UI');
  return window;
}
function markers(html, text, pick = (d, r) => r.selectNodeContents(d.body)) {
  const window = page(html), range = window.document.createRange();
  pick(window.document, range);
  return window.UI.withListMarkers(text, range);
}

test('thêm lại số thứ tự, gạch đầu dòng mà trình duyệt bỏ khi đọc vùng chọn', () => {
  assert.strictEqual(markers('<p>Two:</p><ol><li>one</li><li><p>two</p><ul><li>in</li></ul></li></ol><ol start=5><li>five</li><li value=9>nine</li></ol><p>end</p>',
    'Two:\n\none\ntwo\n\nin\nfive\nnine\nend'), 'Two:\n\n1. one\n2. two\n\n  - in\n5. five\n9. nine\nend');
  assert.strictEqual(markers('<ol reversed><li>a</li><li>b</li></ol>', 'a\nb'), '2. a\n1. b');
  assert.strictEqual(markers('<ul><li style="list-style-type:none">Home</li><li style="list-style-type:none">About</li></ul>', 'Home\nAbout'), 'Home\nAbout', 'menu không có dấu đầu dòng');
});

test('một dòng nằm trong danh sách thì để nguyên', () => {
  assert.strictEqual(markers('<ul><li>canopy</li><li>b</li></ul>', 'canopy\n', (d, r) => { r.setStart(d.querySelector('li'), 0); r.setEnd(d.querySelectorAll('li')[1], 0); }), 'canopy\n');
});

test('bôi đen từ giữa mục đầu tới giữa mục cuối', () => {
  assert.strictEqual(markers('<ol><li>first item here</li><li>second item here</li></ol>', 'item here\nsecond', (d, r) => {
    const [a, b] = d.querySelectorAll('li');
    r.setStart(a.firstChild, 6); r.setEnd(b.firstChild, 6);
  }), '1. item here\n2. second');
});

test('menu chuột phải gửi chữ đã gộp dòng: đọc lại vùng chọn; chữ khác thì dùng chữ được gửi', () => {
  const window = page('<p>one two</p><p>three</p>');
  window.getSelection().selectAllChildren(window.document.body);
  assert.strictEqual(window.UI.sourceOf('one two three'), '');
  assert.strictEqual(window.UI.sourceOf('chữ trong iframe'), 'chữ trong iframe');
  assert.strictEqual(window.UI.sourceOf(null), '');
});

async function openBubble(opts, vi = VI, text = EN) {
  const window = page('<p>x</p>'), { UI } = window;
  const { client, storage } = await start({ ai: JSON.stringify({ vi, translation: vi }) });
  if (opts.size) await storage.set({ bubbleSize: opts.size });
  const session = UI.createSession(client), stage = UI.createStage(), host = UI.createShadowHost({ css: '' });
  const bubble = UI.createBubble({ client, send: client.send, session, stage, host, speak() {} }, { save() {} });
  await bubble.open(text, { context: '', quick: true, ...opts });
  return { window, storage, bubble, card: host.root.querySelector('.tpop') };
}

test('hộp dịch hiện từng đoạn, từng mục', async () => {
  for (const quickMode of [true, false]) {
    const { card } = await openBubble({ quick: quickMode });
    const lines = [...card.querySelectorAll('.tbig .ln')];
    assert.deepStrictEqual(lines.map((l) => l.textContent), ['Không có vấn đề gì nhưng:', '1.Tin nhắn vẫn được gửi.', '•Một ý con', '2.Một cảnh báo được gửi.', 'Hết.']);
    assert.deepStrictEqual(lines.map((l) => l.classList.contains('gap')), [false, true, false, false, true]);
  }
  const { card } = await openBubble({}, 'tán cây', 'canopy');
  assert.strictEqual(card.querySelector('.tbig').innerHTML, 'tán cây');
});

test('kéo cạnh trái: đổi cỡ, giữ mép phải, nhớ cho lần sau', async () => {
  const { window, card, storage } = await openBubble({});
  card.getBoundingClientRect = () => ({ left: 500, top: 100, right: 900, bottom: 400, width: 400, height: 300 });
  const grip = card.querySelector('.rz.sw');
  grip.setPointerCapture = () => {};
  const fire = (type, x, y) => grip.dispatchEvent(Object.assign(new window.Event(type, { bubbles: true, cancelable: true }), { button: 0, pointerId: 1, clientX: x, clientY: y }));
  fire('pointerdown', 500, 400);
  fire('pointermove', 400, 450);
  fire('pointerup', 400, 450);
  assert.deepStrictEqual([card.style.left, card.style.getPropertyValue('--w'), card.style.height], ['400px', '500px', '350px']);
  await sleep(20);
  assert.deepStrictEqual((await storage.get('bubbleSize')).bubbleSize, { long: { w: 500, h: 350 } });

  const next = await openBubble({ size: { long: { w: 500, h: 350 } } });
  assert.deepStrictEqual([next.card.style.getPropertyValue('--w'), next.card.style.getPropertyValue('--h')], ['500px', '350px']);
  const word = await openBubble({ size: { long: { w: 500, h: 350 } } }, 'tán cây', 'canopy');
  assert.strictEqual(word.card.style.getPropertyValue('--w'), '', 'từ ngắn có cỡ riêng');
});
