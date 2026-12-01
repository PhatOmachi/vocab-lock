/* Vocab Lock – dịch nội dung chính của trang: điều phối + UI (task P3, mốc M1) */
(() => {
  // Chỉ chạy ở top frame; nếu đã có instance thì không nạp lại.
  if (window.top !== window || window.__vlPT) return;

  const RID = (() => { try { return chrome.runtime.id; } catch (e) { return ''; } })();
  const TEARDOWN_EVT = 'vocab-lock-teardown-' + RID;
  const ESC_EVT = 'vl-pt-esc-' + RID;

  // Sự kiện phát sinh bên trong UI của mình thì không cho lọt ra trang
  // (mẫu content.js:14-16, tránh phím tắt của Reddit/X...).
  const STOP_INSIDE = ['keydown', 'keyup', 'keypress', 'beforeinput', 'input', 'paste', 'cut', 'copy',
    'wheel', 'mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu',
    'pointerdown', 'pointerup', 'touchstart', 'touchmove', 'touchend', 'focusin', 'focusout'];

  const DEFAULTS = { pageTrMode: 'a', pageTrMaxBlocks: 300 };

  // ===== Trạng thái =====
  const S = {
    on: false,          // đang bật (kể cả lúc đang chọn khung)
    starting: false,    // đang chạy start() (bất đồng bộ)
    gen: 0,             // số phiên, tăng mỗi lần start/remove để bỏ kết quả lô cũ
    settings: { ...DEFAULTS },
    rule: null,         // rule đang dùng
    mode: 'a',          // 'a' | 'b'
    modeType: 'article',// 'article' | 'thread'
    weak: false,
    root: null,         // phần tử gốc chứa nội dung chính
    maxBlocks: 300,

    blocks: new Map(),  // id -> { id, el, hash, text, sentences:[], tr, pending, replaceCount, reapply }
    sentById: new Map(),// sid -> { sid, en, vi, state, retry, block }
    nextBlockId: 1,
    nextSid: 1,

    queue: [],          // sid đang chờ dịch
    inFlight: 0,        // số lô đang bay (tối đa 2)
    paused: false,
    stopped: false,
    backoffUntil: 0,
    quota: 0,
    backoffTimer: 0,
    pumpTimer: 0,

    io: null,
    mo: null,
    debounceTimer: 0,
    pollTimer: 0,
    href: '',

    sheet: null,        // CSSStyleSheet dùng chung cho các root
    adopted: new Set(), // root đã gắn sheet
    styles: [],         // <style data-vl-pt-style> dự phòng -> { root, el }

    host: null,         // <vocab-lock-pt id="vl-pt-host">
    shadow: null,       // shadow root (closed)
    bar: null,          // các phần tử thanh công cụ
    picker: null,       // lớp chọn khung đang mở
    pickReturn: null,   // khung cũ để quay lại nếu huỷ "Chọn vùng khác"
    hoverBlock: null,   // khối đang hover (cho Shift)

    quizHidden: false,
    quizWasPaused: false
  };

  /* ===== CSS ===== */
  // CSS cố định theo spec (mục "Quy tắc vàng") + style cho thanh công cụ trong shadow.
  const PT_CSS = `
vl-tr { display: block; font: inherit; color: inherit; margin-top: .35em; }
vl-s  { display: inline; }
[data-vl-mode="b"] > vl-tr { font-size: .95em; opacity: .85; border-left: 2px solid #8fb8ff; padding-left: .5em; }
[data-vl-mode="a"] { font-size: 0 !important; }
[data-vl-mode="a"] > :not(vl-tr) { display: none !important; }
[data-vl-mode="a"] > vl-tr { font-size: var(--vl-fs, 1rem) !important; margin-top: 0; }
[data-vl-mode="a"]::before, [data-vl-mode="a"]::after { display: none !important; }
[data-vl-mode="peek"] > vl-tr { display: none !important; }
[data-vl-pending] { opacity: .6; }
vl-s:hover { text-decoration: underline dotted; cursor: pointer; }
vl-s[data-vl-fail] { text-decoration: underline wavy #d9534f; }

/* Thanh công cụ (chỉ sống trong shadow root của #vl-pt-host) */
:host { all: initial; }
.vl-pt-bar { position: fixed; right: 16px; bottom: 16px; pointer-events: auto;
  display: flex; flex-wrap: wrap; align-items: center; gap: 6px; max-width: min(560px, calc(100vw - 32px));
  padding: 8px 10px; border-radius: 10px; background: #fff; color: #172b4d;
  font: 13px/1.4 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
  box-shadow: 0 4px 18px rgba(9, 30, 66, .28), 0 0 0 1px rgba(9, 30, 66, .12); }
.vl-pt-bar[hidden] { display: none !important; }
.vl-pt-btn { pointer-events: auto; cursor: pointer; border: 1px solid #8590a2; background: #fff;
  color: #172b4d; border-radius: 6px; padding: 3px 9px; font: inherit; line-height: 1.3; }
.vl-pt-btn:hover { background: #f1f2f4; }
.vl-pt-btn[data-on="1"] { background: #0c66e4; border-color: #0c66e4; color: #fff; }
.vl-pt-btn.vl-pt-danger { color: #ae2e24; border-color: #c9372c; }
.vl-pt-count { opacity: .75; white-space: nowrap; }
.vl-pt-msg { flex-basis: 100%; color: #44546f; white-space: normal; }
.vl-pt-msg.vl-pt-err { color: #ae2e24; }
.vl-pt-msg:empty { display: none; }

/* Lớp chọn khung */
.vl-pt-pick { position: fixed; inset: 0; pointer-events: auto; cursor: crosshair; background: rgba(9, 30, 66, .06); }
.vl-pt-pick-rect { position: fixed; display: none; pointer-events: none;
  border: 2px solid #0c66e4; background: rgba(12, 102, 228, .12); border-radius: 3px; }
.vl-pt-pick-hint { position: fixed; left: 50%; top: 16px; transform: translateX(-50%);
  pointer-events: none; background: #172b4d; color: #fff; padding: 7px 14px; border-radius: 8px;
  font: 13px/1.4 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
  box-shadow: 0 4px 18px rgba(9, 30, 66, .3); }
`;

  /* ===== Tiện ích lưu trữ / settings ===== */
  function storageGet(keys) {
    return new Promise((resolve) => {
      try {
        chrome.storage.local.get(keys, (o) => resolve(o || {}));
      } catch (e) { resolve({}); }
    });
  }

  function normSettings(raw) {
    const s = Object.assign({}, DEFAULTS, raw || {});
    if (s.pageTrMode !== 'b') s.pageTrMode = 'a';
    s.pageTrMaxBlocks = Math.max(1, Number(s.pageTrMaxBlocks) || DEFAULTS.pageTrMaxBlocks);
    return s;
  }

  async function readSettings() {
    const o = await storageGet(['settings']);
    try {
      if (window.VL && typeof VL.normSettings === 'function') return VL.normSettings(o.settings || {});
    } catch (e) { /* dùng bản rút gọn bên dưới */ }
    return normSettings(o.settings);
  }

  async function readPageRules() {
    const o = await storageGet(['pageRules']);
    return Array.isArray(o.pageRules) ? o.pageRules : [];
  }

  // Lưu chế độ A/B bằng đọc–sửa–ghi để không đè cài đặt khác.
  function saveMode(mode) {
    try {
      chrome.storage.local.get(['settings'], (o) => {
        try {
          const s = Object.assign({}, (o && o.settings) || {});
          s.pageTrMode = mode;
          chrome.storage.local.set({ settings: s });
        } catch (e) { /* extension đã reload */ }
      });
    } catch (e) { /* extension đã reload */ }
  }

  function isTypingTarget(t) {
    if (!t || t.nodeType !== 1) return false;
    const tag = t.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t.isContentEditable;
  }

  function sendMsg(msg) {
    return new Promise((resolve) => {
      try {
        const p = chrome.runtime.sendMessage(msg);
        if (p && typeof p.then === 'function') { p.then(resolve, (e) => resolve({ ok: false, error: String(e && e.message || e), code: 'network' })); return; }
        resolve({ ok: false, error: 'Không gửi được tin nhắn.', code: 'network' });
      } catch (e) {
        resolve({ ok: false, error: String(e && e.message || e), code: 'network' });
      }
    });
  }


  /* ===== Bắt đầu / thu thập khối ===== */
  function hashOf(text) {
    try { if (window.VLPT && VLPT.hashText) return VLPT.hashText(text); } catch (e) { /* fallback */ }
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = (h * 0x01000193) >>> 0; }
    return h.toString(16);
  }

  async function toggle() {
    if (S.on) { remove(); return; }
    await start();
  }

  async function start(forcedRoot) {
    if (S.starting || S.on) return;
    S.starting = true;
    try {
      const [settings, userRules] = await Promise.all([readSettings(), readPageRules()]);
      S.settings = settings;
      S.mode = settings.pageTrMode === 'b' ? 'b' : 'a';
      S.maxBlocks = Number(settings.pageTrMaxBlocks) || 300;
      ensureHost();
      bindDoc();
      const q = await storageGet(['pendingQuiz']);
      if (q.pendingQuiz) setQuizLock(true);

      const builtin = Array.isArray(window.VLPT_RULES) ? VLPT_RULES : [];
      let rule = null;
      try { rule = VLPT.matchRule([...userRules, ...builtin], location, document); } catch (e) { rule = null; }
      S.rule = rule;
      S.href = location.href;

      let main = null;
      try { main = VLPT.detectMain(document, rule); } catch (e) { main = null; }
      if (!main || !main.root) main = { root: document.body, mode: 'article', weak: true };

      if (!forcedRoot && main.weak) {
        // Kết quả yếu -> để người dùng chọn khung nội dung chính.
        S.on = true;
        S.weak = true;
        S.modeType = main.mode || 'article';
        startObservers();
        renderToolbar();
        setStatus('Chọn vùng nội dung chính trên trang.');
        openPicker((el) => beginSession(el, rule, main.mode || 'article'));
        return;
      }
      beginSession(forcedRoot || main.root, rule, main.mode || 'article');
    } finally {
      S.starting = false;
    }
  }

  // Dựng lại phiên dịch trên một gốc cụ thể (bình thường hoặc sau khi chọn khung).
  function beginSession(root, rule, modeType) {
    S.on = true;
    S.weak = false;
    S.root = root || document.body;
    S.rule = rule || null;
    S.modeType = modeType === 'thread' ? 'thread' : 'article';
    S.gen++;
    S.paused = false;
    S.stopped = false;
    S.quota = 0;
    S.backoffUntil = 0;
    S.hoverBlock = null;
    startObservers();
    renderToolbar();

    let els = [];
    try { els = VLPT.collectBlocks(S.root, S.rule, S.maxBlocks) || []; } catch (e) { els = []; }
    for (const el of els) addBlock(el);
    if (!S.blocks.size) setStatus('Không tìm thấy nội dung phù hợp để dịch.');
    else setStatus('');
    updateToolbar();
    pump();
  }

  function addBlock(el) {
    if (!el || el.nodeType !== 1) return null;
    if (S.blocks.size >= S.maxBlocks) return null;
    if (el.hasAttribute && el.hasAttribute('data-vl-pt')) return null;
    let text = '';
    try { text = VLPT.blockText(el, S.rule) || ''; } catch (e) { text = ''; }
    if (!text) return null;
    let parts = [];
    try { parts = VLPT.splitSentences(text) || []; } catch (e) { parts = [text]; }
    parts = parts.map((t) => String(t).trim()).filter(Boolean);
    if (!parts.length) return null;

    const id = S.nextBlockId++;
    const b = { id, el, hash: hashOf(text), text, sentences: [], tr: null, pending: true, replaceCount: [], reapply: 0, fs: '', fsSet: false };
    for (const en of parts) {
      const sid = S.nextSid++;
      const rec = { sid, en, vi: '', state: 'idle', retry: 0, block: b };
      b.sentences.push(rec);
      S.sentById.set(sid, rec);
    }
    S.blocks.set(id, b);
    try {
      el.setAttribute('data-vl-pt', String(id));
      el.setAttribute('data-vl-pending', '');
    } catch (e) { /* phần tử lạ */ }
    if (S.io) { try { S.io.observe(el); } catch (e) { /* ignore */ } }
    try { moObserve(el.getRootNode ? el.getRootNode() : null); } catch (e) { /* ignore */ }
    return b;
  }


  /* ===== Hàng đợi dịch ===== */
  function canTranslate() {
    return !!(S.on && !S.paused && !S.stopped && !S.quizHidden) && Date.now() >= S.backoffUntil;
  }

  // Đưa câu của một khối vào hàng đợi (chỉ câu chưa có kết quả).
  function queueBlock(b) {
    if (!b) return;
    for (const s of b.sentences) {
      if (s.state === 'idle') {
        s.state = 'queued';
        S.queue.push(s.sid);
      }
    }
    schedulePump();
  }

  // Gộp các lần gọi trong cùng một nhịp (một callback IntersectionObserver) thành 1 lô.
  function schedulePump() {
    if (S.pumpTimer) return;
    S.pumpTimer = setTimeout(() => { S.pumpTimer = 0; pump(); }, 0);
  }

  function pump() {
    if (!canTranslate()) return;
    while (S.inFlight < 2 && S.queue.length) {
      const items = [];
      let chars = 0;
      while (S.queue.length && items.length < 15) {
        const sid = S.queue.shift();
        const s = S.sentById.get(sid);
        if (!s || s.state !== 'queued' || !s.en) continue;
        if (items.length && chars + s.en.length > 2500) { S.queue.unshift(sid); break; }
        s.state = 'flight';
        items.push({ id: s.sid, en: s.en });
        chars += s.en.length;
      }
      if (!items.length) break;
      runBatch(items);
    }
  }

  function runBatch(items) {
    const runGen = S.gen;
    S.inFlight++;
    sendMsg({ type: 'aiTranslateBatch', gen: runGen, items, title: document.title }).then((r) => {
      // Lô của phiên cũ: teardownRender đã đặt inFlight = 0, không trừ vào bộ đếm phiên mới
      if (runGen !== S.gen || !S.on) return;
      S.inFlight = Math.max(0, S.inFlight - 1);
      handleResult(items, r || { ok: false, code: 'network' });
      pump();
    });
  }

  function handleResult(items, r) {
    const ids = items.map((x) => x.id);
    if (r && r.ok) {
      S.quota = 0;
      const got = new Set();
      const list = Array.isArray(r.t) ? r.t : [];
      for (const o of list) {
        const sid = Number(o && o.id);
        const vi = typeof (o && o.vi) === 'string' ? o.vi : '';
        const s = S.sentById.get(sid);
        if (s && vi && s.state === 'flight') {
          s.vi = vi;
          s.state = 'done';
          got.add(sid);
        }
      }
      const missing = new Set(Array.isArray(r.missing) ? r.missing.map(Number) : []);
      for (const sid of ids) if (!got.has(sid)) missing.add(sid);
      for (const sid of missing) retrySentence(sid);
      if (missing.size) setStatus('Một số câu chưa dịch được, đang thử lại…');
    } else {
      const code = r && r.code;
      if (code === 'quota') {
        handleQuota(ids);
      } else if (code === 'no-key' || code === 'auth') {
        S.stopped = true;
        for (const sid of ids) {
          const s = S.sentById.get(sid);
          if (s && s.state === 'flight') s.state = 'queued';
        }
        S.queue = ids.concat(S.queue);
        setStatus(code === 'no-key'
          ? 'Chưa cấu hình AI. Bấm “Cài đặt AI” để thiết lập.'
          : 'Lỗi xác thực AI. Kiểm tra lại cài đặt.', true);
      } else {
        for (const sid of ids) retrySentence(sid);
        setStatus('Lỗi khi gọi AI, đang thử lại…');
      }
    }
    renderReady();
    updateToolbar();
  }

  function retrySentence(sid) {
    const s = S.sentById.get(sid);
    if (!s) return;
    s.retry = (s.retry || 0) + 1;
    if (s.retry <= 1 && s.state !== 'done') {
      s.state = 'queued';
      S.queue.unshift(sid);
    } else {
      s.state = 'fail';
      s.vi = '';
    }
  }

  function handleQuota(ids) {
    S.quota++;
    for (const sid of ids) {
      const s = S.sentById.get(sid);
      if (s && s.state === 'flight') s.state = 'queued';
    }
    S.queue = ids.concat(S.queue);
    clearTimeout(S.backoffTimer);
    S.backoffTimer = 0;
    if (S.quota >= 4) {
      S.stopped = true;
      setStatus('Nhà cung cấp AI đang giới hạn, bấm “Tiếp” để thử lại.', true);
      return;
    }
    const wait = [5, 15, 45][Math.min(S.quota - 1, 2)];
    S.backoffUntil = Date.now() + wait * 1000;
    setStatus('Bị giới hạn tốc độ, thử lại sau ' + wait + ' s');
    S.backoffTimer = setTimeout(() => {
      S.backoffTimer = 0;
      S.backoffUntil = 0;
      if (canTranslate()) setStatus('');
      pump();
      updateToolbar();
    }, wait * 1000);
  }

  // Người dùng bấm "Tiếp" sau khi bị dừng (lỗi, quota, tạm dừng).
  function resume() {
    S.paused = false;
    S.stopped = false;
    S.quota = 0;
    S.backoffUntil = 0;
    clearTimeout(S.backoffTimer);
    S.backoffTimer = 0;
    setStatus('');
    updateToolbar();
    pump();
  }


  /* ===== Stylesheet + hiển thị ===== */
  function ensureSheet() {
    if (S.sheet !== null) return S.sheet;
    try {
      const sh = new CSSStyleSheet();
      sh.replaceSync(PT_CSS);
      S.sheet = sh;
    } catch (e) {
      S.sheet = false; // dùng <style> dự phòng
    }
    return S.sheet;
  }

  // Gắn stylesheet vào document / shadowRoot; chỉ thêm, không đè mảng của trang.
  function adopt(root) {
    if (!root) return;
    try {
      if (S.adopted.has(root)) return;
      const sh = ensureSheet();
      let ok = false;
      if (sh) {
        try {
          root.adoptedStyleSheets = [...(root.adoptedStyleSheets || []), sh];
          ok = true;
        } catch (e) { ok = false; }
      }
      if (!ok) {
        const holder = root.nodeType === 9 ? (root.head || root.documentElement) : root;
        if (!holder) return;
        const st = document.createElement('style');
        st.setAttribute('data-vl-pt-style', '');
        st.textContent = PT_CSS;
        holder.appendChild(st);
        S.styles.push({ root, el: st });
      }
      S.adopted.add(root);
    } catch (e) { /* bỏ qua */ }
  }

  function unadopt() {
    const sh = S.sheet;
    if (sh) {
      for (const root of S.adopted) {
        try { root.adoptedStyleSheets = (root.adoptedStyleSheets || []).filter((x) => x !== sh); } catch (e) { /* ignore */ }
      }
    }
    for (const it of S.styles) {
      try { if (it.el && it.el.parentNode) it.el.parentNode.removeChild(it.el); } catch (e) { /* ignore */ }
    }
    S.styles = [];
    S.adopted.clear();
  }

  function renderReady() {
    for (const b of S.blocks.values()) {
      if (!b.pending) continue;
      if (!b.el || !b.el.isConnected) continue;
      if (b.sentences.every((s) => s.state === 'done' || s.state === 'fail')) renderBlock(b);
    }
  }

  // Tìm <a> chứa >= 80% chữ của khối (tiêu đề HN, tiêu đề post...).
  function findLinkAnchor(el, textLen) {
    let anchors;
    try { anchors = el.querySelectorAll('a[href]'); } catch (e) { return null; }
    let best = null;
    let bestLen = 0;
    for (const a of anchors) {
      try { if (a.closest('vl-tr')) continue; } catch (e) { /* ignore */ }
      const t = (a.textContent || '').replace(/\s+/g, ' ').trim();
      if (t.length > bestLen) { best = a; bestLen = t.length; }
    }
    if (best && textLen > 0 && bestLen / textLen >= 0.8) return best;
    return null;
  }

  function renderBlock(b) {
    const el = b.el;
    if (!S.on || !el || !el.isConnected) return;

    // Đo cỡ chữ TRƯỚC khi đặt data-vl-mode="a"; nhớ lại cho các lần gắn lại.
    let fs = b.fs || '';
    if (!fs) {
      try {
        if (el.getAttribute('data-vl-mode') === 'a') el.removeAttribute('data-vl-mode');
        fs = getComputedStyle(el).fontSize;
      } catch (e) { fs = ''; }
      if (fs) b.fs = fs;
    }
    if (fs) { try { el.style.setProperty('--vl-fs', fs); b.fsSet = true; } catch (e) { /* ignore */ } }

    if (b.tr) { try { b.tr.remove(); } catch (e) { /* ignore */ } b.tr = null; }

    const tr = document.createElement('vl-tr');
    tr.setAttribute('data-vl-pt-tr', String(b.id));
    const holder = document.createDocumentFragment();
    b.sentences.forEach((s, i) => {
      if (i) holder.appendChild(document.createTextNode(' '));
      const vs = document.createElement('vl-s');
      vs.setAttribute('data-sid', String(s.sid));
      vs.setAttribute('data-en', s.en);
      if (s.state === 'fail') vs.setAttribute('data-vl-fail', '');
      vs.textContent = (s.state === 'done' && s.vi) ? s.vi : s.en;
      holder.appendChild(vs);
    });

    const anchor = findLinkAnchor(el, b.text.length);
    if (anchor) {
      const wrap = document.createElement('a');
      wrap.setAttribute('href', anchor.getAttribute('href') || '');
      const target = anchor.getAttribute('target');
      if (target) wrap.setAttribute('target', target);
      const rel = anchor.getAttribute('rel');
      if (rel) wrap.setAttribute('rel', rel);
      wrap.appendChild(holder);
      tr.appendChild(wrap);
    } else {
      tr.appendChild(holder);
    }

    // Hook M2: nơi gắn listener click/soi câu cho <vl-tr>/<vl-s>.
    try {
      el.appendChild(tr);
      el.removeAttribute('data-vl-pending');
      el.setAttribute('data-vl-mode', S.mode);
    } catch (e) { return; }

    b.tr = tr;
    b.pending = false;
    adopt(el.getRootNode ? el.getRootNode() : document);
    updateToolbar();
  }

  // Gắn lại <vl-tr> từ bộ nhớ khi framework xoá nó (không gọi AI lại).
  function reattachBlock(b) {
    if (!b || !b.el || !b.el.isConnected) return false;
    if (!b.sentences.every((s) => s.state === 'done' || s.state === 'fail')) return false;
    const now = Date.now();
    b.replaceCount = (b.replaceCount || []).filter((t) => now - t < 60000);
    if (b.replaceCount.length >= 5) {
      // Quá 5 lần/phút: để khối ở tiếng Anh, không cố gắn nữa.
      try { b.el.removeAttribute('data-vl-mode'); } catch (e) { /* ignore */ }
      return false;
    }
    b.replaceCount.push(now);
    renderBlock(b);
    return true;
  }


  /* ===== Observers: viewport + MutationObserver + đổi URL ===== */
  let pendingAdded = []; // node mới gom trong 300 ms
  const observedRoots = new Set();

  function moObserve(root) {
    if (!S.mo || !root || observedRoots.has(root)) return;
    try {
      S.mo.observe(root, { childList: true, subtree: true, characterData: true });
      observedRoots.add(root);
    } catch (e) { /* root không quan sát được */ }
  }

  function startObservers() {
    stopObservers();
    S.href = location.href;
    try {
      S.io = new IntersectionObserver(onIntersect, { rootMargin: '0px 0px 200% 0px' });
    } catch (e) { S.io = null; }
    if (S.io) {
      for (const b of S.blocks.values()) { try { S.io.observe(b.el); } catch (e) { /* ignore */ } }
    }
    try {
      S.mo = new MutationObserver(onMutations);
      moObserve(document.documentElement || document);
    } catch (e) { S.mo = null; }
    S.pollTimer = setInterval(checkHref, 1000);
  }

  function stopObservers() {
    if (S.io) { try { S.io.disconnect(); } catch (e) { /* ignore */ } S.io = null; }
    if (S.mo) { try { S.mo.disconnect(); } catch (e) { /* ignore */ } S.mo = null; }
    observedRoots.clear();
    clearTimeout(S.debounceTimer);
    S.debounceTimer = 0;
    if (S.pollTimer) { clearInterval(S.pollTimer); S.pollTimer = 0; }
    pendingAdded = [];
  }

  function checkHref() {
    if (!S.on) return;
    if (location.href !== S.href) remove();
  }

  function onIntersect(entries) {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      const el = en.target;
      const id = Number(el && el.getAttribute && el.getAttribute('data-vl-pt'));
      const b = S.blocks.get(id);
      if (!b) continue;
      if (S.io) { try { S.io.unobserve(el); } catch (e) { /* ignore */ } }
      queueBlock(b);
    }
  }

  function isOwnNode(n) {
    if (!n || n.nodeType !== 1) return true;
    try { return !!n.closest('vl-tr'); } catch (e) { return false; }
  }

  // Bỏ mutation do chính mình gây ra. Cố ý vẫn nhận mutation GỠ <vl-tr> (target
  // không nằm trong vl-tr) để còn gắn lại từ bộ nhớ.
  function isOwnMutation(m) {
    const target = m.target && m.target.nodeType === 3 ? m.target.parentElement : m.target;
    try { if (target && target.closest && target.closest('vl-tr')) return true; } catch (e) { /* ignore */ }
    const added = [...m.addedNodes];
    const removed = [...m.removedNodes];
    if (!added.length && !removed.length) return true;
    if (added.length && added.every(isOwnNode) && !removed.some(isOwnNode)) return true;
    return false;
  }

  function onMutations(muts) {
    let relevant = false;
    for (const m of muts) {
      if (isOwnMutation(m)) continue;
      relevant = true;
      for (const n of m.addedNodes) pendingAdded.push(n);
    }
    if (!relevant) return;
    clearTimeout(S.debounceTimer);
    S.debounceTimer = setTimeout(processMutations, 300);
  }

  function processMutations() {
    S.debounceTimer = 0;
    if (!S.on) return;

    for (const b of Array.from(S.blocks.values())) {
      if (!b.el || !b.el.isConnected) continue; // xử lý ở bước khớp hash
      let text = '';
      try { text = VLPT.blockText(b.el, S.rule) || ''; } catch (e) { text = ''; }
      if (!text) continue;
      const h = hashOf(text);
      if (h !== b.hash) {
        // Chữ gốc bị sửa tại chỗ -> dịch lại đúng 1 lần.
        b.hash = h;
        b.text = text;
        b.reapply = (b.reapply || 0) + 1;
        try { if (b.tr) b.tr.remove(); } catch (e) { /* ignore */ }
        b.tr = null;
        b.pending = true;
        b.replaceCount = [];
        try { b.el.removeAttribute('data-vl-mode'); } catch (e) { /* ignore */ }
        if (b.reapply <= 1) {
          for (const s of b.sentences) S.sentById.delete(s.sid);
          b.sentences = [];
          let parts = [];
          try { parts = VLPT.splitSentences(text) || []; } catch (e) { parts = [text]; }
          parts = parts.map((t) => String(t).trim()).filter(Boolean);
          for (const en of parts) {
            const sid = S.nextSid++;
            const rec = { sid, en, vi: '', state: 'idle', retry: 0, block: b };
            b.sentences.push(rec);
            S.sentById.set(sid, rec);
          }
          try { b.el.setAttribute('data-vl-pending', ''); } catch (e) { /* ignore */ }
          if (S.io) { try { S.io.observe(b.el); } catch (e) { /* ignore */ } }
          queueBlock(b);
        } else {
          // Quá 1 lần/phiên: giữ tiếng Anh.
          b.pending = false;
          try { b.el.removeAttribute('data-vl-pending'); } catch (e) { /* ignore */ }
        }
        continue;
      }
      if ((!b.tr || !b.tr.isConnected) && !b.pending) reattachBlock(b);
    }

    scanNew();
  }

  // Không tạo khối lồng nhau với khối đã theo dõi.
  function hasTrackedAncestor(el) {
    let p = el && el.parentElement;
    while (p) {
      if (p.hasAttribute && p.hasAttribute('data-vl-pt') && S.blocks.has(Number(p.getAttribute('data-vl-pt')))) return true;
      p = p.parentElement;
    }
    return false;
  }

  function containsTracked(el) {
    try { return !!el.querySelector('[data-vl-pt]'); } catch (e) { return false; }
  }

  function scanNew() {
    const fresh = pendingAdded.filter((n) => n && n.nodeType === 1);
    pendingAdded = [];

    // Khối đã theo dõi mà phần tử bị framework thay -> tìm phần tử mới cùng chữ.
    const gone = [];
    for (const b of S.blocks.values()) if (b.el && !b.el.isConnected) gone.push(b);
    if (!fresh.length && !gone.length) return;

    const dynamic = !!(S.rule && S.rule.dynamic) || S.modeType === 'thread';
    const found = [];
    for (const n of fresh) {
      // collectBlocks tự xét cả chính n, và lọc khối ngắn / tiếng Việt / lồng nhau / ẩn
      let sub = [];
      try { sub = VLPT.collectBlocks(n, S.rule, S.maxBlocks) || []; } catch (e) { sub = []; }
      for (const el of sub) found.push(el);
    }

    const tracked = new Set();
    for (const b of S.blocks.values()) if (b.el) tracked.add(b.el);

    for (const el of found) {
      if (!el || tracked.has(el) || el.hasAttribute('data-vl-pt')) continue;
      if (hasTrackedAncestor(el) || containsTracked(el)) continue;
      let text = '';
      try { text = VLPT.blockText(el, S.rule) || ''; } catch (e) { text = ''; }
      if (!text) continue;
      const h = hashOf(text);
      const idx = gone.findIndex((b) => b.hash === h);
      if (idx >= 0) {
        const b = gone.splice(idx, 1)[0];
        b.el = el;
        b.tr = null;
        b.fs = '';
        b.fsSet = false;
        try { el.setAttribute('data-vl-pt', String(b.id)); } catch (e) { /* ignore */ }
        if (b.sentences.every((s) => s.state === 'done' || s.state === 'fail')) {
          b.pending = true;
          renderBlock(b);
          b.pending = false;
        } else {
          b.pending = true;
          try { el.setAttribute('data-vl-pending', ''); } catch (e) { /* ignore */ }
          if (S.io) { try { S.io.observe(el); } catch (e) { /* ignore */ } }
        }
        tracked.add(el);
      } else if (dynamic) {
        if (S.blocks.size >= S.maxBlocks) break;
        const b = addBlock(el);
        if (b) tracked.add(el);
      }
    }

    // Khối biến mất hẳn -> dọn bộ nhớ.
    for (const b of gone) {
      if (b.el && b.el.isConnected) continue;
      for (const s of b.sentences) S.sentById.delete(s.sid);
      S.blocks.delete(b.id);
    }
    updateToolbar();
  }


  /* ===== Host + thanh công cụ ===== */
  function ensureHost() {
    if (S.host && S.host.isConnected) return;
    if (!document.documentElement) return;
    const host = document.createElement('vocab-lock-pt');
    host.id = 'vl-pt-host';
    const st = host.style; // CSSOM để CSP của trang không chặn
    for (const [p, v] of [['all', 'initial'], ['position', 'fixed'], ['inset', '0'],
      ['z-index', '2147483646'], ['pointer-events', 'none'], ['display', 'block']]) {
      st.setProperty(p, v, 'important');
    }
    let shadow;
    try { shadow = host.attachShadow({ mode: 'closed' }); } catch (e) { shadow = null; }
    if (!shadow) return;
    try {
      const sh = new CSSStyleSheet();
      sh.replaceSync(PT_CSS);
      shadow.adoptedStyleSheets = [sh];
    } catch (e) {
      const s = document.createElement('style');
      s.textContent = PT_CSS;
      shadow.appendChild(s);
    }
    for (const t of STOP_INSIDE) shadow.addEventListener(t, (e) => e.stopPropagation());
    document.documentElement.appendChild(host);
    S.host = host;
    S.shadow = shadow;
    S.bar = null;
  }

  function setHostVisible(v) {
    if (!S.host) return;
    try { S.host.style.setProperty('display', v ? 'block' : 'none', 'important'); } catch (e) { /* ignore */ }
  }

  function renderToolbar() {
    ensureHost();
    if (!S.shadow) return;
    if (!S.bar || !S.bar.bar || !S.bar.bar.isConnected) {
      const bar = document.createElement('div');
      bar.className = 'vl-pt-bar';
      bar.setAttribute('hidden', '');
      const mk = (text, cls) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'vl-pt-btn' + (cls ? ' ' + cls : '');
        b.textContent = text;
        return b;
      };
      const btnA = mk('A Việt');
      const btnB = mk('B Song ngữ');
      const btnPause = mk('Dừng');
      const btnRemove = mk('Gỡ', 'vl-pt-danger');
      const btnPick = mk('Chọn vùng khác');
      const counter = document.createElement('span');
      counter.className = 'vl-pt-count';
      const msg = document.createElement('div');
      msg.className = 'vl-pt-msg';
      const btnSettings = mk('Cài đặt AI');
      btnSettings.hidden = true;

      btnA.addEventListener('click', () => setMode('a'));
      btnB.addEventListener('click', () => setMode('b'));
      btnPause.addEventListener('click', () => {
        if (S.paused || S.stopped) resume();
        else { S.paused = true; updateToolbar(); }
      });
      btnRemove.addEventListener('click', () => remove());
      btnPick.addEventListener('click', () => chooseOther());
      btnSettings.addEventListener('click', () => { sendMsg({ type: 'openOptions', page: 'ai' }); });

      bar.append(btnA, btnB, btnPause, btnRemove, btnPick, counter, msg, btnSettings);
      S.shadow.appendChild(bar);
      S.bar = { bar, btnA, btnB, btnPause, btnRemove, btnPick, counter, msg, btnSettings };
    }
    updateToolbar();
  }

  function updateToolbar() {
    const t = S.bar;
    if (!t) return;
    try {
      t.bar.hidden = !S.on;
      t.btnA.dataset.on = S.mode === 'a' ? '1' : '0';
      t.btnB.dataset.on = S.mode === 'b' ? '1' : '0';
      t.btnPause.textContent = (S.paused || S.stopped) ? 'Tiếp' : 'Dừng';
      let done = 0;
      for (const b of S.blocks.values()) if (!b.pending && b.tr) done++;
      t.counter.textContent = done + '/' + S.blocks.size + ' khối';
    } catch (e) { /* ignore */ }
  }

  function setStatus(text, showSettings) {
    if (!S.bar) renderToolbar();
    if (!S.bar) return;
    try {
      S.bar.msg.textContent = text || '';
      S.bar.msg.classList.toggle('vl-pt-err', !!showSettings);
      S.bar.btnSettings.hidden = !showSettings;
      updateToolbar();
    } catch (e) { /* ignore */ }
  }

  function setMode(m) {
    if (m !== 'a' && m !== 'b') return;
    if (S.mode === m) return;
    S.mode = m;
    saveMode(m);
    for (const b of S.blocks.values()) {
      if (!b.pending && b.tr && b.el && b.el.isConnected) {
        try { b.el.setAttribute('data-vl-mode', m); } catch (e) { /* ignore */ }
      }
    }
    updateToolbar();
  }


  /* ===== Phím: Shift xem gốc, Esc, khoá quiz ===== */
  let docBound = false;

  function blockFromPath(e) {
    const path = e.composedPath ? e.composedPath() : [];
    for (const n of path) {
      if (n && n.nodeType === 1 && n.hasAttribute && n.hasAttribute('data-vl-pt')) {
        return S.blocks.get(Number(n.getAttribute('data-vl-pt'))) || null;
      }
    }
    return null;
  }

  function blockFromNode(n) {
    if (!n || n.nodeType !== 1) return null;
    try {
      const el = n.closest ? n.closest('[data-vl-pt]') : null;
      return el ? (S.blocks.get(Number(el.getAttribute('data-vl-pt'))) || null) : null;
    } catch (e) { return null; }
  }

  function restoreHover() {
    const b = S.hoverBlock;
    if (b && b.tr && b.el && b.el.getAttribute('data-vl-mode') === 'peek') {
      try { b.el.setAttribute('data-vl-mode', S.mode); } catch (e) { /* ignore */ }
    }
  }

  function onHover(e) {
    if (!S.on) return;
    const b = blockFromPath(e);
    if (b === S.hoverBlock) return;
    restoreHover();
    S.hoverBlock = b;
  }

  function onHoverOut(e) {
    if (!S.on || !S.hoverBlock) return;
    const to = blockFromNode(e.relatedTarget);
    if (to === S.hoverBlock) return; // vẫn ở trong khối
    restoreHover();
    S.hoverBlock = to;
  }

  function onShiftDown(e) {
    if (!S.on || e.key !== 'Shift' || e.repeat) return;
    if (isTypingTarget(e.target)) return;
    if (S.mode !== 'a') return;
    const b = S.hoverBlock;
    if (!b || !b.tr || b.pending || !b.el) return;
    try { b.el.setAttribute('data-vl-mode', 'peek'); } catch (e) { /* ignore */ }
  }

  function onShiftUp(e) {
    if (e.key !== 'Shift') return;
    const b = S.hoverBlock;
    if (b && b.tr && !b.pending && b.el) {
      try { b.el.setAttribute('data-vl-mode', S.mode); } catch (e) { /* ignore */ }
    }
  }

  function onEsc() {
    if (!S.on) return;
    // Mỗi lần Esc chỉ làm một bước.
    if (S.picker) { S.picker.cancel(); return; }
    // M2: đóng popover soi câu ở đây trước khi dừng hàng đợi.
    if (!S.paused && !S.stopped) {
      S.paused = true;
      updateToolbar();
    }
  }

  function setQuizLock(locked) {
    if (locked) {
      if (!S.quizHidden) {
        S.quizHidden = true;
        S.quizWasPaused = S.paused;
      }
      S.paused = true;
      setHostVisible(false);
    } else {
      if (!S.quizHidden) return;
      S.quizHidden = false;
      setHostVisible(true);
      if (!S.quizWasPaused) S.paused = false;
      S.quizWasPaused = false;
      updateToolbar();
      pump();
    }
  }

  function onStorage(changes, area) {
    if (area && area !== 'local') return;
    if (!changes || !changes.pendingQuiz) return;
    setQuizLock(!!changes.pendingQuiz.newValue);
  }

  function bindDoc() {
    if (docBound) return;
    docBound = true;
    document.addEventListener('keydown', onShiftDown, true);
    document.addEventListener('keyup', onShiftUp, true);
    document.addEventListener('mouseover', onHover, true);
    document.addEventListener('mouseout', onHoverOut, true);
    document.addEventListener(ESC_EVT, onEsc);
    try { chrome.storage.onChanged.addListener(onStorage); } catch (e) { /* ignore */ }
  }

  function unbindDoc() {
    if (!docBound) return;
    docBound = false;
    document.removeEventListener('keydown', onShiftDown, true);
    document.removeEventListener('keyup', onShiftUp, true);
    document.removeEventListener('mouseover', onHover, true);
    document.removeEventListener('mouseout', onHoverOut, true);
    document.removeEventListener(ESC_EVT, onEsc);
    try { chrome.storage.onChanged.removeListener(onStorage); } catch (e) { /* ignore */ }
  }


  /* ===== Chọn khung nội dung ===== */
  function pickableFrom(els) {
    const allowed = [];
    for (const el of els || []) {
      if (!el || el.nodeType !== 1) continue;
      if (/^(HTML|HEAD|SCRIPT|STYLE|LINK|META|TITLE)$/.test(el.tagName)) continue;
      try {
        if (el.closest('vocab-lock-pt') || el.closest('vocab-lock-ui') || el.closest('vl-tr')) continue;
      } catch (e) { /* ignore */ }
      allowed.push(el);
    }
    if (!allowed.length) return null;
    for (const tag of ['ARTICLE', 'MAIN']) {
      const m = allowed.find((el) => el.tagName === tag);
      if (m) return m;
    }
    const sec = allowed.find((el) => el.tagName === 'SECTION');
    if (sec) return sec;
    const div = allowed.find((el) => el.tagName === 'DIV' && (el.querySelector('p,article,section,li') || el.childElementCount >= 2));
    if (div) return div;
    return allowed.find((el) => /^(DIV|SECTION|ARTICLE|MAIN|UL|OL|TABLE|P|BODY)$/.test(el.tagName)) || allowed[0];
  }

  function openPicker(onPick) {
    ensureHost();
    if (!S.shadow || S.picker) return;
    const ov = document.createElement('div');
    ov.className = 'vl-pt-pick';
    const rect = document.createElement('div');
    rect.className = 'vl-pt-pick-rect';
    const hint = document.createElement('div');
    hint.className = 'vl-pt-pick-hint';
    hint.textContent = 'Chọn vùng nội dung chính · Esc hoặc chuột phải để huỷ';
    ov.append(rect, hint);

    let cur = null;

    const onMove = (e) => {
      const els = document.elementsFromPoint(e.clientX, e.clientY) || [];
      const el = pickableFrom(els);
      cur = el;
      if (el) {
        const r = el.getBoundingClientRect();
        rect.style.display = 'block';
        rect.style.left = r.left + 'px';
        rect.style.top = r.top + 'px';
        rect.style.width = r.width + 'px';
        rect.style.height = r.height + 'px';
      } else {
        rect.style.display = 'none';
      }
    };
    const onClick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      const el = cur;
      close();
      if (el) startWithRoot(el);
    };
    const onCtx = (e) => {
      e.preventDefault();
      e.stopPropagation();
      cancel();
    };

    function close() {
      ov.removeEventListener('mousemove', onMove);
      ov.removeEventListener('click', onClick);
      ov.removeEventListener('contextmenu', onCtx);
      try { ov.remove(); } catch (e) { /* ignore */ }
      S.picker = null;
    }
    function cancel() {
      close();
      cancelPick();
    }

    S.picker = { close, cancel };
    ov.addEventListener('mousemove', onMove);
    ov.addEventListener('click', onClick);
    ov.addEventListener('contextmenu', onCtx);
    S.shadow.appendChild(ov);
  }

  function startWithRoot(el) {
    const rule = S.rule;
    const modeType = S.modeType;
    S.pickReturn = null;
    teardownRender();
    S.on = true;
    S.rule = rule;
    S.modeType = modeType;
    renderToolbar();
    setStatus('');
    beginSession(el, rule, modeType);
  }

  function chooseOther() {
    if (!S.on) return;
    S.pickReturn = { root: S.root, rule: S.rule, modeType: S.modeType };
    const rule = S.rule;
    const modeType = S.modeType;
    teardownRender();
    S.on = true;
    S.rule = rule;
    S.modeType = modeType;
    renderToolbar();
    setStatus('Chọn vùng nội dung chính trên trang.');
    openPicker((el) => startWithRoot(el));
  }

  function cancelPick() {
    const back = S.pickReturn;
    S.pickReturn = null;
    if (back && back.root && back.root.isConnected) {
      beginSession(back.root, back.rule, back.modeType);
      return;
    }
    // Huỷ khi chưa có gì để quay lại -> tắt hẳn và trả trang nguyên trạng.
    S.on = false;
    stopObservers();
    unbindDoc();
    if (S.host) { try { S.host.remove(); } catch (e) { /* ignore */ } }
    S.host = null;
    S.shadow = null;
    S.bar = null;
  }


  /* ===== Gỡ bản dịch / teardown ===== */
  // Gỡ toàn bộ dấu vết trên trang nhưng giữ host + listener (dùng cho "Chọn vùng khác").
  function teardownRender() {
    S.gen++; // bỏ mọi kết quả lô đang bay
    S.inFlight = 0;
    S.queue = [];
    S.paused = false;
    S.stopped = false;
    S.quota = 0;
    S.backoffUntil = 0;
    clearTimeout(S.backoffTimer);
    S.backoffTimer = 0;
    clearTimeout(S.pumpTimer);
    S.pumpTimer = 0;
    stopObservers();

    for (const b of S.blocks.values()) {
      try { if (b.tr && b.tr.parentNode) b.tr.remove(); } catch (e) { /* ignore */ }
      try {
        b.el.removeAttribute('data-vl-mode');
        b.el.removeAttribute('data-vl-pending');
        b.el.removeAttribute('data-vl-pt');
        if (b.fsSet) b.el.style.removeProperty('--vl-fs');
      } catch (e) { /* ignore */ }
    }
    S.blocks.clear();
    S.sentById.clear();
    S.nextBlockId = 1;
    S.nextSid = 1;
    S.hoverBlock = null;
    unadopt();
    updateToolbar();
  }

  // Người dùng bấm "Gỡ" hoặc bật/tắt lệnh: trả trang nguyên trạng, nhưng GIỮ listener ptToggle.
  function remove() {
    try { if (S.picker) S.picker.close(); } catch (e) { /* ignore */ }
    S.picker = null;
    S.pickReturn = null;
    teardownRender();
    S.on = false;
    S.weak = false;
    S.starting = false;
    S.quizHidden = false;
    S.quizWasPaused = false;
    stopObservers();
    unbindDoc();
    if (S.host) { try { S.host.remove(); } catch (e) { /* ignore */ } }
    S.host = null;
    S.shadow = null;
    S.bar = null;
  }

  // Extension vừa reload: tự gỡ hết và bỏ listener (không giữ cho lần sau).
  function onTeardown() {
    try { if (S.picker) S.picker.close(); } catch (e) { /* ignore */ }
    remove();
    try { chrome.runtime.onMessage.removeListener(onMsg); } catch (e) { /* ignore */ }
    try { chrome.storage.onChanged.removeListener(onStorage); } catch (e) { /* ignore */ }
    window.__vlPT = null;
  }

  /* ===== Nhận tin nhắn + khởi động ===== */
  function onMsg(m, sender, sendResponse) {
    if (!m) return;
    if (m.type === 'ptToggle') {
      toggle();
      try { if (sendResponse) sendResponse({ ok: true }); } catch (e) { /* ignore */ }
    }
  }

  bindDoc();
  document.addEventListener(TEARDOWN_EVT, onTeardown);
  try { chrome.runtime.onMessage.addListener(onMsg); } catch (e) { /* extension đã reload */ }

  window.__vlPT = { toggle, remove, state: S };
})();
