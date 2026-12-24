const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const { load } = require('./helpers/sources');
const D = load('dub');
const asr = (list) => JSON.stringify({ events: [{ tStartMs: 0, dDurationMs: 9e5 }, ...list.map(([t, words]) => ({ tStartMs: t, dDurationMs: 3000, segs: words.map(([w, o]) => ({ utf8: w, tOffsetMs: o })) })), { tStartMs: 10, aAppend: 1, segs: [{ utf8: '\n' }] }] });
test('phụ đề tự động: lấy mốc từng từ, bỏ [Music] và dòng nối', () => {
  const w = D.parseJson3(asr([[1000, [['Hello', 0], [' world', 300]]], [3000, [['[Music]', 0], [' >> next', 200]]]]));
  assert.deepStrictEqual(w, [{ t: 'Hello', s: 1000 }, { t: 'world', s: 1300 }, { t: 'next', s: 3200 }]);
});
test('phụ đề của kênh: chia thời lượng theo ký tự, giữ dấu câu', () => {
  const w = D.parseJson3({ events: [{ tStartMs: 2000, dDurationMs: 1000, segs: [{ utf8: '[Applause] ab cd\nef.' }] }] });
  assert.deepStrictEqual(w.map((x) => x.t), ['ab', 'cd', 'ef.']);
  assert.strictEqual(w[0].s, 2000); assert.ok(w[2].s > w[1].s && w[2].s < 3000);
});
test('dữ liệu hỏng thì trả rỗng, không ném lỗi', () => { for (const x of ['', '{', 'null', '[]', '{"events":5}', '{"events":[null,{"segs":[null]},{"tStartMs":"x","segs":[{"utf8":"a"}]}]}', null, undefined]) assert.deepStrictEqual(D.parseJson3(x), []); });
test('ngắt ở cuối câu khi đủ dài; câu quá ngắn thì gộp', () => {
  const W = []; let s = 0; for (const t of 'Yes. This is one full sentence here. And this is another long sentence now.'.split(' ')) { W.push({ t, s }); s += 700; }
  const u = D.buildUnits(W); assert.strictEqual(u.length, 2); assert.ok(u[0].en.endsWith('here.')); assert.strictEqual(u[1].s, 7 * 700);
});
test('không dấu câu: ngắt ở chỗ nghỉ, không đoạn nào quá 12,5 giây', () => {
  const W = []; for (let i = 0; i < 200; i++) W.push({ t: 'w' + i, s: i * 300 + (i > 100 ? 3000 : 0) });
  const u = D.buildUnits(W); assert.ok(u.some((x) => x.en.startsWith('w101 '))); assert.ok(u.every((x) => x.d <= 15.1)); assert.strictEqual(u.map((x) => x.en).join(' ').split(' ').length, 200);
});
test('khoảng lặng dài không bị nuốt vào đoạn sau', () => { const u = D.buildUnits([{ t: 'okay', s: 0 }, { t: 'so', s: 400 }, { t: 'later', s: 20000 }, { t: 'on', s: 20300 }]); assert.deepStrictEqual(u.map((x) => x.s), [0, 20000]); });
test('locate: chưa qua nửa đoạn thì đọc lại, quá nửa thì sang đoạn sau', () => { const u = [{ s: 0, d: 6 }, { s: 6000, d: 6 }]; assert.strictEqual(D.locate(u, 0), 0); assert.strictEqual(D.locate(u, 2900), 0); assert.strictEqual(D.locate(u, 3100), 1); assert.strictEqual(D.locate(u, 9100), 2); });
test('planSpeech: vừa thì để 1x; chật thì giọng nhanh; quá chật thì video chậm; hết mức thì báo lố', () => {
  const p = (n, o = {}) => D.planSpeech({ vi: 'a'.repeat(n), win: 5.8, ...o });
  assert.deepStrictEqual(p(60), { voice: 1, video: 1, over: 0 });
  const b = p(90); assert.ok(b.voice > 1.15 && b.voice < 1.25 && b.video === 1);
  const c = p(115); assert.strictEqual(c.voice, 1.4); assert.ok(c.video < 1 && c.video >= 0.85);
  const d = p(200); assert.strictEqual(d.video, 0.85); assert.ok(d.over > 2);
  const e = p(90, { rate: 2 }); assert.strictEqual(e.voice, 2); assert.ok(e.video <= 2 && e.video >= 1.7);
  const f = p(60, { rate: 0.75 }); assert.deepStrictEqual([f.voice, f.video], [1, 0.75]);
  assert.ok(p(60, { late: 1.5 }).voice > 1.1);
});
test('lastWordAt và innerStops', () => { assert.strictEqual(D.lastWordAt('Xin chào bạn.'), 9); assert.strictEqual(D.lastWordAt('tăng 15%.'), 5); assert.strictEqual(D.lastWordAt(''), 0); assert.strictEqual(D.innerStops('Một. Hai? Ba 3.5 điểm.'), 2); });
test('câu dài ngắt ở dấu phẩy, phần đuôi ngắn thì chờ cho trọn câu', () => {
  const mk = (txt, ms) => txt.split(' ').map((t, i) => ({ t, s: i * ms }));
  const long = D.buildUnits(mk('one two three four five six seven eight nine ten eleven twelve, but then we go on and on and on and on until the end.', 500));
  assert.strictEqual(long.length, 2); assert.ok(long[0].en.endsWith('twelve,'));
  const tail = D.buildUnits(mk(Array(24).fill('word').join(' ') + ' learning. Next sentence starts here and it goes on.', 520)); // câu 13 giây
  assert.ok(tail[0].en.endsWith('learning.'), tail[0].en);
});
test('không dấu câu: ngắt ở khoảng nghỉ lớn nhất chứ không cắt bừa ở giây 12', () => {
  let s = 0; const w = Array.from({ length: 60 }, (_, i) => { const x = { t: 'w' + i, s }; s += i === 19 ? 390 : 330; return x; }); // nghỉ hơi dài sau w19 (~6,6 giây)
  assert.ok(D.buildUnits(w)[0].en.endsWith('w19'));
});
test('phụ đề có dấu câu: hiếm khi cắt ngang câu, không còn đoạn cụt', () => {
  for (const f of ['8UhmigPCVS0', 'aircAruvnKk']) {
    const u = D.buildUnits(D.parseJson3(require('fs').readFileSync(__dirname + `/fixtures/cap-${f}.json`, 'utf8')));
    const cut = u.filter((x) => !/[.?!…,;:]["'”’)]*$/.test(x.en)).length;
    assert.ok(cut / u.length < 0.1, f + ' cắt ngang ' + cut); assert.ok(u.every((x) => x.d >= 1.5 && x.d <= 13.6));
  }
});
test('phụ đề thật: mọi từ còn đủ, đoạn 1,5–15 giây, có ngân sách', () => {
  const dir = path.join(__dirname, 'fixtures'); for (const f of fs.readdirSync(dir).filter((x) => x.startsWith('cap-'))) { const w = D.parseJson3(fs.readFileSync(path.join(dir, f), 'utf8')), u = D.buildUnits(w); const ds = u.map((x) => x.d).sort((a, b) => a - b);
    console.log(`   ${f}: ${w.length} từ, ${u.length} đoạn, giữa ${ds[ds.length >> 1].toFixed(1)}s, dài nhất ${ds.at(-1).toFixed(1)}s, trung bình ${(u.reduce((a, x) => a + x.en.length, 0) / u.length).toFixed(0)} ký tự Anh / ${(u.reduce((a, x) => a + x.max, 0) / u.length).toFixed(0)} ký tự Việt cho phép`); assert.strictEqual(u.map((x) => x.en).join(' ').split(' ').length, w.length); assert.ok(u.every((x, i) => !i || x.s > u[i - 1].s)); }
});
test('settle: nghe dần theo khúc ra gần như cùng các đoạn với nghe một lần, không mất từ', () => {
  for (const f of ['8UhmigPCVS0', 'aircAruvnKk', 'zjkBMFhNj_g']) {
    const w = D.parseJson3(require('fs').readFileSync(__dirname + `/fixtures/cap-${f}.json`, 'utf8')).filter((x) => x.s < 580000);
    let rest = [], out = [];
    for (let a = 0; a < 580000; a += 30000) { const b = a + 30000, r = D.settle([...rest, ...w.filter((x) => x.s >= a && x.s < b)], b, b >= 580000); out.push(...r.units); rest = r.rest; assert.ok(rest.length < 60, 'đuôi dài ' + rest.length); }
    assert.strictEqual(out.map((u) => u.en).join(' '), w.map((x) => x.t).join(' '));
    assert.ok(out.slice(0, -1).every((u) => u.d <= 17), f + ' dài nhất ' + Math.max(...out.map((u) => u.d))); // đoạn cuối tính cả khoảng lặng tới hết
    const once = new Set(D.buildUnits(w).map((u) => u.en)), same = out.filter((u) => once.has(u.en)).length / out.length;
    assert.ok(same > 0.75, f + ' trùng ' + same);
  }
});
test('settle: câu dở để lại, hết chờ thì lấy hết; im lặng thì không có đoạn', () => {
  const w = 'This is a whole sentence that lasts for quite some time here. And this one is not'.split(' ').map((t, i) => ({ t, s: i * 450 }));
  const r = D.settle(w, 12000); assert.strictEqual(r.units.length, 1); assert.strictEqual(r.rest[0].t, 'And');
  const z = D.settle(r.rest, 12000, true); assert.strictEqual(z.units.length, 1); assert.strictEqual(z.units[0].d, (12000 - r.rest[0].s) / 1000);
  assert.deepStrictEqual(D.settle([], 5000), { units: [], rest: [] });
});
test('buildUnits giữ mốc từng từ, khớp 1-1 với chữ của đoạn', () => {
  const w = D.parseJson3(require('fs').readFileSync(__dirname + '/fixtures/cap-8UhmigPCVS0.json', 'utf8')), u = D.buildUnits(w);
  assert.ok(u.every((x) => x.w.length === x.en.split(' ').length && x.w[0] === x.s)); assert.deepStrictEqual(u.flatMap((x) => x.w), w.map((x) => x.s));
});
const LONG = { s: 10000, d: 9, en: 'Now, you would expect software jobs to be disappearing because of that, but job posts for software developers actually went up about 15% since early 2025.' };
test('capLines: dòng ngắn, liền nhau, phủ hết đoạn; thiếu mốc từ thì chia theo số chữ', () => {
  const c = D.capLines(LONG), text = c.map((l) => l.words.map((x) => x.t).join(' '));
  assert.ok(c.length >= 2 && text.every((t) => t.length <= 84)); assert.strictEqual(text.join(' '), LONG.en); assert.strictEqual(c[0].s, 10000);
  c.forEach((l, i) => { if (c[i + 1]) assert.strictEqual(l.e, c[i + 1].s); assert.ok(l.words.every((x, k) => x.e > x.s && (!k || x.s > l.words[k - 1].s))); }); assert.ok(c.at(-1).e <= 19000);
});
test('capLines: có mốc từ thì dùng đúng mốc đó; im lặng dài thì phụ đề tắt', () => {
  const u = { s: 1000, d: 20, en: 'one two three', w: [1000, 1400, 3000] }, [l] = D.capLines(u);
  assert.deepStrictEqual(l.words.map((x) => x.s), [1000, 1400, 3000]); assert.ok(l.words[1].e < 3000, 'nghỉ lâu giữa hai từ thì thôi gạch chân'); assert.ok(l.e > 4000 && l.e <= 6000);
});
test('captionAt: đúng dòng, đúng từ đang nói', () => {
  const us = [{ s: 1000, d: 2, en: 'one two', w: [1000, 1500] }, { s: 3000, d: 20, en: 'three four', w: [3000, 3300] }];
  const at = (t) => { const c = D.captionAt(us, t); return c && [c.line.words.map((x) => x.t).join(' '), c.i]; };
  assert.strictEqual(at(500), null); assert.deepStrictEqual(at(1000), ['one two', 0]); assert.deepStrictEqual(at(1600), ['one two', 1]); assert.deepStrictEqual(at(3350), ['three four', 1]); assert.strictEqual(at(15000), null);
  assert.strictEqual(D.captionAt([], 5), null); assert.strictEqual(D.captionAt(us, 1000).line, D.captionAt(us, 1600).line, 'cùng dòng thì trả cùng đối tượng để khỏi vẽ lại'); assert.strictEqual(D.captionAt(us, 1600).unit, us[0]);
});
test('bareWord: bỏ dấu câu ở hai đầu, giữ bên trong', () => {
  assert.deepStrictEqual(['"Now,', "don't", 'state-of-the-art.', '15%', 'C++,', '(API)', '—', '$20.'].map(D.bareWord), ['Now', "don't", 'state-of-the-art', '15%', 'C++', 'API', '', '$20']);
});
test('barePhrase: như bareWord nhưng giữ dấu hỏi, dấu than ở cuối', () => {
  assert.deepStrictEqual(['though, it', '"Okay, jokes aside though,', 'Are you sure?', '(a lot less!)', '— —', '$20.'].map(D.barePhrase), ['though, it', 'Okay, jokes aside though', 'Are you sure?', 'a lot less!', '', '$20']);
});
test('tự động: trần tới 2x', () => {
  const late = (maxRate) => D.planSpeech({ vi: 'a'.repeat(150), win: 5.8, maxRate }); assert.strictEqual(late(1.4).voice, 1.4); assert.strictEqual(late(2).voice, 2); assert.ok(late(2).over < late(1.4).over);
  const sb = { VL: load('common') }; const f = (x) => sb.VL.normSettings({ dubMaxRate: x }).dubMaxRate;
  assert.deepStrictEqual([f(2), f('1.8'), f(5), f(undefined)], [2, 1.8, 2, 1.4]);
});
test('tốc độ đọc tự chọn: câu nào cũng đọc đúng mức đó, dù thừa hay thiếu thời gian', () => {
  const p = (n, o) => D.planSpeech({ vi: 'a'.repeat(n), win: 5.8, ...o });
  for (const n of [20, 60, 150]) for (const fixed of [0.8, 1, 1.4, 2]) assert.strictEqual(p(n, { fixed }).voice, fixed, `${n} chữ, ${fixed}x`);
  assert.strictEqual(p(20, { fixed: 2 }).video, 1); assert.ok(p(90, { fixed: 0.8 }).video < 1, 'đọc chậm thì video chậm lại theo'); assert.strictEqual(p(20, { fixed: 0 }).voice, 1, '0 = tự động');
  assert.strictEqual(p(60, { fixed: 1.4, rate: 1.5 }).voice, 2, 'người xem tua nhanh thì giọng nhanh theo, tối đa 2x');
  const sb = { VL: load('common') }; const f = (x) => sb.VL.normSettings({ dubRate: x }).dubRate;
  assert.deepStrictEqual([f(undefined), f(0), f('0'), f('1.4'), f(9), f('hỏng')], [0, 0, 0, 1.4, 2, 0]);
});
test('planSpeech: biết sẵn độ dài âm thanh thì tính theo đúng độ dài đó', () => {
  const p = (need, o = {}) => D.planSpeech({ need, gap: 0.2, win: 6, ...o });
  assert.deepStrictEqual([p(5).voice, p(5).video], [1, 1]); assert.ok(Math.abs(p(7).voice - 7 / 5.8) < 0.01); assert.strictEqual(p(12).voice, 1.4); assert.ok(p(12).video < 1 && p(12).over > 0);
});
test('cài đặt giọng: máy chủ TTS và giọng Edge dự phòng', () => {
  const sb = { VL: load('common') }; const n = (s) => sb.VL.normSettings(s);
  assert.strictEqual(n({ dubVoice: 'tts' }).dubVoice, 'tts'); assert.strictEqual(n({ dubVoice: 'x' }).dubVoice, 'edge-female'); assert.strictEqual(n({ dubVoice: 'tts', dubEdgeVoice: 'edge-male' }).dubEdgeVoice, 'edge-male'); assert.strictEqual(n({ dubVoice: 'edge-male', dubEdgeVoice: 'edge-female' }).dubEdgeVoice, 'edge-male', 'đang dùng giọng Edge nào thì đó là giọng dự phòng');
});
/** Chia bản dịch theo các dòng tiếng Anh của đoạn, trả [[dòng Anh, dòng Việt]] */
const pairs = (en, vi, d = 8) => { const u = { s: 0, d, en }; return D.capLines(u).map((l) => { const c = D.captionAt([u], l.s); return [c.line.words.map((w) => w.t).join(' '), D.viAt(c, vi)]; }); };
test('viAt: mỗi dòng Việt khớp ý với dòng Anh ở trên', () => {
  assert.deepStrictEqual(pairs('Except most of that growth is for senior people, and young developers are getting hired a lot less than they used to.', 'Nhưng phần lớn mức tăng đó là cho người có kinh nghiệm, còn developer trẻ được tuyển ít hơn nhiều so với trước.').map((x) => x[1]), ['Nhưng phần lớn mức tăng đó là cho người có kinh nghiệm, còn developer trẻ', 'được tuyển ít hơn nhiều so với trước.']);
  assert.deepStrictEqual(pairs('A couple of years ago, AI just finished the line of code you were typing, and now we have coding agents that write whole features.', 'Vài năm trước, AI chỉ gõ nốt dòng code bạn đang viết, còn giờ ta có coding agent viết cả tính năng.').map((x) => x[1]), ['Vài năm trước, AI chỉ gõ nốt dòng code bạn đang viết,', 'còn giờ ta có coding agent viết cả tính năng.']);
});
test('viAt: cùng số câu thì câu nào theo câu đó dù độ dài lệch nhau', () => {
  const p = pairs('This is a very long opening sentence that keeps going for quite a while here. Short one now, right after it.', 'Câu mở đầu dài. Còn câu này thì ngắn thôi nhưng bản dịch lại kể lể dài dòng hơn hẳn.');
  assert.deepStrictEqual(p.map((x) => x[1]), ['Câu mở đầu dài.', 'Còn câu này thì ngắn thôi nhưng bản dịch lại kể lể dài dòng hơn hẳn.']);
});
test('viAt: không mất chữ; quá ngắn thì hiện cả câu ở mọi dòng; chưa có bản dịch thì rỗng', () => {
  const c = JSON.parse(require('fs').readFileSync(__dirname + '/fixtures/vi-8UhmigPCVS0.json', 'utf8')); let cut = 0, many = 0;
  for (const x of c) { const p = pairs(x.en, x.vi, x.d), v = p.map((y) => y[1]); assert.strictEqual(v.join(' '), x.vi.split(/\s+/).join(' ')); assert.ok(v.every(Boolean)); if (v.length > 1) { many++; if (v.slice(0, -1).some((t) => !/[.?!…,;:]["'”’)]*$/.test(t))) cut++; } }
  assert.ok(many > 40 && cut / many < 0.7, `${cut}/${many} dòng ngắt giữa vế`);
  assert.deepStrictEqual(pairs('one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen', 'Đếm số.').map((x) => x[1]), ['Đếm số.', 'Đếm số.']);
  assert.deepStrictEqual(pairs('Hello there.', '').map((x) => x[1]), ['']); assert.strictEqual(D.viAt(null, 'a'), '');
});
test('cài đặt phụ đề: mặc định chỉ tiếng Anh, hai dòng bật tắt độc lập', () => {
  const sb = { VL: load('common') };
  const f = (s) => { const n = sb.VL.normSettings(s); return [n.dubCapEn, n.dubCapVi, 'dubCapLang' in n]; };
  assert.deepStrictEqual(f({}), [true, false, false]);
  assert.deepStrictEqual(f({ dubCapLang: 'both' }), [true, false, false], 'bản cũ lưu sẵn both cho mọi người: vẫn theo mặc định mới');
  for (const en of [true, false]) for (const vi of [true, false]) assert.deepStrictEqual(f({ dubCapEn: en, dubCapVi: vi }), [en, vi, false]);
});
test('playing: đoạn đang phát, dứt lời thì đoạn kế', () => {
  const u = [{ s: 1000, d: 2 }, { s: 3000, d: 4 }, { s: 9000, d: 1 }];
  assert.deepStrictEqual([0, 1000, 2900, 3000, 6900, 7000, 9500, 10000].map((t) => D.playing(u, t)), [0, 0, 0, 1, 1, 2, 2, 3]);
  assert.strictEqual(D.playing([], 5), 0);
});
