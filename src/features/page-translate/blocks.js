/* Tìm các khối chữ cần dịch và lấy chữ của chúng */

import { countLetters, isVietnamese, normText } from '../../core/page/sentences.js';
import { toArray } from '../../core/util/array.js';
import { isHidden } from './visibility.js';

export const BLOCK_TAGS = 'p, li, h1, h2, h3, h4, h5, h6, blockquote, td, th, dd, dt, figcaption, summary';
export const SKIP_DEFAULT =
  'pre, code, kbd, samp, script, style, svg, math, noscript, textarea, input, select, button, [contenteditable], vl-tr, [data-vl-pt]';

// Ghi nhớ bộ skip của rule cho từng khối, để blockText(el) một tham số vẫn
// bỏ được cả rule.skip (vd .reply của Hacker News).
const blockSkipMemo = new WeakMap();

/** Một phần tử "khối" theo nghĩa của tính năng */
function isBlockEl(el, blockSel) {
  if (!el || el.nodeType !== 1) return false;
  try {
    return el.matches(blockSel);
  } catch (e) {
    return false;
  }
}

function combinedBlockSel(rule) {
  const extra = rule && rule.blocks ? toArray(rule.blocks) : [];
  return [BLOCK_TAGS].concat(extra).join(', ');
}

function combinedSkipSel(rule) {
  const extra = rule && rule.skip ? toArray(rule.skip) : [];
  return [SKIP_DEFAULT].concat(extra).join(', ');
}

/**
 * Lấy chữ của khối: duyệt text node, bỏ node trong SKIP, giữ code inline dạng `x`.
 * @param {Element} el
 * @param {Object} [rule] — nếu có, dùng rule.skip; nếu không, dùng bộ skip đã ghi nhớ khi collect
 */
export function blockText(el, rule) {
  if (!el || el.nodeType !== 1) return '';
  const skipSel = rule ? combinedSkipSel(rule) : blockSkipMemo.get(el) || SKIP_DEFAULT;
  const doc = el.ownerDocument;
  if (!doc || !doc.createTreeWalker) return normText(el.textContent || '');

  const parts = [];
  let walker;
  try {
    walker = doc.createTreeWalker(el, 4 /* SHOW_TEXT */, null);
  } catch (e) {
    return normText(el.textContent || '');
  }

  let node;
  while ((node = walker.nextNode())) {
    const raw = node.nodeValue || '';
    if (!raw) continue;
    const parent = node.parentElement;
    let skipEl = null;
    if (parent) {
      try {
        skipEl = parent.closest(skipSel);
      } catch (e) {
        skipEl = null;
      }
    }
    const insideSkip = skipEl && skipEl !== el && el.contains(skipEl);
    if (insideSkip) {
      // Code inline nằm trong khối vẫn thuộc khối, bọc `…` để prompt giữ nguyên; bỏ code trong pre.
      if (skipEl.tagName === 'CODE' && !skipEl.closest('pre')) {
        const t = normText(raw);
        if (t) parts.push('`' + t + '`');
      }
      continue;
    }
    parts.push(raw);
  }
  return normText(parts.join(''));
}

// ---- collectBlocks ----

/**
 * Thu các khối sâu nhất trong root, đã lọc SKIP/VN/<30 chữ cái.
 * @returns {Element[]}
 */
export function collectBlocks(root, rule, max) {
  const limit = max == null ? 300 : Math.max(0, Math.floor(max));
  const out = [];
  if (!root || root.nodeType !== 1 || limit === 0) return out;

  const blockSel = combinedBlockSel(rule);
  const skipSel = combinedSkipSel(rule);

  const consider = (el) => {
    if (!el || el.nodeType !== 1 || out.length >= limit) return;
    if (!isBlockEl(el, blockSel)) return;
    // chỉ lấy khối sâu nhất (không có khối con)
    try {
      if (el.querySelector(blockSel)) return;
    } catch (e) {
      /* bỏ qua */
    }
    // bỏ khối nằm trong hoặc là vùng skip
    try {
      if (el.closest(skipSel)) return;
    } catch (e) {
      /* bỏ qua */
    }
    if (isHidden(el)) return;
    const text = blockText(el, rule);
    if (!text) return;
    if (countLetters(text) < 30) return;
    if (isVietnamese(text)) return;
    blockSkipMemo.set(el, skipSel);
    out.push(el);
  };

  const walk = (parent) => {
    for (const child of parent.children) {
      if (out.length >= limit) return;
      consider(child);
      if (rule && rule.shadow && child.shadowRoot) walk(child.shadowRoot);
      walk(child);
    }
  };

  consider(root);
  walk(root);
  return out;
}
