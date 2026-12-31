/* Tìm phần nội dung chính của trang */

import { normText } from '../../core/page/sentences.js';
import { toArray } from '../../core/util/array.js';
import { inExcluded, isHidden } from './visibility.js';

function hostMatches(pattern, host) {
  const p = String(pattern || '').toLowerCase();
  if (!p) return false;
  if (p.startsWith('*.')) {
    const base = p.slice(2);
    return host === base || host.endsWith('.' + base);
  }
  return host === p;
}

/**
 * Tìm rule khớp cho location hiện tại.
 * @param {Array} rules
 * @param {{host:string, pathname:string}} loc
 * @param {Document} doc
 */
export function matchRule(rules, loc, doc) {
  if (!Array.isArray(rules) || !loc) return null;
  const host = String(loc.host || loc.hostname || '').toLowerCase();
  const pathname = String(loc.pathname || '');
  let generator = '';
  try {
    const meta = doc && doc.querySelector && doc.querySelector('meta[name="generator"]');
    generator = meta ? String(meta.getAttribute('content') || '').toLowerCase() : '';
  } catch (e) {
    generator = '';
  }

  for (const rule of rules) {
    const m = rule && rule.match;
    if (!m) continue;

    let ok = true;
    if (m.host != null) {
      const hosts = toArray(m.host);
      if (!hosts.length || !hosts.some((h) => hostMatches(h, host))) ok = false;
    }
    if (ok && m.path != null) {
      try {
        if (!new RegExp(m.path).test(pathname)) ok = false;
      } catch (e) {
        ok = false;
      }
    }
    if (ok && m.generator != null) {
      if (!generator || !generator.includes(String(m.generator).toLowerCase())) ok = false;
    }
    if (ok) return rule;
  }
  return null;
}

/** Bước 1: chế độ thread — nhóm ≥ 5 con trực tiếp cùng tagName + className */
function findThreadRoot(body) {
  const bodyLen = normText(body.textContent || '').length;
  let bestRoot = null;
  let bestTotal = 0;

  for (const parent of body.querySelectorAll('*')) {
    const groups = new Map();
    for (const child of parent.children) {
      const cls = typeof child.className === 'string' ? child.className.trim() : '';
      if (!cls) continue;
      if (isHidden(child) || inExcluded(child)) continue;
      const len = normText(child.textContent || '').length;
      if (len < 40) continue;
      const key = child.tagName + '|' + cls;
      let arr = groups.get(key);
      if (!arr) {
        arr = [];
        groups.set(key, arr);
      }
      arr.push(len);
    }
    for (const arr of groups.values()) {
      if (arr.length < 5) continue;
      const total = arr.reduce((n, x) => n + x, 0);
      if (total > bestTotal) {
        bestTotal = total;
        bestRoot = parent;
      }
    }
  }

  if (bestRoot && bodyLen > 0 && bestTotal >= 0.3 * bodyLen) return bestRoot;
  return null;
}

function hasDirectP(el) {
  for (const c of el.children) if (c.tagName === 'P') return true;
  return false;
}

/** Bước 2: bài viết — chấm điểm ứng viên */
function bestArticle(doc) {
  const cands = new Set();
  try {
    for (const el of doc.querySelectorAll('article, main, [role="main"], [itemprop="articleBody"]')) {
      cands.add(el);
    }
  } catch (e) {
    /* bỏ qua */
  }
  try {
    for (const el of doc.querySelectorAll('div, section')) {
      if (hasDirectP(el)) cands.add(el);
    }
  } catch (e) {
    /* bỏ qua */
  }

  let best = null;
  for (const el of cands) {
    if (isHidden(el) || inExcluded(el)) continue;
    const text = normText(el.textContent || '');
    const textLen = text.length;
    if (!textLen) continue;
    const pCount = el.querySelectorAll('p').length;
    const commas = (text.match(/,/g) || []).length;
    let linkLen = 0;
    for (const a of el.querySelectorAll('a')) {
      linkLen += normText(a.textContent || '').length;
    }
    const linkDensity = linkLen / Math.max(textLen, 1);
    let score = textLen / 100 + 3 * pCount + commas - 50 * linkDensity;
    try {
      if (el.matches('article, main, [itemprop="articleBody"]')) score *= 1.25;
    } catch (e) {
      /* bỏ qua */
    }
    if (!best || score > best.score) best = { el, score };
  }
  return best;
}

/**
 * Tìm nội dung chính.
 * @returns {{root:Element, mode:'article'|'thread', weak:boolean}}
 */
export function detectMain(doc, rule) {
  if (!doc || !doc.body) return { root: null, mode: 'article', weak: true };

  if (rule) {
    let root = doc.body;
    if (rule.root) {
      try {
        root = doc.querySelector(rule.root) || doc.body;
      } catch (e) {
        root = doc.body;
      }
    }
    return { root, mode: 'article', weak: false };
  }

  const threadRoot = findThreadRoot(doc.body);
  if (threadRoot) return { root: threadRoot, mode: 'thread', weak: false };

  const best = bestArticle(doc);
  if (!best || best.score < 20) return { root: doc.body, mode: 'article', weak: true };
  return { root: best.el, mode: 'article', weak: false };
}
