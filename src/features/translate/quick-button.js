/* Nút tròn cạnh chữ vừa bôi đen, bấm để dịch */

import { h } from '../../ui/dom.js';
import { icon } from '../../ui/icon.js';

const SIZE = 30, GAP = 6, SHOW_MS = 6000;

export function createQuickButton({ host, stage }, onPick) {
  let el = null, timer = null;

  function close() {
    clearTimeout(timer);
    if (el) el.remove();
    el = null;
  }

  function open(data) {
    close();
    const { rect } = data, vw = window.innerWidth, vh = window.innerHeight;
    el = h('button', {
      class: 'qbtn', type: 'button', title: 'Dịch bằng AI', 'aria-label': 'Dịch bằng AI',
      onclick(e) {
        e.preventDefault();
        e.stopPropagation();
        close();
        onPick(data);
      }
    }, icon('sparkles', 16));
    const left = rect.right + GAP + SIZE > vw - 4 ? rect.left - SIZE - GAP : rect.right + GAP;
    el.style.left = `${Math.max(4, Math.min(left, vw - SIZE - 4))}px`;
    el.style.top = `${Math.max(4, Math.min(rect.bottom + GAP, vh - SIZE - 4))}px`;
    host.show(el);
    timer = setTimeout(close, SHOW_MS);
  }

  return stage.add({ open, close, get isOpen() { return !!el; } });
}
