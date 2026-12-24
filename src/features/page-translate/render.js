/* Chèn bản dịch vào khối: <vl-tr> chứa các câu <vl-s>, giữ nguyên chữ gốc của trang */

import { h } from '../../ui/dom.js';
import { settled } from './article.js';

const REATTACH_MAX = 5; // mỗi phút; trang cứ gỡ bản dịch hoài thì thôi, để tiếng Anh

/** <a> chứa từ 80% chữ của khối trở lên (tiêu đề bài trên Hacker News, Reddit...) */
function mainLink(el, textLen) {
  let best = null, bestLen = 0;
  for (const a of el.querySelectorAll('a[href]')) {
    if (a.closest('vl-tr')) continue;
    const n = (a.textContent || '').replace(/\s+/g, ' ').trim().length;
    if (n > bestLen) { best = a; bestLen = n; }
  }
  return best && textLen > 0 && bestLen / textLen >= 0.8 ? best : null;
}

/** getMode(): 'a' | 'b'; onRender(tr, khối, nằm trong link) */
export function createRenderer({ style, getMode, onRender }) {
  /** Cỡ chữ gốc, đo TRƯỚC khi đặt data-vl-mode="a" (chế độ đó giấu chữ gốc bằng font-size: 0) */
  function measure(b) {
    if (b.fontSize) return;
    if (b.el.getAttribute('data-vl-mode') === 'a') b.el.removeAttribute('data-vl-mode');
    b.fontSize = getComputedStyle(b.el).fontSize;
  }

  function render(b) {
    const { el } = b;
    if (!el.isConnected) return;
    measure(b);
    if (b.fontSize) el.style.setProperty('--vl-fs', b.fontSize);
    if (b.tr) b.tr.remove();

    const text = b.sentences.flatMap((s, i) => [i ? ' ' : null,
      h('vl-s', { 'data-sid': s.sid, 'data-en': s.en, 'data-vl-fail': s.state === 'fail' }, s.state === 'done' && s.vi ? s.vi : s.en)]);
    const link = mainLink(el, b.text.length);
    b.tr = h('vl-tr', { 'data-vl-pt-tr': b.id },
      link ? h('a', { href: link.getAttribute('href'), target: link.getAttribute('target') || null, rel: link.getAttribute('rel') || null }, text) : text);
    onRender(b.tr, b, !!link || !!el.closest('a'));
    el.appendChild(b.tr);
    el.removeAttribute('data-vl-pending');
    el.setAttribute('data-vl-mode', getMode());
    b.pending = !b.sentences.every(settled); // câu hiện dần: khối chỉ xong khi mọi câu đã xong
    style.adopt(el.getRootNode());
  }

  return {
    render,
    /** Trang vừa gỡ bản dịch: gắn lại từ bộ nhớ, không gọi AI lại */
    reattach(b) {
      if (!b.el.isConnected || !b.sentences.every(settled)) return;
      const now = Date.now();
      b.replaced = b.replaced.filter((t) => now - t < 60000);
      if (b.replaced.length >= REATTACH_MAX) { b.el.removeAttribute('data-vl-mode'); return; }
      b.replaced.push(now);
      render(b);
    },
    /** Bỏ bản dịch nhưng vẫn theo dõi khối */
    clear(b) {
      if (b.tr) b.tr.remove();
      b.tr = null;
      b.el.removeAttribute('data-vl-mode');
    },
    /** Trả phần tử về nguyên trạng */
    restore(b) {
      this.clear(b);
      b.el.removeAttribute('data-vl-pending');
      b.el.removeAttribute('data-vl-pt');
      if (b.fontSize) b.el.style.removeProperty('--vl-fs');
    },
    showMode(b, mode) { if (!b.pending && b.tr && b.el.isConnected) b.el.setAttribute('data-vl-mode', mode); }
  };
}
