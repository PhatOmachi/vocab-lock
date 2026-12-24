/* Lõi chạy bằng Node thuần, không có chrome, document hay fetch: đúng những gì một nền tảng mới phải đưa vào */
import assert from 'node:assert';
import test from 'node:test';
import { createApp } from '../src/core/app.js';
import { createLocalClient } from '../src/core/client.js';
import { createBackup, readBackup } from '../src/core/words/backup.js';
import { memoryStorage } from '../src/platform/memory/storage.js';

const never = () => { throw new Error('không được gọi mạng'); };
const reply = (body, status = 200) => ({ ok: status < 400, status, headers: new Headers({ 'content-type': 'application/json' }), text: async () => JSON.stringify(body), json: async () => body });

function start({ fetch = async () => reply([], 404), data = {} } = {}) {
  const storage = memoryStorage(data), played = [];
  const app = createApp({
    storage, session: memoryStorage(), fetch,
    player: { play: async (url) => { played.push(url); return true; } },
    voice: { speak: async (text) => { played.push(text); return true; } },
    recorder: { start: async () => ({ ok: true }), stop: async () => ({ ok: true, transcript: 'canopy' }), cancel: async () => {} }
  });
  return { app, storage, played, client: createLocalClient(app, storage), words: async () => (await storage.get('words')).words };
}
const two = [{ en: 'canopy', vi: 'tán cây', pos: 'n' }, { en: 'compost', vi: 'phân ủ' }];

test('không có gì của trình duyệt trong môi trường này', () => {
  for (const name of ['chrome', 'document', 'window']) assert.strictEqual(typeof globalThis[name], 'undefined', name);
});

test('lưu, sửa, đánh dấu thuộc, xoá từ', async () => {
  const { client, words } = start();
  assert.deepStrictEqual(await client.send({ type: 'addWords', items: [...two, { en: 'thiếu nghĩa' }] }), { ok: true, added: 2, updated: 0, invalid: 1 });
  const [a, b] = await words();
  assert.deepStrictEqual(await client.send({ type: 'editWord', id: a.id, fields: { ...a, en: ' Compost ' } }), { ok: false, code: 'dup' });
  assert.deepStrictEqual(await client.send({ type: 'editWord', id: a.id, fields: { en: 'x', vi: ' ' } }), { ok: false, code: 'missing' });
  assert.deepStrictEqual(await client.send({ type: 'editWord', id: 'không có', fields: { en: 'x', vi: 'y' } }), { ok: false, code: 'gone' });
  assert.deepStrictEqual(await client.send({ type: 'editWord', id: a.id, fields: { en: 'canopies', vi: 'các tán  cây', note: 'dòng 1\ndòng 2' } }), { ok: true, code: 'ok' });
  assert.deepStrictEqual(await client.send({ type: 'toggleLearned', id: b.id }), { ok: true, learned: true });
  assert.deepStrictEqual(await client.send({ type: 'removeWord', id: 'không có' }), { ok: false });
  const [x, y] = await words();
  assert.deepStrictEqual([x.en, x.vi, x.note, x.pos, y.learned], ['canopies', 'các tán cây', 'dòng 1\ndòng 2', '', true]);
  await client.send({ type: 'removeWord', id: b.id });
  assert.strictEqual((await words()).length, 1);
});

test('hỏi một câu rồi trả lời đúng', async () => {
  const { client, storage, words } = start();
  await client.send({ type: 'addWords', items: two });
  assert.ok((await client.send({ type: 'quizNow', mode: 'meaning' })).ok);
  const { pendingQuiz } = await client.getState();
  assert.strictEqual(pendingQuiz.mode, 'meaning');
  await client.send({ type: 'quizCorrect', wordId: pendingQuiz.wordId });
  await client.send({ type: 'quizFinish', wordId: pendingQuiz.wordId, markLearned: true });
  assert.ok(!(await storage.get('pendingQuiz')).pendingQuiz);
  const w = (await words()).find((x) => x.id === pendingQuiz.wordId);
  assert.deepStrictEqual([w.correct, w.learned], [1, true]);
});

test('nhiều nơi cùng ghi một lúc không đè mất của nhau', async () => {
  const { client, words } = start();
  await Promise.all([
    ...Array.from({ length: 20 }, (_, i) => client.send({ type: 'addWord', en: `word ${i}`, vi: `nghĩa ${i}` })),
    client.send({ type: 'patchSettings', patch: { minMinutes: 3 } }), client.send({ type: 'patchSettings', patch: { dubCapVi: true } })
  ]);
  assert.strictEqual((await words()).length, 20);
  const { settings } = await client.getState();
  assert.deepStrictEqual([settings.minMinutes, settings.dubCapVi], [3, true]);
});

test('sao lưu rồi nhập lại: giữ tiến độ học và cài đặt, bỏ dòng hỏng', async () => {
  const from = start();
  await from.client.send({ type: 'addWords', items: two });
  const list = await from.words();
  await from.client.send({ type: 'toggleLearned', id: list[0].id });
  const { words: saved, settings } = await from.client.getState();
  const file = readBackup(createBackup(saved, { ...settings, minMinutes: 7 }));
  const to = start({ data: { words: [{ ...list[1], vi: 'nghĩa cũ', updatedAt: 1 }] } });
  const merged = await to.client.send({ type: 'importBackup', words: [...file.words, { en: '' }, null] });
  assert.deepStrictEqual(merged, { ok: true, added: 1, updated: 1, kept: 0 });
  assert.notStrictEqual((await to.client.getState()).settings.minMinutes, 7, 'gộp thì giữ cài đặt đang có');
  assert.deepStrictEqual(await to.client.send({ type: 'importBackup', ...file, replace: true }), { ok: true, count: 2 });
  assert.strictEqual((await to.client.getState()).settings.minMinutes, 7);
  assert.deepStrictEqual((await to.words()).map((w) => [w.id, w.en, w.learned]), list.map((w, i) => [w.id, w.en, i === 0]));
  assert.deepStrictEqual([readBackup('{').error, readBackup('{}').error], ['File không phải JSON.', 'Không tìm thấy danh sách từ trong file.']);
});

test('AI: trả lời dần, huỷ giữa chừng, lỗi không làm hỏng ứng dụng', async () => {
  const calls = [], llm = { preset: 'lmstudio', format: 'openai', baseUrl: 'http://localhost:1234/v1', apiKey: '', model: 'm' };
  const fetch = async (url, init) => { calls.push(url); assert.ok(init.body.includes('canopy')); return reply({ choices: [{ message: { content: '{"vi":"tán cây","pos":"n"}' } }] }); };
  const { client } = start({ fetch, data: { secrets: { llm } } });
  const r = await client.send({ type: 'aiFill', en: 'canopy' });
  assert.deepStrictEqual([r.ok, r.vi, r.pos, calls.length], [true, 'tán cây', 'n', 1]);
  const p = client.stream({ type: 'aiFill', en: 'canopy' }, () => {});
  p.cancel();
  assert.strictEqual(await p, null);
  const off = start({ fetch: never });
  assert.strictEqual((await off.client.send({ type: 'aiFill', en: 'canopy' })).code, 'no-key');
  assert.strictEqual((await off.client.send({ type: 'lệnh lạ' })).code, 'unsupported');
});

test('đọc từ: có tiếng từ điển thì phát, không thì dùng giọng máy', async () => {
  const pronCache = { canopy: { found: true, ipaUS: '/ˈkænəpi/', audioUS: 'https://x/canopy.mp3', at: Date.now() } };
  const { client, played } = start({ data: { pronCache } });
  await client.send({ type: 'speak', en: 'canopy' });
  await client.send({ type: 'speak', en: 'zzz' });
  assert.deepStrictEqual(played, ['https://x/canopy.mp3', 'zzz']);
});
