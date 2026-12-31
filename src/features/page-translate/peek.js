/* Giữ Shift khi rê chuột trên một khối (chế độ chỉ tiếng Việt) để xem chữ gốc */

import { isTyping } from '../../ui/dom.js';

/** Trả hàm ngừng nghe phím */
export function listenPeek({ article, getMode }) {
  let block = null;
  const set = (b, mode) => { if (b && b.tr && !b.pending) b.el.setAttribute('data-vl-mode', mode); };
  const unpeek = () => { if (block && block.el.getAttribute('data-vl-mode') === 'peek') set(block, getMode()); };
  const enter = (b) => { if (b !== block) { unpeek(); block = b; } };

  const listeners = {
    mouseover: (e) => enter(article.fromPath(e.composedPath())),
    mouseout: (e) => enter(article.fromNode(e.relatedTarget)),
    keydown: (e) => { if (e.key === 'Shift' && !e.repeat && !isTyping(e.target) && getMode() === 'a') set(block, 'peek'); },
    keyup: (e) => { if (e.key === 'Shift') set(block, getMode()); }
  };
  for (const [type, fn] of Object.entries(listeners)) document.addEventListener(type, fn, true);
  return () => { for (const [type, fn] of Object.entries(listeners)) document.removeEventListener(type, fn, true); };
}
