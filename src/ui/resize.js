/* Kéo cạnh hoặc góc để đổi cỡ một hộp position:fixed */

import { h } from './dom.js';
import { MARGIN, keepInside } from './place.js';

const MIN_W = 240, MIN_H = 140;
const EDGES = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];
const between = (v, lo, hi) => Math.max(lo, Math.min(v, hi));

/** Cỡ đi qua biến CSS: --w là chiều rộng, --h là chiều cao tối đa (nội dung ngắn thì hộp vẫn thấp) */
export function setSize(card, { w, h: height } = {}) {
  if (w) card.style.setProperty('--w', `${w}px`);
  if (height) card.style.setProperty('--h', `${height}px`);
}

/** onStart: vừa bắt đầu kéo; onEnd({ w?, h? }): chỉ có chiều vừa đổi */
export function makeResizable(card, { onStart = () => {}, onEnd = () => {} } = {}) {
  function begin(e, edge) {
    if (e.button !== 0) return;
    e.preventDefault();
    const grip = e.currentTarget, r = card.getBoundingClientRect(), size = {};
    grip.setPointerCapture(e.pointerId); // chuột ra khỏi hộp, qua iframe vẫn kéo tiếp được
    onStart();

    const move = (ev) => {
      const dx = ev.clientX - e.clientX, dy = ev.clientY - e.clientY;
      if (/e/.test(edge)) size.w = between(r.width + dx, MIN_W, window.innerWidth - MARGIN - r.left);
      if (/w/.test(edge)) {
        size.w = between(r.width - dx, MIN_W, r.right - MARGIN);
        card.style.left = `${r.right - size.w}px`;
      }
      if (/s/.test(edge)) size.h = between(r.height + dy, MIN_H, window.innerHeight - MARGIN - r.top);
      if (/n/.test(edge)) {
        size.h = between(r.height - dy, MIN_H, r.bottom - MARGIN);
        card.style.top = `${r.bottom - size.h}px`;
      }
      setSize(card, size);
      if (size.h) card.style.height = `${size.h}px`; // đang kéo thì cao đúng theo chuột, dù nội dung ngắn
      else keepInside(card); // hẹp lại thì chữ dài ra, có thể lố mép dưới
    };
    const end = () => {
      for (const [type, fn] of LISTEN) grip.removeEventListener(type, fn);
      if (size.w || size.h) onEnd(size);
    };
    const LISTEN = [['pointermove', move], ['pointerup', end], ['pointercancel', end]];
    for (const [type, fn] of LISTEN) grip.addEventListener(type, fn);
  }
  // mousedown mặc định sẽ bỏ vùng đang bôi đen trên trang
  card.append(...EDGES.map((edge) => h('div', { class: `rz ${edge}`, 'aria-hidden': 'true', onpointerdown: (e) => begin(e, edge), onmousedown: (e) => e.preventDefault() })));
}
