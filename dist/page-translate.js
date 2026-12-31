/* File sinh ra từ src/ bằng "npm run build" — đừng sửa trực tiếp */
(() => {
  // src/core/settings/defaults.js
  var DEFAULT_MODES = {
    meaning: true,
    // EN -> nghĩa tiếng Việt (miễn phí)
    reverse: false,
    // nghĩa tiếng Việt -> EN (miễn phí)
    choice: false,
    // trắc nghiệm 4 đáp án (miễn phí, cần >= 4 từ)
    cloze: false,
    // điền từ vào câu (dùng câu ví dụ đã lưu, hoặc AI tạo câu mới)
    speak: false
    // đọc to từ, Deepgram nhận diện (cần Deepgram + micro)
  };
  var DEFAULT_SETTINGS = {
    enabled: true,
    minMinutes: 10,
    maxMinutes: 30,
    ignoreAccents: true,
    autoLearnStreak: 0,
    accent: "us",
    autoSpeak: false,
    pauseMedia: true,
    // tạm dừng video/nhạc khi hỏi, trả lời xong tự phát tiếp
    modes: { ...DEFAULT_MODES },
    aiAutoFill: true,
    // AI: tự điền nghĩa khi mở hộp lưu từ
    aiGrade: true,
    // AI: chấm mềm khi câu trả lời không khớp chữ
    voiceAnswer: false,
    // Deepgram: hiện nút micro để trả lời bằng giọng nói
    translateStyle: "natural",
    // key của TRANSLATE_STYLES
    translateInstructions: "",
    // hướng dẫn thêm do người dùng tự viết (tối đa 1000 ký tự)
    translateTemplate: "",
    // '' = dùng DEFAULT_TRANSLATE_TEMPLATE
    quickTranslate: true,
    // hiện nút Dịch nhỏ cạnh chữ vừa bôi đen (khi đã cấu hình AI)
    translateApplyToFill: true,
    // áp dụng phong cách dịch cho "Tự điền khi lưu từ"
    translateTrigger: "altdblclick",
    // 'altdblclick' = giữ Alt + nhấp đúp vào từ; 'ctrldouble' = nhấn Ctrl 2 lần khi đang bôi đen; 'off'
    aiNoThink: true,
    // AI: yêu cầu model tắt/giảm "suy nghĩ" để trả lời nhanh hơn
    quickSource: "mt",
    // Alt+W: 'mt' = Microsoft/Google trước; 'ai' = AI của bạn trước (hiểu ngữ cảnh)
    pageTrMode: "a",
    // Dịch trang: 'a' = thay chữ gốc bằng tiếng Việt; 'b' = song ngữ
    pageTrMaxBlocks: 300,
    // Dịch trang: trần số khối dịch mỗi lần bật
    dubSource: "youtube",
    // Lời thoại lấy từ: 'youtube' = phụ đề của YouTube; 'auto' = phụ đề của kênh, còn lại thì nghe; 'listen' = luôn nghe
    dubEar: "deepgram",
    // Ai nghe tiếng video: 'deepgram', hoặc 'server' = máy chủ nghe của người dùng
    dubVoice: "edge-female",
    // Thuyết minh YouTube: 'edge-female' = Hoài My, 'edge-male' = Nam Minh, 'tts' = máy chủ TTS của người dùng
    dubEdgeVoice: "edge-female",
    // Thuyết minh: giọng Edge đọc thay khi máy chủ TTS lỗi (= giọng Edge chọn gần nhất)
    dubOrigVolume: 15,
    // Thuyết minh: % âm lượng tiếng gốc (0–50)
    dubRate: 0,
    // Thuyết minh: tốc độ đọc người dùng chọn (0.5–2); 0 = tự động theo hình
    dubMaxRate: 1.4,
    // Thuyết minh: đọc nhanh nhất bao nhiêu khi để tự động (1–2)
    dubCapEn: true,
    // Phụ đề của Vocab Lock trên YouTube: dòng tiếng Anh
    dubCapVi: false,
    // như trên: dòng tiếng Việt (bật tắt độc lập với dòng tiếng Anh)
    dubCapFont: "",
    // Phụ đề khi thuyết minh: tên phông trên máy; '' = theo YouTube
    dubCapSize: 100,
    // Phụ đề: % so với cỡ chữ người xem đặt trong YouTube (50–300)
    dubCapAlign: "center",
    // Phụ đề: 'center' | 'left' | 'right'
    deepgramVoice: "aura-2-thalia-en"
    // Giọng Deepgram Aura đọc câu ở popover soi câu
  };
  var TRANSLATE_STYLES = {
    natural: {
      label: "Tự nhiên, dễ hiểu",
      desc: "Mặc định — dịch như người Việt nói, không dịch word-by-word",
      prompt: "Translate naturally, the way a native Vietnamese speaker would say it. Avoid word-by-word translation."
    },
    concise: {
      label: "Ngắn gọn",
      desc: "1–2 nghĩa ngắn, giải thích tối đa 1 câu",
      prompt: "Be very brief: at most 2 short meanings and at most one short sentence per template line."
    },
    dictionary: {
      label: "Chi tiết kiểu từ điển",
      desc: "Các nghĩa chính, sắc thái, cụm từ hay đi kèm",
      prompt: "Write like a learner's dictionary: main senses, register (formal/informal), common collocations."
    },
    casual: {
      label: "Đời thường, thân mật",
      desc: "Tiếng Việt nói hằng ngày",
      prompt: "Use everyday, casual spoken Vietnamese."
    },
    technical: {
      label: "Chuyên ngành IT / kỹ thuật",
      desc: "Giữ thuật ngữ tiếng Anh dân IT hay dùng (deploy, commit…)",
      prompt: "Assume a software/IT context. Keep English technical terms that Vietnamese developers normally keep (e.g. deploy, commit, merge) and explain them in Vietnamese."
    },
    academic: {
      label: "Học thuật, trang trọng",
      desc: "Văn phong chính xác, trang trọng",
      prompt: "Use formal, precise academic Vietnamese."
    },
    custom: { label: "Tuỳ chỉnh", desc: "Chỉ dùng hướng dẫn bạn tự viết bên dưới", prompt: "" }
  };
  var TRANSLATE_TRIGGERS = {
    altdblclick: { label: "Giữ Alt + nhấp đúp vào từ", desc: "Mặc định — ít khi bấm nhầm" },
    ctrldouble: { label: "Nhấn Ctrl 2 lần khi đang bôi đen", desc: "Không cần chuột" },
    off: { label: "Tắt", desc: "Chỉ dùng nút ✨, chuột phải hoặc phím tắt" }
  };
  function normSettings(s) {
    s = s || {};
    const out = { ...DEFAULT_SETTINGS, ...s, modes: { ...DEFAULT_MODES, ...s.modes || {} } };
    if (!TRANSLATE_STYLES[out.translateStyle]) out.translateStyle = "natural";
    if (!TRANSLATE_TRIGGERS[out.translateTrigger]) out.translateTrigger = "altdblclick";
    if (out.quickSource !== "ai") out.quickSource = "mt";
    if (out.dubSource === "deepgram") out.dubSource = "listen";
    if (out.dubSource !== "auto" && out.dubSource !== "listen") out.dubSource = "youtube";
    if (out.dubEar !== "server") out.dubEar = "deepgram";
    if (out.dubVoice !== "edge-male" && out.dubVoice !== "tts") out.dubVoice = "edge-female";
    if (out.dubVoice !== "tts") out.dubEdgeVoice = out.dubVoice;
    else if (out.dubEdgeVoice !== "edge-male") out.dubEdgeVoice = "edge-female";
    const num = (v, lo, hi, def) => v !== "" && v != null && Number.isFinite(Number(v)) ? Math.min(hi, Math.max(lo, Number(v))) : def;
    out.dubOrigVolume = num(out.dubOrigVolume, 0, 50, 15);
    out.dubRate = Number(out.dubRate) ? num(out.dubRate, 0.5, 2, 0) : 0;
    out.dubMaxRate = num(out.dubMaxRate, 1, 2, 1.4);
    out.dubCapEn = out.dubCapEn !== false;
    out.dubCapVi = out.dubCapVi === true;
    delete out.dubCapLang;
    out.dubCapSize = num(out.dubCapSize, 50, 300, 100);
    if (out.dubCapAlign !== "left" && out.dubCapAlign !== "right") out.dubCapAlign = "center";
    out.dubCapFont = String(out.dubCapFont || "").replace(/["'\\;{}<>\u0000-\u001f]/g, "").trim().slice(0, 80);
    return out;
  }

  // src/core/page/sentences.js
  var VN_RE = /[ăâđêôơưĂÂĐÊÔƠƯạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹẠẢẤẦẨẪẬẮẰẲẴẶẸẺẼẾỀỂỄỆỈỊỌỎỐỒỔỖỘỚỜỞỠỢỤỦỨỪỬỮỰỲỴỶỸ]/g;
  var ABBR = [
    "e.g.",
    "i.e.",
    "etc.",
    "vs.",
    "Mr.",
    "Mrs.",
    "Ms.",
    "Dr.",
    "St.",
    "No.",
    "U.S.",
    "U.K.",
    "Inc.",
    "Ltd.",
    "Jr.",
    "Sr.",
    "Fig.",
    "approx."
  ];
  function normText(s) {
    return String(s == null ? "" : s).replace(/\s+/g, " ").trim();
  }
  function countLetters(text) {
    const m = String(text || "").match(new RegExp("\\p{L}", "gu"));
    return m ? m.length : 0;
  }
  function isVietnamese(text) {
    const s = String(text || "");
    const letters = countLetters(s);
    if (!letters) return false;
    const vn = (s.match(VN_RE) || []).length;
    return vn / letters >= 0.08;
  }
  function endsWithAbbr(seg) {
    const t = String(seg || "").trim();
    return ABBR.some((a) => t.endsWith(a));
  }
  function cutLong(s) {
    const out = [];
    let rest = s;
    const LIMIT = 598;
    while (rest.length > 600) {
      let cut = Math.max(rest.lastIndexOf("; ", LIMIT), rest.lastIndexOf(", ", LIMIT));
      let delim = 2;
      if (cut < 1) {
        cut = rest.lastIndexOf(" ", LIMIT);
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
    const s = normText(text || "");
    if (!s) return [];
    let segs;
    try {
      const segmenter = new Intl.Segmenter("en", { granularity: "sentence" });
      segs = [...segmenter.segment(s)].map((x) => x.segment);
    } catch (e) {
      segs = s.match(/[^.!?]+[.!?]*/g) || [s];
    }
    const merged = [];
    for (let i = 0; i < segs.length; i++) {
      let cur = segs[i];
      while (i < segs.length - 1 && endsWithAbbr(cur)) {
        cur = cur.trim() + " " + segs[i + 1].trim();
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

  // src/core/util/text.js
  function hashText(text) {
    const s = String(text == null ? "" : text);
    let h2 = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h2 ^= s.charCodeAt(i);
      h2 = Math.imul(h2, 16777619);
    }
    return (h2 >>> 0).toString(16).padStart(8, "0");
  }

  // src/core/util/array.js
  function toArray(v) {
    if (v == null) return [];
    return Array.isArray(v) ? v : [v];
  }

  // src/features/page-translate/visibility.js
  var EXCLUDE_SEL = 'nav, aside, footer, header, form, [role="navigation"], [aria-hidden="true"]';
  function isHidden(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.hidden) return true;
    if (el.getAttribute && el.getAttribute("aria-hidden") === "true") return true;
    const st = el.style;
    if (st && (st.display === "none" || st.visibility === "hidden")) return true;
    if (typeof el.checkVisibility === "function") {
      try {
        if (!el.checkVisibility({ visibilityProperty: true })) return true;
      } catch (e) {
      }
    }
    try {
      const win = el.ownerDocument && el.ownerDocument.defaultView;
      const cs = win && win.getComputedStyle ? win.getComputedStyle(el) : null;
      if (cs && (cs.display === "none" || cs.visibility === "hidden")) return true;
    } catch (e) {
    }
    return false;
  }
  function inExcluded(el) {
    if (!el || el.nodeType !== 1) return false;
    try {
      return !!el.closest(EXCLUDE_SEL);
    } catch (e) {
      return false;
    }
  }

  // src/features/page-translate/blocks.js
  var BLOCK_TAGS = "p, li, h1, h2, h3, h4, h5, h6, blockquote, td, th, dd, dt, figcaption, summary";
  var SKIP_DEFAULT = "pre, code, kbd, samp, script, style, svg, math, noscript, textarea, input, select, button, [contenteditable], vl-tr, [data-vl-pt]";
  var blockSkipMemo = /* @__PURE__ */ new WeakMap();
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
    return [BLOCK_TAGS].concat(extra).join(", ");
  }
  function combinedSkipSel(rule) {
    const extra = rule && rule.skip ? toArray(rule.skip) : [];
    return [SKIP_DEFAULT].concat(extra).join(", ");
  }
  function blockText(el, rule) {
    if (!el || el.nodeType !== 1) return "";
    const skipSel = rule ? combinedSkipSel(rule) : blockSkipMemo.get(el) || SKIP_DEFAULT;
    const doc = el.ownerDocument;
    if (!doc || !doc.createTreeWalker) return normText(el.textContent || "");
    const parts = [];
    let walker;
    try {
      walker = doc.createTreeWalker(el, 4, null);
    } catch (e) {
      return normText(el.textContent || "");
    }
    let node;
    while (node = walker.nextNode()) {
      const raw = node.nodeValue || "";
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
        if (skipEl.tagName === "CODE" && !skipEl.closest("pre")) {
          const t = normText(raw);
          if (t) parts.push("`" + t + "`");
        }
        continue;
      }
      parts.push(raw);
    }
    return normText(parts.join(""));
  }
  function collectBlocks(root, rule, max) {
    const limit = max == null ? 300 : Math.max(0, Math.floor(max));
    const out = [];
    if (!root || root.nodeType !== 1 || limit === 0) return out;
    const blockSel = combinedBlockSel(rule);
    const skipSel = combinedSkipSel(rule);
    const consider = (el) => {
      if (!el || el.nodeType !== 1 || out.length >= limit) return;
      if (!isBlockEl(el, blockSel)) return;
      try {
        if (el.querySelector(blockSel)) return;
      } catch (e) {
      }
      try {
        if (el.closest(skipSel)) return;
      } catch (e) {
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

  // src/features/page-translate/article.js
  var settled = (s) => s.state === "done" || s.state === "fail";
  function createArticle({ rule, maxBlocks }) {
    const blocks = /* @__PURE__ */ new Map();
    let nextBlock = 1, nextSentence = 1;
    function setText2(b, text) {
      for (const s of b.sentences) s.state = "gone";
      b.text = text;
      b.hash = hashText(text);
      b.sentences = (splitSentences(text) || []).map((t) => String(t).trim()).filter(Boolean).map((en) => ({ sid: nextSentence++, en, vi: "", state: "idle", retry: 0, block: b }));
    }
    return {
      rule,
      get size() {
        return blocks.size;
      },
      get full() {
        return blocks.size >= maxBlocks;
      },
      all: () => [...blocks.values()],
      /** Chữ gốc của phần tử, không tính bản dịch đã chèn */
      textOf: (el) => blockText(el, rule) || "",
      hashOf: hashText,
      setText: setText2,
      add(el) {
        if (!el || el.nodeType !== 1 || blocks.size >= maxBlocks || el.hasAttribute("data-vl-pt")) return null;
        const b = { id: nextBlock, el, sentences: [], tr: null, pending: true, fontSize: "", edits: 0, replaced: [] };
        setText2(b, blockText(el, rule) || "");
        if (!b.sentences.length) return null;
        nextBlock++;
        blocks.set(b.id, b);
        el.setAttribute("data-vl-pt", String(b.id));
        el.setAttribute("data-vl-pending", "");
        return b;
      },
      drop(b) {
        for (const s of b.sentences) s.state = "gone";
        blocks.delete(b.id);
      },
      /** Khối chứa phần tử (kể cả khi sự kiện đi qua shadow root) */
      fromPath: (path) => {
        const el = path.find((n) => n && n.nodeType === 1 && n.hasAttribute("data-vl-pt"));
        return el && blocks.get(Number(el.getAttribute("data-vl-pt"))) || null;
      },
      fromNode: (n) => {
        const el = n && n.nodeType === 1 ? n.closest("[data-vl-pt]") : null;
        return el && blocks.get(Number(el.getAttribute("data-vl-pt"))) || null;
      },
      sentence: (sid) => [...blocks.values()].flatMap((b) => b.sentences).find((s) => s.sid === sid) || null,
      /** Các câu đã hiện bản dịch, theo thứ tự trên trang */
      shown: () => [...blocks.values()].filter((b) => !b.pending && b.tr && b.el.isConnected).flatMap((b) => b.sentences.filter(settled))
    };
  }

  // src/ui/dom.js
  function h(tag, attrs = {}, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "value") el.value = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const c of children.flat()) {
      if (c == null || c === false) continue;
      el.append(c.nodeType ? c : document.createTextNode(String(c)));
    }
    return el;
  }
  var isTyping = (t) => !!t && t.nodeType === 1 && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);

  // src/ui/place.js
  var MARGIN = 8;
  var M = MARGIN;
  function placeNear(card, rect, { pin = false } = {}) {
    if (!card) return;
    const vw = window.innerWidth, vh = window.innerHeight;
    const w = card.offsetWidth || 360, hgt = card.offsetHeight || 200;
    const at = (left, top2) => {
      card.style.left = `${left}px`;
      card.style.top = `${top2}px`;
    };
    const corner = () => at(Math.max(M, vw - w - 16), 16);
    if (!rect) return corner();
    const above = rect.top - hgt - M;
    let top = rect.bottom + M;
    if (rect.above && above >= M) top = above;
    if (top + hgt > vh - M) {
      if (above < M && !pin) return corner();
      top = Math.max(M, above);
    }
    at(Math.max(M, Math.min(rect.left, vw - w - M)), top);
  }

  // src/features/page-translate/sentence-box.js
  var NO_VI = "Chưa có bản dịch.";
  var quiet = (fn) => (e) => {
    e.preventDefault();
    e.stopPropagation();
    fn(e);
  };
  function setText(el, text, phrase = "") {
    el.textContent = "";
    const lower = text.toLowerCase(), p = phrase.toLowerCase();
    let from = 0;
    for (let i = p ? lower.indexOf(p) : -1; i >= 0; i = lower.indexOf(p, from)) {
      el.append(text.slice(from, i), h("mark", { class: "vl-pt-hl" }, text.slice(i, i + p.length)));
      from = i + p.length;
    }
    el.append(text.slice(from));
  }
  var row = (label, text) => h("div", { class: "vl-pt-pop-row" }, h("span", { class: "vl-pt-pop-label" }, label), text);
  function createSentenceBox({ sentence, at, total, onGo, onSpeak, onSave }) {
    const vi = sentence.vi || NO_VI;
    const enText = h("span", { class: "vl-pt-pop-en" }, sentence.en);
    const viText = h("div", { class: "vl-pt-pop-row vl-pt-pop-vi" }, vi);
    const panel = h("div", { class: "vl-pt-pop-panel" });
    const go = (label, step, ok) => h("button", { class: "vl-pt-btn", type: "button", disabled: !ok, onclick: quiet(() => onGo(step)) }, label);
    const highlight = (pair) => {
      setText(enText, sentence.en, pair ? pair.en : "");
      setText(viText, vi, pair ? pair.vi : "");
    };
    function chip(pair) {
      const save = h("button", {
        class: "vl-pt-chip-plus",
        type: "button",
        title: "Lưu cặp từ",
        onclick: quiet(async () => {
          save.disabled = true;
          const r = await onSave(pair);
          const ok = !!(r && r.ok);
          save.disabled = ok;
          el.append(h(
            "span",
            { class: "vl-pt-chip-done" + (ok ? "" : " vl-pt-err") },
            ok ? r.status === "updated" ? "Đã cập nhật" : "Đã lưu" : r && r.error || "Lỗi"
          ));
        })
      }, "+");
      const el = h(
        "span",
        { class: "vl-pt-chip", onmouseenter: () => highlight(pair), onmouseleave: () => highlight(null) },
        h("span", { class: "vl-pt-chip-text" }, `${pair.en} → ${pair.vi}`),
        save
      );
      return el;
    }
    return {
      el: h(
        "div",
        { class: "vl-pt-pop", role: "dialog" },
        h(
          "div",
          { class: "vl-pt-pop-row" },
          enText,
          h("button", { class: "vl-pt-pop-speak", type: "button", title: "Đọc câu (bấm lần hai để đọc chậm)", onclick: quiet(onSpeak) }, "🔊")
        ),
        viText,
        panel,
        h("div", { class: "vl-pt-pop-nav" }, go("←", -1, at > 0), h("span", { class: "vl-pt-count" }, `${at < 0 ? "?" : at + 1}/${total}`), go("→", 1, at >= 0 && at < total - 1))
      ),
      showLoading() {
        panel.replaceChildren(...["", " w70", " w50"].map((w) => h("div", { class: "vl-pt-skel" + w })));
      },
      showError(message, onRetry) {
        panel.replaceChildren(h(
          "div",
          { class: "vl-pt-pop-msg vl-pt-err" },
          message,
          h("button", { class: "vl-pt-pop-errbtn", type: "button", onclick: quiet(onRetry) }, "Thử lại")
        ));
      },
      showAnalysis({ pairs = [], structure = "", grammar = [] }) {
        const chips = pairs.filter((x) => x && x.en && x.vi).slice(0, 8);
        const notes = grammar.filter((g) => g && (g.name || g.explain)).slice(0, 3);
        const parts = [
          chips.length ? h("div", { class: "vl-pt-pop-chips" }, chips.map(chip)) : null,
          structure ? row("Cấu trúc:", structure) : null,
          notes.length ? h("ul", { class: "vl-pt-pop-grammar" }, notes.map((g) => h("li", {}, g.name ? h("b", {}, g.name) : null, g.name && g.explain ? ": " : null, g.explain || null))) : null
        ].filter(Boolean);
        panel.replaceChildren(...parts.length ? parts : [h("div", { class: "vl-pt-pop-msg" }, "Không có gợi ý cho câu này.")]);
      }
    };
  }

  // src/features/page-translate/inspector.js
  var HIDE_MS = 180;
  var hasSelection = () => {
    const s = window.getSelection();
    return !!s && !s.isCollapsed && !!String(s).trim();
  };
  var clamp = (v, max) => Math.round(Math.max(4, Math.min(v, max)));
  function createInspector({ host, send, article }) {
    let open = null;
    let spoken = false;
    let finder = null, hideTimer = null, frame = 0, alive = true;
    const analyses = /* @__PURE__ */ new Map();
    const sentenceAt = (e) => {
      const el = e.composedPath().find((n) => n.nodeType === 1 && n.localName === "vl-s");
      const sid = el && Number(el.getAttribute("data-sid"));
      return sid ? article.sentence(sid) : null;
    };
    const elementOf = (s) => s.block.tr && s.block.tr.querySelector(`vl-s[data-sid="${s.sid}"]`);
    const place = () => placeNear(open.box.el, open.anchor ? open.anchor.getBoundingClientRect() : { left: 16, top: 16, bottom: 16 }, { pin: true });
    function close() {
      if (open) open.box.el.remove();
      open = null;
      spoken = false;
    }
    function show(sentence) {
      close();
      hideFinder();
      const all = article.shown(), at = all.indexOf(sentence);
      const box = createSentenceBox({
        sentence,
        at,
        total: all.length,
        onGo: go,
        onSpeak() {
          send({ type: "speakSentence", en: sentence.en, slow: spoken });
          spoken = true;
        },
        onSave: (pair) => send({ type: "addWord", en: pair.en, vi: pair.vi })
      });
      open = { sentence, box, anchor: elementOf(sentence) };
      host.show(box.el);
      analyze(sentence);
    }
    function go(step) {
      const all = article.shown(), next = all[all.indexOf(open.sentence) + step];
      if (all.includes(open.sentence) && next) show(next);
    }
    function paint() {
      const { sentence, box } = open, a = analyses.get(sentence.sid);
      if (a.state === "done") box.showAnalysis(a.data);
      else if (a.state === "error") box.showError(a.error, () => {
        analyses.delete(sentence.sid);
        analyze(sentence);
      });
      else box.showLoading();
      place();
    }
    async function analyze(sentence) {
      const known = analyses.get(sentence.sid);
      const entry = known || { state: "loading" };
      analyses.set(sentence.sid, entry);
      paint();
      if (known) return;
      const r = await send({ type: "aiAnalyzeSentence", en: sentence.en, vi: sentence.vi || "" });
      if (r && r.ok) Object.assign(entry, { state: "done", data: r });
      else Object.assign(entry, { state: "error", error: r && r.error || "Không phân tích được câu." });
      if (alive && open && open.sentence === sentence) paint();
    }
    function hideFinder() {
      clearTimeout(hideTimer);
      if (finder) finder.remove();
      finder = null;
    }
    const keepFinder = () => clearTimeout(hideTimer);
    function hideFinderSoon() {
      clearTimeout(hideTimer);
      hideTimer = setTimeout(hideFinder, HIDE_MS);
    }
    function showFinder(sentence) {
      hideFinder();
      const el = elementOf(sentence);
      if (!el) return;
      finder = h("button", {
        class: "vl-pt-search",
        type: "button",
        title: "Soi câu",
        onmouseenter: keepFinder,
        onmouseleave: hideFinderSoon,
        onclick(e) {
          e.preventDefault();
          show(sentence);
        }
      }, "🔍");
      host.show(finder);
      const r = el.getBoundingClientRect(), w = finder.offsetWidth, hgt = finder.offsetHeight;
      finder.style.left = `${clamp(r.right + 2, window.innerWidth - w - 4)}px`;
      finder.style.top = `${clamp(r.top + r.height / 2 - hgt / 2, window.innerHeight - hgt - 4)}px`;
    }
    function onKey(e) {
      if (!open || e.key !== "ArrowLeft" && e.key !== "ArrowRight" || isTyping(e.target)) return;
      e.preventDefault();
      e.stopPropagation();
      go(e.key === "ArrowLeft" ? -1 : 1);
    }
    const onPointer = (e) => {
      if (open && !host.hasEvent(e)) close();
    };
    function onScroll() {
      if (!open || frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (!open) return;
        const r = open.anchor && open.anchor.isConnected && open.anchor.getBoundingClientRect();
        if (!r || r.bottom < 0 || r.top > window.innerHeight) close();
        else place();
      });
    }
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("pointerdown", onPointer, true);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onScroll);
    return {
      get isOpen() {
        return !!open;
      },
      close,
      /** Gắn vào bản dịch vừa vẽ */
      attach(tr, inLink) {
        if (inLink) {
          tr.addEventListener("mouseover", (e) => {
            const s = sentenceAt(e);
            if (s) showFinder(s);
          });
          tr.addEventListener("mouseout", (e) => {
            if (!host.contains(e.relatedTarget)) hideFinderSoon();
          });
          return;
        }
        for (const type of ["pointerdown", "mousedown", "pointerup", "mouseup"]) tr.addEventListener(type, (e) => e.stopPropagation());
        tr.addEventListener("click", (e) => {
          const s = sentenceAt(e);
          if (!s || hasSelection()) return;
          e.preventDefault();
          e.stopPropagation();
          show(s);
        });
      },
      destroy() {
        alive = false;
        close();
        hideFinder();
        cancelAnimationFrame(frame);
        document.removeEventListener("keydown", onKey, true);
        document.removeEventListener("pointerdown", onPointer, true);
        window.removeEventListener("scroll", onScroll, true);
        window.removeEventListener("resize", onScroll);
      }
    };
  }

  // src/features/page-translate/main-content.js
  function hostMatches(pattern, host) {
    const p = String(pattern || "").toLowerCase();
    if (!p) return false;
    if (p.startsWith("*.")) {
      const base = p.slice(2);
      return host === base || host.endsWith("." + base);
    }
    return host === p;
  }
  function matchRule(rules, loc, doc) {
    if (!Array.isArray(rules) || !loc) return null;
    const host = String(loc.host || loc.hostname || "").toLowerCase();
    const pathname = String(loc.pathname || "");
    let generator = "";
    try {
      const meta = doc && doc.querySelector && doc.querySelector('meta[name="generator"]');
      generator = meta ? String(meta.getAttribute("content") || "").toLowerCase() : "";
    } catch (e) {
      generator = "";
    }
    for (const rule of rules) {
      const m = rule && rule.match;
      if (!m) continue;
      let ok = true;
      if (m.host != null) {
        const hosts = toArray(m.host);
        if (!hosts.length || !hosts.some((h2) => hostMatches(h2, host))) ok = false;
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
  function findThreadRoot(body) {
    const bodyLen = normText(body.textContent || "").length;
    let bestRoot2 = null;
    let bestTotal = 0;
    for (const parent of body.querySelectorAll("*")) {
      const groups = /* @__PURE__ */ new Map();
      for (const child of parent.children) {
        const cls = typeof child.className === "string" ? child.className.trim() : "";
        if (!cls) continue;
        if (isHidden(child) || inExcluded(child)) continue;
        const len = normText(child.textContent || "").length;
        if (len < 40) continue;
        const key = child.tagName + "|" + cls;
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
          bestRoot2 = parent;
        }
      }
    }
    if (bestRoot2 && bodyLen > 0 && bestTotal >= 0.3 * bodyLen) return bestRoot2;
    return null;
  }
  function hasDirectP(el) {
    for (const c of el.children) if (c.tagName === "P") return true;
    return false;
  }
  function bestArticle(doc) {
    const cands = /* @__PURE__ */ new Set();
    try {
      for (const el of doc.querySelectorAll('article, main, [role="main"], [itemprop="articleBody"]')) {
        cands.add(el);
      }
    } catch (e) {
    }
    try {
      for (const el of doc.querySelectorAll("div, section")) {
        if (hasDirectP(el)) cands.add(el);
      }
    } catch (e) {
    }
    let best = null;
    for (const el of cands) {
      if (isHidden(el) || inExcluded(el)) continue;
      const text = normText(el.textContent || "");
      const textLen = text.length;
      if (!textLen) continue;
      const pCount = el.querySelectorAll("p").length;
      const commas = (text.match(/,/g) || []).length;
      let linkLen = 0;
      for (const a of el.querySelectorAll("a")) {
        linkLen += normText(a.textContent || "").length;
      }
      const linkDensity = linkLen / Math.max(textLen, 1);
      let score = textLen / 100 + 3 * pCount + commas - 50 * linkDensity;
      try {
        if (el.matches('article, main, [itemprop="articleBody"]')) score *= 1.25;
      } catch (e) {
      }
      if (!best || score > best.score) best = { el, score };
    }
    return best;
  }
  function detectMain(doc, rule) {
    if (!doc || !doc.body) return { root: null, mode: "article", weak: true };
    if (rule) {
      let root = doc.body;
      if (rule.root) {
        try {
          root = doc.querySelector(rule.root) || doc.body;
        } catch (e) {
          root = doc.body;
        }
      }
      return { root, mode: "article", weak: false };
    }
    const threadRoot = findThreadRoot(doc.body);
    if (threadRoot) return { root: threadRoot, mode: "thread", weak: false };
    const best = bestArticle(doc);
    if (!best || best.score < 20) return { root: doc.body, mode: "article", weak: true };
    return { root: best.el, mode: "article", weak: false };
  }

  // src/core/page/site-rules.js
  var SITE_RULES = [
    {
      id: "hn",
      match: { host: ["news.ycombinator.com"], path: null, generator: null },
      root: null,
      blocks: [".titleline", ".commtext", ".toptext"],
      skip: [".reply"],
      dynamic: false,
      shadow: false,
      source: "builtin"
    },
    {
      id: "se",
      match: {
        host: ["stackoverflow.com", "*.stackexchange.com", "superuser.com", "serverfault.com", "askubuntu.com"],
        path: null,
        generator: null
      },
      root: null,
      blocks: [".s-prose", ".comment-copy"],
      skip: [],
      dynamic: false,
      shadow: false,
      source: "builtin"
    },
    {
      id: "github",
      match: { host: ["github.com"], path: null, generator: null },
      root: null,
      blocks: [".markdown-body", ".comment-body", ".js-comment-body"],
      skip: [],
      dynamic: true,
      shadow: false,
      source: "builtin"
    },
    {
      id: "discourse",
      match: { host: null, path: null, generator: "Discourse" },
      root: null,
      blocks: [".topic-post .cooked", ".fancy-title"],
      skip: [],
      dynamic: true,
      shadow: false,
      source: "builtin"
    },
    {
      id: "reddit",
      match: { host: ["www.reddit.com", "reddit.com"], path: null, generator: null },
      root: null,
      blocks: ['shreddit-post [slot="text-body"]', 'shreddit-post [slot="title"]', 'shreddit-comment [slot="comment"]'],
      skip: [],
      dynamic: true,
      shadow: true,
      source: "builtin"
    },
    {
      id: "x",
      match: { host: ["x.com", "twitter.com"], path: null, generator: null },
      root: null,
      blocks: ['[data-testid="tweetText"]'],
      skip: [],
      dynamic: true,
      shadow: false,
      source: "builtin"
    },
    {
      id: "lobsters",
      match: { host: ["lobste.rs"], path: null, generator: null },
      root: null,
      blocks: [".comment_text", ".story_text", ".link a.u-url"],
      skip: [],
      dynamic: false,
      shadow: false,
      source: "builtin"
    },
    {
      id: "devto",
      match: { host: ["dev.to"], path: null, generator: null },
      root: null,
      blocks: ["#article-body", ".comment__body"],
      skip: [],
      dynamic: true,
      shadow: false,
      source: "builtin"
    },
    {
      id: "hashnode",
      match: { host: ["*.hashnode.dev"], path: null, generator: null },
      root: null,
      blocks: ["#post-content-wrapper"],
      skip: [],
      dynamic: false,
      shadow: false,
      source: "builtin"
    },
    {
      id: "quora",
      match: { host: ["www.quora.com"], path: null, generator: null },
      root: null,
      blocks: [".q-box.qu-userSelect--text"],
      skip: [],
      dynamic: true,
      shadow: false,
      source: "builtin"
    },
    {
      id: "medium",
      match: { host: ["medium.com", "*.medium.com"], path: null, generator: null },
      root: null,
      blocks: ["article section"],
      skip: [],
      dynamic: false,
      shadow: false,
      source: "builtin"
    },
    {
      id: "substack",
      match: { host: ["*.substack.com"], path: null, generator: null },
      root: null,
      blocks: [".available-content", ".comment-body"],
      skip: [],
      dynamic: false,
      shadow: false,
      source: "builtin"
    },
    {
      id: "iximiuz",
      match: { host: ["labs.iximiuz.com"], path: null, generator: null },
      root: "main",
      blocks: null,
      skip: [".xterm", '[class*="terminal"]', "pre"],
      dynamic: true,
      shadow: false,
      source: "builtin"
    }
  ];

  // src/features/page-translate/page-rules.js
  function createPageRules(storage) {
    const saved = async () => {
      const { pageRules } = await storage.get("pageRules");
      return Array.isArray(pageRules) ? pageRules : [];
    };
    return {
      /** Quy tắc của người dùng được ưu tiên hơn quy tắc có sẵn */
      find: async () => matchRule([...await saved(), ...SITE_RULES], location, document),
      /** Nhớ vùng nội dung của trang này, thay cho lần nhớ trước */
      async remember(selector) {
        const { host } = location;
        const rule = { id: "user-" + host, match: { host }, root: selector, blocks: null, dynamic: true, source: "user" };
        const sameHost = (r) => r.source === "user" && r.match && toArray(r.match.host).some((x) => String(x).toLowerCase() === host.toLowerCase());
        const others = (await saved()).filter((r) => !(r && (r.id === rule.id || sameHost(r))));
        await storage.set({ pageRules: [...others, rule] });
      }
    };
  }

  // src/features/page-translate/page-style.js
  function createPageStyle(css) {
    const roots = /* @__PURE__ */ new Set(), tags = [];
    let sheet = null;
    try {
      sheet = new CSSStyleSheet();
      sheet.replaceSync(css);
    } catch (e) {
      sheet = null;
    }
    return {
      adopt(root) {
        if (!root || roots.has(root)) return;
        roots.add(root);
        try {
          if (!sheet) throw new Error("no sheet");
          root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
        } catch (e) {
          const tag = document.createElement("style");
          tag.textContent = css;
          (root.head || root.documentElement || root).appendChild(tag);
          tags.push(tag);
        }
      },
      clear() {
        for (const root of roots) if (root.adoptedStyleSheets) root.adoptedStyleSheets = [...root.adoptedStyleSheets].filter((x) => x !== sheet);
        for (const tag of tags.splice(0)) tag.remove();
        roots.clear();
      }
    };
  }

  // src/features/page-translate/peek.js
  function listenPeek({ article, getMode }) {
    let block = null;
    const set = (b, mode) => {
      if (b && b.tr && !b.pending) b.el.setAttribute("data-vl-mode", mode);
    };
    const unpeek = () => {
      if (block && block.el.getAttribute("data-vl-mode") === "peek") set(block, getMode());
    };
    const enter = (b) => {
      if (b !== block) {
        unpeek();
        block = b;
      }
    };
    const listeners = {
      mouseover: (e) => enter(article.fromPath(e.composedPath())),
      mouseout: (e) => enter(article.fromNode(e.relatedTarget)),
      keydown: (e) => {
        if (e.key === "Shift" && !e.repeat && !isTyping(e.target) && getMode() === "a") set(block, "peek");
      },
      keyup: (e) => {
        if (e.key === "Shift") set(block, getMode());
      }
    };
    for (const [type, fn] of Object.entries(listeners)) document.addEventListener(type, fn, true);
    return () => {
      for (const [type, fn] of Object.entries(listeners)) document.removeEventListener(type, fn, true);
    };
  }

  // src/features/page-translate/render.js
  var REATTACH_MAX = 5;
  function mainLink(el, textLen) {
    let best = null, bestLen = 0;
    for (const a of el.querySelectorAll("a[href]")) {
      if (a.closest("vl-tr")) continue;
      const n = (a.textContent || "").replace(/\s+/g, " ").trim().length;
      if (n > bestLen) {
        best = a;
        bestLen = n;
      }
    }
    return best && textLen > 0 && bestLen / textLen >= 0.8 ? best : null;
  }
  function createRenderer({ style, getMode, onRender }) {
    function measure(b) {
      if (b.fontSize) return;
      if (b.el.getAttribute("data-vl-mode") === "a") b.el.removeAttribute("data-vl-mode");
      b.fontSize = getComputedStyle(b.el).fontSize;
    }
    function render(b) {
      const { el } = b;
      if (!el.isConnected) return;
      measure(b);
      if (b.fontSize) el.style.setProperty("--vl-fs", b.fontSize);
      if (b.tr) b.tr.remove();
      const text = b.sentences.flatMap((s, i) => [
        i ? " " : null,
        h("vl-s", { "data-sid": s.sid, "data-en": s.en, "data-vl-fail": s.state === "fail" }, s.state === "done" && s.vi ? s.vi : s.en)
      ]);
      const link = mainLink(el, b.text.length);
      b.tr = h(
        "vl-tr",
        { "data-vl-pt-tr": b.id },
        link ? h("a", { href: link.getAttribute("href"), target: link.getAttribute("target") || null, rel: link.getAttribute("rel") || null }, text) : text
      );
      onRender(b.tr, b, !!link || !!el.closest("a"));
      el.appendChild(b.tr);
      el.removeAttribute("data-vl-pending");
      el.setAttribute("data-vl-mode", getMode());
      b.pending = !b.sentences.every(settled);
      style.adopt(el.getRootNode());
    }
    return {
      render,
      /** Trang vừa gỡ bản dịch: gắn lại từ bộ nhớ, không gọi AI lại */
      reattach(b) {
        if (!b.el.isConnected || !b.sentences.every(settled)) return;
        const now = Date.now();
        b.replaced = b.replaced.filter((t) => now - t < 6e4);
        if (b.replaced.length >= REATTACH_MAX) {
          b.el.removeAttribute("data-vl-mode");
          return;
        }
        b.replaced.push(now);
        render(b);
      },
      /** Bỏ bản dịch nhưng vẫn theo dõi khối */
      clear(b) {
        if (b.tr) b.tr.remove();
        b.tr = null;
        b.el.removeAttribute("data-vl-mode");
      },
      /** Trả phần tử về nguyên trạng */
      restore(b) {
        this.clear(b);
        b.el.removeAttribute("data-vl-pending");
        b.el.removeAttribute("data-vl-pt");
        if (b.fontSize) b.el.style.removeProperty("--vl-fs");
      },
      showMode(b, mode) {
        if (!b.pending && b.tr && b.el.isConnected) b.el.setAttribute("data-vl-mode", mode);
      }
    };
  }

  // src/features/page-translate/root-picker.js
  var NEVER = /^(HTML|HEAD|SCRIPT|STYLE|LINK|META|TITLE)$/;
  var CONTAINER = /^(DIV|SECTION|ARTICLE|MAIN|UL|OL|TABLE|P|BODY)$/;
  function bestRoot(els) {
    const list = els.filter((el) => !NEVER.test(el.tagName) && !el.closest("vocab-lock-pt, vocab-lock-ui, vl-tr"));
    const tag = (name) => list.find((el) => el.tagName === name);
    return tag("ARTICLE") || tag("MAIN") || tag("SECTION") || list.find((el) => el.tagName === "DIV" && (el.querySelector("p,article,section,li") || el.childElementCount >= 2)) || list.find((el) => CONTAINER.test(el.tagName)) || list[0] || null;
  }
  function openRootPicker(host, { onPick, onCancel }) {
    let current = null;
    const rect = h("div", { class: "vl-pt-pick-rect" });
    const quiet2 = (fn) => (e) => {
      e.preventDefault();
      e.stopPropagation();
      fn();
    };
    const close = () => layer.remove();
    const cancel = () => {
      close();
      onCancel();
    };
    const layer = h("div", {
      class: "vl-pt-pick",
      onmousemove(e) {
        current = bestRoot(document.elementsFromPoint(e.clientX, e.clientY));
        if (!current) {
          rect.style.display = "none";
          return;
        }
        const r = current.getBoundingClientRect();
        Object.assign(rect.style, { display: "block", left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
      },
      onclick: quiet2(() => {
        if (current) {
          close();
          onPick(current);
        }
      }),
      oncontextmenu: quiet2(cancel)
    }, rect, h("div", { class: "vl-pt-pick-hint" }, "Chọn vùng nội dung chính · Esc hoặc chuột phải để huỷ"));
    host.show(layer);
    return { close, cancel };
  }

  // src/features/page-translate/selector.js
  function isHashedClass(c) {
    if (!c) return true;
    if (/^(css|sc|jsx|_)[-_]?[a-z0-9]{4,}$/i.test(c)) return true;
    if (/\d{4,}/.test(c)) return true;
    return false;
  }
  function cssEscape(value, el) {
    const win = el && el.ownerDocument && el.ownerDocument.defaultView;
    const CSS = win && win.CSS;
    if (CSS && typeof CSS.escape === "function") return CSS.escape(String(value));
    return String(value).replace(/[^a-zA-Z0-9_-]/g, (m) => "\\" + m);
  }
  function attrValue(value) {
    return String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  }
  function segmentFor(el) {
    const id = el.getAttribute && el.getAttribute("id");
    if (id && !/\d{4,}/.test(id)) return "#" + cssEscape(id, el);
    const testid = el.getAttribute && el.getAttribute("data-testid");
    if (testid) return '[data-testid="' + attrValue(testid) + '"]';
    const itemprop = el.getAttribute && el.getAttribute("itemprop");
    if (itemprop) return '[itemprop="' + attrValue(itemprop) + '"]';
    let seg = el.tagName.toLowerCase();
    const rawCls = typeof el.className === "string" ? el.className.trim() : "";
    const cls = rawCls ? rawCls.split(/\s+/).filter((c) => c && !isHashedClass(c)) : [];
    if (cls.length) seg += "." + cls.map((c) => cssEscape(c, el)).join(".");
    return seg;
  }
  function isUnique(sel, doc) {
    try {
      return doc.querySelectorAll(sel).length === 1;
    } catch (e) {
      return false;
    }
  }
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
      const sel2 = parts.join(" > ");
      if (isUnique(sel2, doc)) return sel2;
      if (cur === doc.body || cur === doc.documentElement) break;
      cur = cur.parentElement;
    }
    const sel = parts.join(" > ");
    return isUnique(sel, doc) ? sel : null;
  }

  // src/features/page-translate/toolbar.js
  function createToolbar(on) {
    const b = (label, onclick, cls = "") => h("button", { type: "button", class: ("vl-pt-btn " + cls).trim(), onclick }, label);
    const modes = { a: b("A Việt", () => on.mode("a")), b: b("B Song ngữ", () => on.mode("b")) };
    const hold = b("Dừng", () => on.hold());
    const remember = b("Nhớ cho trang này", () => on.remember());
    const settings = b("Cài đặt AI", () => on.settings());
    const count = h("span", { class: "vl-pt-count" });
    const msg = h("div", { class: "vl-pt-msg" });
    remember.hidden = settings.hidden = true;
    return {
      el: h(
        "div",
        { class: "vl-pt-bar" },
        modes.a,
        modes.b,
        hold,
        b("Gỡ", () => on.remove(), "vl-pt-danger"),
        b("Chọn vùng khác", () => on.pick()),
        remember,
        count,
        msg,
        settings
      ),
      /** held: đang dừng; picked: người dùng tự chọn vùng nên có thể nhớ */
      update({ mode, held, picked, done, total }) {
        for (const [m, el] of Object.entries(modes)) el.dataset.on = m === mode ? "1" : "0";
        hold.textContent = held ? "Tiếp" : "Dừng";
        remember.hidden = !picked;
        count.textContent = `${done}/${total} khối`;
      },
      /** Dòng thông báo; settings: lỗi cần mở Cài đặt AI để sửa */
      status(text, { settings: needSettings = false } = {}) {
        msg.textContent = text || "";
        msg.classList.toggle("vl-pt-err", needSettings);
        settings.hidden = !needSettings;
      }
    };
  }

  // src/features/page-translate/translate-queue.js
  var PARALLEL = 4;
  var FIRST = { items: 4, chars: 600 };
  var NEXT = { items: 8, chars: 1500 };
  var BACKOFF_S = [5, 15, 45];
  function createTranslateQueue({ stream, title, onChange, onStatus }) {
    let queue = [], streams = /* @__PURE__ */ new Set(), gen = 0, inFlight = 0, first = true;
    let paused = false, stopped = false, blocked = false, quota = 0, backoffTimer = null, pumpTimer = null;
    const blocksOf = (list) => new Set(list.map((s) => s.block));
    const requeue = (list) => {
      const back = list.filter((s) => s.state === "flight");
      for (const s of back) s.state = "queued";
      queue = back.concat(queue);
    };
    function nextBatch() {
      const max = first ? FIRST : NEXT, out = [];
      let chars = 0;
      while (queue.length && out.length < max.items) {
        const s = queue[0];
        if (s.state === "queued") {
          if (out.length && chars + s.en.length > max.chars) break;
          s.state = "flight";
          out.push(s);
          chars += s.en.length;
        }
        queue.shift();
      }
      return out;
    }
    function pump() {
      while (!paused && !stopped && !blocked && !backoffTimer && inFlight < PARALLEL) {
        const list = nextBatch();
        if (!list.length) return;
        first = false;
        run(list);
      }
    }
    function take(list, rows, allow) {
      const got = [];
      for (const row2 of Array.isArray(rows) ? rows : []) {
        const s = list.find((x) => x.sid === Number(row2 && row2.id));
        if (!s || typeof row2.vi !== "string" || !row2.vi || !allow.includes(s.state)) continue;
        s.vi = row2.vi;
        s.state = "done";
        got.push(s);
      }
      return got;
    }
    async function run(list) {
      const mine = gen;
      inFlight++;
      const p = stream({ type: "aiTranslateBatch", gen, title: title(), items: list.map((s) => ({ id: s.sid, en: s.en })) }, (part) => {
        if (mine !== gen) return;
        const got = take(list, part.t, ["flight"]);
        if (got.length) onChange(blocksOf(got));
      });
      streams.add(p);
      const r = await p;
      if (mine !== gen) return;
      streams.delete(p);
      inFlight--;
      if (r && r.ok) finish(list, r);
      else failed(list, r && r.code);
      onChange(blocksOf(list));
      pump();
    }
    function retry(list) {
      for (const s of list) {
        if (s.state === "done" || s.state === "gone") continue;
        if (s.retry++ === 0) {
          s.state = "queued";
          queue.unshift(s);
        } else {
          s.state = "fail";
          s.vi = "";
        }
      }
    }
    function finish(list, r) {
      quota = 0;
      take(list, r.t, ["flight", "done"]);
      const missing = list.filter((s) => s.state === "flight");
      retry(missing);
      if (missing.length) onStatus("Một số câu chưa dịch được, đang thử lại…");
    }
    function failed(list, code) {
      if (code === "quota") return slowDown(list);
      if (code === "no-key" || code === "auth") {
        stopped = true;
        requeue(list);
        onStatus(code === "no-key" ? "Chưa cấu hình AI. Bấm “Cài đặt AI” để thiết lập." : "Lỗi xác thực AI. Kiểm tra lại cài đặt.", { settings: true });
        return;
      }
      retry(list);
      onStatus("Lỗi khi gọi AI, đang thử lại…");
    }
    function slowDown(list) {
      requeue(list);
      clearTimeout(backoffTimer);
      backoffTimer = null;
      const wait = BACKOFF_S[quota++];
      if (!wait) {
        stopped = true;
        onStatus("Nhà cung cấp AI đang giới hạn, bấm “Tiếp” để thử lại.", { settings: true });
        return;
      }
      onStatus(`Bị giới hạn tốc độ, thử lại sau ${wait} s`);
      backoffTimer = setTimeout(() => {
        backoffTimer = null;
        if (!paused && !stopped && !blocked) onStatus("");
        pump();
      }, wait * 1e3);
    }
    function clearBackoff() {
      clearTimeout(backoffTimer);
      backoffTimer = null;
      quota = 0;
    }
    return {
      /** Đang dừng: người dùng bấm Dừng, hoặc lỗi cần người dùng xử lý */
      get held() {
        return paused || stopped;
      },
      add(sentences) {
        for (const s of sentences) if (s.state === "idle") {
          s.state = "queued";
          queue.push(s);
        }
        if (!pumpTimer) pumpTimer = setTimeout(() => {
          pumpTimer = null;
          pump();
        }, 0);
      },
      pause() {
        paused = true;
      },
      resume() {
        paused = stopped = false;
        clearBackoff();
        onStatus("");
        pump();
      },
      /** Tạm ngưng vì lý do bên ngoài (đang khóa hỏi bài) */
      block(on) {
        blocked = on;
        if (!on) pump();
      },
      stop() {
        gen++;
        const open = streams;
        streams = /* @__PURE__ */ new Set();
        for (const p of open) p.cancel();
        queue = [];
        clearBackoff();
        clearTimeout(pumpTimer);
        pumpTimer = null;
      }
    };
  }

  // src/features/page-translate/watcher.js
  var SETTLE_MS = 300;
  var HREF_MS = 1e3;
  var AHEAD = "0px 0px 200% 0px";
  var isOwn = (n) => n.nodeType !== 1 || !!n.closest("vl-tr");
  function isOwnChange(m) {
    const target = m.target.nodeType === 3 ? m.target.parentElement : m.target;
    if (target && target.closest && target.closest("vl-tr")) return true;
    const added = [...m.addedNodes], removed = [...m.removedNodes];
    if (!added.length && !removed.length) return true;
    return added.length > 0 && added.every(isOwn) && !removed.some(isOwn);
  }
  function createWatcher({ article, renderer, grow, maxBlocks, onVisible, onChange, onLeave }) {
    const { href } = location;
    const roots = /* @__PURE__ */ new Set();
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
    const hrefTimer = setInterval(() => {
      if (location.href !== href) onLeave();
    }, HREF_MS);
    function track(b) {
      io.observe(b.el);
      observeRoot(b.el.getRootNode());
    }
    function onEdited(b, text) {
      renderer.clear(b);
      b.replaced = [];
      b.edits++;
      if (b.edits > 1) {
        b.text = text;
        b.hash = article.hashOf(text);
        b.pending = false;
        b.el.removeAttribute("data-vl-pending");
        return;
      }
      article.setText(b, text);
      b.pending = true;
      b.el.setAttribute("data-vl-pending", "");
      onVisible(b);
    }
    function process() {
      for (const b of article.all()) {
        if (!b.el.isConnected) continue;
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
      const gone = article.all().filter((b) => !b.el.isConnected);
      if (!nodes.length && !gone.length) return;
      for (const el of nodes.flatMap((n) => collectBlocks(n, article.rule, maxBlocks) || [])) {
        if (el.hasAttribute("data-vl-pt") || article.fromNode(el) || el.querySelector("[data-vl-pt]")) continue;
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
      Object.assign(b, { el, tr: null, fontSize: "" });
      el.setAttribute("data-vl-pt", String(b.id));
      if (b.sentences.every(settled)) {
        renderer.render(b);
        return;
      }
      b.pending = true;
      el.setAttribute("data-vl-pending", "");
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

  // src/features/page-translate/page-translate.js
  var ASK_PICK = "Chọn vùng nội dung chính trên trang.";
  function createPageTranslate({ client, host, pageCss }) {
    const rules = createPageRules(client.storage);
    const style = createPageStyle(pageCss);
    let on = false, starting = false, locked = false, mode = "a", maxBlocks = 300;
    let toolbar = null, picker = null, run = null;
    function begin(area, { picked = false } = {}) {
      const { root, rule, kind } = area;
      const article = createArticle({ rule, maxBlocks });
      const inspector = createInspector({ host, send: client.send, article });
      const renderer = createRenderer({ style, getMode: () => mode, onRender: (tr, b, inLink) => inspector.attach(tr, inLink) });
      const queue = createTranslateQueue({
        stream: client.stream,
        title: () => document.title,
        onStatus: (text, opts) => {
          toolbar.status(text, opts);
          refresh();
        },
        onChange(changed) {
          for (const b of article.all()) {
            if (changed.has(b) ? b.sentences.some(settled) : b.pending && b.sentences.every(settled)) renderer.render(b);
          }
          refresh();
        }
      });
      const watcher = createWatcher({
        article,
        renderer,
        maxBlocks,
        grow: !!(rule && rule.dynamic) || kind === "thread",
        onVisible: (b) => queue.add(b.sentences),
        onChange: refresh,
        onLeave: remove
      });
      const stopPeek = listenPeek({ article, getMode: () => mode });
      run = {
        area,
        picked,
        article,
        inspector,
        renderer,
        queue,
        end() {
          queue.stop();
          watcher.stop();
          stopPeek();
          inspector.destroy();
          for (const b of article.all()) renderer.restore(b);
          style.clear();
        }
      };
      queue.block(locked);
      for (const el of collectBlocks(root, rule, maxBlocks) || []) {
        const b = article.add(el);
        if (b) watcher.track(b);
      }
      toolbar.status(article.size ? "" : "Không tìm thấy nội dung phù hợp để dịch.");
      refresh();
    }
    function end() {
      if (run) run.end();
      run = null;
    }
    function refresh() {
      const blocks = run ? run.article.all() : [];
      toolbar.update({
        mode,
        held: !!run && run.queue.held,
        picked: !!run && run.picked,
        done: blocks.filter((b) => !b.pending && b.tr).length,
        total: blocks.length
      });
    }
    function pick(area, back) {
      toolbar.status(ASK_PICK);
      refresh();
      picker = openRootPicker(host, {
        onPick(root) {
          picker = null;
          begin({ ...area, root }, { picked: true });
        },
        onCancel() {
          picker = null;
          if (back && back.root.isConnected) begin(back);
          else remove();
        }
      });
    }
    const actions = {
      mode(m) {
        if (m === mode) return;
        mode = m;
        client.send({ type: "patchSettings", patch: { pageTrMode: m } });
        if (run) for (const b of run.article.all()) run.renderer.showMode(b, m);
        refresh();
      },
      hold() {
        if (!run) return;
        if (run.queue.held) run.queue.resume();
        else run.queue.pause();
        refresh();
      },
      remove,
      pick() {
        if (!run) return;
        const { area } = run;
        end();
        pick(area, area);
      },
      async remember() {
        const selector = run && stableSelector(run.area.root);
        if (!selector) {
          toolbar.status("Trang này không có cấu trúc ổn định để nhớ.");
          return;
        }
        try {
          await rules.remember(selector);
          toolbar.status("Đã nhớ vùng nội dung cho trang này.");
        } catch (e) {
          toolbar.status("Không lưu được. Thử lại sau.");
        }
      },
      settings: () => client.send({ type: "openOptions", page: "ai" })
    };
    async function start2() {
      if (starting) return;
      starting = true;
      try {
        const [{ settings, pendingQuiz }, rule] = await Promise.all([client.storage.get(["settings", "pendingQuiz"]), rules.find()]);
        ({ pageTrMode: mode, pageTrMaxBlocks: maxBlocks } = normSettings(settings));
        on = true;
        toolbar = createToolbar(actions);
        host.show(toolbar.el);
        lock(!!pendingQuiz);
        const main = detectMain(document, rule) || {};
        const area = { root: main.root || document.body, rule, kind: main.mode || "article" };
        if (main.root && !main.weak) begin(area);
        else pick(area, null);
      } finally {
        starting = false;
      }
    }
    function remove() {
      if (!on) return;
      on = false;
      if (picker) picker.close();
      picker = null;
      end();
      toolbar.el.remove();
      host.remove();
    }
    function lock(yes) {
      locked = yes;
      host.setVisible(!yes);
      if (run) run.queue.block(yes);
    }
    return {
      toggle: () => on ? remove() : start2(),
      remove,
      lock: (yes) => {
        if (on) lock(yes);
      },
      /** Mỗi lần Esc chỉ làm một bước: huỷ chọn vùng, đóng hộp soi câu, rồi dừng dịch */
      escape() {
        if (picker) picker.cancel();
        else if (run && run.inspector.isOpen) run.inspector.close();
        else if (run && !run.queue.held) actions.hold();
      }
    };
  }

  // src/features/page-translate/page.css
  var page_default = '/* Chữ dịch chèn vào trang. a = chỉ tiếng Việt, b = song ngữ, peek = đang giữ Shift xem bản gốc */\nvl-tr { display: block; font: inherit; color: inherit; margin-top: .35em; }\nvl-s  { display: inline; }\n[data-vl-mode="b"] > vl-tr { font-size: .95em; opacity: .85; border-left: 2px solid #8fb8ff; padding-left: .5em; }\n[data-vl-mode="a"] { font-size: 0 !important; }\n[data-vl-mode="a"] > :not(vl-tr) { display: none !important; }\n[data-vl-mode="a"] > vl-tr { font-size: var(--vl-fs, 1rem) !important; margin-top: 0; }\n[data-vl-mode="a"]::before, [data-vl-mode="a"]::after { display: none !important; }\n[data-vl-mode="peek"] > vl-tr { display: none !important; }\n[data-vl-pending] { opacity: .6; }\nvl-s:hover { text-decoration: underline dotted; cursor: pointer; }\nvl-s[data-vl-fail] { text-decoration: underline wavy #d9534f; }\n';

  // src/features/page-translate/panel.css
  var panel_default = '/* Thanh công cụ, lớp chọn khung và hộp soi câu (trong shadow root riêng) */\n:host { all: initial; }\n.vl-pt-bar { position: fixed; right: 16px; bottom: 16px; pointer-events: auto;\n  display: flex; flex-wrap: wrap; align-items: center; gap: 6px; max-width: min(560px, calc(100vw - 32px));\n  padding: 8px 10px; border-radius: 10px; background: #fff; color: #172b4d;\n  font: 13px/1.4 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;\n  box-shadow: 0 4px 18px rgba(9, 30, 66, .28), 0 0 0 1px rgba(9, 30, 66, .12); }\n.vl-pt-bar[hidden] { display: none !important; }\n.vl-pt-btn { pointer-events: auto; cursor: pointer; border: 1px solid #8590a2; background: #fff;\n  color: #172b4d; border-radius: 6px; padding: 3px 9px; font: inherit; line-height: 1.3; }\n.vl-pt-btn:hover { background: #f1f2f4; }\n.vl-pt-btn[data-on="1"] { background: #0c66e4; border-color: #0c66e4; color: #fff; }\n.vl-pt-btn.vl-pt-danger { color: #ae2e24; border-color: #c9372c; }\n.vl-pt-count { opacity: .75; white-space: nowrap; }\n.vl-pt-msg { flex-basis: 100%; color: #44546f; white-space: normal; }\n.vl-pt-msg.vl-pt-err { color: #ae2e24; }\n.vl-pt-msg:empty { display: none; }\n\n/* Lớp chọn khung */\n.vl-pt-pick { position: fixed; inset: 0; pointer-events: auto; cursor: crosshair; background: rgba(9, 30, 66, .06); }\n.vl-pt-pick-rect { position: fixed; display: none; pointer-events: none;\n  border: 2px solid #0c66e4; background: rgba(12, 102, 228, .12); border-radius: 3px; }\n.vl-pt-pick-hint { position: fixed; left: 50%; top: 16px; transform: translateX(-50%);\n  pointer-events: none; background: #172b4d; color: #fff; padding: 7px 14px; border-radius: 8px;\n  font: 13px/1.4 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;\n  box-shadow: 0 4px 18px rgba(9, 30, 66, .3); }\n\n/* Nút 🔍 cho câu nằm trong link */\n.vl-pt-search { position: fixed; pointer-events: auto; cursor: pointer; z-index: 1;\n  border: 1px solid #8590a2; background: #fff; color: #172b4d; border-radius: 50%;\n  width: 24px; height: 24px; padding: 0; font-size: 13px; line-height: 22px; text-align: center;\n  box-shadow: 0 2px 8px rgba(9, 30, 66, .25); }\n.vl-pt-search[hidden] { display: none !important; }\n\n/* Popover soi câu */\n.vl-pt-pop { position: fixed; pointer-events: auto; z-index: 2; box-sizing: border-box;\n  width: min(360px, calc(100vw - 16px)); max-height: min(70vh, 520px); overflow: auto;\n  padding: 12px 12px 10px; border-radius: 10px; background: #fff; color: #172b4d;\n  font: 13px/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;\n  box-shadow: 0 8px 28px rgba(9, 30, 66, .32), 0 0 0 1px rgba(9, 30, 66, .12); }\n.vl-pt-pop[hidden] { display: none !important; }\n.vl-pt-pop-en { font-size: 14px; font-weight: 600; color: #172b4d; }\n.vl-pt-pop-row { margin: 6px 0; }\n.vl-pt-pop-vi { color: #44546f; }\n.vl-pt-pop-label { font-weight: 600; color: #172b4d; margin-right: 4px; }\n.vl-pt-pop-chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0; }\n.vl-pt-chip { display: inline-flex; align-items: center; gap: 4px; border: 1px solid #b7c0cc;\n  background: #f7f8f9; border-radius: 999px; padding: 2px 4px 2px 8px; font-size: 12px; }\n.vl-pt-chip-text { cursor: default; }\n.vl-pt-chip-plus { cursor: pointer; border: 0; background: #0c66e4; color: #fff;\n  border-radius: 50%; width: 18px; height: 18px; padding: 0; font: 13px/16px sans-serif; }\n.vl-pt-chip-done { color: #216e4e; font-size: 11px; }\n.vl-pt-pop-grammar { margin: 2px 0 0; padding-left: 18px; }\n.vl-pt-pop-grammar li { margin: 2px 0; }\n.vl-pt-pop-grammar b { color: #172b4d; }\n.vl-pt-pop-nav { display: flex; justify-content: space-between; align-items: center;\n  gap: 8px; margin-top: 8px; padding-top: 8px; border-top: 1px solid #e4e6ea; }\n.vl-pt-pop-speak { cursor: pointer; border: 1px solid #8590a2; background: #fff; color: #172b4d;\n  border-radius: 6px; padding: 0 6px; margin-left: 6px; font: inherit; line-height: 20px; }\n.vl-pt-pop-speak:hover { background: #f1f2f4; }\n.vl-pt-pop-msg { color: #216e4e; font-size: 12px; margin-top: 4px; }\n.vl-pt-pop-msg.vl-pt-err { color: #ae2e24; }\n.vl-pt-pop-errbtn { cursor: pointer; margin-left: 6px; border: 1px solid #c9372c; background: #fff;\n  color: #ae2e24; border-radius: 6px; padding: 1px 8px; font: inherit; }\n.vl-pt-skel { height: 10px; border-radius: 4px; margin: 6px 0;\n  background: linear-gradient(90deg, #eef1f5 0%, #dfe4ea 50%, #eef1f5 100%); background-size: 200% 100%;\n  animation: vl-pt-skel 1.1s linear infinite; }\n.vl-pt-skel.w70 { width: 70%; }\n.vl-pt-skel.w50 { width: 50%; }\n@keyframes vl-pt-skel { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }\nmark.vl-pt-hl { background: #ffe58f; color: inherit; border-radius: 2px; }\n';

  // src/core/state.js
  async function readState(storage) {
    const d = await storage.get(["words", "settings", "nextQuizAt", "pendingQuiz", "aiCaps"]);
    return {
      words: Array.isArray(d.words) ? d.words : [],
      settings: normSettings(d.settings),
      nextQuizAt: d.nextQuizAt || 0,
      pendingQuiz: d.pendingQuiz || null,
      caps: { llm: false, llmName: "AI", deepgram: false, mic: false, ...d.aiCaps || {} }
    };
  }

  // src/platform/chrome/protocol.js
  var STREAM_PORT = "vl-ai-stream";

  // src/platform/chrome/storage.js
  function chromeStorage(area = "local") {
    const store = () => chrome.storage[area];
    return {
      get: async (keys) => store().get(keys),
      set: async (patch) => store().set(patch),
      remove: async (keys) => store().remove(keys),
      /** fn({ khoá: { oldValue, newValue } }) mỗi khi dữ liệu đổi. Trả hàm thôi nghe */
      watch(fn) {
        const listen = (changes, from) => {
          if (from === area) fn(changes);
        };
        chrome.storage.onChanged.addListener(listen);
        return () => {
          try {
            chrome.storage.onChanged.removeListener(listen);
          } catch (e) {
          }
        };
      }
    };
  }

  // src/platform/chrome/client.js
  function createChromeClient() {
    const storage = chromeStorage("local");
    const lostListeners = /* @__PURE__ */ new Set();
    const lost = () => {
      for (const fn of [...lostListeners]) fn();
    };
    async function send(msg) {
      try {
        return await chrome.runtime.sendMessage(msg);
      } catch (e) {
        if (/context invalidated/i.test(String(e))) lost();
        return null;
      }
    }
    function stream(msg, onPart, { resend = true } = {}) {
      let port = null, settled2 = false, resolve;
      const p = new Promise((r) => {
        resolve = r;
      });
      const settle = (result) => {
        if (settled2) return;
        settled2 = true;
        resolve(result);
        try {
          if (port) port.disconnect();
        } catch (e) {
        }
      };
      const dropped = () => {
        if (settled2) return;
        settled2 = true;
        if (resend) send(msg).then(resolve);
        else resolve(null);
      };
      try {
        port = chrome.runtime.connect({ name: STREAM_PORT });
        port.onMessage.addListener((m) => {
          if (settled2 || !m) return;
          if (m.kind === "part") {
            try {
              onPart(m);
            } catch (e) {
            }
          } else if (m.kind === "done") settle(m.result);
        });
        port.onDisconnect.addListener(dropped);
        port.postMessage(msg);
      } catch (e) {
        dropped();
      }
      p.cancel = () => settle(null);
      return p;
    }
    return {
      id: chrome.runtime.id,
      storage,
      send,
      stream,
      getState: async () => {
        try {
          return await readState(storage);
        } catch (e) {
          lost();
          throw e;
        }
      },
      onMessage(fn) {
        const listen = (msg, sender, reply) => {
          if (msg && fn(msg)) reply({ ok: true });
        };
        chrome.runtime.onMessage.addListener(listen);
        return () => {
          try {
            chrome.runtime.onMessage.removeListener(listen);
          } catch (e) {
          }
        };
      },
      isAlive() {
        try {
          return !!chrome.runtime.id;
        } catch (e) {
          return false;
        }
      },
      onLost(fn) {
        lostListeners.add(fn);
        return () => lostListeners.delete(fn);
      }
    };
  }

  // src/ui/instance.js
  var eventName = (id) => "vocab-lock-teardown-" + id;
  function onRetire(id, teardown) {
    document.addEventListener(eventName(id), teardown);
    return () => document.removeEventListener(eventName(id), teardown);
  }

  // src/ui/shadow-host.js
  var STOP_INSIDE = [
    "keydown",
    "keyup",
    "keypress",
    "beforeinput",
    "input",
    "paste",
    "cut",
    "copy",
    "wheel",
    "mousedown",
    "mouseup",
    "click",
    "dblclick",
    "contextmenu",
    "pointerdown",
    "pointerup",
    "touchstart",
    "touchmove",
    "touchend",
    "focusin",
    "focusout"
  ];
  var STYLE = { all: "initial", position: "fixed", inset: "0", "pointer-events": "none", display: "block" };
  function createShadowHost({ css, tag = "vocab-lock-ui", id = "", zIndex = 2147483647, mode = "open", onTop = () => false }) {
    let el = null, root = null;
    function build() {
      el = document.createElement(tag);
      if (id) el.id = id;
      for (const [p, v] of Object.entries({ ...STYLE, "z-index": String(zIndex) })) el.style.setProperty(p, v, "important");
      root = el.attachShadow({ mode });
      try {
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(css);
        root.adoptedStyleSheets = [sheet];
      } catch (e) {
        const s = document.createElement("style");
        s.textContent = css;
        root.appendChild(s);
      }
      for (const [type, fn] of host.listeners) root.addEventListener(type, fn);
      for (const t of STOP_INSIDE) root.addEventListener(t, (e) => e.stopPropagation());
    }
    const host = {
      listeners: [],
      get el() {
        return el;
      },
      get root() {
        return root;
      },
      /** Gắn vào trang. Trang đang toàn màn hình thì phải nằm trong phần tử đó mới thấy được */
      mount() {
        if (!el) build();
        const fs = onTop() ? null : document.fullscreenElement;
        const home = fs && !/^(VIDEO|IFRAME|IMG|CANVAS)$/.test(fs.tagName) ? fs : document.documentElement;
        if (home && el.parentNode !== home) home.appendChild(el);
      },
      show(node) {
        host.mount();
        root.appendChild(node);
        return node;
      },
      /** Nghe sự kiện bên trong giao diện (gọi trước khi hiện lần đầu) */
      on(type, fn) {
        host.listeners.push([type, fn]);
      },
      /** Node (kể cả text node trong shadow root) có thuộc giao diện này không */
      contains(n) {
        if (!n || !el) return false;
        if (n === el || el.contains(n)) return true;
        try {
          return !!n.getRootNode && n.getRootNode() === root;
        } catch (e) {
          return false;
        }
      },
      hasEvent(e) {
        const path = e.composedPath ? e.composedPath() : [];
        return !!(el && path.includes(el) || host.contains(e.target));
      },
      setVisible(on) {
        if (el) el.style.setProperty("display", on ? "block" : "none", "important");
      },
      remove() {
        if (el) el.remove();
      }
    };
    return host;
  }

  // src/entries/page-translate.js
  function start() {
    const client = createChromeClient();
    const host = createShadowHost({ css: panel_default, tag: "vocab-lock-pt", id: "vl-pt-host", zIndex: 2147483646, mode: "closed", onTop: () => true });
    const page = createPageTranslate({ client, host, pageCss: page_default });
    const escEvent = "vl-pt-esc-" + client.id;
    document.addEventListener(escEvent, page.escape);
    const off = [
      () => document.removeEventListener(escEvent, page.escape),
      client.storage.watch((changes) => {
        if (changes.pendingQuiz) page.lock(!!changes.pendingQuiz.newValue);
      }),
      client.onMessage((m) => {
        if (m.type !== "ptToggle") return false;
        page.toggle();
        return true;
      })
    ];
    const teardown = () => {
      page.remove();
      for (const stop of off.splice(0)) stop();
      window.__vlPT = null;
    };
    off.push(onRetire(client.id, teardown), client.onLost(teardown));
    window.__vlPT = page;
  }
  if (!window.__vlPT) start();
})();
