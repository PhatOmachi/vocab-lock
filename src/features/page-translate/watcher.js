/* Theo dõi trang trong lúc dịch: khối sắp hiện ra, nội dung mới tải thêm, chữ bị sửa, bản dịch bị gỡ, chuyển trang */

import { settled } from './article.js';
import { collectBlocks } from './blocks.js';

const SETTLE_MS = 300, HREF_MS = 1000;
const AHEAD = '0px 0px 200% 0px'; // dịch trước hai màn hình

const isOwn = (n) => n.nodeType !== 1 || !!n.closest('vl-tr');
/** Thay đổi do chính mình gây ra. Cố ý vẫn nhận việc GỠ <vl-tr> để còn gắn lại */
function isOwnChange(m) {
  const target = m.target.nodeType === 3 ? m.target.parentElement : m.target;
  if (target && target.closest && target.closest('vl-tr')) return true;
  const added = [...m.addedNodes], removed = [...m.removedNodes];
  if (!added.length && !removed.length) return true;
  return added.length > 0 && added.every(isOwn) && !removed.some(isOwn);
}

/**
 * grow: trang tải thêm nội dung (mạng xã hội, bình luận) thì dịch cả phần mới
 * onVisible(khối): cần dịch   render(khối)   onLeave(): đã sang trang khác
 */
export function createWatcher({ article, renderer, grow, maxBlocks, onVisible, onChange, onLeave }) {
  const { href } = location;
  const roots = new Set();
  let added = [], timer = null;

  const io = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      const b = isIntersecting && article.fromNode(target);
      if (!b) continue;
      io.unobserve(target);
      onVisible(b);
    }
  }, { rootMargin: AHEAD });

  const mo = new MutationObserver((list) => {
    const outside = list.filter((m) => !isOwnChange(m));
    if (!outside.length) return;
    for (const m of outside) added.push(...m.addedNodes);
    clearTimeout(timer);
    timer = setTimeout(process, SETTLE_MS);
  });
  const observeRoot = (root) => {
    if (roots.has(root)) return;
    roots.add(root);
    mo.observe(root, { childList: true, subtree: true, characterData: true });
  };

  const hrefTimer = setInterval(() => { if (location.href !== href) onLeave(); }, HREF_MS);

  /** Bắt đầu theo dõi một khối vừa thêm */
  function track(b) {
    io.observe(b.el);
    observeRoot(b.el.getRootNode());
  }

  /** Chữ gốc bị sửa tại chỗ: dịch lại đúng một lần, sửa nữa thì giữ tiếng Anh */
  function onEdited(b, text) {
    renderer.clear(b);
    b.replaced = [];
    b.edits++;
    if (b.edits > 1) {
      b.text = text;
      b.hash = article.hashOf(text);
      b.pending = false;
      b.el.removeAttribute('data-vl-pending');
      return;
    }
    article.setText(b, text);
    b.pending = true;
    b.el.setAttribute('data-vl-pending', '');
    onVisible(b);
  }

  function process() {
    for (const b of article.all()) {
      if (!b.el.isConnected) continue; // xử lý ở adoptNew
      const text = article.textOf(b.el);
      if (!text) continue;
      if (article.hashOf(text) !== b.hash) onEdited(b, text);
      else if (!b.pending && !(b.tr && b.tr.isConnected)) renderer.reattach(b);
    }
    adoptNew(added.filter((n) => n.nodeType === 1));
    added = [];
    onChange();
  }

  function adoptNew(nodes) {
    // Khối đã theo dõi mà phần tử bị framework thay -> tìm phần tử mới cùng chữ
    const gone = article.all().filter((b) => !b.el.isConnected);
    if (!nodes.length && !gone.length) return;
    for (const el of nodes.flatMap((n) => collectBlocks(n, article.rule, maxBlocks) || [])) {
      // Không tạo khối lồng nhau với khối đã theo dõi
      if (el.hasAttribute('data-vl-pt') || article.fromNode(el) || el.querySelector('[data-vl-pt]')) continue;
      const text = article.textOf(el);
      if (!text) continue;
      const i = gone.findIndex((b) => b.hash === article.hashOf(text));
      if (i >= 0) replaceElement(gone.splice(i, 1)[0], el);
      else if (grow) {
        if (article.full) break;
        const b = article.add(el);
        if (b) track(b);
      }
    }
    for (const b of gone) article.drop(b);
  }

  function replaceElement(b, el) {
    Object.assign(b, { el, tr: null, fontSize: '' });
    el.setAttribute('data-vl-pt', String(b.id));
    if (b.sentences.every(settled)) { renderer.render(b); return; }
    b.pending = true;
    el.setAttribute('data-vl-pending', '');
    io.observe(el);
  }

  observeRoot(document.documentElement);
  return {
    track,
    stop() {
      io.disconnect();
      mo.disconnect();
      clearTimeout(timer);
      clearInterval(hrefTimer);
    }
  };
}
