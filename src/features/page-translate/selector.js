/* Selector ổn định để nhớ vùng nội dung người dùng đã chọn */

function isHashedClass(c) {
  if (!c) return true;
  if (/^(css|sc|jsx|_)[-_]?[a-z0-9]{4,}$/i.test(c)) return true;
  if (/\d{4,}/.test(c)) return true;
  return false;
}

function cssEscape(value, el) {
  const win = el && el.ownerDocument && el.ownerDocument.defaultView;
  const CSS = win && win.CSS;
  if (CSS && typeof CSS.escape === 'function') return CSS.escape(String(value));
  return String(value).replace(/[^a-zA-Z0-9_-]/g, (m) => '\\' + m);
}

function attrValue(value) {
  return String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function segmentFor(el) {
  const id = el.getAttribute && el.getAttribute('id');
  if (id && !/\d{4,}/.test(id)) return '#' + cssEscape(id, el);

  const testid = el.getAttribute && el.getAttribute('data-testid');
  if (testid) return '[data-testid="' + attrValue(testid) + '"]';

  const itemprop = el.getAttribute && el.getAttribute('itemprop');
  if (itemprop) return '[itemprop="' + attrValue(itemprop) + '"]';

  let seg = el.tagName.toLowerCase();
  const rawCls = typeof el.className === 'string' ? el.className.trim() : '';
  const cls = rawCls ? rawCls.split(/\s+/).filter((c) => c && !isHashedClass(c)) : [];
  if (cls.length) seg += '.' + cls.map((c) => cssEscape(c, el)).join('.');
  return seg;
}

function isUnique(sel, doc) {
  try {
    return doc.querySelectorAll(sel).length === 1;
  } catch (e) {
    return false;
  }
}

/**
 * Sinh selector ổn định (tối đa 4 cấp) khớp đúng 1 phần tử, hoặc null.
 */
export function stableSelector(el) {
  if (!el || el.nodeType !== 1) return null;
  const doc = el.ownerDocument;
  if (!doc) return null;
  if (el === doc.body || el === doc.documentElement) return null;

  const parts = [];
  let cur = el;
  for (let depth = 0; depth < 4 && cur && cur.nodeType === 1; depth++) {
    const seg = segmentFor(cur);
    if (!seg) return null;
    parts.unshift(seg);
    const sel = parts.join(' > ');
    if (isUnique(sel, doc)) return sel;
    if (cur === doc.body || cur === doc.documentElement) break;
    cur = cur.parentElement;
  }

  const sel = parts.join(' > ');
  return isUnique(sel, doc) ? sel : null;
}
