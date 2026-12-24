/* Khung "Giải thích thêm" bằng AI */

import { h } from './dom.js';
import { icon } from './icon.js';
import { btn, message } from './widgets.js';

const head = () => h('div', { class: 'xhead' }, icon('sparkles', 16), 'Giải thích thêm');
const section = (label, ...kids) => h('div', { class: 'xsect' }, h('div', { class: 'xlbl' }, label), ...kids);

function details(r) {
  const out = [];
  const list = (label, items) => {
    if (Array.isArray(items) && items.length) out.push(section(label, h('ul', {}, items.map((x) => h('li', {}, String(x))))));
  };
  if (r.nuance) out.push(h('div', { class: 'xsect' }, r.nuance));
  list('Cụm từ hay đi kèm', r.collocations);
  list('Từ gần nghĩa', r.synonyms);
  if (r.mistakes) out.push(section('Lỗi thường gặp', h('div', {}, r.mistakes)));
  const examples = (Array.isArray(r.examples) ? r.examples : []).filter((ex) => ex && (ex.en || ex.vi));
  if (examples.length) out.push(section('Ví dụ', examples.map((ex) => h('div', { class: 'xex' }, ex.en || '', ex.vi ? h('span', { class: 'vi' }, ex.vi) : null))));
  return out.length ? out : [h('div', { class: 'xsect' }, 'Không có thêm gì để giải thích.')];
}

/**
 * Nút mở khung giải thích ở cuối `container`.
 * question(): { en, vi, context }; onResize: chiều cao vừa đổi; onStart / isStale: tuỳ nơi dùng
 */
export function explainBtn({ send, session }, container, question, { onStart = () => {}, onResize = () => {}, isStale = () => false } = {}) {
  const b = btn('Giải thích thêm', { kind: 'discovery', icon: 'sparkles' });
  let panel = null;
  b.addEventListener('click', async () => {
    if (isStale()) return;
    onStart();
    b.disabled = true;
    if (panel) panel.remove();
    const mine = panel = h('div', { class: 'xpanel' }, head(), message('ai', `${session.aiName} đang giải thích…`, { loading: true }));
    container.append(mine);
    onResize();
    const r = await send({ type: 'aiExplain', ...question() });
    if (!mine.isConnected || isStale()) return;
    mine.replaceChildren(head(), ...(r && r.ok ? details(r) : [message('error', (r && r.error) || `Không giải thích được bằng ${session.aiName}.`)]));
    b.disabled = false;
    onResize();
  });
  return b;
}
