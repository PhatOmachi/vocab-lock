/* Tách tiếng YouTube: chạy trên byte thật (webm/opus, mp4/aac) nếu có fixtures, cùng dữ liệu dựng tay */
const test = require('node:test'), assert = require('node:assert');
const A = require('./helpers/sources').load('audio');
const { skip, read: fx } = require('./helpers/fixtures');
const feed = (mime, buf, size) => { const t = A.makeTrack(mime); for (let i = 0; i < buf.length; i += size) t.push(new Uint8Array(buf.subarray(i, i + size))); return t; };
for (const [mime, file, step] of [['audio/webm; codecs="opus"', 'audio-opus.webm', 10000], ['audio/mp4; codecs="mp4a.40.2"', 'audio-aac.mp4', 9985]]) {
  test(file + ': mẩu to nhỏ kiểu nào cũng ra cùng các khúc liền nhau', { skip }, () => {
    const buf = fx(file), ref = feed(mime, buf, buf.length).pieces;
    assert.ok(ref.length >= 3);
    ref.forEach((p, i) => { assert.ok(Math.abs(p.t - i * step) < 60, 'mốc ' + p.t); if (i) assert.ok(Math.abs(p.t - ref[i - 1].end) < 60, 'hở ' + (p.t - ref[i - 1].end)); });
    for (const n of [1000, 4820, 16384, 163840]) assert.deepStrictEqual(feed(mime, buf, n).pieces.map((p) => [p.t, p.end, p.data.length]), ref.map((p) => [p.t, p.end, p.data.length]));
  });
  test(file + ': abort giữa chừng bỏ khúc dở, khúc sau vẫn đúng', { skip }, () => {
    const buf = fx(file), ref = feed(mime, buf, buf.length), t = A.makeTrack(mime), p1 = ref.pieces[1], at = buf.indexOf(Buffer.from(p1.data.subarray(0, 64)));
    t.push(new Uint8Array(buf.subarray(0, at + 5000))); t.cut(); t.push(new Uint8Array(ref.pieces[2].data));
    assert.deepStrictEqual(t.pieces.map((p) => Math.round(p.t / 1000)), [0, 20]);
    assert.strictEqual(t.pick(5000, 30000).t1, t.pieces[0].end, 'không nối qua chỗ hở');
    assert.strictEqual(t.pick(15000, 20000), null);
  });
}
test('pick: đúng khoảng, có phần đầu, có timestampOffset', { skip }, () => {
  const buf = fx('audio-opus.webm'), t = A.makeTrack('audio/webm'); t.push(new Uint8Array(buf), 100000);
  const g = t.pick(112000, 125000); assert.ok(Math.abs(g.t0 - 110000) < 50 && Math.abs(g.t1 - 130000) < 50);
  assert.strictEqual(Buffer.from(g.data.subarray(0, 4)).toString('hex'), '1a45dfa3');
});
test('nạp lại cùng chỗ thì thay bản cũ; quá dung lượng thì bỏ khúc xa chỗ đang xem', { skip }, () => {
  const buf = new Uint8Array(fx('audio-opus.webm')), t = A.makeTrack('audio/webm'); t.push(buf); const n = t.pieces.length; t.push(buf); assert.strictEqual(t.pieces.length, n);
  for (let k = 1; k < 30; k++) t.push(buf, k * 40000, 600000);
  assert.ok(t.pieces.reduce((s, p) => s + p.data.length, 0) <= 6e6); assert.ok(t.pick(600000, 610000), 'giữ chỗ đang xem'); assert.strictEqual(t.pick(5000, 6000), null);
});
test('nạp lại phần đầu giống hệt vẫn nối liền; phần đầu khác thì dừng ở ranh giới', { skip }, () => {
  const buf = new Uint8Array(fx('audio-opus.webm')), ref = feed('audio/webm', Buffer.from(buf), buf.length).pieces, head = new Uint8Array(Buffer.concat(ref[0].init.map(Buffer.from)));
  const t = A.makeTrack('audio/webm'); t.push(head); t.push(ref[0].data); t.push(head); t.push(ref[1].data);
  let g = t.pick(0, 20000); assert.ok(g.t1 > 19900 && !g.stop);
  const other = head.slice(); other[other.length - 1] ^= 1; t.push(other); t.push(ref[2].data);
  g = t.pick(0, 30000); assert.ok(g.t1 < 20100 && g.stop); assert.ok(t.pick(21000, 30000));
});
test('đổi định dạng giữa chừng: khúc cũ còn dùng được, không trộn hai định dạng', { skip }, () => {
  const t0 = A.makeTrack('audio/webm'); t0.push(feed('audio/webm', fx('audio-opus.webm'), 1e9).pieces[0].init.reduce((a, b) => new Uint8Array([...a, ...b]), new Uint8Array())); t0.push(feed('audio/webm', fx('audio-opus.webm'), 1e9).pieces[0].data);
  const t = A.makeTrack('audio/mp4', t0.pieces); t.push(new Uint8Array(fx('audio-aac.mp4')), 0); // khúc AAC ở 0 giây thay khúc Opus
  assert.strictEqual(t.pieces.length, 4); const u = A.makeTrack('audio/mp4', t0.pieces); u.push(new Uint8Array(fx('audio-aac.mp4')), 10020);
  const g = u.pick(0, 20000); assert.ok(g.stop && g.t1 < 10100); assert.ok(u.pick(12000, 20000).t1 > 19000);
});
test('dữ liệu rác không ném lỗi', () => { for (const m of ['audio/webm', 'audio/mp4']) { const t = A.makeTrack(m); t.push(new Uint8Array(50)); t.push(Uint8Array.from({ length: 5000 }, (_, i) => (i * 37) & 255)); t.cut(); assert.strictEqual(t.pick(0, 1000), null); } });
test('quietest, silent, wav, base64', () => {
  const s = Float32Array.from({ length: 48000 }, (_, i) => (i > 30000 && i < 34000 ? 0 : Math.sin(i / 5) * 0.5));
  const q = A.quietest(s, 16000, 48000); assert.ok(q > 30500 && q < 33500, q);
  assert.strictEqual(A.silent(s), false); assert.strictEqual(A.silent(new Float32Array(16000)), true);
  const w = A.wav(s); assert.strictEqual(w.length, 44 + 96000); assert.strictEqual(new DataView(w.buffer).getInt16(44 + 200, true), Math.trunc(s[100] * 32767));
  assert.deepStrictEqual(A.fromB64(A.toB64(w)), w);
});
test('voiced: tìm chỗ bắt đầu và hết tiếng, im lặng thì trả null', () => {
  const pcm = new Float32Array(A.SR * 3); for (let i = A.SR * 0.5; i < A.SR * 2; i++) pcm[i] = Math.sin(i / 5) * 0.3;
  const [a, z] = A.voiced(pcm); assert.ok(a > 0.4 && a <= 0.5, 'đầu ' + a); assert.ok(z >= 2 && z < 2.15, 'cuối ' + z);
  assert.strictEqual(A.voiced(new Float32Array(A.SR)), null); assert.strictEqual(A.voiced(new Float32Array(0)), null);
});
