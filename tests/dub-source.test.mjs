/* Chọn nguồn lời thoại: phụ đề YouTube hay Deepgram nghe tiếng video */
import assert from 'node:assert';
import test from 'node:test';
import { normSettings } from '../src/core/settings/defaults.js';
import { listensTo, readTranscript, skipKinds } from '../src/features/youtube/transcript.js';

const body = JSON.stringify({ events: [{ tStartMs: 0, dDurationMs: 3000, segs: [{ utf8: 'Hello there my friend.' }] }] });
async function read(captions, { source = 'youtube', canListen = true, saved = [], yes = true, still = () => true } = {}) {
  const asked = [];
  const r = await readTranscript({
    captions, source, canListen, videoId: 'abcdefgh', still,
    send: async (m) => { assert.strictEqual(m.type, 'dubHeard'); return { ok: true, regions: saved }; },
    confirm: async (q) => { asked.push(q); return yes; }
  });
  return { r, asked: asked.length };
}

test('mặc định là phụ đề YouTube, giá trị lạ cũng về mặc định', () => {
  assert.strictEqual(normSettings().dubSource, 'youtube');
  assert.strictEqual(normSettings({ dubSource: 'linh tinh' }).dubSource, 'youtube');
  for (const x of ['youtube', 'auto', 'deepgram']) assert.strictEqual(normSettings({ dubSource: x }).dubSource, x);
});

test('phụ đề nào bị bỏ qua để Deepgram nghe thay', () => {
  assert.deepStrictEqual([skipKinds('youtube'), skipKinds('auto'), skipKinds('deepgram')], [[], ['asr'], ['asr', 'manual']]);
  const table = (kind) => ['youtube', 'auto', 'deepgram'].map((s) => listensTo(s, kind));
  assert.deepStrictEqual(table('manual'), [false, false, true]);
  assert.deepStrictEqual(table('asr'), [false, true, true]);
  assert.deepStrictEqual(table(''), [true, true, true]); // không có phụ đề
});

test('có phụ đề thì dùng phụ đề, không hỏi', async () => {
  const { r, asked } = await read({ status: 'ok', kind: 'manual', body });
  assert.strictEqual(r.units.length, 1);
  assert.deepStrictEqual([r.kind, asked], ['manual', 0]);
});

test('đã chọn Deepgram trong cài đặt: nghe luôn, không hỏi, nhớ là còn phụ đề để quay về', async () => {
  const { r, asked } = await read({ status: 'skipped', kind: 'asr' }, { source: 'auto' });
  assert.deepStrictEqual([r, asked], [{ listen: true, saved: [], kind: 'asr' }, 0]);
  const none = await read({ status: 'no-captions' }, { source: 'auto' });
  assert.deepStrictEqual([none.r, none.asked], [{ listen: true, saved: [], kind: '' }, 0]);
});

test('chưa chọn Deepgram mà video không có phụ đề: hỏi trước, đã nghe rồi thì thôi hỏi', async () => {
  assert.deepStrictEqual(await read({ status: 'no-captions' }), { r: { listen: true, saved: [], kind: '' }, asked: 1 });
  assert.deepStrictEqual(await read({ status: 'no-captions' }, { yes: false }), { r: null, asked: 1 });
  const saved = [[0, 1000, []]];
  assert.deepStrictEqual(await read({ status: 'no-captions' }, { saved }), { r: { listen: true, saved, kind: '' }, asked: 0 });
});

test('những video không nghe', async () => {
  for (const source of ['youtube', 'auto', 'deepgram']) {
    assert.match((await read({ status: 'skipped', kind: 'asr', live: true }, { source })).r.fault, /trực tiếp/);
    assert.match((await read({ status: 'no-english', asr: 'ja' }, { source })).r.fault, /không nói tiếng Anh/);
    assert.match((await read({ status: 'no-captions' }, { source, canListen: false })).r.fault, /key Deepgram/);
  }
  assert.strictEqual((await read({ status: 'skipped', kind: 'asr' }, { source: 'auto', still: () => false })).r, null);
});
