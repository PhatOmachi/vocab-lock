/* Nội dung từng kiểu câu hỏi trên màn hình khóa. Thêm kiểu mới: thêm một mục ở đây và trong core/quiz/modes.js.

   answer    cách trả lời: 'text' (gõ), 'choice' (chọn), 'speak' (nói)
   sound     có dòng phát âm dưới từ (không để ở kiểu mà âm thanh làm lộ đáp án)
   card(q)   thẻ câu hỏi; q = { word, data (dữ liệu kèm câu hỏi), pron }
   Riêng kiểu gõ: label, placeholder, lang (tiếng của câu trả lời), targets(q) các đáp án để gợi ý,
   isRight(chữ đã gõ, q, settings), aiGrade = không khớp thì nhờ AI chấm, onAttempt(số lần sai, q) */

import { checkEnglish, checkMeaning, meanings } from '../../core/words/grading.js';
import { h } from '../../ui/dom.js';
import { lozenge } from '../../ui/widgets.js';

const prompt = (text) => h('div', { class: 'prompt' }, text);
const wordCard = (...kids) => h('div', { class: 'wordcard' }, ...kids);
const posLine = (w) => (w.pos ? h('div', { class: 'meta' }, lozenge(w.pos)) : null);

function splitCloze({ sentence, answer }) {
  const i = sentence.toLowerCase().indexOf(answer.toLowerCase());
  return i < 0 ? [sentence, ''] : [sentence.slice(0, i), sentence.slice(i + answer.length)];
}

const typeEnglish = { answer: 'text', placeholder: 'Gõ từ tiếng Anh…', lang: 'en' };

export const QUESTIONS = {
  meaning: {
    answer: 'text', sound: true, aiGrade: true,
    label: 'Nghĩa tiếng Việt', placeholder: 'Gõ nghĩa tiếng Việt…', lang: 'vi',
    // Không hiện ghi chú lúc đang hỏi: thường chứa câu ví dụ kèm nghĩa → lộ đáp án
    card: ({ word, pron }) => wordCard(prompt('Nghĩa tiếng Việt của từ này là gì?'), h('div', { class: 'word' }, word.en), pron.row, posLine(word)),
    // Gợi ý TẤT CẢ các nghĩa đã lưu (gõ đúng 1 trong số đó là được), không chỉ nghĩa đầu
    targets: ({ word }) => (meanings(word.vi).length ? meanings(word.vi) : [word.vi]),
    isRight: (text, { word }, settings) => checkMeaning(text, word.vi, settings.ignoreAccents)
  },

  reverse: {
    ...typeEnglish, label: 'Từ tiếng Anh',
    card: ({ word }) => wordCard(prompt('Từ tiếng Anh nào có nghĩa là'), h('div', { class: 'word vi' }, word.vi), posLine(word)),
    targets: ({ word }) => [word.en],
    isRight: (text, { word }) => checkEnglish(text, [word.en])
  },

  cloze: {
    ...typeEnglish, label: 'Từ còn thiếu',
    usable: ({ data }) => !!(data.cloze && data.cloze.sentence),
    badge: ({ data }) => (data.cloze.ai ? 'AI' : ''),
    card(q) {
      const [before, after] = splitCloze(q.data.cloze);
      q.trans = h('div', { class: 'trans' });
      return wordCard(prompt('Điền từ còn thiếu vào chỗ trống'),
        h('div', { class: 'sentence' }, before, h('span', { class: 'blank', 'aria-label': 'chỗ trống' }), after),
        h('div', { class: 'meta' }, 'Nghĩa của từ cần điền:', h('b', {}, meanings(q.word.vi).join(', ') || q.word.vi)),
        q.trans);
    },
    onAttempt(n, { trans, data }) { if (n >= 1 && data.cloze.vi) trans.textContent = `“${data.cloze.vi}”`; },
    targets: ({ data }) => [data.cloze.answer],
    isRight: (text, { word, data }) => checkEnglish(text, [data.cloze.answer, word.en])
  },

  choice: {
    answer: 'choice', sound: true,
    usable: ({ data }) => Array.isArray(data.choices),
    card: ({ word, pron }) => wordCard(prompt('Chọn nghĩa đúng của từ'), h('div', { class: 'word' }, word.en), pron.row, posLine(word))
  },

  speak: {
    answer: 'speak', sound: true,
    card: ({ word, pron }) => wordCard(prompt('Đọc to từ này'), h('div', { class: 'word' }, word.en), pron.row,
      h('div', { class: 'meta' }, meanings(word.vi).join(', ')))
  }
};

/** Kiểu câu hỏi dùng được với dữ liệu đang có; thiếu dữ liệu thì về hỏi nghĩa */
export function questionOf(mode, q) {
  const id = QUESTIONS[mode] && (!QUESTIONS[mode].usable || QUESTIONS[mode].usable(q)) ? mode : 'meaning';
  return { id, ...QUESTIONS[id] };
}
