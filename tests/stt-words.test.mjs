/* Đọc kết quả của các máy chủ nghe tự chạy: mỗi nơi trả mốc từng từ một kiểu */
import assert from 'node:assert';
import test from 'node:test';
import { buildUnits } from '../src/core/dub/transcript.js';
import { readWords } from '../src/core/speech/stt-words.js';

const flat = (r) => r.words.map((w) => `${w.t}@${w.s}`).join(' ');
const at = (list) => list.map(([word, start]) => ({ word, start, end: start + 0.1 }));

test('Parakeet: words là mảnh từ đã mất dấu ngăn cách, ghép lại theo text', () => {
  const r = readWords({
    text: 'The Columbia\'s lost. There are 15% left.',
    segments: [{ start: 0, end: 4, text: 'x' }],
    words: at([['The', 0.1], ['Col', 0.4], ['umb', 0.5], ['ia', 0.6], ["'", 0.7], ['s', 0.72], ['lost', 1], ['.', 1.4], ['There', 2], ['are', 2.2], ['1', 2.4], ['5', 2.5], ['%', 2.6], ['left', 3], ['.', 3.2]])
  });
  assert.strictEqual(flat(r), "The@100 Columbia's@400 lost.@1000 There@2000 are@2200 15%@2400 left.@3000");
  assert.strictEqual(r.exact, true);
});

test('Whisper: words nguyên từ kèm khoảng trắng đầu', () => {
  assert.strictEqual(flat(readWords({ text: ' This morning, all is well.', words: at([[' This', 0], [' morning,', 0.32], [' all', 1.2], [' is', 1.4], [' well.', 1.6]]) })), 'This@0 morning,@320 all@1200 is@1400 well.@1600');
});

test('words mất dấu câu: lấy lại dấu từ text để còn biết chỗ hết câu', () => {
  const r = readWords({ text: 'Hello there. How are you?', words: at([['Hello', 0], ['there', 0.5], ['How', 2], ['are', 2.2], ['you', 2.4]]) });
  assert.strictEqual(flat(r), 'Hello@0 there.@500 How@2000 are@2200 you?@2400');
});

test('whisper.cpp: words nằm trong từng câu, không có text chung', () => {
  const r = readWords({ segments: [{ start: 0, end: 1, text: ' Hi there.', words: at([[' Hi', 0], [' there', 0.4], ['.', 0.8]]) }, { start: 1, end: 2, text: ' Bye.', words: at([[' Bye.', 1]]) }] });
  assert.deepStrictEqual([flat(r), r.exact], ['Hi@0 there.@400 Bye.@1000', true]);
});

test('chữ hai bên lệch nhau: từ thì vẫn dùng, mảnh từ thì chia theo câu', () => {
  assert.strictEqual(flat(readWords({ text: 'I have twenty dollars.', words: at([['I', 0], ['have', 0.2], ['$20', 0.5]]) })), 'I@0 have@200 $20@500');
  const r = readWords({ text: 'Colombia won', segments: [{ start: 1, end: 3, text: 'Colombia won' }], words: at([['Col', 1], ['umb', 1.1], ['ia', 1.2], ['w', 2], ['on', 2.1]]) });
  assert.deepStrictEqual([flat(r), r.exact], ['Colombia@1000 won@2385', false]);
});

test('chỉ có mốc theo câu: chia theo độ dài chữ, báo là ước lượng', () => {
  const r = readWords({ text: 'aaaa bbbb cccc.', words: null, segments: [{ start: 2, end: 4, text: 'aaaa bbbb' }, { start: 10, end: 11, text: 'cccc.' }] });
  assert.deepStrictEqual([flat(r), r.exact], ['aaaa@2000 bbbb@3000 cccc.@10000', false]);
});

test('không có lời, không có mốc, dữ liệu hỏng', () => {
  assert.deepStrictEqual(readWords({ text: '' }), { words: [], exact: true });
  assert.deepStrictEqual(readWords({ text: ' ', segments: [], words: [] }).words, []);
  assert.strictEqual(readWords({ text: 'Có lời mà không có mốc' }), null);
  assert.deepStrictEqual(readWords({ segments: 'x', words: [null, { word: 'a' }] }).words, []);
  assert.strictEqual(flat(readWords({ text: '[Music] Hi - all', words: at([['[Music]', 0], ['Hi', 1], ['-', 1.2], ['all', 1.1]]) })), 'Hi@1000 all@1100');
});

test('mốc luôn tăng dần và chia được thành đoạn đọc', () => {
  const text = 'This is one full sentence for the test. And here comes another one right after it.';
  const words = text.split(' ').map((word, i) => ({ word, start: i === 5 ? 0 : i * 0.7, end: i }));
  const r = readWords({ text, words });
  assert.ok(r.words.every((w, i) => !i || w.s >= r.words[i - 1].s));
  assert.strictEqual(buildUnits(r.words, 12000).map((u) => u.en).join(' '), text);
});
