/* Lõi và giao diện chạy được ngoài extension: ghép helpers/web-app.mjs vào một trang web thường (jsdom) rồi dùng thử */
import assert from 'node:assert';
import test from 'node:test';
import { build } from 'esbuild';
import { JSDOM, VirtualConsole } from 'jsdom';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

test('trang web thường: lưu từ, bị khóa, trả lời sai rồi đúng, dữ liệu nằm trong localStorage', async () => {
  const { outputFiles: [{ text: code }] } = await build({
    entryPoints: ['tests/helpers/web-app.mjs'], absWorkingDir: new URL('..', import.meta.url).pathname,
    bundle: true, write: false, format: 'iife', globalName: 'VocabLock', loader: { '.css': 'text' }, logLevel: 'silent'
  });
  assert.ok(!/\bchrome\.\w/.test(code), 'gói cho web không được dính chrome.*');

  const errors = [], virtualConsole = new VirtualConsole().on('jsdomError', (e) => errors.push(e.message));
  const { window } = new JSDOM('<!doctype html><h1>Trang của tôi</h1>', { url: 'https://example.com/', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole });
  Object.assign(window, { structuredClone, fetch: async () => new Response('[]', { status: 404 }) });
  window.eval(code + ';window.VocabLock = VocabLock');
  const { client, host, saveBox, stop } = await window.VocabLock.startWebApp();
  const screen = () => (host.el && host.el.isConnected ? host.root.textContent.replace(/\s+/g, ' ') : '');
  const button = (label) => [...host.root.querySelectorAll('button')].find((b) => b.textContent.trim() === label);
  const field = () => host.root.querySelector('input, textarea');

  await saveBox.open('canopy');
  const [en, vi] = host.root.querySelectorAll('input, textarea');
  assert.strictEqual(en.value, 'canopy');
  vi.value = 'tán cây';
  button('Lưu').click();
  await sleep(50);
  assert.strictEqual((await client.getState()).words.length, 1);

  await client.send({ type: 'quizNow', mode: 'meaning' });
  await sleep(50);
  assert.match(screen(), /Đang khóa.*canopy/);
  field().value = 'sai rồi';
  button('Trả lời').click();
  await sleep(50);
  assert.match(screen(), /Đã sai 1 lần/);
  field().value = 'tan cay';
  button('Trả lời').click();
  await sleep(100);
  assert.match(screen(), /Chính xác!/);

  const saved = JSON.parse(window.localStorage.getItem('vocab-lock')).words[0];
  assert.deepStrictEqual([saved.en, saved.correct, saved.wrong], ['canopy', 1, 1]);
  assert.deepStrictEqual(errors, []);
  stop();
  window.close();
});
