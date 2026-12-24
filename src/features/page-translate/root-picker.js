/* Người dùng tự chỉ vào vùng nội dung chính trên trang */

import { h } from '../../ui/dom.js';

const NEVER = /^(HTML|HEAD|SCRIPT|STYLE|LINK|META|TITLE)$/;
const CONTAINER = /^(DIV|SECTION|ARTICLE|MAIN|UL|OL|TABLE|P|BODY)$/;

/** Phần tử hợp lý nhất trong các phần tử dưới con trỏ (từ trong ra ngoài) */
function bestRoot(els) {
  const list = els.filter((el) => !NEVER.test(el.tagName) && !el.closest('vocab-lock-pt, vocab-lock-ui, vl-tr'));
  const tag = (name) => list.find((el) => el.tagName === name);
  return tag('ARTICLE') || tag('MAIN') || tag('SECTION')
    || list.find((el) => el.tagName === 'DIV' && (el.querySelector('p,article,section,li') || el.childElementCount >= 2))
    || list.find((el) => CONTAINER.test(el.tagName)) || list[0] || null;
}

/** onPick(phần tử); onCancel() khi bấm chuột phải hoặc gọi cancel() */
export function openRootPicker(host, { onPick, onCancel }) {
  let current = null;
  const rect = h('div', { class: 'vl-pt-pick-rect' });
  const quiet = (fn) => (e) => { e.preventDefault(); e.stopPropagation(); fn(); };
  const close = () => layer.remove();
  const cancel = () => { close(); onCancel(); };

  const layer = h('div', {
    class: 'vl-pt-pick',
    onmousemove(e) {
      current = bestRoot(document.elementsFromPoint(e.clientX, e.clientY));
      if (!current) { rect.style.display = 'none'; return; }
      const r = current.getBoundingClientRect();
      Object.assign(rect.style, { display: 'block', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    },
    onclick: quiet(() => { if (current) { close(); onPick(current); } }),
    oncontextmenu: quiet(cancel)
  }, rect, h('div', { class: 'vl-pt-pick-hint' }, 'Chọn vùng nội dung chính · Esc hoặc chuột phải để huỷ'));

  host.show(layer);
  return { close, cancel };
}
