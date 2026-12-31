/* Chọn nguồn lời thoại: phụ đề YouTube hay nghe tiếng video, và ai nghe */
import assert from 'node:assert';
import test from 'node:test';
import { normSettings } from '../src/core/settings/defaults.js';
import { listensTo, readTranscript, skipKinds, sourceHint, sourceOf, sourceOptions, sourcePatch } from '../src/features/youtube/transcript.js';

const body = JSON.stringify({ events: [{ tStartMs: 0, dDurationMs: 3000, segs: [{ utf8: 'Hello there my friend.' }] }] });
async function read(captions, { source = 'youtube', ear = 'deepgram', canListen = true, saved = [], yes = true, still = () => true } = {}) {
  const asked = [];
  const r = await readTranscript({
    captions, source, ear, canListen, videoId: 'abcdefgh', still,
    send: async (m) => { assert.strictEqual(m.type, 'dubHeard'); return { ok: true, by: 'ai-nghe', regions: saved }; },
    confirm: async (q) => { asked.push(q); return yes; }
  });
  return { r, asked: asked.length };
}

test('mặc định là phụ đề YouTube, giá trị lạ cũng về mặc định', () => {
  assert.strictEqual(normSettings().dubSource, 'youtube');
  assert.strictEqual(normSettings({ dubSource: 'linh tinh' }).dubSource, 'youtube');
  for (const x of ['youtube', 'auto', 'listen']) assert.strictEqual(normSettings({ dubSource: x }).dubSource, x);
});

test('cài đặt của bản 2.21 đổi sang tên mới; bên nghe mặc định là Deepgram', () => {
  assert.strictEqual(normSettings({ dubSource: 'deepgram' }).dubSource, 'listen');
  assert.deepStrictEqual([undefined, 'lạ', 'server'].map((dubEar) => normSettings({ dubEar }).dubEar), ['deepgram', 'deepgram', 'server']);
});

test('máy chủ của bạn không tốn tiền: không hỏi; chưa cấu hình thì chỉ đúng chỗ', async () => {
  assert.deepStrictEqual(await read({ status: 'no-captions' }, { ear: 'server', yes: false }), { r: { listen: true, by: 'ai-nghe', saved: [], kind: '' }, asked: 0 });
  const { r } = await read({ status: 'no-captions' }, { ear: 'server', canListen: false });
  assert.match(r.fault, /máy chủ nghe/);
  assert.strictEqual(r.settings, 'dub');
});

test('bảng VI chỉ có bên nghe đã cấu hình', () => {
  const ids = (caps) => sourceOptions(caps).map(([id]) => id);
  assert.deepStrictEqual(ids({}), ['youtube']);
  assert.deepStrictEqual(ids({ deepgram: true }), ['youtube', 'auto', 'deepgram']);
  assert.deepStrictEqual(ids({ stt: true }), ['youtube', 'auto', 'server']);
  assert.deepStrictEqual(ids({ deepgram: true, stt: true }), ['youtube', 'auto', 'deepgram', 'server']);
});

test('chọn trong bảng VI: đổi đúng cài đặt rồi hiện lại đúng mục vừa chọn', () => {
  const both = { deepgram: true, stt: true }, cfg = normSettings();
  for (const [id] of sourceOptions(both)) assert.strictEqual(sourceOf({ ...cfg, ...sourcePatch(id, cfg, both) }, both), id);
  assert.deepStrictEqual(sourcePatch('server', cfg, both), { dubSource: 'listen', dubEar: 'server' });
  assert.strictEqual(sourcePatch('auto', { dubEar: 'server' }, both).dubEar, 'server');          // giữ bên chọn gần nhất
  assert.strictEqual(sourcePatch('auto', cfg, { stt: true }).dubEar, 'server');                  // bên đó chưa cấu hình thì lấy bên dùng được
  assert.strictEqual(sourceOf({ dubSource: 'listen', dubEar: 'deepgram' }, { stt: true }), 'youtube'); // đã xoá key
  assert.match(sourceHint({ dubEar: 'server' }, both), /nghe bằng Máy chủ của bạn.*0,3 USD/);
  assert.doesNotMatch(sourceHint(cfg, { stt: true }), /USD/);
});

test('phụ đề nào bị bỏ qua để nghe tiếng video thay', () => {
  assert.deepStrictEqual([skipKinds('youtube'), skipKinds('auto'), skipKinds('listen')], [[], ['asr'], ['asr', 'manual']]);
  const table = (kind) => ['youtube', 'auto', 'listen'].map((s) => listensTo(s, kind));
  assert.deepStrictEqual(table('manual'), [false, false, true]);
  assert.deepStrictEqual(table('asr'), [false, true, true]);
  assert.deepStrictEqual(table(''), [true, true, true]); // không có phụ đề
});

test('có phụ đề thì dùng phụ đề, không hỏi', async () => {
  const { r, asked } = await read({ status: 'ok', kind: 'manual', body });
  assert.strictEqual(r.units.length, 1);
  assert.deepStrictEqual([r.kind, asked], ['manual', 0]);
});

test('đã chọn nghe trong cài đặt: nghe luôn, không hỏi, nhớ là còn phụ đề để quay về', async () => {
  const { r, asked } = await read({ status: 'skipped', kind: 'asr' }, { source: 'auto' });
  assert.deepStrictEqual([r, asked], [{ listen: true, by: 'ai-nghe', saved: [], kind: 'asr' }, 0]);
  const none = await read({ status: 'no-captions' }, { source: 'auto' });
  assert.deepStrictEqual([none.r, none.asked], [{ listen: true, by: 'ai-nghe', saved: [], kind: '' }, 0]);
});

test('chưa chọn nghe mà video không có phụ đề: hỏi trước, đã nghe rồi thì thôi hỏi', async () => {
  assert.deepStrictEqual(await read({ status: 'no-captions' }), { r: { listen: true, by: 'ai-nghe', saved: [], kind: '' }, asked: 1 });
  assert.deepStrictEqual(await read({ status: 'no-captions' }, { yes: false }), { r: null, asked: 1 });
  const saved = [[0, 1000, []]];
  assert.deepStrictEqual(await read({ status: 'no-captions' }, { saved }), { r: { listen: true, by: 'ai-nghe', saved, kind: '' }, asked: 0 });
});

test('những video không nghe', async () => {
  for (const source of ['youtube', 'auto', 'listen']) {
    assert.match((await read({ status: 'skipped', kind: 'asr', live: true }, { source })).r.fault, /trực tiếp/);
    assert.match((await read({ status: 'no-english', asr: 'ja' }, { source })).r.fault, /không nói tiếng Anh/);
    assert.match((await read({ status: 'no-captions' }, { source, canListen: false })).r.fault, /key Deepgram/);
  }
  assert.strictEqual((await read({ status: 'skipped', kind: 'asr' }, { source: 'auto', still: () => false })).r, null);
});
