/* Vẽ kết quả của ô thử dịch */

import { h } from '../../ui/dom.js';

/** Phần chi tiết theo mẫu dịch: dòng "Nhãn: giá trị" thì in đậm nhãn */
const detail = (text) => h('div', { class: 't-detail' }, text.split('\n').map((l) => l.trim()).filter(Boolean).map((line) => {
  const m = line.match(/^([^:：]{1,40})[:：]\s*(.*)$/);
  return h('div', { class: 't-line' }, m ? [h('b', {}, m[1] + ':'), ' ' + m[2]] : line);
}));

const sentence = (r) => [
  h('div', { class: 't-head' }, h('div', { class: 't-big' }, r.translation || '')),
  r.detail ? detail(r.detail) : null,
  r.words && r.words.length ? h('div', { class: 't-sub' },
    h('div', { class: 't-sub-t' }, 'Từ đáng học'),
    h('div', { class: 't-words' }, r.words.map((w) => h('div', { class: 't-word' }, h('b', {}, w.en || ''), ' – ' + (w.vi || ''))))) : null
];

function word(r) {
  const meta = [r.pos, r.reading].filter(Boolean).join(' · ');
  return [
    h('div', { class: 't-head' }, h('div', { class: 't-en' }, r.text || ''), meta ? h('div', { class: 'small subtlest' }, meta) : null, h('div', { class: 't-big' }, r.vi || '')),
    r.detail ? detail(r.detail) : null,
    r.example ? h('div', { class: 't-ex' }, h('div', { class: 't-ex-en' }, r.example), r.exampleVi ? h('div', { class: 't-ex-vi' }, r.exampleVi) : null) : null
  ];
}

/** r: kết quả của lệnh aiTranslate */
export const previewNodes = (r) => (r.mode === 'sentence' ? sentence(r) : word(r)).filter(Boolean);
