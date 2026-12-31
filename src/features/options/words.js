/* Mục "Từ vựng": số từ, tìm, lọc và bảng các từ đã lưu */

import { shownIpa } from '../../core/speech/pronunciation.js';
import { fold, wordKey } from '../../core/util/text.js';
import { h } from '../../ui/dom.js';
import { icon } from '../../ui/icon.js';
import { createSpeak } from '../../ui/speech.js';
import { $, $$ } from '../../ui/static-page.js';
import { lozenge } from '../../ui/widgets.js';
import { editorRow } from './word-editor.js';

const FILTERS = { all: () => true, learned: (w) => w.learned, learning: (w) => !w.learned };

const tool = (name, title, onclick, extra = '') => h('button', { class: `ibtn sm ${extra}`, type: 'button', title, 'aria-label': title, onclick }, icon(name, 16));

export function createWords(ctx) {
  const { state, send, flag } = ctx;
  const speak = createSpeak(send);
  let filter = 'all', query = '';
  let editing = null; // id của từ đang sửa: dữ liệu đổi thì chờ sửa xong mới vẽ lại bảng

  const ipaOf = (w) => shownIpa(w, state.pronCache[wordKey(w.en)], state.settings.accent);

  function edit(id) { editing = id; renderList(); }

  async function toggleLearned(w) {
    const r = await send({ type: 'toggleLearned', id: w.id });
    if (r && r.ok) flag('success', r.learned ? 'Đã đánh dấu thuộc' : 'Đã chuyển về đang học');
  }
  async function remove(w) {
    if (!confirm(`Xóa từ “${w.en}”?`)) return;
    const r = await send({ type: 'removeWord', id: w.id });
    if (r && r.ok) flag('success', 'Đã xóa từ', w.en);
  }

  function row(w) {
    const speaker = h('button', { class: 'spk sm', type: 'button', title: 'Nghe phát âm (nhấn lần nữa để nghe chậm)', 'aria-label': 'Nghe phát âm', onclick: () => speak(w.en, speaker) }, icon('speaker', 13));
    const pron = [ipaOf(w), w.reading ? `đọc: ${w.reading}` : ''].filter(Boolean).join(' · ');
    return h('tr', { class: w.learned ? 'learned' : '' },
      h('td', {},
        h('div', { class: 'en-line' }, speaker, h('span', { class: 'en' }, w.en), w.pos ? lozenge(w.pos) : null),
        pron ? h('span', { class: 'ipa' }, pron) : null,
        w.note ? h('div', { class: 'note' }, w.note) : null),
      h('td', {},
        h('div', { class: 'vi' }, w.vi),
        w.example ? h('div', { class: 'ex' }, w.example) : null,
        w.example && w.exampleVi ? h('div', { class: 'exvi' }, w.exampleVi) : null),
      h('td', { class: 'num' }, `${w.correct || 0} / ${w.wrong || 0}`),
      h('td', {}, w.learned ? lozenge('Đã thuộc', 'success') : lozenge('Đang học', 'info')),
      h('td', { class: 'act' },
        tool('edit', 'Sửa', () => edit(w.id)),
        w.learned ? tool('undo', 'Học lại', () => toggleLearned(w)) : tool('check', 'Đánh dấu đã thuộc', () => toggleLearned(w)),
        tool('trash', 'Xóa', () => remove(w), 'danger')));
  }

  function renderCounts() {
    const total = state.words.length, learned = state.words.filter((w) => w.learned).length;
    const show = { '#cTotal': total, '#cLearning': total - learned, '#cLearned': learned, '#tAll': total, '#tLearning': total - learned, '#tLearned': learned };
    for (const [sel, n] of Object.entries(show)) $(sel).textContent = n;
  }

  function renderList() {
    const q = fold(query);
    const list = state.words
      .filter((w) => FILTERS[filter](w) && (!q || fold(`${w.en} ${w.vi} ${w.note || ''}`).includes(q)))
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    const any = state.words.length > 0;
    $('#empty').hidden = list.length > 0;
    $('#empty').replaceChildren(...(list.length ? [] : [
      h('div', { class: 'h3' }, any ? 'Không có từ nào khớp' : 'Chưa có từ nào'),
      h('div', {}, any ? 'Thử tìm với từ khóa khác.' : 'Bôi đen một từ trên trang web → chuột phải → “Lưu vào Vocab Lock”.')]));
    $('#tbody').replaceChildren(...list.map((w) => (w.id === editing ? editorRow(ctx, w, () => edit(null)) : row(w))));
  }

  $('#search').addEventListener('input', (e) => { query = e.target.value; renderList(); });
  $('#filter').addEventListener('click', (e) => {
    const tab = e.target.closest('.tab');
    if (!tab) return;
    filter = tab.dataset.f;
    for (const x of $$('#filter .tab')) x.classList.toggle('on', x === tab);
    renderList();
  });

  return {
    ipaOf,
    onData() {
      renderCounts();
      if (!editing) renderList();
    }
  };
}
