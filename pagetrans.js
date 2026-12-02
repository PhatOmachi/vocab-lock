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
    inFlight: 0,        // số lô đang bay (tối đa 4)
    firstBatch: true,   // lô đầu tiên của phiên: lô nhỏ để hiện sớm
    streams: new Set(), // port 'vl-ai-stream' đang mở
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

    popover: null,      // { sid, el, close } popover soi câu đang mở
    searchBtn: null,    // nút 🔍 cho câu trong link
    searchSid: 0,       // sid mà nút 🔍 đang trỏ tới
    searchHideTimer: 0,
    analyze: new Map(), // sid -> { state:'loading'|'done'|'error', data, error }
    lastSpeak: null,    // { sid, count } để click 🔊 lần hai đọc chậm
    canRemember: false, // đã chọn khung thủ công -> hiện "Nhớ cho trang này"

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

/* Nút 🔍 cho câu nằm trong link */
.vl-pt-search { position: fixed; pointer-events: auto; cursor: pointer; z-index: 1;
  border: 1px solid #8590a2; background: #fff; color: #172b4d; border-radius: 50%;
  width: 24px; height: 24px; padding: 0; font-size: 13px; line-height: 22px; text-align: center;
  box-shadow: 0 2px 8px rgba(9, 30, 66, .25); }
.vl-pt-search[hidden] { display: none !important; }

/* Popover soi câu */
.vl-pt-pop { position: fixed; pointer-events: auto; z-index: 2; box-sizing: border-box;
  width: min(360px, calc(100vw - 16px)); max-height: min(70vh, 520px); overflow: auto;
  padding: 12px 12px 10px; border-radius: 10px; background: #fff; color: #172b4d;
  font: 13px/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
  box-shadow: 0 8px 28px rgba(9, 30, 66, .32), 0 0 0 1px rgba(9, 30, 66, .12); }
.vl-pt-pop[hidden] { display: none !important; }
.vl-pt-pop-en { font-size: 14px; font-weight: 600; color: #172b4d; }
.vl-pt-pop-row { margin: 6px 0; }
.vl-pt-pop-vi { color: #44546f; }
.vl-pt-pop-label { font-weight: 600; color: #172b4d; margin-right: 4px; }
.vl-pt-pop-chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0; }
.vl-pt-chip { display: inline-flex; align-items: center; gap: 4px; border: 1px solid #b7c0cc;
  background: #f7f8f9; border-radius: 999px; padding: 2px 4px 2px 8px; font-size: 12px; }
.vl-pt-chip-text { cursor: default; }
.vl-pt-chip-plus { cursor: pointer; border: 0; background: #0c66e4; color: #fff;
  border-radius: 50%; width: 18px; height: 18px; padding: 0; font: 13px/16px sans-serif; }
.vl-pt-chip-done { color: #216e4e; font-size: 11px; }
.vl-pt-pop-grammar { margin: 2px 0 0; padding-left: 18px; }
.vl-pt-pop-grammar li { margin: 2px 0; }
.vl-pt-pop-grammar b { color: #172b4d; }
.vl-pt-pop-nav { display: flex; justify-content: space-between; align-items: center;
  gap: 8px; margin-top: 8px; padding-top: 8px; border-top: 1px solid #e4e6ea; }
.vl-pt-pop-speak { cursor: pointer; border: 1px solid #8590a2; background: #fff; color: #172b4d;
  border-radius: 6px; padding: 0 6px; margin-left: 6px; font: inherit; line-height: 20px; }
.vl-pt-pop-speak:hover { background: #f1f2f4; }
.vl-pt-pop-msg { color: #216e4e; font-size: 12px; margin-top: 4px; }
.vl-pt-pop-msg.vl-pt-err { color: #ae2e24; }
.vl-pt-pop-errbtn { cursor: pointer; margin-left: 6px; border: 1px solid #c9372c; background: #fff;
  color: #ae2e24; border-radius: 6px; padding: 1px 8px; font: inherit; }
.vl-pt-skel { height: 10px; border-radius: 4px; margin: 6px 0;
  background: linear-gradient(90deg, #eef1f5 0%, #dfe4ea 50%, #eef1f5 100%); background-size: 200% 100%;
  animation: vl-pt-skel 1.1s linear infinite; }
.vl-pt-skel.w70 { width: 70%; }
.vl-pt-skel.w50 { width: 50%; }
@keyframes vl-pt-skel { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
mark.vl-pt-hl { background: #ffe58f; color: inherit; border-radius: 2px; }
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
        openPicker((el) => startWithRoot(el));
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
    S.firstBatch = true;
    disconnectStreams();
    S.paused = false;
    S.stopped = false;
    S.quota = 0;
    S.backoffUntil = 0;
    S.hoverBlock = null;
    S.canRemember = false;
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
    while (S.inFlight < 4 && S.queue.length) {
      // Lô đầu phiên nhỏ (4 câu / 600 ký tự) để câu đầu hiện sớm; sau đó 8 câu / 1500.
      const maxItems = S.firstBatch ? 4 : 8;
      const maxChars = S.firstBatch ? 600 : 1500;
      const items = [];
      let chars = 0;
      while (S.queue.length && items.length < maxItems) {
        const sid = S.queue.shift();
        const s = S.sentById.get(sid);
        if (!s || s.state !== 'queued' || !s.en) continue;
        if (items.length && chars + s.en.length > maxChars) { S.queue.unshift(sid); break; }
        s.state = 'flight';
        items.push({ id: s.sid, en: s.en });
        chars += s.en.length;
      }
      if (!items.length) break;
      S.firstBatch = false;
      runBatch(items);
    }
  }

  function disconnectStreams() {
    const list = Array.from(S.streams);
    S.streams.clear();
    for (const p of list) { try { p.disconnect(); } catch (e) { /* ignore */ } }
  }

  // Gửi lô qua port 'vl-ai-stream'; part đến trước được áp ngay.
  // Port đóng trước 'done' (SW restart, lỗi, bản cũ) -> gọi lại sendMsg đúng 1 lần.
  function streamBatch(req, onPart) {
    return new Promise((resolve) => {
      const myGen = S.gen;
      let port = null;
      let settled = false;
      let gotDone = false;
      const settle = (result) => {
        if (settled) return;
        settled = true;
        if (port) {
          S.streams.delete(port);
          try { port.disconnect(); } catch (e) { /* ignore */ }
        }
        resolve(result);
      };
      const fallback = () => {
        if (settled) return;
        settled = true;
        S.streams.delete(port);
        sendMsg(req).then(resolve);
      };
      try {
        port = chrome.runtime.connect({ name: 'vl-ai-stream' });
      } catch (e) {
        sendMsg(req).then(resolve);
        return;
      }
      S.streams.add(port);
      port.onMessage.addListener((m) => {
        if (!m) return;
        if (m.kind === 'part') {
          try { onPart(m.t); } catch (e) { /* bỏ qua part lỗi */ }
          return;
        }
        if (m.kind === 'done') {
          gotDone = true;
          settle(m.result);
        }
      });
      port.onDisconnect.addListener(() => {
        S.streams.delete(port);
        if (gotDone || settled) return;
        // Phiên đã đổi (teardown/reset) -> đây là huỷ chủ động, không gọi lại.
        if (myGen !== S.gen || !S.on) { settled = true; resolve({ ok: false, code: 'aborted' }); return; }
        fallback();
      });
      try { port.postMessage(req); } catch (e) { fallback(); }
    });
  }

  // Vẽ lại các khối có câu vừa đổi trạng thái (dùng chung renderBlock).
  function renderBlocks(blocks) {
    for (const b of blocks) {
      if (!b || !b.el || !b.el.isConnected) continue;
      if (!b.sentences.some((s) => s.state === 'done' || s.state === 'fail')) continue;
      renderBlock(b);
    }
  }

  function runBatch(items) {
    const runGen = S.gen;
    S.inFlight++;
    const req = { type: 'aiTranslateBatch', gen: runGen, items, title: document.title };
    const byId = new Set(items.map((x) => Number(x.id)));
    const onPart = (rows) => {
      if (runGen !== S.gen || !S.on) return;
      if (!Array.isArray(rows)) return;
      const touched = new Set();
      for (const o of rows) {
        const sid = Number(o && o.id);
        const vi = typeof (o && o.vi) === 'string' ? o.vi : '';
        if (!vi || !byId.has(sid)) continue;
        const s = S.sentById.get(sid);
        if (!s || s.state !== 'flight') continue;
        s.vi = vi;
        s.state = 'done';
        if (s.block) touched.add(s.block);
      }
      if (touched.size) {
        renderBlocks(touched);
        updateToolbar();
      }
    };
    streamBatch(req, onPart).then((r) => {
      // Lô của phiên cũ: teardownRender đã đặt inFlight = 0, không trừ vào bộ đếm phiên mới
      if (runGen !== S.gen || !S.on) return;
      S.inFlight = Math.max(0, S.inFlight - 1);
      handleResult(items, r || { ok: false, code: 'network' });
      pump();
    });
  }

  function handleResult(items, r) {
    const ids = items.map((x) => x.id);
    const touched = new Set();
    for (const sid of ids) {
      const s = S.sentById.get(sid);
      if (s && s.block) touched.add(s.block);
    }
    if (r && r.ok) {
      S.quota = 0;
      const got = new Set();
      // Câu đã hiện từ part vẫn là kết quả hợp lệ: coi như đã nhận, không thử lại.
      for (const sid of ids) {
        const s = S.sentById.get(sid);
        if (s && s.state === 'done' && s.vi) got.add(sid);
      }
      const list = Array.isArray(r.t) ? r.t : [];
      for (const o of list) {
        const sid = Number(o && o.id);
        const vi = typeof (o && o.vi) === 'string' ? o.vi : '';
        const s = S.sentById.get(sid);
        if (s && vi && (s.state === 'flight' || s.state === 'done')) {
          // Kết quả cuối là chuẩn: cập nhật cả câu đã hiện từ part (idempotent).
          s.vi = vi;
          s.state = 'done';
          got.add(sid);
        }
      }
      const missing = new Set();
      if (Array.isArray(r.missing)) {
        for (const x of r.missing) {
          const sid = Number(x);
          if (!got.has(sid)) missing.add(sid);
        }
      }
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
    renderBlocks(touched);
    renderReady();
    updateToolbar();
  }

  function retrySentence(sid) {
    const s = S.sentById.get(sid);
    if (!s) return;
    // Câu đã có bản dịch (từ part) thì không thử lại / không đánh dấu lỗi.
    if (s.state === 'done' && s.vi) return;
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

    // M2: gắn click/soi câu cho <vl-tr>/<vl-s> (listener bubble trên chính vl-tr).
    attachInspector(tr, b, anchor);
    try {
      el.appendChild(tr);
      el.removeAttribute('data-vl-pending');
      el.setAttribute('data-vl-mode', S.mode);
    } catch (e) { return; }

    b.tr = tr;
    // Vẽ dần theo part: khối chỉ hết "pending" khi mọi câu đã xong/lỗi (tiến độ toolbar, renderReady).
    b.pending = !b.sentences.every((s) => s.state === 'done' || s.state === 'fail');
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


  /* ===== M2: soi câu (click, 🔍, popover) ===== */
  function hasSelection() {
    try {
      const sel = window.getSelection && window.getSelection();
      return !!(sel && !sel.isCollapsed && String(sel).trim());
    } catch (e) { return false; }
  }

  function sentenceBySid(sid) {
    const rec = S.sentById.get(Number(sid));
    if (!rec || !rec.block || !rec.block.tr) return null;
    try { return rec.block.tr.querySelector('vl-s[data-sid="' + Number(sid) + '"]'); } catch (e) { return null; }
  }

  function sentenceFromEvent(e) {
    const path = e.composedPath ? e.composedPath() : [];
    for (const n of path) {
      if (n && n.nodeType === 1 && n.tagName === 'VL-S') {
        const sid = Number(n.getAttribute('data-sid'));
        return sid ? { sid, el: n } : null;
      }
    }
    let t = e.target;
    try { t = t && t.closest ? t.closest('vl-s') : null; } catch (e2) { t = null; }
    if (!t) return null;
    const sid = Number(t.getAttribute('data-sid'));
    return sid ? { sid, el: t } : null;
  }

  // Khối link: vl-tr nằm trong <a> hoặc là khối mà >= 80% chữ nằm trong <a>.
  function attachInspector(tr, b, anchor) {
    let insideAnchor = false;
    try { insideAnchor = !!(b.el && b.el.closest && b.el.closest('a')); } catch (e) { insideAnchor = false; }
    const linkMode = !!anchor || insideAnchor;

    if (linkMode) {
      // Link vẫn bấm được; chỉ hiện 🔍 khi rê chuột lên câu.
      tr.addEventListener('mouseover', (e) => {
        if (!S.on) return;
        const hit = sentenceFromEvent(e);
        if (hit) showSearch(hit.el, hit.sid);
      });
      tr.addEventListener('mouseout', (e) => {
        const to = e.relatedTarget;
        if (to && (to === S.searchBtn || (to.closest && to.closest('.vl-pt-search')))) return;
        hideSearchSoon();
      });
      return;
    }

    // Chặn trang điều hướng ở mousedown/pointerdown nhưng vẫn cho bôi đen.
    for (const t of ['pointerdown', 'mousedown', 'pointerup', 'mouseup']) {
      tr.addEventListener(t, (e) => { e.stopPropagation(); });
    }
    tr.addEventListener('click', (e) => {
      if (!S.on) return;
      const hit = sentenceFromEvent(e);
      if (!hit) return;
      if (hasSelection()) return; // vừa kéo bôi đen -> không mở
      e.preventDefault();
      e.stopPropagation();
      clearSearch();
      openPopover(hit.sid, hit.el);
    });
  }

  function clearSearch() {
    clearTimeout(S.searchHideTimer);
    S.searchHideTimer = 0;
    S.searchSid = 0;
    if (S.searchBtn) {
      try { S.searchBtn.remove(); } catch (e) { /* ignore */ }
      S.searchBtn = null;
    }
  }

  function hideSearchSoon() {
    if (!S.searchBtn) return;
    clearTimeout(S.searchHideTimer);
    S.searchHideTimer = setTimeout(() => { S.searchHideTimer = 0; clearSearch(); }, 180);
  }

  function showSearch(vs, sid) {
    if (!S.shadow || !vs || !vs.isConnected) return;
    clearTimeout(S.searchHideTimer);
    S.searchHideTimer = 0;
    if (!S.searchBtn) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vl-pt-search';
      btn.textContent = '🔍';
      btn.title = 'Soi câu';
      btn.addEventListener('mousedown', (e) => e.stopPropagation());
      btn.addEventListener('mouseenter', () => { clearTimeout(S.searchHideTimer); S.searchHideTimer = 0; });
      btn.addEventListener('mouseleave', () => hideSearchSoon());
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const id = Number(btn.getAttribute('data-sid')) || 0;
        const el = sentenceBySid(id);
        clearSearch();
        if (id) openPopover(id, el);
      });
      S.shadow.appendChild(btn);
      S.searchBtn = btn;
    }
    const btn = S.searchBtn;
    btn.setAttribute('data-sid', String(sid));
    btn.hidden = false;
    btn.style.left = '0px';
    btn.style.top = '0px';
    const r = vs.getBoundingClientRect();
    const w = btn.offsetWidth || 24;
    const h = btn.offsetHeight || 24;
    const vw = window.innerWidth || 360;
    const vh = window.innerHeight || 640;
    let left = r.right + 2;
    let top = r.top + r.height / 2 - h / 2;
    left = Math.max(4, Math.min(left, vw - w - 4));
    top = Math.max(4, Math.min(top, vh - h - 4));
    btn.style.left = Math.round(left) + 'px';
    btn.style.top = Math.round(top) + 'px';
    S.searchSid = sid;
  }

  function mkEl(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  // Tô sáng cụm từ trong EN/VI bằng text node + <mark> (không dùng innerHTML).
  function renderHighlight(container, text, phrase) {
    if (!container) return;
    text = String(text == null ? '' : text);
    phrase = String(phrase == null ? '' : phrase);
    while (container.firstChild) container.removeChild(container.firstChild);
    if (!phrase) { container.appendChild(document.createTextNode(text)); return; }
    const lower = text.toLowerCase();
    const p = phrase.toLowerCase();
    let i = 0;
    let found = false;
    let idx;
    while ((idx = lower.indexOf(p, i)) !== -1) {
      found = true;
      if (idx > i) container.appendChild(document.createTextNode(text.slice(i, idx)));
      const m = document.createElement('mark');
      m.className = 'vl-pt-hl';
      m.textContent = text.slice(idx, idx + phrase.length);
      container.appendChild(m);
      i = idx + phrase.length;
    }
    if (!found) { container.appendChild(document.createTextNode(text)); return; }
    if (i < text.length) container.appendChild(document.createTextNode(text.slice(i)));
  }

  function positionPopover(p) {
    if (!p || !p.el) return;
    const r = p.anchor && p.anchor.getBoundingClientRect
      ? p.anchor.getBoundingClientRect()
      : { left: 16, top: 16, right: 16, bottom: 16, width: 0, height: 0 };
    p.el.style.left = '0px';
    p.el.style.top = '0px';
    const w = p.el.offsetWidth || 360;
    const h = p.el.offsetHeight || 200;
    const vw = window.innerWidth || 360;
    const vh = window.innerHeight || 640;
    let top = r.bottom + 8;
    if (top + h > vh - 8) top = r.top - h - 8;
    if (top < 8) top = 8;
    let left = r.left;
    const maxLeft = Math.max(8, vw - w - 8);
    if (left > maxLeft) left = maxLeft;
    if (left < 8) left = 8;
    p.el.style.left = Math.round(left) + 'px';
    p.el.style.top = Math.round(top) + 'px';
  }

  function closePopover() {
    const p = S.popover;
    if (!p) return;
    S.popover = null;
    S.lastSpeak = null;
    try { if (p.el && p.el.parentNode) p.el.parentNode.removeChild(p.el); } catch (e) { /* ignore */ }
  }

  function renderedSids() {
    const out = [];
    for (const b of S.blocks.values()) {
      if (b.pending || !b.tr || !b.el || !b.el.isConnected) continue;
      for (const s of b.sentences) if (s.state === 'done' || s.state === 'fail') out.push(s.sid);
    }
    return out;
  }

  function navPopover(dir) {
    const p = S.popover;
    if (!p) return;
    const ids = renderedSids();
    const i = ids.indexOf(p.sid);
    if (i < 0) return;
    const j = i + dir;
    if (j < 0 || j >= ids.length) return;
    const sid = ids[j];
    openPopover(sid, sentenceBySid(sid));
  }

  function onPopKey(e) {
    if (!S.popover) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (isTypingTarget(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
    navPopover(e.key === 'ArrowLeft' ? -1 : 1);
  }

  // Bấm ra ngoài popover (không phải UI của mình) -> đóng
  function onPopOutside(e) {
    if (!S.popover) return;
    const path = e.composedPath ? e.composedPath() : [];
    if (S.host && path.includes(S.host)) return;
    closePopover();
  }

  // Cuộn trang: popover bám theo câu; câu trôi khỏi màn hình thì đóng
  let popScrollRaf = 0;
  function onPopScroll() {
    if (!S.popover || popScrollRaf) return;
    popScrollRaf = requestAnimationFrame(() => {
      popScrollRaf = 0;
      const p = S.popover;
      if (!p) return;
      const a = p.anchor;
      if (!a || !a.isConnected) { closePopover(); return; }
      const r = a.getBoundingClientRect();
      if (r.bottom < 0 || r.top > (window.innerHeight || 640)) { closePopover(); return; }
      positionPopover(p);
    });
  }

  async function speakRec(rec) {
    if (!rec) return;
    const same = S.lastSpeak && S.lastSpeak.sid === rec.sid;
    const slow = !!(same && S.lastSpeak.count >= 1);
    S.lastSpeak = { sid: rec.sid, count: same ? S.lastSpeak.count + 1 : 1 };
    await sendMsg({ type: 'speakSentence', en: rec.en, slow });
  }

  function openPopover(sid, anchorEl) {
    const rec = S.sentById.get(Number(sid));
    if (!rec || !S.shadow) return;
    closePopover();
    clearSearch();

    const p = { sid: rec.sid, el: null, anchor: anchorEl || sentenceBySid(rec.sid), panel: null, rec };
    const pop = mkEl('div', 'vl-pt-pop');
    pop.setAttribute('role', 'dialog');

    // EN + 🔊
    const enRow = mkEl('div', 'vl-pt-pop-row');
    const enSpan = mkEl('span', 'vl-pt-pop-en');
    enSpan.setAttribute('data-role', 'en');
    enSpan.textContent = rec.en;
    const speak = mkEl('button', 'vl-pt-pop-speak', '🔊');
    speak.type = 'button';
    speak.title = 'Đọc câu (bấm lần hai để đọc chậm)';
    speak.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      speakRec(rec);
    });
    enRow.append(enSpan, speak);
    pop.appendChild(enRow);

    // VI
    const viRow = mkEl('div', 'vl-pt-pop-row vl-pt-pop-vi');
    viRow.setAttribute('data-role', 'vi');
    viRow.textContent = rec.vi || 'Chưa có bản dịch.';
    pop.appendChild(viRow);

    // Khu phân tích (chip, cấu trúc, ngữ pháp)
    const panel = mkEl('div', 'vl-pt-pop-panel');
    pop.appendChild(panel);
    p.panel = panel;

    // Điều hướng ← →
    const nav = mkEl('div', 'vl-pt-pop-nav');
    const prev = mkEl('button', 'vl-pt-btn', '←');
    prev.type = 'button';
    const next = mkEl('button', 'vl-pt-btn', '→');
    next.type = 'button';
    const ids = renderedSids();
    const idx = ids.indexOf(rec.sid);
    prev.disabled = !(idx > 0);
    next.disabled = !(idx >= 0 && idx < ids.length - 1);
    prev.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); navPopover(-1); });
    next.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); navPopover(1); });
    const pos = mkEl('span', 'vl-pt-count', (idx >= 0 ? (idx + 1) : '?') + '/' + ids.length);
    nav.append(prev, pos, next);
    pop.appendChild(nav);

    p.el = pop;
    S.popover = p;
    S.shadow.appendChild(pop);
    positionPopover(p);

    renderAnalysisFor(p, rec);
  }

  function panelClear(p) {
    if (!p || !p.panel) return;
    while (p.panel.firstChild) p.panel.removeChild(p.panel.firstChild);
  }

  function renderSkeleton(p) {
    if (!p || !p.panel) return;
    panelClear(p);
    p.panel.appendChild(mkEl('div', 'vl-pt-skel'));
    p.panel.appendChild(mkEl('div', 'vl-pt-skel w70'));
    p.panel.appendChild(mkEl('div', 'vl-pt-skel w50'));
    positionPopover(p);
  }

  function renderAnalysis(p, rec, data) {
    if (!p || !p.panel) return;
    panelClear(p);
    const pairs = (Array.isArray(data.pairs) ? data.pairs : [])
      .filter((x) => x && x.en && x.vi).slice(0, 8);
    if (pairs.length) {
      const chips = mkEl('div', 'vl-pt-pop-chips');
      const enSpan = p.el.querySelector('[data-role="en"]');
      const viSpan = p.el.querySelector('[data-role="vi"]');
      for (const pair of pairs) {
        const chip = mkEl('span', 'vl-pt-chip');
        const txt = mkEl('span', 'vl-pt-chip-text', pair.en + ' → ' + pair.vi);
        const plus = mkEl('button', 'vl-pt-chip-plus', '+');
        plus.type = 'button';
        plus.title = 'Lưu cặp từ';
        chip.addEventListener('mouseenter', () => {
          renderHighlight(enSpan, rec.en, pair.en);
          renderHighlight(viSpan, rec.vi || 'Chưa có bản dịch.', pair.vi);
        });
        chip.addEventListener('mouseleave', () => {
          renderHighlight(enSpan, rec.en, '');
          renderHighlight(viSpan, rec.vi || 'Chưa có bản dịch.', '');
        });
        plus.addEventListener('click', async (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (plus.disabled) return;
          plus.disabled = true;
          const r = await sendMsg({ type: 'addWord', en: pair.en, vi: pair.vi });
          const done = mkEl('span', 'vl-pt-chip-done');
          if (r && r.ok) {
            done.textContent = r.status === 'updated' ? 'Đã cập nhật' : 'Đã lưu';
          } else {
            done.className = 'vl-pt-chip-done vl-pt-err';
            done.textContent = (r && r.error) || 'Lỗi';
            plus.disabled = false;
          }
          chip.appendChild(done);
        });
        chip.append(txt, plus);
        chips.appendChild(chip);
      }
      p.panel.appendChild(chips);
    }

    if (data.structure) {
      const row = mkEl('div', 'vl-pt-pop-row');
      row.appendChild(mkEl('span', 'vl-pt-pop-label', 'Cấu trúc:'));
      row.appendChild(document.createTextNode(data.structure));
      p.panel.appendChild(row);
    }

    const grammar = (Array.isArray(data.grammar) ? data.grammar : [])
      .filter((g) => g && (g.name || g.explain)).slice(0, 3);
    if (grammar.length) {
      const ul = mkEl('ul', 'vl-pt-pop-grammar');
      for (const g of grammar) {
        const li = document.createElement('li');
        if (g.name) li.appendChild(mkEl('b', '', g.name));
        if (g.name && g.explain) li.appendChild(document.createTextNode(': '));
        if (g.explain) li.appendChild(document.createTextNode(g.explain));
        ul.appendChild(li);
      }
      p.panel.appendChild(ul);
    }

    if (!pairs.length && !data.structure && !grammar.length) {
      p.panel.appendChild(mkEl('div', 'vl-pt-pop-msg', 'Không có gợi ý cho câu này.'));
    }
    positionPopover(p);
  }

  function renderError(p, rec, message) {
    if (!p || !p.panel) return;
    panelClear(p);
    const row = mkEl('div', 'vl-pt-pop-msg vl-pt-err', message || 'Không phân tích được câu.');
    const retry = mkEl('button', 'vl-pt-pop-errbtn', 'Thử lại');
    retry.type = 'button';
    retry.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      S.analyze.delete(rec.sid);
      renderAnalysisFor(p, rec);
    });
    row.appendChild(retry);
    p.panel.appendChild(row);
    positionPopover(p);
  }

  function renderAnalysisFor(p, rec) {
    if (!p || !rec) return;
    const cached = S.analyze.get(rec.sid);
    if (cached && cached.state === 'done') { renderAnalysis(p, rec, cached.data); return; }
    if (cached && cached.state === 'error') { renderError(p, rec, cached.error); return; }
    renderSkeleton(p);
    if (cached && cached.state === 'loading') return;

    const entry = { state: 'loading' };
    S.analyze.set(rec.sid, entry);
    const myGen = S.gen;
    sendMsg({ type: 'aiAnalyzeSentence', en: rec.en, vi: rec.vi || '' }).then((r) => {
      if (myGen !== S.gen) return;
      if (r && r.ok) {
        entry.state = 'done';
        entry.data = {
          pairs: Array.isArray(r.pairs) ? r.pairs : [],
          structure: typeof r.structure === 'string' ? r.structure : '',
          grammar: Array.isArray(r.grammar) ? r.grammar : []
        };
      } else {
        entry.state = 'error';
        entry.error = (r && r.error) || 'Không phân tích được câu.';
      }
      if (S.popover && S.popover.sid === rec.sid) {
        if (entry.state === 'done') renderAnalysis(S.popover, rec, entry.data);
        else renderError(S.popover, rec, entry.error);
      }
    });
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
      const btnRemember = mk('Nhớ cho trang này');
      btnRemember.hidden = true;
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
      btnRemember.addEventListener('click', () => rememberPage());
      btnSettings.addEventListener('click', () => { sendMsg({ type: 'openOptions', page: 'ai' }); });

      bar.append(btnA, btnB, btnPause, btnRemove, btnPick, btnRemember, counter, msg, btnSettings);
      S.shadow.appendChild(bar);
      S.bar = { bar, btnA, btnB, btnPause, btnRemove, btnPick, btnRemember, counter, msg, btnSettings };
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
      t.btnRemember.hidden = !S.canRemember;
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
    // M2: đóng popover soi câu trước khi dừng hàng đợi.
    if (S.popover) { closePopover(); return; }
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
    document.addEventListener('keydown', onPopKey, true);
    document.addEventListener('pointerdown', onPopOutside, true);
    window.addEventListener('scroll', onPopScroll, true);
    window.addEventListener('resize', onPopScroll);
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
    document.removeEventListener('keydown', onPopKey, true);
    document.removeEventListener('pointerdown', onPopOutside, true);
    window.removeEventListener('scroll', onPopScroll, true);
    window.removeEventListener('resize', onPopScroll);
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
    S.canRemember = true;
    updateToolbar();
  }

  // Lưu container người dùng chọn thành rule "nhớ cho trang này".
  async function rememberPage() {
    if (!S.root) return;
    let selector = null;
    try {
      if (window.VLPT && typeof VLPT.stableSelector === 'function') selector = VLPT.stableSelector(S.root);
    } catch (e) { selector = null; }
    if (!selector) {
      setStatus('Trang này không có cấu trúc ổn định để nhớ.');
      return;
    }
    const host = location.host;
    const rule = {
      id: 'user-' + host,
      match: { host },
      root: selector,
      blocks: null,
      dynamic: true,
      source: 'user'
    };
    const rules = await readPageRules();
    const next = rules.filter((r) => !(r && (r.id === rule.id ||
      (r.source === 'user' && r.match && matchHost(r.match.host, host)))));
    next.push(rule);
    try {
      chrome.storage.local.set({ pageRules: next });
      setStatus('Đã nhớ vùng nội dung cho trang này.');
    } catch (e) {
      setStatus('Không lưu được. Thử lại sau.');
    }
  }

  // So host trong rule với host hiện tại (chuỗi hoặc mảng), không phân biệt hoa thường.
  function matchHost(h, host) {
    if (h == null) return false;
    const list = Array.isArray(h) ? h : [h];
    const cur = String(host || '').toLowerCase();
    return list.some((x) => String(x || '').toLowerCase() === cur);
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
    S.firstBatch = true;
    disconnectStreams();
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
    closePopover();
    clearSearch();
    S.analyze.clear();
    S.lastSpeak = null;
    S.canRemember = false;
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
