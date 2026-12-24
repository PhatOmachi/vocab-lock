const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./helpers/page');

test('splitSentences giữ viết tắt', () => {
  const { VLPT } = load();
  assert.deepEqual(
    VLPT.splitSentences('The U.S. economy grew 3.5% in Q2. Prices rose, e.g. rent. Done!'),
    ['The U.S. economy grew 3.5% in Q2.', 'Prices rose, e.g. rent.', 'Done!']
  );
});

test('splitSentences cắt câu > 600 ký tự', () => {
  const { VLPT } = load();
  const long = 'word, '.repeat(150) + 'end.';
  assert.ok(VLPT.splitSentences(long).every((s) => s.length <= 600));
});

test('isVietnamese', () => {
  const { VLPT } = load();
  assert.equal(VLPT.isVietnamese('Dự luật đã được Thượng viện thông qua hôm nay.'), true);
  assert.equal(VLPT.isVietnamese('Le café était fermé à cause de la grève.'), false);
  assert.equal(VLPT.isVietnamese('The bill has been passed.'), false);
});

test('parseBatch: thiếu, thừa, trùng, rỗng, sai kiểu', () => {
  const { VLPT } = load();
  const r = {
    t: [
      { id: 1, vi: 'a' },
      { id: 1, vi: 'b' },
      { id: 9, vi: 'x' },
      { id: 2, vi: '' },
      { id: 3, vi: 5 }
    ]
  };
  assert.deepEqual(VLPT.parseBatch(r, [1, 2, 3, 4]), { t: [{ id: 1, vi: 'a' }], missing: [2, 3, 4] });
  assert.deepEqual(VLPT.parseBatch([{ id: '4', vi: 'd' }], [4]), { t: [{ id: 4, vi: 'd' }], missing: [] });
  assert.deepEqual(VLPT.parseBatch(null, [1]), { t: [], missing: [1] });
});

test('chunk theo số câu và số ký tự', () => {
  const { VLPT } = load();
  const items = Array.from({ length: 20 }, (_, i) => ({ id: i, en: 'x'.repeat(300) }));
  const c = VLPT.chunk(items, 15, 2500);
  assert.ok(c.every((b) => b.length <= 15 && b.reduce((n, x) => n + x.en.length, 0) <= 2500));
  assert.equal(c.flat().length, 20);
});

test('matchRule: wildcard, generator', () => {
  const w = load(
    '<!doctype html><head><meta name="generator" content="Discourse 3.2"></head><body></body>',
    'https://forum.cursor.com/t/1'
  );
  assert.equal(w.VLPT.matchRule(w.VLPT_RULES, w.location, w.document).id, 'discourse');
  const s = load('<body></body>', 'https://unix.stackexchange.com/q/1');
  assert.equal(s.VLPT.matchRule(s.VLPT_RULES, s.location, s.document).id, 'se');
  const n = load('<body></body>', 'https://example.com/');
  assert.equal(n.VLPT.matchRule(n.VLPT_RULES, n.location, n.document), null);
});

test('detectMain bài báo: chọn article, bỏ nav/aside/footer', () => {
  const p = '<p>' + 'Sentence one, with words. '.repeat(8) + '</p>';
  const w = load(
    `<body><nav>${p}</nav><aside>${p}${p}</aside><article id="a">${p.repeat(6)}</article><footer>${p}</footer></body>`
  );
  const r = w.VLPT.detectMain(w.document, null);
  assert.equal(r.root.id, 'a');
  assert.equal(r.mode, 'article');
  assert.equal(r.weak, false);
});

test('detectMain weak: trang lộn xộn không có ứng viên rõ', () => {
  const w = load(
    '<body><div><span>Home</span> <span>About</span></div><div><a href="/x">Link one</a> <a href="/y">Link two</a></div></body>'
  );
  const r = w.VLPT.detectMain(w.document, null);
  assert.equal(r.weak, true);
  assert.equal(r.root, w.document.body);
});

test('detectMain thread: nhóm anh em lặp lại', () => {
  const post = (i) =>
    `<div class="post"><p>Reply number ${i} says something long enough to count here, really.</p></div>`;
  const w = load(`<body><div id="t">${Array.from({ length: 8 }, (_, i) => post(i)).join('')}</div></body>`);
  const r = w.VLPT.detectMain(w.document, null);
  assert.equal(r.root.id, 't');
  assert.equal(r.mode, 'thread');
});

test('collectBlocks: khối sâu nhất, bỏ pre/code/VN/ngắn, giữ code inline', () => {
  const w = load(`<body><main id="m">
      <p id="a">Use the <code>ls</code> command to list files in a directory quickly.</p>
      <pre>echo hello world this is a code block that is long</pre>
      <p>Short.</p>
      <p>Đây là một đoạn văn tiếng Việt đã có sẵn trên trang này rồi.</p>
      <ul><li id="li">First list item with enough letters to be translated here.</li></ul>
    </main></body>`);
  const blocks = w.VLPT.collectBlocks(w.document.getElementById('m'), null, 300);
  assert.deepEqual(blocks.map((b) => b.id), ['a', 'li']);
  assert.equal(w.VLPT.blockText(blocks[0]), 'Use the `ls` command to list files in a directory quickly.');
});

test('collectBlocks theo rule.blocks + skip', () => {
  const w = load(
    `<body><div class="commtext" id="c">A comment with plenty of letters to translate.<div class="reply">reply link text here ok</div></div></body>`,
    'https://news.ycombinator.com/item?id=1'
  );
  const rule = w.VLPT.matchRule(w.VLPT_RULES, w.location, w.document);
  assert.deepEqual(
    w.VLPT.collectBlocks(w.document.body, rule, 300).map((b) => b.id),
    ['c']
  );
  assert.equal(w.VLPT.blockText(w.document.getElementById('c')), 'A comment with plenty of letters to translate.');
});

test('collectBlocks bỏ khối đã dịch và trần max', () => {
  const p = (i) => `<p>Paragraph ${i} contains enough English letters to qualify.</p>`;
  const w = load(`<body><main id="m">${Array.from({ length: 10 }, (_, i) => p(i)).join('')}</main></body>`);
  const m = w.document.getElementById('m');
  m.children[0].setAttribute('data-vl-pt', '1');
  assert.equal(w.VLPT.collectBlocks(m, null, 5).length, 5);
  assert.ok(!w.VLPT.collectBlocks(m, null, 300).includes(m.children[0]));
});

test('hashText ổn định', () => {
  const { VLPT } = load();
  assert.equal(VLPT.hashText('abc'), VLPT.hashText('abc'));
  assert.notEqual(VLPT.hashText('abc'), VLPT.hashText('abd'));
});

// --- Ca bổ sung (P1 cho phép thêm) ---

test('splitSentences gộp viết tắt Mr./Dr.', () => {
  const { VLPT } = load();
  assert.deepEqual(VLPT.splitSentences('Mr. Smith arrived. Dr. Lee left.'), [
    'Mr. Smith arrived.',
    'Dr. Lee left.'
  ]);
});

test('matchRule nhận host dạng chuỗi (rule người dùng) và wildcard khớp cả gốc', () => {
  const { VLPT } = load();
  const doc = load('<body></body>').document;
  const userRule = { id: 'u', match: { host: 'a.x.com', path: null, generator: null } };
  assert.equal(VLPT.matchRule([userRule], { host: 'a.x.com', pathname: '/' }, doc).id, 'u');
  assert.equal(VLPT.matchRule([userRule], { host: 'b.x.com', pathname: '/' }, doc), null);

  const wild = { id: 'w', match: { host: '*.x.com', path: null, generator: null } };
  assert.equal(VLPT.matchRule([wild], { host: 'x.com', pathname: '/' }, doc).id, 'w');
  assert.equal(VLPT.matchRule([wild], { host: 'a.x.com', pathname: '/' }, doc).id, 'w');
  assert.equal(VLPT.matchRule([wild], { host: 'y.com', pathname: '/' }, doc), null);
});

test('chunk giữ câu quá dài thành lô riêng', () => {
  const { VLPT } = load();
  const items = [
    { id: 1, en: 'x'.repeat(3000) },
    { id: 2, en: 'y' }
  ];
  const c = VLPT.chunk(items, 15, 2500);
  assert.equal(c.length, 2);
  assert.equal(c[0].length, 1);
});

test('siterules: đúng 13 rule, đủ trường', () => {
  const { VLPT_RULES } = load();
  assert.equal(VLPT_RULES.length, 13);
  for (const r of VLPT_RULES) {
    assert.ok(r.id, 'id');
    assert.equal(typeof r.match, 'object', r.id + ' match');
    assert.ok('root' in r && 'blocks' in r && 'skip' in r, r.id + ' trường');
    assert.equal(typeof r.dynamic, 'boolean', r.id + ' dynamic');
    assert.equal(typeof r.shadow, 'boolean', r.id + ' shadow');
    assert.equal(r.source, 'builtin', r.id + ' source');
    assert.ok(r.match.host === null || Array.isArray(r.match.host), r.id + ' host mảng/null');
    assert.ok(Array.isArray(r.skip), r.id + ' skip mảng');
  }
  const hn = VLPT_RULES.find((r) => r.id === 'hn');
  assert.deepEqual(hn.skip, ['.reply']);
  const ix = VLPT_RULES.find((r) => r.id === 'iximiuz');
  assert.equal(ix.root, 'main');
  assert.equal(ix.blocks, null);
});

test('stableSelector: ưu tiên #id, dùng data-testid, bỏ id nhiều số', () => {
  const w = load(
    '<body><div id="main"><p>x</p></div><div id="item-12345"><p>y</p></div><div data-testid="post-body"><p>z</p></div></body>'
  );
  const d = w.document;
  assert.equal(w.VLPT.stableSelector(d.getElementById('main')), '#main');
  assert.notEqual(w.VLPT.stableSelector(d.getElementById('item-12345')), '#item-12345');
  const sel = w.VLPT.stableSelector(d.querySelector('[data-testid="post-body"]'));
  assert.ok(sel && sel.includes('[data-testid="post-body"]'));
  assert.equal(d.querySelectorAll(sel).length, 1);
});

test('stableSelector: ưu tiên #id hơn data-testid, bỏ class băm', () => {
  const w = load(
    '<body>' +
      '<div id="main" data-testid="post-body"><p>x</p></div>' +
      '<div class="root one"><p class="css-1x2y3z">a</p></div>' +
      '<div class="root two"><p class="css-1x2y3z">b</p></div>' +
    '</body>'
  );
  const d = w.document;
  assert.equal(w.VLPT.stableSelector(d.getElementById('main')), '#main');

  const p2 = d.querySelectorAll('.root > p')[1];
  const sel = w.VLPT.stableSelector(p2);
  assert.ok(sel, 'phải sinh được selector');
  assert.ok(!/css-1x2y3z/.test(sel), 'không dùng class băm: ' + sel);
  assert.equal(d.querySelectorAll(sel).length, 1);
  assert.equal(d.querySelectorAll(sel)[0], p2);
});

test('stableSelector: dùng data-testid khi cần phân biệt, khớp đúng 1 phần tử', () => {
  const w = load(
    '<body>' +
      '<section class="a"><div data-testid="post-body"><p>x</p></div></section>' +
      '<section class="b"><div data-testid="post-body"><p>y</p></div></section>' +
    '</body>'
  );
  const d = w.document;
  const div = d.querySelectorAll('[data-testid="post-body"]')[1];
  const sel = w.VLPT.stableSelector(div);
  assert.ok(sel && sel.includes('[data-testid="post-body"]'), sel);
  assert.equal(d.querySelectorAll(sel).length, 1);
  assert.equal(d.querySelectorAll(sel)[0], div);
});

test('stableSelector: không sinh được thì trả null', () => {
  const w = load(
    '<body>' +
      '<div><div><div><div><p>a</p></div></div></div></div>' +
      '<div><div><div><div><p>b</p></div></div></div></div>' +
    '</body>'
  );
  const d = w.document;
  const p2 = d.querySelectorAll('p')[1];
  assert.equal(w.VLPT.stableSelector(p2), null);
  assert.equal(w.VLPT.stableSelector(d.documentElement), null);
});

test('extractRows: object hoàn chỉnh + object đuôi dở dang', () => {
  const { VLPT } = load();
  const text = '{"t":[{"id":12,"vi":"xin chào"},{"id":13,"vi":"tạm biệt"},{"id":14,"vi":"đang';
  const r = VLPT.extractRows(text, 0);
  assert.deepEqual(r.rows, [
    { id: 12, vi: 'xin chào' },
    { id: 13, vi: 'tạm biệt' }
  ]);
  assert.equal(r.next, text.indexOf('{"id":14') - 1);
  assert.deepEqual(VLPT.extractRows(text, r.next).rows, []);
});

test('extractRows: next dùng lại giữa hai chunk, không trùng', () => {
  const { VLPT } = load();
  const a = '{"id":1,"vi":"một"},{"id":2,"vi":"ha';
  const b = 'i"},{"id":3,"vi":"ba"}';
  const r1 = VLPT.extractRows(a, 0);
  assert.deepEqual(r1.rows, [{ id: 1, vi: 'một' }]);
  const r2 = VLPT.extractRows(a + b, r1.next);
  assert.deepEqual(r2.rows, [
    { id: 2, vi: 'hai' },
    { id: 3, vi: 'ba' }
  ]);
  assert.deepEqual([...r1.rows, ...r2.rows].map((x) => x.id), [1, 2, 3]);
});

test('extractRows: đảo thứ tự key, id dạng chuỗi', () => {
  const { VLPT } = load();
  const r = VLPT.extractRows('{ "vi" : "ngược" , "id" : "42" }', 0);
  assert.deepEqual(r.rows, [{ id: 42, vi: 'ngược' }]);
});

test('extractRows: escape quote/newline/é, bỏ vi rỗng', () => {
  const { VLPT } = load();
  const text =
    '{"id":1,"vi":"anh \\"nói\\" rồi"},{"id":2,"vi":"dòng\\nmột"},{"id":3,"vi":"café"},{"id":4,"vi":"   "}';
  const r = VLPT.extractRows(text, 0);
  assert.deepEqual(r.rows, [
    { id: 1, vi: 'anh "nói" rồi' },
    { id: 2, vi: 'dòng\nmột' },
    { id: 3, vi: 'café' }
  ]);
});

test('partialString: chưa có key', () => {
  const { VLPT } = load();
  assert.equal(VLPT.partialString('{"foo":"bar"}', 'translation'), '');
  assert.equal(VLPT.partialString('', 'vi'), '');
});

test('partialString: giá trị hoàn chỉnh', () => {
  const { VLPT } = load();
  assert.equal(VLPT.partialString('{"translation":"Xin chào","words":[]}', 'translation'), 'Xin chào');
});

test('partialString: giá trị chưa đóng', () => {
  const { VLPT } = load();
  assert.equal(VLPT.partialString('{"vi":"đang gõ dở', 'vi'), 'đang gõ dở');
});

test('partialString: bỏ backslash đuôi dở dang', () => {
  const { VLPT } = load();
  assert.equal(VLPT.partialString('{"vi":"abc\\', 'vi'), 'abc');
  assert.equal(VLPT.partialString('{"vi":"anh \\"nói\\', 'vi'), 'anh "nói');
});

test('partialString: \\u00 chưa đủ 4 hex', () => {
  const { VLPT } = load();
  assert.equal(VLPT.partialString('{"vi":"caf\\u00', 'vi'), 'caf');
  assert.equal(VLPT.partialString('{"vi":"caf\\u00e9"', 'vi'), 'café');
});

test('partialString: bỏ qua fence ```json và <think>', () => {
  const { VLPT } = load();
  const fenced = '```json\n{"translation":"Một câu"}\n```';
  assert.equal(VLPT.partialString(fenced, 'translation'), 'Một câu');
  const thought = '<think>suy nghĩ rất dài</think>{"vi":"kết quả"}';
  assert.equal(VLPT.partialString(thought, 'vi'), 'kết quả');
});
