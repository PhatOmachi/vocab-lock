/* Đọc chữ đang bôi đen trên trang */

import { clean } from '../../core/util/text.js';
import { inEditable } from '../../ui/dom.js';

const MAX = 1000;
const elementOf = (n) => (n && n.nodeType === 1 ? n : n && n.parentElement);
const box = (r) => ({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
const visible = (r) => !!r && !!(r.width || r.height);

/** Vùng chọn nằm trên chữ đã dịch của tính năng dịch trang -> câu tiếng Anh gốc, không thì null */
function translatedSource(sel) {
  if (!sel || !sel.rangeCount || sel.isCollapsed) return null;
  const range = sel.getRangeAt(0), at = elementOf(range.commonAncestorContainer);
  const scope = at && (at.closest('vl-tr') || at.closest('vl-s'));
  if (!scope) return null;
  const list = scope.matches('vl-s') ? [scope] : [...scope.querySelectorAll('vl-s')].filter((s) => range.intersectsNode(s));
  return list.map((s) => s.getAttribute('data-en') || '').filter(Boolean).join(' ') || null;
}

/** Chữ đang bôi đen (câu gốc nếu bôi đen trên bản dịch) */
export function selectedText() {
  const sel = window.getSelection();
  return (translatedSource(sel) || String(sel || '')).trim();
}
export const selectedSource = () => translatedSource(window.getSelection());

/** Câu chứa chữ đang bôi đen, để AI dịch đúng ngữ cảnh */
export function selectionContext(text) {
  try {
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount || !text) return '';
    let el = elementOf(sel.getRangeAt(0).commonAncestorContainer), ctx = '';
    for (let i = 0; i < 5 && el; i++, el = el.parentElement) {
      ctx = clean(el.innerText || el.textContent || '', Infinity);
      if (ctx.length > text.length + 15) break;
    }
    const i = ctx.toLowerCase().indexOf(text.toLowerCase());
    if (i < 0) return clean(ctx, 300);
    const before = ctx.slice(0, i);
    const s = Math.max(before.lastIndexOf('. '), before.lastIndexOf('! '), before.lastIndexOf('? '));
    const e = ctx.slice(i + text.length).search(/[.!?](\s|$)/);
    const out = ctx.slice(s < 0 ? 0 : s + 2, e < 0 ? ctx.length : i + text.length + e + 1).trim();
    return clean(out.length > 300 ? ctx.slice(Math.max(0, i - 140), i + text.length + 140) : out, 300);
  } catch (e) {
    return '';
  }
}

/** Khung bao quanh vùng đang bôi đen (null nếu không có) */
export function selectionRect() {
  const sel = window.getSelection();
  if (!sel || !sel.rangeCount || sel.isCollapsed) return null;
  const r = sel.getRangeAt(0).getBoundingClientRect();
  return visible(r) ? box(r) : null;
}

/**
 * Vùng đang bôi đen để dịch: { text, context, rect }, null nếu không dùng được.
 * Bỏ qua chữ trong giao diện của mình và trong ô nhập (bôi đen để sửa chữ, không phải để dịch).
 */
export function readSelection(isOurs) {
  try {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
    const range = sel.getRangeAt(0), node = range.commonAncestorContainer;
    if (isOurs(node) || inEditable(node)) return null;
    const raw = selectedText();
    if (!raw || raw.length > MAX) return null;
    const text = clean(raw, MAX);
    const rects = range.getClientRects();
    const last = rects.length ? rects[rects.length - 1] : range.getBoundingClientRect();
    return text && visible(last) ? { text, context: selectionContext(text), rect: box(last) } : null;
  } catch (e) {
    return null;
  }
}
