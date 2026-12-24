/* Vocab Lock – hàm thuần cho tính năng dịch nội dung chính của trang.
   Không chạm DOM khi nạp (service worker cũng importScripts file này).
   Gồm: matchRule, detectMain, collectBlocks, blockText, isVietnamese,
   splitSentences, chunk, parseBatch, hashText, stableSelector. */
var VLPT = (() => {
  const BLOCK_TAGS = 'p, li, h1, h2, h3, h4, h5, h6, blockquote, td, th, dd, dt, figcaption, summary';
  const SKIP_DEFAULT =
    'pre, code, kbd, samp, script, style, svg, math, noscript, textarea, input, select, button, [contenteditable], vl-tr, [data-vl-pt]';
  const EXCLUDE_SEL = 'nav, aside, footer, header, form, [role="navigation"], [aria-hidden="true"]';
  const ABBR = [
    'e.g.', 'i.e.', 'etc.', 'vs.', 'Mr.', 'Mrs.', 'Ms.', 'Dr.', 'St.', 'No.',
    'U.S.', 'U.K.', 'Inc.', 'Ltd.', 'Jr.', 'Sr.', 'Fig.', 'approx.'
  ];
  // Ký tự đặc trưng tiếng Việt (không đếm é è à ç ü của tiếng Pháp/Đức)
  const VN_RE =
    /[ăâđêôơưĂÂĐÊÔƠƯạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹẠẢẤẦẨẪẬẮẰẲẴẶẸẺẼẾỀỂỄỆỈỊỌỎỐỒỔỖỘỚỜỞỠỢỤỦỨỪỬỮỰỲỴỶỸ]/g;

  // Ghi nhớ bộ skip của rule cho từng khối, để blockText(el) một tham số vẫn
  // bỏ được cả rule.skip (vd .reply của Hacker News).
  const blockSkipMemo = new WeakMap();

  /** Chuẩn hoá khoảng trắng */
  function normText(s) {
    return String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  }

  function toArray(v) {
    if (v == null) return [];
    return Array.isArray(v) ? v : [v];
  }

  function countLetters(text) {
    const m = String(text || '').match(/\p{L}/gu);
    return m ? m.length : 0;
  }

  /** Phần tử ẩn — chỉ dựa vào thuộc tính inline + display/visibility, không dựa vào layout */
  function isHidden(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.hidden) return true;
    if (el.getAttribute && el.getAttribute('aria-hidden') === 'true') return true;
    const st = el.style;
    if (st && (st.display === 'none' || st.visibility === 'hidden')) return true;
    // Trình duyệt thật: bắt cả trường hợp tổ tiên bị ẩn (jsdom không có hàm này)
    if (typeof el.checkVisibility === 'function') {
      try {
        if (!el.checkVisibility({ visibilityProperty: true })) return true;
      } catch (e) {
        /* bỏ qua */
      }
    }
    try {
      const win = el.ownerDocument && el.ownerDocument.defaultView;
      const cs = win && win.getComputedStyle ? win.getComputedStyle(el) : null;
      if (cs && (cs.display === 'none' || cs.visibility === 'hidden')) return true;
    } catch (e) {
      /* bỏ qua */
    }
    return false;
  }

  /** Phần tử nằm trong vùng bị loại (nav/aside/footer/header/form/…) */
  function inExcluded(el) {
    if (!el || el.nodeType !== 1) return false;
    try {
      return !!el.closest(EXCLUDE_SEL);
    } catch (e) {
      return false;
    }
  }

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

  // ---- matchRule ----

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
  function matchRule(rules, loc, doc) {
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

  // ---- detectMain ----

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
  function detectMain(doc, rule) {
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

  // ---- blockText ----

  /**
   * Lấy chữ của khối: duyệt text node, bỏ node trong SKIP, giữ code inline dạng `x`.
   * @param {Element} el
   * @param {Object} [rule] — nếu có, dùng rule.skip; nếu không, dùng bộ skip đã ghi nhớ khi collect
   */
  function blockText(el, rule) {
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
  function collectBlocks(root, rule, max) {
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

  // ---- isVietnamese ----

  function isVietnamese(text) {
    const s = String(text || '');
    const letters = countLetters(s);
    if (!letters) return false;
    const vn = (s.match(VN_RE) || []).length;
    return vn / letters >= 0.08;
  }

  // ---- splitSentences ----

  function endsWithAbbr(seg) {
    const t = String(seg || '').trim();
    return ABBR.some((a) => t.endsWith(a));
  }

  /** Cắt câu quá 600 ký tự tại '; ' hoặc ', ' gần mốc 600 nhất */
  function cutLong(s) {
    const out = [];
    let rest = s;
    const LIMIT = 598; // chừa chỗ cho dấu phân cách để mảnh ≤ 600
    while (rest.length > 600) {
      let cut = Math.max(rest.lastIndexOf('; ', LIMIT), rest.lastIndexOf(', ', LIMIT));
      let delim = 2;
      if (cut < 1) {
        cut = rest.lastIndexOf(' ', LIMIT);
        delim = 1;
      }
      if (cut < 1) {
        cut = 600;
        delim = 0;
      }
      const piece = rest.slice(0, cut + delim).trim();
      if (piece) out.push(piece);
      rest = rest.slice(cut + delim).trim();
    }
    if (rest) out.push(rest);
    return out;
  }

  function splitSentences(text) {
    const s = normText(text || '');
    if (!s) return [];

    let segs;
    try {
      const segmenter = new Intl.Segmenter('en', { granularity: 'sentence' });
      segs = [...segmenter.segment(s)].map((x) => x.segment);
    } catch (e) {
      segs = s.match(/[^.!?]+[.!?]*/g) || [s];
    }

    // Gộp đoạn kết thúc bằng viết tắt với đoạn sau
    const merged = [];
    for (let i = 0; i < segs.length; i++) {
      let cur = segs[i];
      while (i < segs.length - 1 && endsWithAbbr(cur)) {
        cur = cur.trim() + ' ' + segs[i + 1].trim();
        i++;
      }
      merged.push(cur.trim());
    }

    const out = [];
    for (const m of merged) {
      if (!m) continue;
      for (const piece of cutLong(m)) if (piece) out.push(piece);
    }
    return out;
  }

  // ---- chunk ----

  function chunk(items, maxItems = 15, maxChars = 2500) {
    const list = Array.isArray(items) ? items : [];
    const out = [];
    let batch = [];
    let chars = 0;
    for (const it of list) {
      const len = it && typeof it.en === 'string' ? it.en.length : 0;
      if (batch.length && (batch.length >= maxItems || chars + len > maxChars)) {
        out.push(batch);
        batch = [];
        chars = 0;
      }
      batch.push(it);
      chars += len;
      if (batch.length >= maxItems) {
        out.push(batch);
        batch = [];
        chars = 0;
      }
    }
    if (batch.length) out.push(batch);
    return out;
  }

  // ---- parseBatch ----

  function cleanVi(v) {
    if (typeof v !== 'string') return '';
    return v.replace(/\s+/g, ' ').trim().slice(0, 1500);
  }

  /**
   * Phân tích kết quả batch từ AI.
   * @param {Object|Array} r — {t:[…]} hoặc mảng
   * @param {number[]} ids — id đã gửi
   */
  function parseBatch(r, ids) {
    const idList = Array.isArray(ids) ? ids.map(Number).filter((n) => Number.isInteger(n)) : [];
    const allowed = new Set(idList);

    let arr = [];
    if (Array.isArray(r)) arr = r;
    else if (r && Array.isArray(r.t)) arr = r.t;

    const t = [];
    const seen = new Set();
    for (const item of arr) {
      if (!item || typeof item !== 'object') continue;
      const id = Number(item.id);
      if (!Number.isInteger(id) || !allowed.has(id) || seen.has(id)) continue;
      const vi = cleanVi(item.vi);
      if (!vi) continue;
      seen.add(id);
      t.push({ id, vi });
    }

    const got = new Set(t.map((x) => x.id));
    const missing = idList.filter((id) => !got.has(id));
    return { t, missing };
  }

  // ---- hashText ----

  /** FNV-1a 32-bit, trả hex 8 ký tự */
  function hashText(text) {
    const s = String(text == null ? '' : text);
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(16).padStart(8, '0');
  }

  // ---- stableSelector ----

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
  function stableSelector(el) {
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

  // ---- incremental parsers for streamed model output ----

  const ROW_RE =
    /\{\s*(?:"id"\s*:\s*"?(\d+)"?\s*,\s*"vi"\s*:\s*"((?:[^"\\]|\\.)*)"|"vi"\s*:\s*"((?:[^"\\]|\\.)*)"\s*,\s*"id"\s*:\s*"?(\d+)"?)\s*\}/g;

  function decodeJsonString(raw) {
    try {
      return JSON.parse('"' + raw + '"');
    } catch (e) {
      return raw;
    }
  }

  /**
   * Tìm các object {"id":N,"vi":"..."} đã hoàn chỉnh trong text, bắt đầu từ startAt.
   * Trả về { rows: [{id, vi}], next } với next là index ngay sau object cuối cùng.
   */
  function extractRows(text, startAt) {
    const s = String(text == null ? '' : text);
    const from = startAt || 0;
    const re = new RegExp(ROW_RE.source, 'g');
    re.lastIndex = from;
    const rows = [];
    let next = from;
    let m;
    while ((m = re.exec(s))) {
      const id = Number(m[1] != null ? m[1] : m[4]);
      const vi = decodeJsonString(m[2] != null ? m[2] : m[3]);
      next = re.lastIndex;
      if (typeof vi === 'string' && vi.trim()) rows.push({ id, vi });
    }
    return { rows, next };
  }

  /**
   * Vớt các dòng {"id":N,"vi":"..."} từ câu trả lời có JSON hỏng (ngoặc kép không thoát, xuống dòng thô, đứt giữa chừng).
   * Trả về [{id, vi}]; dòng chưa đóng thì bỏ.
   */
  function looseRows(text) {
    const re = /\{\s*"id"\s*:\s*"?(\d+)"?\s*,\s*"vi"\s*:\s*"([\s\S]*?)"\s*\}(?=\s*(?:[,\]{}]|$))/g;
    return [...String(text == null ? '' : text).matchAll(re)].map((m) => {
      let vi;
      try { vi = JSON.parse('"' + m[2] + '"'); } catch (e) { vi = m[2].replace(/\\[nrt]/g, ' ').replace(/\\(.)/g, '$1').replace(/\s+/g, ' '); }
      return { id: Number(m[1]), vi };
    });
  }

  /**
   * Lấy giá trị string (có thể chưa đóng) của lần xuất hiện đầu tiên "key":"..." trong text.
   * Trả về '' nếu chưa thấy key. Bỏ escape đuôi dở dang (\ hoặc \uXXX).
   */
  function partialString(text, key) {
    const s = String(text == null ? '' : text);
    const k = String(key == null ? '' : key).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const open = new RegExp('"' + k + '"\\s*:\\s*"');
    const found = open.exec(s);
    if (!found) return '';
    let i = found.index + found[0].length;
    let raw = '';
    while (i < s.length) {
      const ch = s[i];
      if (ch === '"') break;
      if (ch === '\\') {
        if (i + 1 >= s.length) break;
        const esc = s[i + 1];
        if (esc === 'u') {
          const hex = s.slice(i + 2, i + 6);
          if (!/^[0-9a-fA-F]{4}$/.test(hex)) break;
          raw += '\\u' + hex;
          i += 6;
          continue;
        }
        raw += '\\' + esc;
        i += 2;
        continue;
      }
      raw += ch;
      i += 1;
    }
    return decodeJsonString(raw);
  }

  return {
    matchRule,
    detectMain,
    collectBlocks,
    blockText,
    isVietnamese,
    splitSentences,
    chunk,
    parseBatch,
    extractRows,
    looseRows,
    partialString,
    hashText,
    stableSelector,
    SKIP_DEFAULT,
    BLOCK_TAGS
  };
})();
