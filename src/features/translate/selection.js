/* Đọc chữ đang bôi đen trên trang */

import { clean, cleanLayout } from '../../core/util/text.js';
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

/** Số thứ tự của một mục trong <ol> */
function numberOf(li, ol) {
  const items = [...ol.children].filter((n) => n.localName === 'li');
  let n = ol.hasAttribute('start') ? ol.start : ol.reversed ? items.length : 1;
  for (const it of items) {
    if (it.hasAttribute('value')) n = it.value;
    if (it === li) break;
    n += ol.reversed ? -1 : 1;
  }
  return n;
}

/**
 * Trình duyệt bỏ số thứ tự và gạch đầu dòng khi đọc vùng chọn: thêm lại, để bản dịch vẫn ra danh sách.
 * Chữ chỉ có một dòng thì để nguyên (bôi đen một từ trong danh sách).
 */
export function withListMarkers(text, range) {
  const lines = text.split('\n'), flat = lines.map((l) => clean(l, Infinity));
  const root = elementOf(range.commonAncestorContainer);
  if (!root || text.length > MAX || flat.filter(Boolean).length < 2) return text;
  let from = 0;
  for (const li of root.querySelectorAll('li')) {
    if (!range.intersectsNode(li) || getComputedStyle(li).listStyleType === 'none') continue;
    const first = (li.innerText || '').split('\n').map((l) => clean(l, Infinity)).find(Boolean);
    if (!first) continue;
    // Mục đầu và mục cuối có thể chỉ được bôi đen một phần
    const cutStart = li.contains(range.startContainer), cutEnd = li.contains(range.endContainer);
    const i = flat.findIndex((l, k) => k >= from && l && (l === first || (cutStart && first.endsWith(l)) || (cutEnd && first.startsWith(l))));
    if (i < 0) continue;
    let depth = 0;
    for (let p = li.parentElement; p && p !== root && root.contains(p); p = p.parentElement) if (p.localName === 'li') depth++;
    const list = li.parentElement;
    lines[i] = `${'  '.repeat(depth)}${list && list.localName === 'ol' ? `${numberOf(li, list)}.` : '-'} ${flat[i]}`;
    from = i + 1;
  }
  return lines.join('\n');
}

/** Chữ đang bôi đen (câu gốc nếu bôi đen trên bản dịch), giữ xuống dòng và danh sách */
export function selectedText() {
  const sel = window.getSelection(), source = translatedSource(sel);
  if (source) return source;
  return (sel && sel.rangeCount ? withListMarkers(String(sel), sel.getRangeAt(0)) : '').trim();
}

/**
 * Chữ cần dịch khi trình duyệt gửi kèm `text` (menu chuột phải gộp hết thành một dòng).
 * '' = chính là vùng đang bôi đen, đọc thẳng từ trang để giữ xuống dòng
 */
export function sourceOf(text) {
  const sel = window.getSelection(), squash = (s) => String(s || '').replace(/\s+/g, '');
  return translatedSource(sel) || (squash(text) === squash(sel) ? '' : text || '');
}

/** Câu chứa chữ đang bôi đen, để AI dịch đúng ngữ cảnh */
export function selectionContext(text) {
  try {
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount || !text) return '';
    if (text.includes('\n')) text = clean(String(sel), Infinity); // so với chữ đã gộp dòng của trang, không có dấu đầu dòng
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
    const text = cleanLayout(raw, MAX);
    const rects = range.getClientRects();
    const last = rects.length ? rects[rects.length - 1] : range.getBoundingClientRect();
    return text && visible(last) ? { text, context: selectionContext(text), rect: box(last) } : null;
  } catch (e) {
    return null;
  }
}
