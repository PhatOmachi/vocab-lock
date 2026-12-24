/* Hộp soi một câu: câu gốc, bản dịch, cặp từ, cấu trúc, ngữ pháp */

import { h } from '../../ui/dom.js';

const NO_VI = 'Chưa có bản dịch.';
const quiet = (fn) => (e) => { e.preventDefault(); e.stopPropagation(); fn(e); };

/** Ghi chữ vào phần tử, tô sáng mọi chỗ có `phrase` */
function setText(el, text, phrase = '') {
  el.textContent = '';
  const lower = text.toLowerCase(), p = phrase.toLowerCase();
  let from = 0;
  for (let i = p ? lower.indexOf(p) : -1; i >= 0; i = lower.indexOf(p, from)) {
    el.append(text.slice(from, i), h('mark', { class: 'vl-pt-hl' }, text.slice(i, i + p.length)));
    from = i + p.length;
  }
  el.append(text.slice(from));
}

const row = (label, text) => h('div', { class: 'vl-pt-pop-row' }, h('span', { class: 'vl-pt-pop-label' }, label), text);

/**
 * sentence: { en, vi }   at / total: vị trí trong các câu đã dịch (at = -1: khối của câu chưa dịch xong)
 * onGo(±1)   onSpeak()   onSave(cặp) -> { ok, status, error }
 */
export function createSentenceBox({ sentence, at, total, onGo, onSpeak, onSave }) {
  const vi = sentence.vi || NO_VI;
  const enText = h('span', { class: 'vl-pt-pop-en' }, sentence.en);
  const viText = h('div', { class: 'vl-pt-pop-row vl-pt-pop-vi' }, vi);
  const panel = h('div', { class: 'vl-pt-pop-panel' });
  const go = (label, step, ok) => h('button', { class: 'vl-pt-btn', type: 'button', disabled: !ok, onclick: quiet(() => onGo(step)) }, label);

  const highlight = (pair) => {
    setText(enText, sentence.en, pair ? pair.en : '');
    setText(viText, vi, pair ? pair.vi : '');
  };

  function chip(pair) {
    const save = h('button', {
      class: 'vl-pt-chip-plus', type: 'button', title: 'Lưu cặp từ',
      onclick: quiet(async () => {
        save.disabled = true;
        const r = await onSave(pair);
        const ok = !!(r && r.ok);
        save.disabled = ok;
        el.append(h('span', { class: 'vl-pt-chip-done' + (ok ? '' : ' vl-pt-err') },
          ok ? (r.status === 'updated' ? 'Đã cập nhật' : 'Đã lưu') : (r && r.error) || 'Lỗi'));
      })
    }, '+');
    const el = h('span', { class: 'vl-pt-chip', onmouseenter: () => highlight(pair), onmouseleave: () => highlight(null) },
      h('span', { class: 'vl-pt-chip-text' }, `${pair.en} → ${pair.vi}`), save);
    return el;
  }

  return {
    el: h('div', { class: 'vl-pt-pop', role: 'dialog' },
      h('div', { class: 'vl-pt-pop-row' }, enText,
        h('button', { class: 'vl-pt-pop-speak', type: 'button', title: 'Đọc câu (bấm lần hai để đọc chậm)', onclick: quiet(onSpeak) }, '🔊')),
      viText, panel,
      h('div', { class: 'vl-pt-pop-nav' }, go('←', -1, at > 0), h('span', { class: 'vl-pt-count' }, `${at < 0 ? '?' : at + 1}/${total}`), go('→', 1, at >= 0 && at < total - 1))),

    showLoading() { panel.replaceChildren(...['', ' w70', ' w50'].map((w) => h('div', { class: 'vl-pt-skel' + w }))); },

    showError(message, onRetry) {
      panel.replaceChildren(h('div', { class: 'vl-pt-pop-msg vl-pt-err' }, message,
        h('button', { class: 'vl-pt-pop-errbtn', type: 'button', onclick: quiet(onRetry) }, 'Thử lại')));
    },

    showAnalysis({ pairs = [], structure = '', grammar = [] }) {
      const chips = pairs.filter((x) => x && x.en && x.vi).slice(0, 8);
      const notes = grammar.filter((g) => g && (g.name || g.explain)).slice(0, 3);
      const parts = [
        chips.length ? h('div', { class: 'vl-pt-pop-chips' }, chips.map(chip)) : null,
        structure ? row('Cấu trúc:', structure) : null,
        notes.length ? h('ul', { class: 'vl-pt-pop-grammar' }, notes.map((g) =>
          h('li', {}, g.name ? h('b', {}, g.name) : null, g.name && g.explain ? ': ' : null, g.explain || null))) : null
      ].filter(Boolean);
      panel.replaceChildren(...(parts.length ? parts : [h('div', { class: 'vl-pt-pop-msg' }, 'Không có gợi ý cho câu này.')]));
    }
  };
}
